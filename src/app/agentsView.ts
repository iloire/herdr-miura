// The sidebar's two views of the same agents: by workspace (its folders) or by
// status (the Agents tab). Which one shows, and whether the Agents tab's Done
// list is folded, are this window's, kept in its storage as the sort order is.

import type { Agent } from "../protocol";
import { loopTag, shownStatus } from "./attention";

const KEY = "sidebar-view";

export type SidebarView = "workspaces" | "agents";

/// How the Agents tab lists them: in sections by status, or in one list by
/// when each last did something, latest first, or by the memory each holds.
export type AgentsOrder = "status" | "activity" | "memory";

/// The order a click on the head's button goes to. A remote host's processes
/// are not scanned, so memory is passed over there.
export function nextOrder(order: AgentsOrder, local: boolean): AgentsOrder {
  if (order === "status") return "activity";
  return order === "activity" && local ? "memory" : "status";
}

export interface SidebarViewState {
  view: SidebarView;
  order: AgentsOrder;
  /// Finished agents fold to one line by default: they only want a look.
  doneFolded: boolean;
  loopsFolded: boolean;
  recentFolded: boolean;
  /// Older idle agents only fill the tab: folded at first.
  olderFolded: boolean;
}

const DEFAULT: SidebarViewState = { view: "workspaces", order: "status", doneFolded: true, loopsFolded: false, recentFolded: false, olderFolded: true };

export function loadSidebarView(storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage): SidebarViewState {
  try {
    const value: unknown = JSON.parse(storage?.getItem(KEY) ?? "{}");
    const record = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
    return {
      view: record.view === "agents" ? "agents" : "workspaces",
      order: record.order === "activity" || record.order === "memory" ? record.order : "status",
      doneFolded: typeof record.doneFolded === "boolean" ? record.doneFolded : DEFAULT.doneFolded,
      loopsFolded: typeof record.loopsFolded === "boolean" ? record.loopsFolded : DEFAULT.loopsFolded,
      recentFolded: typeof record.recentFolded === "boolean" ? record.recentFolded : DEFAULT.recentFolded,
      olderFolded: typeof record.olderFolded === "boolean" ? record.olderFolded : DEFAULT.olderFolded,
    };
  } catch {
    return { ...DEFAULT };
  }
}

export function saveSidebarView(state: SidebarViewState, storage: Pick<Storage, "setItem"> | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(KEY, JSON.stringify(state));
  } catch {
    // A view that does not stick is only a convenience lost.
  }
}

/// An active agent with the workspace it belongs to, for its row.
export interface PlacedAgent {
  agent: Agent;
  workspaceId: string;
  label: string;
  hue: string;
}

export interface StatusSections {
  needsYou: PlacedAgent[];
  working: PlacedAgent[];
  done: PlacedAgent[];
  /// Sessions `/loop` will run again, whether ticking or between ticks: they
  /// stay active for good, so they keep out of Working and Done.
  loops: PlacedAgent[];
  /// Idle ones that worked lately, latest first: what was just marked seen.
  recent: PlacedAgent[];
  /// The other idle agents still open, latest first.
  older: PlacedAgent[];
}

/// Active agents by what they want of you: waiting on you, still working, or
/// finished unseen, with loops apart unless one waits on you. Each keeps the order it came in, the sidebar's. An agent
/// whose status Herdr cannot tell goes with the working ones: it is not idle.
/// Idle agents go to Recent while `idleSince` has them within the last
/// `RECENT_MS`, latest first and `RECENT_MAX` at most; the other idle ones go
/// to Older, all of them, by their last message in `messageAt`, latest first
/// (those with no known time last).
export function statusSections(
  agents: readonly PlacedAgent[],
  idleSince: ChangedAt = {},
  now = Date.now(),
  messageAt: ChangedAt = {},
): StatusSections {
  const sections: StatusSections = { needsYou: [], working: [], done: [], loops: [], recent: [], older: [] };
  for (const placed of agents) {
    const status = shownStatus(placed.agent);
    if (status !== "blocked" && loopTag(placed.agent) !== null) sections.loops.push(placed);
    else if (status === "idle") {
      const since = idleSince[placed.agent.pane_id];
      (since !== undefined && now - since < RECENT_MS ? sections.recent : sections.older).push(placed);
    } else if (status === "blocked") sections.needsYou.push(placed);
    else if (status === "done") sections.done.push(placed);
    else sections.working.push(placed);
  }
  const at = (placed: PlacedAgent) => idleSince[placed.agent.pane_id] ?? 0;
  const recent = sections.recent.sort((a, b) => at(b) - at(a));
  sections.recent = recent.slice(0, RECENT_MAX);
  // A stable sort keeps the unstamped ones, oldest of all, in the sidebar's order.
  const last = (placed: PlacedAgent) => messageAt[placed.agent.pane_id] ?? at(placed);
  sections.older = [...recent.slice(RECENT_MAX), ...sections.older].sort((a, b) => last(b) - last(a));
  return sections;
}

