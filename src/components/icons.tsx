// Small line icons for menus, 16 px in currentColor.

const LINE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      {children}
    </svg>
  );
}

/// Points right; a card turns it down while its details show.
export const ChevronIcon = () => (
  <Icon>
    <path d="m6 4 4 4-4 4" {...LINE} />
  </Icon>
);

export const CodeIcon = () => (
  <Icon>
    <path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" {...LINE} />
  </Icon>
);

export const BranchIcon = () => (
  <Icon>
    <circle cx="4.5" cy="3.5" r="1.5" {...LINE} />
    <circle cx="4.5" cy="12.5" r="1.5" {...LINE} />
    <circle cx="11.5" cy="5" r="1.5" {...LINE} />
    <path d="M4.5 5v6M11.5 6.5c0 3-7 2-7 4.5" {...LINE} />
  </Icon>
);

export const OpenIcon = () => (
  <Icon>
    <path d="M9 2.5h4.5V7M13.5 2.5 7.5 8.5M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" {...LINE} />
  </Icon>
);

export const CopyIcon = () => (
  <Icon>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" {...LINE} />
    <path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" {...LINE} />
  </Icon>
);

export const CheckIcon = () => (
  <Icon>
    <path d="m3 8.5 3.25 3.25L13 5" {...LINE} />
  </Icon>
);

/// A clock with its hand running back, for what came before.
export const HistoryIcon = () => (
  <Icon>
    <path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.8L2.75 5.75M2.75 2.75v3h3M8 5v3.25l2.25 1.25" {...LINE} />
  </Icon>
);

export const TerminalIcon = () => (
  <Icon>
    <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.5" {...LINE} />
    <path d="m4.5 6 2 2-2 2M8.5 10h3" {...LINE} />
  </Icon>
);

/// Workspaces in the order you dragged them.
export const HandOrderIcon = () => (
  <Icon>
    <path d="M3 4.5h10M3 8h10M3 11.5h10" {...LINE} />
  </Icon>
);

/// Workspaces with what needs you on top.
export const AttentionOrderIcon = () => (
  <Icon>
    <path d="M3 4.5h10M3 8h7M3 11.5h4" {...LINE} />
  </Icon>
);

/// Agents by when they last did something.
export const ActivityOrderIcon = () => (
  <Icon>
    <circle cx="8" cy="8" r="5.5" {...LINE} />
    <path d="M8 5v3l2 1.5" {...LINE} />
  </Icon>
);

/// Agents by the memory they hold: a chip.
export const MemoryOrderIcon = () => (
  <Icon>
    <path d="M4.5 4.5h7v7h-7Z M6.5 2v2.5M9.5 2v2.5M6.5 11.5V14M9.5 11.5V14M2 6.5h2.5M2 9.5h2.5M11.5 6.5H14M11.5 9.5H14" {...LINE} />
  </Icon>
);

/// A pinned tab.
export const PinIcon = () => (
  <Icon>
    <path d="M10 2.5 13.5 6l-2 .75-2.25 2.25.25 3L8 13.5 2.5 8 4 6.5l3 .25L9.25 4.5Z M5.25 10.75 2.5 13.5" {...LINE} />
  </Icon>
);

/// A server listening on a port.
export const GlobeIcon = () => (
  <Icon>
    <circle cx="8" cy="8" r="6" {...LINE} />
    <path d="M2 8h12M8 2c-2 2-2 10 0 12M8 2c2 2 2 10 0 12" {...LINE} />
  </Icon>
);

/// A folder in the Files tree.
export const FolderIcon = () => (
  <Icon>
    <path d="M2 4.5a1 1 0 0 1 1-1h3l1.5 1.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1Z" {...LINE} />
  </Icon>
);

/// One commit leading to the next: the Changes panel.
export const ChangesIcon = () => (
  <Icon>
    <circle cx="4" cy="3.75" r="1.75" {...LINE} />
    <circle cx="12" cy="12" r="1.75" {...LINE} />
    <path d="M4 5.5v3A3.5 3.5 0 0 0 7.5 12h2.75M8.5 10l2 2-2 2" {...LINE} />
  </Icon>
);

/// A page with its corner folded: the Files panel, and a file in its tree.
export const FileIcon = () => (
  <Icon>
    <path d="M4.25 1.75H9l4 4V13a1.25 1.25 0 0 1-1.25 1.25h-7.5A1.25 1.25 0 0 1 3 13V3a1.25 1.25 0 0 1 1.25-1.25ZM9 1.75V4.5a1.25 1.25 0 0 0 1.25 1.25H13" {...LINE} />
  </Icon>
);

/// A tab with a plus in it, so it can't pass for the × that closes a tab.
export const NewTabIcon = () => (
  <Icon>
    <path d="M1.5 13.25h13M3.25 13.25V4.25a1.5 1.5 0 0 1 1.5-1.5h6.5a1.5 1.5 0 0 1 1.5 1.5v9M8 5.75v4.5M5.75 8h4.5" {...LINE} />
  </Icon>
);

/// An arrow curving back on itself: back to the tab focused before, wherever it is.
export const BackIcon = () => (
  <Icon>
    <path d="M5.5 3 2.5 6l3 3M2.5 6h7a3.75 3.75 0 0 1 0 7.5H7.5" {...LINE} />
  </Icon>
);

