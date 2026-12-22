import type { CSSProperties, ReactNode } from "react";
import { type AgentsOrder, activityAt, type ChangedAt, type PlacedAgent, RECENT_MAX, RECENT_MS, type StatusSections } from "../app/agentsView";
import { agentToken } from "../app/attention";
import type { Controller } from "../app/controller";
import { type Outcome, repoName } from "../app/ledger";
import { formatBytes, type PaneMemory } from "../app/memory";
import { agentBytes, isOldAndHeavy, unfinishedNote } from "../app/oldSessions";
import { formatMoment, shortSpan } from "../app/time";
import type { Snapshot } from "../protocol";
import { AgentRow } from "./CardDetails";
import { ChevronIcon } from "./icons";
import { StatusMark } from "./StatusMark";

/// What waits on you from a session no tab holds any more, from the outcome
/// ledger: a row resumes the session, its × says it was dealt with.
export interface ClosedAsks {
  outcomes: Outcome[];
  onResume: (outcome: Outcome) => void;
  onClear: (outcome: Outcome) => void;
}

/// The sidebar's Agents tab: every active agent by what it wants of you,
/// whatever workspace or folded group it is in. Waiting on you first (closed
/// sessions' asks included), then working, then finished, which folds to one
/// line, then the `/loop` sessions, which never stop, then the ones seen lately, so a task marked seen is not lost, then
/// the older idle ones, folded at first. A row
/// names its workspace and goes to the agent's tab. By activity instead, one
/// list of them all, closed sessions' asks too, by when each last did something,
/// or by memory, the heaviest first. That list and Older give each row's idle
/// time and memory instead of its workspace.
export function AgentsView({
  controller,
  snapshot,
  order,
  agents,
  pinned,
  changedAt,
  messageAt,
  memory,
  sections,
  closed,
  doneFolded,
  onFoldDone,
  loopsFolded,
  onFoldLoops,
  recentFolded,
  onFoldRecent,
  olderFolded,
  onFoldOlder,
  onCleanUp,
}: {
  controller: Controller;
  snapshot: Snapshot;
  order: AgentsOrder;
  /// Every agent, in the sidebar's order, for the list by activity.
  agents: readonly PlacedAgent[];
  /// The pinned tabs' ids: their agents' rows carry a pin.
  pinned: ReadonlySet<string>;
  changedAt: ChangedAt;
  /// When each agent's last message was, by pane.
  messageAt: ChangedAt;
  /// Each pane's processes; empty on a remote host.
  memory: PaneMemory;
  sections: StatusSections;
  closed: ClosedAsks;
  doneFolded: boolean;
  onFoldDone: (folded: boolean) => void;
  loopsFolded: boolean;
  onFoldLoops: (folded: boolean) => void;
  recentFolded: boolean;
  onFoldRecent: (folded: boolean) => void;
  olderFolded: boolean;
  onFoldOlder: (folded: boolean) => void;
  /// Opens the Clean up dialog on the older ones; null on a remote host, whose
  /// closed sessions cannot be resumed from here.
  onCleanUp: (() => void) | null;
}) {
  const now = Date.now();
  const row = (placed: PlacedAgent) => (
    <AgentRow key={placed.agent.pane_id} controller={controller} snapshot={snapshot} agent={placed.agent} pinned={pinned} place={placed} />
  );
  const bytesOf = (placed: PlacedAgent) => agentBytes(placed.agent, memory);
  const figuresRow = (placed: PlacedAgent) => (
    <AgentRow
      key={placed.agent.pane_id}
      controller={controller}
      snapshot={snapshot}
      agent={placed.agent}
      pinned={pinned}
      place={placed}
      figures={
        <AgentFigures
          messageAt={messageAt[placed.agent.pane_id]}
          bytes={bytesOf(placed)}
          unfinished={unfinishedNote(agentToken(placed.agent, "attn_outcome"))}
          now={now}
        />
      }
    />
  );
  const closedRow = (outcome: Outcome) => (
    <div key={outcome.id} className="agents-closed-row">
      <button
        className="card-row"
        title={`Closed session · ${repoName(outcome.home)}: ${outcome.note}\n${outcome.session ? "Click to resume the session" : "No session to resume"}`}
        disabled={!outcome.session}
        onClick={() => closed.onResume(outcome)}
      >
        <StatusMark status="blocked" note={outcome.note} />
        <span className="card-row-name">{outcome.note}</span>
        <span className="card-row-note card-row-place" style={{ "--hue": "var(--muted)" } as CSSProperties}>
          {repoName(outcome.home)} · closed
        </span>
      </button>
      <button className="agents-closed-clear" title="Dealt with: stop listing it" aria-label="Clear" onClick={() => closed.onClear(outcome)}>
        ×
      </button>
    </div>
  );
  if (order === "activity") {
    if (agents.length + closed.outcomes.length === 0) return <p className="empty">No agent is open.</p>;
    const listed = [
      ...agents.map((placed) => ({ at: activityAt(placed, changedAt, now), row: () => row(placed) })),
      ...closed.outcomes.map((outcome) => ({ at: outcome.time, row: () => closedRow(outcome) })),
    ].sort((a, b) => b.at - a.at);
    return (
      <div className="agents-view">
        <Section name="By activity" count={listed.length} kind="activity" hint={ACTIVITY_HINT}>
          {listed.map((entry) => entry.row())}
        </Section>
      </div>
    );
  }
  if (order === "memory") {
    if (agents.length === 0) return <p className="empty">No agent is open.</p>;
    const listed = [...agents].sort((a, b) => bytesOf(b) - bytesOf(a));
    return (
      <div className="agents-view">
        <Section name="By memory" count={listed.length} total={sum(listed.map(bytesOf))} kind="memory" hint={MEMORY_HINT}>
          {listed.map(figuresRow)}
        </Section>
      </div>
    );
  }
  const needsYou = sections.needsYou.length + closed.outcomes.length;
  if (needsYou + sections.working.length + sections.done.length + sections.loops.length + sections.recent.length + sections.older.length === 0) {
    return <p className="empty">No agent is working, waiting on you or finished lately.</p>;
  }
  return (
    <div className="agents-view">
      {needsYou > 0 && (
        <Section name="Needs you" count={needsYou} kind="needs-you">
          {sections.needsYou.map(row)}
          {closed.outcomes.map(closedRow)}
        </Section>
      )}
      {sections.working.length > 0 && (
        <Section name="Working" count={sections.working.length} kind="working">
          {sections.working.map(row)}
        </Section>
      )}
      {sections.done.length > 0 && (
        <Section name="Done" count={sections.done.length} kind="done" folded={doneFolded} onFold={onFoldDone}>
          {sections.done.map(row)}
        </Section>
      )}
      {sections.loops.length > 0 && (
        <Section name="Loops" count={sections.loops.length} kind="loops" folded={loopsFolded} onFold={onFoldLoops}>
          {sections.loops.map(row)}
        </Section>
      )}
      {sections.recent.length > 0 && (
        <Section name="Recent" count={sections.recent.length} kind="recent" hint={RECENT_HINT} folded={recentFolded} onFold={onFoldRecent}>
          {sections.recent.map(row)}
        </Section>
      )}
      {sections.older.length > 0 && (
        <Section
          name="Older"
          count={sections.older.length}
          total={sum(sections.older.map(bytesOf))}
          kind="older"
          hint={OLDER_HINT}
          folded={olderFolded}
          onFold={onFoldOlder}
          action={
            onCleanUp && (
              <button className="agents-clean-up" title="Choose old sessions to close, to free their memory" onClick={onCleanUp}>
                Clean up…
              </button>
            )
          }
        >
          {sections.older.map(figuresRow)}
        </Section>
      )}
    </div>
  );
}