/// How long an agent stays in Recent once it goes idle, and how many it lists.
export const RECENT_MS = 12 * 60 * 60_000;
export const RECENT_MAX = 10;
/// How long a stamp is kept.
export const STAMP_MS = 24 * 60 * 60_000;

const RECENT_KEY = "recent-agents";

/// When each agent's status last changed, by pane, in epoch milliseconds: for
/// an idle one, when it went idle. The snapshot has no time for it, so the
/// window notes it as it sees it happen.
export type ChangedAt = Readonly<Record<string, number>>;

/// The `ChangedAt` of each daemon boot, by boot id, kept in this window's
/// storage so a restart (Edge's, at every commit) does not empty Recent.
export type RecentRecords = Readonly<Record<string, ChangedAt>>;

export function loadRecent(storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage): RecentRecords {
  try {
    const value: unknown = JSON.parse(storage?.getItem(RECENT_KEY) ?? "{}");
    return value && typeof value === "object" ? (value as RecentRecords) : {};
  } catch {
    return {};
  }
}

export function saveRecent(records: RecentRecords, storage: Pick<Storage, "setItem"> | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(RECENT_KEY, JSON.stringify(records));
  } catch {
    // Recent only starts over at the next launch.
  }
}

/// `records` with the agents of boot `bootId` whose status moved since
/// `previous` (their `statusKeys`, by pane) stamped `now`, without stamps older
/// than `STAMP_MS` or of panes this boot no longer has. A pane `previous` does
/// not know is not stamped: a first snapshot has nothing to have changed from.
/// The same object when nothing changes.
export function stampChanges(
  records: RecentRecords,
  bootId: string,
  previous: ReadonlyMap<string, string>,
  agents: readonly Agent[],
  now: number,
): RecentRecords {
  const live = new Set(agents.map((agent) => agent.pane_id));
  let changed = false;
  const next: Record<string, ChangedAt> = {};
  for (const [boot, panes] of Object.entries(records)) {
    const kept = Object.entries(panes).filter(([pane, at]) => now - at < STAMP_MS && (boot !== bootId || live.has(pane)));
    if (kept.length !== Object.keys(panes).length) changed = true;
    if (kept.length > 0) next[boot] = Object.fromEntries(kept);
  }
  for (const [pane, key] of statusKeys(agents)) {
    const before = previous.get(pane);
    if (before !== undefined && before !== key) {
      next[bootId] = { ...next[bootId], [pane]: now };
      changed = true;
    }
  }
  return changed ? next : records;
}

/// Each agent's shown status and run, by pane, for the next `stampChanges`:
/// a new run counts as a change even when the status reads the same.
export function statusKeys(agents: readonly Agent[]): Map<string, string> {
  return new Map(agents.map((agent) => [agent.pane_id, `${shownStatus(agent)}:${agent.state_change_seq}`]));
}

/// When an agent last did something: now for one at work, otherwise when its
/// status last changed, 0 when this window never saw it change.
export function activityAt(placed: PlacedAgent, changedAt: ChangedAt, now = Date.now()): number {
  const status = shownStatus(placed.agent);
  return status === "working" || status === "unknown" ? now : (changedAt[placed.agent.pane_id] ?? 0);
}
