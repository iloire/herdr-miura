import { invoke } from "@tauri-apps/api/core";
import { notifyNotice, withNoticeTarget, type NoticeTarget } from "./notice";
import { findCommit, type FoundCommit } from "../changes/store";
import { Daemon, type Fingerprint } from "../daemon";
import { findFile, type FoundFile } from "../files/listing";
import { isImagePath, type Located, locateFile, openLinkFile, readLinkImage } from "../files/linkFile";
import type { Agent, BridgeEvent, PaneInputEvent, Snapshot, Surface } from "../protocol";
import { Grid } from "../terminal/grid";
import { applyTheme } from "../themes/active";
import { HERDR_NIGHT, type NamedTheme } from "../themes/catalog";
import { DEFAULT_SETTINGS, type Settings, saveSetting } from "./settings";
import { parseShortcut, shortcutLabel, type KeyLike, matches, type Shortcut } from "../terminal/keys";
import { catalog, type CatalogEntry, IS_MAC, isWindowCommand, requestFor } from "./catalog";
import { type CloseAsk, closeAsk, focusAfterClose, withoutClosing } from "./closing";
import { type Drawer, loadLayout, saveLayout } from "./layout";
import { readRecentSessions, reopenTarget, resumeInNewTab, sessionTabs } from "./recentSessions";
import { type OpenSession, restorable, resumeInPane } from "./restoreSessions";
import { type PastedImage, readPastedImage, sessionOf } from "./sessionUsage";
import { paneDirectory } from "./sharedCheckout";
import { stepWorkspace } from "./step";
import { type Direction, EMPTY_HISTORY, stepTarget, stepTargets, type TabHistory, type Via, visit } from "./tabHistory";

export type Status =
  | { phase: "connecting" }
  | { phase: "connected" }
  | { phase: "disconnected"; reason: string };

/// A host whose key ssh does not know yet. `fingerprints` is null while
/// its keys are being fetched.
export interface HostKey {
  host: string;
  fingerprints: Fingerprint[] | null;
  error: string | null;
}

const HOST_STORAGE_KEY = "herdr-tauri.host";
const RETRY_MS = 2000;

