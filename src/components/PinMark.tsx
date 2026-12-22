import { PinIcon } from "./icons";

/// The pin a pinned tab carries wherever it, its agent or its session is listed.
export function PinMark() {
  return (
    <span className="tab-pin" title="Pinned" aria-label="Pinned">
      <PinIcon />
    </span>
  );
}
