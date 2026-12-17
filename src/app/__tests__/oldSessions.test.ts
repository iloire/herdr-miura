import { describe, expect, it } from "vitest";
import type { Agent } from "../../protocol";
import type { PaneMemory } from "../memory";
import { agentBytes, HEAVY_BYTES, isOldAndHeavy, messageTimes, OLD_MS, unfinishedNote } from "../oldSessions";
import type { SessionUsage } from "../sessionUsage";
import { shortSpan } from "../time";

const agent = (pane_id: string, session: string | null): Agent => ({
  pane_id,
  workspace_id: "w",
  tab_id: "t",
  name: null,
  display_agent: null,
  agent: "claude",
  title: null,
  terminal_title_stripped: null,
  agent_status: "idle",
  state_change_seq: 1,
  tokens: session ? [["claude_session", session]] : [],
  focused: false,
});

const usage = (message_at: number | null): SessionUsage => ({
  model: null,
  context: 0,
  minutes: [],
  written_at: 900,
  message_at,
  started_at: null,
  prompt: null,
  cwds: [],
  edited: [],
});

describe("old sessions", () => {
  it("times each agent by its session's last message, not its file", () => {
    const usages = new Map([["s1", usage(60)], ["s2", usage(null)], ["s3", null]]);
    expect(messageTimes([agent("a", "s1"), agent("b", "s2"), agent("c", "s3"), agent("d", null)], usages)).toEqual({ a: 60_000 });
  });

  it("adds up what a pane's processes hold", () => {
    const memory: PaneMemory = new Map([["a", [1, 2].map((pid) => ({ pid, name: "p", command: "p", bytes: 10 }))]]);
    expect(agentBytes(agent("a", null), memory)).toBe(20);
    expect(agentBytes(agent("b", null), memory)).toBe(0);
  });

  it("marks only a session both old and heavy", () => {
    expect(isOldAndHeavy(0, HEAVY_BYTES, OLD_MS)).toBe(true);
    expect(isOldAndHeavy(1, HEAVY_BYTES, OLD_MS)).toBe(false);
    expect(isOldAndHeavy(0, HEAVY_BYTES - 1, OLD_MS)).toBe(false);
    expect(isOldAndHeavy(undefined, HEAVY_BYTES, OLD_MS)).toBe(false);
  });

  it("tells work left open from the outcome", () => {
    expect(unfinishedNote("left: push it")).toBe("Left: push it");
    expect(unfinishedNote("unverified: 4 uncommitted files")).toBe("Not verified: 4 uncommitted files");
    expect(unfinishedNote("verified")).toBeNull();
    expect(unfinishedNote(null)).toBeNull();
  });

  it("shortens a span to its largest unit", () => {
    expect([shortSpan(1000), shortSpan(90 * 60_000), shortSpan(OLD_MS + 3_600_000)]).toEqual(["<1m", "1h", "3d"]);
  });
});
