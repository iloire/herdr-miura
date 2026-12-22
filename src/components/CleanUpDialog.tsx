import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { agentCountsByTab, agentRowName } from "../app/attention";
import { type CleanUpRow, emptiedWorkspaces, firstPicks } from "../app/cleanUp";
import { formatBytes } from "../app/memory";
import { isOldAndHeavy } from "../app/oldSessions";
import { formatMoment, shortSpan } from "../app/time";
import type { Snapshot } from "../protocol";
import { PinMark } from "./PinMark";

const LIST = new Intl.ListFormat("en");

/// The old idle sessions with a tick each, and one button to close the ticked
/// ones. `rows` keeps up with the agents while it is open, so one that starts
/// working leaves the list, ticked or not, and is not closed.
export function CleanUpDialog({
  rows,
  snapshot,
  pinned,
  onCloseSessions,
  onClose,
}: {
  rows: readonly CleanUpRow[];
  snapshot: Snapshot;
  /// The pinned tabs' ids: their sessions carry a pin and start unticked.
  pinned: ReadonlySet<string>;
  /// Closes these agents' panes.
  onCloseSessions: (panes: ReadonlySet<string>) => void;
  onClose: () => void;
}) {
  const [opener] = useState(() => document.activeElement as HTMLElement | null);
  useEffect(() => () => opener?.focus(), [opener]);
  const [picks, setPicks] = useState(() => firstPicks(rows, snapshot, pinned));
  const now = Date.now();
  const counts = agentCountsByTab(snapshot);
  const picked = rows.filter((row) => picks.has(row.paneId));
  const going = new Set(picked.map((row) => row.paneId));
  const bytes = (list: readonly CleanUpRow[]) => list.reduce((total, row) => total + row.bytes, 0);
  const emptied = emptiedWorkspaces(going, snapshot).map((id) => snapshot.workspaces.find((workspace) => workspace.workspace_id === id)?.label ?? id);
  const all = picked.length === rows.length;
  const toggle = (paneId: string) =>
    setPicks((current) => {
      const next = new Set(current);
      if (!next.delete(paneId)) next.add(paneId);
      return next;
    });
  return createPortal(
    <div className="palette-backdrop" onMouseDown={onClose}>
      <div
        className="palette worktrees-dialog memory-dialog"
        role="dialog"
        aria-labelledby="clean-up-title"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.key === "Escape" && onClose()}
      >
        <header className="worktrees-head">
          <div className="worktrees-heading">
            <span className="worktrees-eyebrow">Memory · old sessions</span>
            <h2 id="clean-up-title">Clean up</h2>
            <p className="worktrees-summary">
              {rows.length} idle {rows.length === 1 ? "session holds" : "sessions hold"} {formatBytes(bytes(rows))}. Those verified done start ticked, unless pinned.
            </p>
          </div>
          <button autoFocus className="worktrees-close" aria-label="Close" title="Close (Esc)" onClick={onClose}>
            ×
          </button>
        </header>
        {rows.length === 0 ? (
          <p className="memory-empty">No old session left to close.</p>
        ) : (
          <ol className="memory-list">
            {rows.map((row) => (
              <li key={row.paneId}>
                <label className="memory-row clean-up-row">
                  <input type="checkbox" checked={picks.has(row.paneId)} onChange={() => toggle(row.paneId)} />
                  <span className="memory-name">
                    <strong>
                      {pinned.has(row.placed.agent.tab_id) && <PinMark />}
                      {agentRowName(row.placed.agent, snapshot.tabs, counts)}
                    </strong>
                    <small>
                      <span className="memory-tab">{row.placed.label}</span>
                      {row.unfinished ? <span className="clean-up-left">⚑ {row.unfinished}</span> : row.verified ? "Verified done" : "Didn't say how it ended"}
                      {row.ports.length > 0 && <span className="clean-up-left"> · serving :{row.ports.join(", :")}</span>}
                    </small>
                  </span>
                  <span className={`card-row-note agent-figures ${isOldAndHeavy(row.messageAt, row.bytes, now) ? "old-heavy" : ""}`}>
                    <span className="agent-idle" title={`Last message ${formatMoment(row.messageAt)}`}>
                      {shortSpan(now - row.messageAt)}
                    </span>
                    <span className="agent-bytes">{row.bytes > 0 ? formatBytes(row.bytes) : ""}</span>
                  </span>
                </label>
              </li>
            ))}
          </ol>
        )}
        <footer className="clean-up-foot">
          <p>
            Closed sessions stay in the Sessions panel, where you can resume them. Text typed but not sent is lost.
            {emptied.length > 0 && (
              <strong>
                {" "}
                This also closes the {emptied.length === 1 ? "workspace" : "workspaces"} {LIST.format(emptied)}: no tab would be left.
              </strong>
            )}
          </p>
          <div className="host-key-actions">
            {rows.length > 0 && (
              <button className="host-key-button" onClick={() => setPicks(all ? new Set() : new Set(rows.map((row) => row.paneId)))}>
                {all ? "Untick all" : "Tick all"}
              </button>
            )}
            <button className="host-key-button primary" disabled={picked.length === 0} onClick={() => onCloseSessions(going)}>
              {picked.length === 0 ? "Close sessions" : `Close ${picked.length}, free ${formatBytes(bytes(picked))}`}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