function savedHost(): string | null {
  try {
    return localStorage.getItem(HOST_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveHost(host: string | null): void {
  try {
    if (host) localStorage.setItem(HOST_STORAGE_KEY, host);
    else localStorage.removeItem(HOST_STORAGE_KEY);
  } catch {
    // Remembering the host is a convenience; the connection does not need it.
  }
}

export interface Command extends CatalogEntry {
  parsed: Shortcut[];
}

export interface Alert {
  title: string;
  message: string;
}

export interface State {
  status: Status;
  /// The SSH host attached to, or null for this machine's daemon.
  host: string | null;
  /// The named hosts of `~/.ssh/config`, offered in the host picker.
  hosts: string[];
  /// A host key waiting for the user to approve or decline it.
  hostKey: HostKey | null;
  /// A close waiting for the user to answer, as it would stop an agent mid-task.
  closeAsk: CloseAsk | null;
  snapshot: Snapshot | null;
  /// The latest local failure, such as a command the daemon refused. Never
  /// hides a disconnection: the status line shows `status` first.
  notice: string | null;
  /// The tab the notice came from, for an agent's notification; null for any other notice.
  noticeTarget: NoticeTarget | null;
  /// A failure you have to read: it stays up until dismissed.
  alert: Alert | null;
  /// The pasted image open over the window, with its number.
  /// An image over the window: one pasted into a prompt, or a file outside any checkout.
  pastedImage: (PastedImage & { title: string }) | null;
  title: string | null;
  sidebar: boolean;
  /// Counts the asks to find a workspace: each one opens the sidebar's filter.
  findWorkspace: number;
  /// Counts the asks to switch the sidebar between Workspaces and Agents.
  switchSidebarView: number;
  /// The prompt library's palette is open.
  library: boolean;
  /// The Settings dialog is open.
  settingsOpen: boolean;
  /// The Changes panel is open.
  changes: boolean;
  /// The Files panel is open. It shares the drawer with Changes, so at most one is.
  files: boolean;
  /// The Queue panel is open, the third in the drawer.
  queue: boolean;
  /// It opened on its own, for a workspace with prompts queued, so it closes on its own too.
  queueAuto: boolean;
  /// The Sessions panel is open, the fourth in the drawer.
  sessions: boolean;
  /// The Doable panel is open, the fifth.
  doable: boolean;
  /// Sessions a tab is on its way for, so no second one opens.
  resuming: ReadonlySet<string>;
  fontSize: number;
  /// The theme on screen: chrome tokens on :root, terminal colors in the painter.
  theme: NamedTheme;
  /// What the settings file says, with defaults for what it leaves out.
  settings: Settings;
  commands: Command[];
  /// The tabs focused before and after this one, for Back and Forward.
  tabHistory: TabHistory;
}

/// Shortcuts beyond the catalog's defaults, the Option-arrows herdr-gpui
/// answers through Herdr's `[keys]`: Up and Down step through workspaces,
/// Left and Right through the focused workspace's tabs.
const MOVES = new Set(["tab.focus", "workspace.create", "workspace.focus", "pane.focus"]);

const EXTRA_SHORTCUTS: Record<string, string[]> = {
  next_tab: ["alt-right"],
  next_workspace: ["alt-down"],
  previous_tab: ["alt-left"],
  previous_workspace: ["alt-up"],
};

/// Commands whose macOS shortcut belongs to an app menu item (src-tauri's
/// menu.rs), which runs them through an event, so the webview leaves the key alone.
const MENU_COMMANDS = new Set(["open_settings", "reopen_closed_session"]);

/// Commands whose key closes the thing in front, which a view over the terminal
/// is: the pane or tab behind it cannot be seen, and its scrollback does not come back.
const CLOSES_FRONT = new Set(["close_pane", "close_tab"]);

export const DEFAULT_FONT_SIZE = DEFAULT_SETTINGS.terminal.fontSize;

/// The Enter key, typed after a new tab's command.
const ENTER: PaneInputEvent = {
  Key: {
    code: "Enter",
    modifiers: 0,
    kind: "Press",
    repeat_count: 1,
    shifted_codepoint: null,
    generated_text: null,
    tracks_release: false,
    physical_key_id: null,
    windows_record: null,
  },
};

/// The drawer's panel as a relaunch should reopen it: a queue that opened on
/// its own is left to open on its own again.
function drawerOf(state: State): Drawer | null {
  if (state.queue) return state.queueAuto ? null : "queue";
  if (state.sessions) return "sessions";
  if (state.doable) return "doable";
  return state.changes ? "changes" : state.files ? "files" : null;
}

const layout = loadLayout();

/// Owns the connection, the surface grid, and the state React renders. The
/// grid stays outside React state: the painter reads it on every frame.
export class Controller {
  readonly grid = new Grid();
  private state: State = {
    status: { phase: "connecting" },
    host: savedHost(),
    hosts: [],
    hostKey: null,
    closeAsk: null,
    snapshot: null,
    notice: null,
    noticeTarget: null,
    alert: null,
    pastedImage: null,
    title: null,
    sidebar: layout.sidebar,
    findWorkspace: 0,
    switchSidebarView: 0,
    library: false,
    settingsOpen: false,
    changes: layout.drawer === "changes",
    files: layout.drawer === "files",
    queue: layout.drawer === "queue",
    queueAuto: false,
    sessions: layout.drawer === "sessions",
    doable: layout.drawer === "doable",
    resuming: new Set(),
    fontSize: DEFAULT_FONT_SIZE,
    theme: HERDR_NIGHT,
    settings: DEFAULT_SETTINGS,
    commands: [],
    tabHistory: EMPTY_HISTORY,
  };
  private listeners = new Set<() => void>();
  private frameListeners = new Set<(dirty: Set<number>) => void>();
  private surface: Surface | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  /// The daemon's latest snapshot; `state.snapshot` is it without `closing`.
  private daemonSnapshot: Snapshot | null = null;
  /// Tabs closed here that the daemon still lists.
  private closing = new Set<string>();
  /// Each `tab.create` the "+" sent with a command to type, by request ID.
  private newTabCommands = new Map<string, string>();
  /// Each `tab.close` request in flight, by request ID, to its tab.
  private closeRequests = new Map<string, string>();
  /// The step through the tab history waiting for its focus to show in a snapshot.
  private stepping: Via | null = null;
  private readonly daemon = new Daemon((event) => this.handle(event));

  // State store, shaped for `useSyncExternalStore`.
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  getState = () => this.state;

  onFrame(listener: (dirty: Set<number>) => void): () => void {
    this.frameListeners.add(listener);
    return () => this.frameListeners.delete(listener);
  }

  private set(patch: Partial<State>): void {
    const previous = this.state;
    this.state = { ...this.state, ...withNoticeTarget(patch) };
    const drawer = drawerOf(this.state);
    if (this.state.sidebar !== previous.sidebar || drawer !== drawerOf(previous)) {
      saveLayout({ sidebar: this.state.sidebar, drawer });
    }
    for (const listener of this.listeners) listener();
  }

  /// Shows `theme` at once: the chrome, every pane's colors and the workspace hues.
  setTheme(theme: NamedTheme): void {
    if (theme === this.state.theme) return;
    applyTheme(theme);
    this.set({ theme });
  }

  /// Takes what the settings file says: the terminal's size follows it, and
  /// the chrome's text scales against the default 13 px.
  applySettings(settings: Settings): void {
    document.documentElement.style.setProperty("--ui-scale", String(settings.ui.fontSize / DEFAULT_SETTINGS.ui.fontSize));
    this.set({ settings, fontSize: settings.terminal.fontSize });
  }

  /// The terminal's font size, kept in the settings file so it survives a relaunch;
  /// the default removes the key.
  private setFontSize(fontSize: number): void {
    if (fontSize === this.state.fontSize) return;
    const settings = { ...this.state.settings, terminal: { ...this.state.settings.terminal, fontSize } };
    this.set({ fontSize, settings });
    this.act(saveSetting("terminal.font_size", fontSize === DEFAULT_FONT_SIZE ? null : fontSize));
  }

  /// The tab strip's "+": a tab running `new_tab.command` when one is set,
  /// typed into its shell as herdr-gpui's `plus_command` is, else a plain tab.
  newTab(): void {
    const command = this.state.settings.newTabCommand;
    const snapshot = this.state.snapshot;
    const workspaceId = snapshot?.focused_workspace_id;
    if (!command || !workspaceId) return this.run("new_tab");
    void this.send("tab.create", { workspace_id: workspaceId, focus: true }).then((requestId) => {
      if (requestId) this.newTabCommands.set(requestId, command);
    });
  }

  loadCatalog(): void {
    const commands = catalog(IS_MAC).map((entry) => ({
      ...entry,
      parsed: [...entry.shortcuts, ...(EXTRA_SHORTCUTS[entry.name] ?? [])]
        .map(parseShortcut)
        .filter((s): s is Shortcut => s !== null),
    }));
    this.set({ commands });
  }

  /// The first key a command is bound to, as a hint writes it.
  shortcutHint(name: string): string | undefined {
    const shortcut = this.state.commands.find((command) => command.name === name)?.parsed[0];
    return shortcut && shortcutLabel(shortcut);
  }

  /// Connects, or resizes the live connection, to the grid the view can show.
  async setSurface(surface: Surface): Promise<void> {
    const previous = this.surface;
    this.surface = surface;
    if (!previous) return this.connect();
    const bootId = this.state.snapshot?.boot_id;
    if (bootId && this.state.status.phase === "connected") {
      await this.daemon.resize(bootId, surface).catch((error) => this.notice(error));
    }
  }

  /// A retry keeps the status it finds, so the bar doesn't flicker while the
  /// daemon stays away.
  async connect(retrying = false): Promise<void> {
    if (!this.surface) return;
    this.stopRetrying();
    this.daemonSnapshot = null;
    this.closing.clear();
    this.closeRequests.clear();
    const status: Status = retrying ? this.state.status : { phase: "connecting" };
    this.stepping = null;
    this.set({ status, snapshot: null, notice: null, closeAsk: null, tabHistory: EMPTY_HISTORY });
    try {
      await this.daemon.connect(this.surface, this.state.host);
    } catch (error) {
      this.set({ status: { phase: "disconnected", reason: String(error) } });
    }
  }

  /// Replaces the connection with one to `host`, or to this machine's
  /// daemon with null. One host at a time.
  connectTo(host: string | null): Promise<void> {
    saveHost(host);
    this.set({ host, hostKey: null });
    return this.connect();
  }

  loadHosts(): void {
    this.daemon
      .hosts()
      .then((hosts) => this.set({ hosts }))
      .catch(() => {});
  }

  private async checkHostKey(host: string): Promise<void> {
    this.set({ hostKey: { host, fingerprints: null, error: null } });
    try {
      const fingerprints = await this.daemon.scanHostKey(host);
      if (this.state.hostKey?.host === host) this.set({ hostKey: { host, fingerprints, error: null } });
    } catch (error) {
      if (this.state.hostKey?.host === host) this.set({ hostKey: { host, fingerprints: null, error: String(error) } });
    }
  }

  /// Trusts the keys the dialog showed, then connects again.
  async trustHostKey(): Promise<void> {
    const hostKey = this.state.hostKey;
    if (!hostKey?.fingerprints) return;
    try {
      await this.daemon.trustHostKey(hostKey.host);
    } catch (error) {
      this.set({ hostKey: { ...hostKey, error: String(error) } });
      return;
    }
    this.set({ hostKey: null });
    if (this.state.host === hostKey.host) await this.connect();
  }

  dismissHostKey(): void {
    this.set({ hostKey: null });
  }

  private stopRetrying(): void {
    clearTimeout(this.retryTimer);
    this.retryTimer = undefined;
  }

  async detach(): Promise<void> {
    this.stopRetrying();
    await this.daemon.disconnect();
    this.set({ status: { phase: "disconnected", reason: "Detached. The daemon and its terminals keep running." } });
  }

  private handle(event: BridgeEvent): void {
    switch (event.type) {
      case "connected":
        this.set({ status: { phase: "connected" } });
        break;
      case "snapshot": {
        this.daemonSnapshot = event.snapshot;
        const listed = new Set(event.snapshot.tabs.map((tab) => tab.tab_id));
        for (const tabId of this.closing) if (!listed.has(tabId)) this.closing.delete(tabId);
        this.showSnapshot();
        break;
      }
      case "frame": {
        const dirty = this.grid.apply(event);
        for (const listener of this.frameListeners) listener(dirty);
        break;
      }
      case "rejected":
        if (event.request_id) this.closeFailed(event.request_id);
        this.set({ notice: `Not sent: ${event.reason}` });
        break;
      case "response": {
        const command = this.newTabCommands.get(event.request_id);
        this.newTabCommands.delete(event.request_id);
        const paneId = (event.response as { result?: { root_pane?: { pane_id?: string } } } | null)?.result?.root_pane?.pane_id;
        if (command && paneId) this.sendInput([{ TextCommit: command }, ENTER], paneId);
        const error = (event.response as { error?: { message?: string } } | null)?.error;
        if (error) {
          this.closeFailed(event.request_id);
          this.set({ notice: error.message ?? "The daemon refused the request" });
        }
        this.closeRequests.delete(event.request_id);
        break;
      }
      case "shell_error":
        this.set({ notice: event.message });
        break;
      case "title":
        this.set({ title: event.title });
        break;
      case "notify":
        this.set(notifyNotice(event));
        break;
      case "bell":
        break;
      case "version_mismatch":
        this.set({
          notice:
            event.outdated === "daemon"
              ? `Herdr ${event.server_version ?? ""} is too old for this client; update Herdr.`
              : `Herdr ${event.server_version ?? ""} is newer than this client; update herdr-gpui's crates.`,
        });
        break;
      case "unknown_host_key":
        void this.checkHostKey(event.host);
        break;
      case "disconnected":
        this.set({ status: { phase: "disconnected", reason: event.reason } });
        // Only this machine's daemon: another try at a host could mean another sign-in.
        if (event.retry && this.state.host === null) {
          this.retryTimer = setTimeout(() => void this.connect(true), RETRY_MS);
        }
        break;
    }
  }

  private notice(error: unknown): void {
    this.set({ notice: String(error) });
  }

  /// Sends to the popup when one is open, otherwise to `paneId` or the
  /// focused pane.
  sendInput(events: PaneInputEvent[], paneId?: string): void {
    const snapshot = this.state.snapshot;
    if (!snapshot || events.length === 0) return;
    const popup = this.grid.popup;
    const send = popup
      ? this.daemon.sendPopupInput(snapshot.boot_id, popup.terminal_id, events)
      : (() => {
          const target = paneId ?? snapshot.focused_pane_id ?? this.grid.panes.find((p) => p.focused)?.pane_id;
          return target ? this.daemon.sendInput(snapshot.boot_id, target, events) : Promise.resolve();
        })();
    send.catch((error) => this.notice(error));
  }

  /// Goes to the tab the notice came from, in whichever workspace, and to its pane.
  goToNotice(): void {
    const target = this.state.noticeTarget;
    if (!target) return;
    this.request("tab.focus", { tab_id: target.tabId });
    if (target.paneId) this.request("pane.focus", { pane_id: target.paneId });
    this.focusTerminal();
  }

  /// Runs a window-side action, such as opening a folder, showing its failure
  /// in the status bar.
  act(action: Promise<unknown>): void {
    action.catch((error) => this.notice(error));
  }

  /// Shows a failure in a dialog, for one that would be lost in the status bar.
  alert(title: string, message: string): void {
    this.set({ alert: { title, message } });
  }

  dismissAlert(): void {
    if (!this.state.alert) return;
    this.set({ alert: null });
    this.focusTerminal();
  }

  request(method: string, params: Record<string, unknown>): void {
    const snapshot = this.state.snapshot;
    const ask = snapshot && this.state.settings.confirmCloseTab ? closeAsk(snapshot, method, params) : null;
    if (ask) return this.set({ closeAsk: ask });
    this.perform(method, params);
  }

  /// The answer to `closeAsk`. Typing goes back to the terminal either way.
  answerClose(close: boolean): void {
    const ask = this.state.closeAsk;
    if (!ask) return;
    this.set({ closeAsk: null });
    this.focusTerminal();
    if (close) this.perform(ask.method, ask.params);
  }

  private perform(method: string, params: Record<string, unknown>): void {
    if (method === "tab.close") return this.closeTab(String(params.tab_id));
    if (method === "pane.close") this.clearAsksOf((agent) => agent.pane_id === params.pane_id);
    void this.send(method, params);
    // However the move was asked for (a key, a card, the strip),
    // the view over the terminal closes and typing goes to the tab, workspace
    // or pane moved to.
    if (MOVES.has(method)) {
      this.closeViews();
      this.focusTerminal();
    }
  }

  /// The request's ID once queued, or null if it was not.
  private send(method: string, params: Record<string, unknown>): Promise<string | null> {
    const snapshot = this.state.snapshot;
    if (!snapshot) return Promise.resolve(null);
    return this.daemon.request(snapshot.boot_id, method, params).catch((error) => {
      this.notice(error);
      return null;
    });
  }

  /// Hides the tab at once and, if it is the focused one, focuses the tab
  /// Herdr would, so the terminal switches without waiting for the close.
  /// A close the daemon refuses brings the tab back.
  private closeTab(tabId: string): void {
    const tabs = this.state.snapshot?.tabs ?? [];
    const tab = tabs.find((t) => t.tab_id === tabId);
    if (!tab) return;
    const next = tab.focused ? focusAfterClose(tabs, tab) : null;
    if (next) void this.send("tab.focus", { tab_id: next.tab_id });
    this.clearAsksOf((agent) => agent.tab_id === tabId);
    this.closing.add(tabId);
    this.showSnapshot();
    void this.send("tab.close", { tab_id: tabId }).then((requestId) => {
      if (requestId) this.closeRequests.set(requestId, tabId);
      else this.reopen(tabId);
    });
  }

  /// Closing an agent's tab or pane deals with what it asked of you: its asks
  /// would otherwise come back under Needs you as closed-session rows.
  private clearAsksOf(closes: (agent: Agent) => boolean): void {
    const agents = this.state.snapshot?.agents.filter(closes) ?? [];
    this.needsYouCleared(agents.map(sessionOf).filter((id) => id !== null));
  }

  private closeFailed(requestId: string): void {
    const tabId = this.closeRequests.get(requestId);
    this.closeRequests.delete(requestId);
    if (tabId) this.reopen(tabId);
  }

  private reopen(tabId: string): void {
    if (this.closing.delete(tabId)) this.showSnapshot();
  }

  /// Every tab the daemon lists, also those `state.snapshot` hides while they close.
  listedTabs(): string[] {
    return this.daemonSnapshot?.tabs.map((tab) => tab.tab_id) ?? [];
  }

  private showSnapshot(): void {
    const snapshot = this.daemonSnapshot && withoutClosing(this.daemonSnapshot, this.closing);
    const tabHistory = visit(this.state.tabHistory, snapshot?.focused_tab_id ?? null, this.stepping);
    if (tabHistory !== this.state.tabHistory) this.stepping = null;
    this.set({ snapshot, tabHistory });
  }

  private openTabs(): Set<string> {
    return new Set(this.state.snapshot?.tabs.map((tab) => tab.tab_id));
  }

  /// The tab a step back or forward would focus, or null when there is none.
  tabStep(direction: Direction): string | null {
    return stepTarget(this.state.tabHistory, direction, this.openTabs());
  }

  /// The tabs a jump back or forward can go to, nearest first, for the arrows' menu.
  tabTargets(direction: Direction): string[] {
    return stepTargets(this.state.tabHistory, direction, this.openTabs());
  }

  /// Focuses the tab before (or after) this one in the history, in whichever workspace.
  stepTab(direction: Direction): void {
    const target = this.tabStep(direction);
    if (target) this.jumpTab(direction, target);
  }

  /// Focuses `target`, further back (or forward) in the history, moving the tabs
  /// passed over to the other side as steps would, rather than as a new visit.
  jumpTab(direction: Direction, target: string): void {
    this.stepping = { direction, target, open: this.openTabs() };
    this.request("tab.focus", { tab_id: target });
  }

  setWindowFocus(focused: boolean): void {
    const bootId = this.state.snapshot?.boot_id;
    if (bootId) this.daemon.setFocus(bootId, focused).catch(() => {});
  }

  /// A catalog shortcut for `event`, run if found. Returns whether it was.
  shortcut(event: KeyLike): boolean {
    const command = this.state.commands.find((c) => c.parsed.some((s) => matches(s, event)));
    if (!command || (IS_MAC && MENU_COMMANDS.has(command.name))) return false;
    // These dialogs hold the focus: a move would hand it to the terminal,
    // where the Esc meant for the dialog would interrupt the agent.
    if (this.state.closeAsk || this.state.alert) return true;
    if (CLOSES_FRONT.has(command.name) && this.viewOpen()) {
      this.closeViews();
      this.focusTerminal();
      return true;
    }
    this.run(command.name);
    return true;
  }

  run(name: string): void {
    switch (name) {
      case "new_command_tab":
        return this.newTab();
      case "open_settings":
        return this.set({ settingsOpen: !this.state.settingsOpen });
      case "prompt_library":
        return this.set({ library: !this.state.library });
      case "add_to_queue":
        return this.togglePanel("queue");
      case "recent_sessions":
        return this.togglePanel("sessions");
      case "doable_tasks":
        return this.togglePanel("doable");
      case "reopen_closed_session":
        return this.reopenSession();
      case "review_changes":
        return this.togglePanel("changes");
      case "browse_files":
        return this.togglePanel("files");
      case "find_workspace":
        return this.set({ sidebar: true, findWorkspace: this.state.findWorkspace + 1 });
      case "switch_sidebar_view":
        return this.set({ sidebar: true, switchSidebarView: this.state.switchSidebarView + 1 });
      case "toggle_sidebar":
        return this.set({ sidebar: !this.state.sidebar });
      case "increase_font_size":
        return this.setFontSize(Math.min(32, this.state.fontSize + 1));
      case "decrease_font_size":
        return this.setFontSize(Math.max(8, this.state.fontSize - 1));
      case "reset_font_size":
        return this.setFontSize(DEFAULT_FONT_SIZE);
      case "next_workspace":
      case "previous_workspace": {
        const snapshot = this.state.snapshot;
        const target =
          snapshot && stepWorkspace(snapshot.workspaces, snapshot.agents, snapshot.focused_workspace_id, name === "next_workspace" ? 1 : -1);
        if (target) this.request("workspace.focus", { workspace_id: target.workspace_id });
        return;
      }
      case "go_back":
        return this.stepTab("back");
      case "go_forward":
        return this.stepTab("forward");
      case "reconnect":
        void this.connect();
        return;
      case "detach":
        void this.detach();
        return;
    }
    const snapshot = this.state.snapshot;
    const request = snapshot && requestFor(name, snapshot, this.stripTabs);
    if (request) this.request(request.method, request.params);
  }

  isWindowCommand(name: string): boolean {
    return isWindowCommand(name);
  }

  /// Set by the tab strip, the only place that knows the order it draws: pins
  /// and the working set it holds still under the pointer both decide it.
  stripTabs: readonly string[] = [];

  /// Set by the terminal view, so closing an overlay hands typing back to it.
  focusTerminal: () => void = () => {};
  /// Set when a hand opens the Queue panel. The panel clears it and puts the
  /// cursor in its prompt box, so only that gesture ever moves the keyboard.
  composerAsked = false;

  /// Set by `App`, which keeps the diff or file open over the terminal.
  closeViews: () => void = () => {};
  /// Whether one of those covers the terminal now.
  viewOpen: () => boolean = () => false;

  /// Opens `panel` in the drawer, or closes it if open: the focus was in the
  /// panel or on its toggle, so closing hands typing back to the terminal.
  /// Hands App a commit to open, once the Changes panel reaches its checkout.
  showCommit: (found: FoundCommit) => void = () => {};

  /// Opens the commit a pane's text names, read from that pane's folder: the
  /// text is only hex digits until Git says otherwise.
  openCommitLink(name: string, paneId: string): void {
    const snapshot = this.state.snapshot;
    const directory = paneDirectory(snapshot?.panes.find((pane) => pane.pane_id === paneId));
    if (!directory) return;
    if (paneId !== snapshot?.focused_pane_id) this.request("pane.focus", { pane_id: paneId });
    this.act(
      findCommit(directory, name).then((found) => {
        if (!found) return this.set({ notice: `No commit ${name} in ${directory}` });
        this.set({ changes: true, files: false, queue: false, queueAuto: false, sessions: false, doable: false });
        this.showCommit(found);
      }),
    );
  }

  /// Hands App a file to open, with the folder of the pane that named it.
  showFile: (found: FoundFile, directory: string) => void = () => {};

  /// Opens the file a pane's text names, read from that pane's folder, in the
  /// file's own checkout, which may be a worktree the pane is not in. A folder
  /// is shown in the file manager.
  openFileLink(name: string, paneId: string, fallback?: string): void {
    const snapshot = this.state.snapshot;
    const directory = paneDirectory(snapshot?.panes.find((pane) => pane.pane_id === paneId));
    if (!directory) return;
    if (paneId !== snapshot?.focused_pane_id) this.request("pane.focus", { pane_id: paneId });
    this.act(
      (async () => {
        // A path read across spaces is a guess: without it on disk, the word alone is meant.
        if (fallback && !(await locateFile(directory, name))) name = fallback;
        const found = await findFile(directory, name);
        if (found) {
          this.set({ files: true, changes: false, queue: false, queueAuto: false, sessions: false, doable: false });
          return this.showFile(found, directory);
        }
        const located = await locateFile(directory, name);
        if (!located) return this.set({ notice: `No file ${name} from ${directory}` });
        if (located.folder) return openLinkFile(located.path, "reveal");
        await this.openLooseFile(located.path);
      })(),
    );
  }

  /// The file or folder a pane's text names, read from that pane's folder, or
  /// null when there is none. `fallback` is the name to try when `name` is not there.
  async locateLinkFile(name: string, paneId: string, fallback?: string): Promise<Located | null> {
    const directory = paneDirectory(this.state.snapshot?.panes.find((pane) => pane.pane_id === paneId));
    if (!directory) return null;
    const located = await locateFile(directory, name).catch(() => null);
    return located || !fallback ? located : locateFile(directory, fallback).catch(() => null);
  }

  /// A file outside any checkout, which the file view cannot hold: an image
  /// shows over the window, anything else opens in its own app.
  private async openLooseFile(path: string): Promise<void> {
    if (!isImagePath(path)) return openLinkFile(path, "default");
    const contents = await readLinkImage(path);
    if (contents.type !== "image") return this.set({ notice: `${path} is too large to show` });
    this.set({ pastedImage: { mime: contents.mime, data: contents.data, title: path.split("/").pop() ?? path } });
  }

  /// Shows the image a pane's `[Image #1]` means, from the transcript of that
  /// pane's Claude Code session.
  openImageLink(paste: number, paneId: string): void {
    const snapshot = this.state.snapshot;
    const agent = snapshot?.agents.find((agent) => agent.pane_id === paneId);
    const session = agent ? sessionOf(agent) : null;
    if (!session) return this.set({ notice: "No Claude Code session in this pane to read the image from" });
    if (paneId !== snapshot?.focused_pane_id) this.request("pane.focus", { pane_id: paneId });
    this.act(
      readPastedImage(session, paste).then((image) => {
        if (!image) return this.set({ notice: `Image #${paste} is not in this session's transcript` });
        this.set({ pastedImage: { ...image, title: `Image #${paste}` } });
      }),
    );
  }

  closePastedImage(): void {
    this.set({ pastedImage: null });
    this.focusTerminal();
  }

  private togglePanel(panel: Drawer): void {
    const open = !this.state[panel];
    this.composerAsked = panel === "queue" && open;
    this.set({ changes: false, files: false, queue: false, queueAuto: false, sessions: false, doable: false, [panel]: open });
    if (!open) this.focusTerminal();
  }

  openQueue(): void {
    if (!this.state.queue || this.state.queueAuto) this.composerAsked = true;
    this.set({ queue: true, queueAuto: false, changes: false, files: false, sessions: false, doable: false });
  }

  openDoable(): void {
    this.set({ doable: true, queue: false, queueAuto: false, changes: false, files: false, sessions: false });
  }

  /// Follows the focused workspace: its queue holding prompts opens the panel
  /// when the drawer is free, and one opened that way closes again once the
  /// focused workspace has none. A panel opened or closed by hand is left be.
  followQueue(busy: boolean): void {
    const { queue, queueAuto, changes, files, sessions, doable } = this.state;
    if (busy && !queue && !changes && !files && !sessions && !doable) this.set({ queue: true, queueAuto: true });
    else if (!busy && queue && queueAuto) this.set({ queue: false, queueAuto: false });
  }

  /// Set by `App`, which knows the focused workspace's folders.
  reopenSession: () => void = () => {};

  /// Set by `App`: closes the outcome ledger's open asks of these sessions.
  needsYouCleared: (sessions: string[]) => void = () => {};

  /// Clear Needs You: drops the agents' outcome tokens and closes their asks in
  /// the ledger, or they would come back as closed-session rows once the tab goes.
  clearNeedsYou(agents: Agent[]): void {
    this.act(invoke("clear_outcome", { panes: agents.map((agent) => agent.pane_id) }));
    this.needsYouCleared(agents.map(sessionOf).filter((id) => id !== null));
  }

  /// Resumes the newest closed session of `folders` in `workspaceId`. Asks at
  /// the key press, so a second press finds the next one back.
  reopenClosed(workspaceId: string | null, folders: string[] | null): void {
    if (!workspaceId || !folders) return this.set({ notice: "Reopen Closed Session works on this computer's workspaces only" });
    this.act(
      readRecentSessions(folders).then((sessions) => {
        const { snapshot, resuming } = this.state;
        const target = snapshot && reopenTarget(sessions, sessionTabs(snapshot), resuming);
        if (target) this.resumeSession(workspaceId, target.id);
        else this.set({ notice: "No closed session to reopen in this workspace" });
      }),
    );
  }

  /// Opens a tab resuming `session`. Its tab comes to the front at once, so any
  /// view over the terminal closes; the answer waits for Claude to take input.
  resumeSession(workspaceId: string, session: string): void {
    if (this.state.resuming.has(session)) return;
    this.set({ resuming: new Set([...this.state.resuming, session]) });
    this.closeViews();
    this.focusTerminal();
    this.act(
      resumeInNewTab(workspaceId, session)
        .then((opened) => {
          if (!opened.ready) this.set({ notice: `Claude is not ready in the new tab: ${opened.note ?? "no reason given"}` });
        })
        .finally(() => {
          const resuming = new Set(this.state.resuming);
          resuming.delete(session);
          this.set({ resuming });
        }),
    );
  }

  /// Resumes, one after another, the sessions a restart of the daemon took,
  /// each in the pane it was in, and says how many came back.
  restoreSessions(saved: OpenSession[]): void {
    const snapshot = this.state.snapshot;
    const entries = snapshot ? restorable(saved, snapshot) : [];
    if (!entries.length) return;
    const sessions = entries.map((entry) => entry.session);
    this.set({ resuming: new Set([...this.state.resuming, ...sessions]) });
    this.set({ notice: `Resuming ${entries.length} session${entries.length === 1 ? "" : "s"} from before the restart…` });
    const restore = async () => {
      const failed: string[] = [];
      for (const entry of entries) {
        await resumeInPane(entry).catch((error) => failed.push(String(error)));
      }
      const resumed = entries.length - failed.length;
      const note = `Resumed ${resumed} of ${entries.length} session${entries.length === 1 ? "" : "s"} from before the restart`;
      this.set({ notice: failed.length ? `${note}: ${failed[0]}` : note });
    };
    this.act(
      restore().finally(() => {
        const resuming = new Set(this.state.resuming);
        for (const session of sessions) resuming.delete(session);
        this.set({ resuming });
      }),
    );
  }

  closeLibrary(): void {
    this.set({ library: false });
  }
}
