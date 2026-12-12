// Notes when agents change status, for the Agents tab's Recent section and its
// order by activity.

import { useEffect, useRef, useState } from "react";
import type { Snapshot } from "../protocol";
import { type ChangedAt, loadRecent, saveRecent, stampChanges, statusKeys } from "./agentsView";

/// When each agent of `snapshot` (a `seenSnapshot`, so marking seen counts as
/// going idle) last changed status, as far as this window has watched.
export function useRecent(snapshot: Snapshot | null): ChangedAt {
  const [records, setRecords] = useState(loadRecent);
  const keys = useRef<Map<string, string> | null>(null);
  const bootId = snapshot?.boot_id;

  useEffect(() => {
    if (!snapshot) return;
    // A first snapshot has nothing before it to have changed from.
    const previous = keys.current ?? statusKeys(snapshot.agents);
    keys.current = statusKeys(snapshot.agents);
    setRecords((current) => {
      const next = stampChanges(current, snapshot.boot_id, previous, snapshot.agents, Date.now());
      if (next !== current) saveRecent(next);
      return next;
    });
  }, [snapshot]);

  return (bootId && records[bootId]) || {};
}