const sum = (figures: number[]) => figures.reduce((total, figure) => total + figure, 0);

/// How long an agent has been idle and what it holds, amber when both are a
/// lot, with a flag when it left work open.
function AgentFigures({ messageAt, bytes, unfinished, now }: { messageAt: number | undefined; bytes: number; unfinished: string | null; now: number }) {
  return (
    <span className={`card-row-note agent-figures ${isOldAndHeavy(messageAt, bytes, now) ? "old-heavy" : ""}`}>
      {unfinished && (
        <span className="agent-unfinished" title={unfinished}>
          ⚑
        </span>
      )}
      <span className="agent-idle" title={messageAt === undefined ? undefined : `Last message ${formatMoment(messageAt)}`}>
        {messageAt === undefined ? "" : shortSpan(now - messageAt)}
      </span>
      <span className="agent-bytes">{bytes > 0 ? formatBytes(bytes) : ""}</span>
    </span>
  );
}

/// Recent's head tells what it holds, as the limits set it.
const RECENT_HINT = `Agents that went idle in the last ${RECENT_MS / 3_600_000} hours, ${RECENT_MAX} at most`;
const ACTIVITY_HINT = "Every agent by when it last did something, latest first: at work now, then by when its status last changed";
const OLDER_HINT = `Idle agents still open that went idle more than ${RECENT_MS / 3_600_000} hours ago, latest first, with the time since their last message and the memory they hold`;
const MEMORY_HINT = "Every agent by the memory its pane's processes hold, most first, with the time since its last message";

function Section({
  name,
  count,
  total = 0,
  kind,
  hint,
  folded = false,
  onFold,
  action,
  children,
}: {
  name: string;
  count: number;
  /// The memory its agents hold together; 0 says nothing.
  total?: number;
  kind: string;
  /// Said on hover over the head, before what a click does.
  hint?: string;
  folded?: boolean;
  onFold?: (folded: boolean) => void;
  /// A button beside a head that folds.
  action?: ReactNode;
  children: ReactNode;
}) {
  const counted = total > 0 ? `${count} · ${formatBytes(total)}` : count;
  return (
    <section className={`agents-status agents-${kind}`} aria-label={name}>
      {onFold ? (
        <div className="agents-status-line">
          <button className="group-toggle agents-status-head" aria-expanded={!folded} title={`${hint ? `${hint}\n` : ""}${folded ? "Show" : "Hide"} ${name.toLowerCase()}`} onClick={() => onFold(!folded)}>
            <ChevronIcon />
            <span>
              {name} <span className="agents-count">{counted}</span>
            </span>
          </button>
          {action}
        </div>
      ) : (
        <h3 className="agents-status-head" title={hint}>
          {name} <span className="agents-count">{counted}</span>
        </h3>
      )}
      {!folded && <div className="agents-rows">{children}</div>}
    </section>
  );
}
