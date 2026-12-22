import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { readText, writeText } from "@tauri-apps/plugin-clipboard-manager";
import { openUrl } from "@tauri-apps/plugin-opener";
import { IS_MAC } from "../app/catalog";
import type { Controller } from "../app/controller";
import type { MouseButton, MouseKind, PaneInputEvent, SurfacePane } from "../protocol";
import { isCopyChord, isPasteChord, keyInput } from "../terminal/keys";
import { Painter, measure, popupOrigin } from "../terminal/painter";
import type { Theme } from "../terminal/theme";
import { pasteEvents, wheelEvents } from "../terminal/mouse";
import { linkAt, type Link } from "../terminal/links";
import { clampTo, isEmpty, rowSpan, selectionText, wordAt, type Selection } from "../terminal/selection";
import { ContextMenu, type MenuAt } from "./ContextMenu";
import { CopyIcon } from "./icons";
import { linkMenu, sendCommandToPrompt } from "./linkMenu";

const BUTTONS: MouseButton[] = ["Left", "Middle", "Right"];

function sameLink(a: Link | null, b: Link | null): boolean {
  if (!a || !b) return a === b;
  const [ax, bx] = [a.cells[0], b.cells[0]];
  return a.url === b.url && a.commit === b.commit && a.file === b.file && a.fallback === b.fallback && a.image === b.image && a.command === b.command && a.cells.length === b.cells.length && ax.x === bx.x && ax.y === bx.y;
}

function modifiers(event: MouseEvent | WheelEvent): number {
  return (event.shiftKey ? 1 : 0) | (event.ctrlKey ? 2 : 0) | (event.altKey ? 4 : 0);
}

