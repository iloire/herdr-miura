import { describe, expect, it } from "vitest";
import type { Agent, AgentStatus } from "../../protocol";
import { activityAt, loadSidebarView, nextOrder, type PlacedAgent, RECENT_MAX, RECENT_MS, STAMP_MS, saveSidebarView, stampChanges, statusKeys, statusSections } from "../agentsView";

function memory(initial: string | null = null) {
  let value = initial;
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      value = next;
    },
  };
}

function placed(pane_id: string, agent_status: AgentStatus, over: Partial<Agent> = {}): PlacedAgent {
  return {
    workspaceId: "w",
    label: "work",
    hue: "red",
    agent: {
      pane_id,
      workspace_id: "w",
      tab_id: "t",
      name: null,
      display_agent: null,
      agent: "claude",
      title: null,
      terminal_title_stripped: null,
      agent_status,
      state_change_seq: 1,
      tokens: [],
      focused: false,
      ...over,
    },
  };
}

const panes = (list: PlacedAgent[]) => list.map((entry) => entry.agent.pane_id);

describe("sidebar view", () => {
  it("starts on the workspaces with finished agents folded", () => {
    expect(loadSidebarView(memory())).toEqual({ view: "workspaces", order: "status", doneFolded: true, loopsFolded: false, recentFolded: false, olderFolded: true });
  });

  it("remembers the view and the fold", () => {
    const storage = memory();
    saveSidebarView({ view: "agents", order: "activity", doneFolded: false, loopsFolded: true, recentFolded: true, olderFolded: false }, storage);
    expect(loadSidebarView(storage)).toEqual({ view: "agents", order: "activity", doneFolded: false, loopsFolded: true, recentFolded: true, olderFolded: false });
  });

  it("treats a stored value it cannot read as the default", () => {
    expect(loadSidebarView(memory("not json"))).toEqual({ view: "workspaces", order: "status", doneFolded: true, loopsFolded: false, recentFolded: false, olderFolded: true });
    expect(loadSidebarView(memory('{"view":"tabs","doneFolded":1}'))).toEqual({ view: "workspaces", order: "status", doneFolded: true, loopsFolded: false, recentFolded: false, olderFolded: true });
  });
});

describe("status sections", () => {
  it("sorts agents by what they want of you, keeping their order", () => {
    const sections = statusSections([
      placed("a", "done"),
      placed("b", "working"),
      placed("c", "blocked"),
      placed("d", "idle"),
      placed("e", "done"),
      placed("f", "unknown"),
    ]);
    expect(panes(sections.needsYou)).toEqual(["c"]);
    expect(panes(sections.working)).toEqual(["b", "f"]);
    expect(panes(sections.done)).toEqual(["a", "e"]);
  });

  it("puts a finished agent that asked for you with the ones waiting on you", () => {
    const ask = { tokens: [["attn_outcome", "you: run it"]] as [string, string][] };
    const sections = statusSections([placed("a", "done", ask), placed("b", "idle", ask)]);
    expect(panes(sections.needsYou)).toEqual(["a", "b"]);
    expect(sections.done).toEqual([]);
  });
});

describe("loop sections", () => {
  const loop = { tokens: [["attn_loop", "↻ loop 14:32"]] as [string, string][] };

  it("keeps loops apart whatever their status, unless one waits on you", () => {
    const sections = statusSections(
      [placed("a", "done", loop), placed("b", "working", loop), placed("c", "idle", loop), placed("d", "blocked", loop), placed("e", "done")],
      { c: 1 },
      2,
    );
    expect(panes(sections.loops)).toEqual(["a", "b", "c"]);
    expect(panes(sections.needsYou)).toEqual(["d"]);
    expect(panes(sections.done)).toEqual(["e"]);
    expect(sections.working).toEqual([]);
    expect(sections.recent).toEqual([]);
  });
});

describe("recent agents", () => {
  const agent = (pane: string, status: AgentStatus) => placed(pane, status).agent;

  it("lists idle agents that went idle lately, latest first", () => {
    const now = RECENT_MS * 2;
    const sections = statusSections(
      [placed("a", "idle"), placed("b", "idle"), placed("c", "idle"), placed("d", "done")],
      { a: now - 1000, b: now - 10, c: now - RECENT_MS, d: now },
      now,
    );
    expect(panes(sections.recent)).toEqual(["b", "a"]);
    expect(panes(sections.older)).toEqual(["c"]);
    expect(panes(sections.done)).toEqual(["d"]);
  });

  it("lists a few at most", () => {
    const many = Array.from({ length: RECENT_MAX + 3 }, (_, i) => placed(`p${i}`, "idle"));
    const since = Object.fromEntries(many.map((entry, i) => [entry.agent.pane_id, i]));
    const sections = statusSections([placed("unseen", "idle"), ...many], since, 100);
    expect(sections.recent).toHaveLength(RECENT_MAX);
    expect(panes(sections.older)).toEqual(["p2", "p1", "p0", "unseen"]);
  });

  it("lists in Older all the rest, by their last message", () => {
    const many = Array.from({ length: 40 }, (_, i) => placed(`p${i}`, "idle"));
    const messages = Object.fromEntries(many.map((entry, i) => [entry.agent.pane_id, i + 1]));
    const { older } = statusSections([placed("unknown", "idle"), ...many], {}, RECENT_MS * 2, messages);
    expect(older).toHaveLength(41);
    expect(panes(older).slice(0, 2)).toEqual(["p39", "p38"]);
    expect(panes(older).at(-1)).toBe("unknown");
  });

  it("steps through the orders, without memory on a remote host", () => {
    expect([nextOrder("status", true), nextOrder("activity", true), nextOrder("memory", true)]).toEqual(["activity", "memory", "status"]);
    expect(nextOrder("activity", false)).toBe("status");
  });

  it("stamps an agent whose status or run changed", () => {
    const before = statusKeys([agent("a", "done"), agent("b", "working"), agent("c", "idle"), agent("d", "idle")]);
    const now = [agent("a", "idle"), agent("b", "working"), agent("c", "idle"), { ...agent("d", "idle"), state_change_seq: 2 }, agent("new", "idle")];
    expect(stampChanges({}, "boot", before, now, 50)).toEqual({ boot: { a: 50, d: 50 } });
  });

  it("returns the same record when nothing changes", () => {
    const records = { boot: { a: 40 } };
    expect(stampChanges(records, "boot", statusKeys([agent("a", "idle")]), [agent("a", "idle")], 50)).toBe(records);
  });

  it("drops stale stamps and gone panes of this boot, keeping other boots'", () => {
    const records = { boot: { a: 40, gone: 40, old: 0 }, other: { x: 45 } };
    const next = stampChanges(records, "boot", new Map(), [agent("a", "idle"), agent("old", "idle")], STAMP_MS + 1);
    expect(next).toEqual({ boot: { a: 40 }, other: { x: 45 } });
  });

  it("dates an agent at work now and the others by their last change", () => {
    expect(activityAt(placed("w", "working"), { w: 5 }, 100)).toBe(100);
    expect(activityAt(placed("d", "done"), { d: 5 }, 100)).toBe(5);
    expect(activityAt(placed("i", "idle"), {}, 100)).toBe(0);
  });
});
