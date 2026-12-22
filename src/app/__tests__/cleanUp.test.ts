import { describe, expect, it } from "vitest";
import type { Agent, Pane, Snapshot, Tab, Workspace } from "../../protocol";
import type { PlacedAgent } from "../agentsView";
import { cleanUpRows, closeTargets, emptiedWorkspaces, firstPicks } from "../cleanUp";
import type { ListeningPort } from "../ports";

/// One agent a pane, as `workspace/tab/pane`, with its outcome.
function placed(path: string, outcome: string | null = null): PlacedAgent {
  const [workspace_id, tab_id, pane_id] = path.split("/");
  const agent = { workspace_id, tab_id, pane_id, agent: "claude", agent_status: "idle", tokens: outcome ? [["attn_outcome", outcome]] : [] };
  return { agent: agent as unknown as Agent, workspaceId: workspace_id, label: workspace_id, hue: "red" };
}

function snapshot(...paths: string[]): Snapshot {
  const ids = paths.map((path) => path.split("/"));
  const unique = (list: string[]) => [...new Set(list)];
  return {
    workspaces: unique(ids.map(([w]) => w)).map((workspace_id) => ({ workspace_id }) as Workspace),
    tabs: unique(ids.map(([w, t]) => `${w}/${t}`)).map((id) => ({ workspace_id: id.split("/")[0], tab_id: id.split("/")[1] }) as Tab),
    panes: ids.map(([workspace_id, tab_id, pane_id]) => ({ workspace_id, tab_id, pane_id }) as Pane),
  } as Snapshot;
}

const rowsOf = (agents: PlacedAgent[], ports = new Map<string, ListeningPort[]>()) =>
  cleanUpRows(agents, Object.fromEntries(agents.map((entry, i) => [entry.agent.pane_id, i + 1])), new Map(), ports);

describe("clean up", () => {
  it("lists the longest idle first and leaves out what could not be resumed", () => {
    const rows = cleanUpRows([placed("w/t1/a"), placed("w/t2/b"), placed("w/t3/c")], { a: 20, b: 10 }, new Map(), new Map());
    expect(rows.map((row) => row.paneId)).toEqual(["b", "a"]);
  });

  it("ticks the verified ones, not one left open, silent or serving a port", () => {
    const agents = [placed("w/t1/a", "verified"), placed("w/t2/b", "left: push"), placed("w/t3/c"), placed("w/t4/d", "verified")];
    const ports = new Map([["w", [{ port: 3000, pane: "d" } as ListeningPort]]]);
    const rows = rowsOf(agents, ports);
    expect(rows.at(-1)?.ports).toEqual([3000]);
    expect([...firstPicks(rows, snapshot("w/t1/a", "w/t2/b", "w/t3/c", "w/t4/d"))]).toEqual(["a"]);
  });

  it("does not tick a pinned tab's session", () => {
    const rows = rowsOf([placed("w/t1/a", "verified"), placed("w/t2/b", "verified"), placed("w/t3/c")]);
    expect([...firstPicks(rows, snapshot("w/t1/a", "w/t2/b", "w/t3/c"), new Set(["t1"]))]).toEqual(["b"]);
  });

  it("does not tick a workspace away: its latest stays", () => {
    const rows = rowsOf([placed("w/t1/a", "verified"), placed("w/t2/b", "verified")]);
    expect([...firstPicks(rows, snapshot("w/t1/a", "w/t2/b"))]).toEqual(["a"]);
  });

  it("closes a tab whole only when all its panes go", () => {
    const now = snapshot("w/t1/a", "w/t2/b", "w/t2/shell", "w/t3/c", "w/t3/d");
    expect(closeTargets(new Set(["a", "b", "c", "d"]), now)).toEqual({ tabs: ["t1", "t3"], panes: ["b"] });
  });

  it("says which workspaces would go with their last tab", () => {
    const now = snapshot("w/t1/a", "w/t2/b", "v/t3/c", "v/t3/shell");
    expect(emptiedWorkspaces(new Set(["a", "b", "c"]), now)).toEqual(["w"]);
    expect(emptiedWorkspaces(new Set(["a"]), now)).toEqual([]);
  });
});
