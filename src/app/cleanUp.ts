// Closing old sessions in one go: which idle agents the Clean up dialog lists,
// which it ticks to start with, and what closing the ticked ones takes.

import type { Snapshot } from "../protocol";
import type { ChangedAt, PlacedAgent } from "./agentsView";
import { agentToken, verifiedDone } from "./attention";
import type { PaneMemory } from "./memory";
import { agentBytes, unfinishedNote } from "./oldSessions";
import type { ListeningPort } from "./ports";

export interface CleanUpRow {
  placed: PlacedAgent;
  paneId: string;
  messageAt: number;
  bytes: number;
  /// Said done, and Git agreed.
  verified: boolean;
  /// What it left open; null when nothing is known to be.
  unfinished: string | null;
  /// Ports its pane's servers listen on, which closing it stops.
  ports: number[];
}

/// The idle agents that can be closed and resumed later, longest idle first.
/// One whose transcript was not found is left out: it could not be resumed.
export function cleanUpRows(
  idle: readonly PlacedAgent[],
  messageAt: ChangedAt,
  memory: PaneMemory,
  ports: ReadonlyMap<string, ListeningPort[]>,
): CleanUpRow[] {
  return idle
    .flatMap((placed) => {
      const paneId = placed.agent.pane_id;
      const at = messageAt[paneId];
      if (at === undefined) return [];
      const row: CleanUpRow = {
        placed,
        paneId,
        messageAt: at,
        bytes: agentBytes(placed.agent, memory),
        verified: verifiedDone(placed.agent),
        unfinished: unfinishedNote(agentToken(placed.agent, "attn_outcome")),
        ports: (ports.get(placed.workspaceId) ?? []).filter((port) => port.pane === paneId).map((port) => port.port),
      };
      return [row];
    })
    .sort((a, b) => a.messageAt - b.messageAt);
}

/// What closing these panes takes: a tab whose every pane goes closes whole,
/// and a tab with other panes loses only the agent's.
export function closeTargets(panes: ReadonlySet<string>, snapshot: Snapshot): { tabs: string[]; panes: string[] } {
  const going = snapshot.panes.filter((pane) => panes.has(pane.pane_id));
  const whole = (tabId: string) => snapshot.panes.every((pane) => pane.tab_id !== tabId || panes.has(pane.pane_id));
  return {
    tabs: [...new Set(going.map((pane) => pane.tab_id))].filter(whole),
    panes: going.filter((pane) => !whole(pane.tab_id)).map((pane) => pane.pane_id),
  };
}

/// The workspaces closing these panes would take with it, by id: Herdr closes
/// one with its last tab.
export function emptiedWorkspaces(panes: ReadonlySet<string>, snapshot: Snapshot): string[] {
  const closing = new Set(closeTargets(panes, snapshot).tabs);
  return snapshot.workspaces
    .map((workspace) => workspace.workspace_id)
    .filter((id) => {
      const tabs = snapshot.tabs.filter((tab) => tab.workspace_id === id);
      return tabs.length > 0 && tabs.every((tab) => closing.has(tab.tab_id));
    });
}

/// What starts ticked: the verified ones that serve nothing and whose tab is
/// not in `pinned`, less the latest of a workspace they would otherwise close.
export function firstPicks(rows: readonly CleanUpRow[], snapshot: Snapshot, pinned: ReadonlySet<string> = new Set()): Set<string> {
  const kept = (row: CleanUpRow) => pinned.has(row.placed.agent.tab_id);
  const picks = new Set(rows.filter((row) => row.verified && row.ports.length === 0 && !kept(row)).map((row) => row.paneId));
  for (const workspace of emptiedWorkspaces(picks, snapshot)) {
    const latest = rows.filter((row) => row.placed.workspaceId === workspace && picks.has(row.paneId)).at(-1);
    if (latest) picks.delete(latest.paneId);
  }
  return picks;
}
