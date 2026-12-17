// How long each agent has been idle and what it holds in memory, so the old and
// heavy sessions stand out in the Agents tab.

import type { Agent } from "../protocol";
import type { ChangedAt } from "./agentsView";
import { type PaneMemory, totalBytes } from "./memory";
import { type SessionUsage, sessionOf } from "./sessionUsage";

/// Idle this long and holding this much, a session is worth closing.
export const OLD_MS = 3 * 24 * 60 * 60_000;
export const HEAVY_BYTES = 200 * 1024 * 1024;

/// When each agent's last message was, by pane, in epoch milliseconds; a pane
/// whose transcript is not known here is absent.
export function messageTimes(agents: readonly Agent[], usages: ReadonlyMap<string, SessionUsage | null>): ChangedAt {
  const times: Record<string, number> = {};
  for (const agent of agents) {
    const session = sessionOf(agent);
    const at = session === null ? null : usages.get(session)?.message_at;
    if (at != null) times[agent.pane_id] = at * 1000;
  }
  return times;
}

/// What the processes of an agent's pane hold.
export function agentBytes(agent: Agent, memory: PaneMemory): number {
  return totalBytes(memory.get(agent.pane_id) ?? []);
}

export function isOldAndHeavy(messageAt: number | undefined, bytes: number, now: number): boolean {
  return messageAt !== undefined && now - messageAt >= OLD_MS && bytes >= HEAVY_BYTES;
}

/// What an agent left open when it last stopped: the note of `herdr-outcome
/// left`, or of a done Git did not confirm. Null when it said neither.
export function unfinishedNote(outcome: string | null): string | null {
  const match = outcome?.match(/^(left|unverified):\s*(.*)$/s);
  if (!match) return null;
  return match[1] === "left" ? `Left: ${match[2]}` : `Not verified: ${match[2]}`;
}