/// The same arrow curving the other way: forward again after a step back.
export const ForwardIcon = () => (
  <Icon>
    <path d="M10.5 3l3 3-3 3M13.5 6h-7a3.75 3.75 0 0 0 0 7.5h2" {...LINE} />
  </Icon>
);

/// A thin chevron, lighter than the history arrows: the tab to the left on the strip.
export const PreviousTabIcon = () => (
  <Icon>
    <path d="M9.5 4.5 6 8l3.5 3.5" {...LINE} strokeWidth={1.25} />
  </Icon>
);

/// The tab to the right on the strip.
export const NextTabIcon = () => (
  <Icon>
    <path d="M6.5 4.5 10 8l-3.5 3.5" {...LINE} strokeWidth={1.25} />
  </Icon>
);

/// Two arrows chasing round, to read again now.
export const RefreshIcon = () => (
  <Icon>
    <path d="M13 6.5A5.25 5.25 0 0 0 3.4 5M3 9.5a5.25 5.25 0 0 0 9.6 1.5M3.25 2.5V5h2.5M12.75 13.5V11h-2.5" {...LINE} />
  </Icon>
);

/// A session `/loop` will run again.
export const LoopIcon = () => (
  <Icon>
    <path d="M13 8a5 5 0 1 1-1.46-3.54M9.25 4.6h2.4V2.2" {...LINE} />
  </Icon>
);

export const TeamIcon = () => (
  <Icon>
    <circle cx="6" cy="5.5" r="2" {...LINE} />
    <circle cx="11.5" cy="6.5" r="1.5" {...LINE} />
    <path d="M2.5 13c0-2.2 1.6-3.5 3.5-3.5s3.5 1.3 3.5 3.5M10 9.8c.4-.2.9-.3 1.5-.3 1.4 0 2.5 1 2.5 2.8" {...LINE} />
  </Icon>
);

/// A list with a play mark, like a playlist: the prompt queue.
export const QueueIcon = () => (
  <Icon>
    <path d="M2.5 3.5h11M2.5 8h5.5M2.5 12.5h5.5M10.5 7.75v5.5l3.75-2.75z" {...LINE} />
  </Icon>
);

/// A ticked box: the Doable panel.
export const TasksIcon = () => (
  <Icon>
    <path d="M13.5 8.5v3a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h6M5.5 7.5 8 10l5.5-6.5" {...LINE} />
  </Icon>
);

export const PauseIcon = () => (
  <Icon>
    <path d="M6 4v8M10 4v8" {...LINE} />
  </Icon>
);

export const PlayIcon = () => (
  <Icon>
    <path d="M5.5 3.5v9l7-4.5z" {...LINE} />
  </Icon>
);

/// A gear: the app's settings.
export const GearIcon = () => (
  <Icon>
    <path d="M12.64 6.43 14.35 6.62 14.35 9.38 12.64 9.57 12.39 10.17 13.47 11.52 11.52 13.47 10.17 12.39 9.57 12.64 9.38 14.35 6.62 14.35 6.43 12.64 5.83 12.39 4.48 13.47 2.53 11.52 3.61 10.17 3.36 9.57 1.65 9.38 1.65 6.62 3.36 6.43 3.61 5.83 2.53 4.48 4.48 2.53 5.83 3.61 6.43 3.36 6.62 1.65 9.38 1.65 9.57 3.36 10.17 3.61 11.52 2.53 13.47 4.48 12.39 5.83Z" {...LINE} />
    <circle cx="8" cy="8" r="2" {...LINE} />
  </Icon>
);

/// The prompt library: an open book.
export const LibraryIcon = () => (
  <Icon>
    <path d="M8 4.25C6.75 3.25 4.5 3 2.5 3.25v9C4.5 12 6.75 12.25 8 13.25c1.25-1 3.5-1.25 5.5-1v-9C11.5 3 9.25 3.25 8 4.25Zm0 0v9" {...LINE} />
  </Icon>
);

/// A magnifier: finding a workspace.
export const SearchIcon = () => (
  <Icon>
    <circle cx="7" cy="7" r="4" {...LINE} />
    <path d="m10 10 3.5 3.5" {...LINE} />
  </Icon>
);

export const RenameIcon = () => (
  <Icon>
    <path d="M10.5 3 13 5.5 6 12.5H3.5V10L10.5 3Z" {...LINE} />
  </Icon>
);

export const TrashIcon = () => (
  <Icon>
    <path {...LINE} d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M6.8 7v3.8M9.2 7v3.8" />
  </Icon>
);

/// A commit on its line, for moving HEAD onto one.
export const CommitIcon = () => (
  <Icon>
    <circle cx="8" cy="8" r="2.5" {...LINE} />
    <path d="M1.75 8h3.75M10.5 8h3.75" {...LINE} />
  </Icon>
);

/// An arrow turning back, for a commit that undoes another.
export const RevertIcon = () => (
  <Icon>
    <path d="M5.5 3 2.75 5.75 5.5 8.5M2.75 5.75h6.5a3.75 3.75 0 0 1 0 7.5H6" {...LINE} />
  </Icon>
);

/// Adds something: a Doable task.
export const PlusIcon = () => (
  <Icon>
    <path d="M8 3.25v9.5M3.25 8h9.5" {...LINE} />
  </Icon>
);