/// The daemon's surface on a canvas, with a hidden textarea that owns
/// keyboard focus so text input, IME composition, and paste work natively.
export function Terminal({
  controller,
  fontSize,
  fontFamily,
  lineHeight,
  theme,
}: {
  controller: Controller;
  fontSize: number;
  /// A CSS font list.
  fontFamily: string;
  lineHeight: number;
  theme: Theme;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [menu, setMenu] = useState<MenuAt | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  // A theme change repaints with the painter already there: nothing is
  // remeasured, resized or resubscribed.
  const themeRef = useRef(theme);
  const retheme = useRef<(theme: Theme) => void>(() => {});
  useEffect(() => {
    themeRef.current = theme;
    retheme.current(theme);
  }, [theme]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const input = inputRef.current;
    if (!host || !canvas || !input) return;
    const grid = controller.grid;
    const metrics = measure(fontSize, lineHeight, fontFamily);
    const painter = new Painter(canvas, metrics, themeRef.current);
    let focused = document.hasFocus();
    let composing = false;
    const repaintAll = () => painter.paint(grid, Array.from({ length: grid.height }, (_, y) => y), focused);
    retheme.current = (theme) => {
      painter.theme = theme;
      repaintAll();
    };

    // ⌘ over a URL, commit hash, file path or `[Image #1]` underlines it. A
    // ⌘-click opens a URL in the browser, a commit in the diff view, a file in
    // the file view and a pasted image over the window.
    let pointer: { column: number; row: number } | null = null;
    let commandHeld = false;
    const updateLink = (): Set<number> => {
      const link = commandHeld && pointer && !grid.popup ? linkAt(grid, pointer.column, pointer.row) : null;
      const rows = new Set<number>();
      if (sameLink(link, painter.link)) return rows;
      for (const cell of [...(painter.link?.cells ?? []), ...(link?.cells ?? [])]) rows.add(cell.y);
      painter.link = link;
      return rows;
    };
    const hover = () => {
      const rows = updateLink();
      if (rows.size) painter.paint(grid, rows, focused);
      if (painter.link) canvas.style.cursor = "pointer";
      else if (canvas.style.cursor === "pointer") canvas.style.cursor = "text";
    };

    // A drag selects text in the pane it starts in; ⌘C or the right-click menu
    // copies it. Where the program takes the mouse, Shift-drag still selects.
    let selecting = false;
    const selectionRows = (selection: Selection | null) =>
      Array.from({ length: grid.height }, (_, y) => y).filter((y) => selection && rowSpan(selection, y));
    const select = (next: Selection | null) => {
      const rows = new Set([...selectionRows(painter.selection), ...selectionRows(next)]);
      painter.selection = next;
      if (rows.size) painter.paint(grid, rows, focused);
    };
    const selectedText = () =>
      painter.selection && !isEmpty(painter.selection) ? selectionText(grid, painter.selection) : "";
    // A selection goes with its pane: when the pane closes, moves or resizes.
    const selectionGone = () => {
      const selection = painter.selection;
      if (!selection) return false;
      const rect = grid.panes.find((pane) => pane.pane_id === selection.paneId)?.inner_rect;
      return !rect || rect.x !== selection.rect.x || rect.y !== selection.rect.y || rect.width !== selection.rect.width || rect.height !== selection.rect.height;
    };

    // Frames arrive faster than the display refreshes; paint once per frame.
    let pending = new Set<number>();
    let scheduled = 0;
    const unsubscribe = controller.onFrame((dirty) => {
      for (const y of dirty) pending.add(y);
      if (scheduled) return;
      scheduled = requestAnimationFrame(() => {
        scheduled = 0;
        const rows = pending;
        pending = new Set();
        // The text under the pointer may have changed under a held ⌘.
        for (const y of updateLink()) rows.add(y);
        if (selectionGone()) {
          for (const y of selectionRows(painter.selection)) rows.add(y);
          painter.selection = null;
          selecting = false;
        }
        painter.paint(grid, rows, focused);
      });
    });
    repaintAll();

    // Size the grid to the host. Debounced: a window drag resizes many times.
    let resizeTimer = 0;
    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      const cols = Math.max(1, Math.floor(width / metrics.cellWidth));
      const rows = Math.max(1, Math.floor(height / metrics.cellHeight));
      void controller.setSurface({
        cols,
        rows: Math.min(rows, Math.floor(1_000_000 / cols)),
        cell_width_px: Math.round(metrics.cellWidth),
        cell_height_px: Math.round(metrics.cellHeight),
      });
    };
    const observer = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 40);
    });
    observer.observe(host);
    resize();

    // Pointer position in cells, relative to the grid.
    const cellAt = (event: MouseEvent) => {
      const bounds = canvas.getBoundingClientRect();
      return {
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
        column: Math.floor((event.clientX - bounds.left) / metrics.cellWidth),
        row: Math.floor((event.clientY - bounds.top) / metrics.cellHeight),
      };
    };
    const mouse = (kind: MouseKind, pane: SurfacePane, column: number, row: number, mods: number): PaneInputEvent => ({
      Mouse: {
        kind,
        position: {
          Cell: { column: Math.max(0, column - pane.inner_rect.x), row: Math.max(0, row - pane.inner_rect.y) },
        },
        geometry: null,
        modifiers: mods,
        lines: 0,
      },
    });
    // The pane a press started in owns the drag and its release.
    let pressed: { pane: SurfacePane; button: MouseButton } | null = null;
    let splitDrag: { tabId: string; path: boolean[]; horizontal: boolean; start: number; size: number } | null = null;

    // A right-click on a link offers what can be done with it; elsewhere it
    // offers a paste, unless the program there takes the mouse itself.
    const showMenu = (event: MouseEvent, pane: SurfacePane, link: Link | null) => {
      const at = { x: event.clientX, y: event.clientY };
      if (!pane.focused) controller.request("pane.focus", { pane_id: pane.pane_id });
      if (!link) {
        const paste = () =>
          readText()
            .then((text) => text && controller.sendInput(pasteEvents(text), pane.pane_id))
            .catch(() => {}); // an empty or non-text clipboard has nothing to paste
        const text = selectedText();
        const copy = text ? [{ label: "Copy", icon: <CopyIcon />, onSelect: () => void writeText(text) }] : [];
        setMenu({ ...at, items: [...copy, { label: "Paste", icon: <CopyIcon />, onSelect: () => void paste() }] });
        return;
      }
      const located = link.file ? controller.locateLinkFile(link.file, pane.pane_id, link.fallback) : Promise.resolve(null);
      void located.then((located) => setMenu({ ...at, items: linkMenu(controller, link, pane.pane_id, located) }));
    };
    const onContextMenu = (event: MouseEvent) => event.preventDefault();

    const onMouseDown = (event: MouseEvent) => {
      event.preventDefault();
      input.focus();
      const at = cellAt(event);
      if (event.button === 2 && !grid.popup) {
        const pane = grid.paneAt(at.column, at.row);
        const link = linkAt(grid, at.column, at.row);
        if (pane && (link || !pane.mouse_reporting || selectedText())) {
          showMenu(event, pane, link);
          return;
        }
      }
      if (event.metaKey && event.button === 0 && !grid.popup) {
        const link = linkAt(grid, at.column, at.row);
        const pane = grid.paneAt(at.column, at.row);
        if (link?.command && pane) {
          sendCommandToPrompt(controller, link.command, pane.pane_id);
          return;
        }
        if (link?.commit && pane) {
          controller.openCommitLink(link.commit, pane.pane_id);
          return;
        }
        if (link?.file && pane) {
          controller.openFileLink(link.file, pane.pane_id, link.fallback);
          return;
        }
        if (link?.image !== undefined && pane) {
          controller.openImageLink(link.image, pane.pane_id);
          return;
        }
        if (link?.url) {
          void openUrl(link.url);
          return;
        }
      }
      const split = grid.splitAt(at.column, at.row);
      const tabId = controller.getState().snapshot?.focused_tab_id;
      if (split && tabId) {
        const horizontal = split.direction === "Horizontal";
        splitDrag = {
          tabId,
          path: split.path,
          horizontal,
          start: (horizontal ? split.area.x : split.area.y) * (horizontal ? metrics.cellWidth : metrics.cellHeight),
          size: (horizontal ? split.area.width : split.area.height) * (horizontal ? metrics.cellWidth : metrics.cellHeight),
        };
        return;
      }
      if (grid.popup) {
        const origin = popupOrigin(grid, grid.popup, metrics.cellWidth, metrics.cellHeight);
        if (!grid.popup.mouse_reporting) return;
        const column = Math.floor((at.x - origin.x) / metrics.cellWidth);
        const row = Math.floor((at.y - origin.y) / metrics.cellHeight);
        const button = BUTTONS[event.button] ?? "Left";
        controller.sendInput([
          { Mouse: { kind: { Down: button }, position: { Cell: { column, row } }, geometry: null, modifiers: modifiers(event), lines: 0 } },
        ]);
        return;
      }
      const pane = grid.paneAt(at.column, at.row);
      if (!pane) return;
      if (!pane.focused) controller.request("pane.focus", { pane_id: pane.pane_id });
      if (event.button === 0 && (!pane.mouse_reporting || event.shiftKey)) {
        const point = clampTo(pane.inner_rect, { x: at.column, y: at.row });
        const word = event.detail === 2 ? wordAt(grid, pane.inner_rect, point) : null;
        select({ paneId: pane.pane_id, rect: pane.inner_rect, anchor: word?.[0] ?? point, head: word?.[1] ?? point });
        selecting = !word;
        return;
      }
      select(null);
      if (pane.mouse_reporting) {
        const button = BUTTONS[event.button] ?? "Left";
        pressed = { pane, button };
        controller.sendInput([mouse({ Down: button }, pane, at.column, at.row, modifiers(event))], pane.pane_id);
      }
    };
    const onMouseMove = (event: MouseEvent) => {
      const at = cellAt(event);
      if (splitDrag) {
        const along = splitDrag.horizontal ? at.x : at.y;
        const ratio = Math.min(0.95, Math.max(0.05, (along - splitDrag.start) / splitDrag.size));
        controller.request("layout.set_split_ratio", { tab_id: splitDrag.tabId, path: splitDrag.path, ratio });
        return;
      }
      if (selecting && painter.selection) {
        select({ ...painter.selection, head: clampTo(painter.selection.rect, { x: at.column, y: at.row }) });
        return;
      }
      const split = grid.splitAt(at.column, at.row);
      canvas.style.cursor = split ? (split.direction === "Horizontal" ? "col-resize" : "row-resize") : "text";
      pointer = { column: at.column, row: at.row };
      commandHeld = event.metaKey;
      hover();
      if (pressed) {
        controller.sendInput(
          [mouse({ Drag: pressed.button }, pressed.pane, at.column, at.row, modifiers(event))],
          pressed.pane.pane_id,
        );
      }
    };
    const onMouseUp = (event: MouseEvent) => {
      splitDrag = null;
      if (selecting) {
        selecting = false;
        if (painter.selection && isEmpty(painter.selection)) select(null);
      }
      if (!pressed) return;
      const at = cellAt(event);
      controller.sendInput([mouse({ Up: pressed.button }, pressed.pane, at.column, at.row, modifiers(event))], pressed.pane.pane_id);
      pressed = null;
    };

    // Wheel deltas accumulate until they make a whole line.
    let wheelRemainder = 0;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (painter.selection) select(null); // the text scrolls out from under it
      const at = cellAt(event);
      const pane = grid.popup ? undefined : grid.paneAt(at.column, at.row);
      if (!pane && !grid.popup) return;
      const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * metrics.cellHeight : event.deltaY;
      wheelRemainder -= pixels / metrics.cellHeight;
      const lines = Math.trunc(wheelRemainder);
      if (lines === 0) return;
      wheelRemainder -= lines;
      const column = pane ? at.column - pane.inner_rect.x : 0;
      const row = pane ? at.row - pane.inner_rect.y : 0;
      const stepwise = pane ? pane.mouse_reporting || pane.alternate_screen_active : true;
      controller.sendInput(wheelEvents(lines, column, row, modifiers(event), stepwise), pane?.pane_id);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (composing || event.isComposing) return;
      const text = isCopyChord(event, IS_MAC) ? selectedText() : "";
      if (text) {
        event.preventDefault();
        void writeText(text);
        return;
      }
      if (controller.shortcut(event)) {
        event.preventDefault();
        return;
      }
      if (event.metaKey && (event.key === "v" || event.key === "c")) return; // native paste/copy
      if (isPasteChord(event, IS_MAC)) {
        event.preventDefault();
        readText()
          .then((text) => text && controller.sendInput(pasteEvents(text)))
          .catch(() => {}); // an empty or non-text clipboard has nothing to paste
        return;
      }
      const key = keyInput(event);
      if (!key) return;
      event.preventDefault();
      select(null);
      controller.sendInput([key]);
    };
    const onInput = () => {
      if (composing) return;
      const text = input.value;
      input.value = "";
      if (!text) return;
      select(null);
      controller.sendInput([{ TextCommit: text }]);
    };
    const onCompositionStart = () => {
      composing = true;
    };
    const onCompositionEnd = () => {
      composing = false;
      onInput();
    };
    const onPaste = (event: ClipboardEvent) => {
      event.preventDefault();
      const text = event.clipboardData?.getData("text/plain");
      if (text) controller.sendInput(pasteEvents(text));
    };
    const onCommand = (event: KeyboardEvent) => {
      if (event.key !== "Meta") return;
      commandHeld = event.type === "keydown";
      hover();
    };
    const onFocus = () => {
      focused = true;
      controller.setWindowFocus(true);
      repaintAll();
    };
    const onBlur = () => {
      focused = false;
      // ⌘-Tab away never delivers the key's release.
      commandHeld = false;
      updateLink();
      controller.setWindowFocus(false);
      repaintAll();
    };

    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onCommand);
    window.addEventListener("keyup", onCommand);
    input.addEventListener("keydown", onKeyDown);
    input.addEventListener("input", onInput);
    input.addEventListener("compositionstart", onCompositionStart);
    input.addEventListener("compositionend", onCompositionEnd);
    input.addEventListener("paste", onPaste);
    input.addEventListener("focus", onFocus);
    input.addEventListener("blur", onBlur);
    // A font setting changed from the Settings dialog rebuilds this view: the
    // dialog keeps the focus it has.
    if (!document.activeElement || document.activeElement === document.body) input.focus();
    controller.focusTerminal = () => input.focus();
    return () => {
      retheme.current = () => {};
      controller.focusTerminal = () => {};
      unsubscribe();
      cancelAnimationFrame(scheduled);
      clearTimeout(resizeTimer);
      observer.disconnect();
      canvas.removeEventListener("mousedown", onMouseDown);
      canvas.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onCommand);
      window.removeEventListener("keyup", onCommand);
      input.removeEventListener("keydown", onKeyDown);
      input.removeEventListener("input", onInput);
      input.removeEventListener("compositionstart", onCompositionStart);
      input.removeEventListener("compositionend", onCompositionEnd);
      input.removeEventListener("paste", onPaste);
      input.removeEventListener("focus", onFocus);
      input.removeEventListener("blur", onBlur);
    };
  }, [controller, fontSize, fontFamily, lineHeight]);

  return (
    <div className="terminal" ref={hostRef} onMouseDown={() => inputRef.current?.focus()}>
      <canvas ref={canvasRef} />
      <textarea
        ref={inputRef}
        className="terminal-input"
        aria-label="Terminal input"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
      {menu && createPortal(<ContextMenu menu={menu} onClose={closeMenu} />, document.body)}
    </div>
  );
}
