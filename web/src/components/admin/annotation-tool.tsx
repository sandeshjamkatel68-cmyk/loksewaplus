"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Eraser, Hand, PenLine, Trash2, Type, Undo2, X } from "lucide-react";
import {
  applyWhiteboardEvent,
  hitTestText,
  redrawAll,
  resolveAnchor,
  toFraction,
  toPixel,
  useWhiteboardBroadcast,
  type WhiteboardAnchor,
  type WhiteboardItem,
  type WhiteboardText,
} from "@/lib/queries/whiteboard";

const COLORS = ["#101b2d", "#c8102e", "#0f8a5f", "#e0a800", "#2563eb", "#ffffff"];
const STROKE_WIDTHS = [
  { label: "Thin", value: 3 },
  { label: "Medium", value: 6 },
  { label: "Thick", value: 12 },
];
// Erasers are naturally thicker than pen strokes - a finger/stylus
// trying to erase with a 3px-wide hit area on a tablet is unusable.
const ERASER_WIDTHS = [
  { label: "Small", value: 18 },
  { label: "Medium", value: 32 },
  { label: "Large", value: 50 },
];
const FONT_FAMILIES = ["Arial", "Georgia", "Times New Roman", "Courier New", "Verdana", "Comic Sans MS", "Impact"];
const FONT_WEIGHTS = [
  { label: "Regular", value: "400" },
  { label: "Medium", value: "500" },
  { label: "Semibold", value: "600" },
  { label: "Bold", value: "700" },
  { label: "Black", value: "800" },
];

/** The actual drawing surface - a transparent full-screen canvas the
 *  host draws/writes directly onto, mirrored live to anyone on the
 *  matching /app/rooms/[roomId] page. Always mounted (see AnnotationTool
 *  below) so `itemsRef` survives the toolbar being closed and reopened;
 *  `open` only toggles whether it actually renders anything. Keeps
 *  every stroke/text as an item in `itemsRef` and redraws all of them
 *  on every change (not just the newest pixels) - that's what makes
 *  Undo and dragging a text item possible without a full page reload. */
function AnnotationOverlay({ roomId, open, onClose }: { roomId: string | undefined; open: boolean; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemsRef = useRef<WhiteboardItem[]>([]);
  const drawingRef = useRef<{ id: string; anchor: WhiteboardAnchor } | null>(null);
  const draggingRef = useRef<{ id: string; anchor: WhiteboardAnchor; grabDx: number; grabDy: number } | null>(null);
  const [mode, setMode] = useState<"pen" | "eraser" | "text" | "scroll">("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [strokeWidth, setStrokeWidth] = useState(STROKE_WIDTHS[1].value);
  const [eraserWidth, setEraserWidth] = useState(ERASER_WIDTHS[1].value);
  const [fontFamily, setFontFamily] = useState(FONT_FAMILIES[0]);
  const [fontWeight, setFontWeight] = useState(FONT_WEIGHTS[0].value);
  const [textDraft, setTextDraft] = useState<{ x: number; y: number } | null>(null);
  const [textValue, setTextValue] = useState("");
  const [canUndo, setCanUndo] = useState(false);

  const { send, isLive } = useWhiteboardBroadcast(roomId);

  function apply(e: Parameters<typeof applyWhiteboardEvent>[1]) {
    itemsRef.current = applyWhiteboardEvent(itemsRef.current, e);
    setCanUndo(itemsRef.current.length > 0);
    const canvas = canvasRef.current;
    if (canvas) redrawAll(canvas, itemsRef.current);
  }

  useEffect(() => {
    // Depends on `open`: the canvas element itself only exists in the
    // DOM while this component is actually rendering its UI (see the
    // early `if (!open) return null` below), so a mount-only effect
    // would see a null ref forever if the tool happened to start
    // closed - this re-attempts setup every time it opens, restoring
    // (redrawing from itemsRef, not re-fetching anything) whatever was
    // already there.
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      canvas.getContext("2d")?.scale(dpr, dpr);
      redrawAll(canvas, itemsRef.current);
    };
    resize();
    // A ResizeObserver (not a one-off measurement) catches this box
    // settling into its final full-viewport size, and also re-lays-out
    // existing items if the question card (the coordinate anchor)
    // itself resizes.
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const anchor = document.querySelector("[data-whiteboard-anchor]");
    if (anchor) observer.observe(anchor);
    return () => observer.disconnect();
  }, [open]);

  // A new question coming up invalidates any narration drawn for the
  // previous one - without this, marks drawn on Question 1 kept
  // getting silently relabeled onto Question 2's option positions
  // (option identity, not question identity, is what an item is keyed
  // to) every time the board redrew, piling up into an unrelated mess
  // the longer a contest ran.
  useEffect(() => {
    function onQuestionChanged() {
      apply({ event: "clear", payload: {} });
      send({ event: "clear", payload: {} });
    }
    window.addEventListener("loksewaplus:whiteboard-clear", onQuestionChanged);
    return () => window.removeEventListener("loksewaplus:whiteboard-clear", onQuestionChanged);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // Locking page scroll for as long as the whole overlay is open (not
  // just while a stroke is actually in progress) meant mouse-wheel/
  // scrollbar scrolling never worked at all while the tool was open,
  // even standing still - the page underneath should stay reachable
  // the rest of the time. Instead, lock only for the duration of an
  // actual pointer-down drag: that's the one moment a phone/tablet
  // finger dragging across the canvas would otherwise scroll or
  // rubber-band the page underneath it (and a two-finger touch could
  // pinch-zoom it), which is what reads as the screen "moving" mid-
  // stroke. touch-action: none on the canvas itself already stops
  // gestures that start there; this is the iOS Safari belt-and-braces
  // on top of that, scoped to just the drag.
  const scrollLockPrevRef = useRef<{ htmlOverflow: string; htmlOverscroll: string; bodyOverflow: string; bodyOverscroll: string; bodyTouchAction: string } | null>(null);
  function lockPageScroll() {
    if (scrollLockPrevRef.current) return;
    const { style } = document.documentElement;
    const bodyStyle = document.body.style;
    scrollLockPrevRef.current = {
      htmlOverflow: style.overflow,
      htmlOverscroll: style.overscrollBehavior,
      bodyOverflow: bodyStyle.overflow,
      bodyOverscroll: bodyStyle.overscrollBehavior,
      bodyTouchAction: bodyStyle.touchAction,
    };
    style.overflow = "hidden";
    style.overscrollBehavior = "none";
    bodyStyle.overflow = "hidden";
    bodyStyle.overscrollBehavior = "none";
    bodyStyle.touchAction = "none";
  }
  function unlockPageScroll() {
    const prev = scrollLockPrevRef.current;
    if (!prev) return;
    const { style } = document.documentElement;
    const bodyStyle = document.body.style;
    style.overflow = prev.htmlOverflow;
    style.overscrollBehavior = prev.htmlOverscroll;
    bodyStyle.overflow = prev.bodyOverflow;
    bodyStyle.overscrollBehavior = prev.bodyOverscroll;
    bodyStyle.touchAction = prev.bodyTouchAction;
    scrollLockPrevRef.current = null;
  }
  useEffect(() => unlockPageScroll, []);

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    if (mode === "text") {
      // Clicking an existing text item drags it instead of starting a
      // new one - the whole point of making text draggable is to let a
      // host narrate near an option, then slide the label into the
      // nearest blank space once they're done.
      const hit = hitTestText(ctx, canvas, itemsRef.current, e.clientX, e.clientY);
      if (hit) {
        const { x: px, y: py } = toPixel(hit.anchor, hit);
        // Re-resolving the anchor at the start of THIS drag (rather
        // than reusing wherever the text was first created) is correct
        // here: a drag is a fresh, discrete gesture - sliding a label
        // from next to an option into blank space should re-anchor it
        // to blank space, not keep dragging it "relative to Option B"
        // forever.
        const anchor = resolveAnchor(e.clientX, e.clientY);
        draggingRef.current = { id: hit.id, anchor, grabDx: e.clientX - px, grabDy: e.clientY - py };
        canvas.setPointerCapture(e.pointerId);
        lockPageScroll();
        return;
      }
      // Without this, the browser's own default mousedown focus
      // handling runs right after this handler and blurs the text
      // input we're about to mount+autofocus below (canvas itself
      // isn't focusable, so the browser's default action is to blur
      // whatever currently has focus) - a well-known "focus from a
      // mousedown handler gets undone" gotcha.
      e.preventDefault();
      setTextDraft({ x: e.clientX, y: e.clientY });
      return;
    }

    const erase = mode === "eraser";
    const width = erase ? eraserWidth : strokeWidth;
    const id = crypto.randomUUID();
    // Resolved ONCE here and reused for every point this stroke adds -
    // see the top-of-file comment in whiteboard.ts for why.
    const anchor = resolveAnchor(e.clientX, e.clientY);
    drawingRef.current = { id, anchor };
    const point = toFraction(anchor, e.clientX, e.clientY);
    apply({ event: "stroke_start", payload: { id, anchor, point, color, width, erase } });
    send({ event: "stroke_start", payload: { id, anchor, point, color, width, erase } });
    canvas.setPointerCapture(e.pointerId);
    lockPageScroll();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (draggingRef.current) {
      const { id, anchor, grabDx, grabDy } = draggingRef.current;
      const point = toFraction(anchor, e.clientX - grabDx, e.clientY - grabDy);
      apply({ event: "text_move", payload: { id, anchor, x: point.x, y: point.y } });
      send({ event: "text_move", payload: { id, anchor, x: point.x, y: point.y } });
      return;
    }
    if (!drawingRef.current) return;
    const { id, anchor } = drawingRef.current;
    const point = toFraction(anchor, e.clientX, e.clientY);
    apply({ event: "stroke_point", payload: { id, point } });
    send({ event: "stroke_point", payload: { id, point } });
  }

  function handlePointerUp() {
    drawingRef.current = null;
    draggingRef.current = null;
    unlockPageScroll();
  }

  function confirmText() {
    if (!textDraft || !textValue.trim()) {
      setTextDraft(null);
      setTextValue("");
      return;
    }
    const anchor = resolveAnchor(textDraft.x, textDraft.y);
    const point = toFraction(anchor, textDraft.x, textDraft.y);
    const item: WhiteboardText = { kind: "text", id: crypto.randomUUID(), anchor, x: point.x, y: point.y, text: textValue, color, fontFamily, fontWeight };
    apply({ event: "text", payload: item });
    send({ event: "text", payload: item });
    setTextDraft(null);
    setTextValue("");
  }

  function handleUndo() {
    apply({ event: "undo", payload: {} });
    send({ event: "undo", payload: {} });
  }

  function handleClear() {
    apply({ event: "clear", payload: {} });
    send({ event: "clear", payload: {} });
  }

  // After every hook (Rules of Hooks) - this component stays mounted
  // even while closed (see AnnotationTool), it just renders nothing.
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-70">
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 size-full ${mode === "scroll" ? "" : "touch-none"}`}
        style={{
          width: "100%",
          height: "100%",
          cursor: mode === "text" ? "text" : mode === "scroll" ? "default" : "crosshair",
          // Scroll mode - or actively composing a text annotation, see
          // the docked composer below - makes the canvas fully
          // transparent to input, so a swipe or a click-drag behaves
          // exactly as if this overlay weren't there at all (native
          // touch-scroll, trackpad swipe, clicking real buttons
          // underneath). Writing something longer than fits on screen,
          // or just wanting to see other content while deciding what
          // to write, needs the real page scrollable while typing -
          // not just while idle between strokes.
          pointerEvents: mode === "scroll" || textDraft ? "none" : "auto",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />

      {textDraft && (
        // Docked at a fixed spot (not glued to wherever was tapped) on
        // purpose: that tap point can be anywhere, including right
        // where a phone's on-screen keyboard would cover it, and
        // writing more than a short label needs room to wrap and grow
        // rather than scrolling sideways inside a one-line box. The
        // composer's own position never moves regardless of where the
        // final text lands (that's still `textDraft.x/y`, used only
        // once this is confirmed) or how far the real page is
        // scrolled underneath it (pointer-events: none on the canvas
        // above is what makes that scrolling possible while this is open).
        <div className="fixed inset-x-3 bottom-20 z-75 mx-auto max-w-lg rounded-xl border border-border bg-card p-3 shadow-xl sm:inset-x-auto sm:left-1/2 sm:w-full sm:-translate-x-1/2">
          <textarea
            autoFocus
            rows={3}
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); confirmText(); }
              if (e.key === "Escape") { setTextDraft(null); setTextValue(""); }
            }}
            placeholder="Type here - wraps and scrolls as you go, Ctrl/Cmd+Enter to place it"
            style={{ color, fontFamily, fontWeight }}
            className="max-h-40 w-full resize-y overflow-y-auto rounded-lg border border-dashed border-border bg-surface p-2 text-base outline-none"
          />
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => { setTextDraft(null); setTextValue(""); }}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmText}
              disabled={!textValue.trim()}
              className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-paper disabled:opacity-40"
            >
              Place text
            </button>
          </div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-4 z-80 flex flex-wrap items-center justify-center gap-2 px-3">
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card/95 p-2 shadow-lg backdrop-blur">
          <div className="flex overflow-hidden rounded-lg border border-border">
            <button
              type="button"
              onClick={() => setMode("pen")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${mode === "pen" ? "bg-ink text-paper" : "text-muted-foreground hover:bg-muted"}`}
            >
              <PenLine className="size-3.5" /> Draw
            </button>
            <button
              type="button"
              onClick={() => setMode("eraser")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${mode === "eraser" ? "bg-ink text-paper" : "text-muted-foreground hover:bg-muted"}`}
            >
              <Eraser className="size-3.5" /> Erase
            </button>
            <button
              type="button"
              onClick={() => setMode("text")}
              title="Tap existing text to drag it"
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${mode === "text" ? "bg-ink text-paper" : "text-muted-foreground hover:bg-muted"}`}
            >
              <Type className="size-3.5" /> Text
            </button>
            <button
              type="button"
              onClick={() => setMode("scroll")}
              title="Scroll/pan the real page - swipe or drag freely, nothing is drawn"
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${mode === "scroll" ? "bg-ink text-paper" : "text-muted-foreground hover:bg-muted"}`}
            >
              <Hand className="size-3.5" /> Scroll
            </button>
          </div>

          {(mode === "pen" || mode === "text") && (
            <div className="flex items-center gap-1 px-1">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  onClick={() => setColor(c)}
                  className={`size-6 rounded-full border-2 ${color === c ? "border-secondary-fg" : "border-border"}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          )}

          {mode === "pen" && (
            <select
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(Number(e.target.value))}
              className="rounded-lg border border-input bg-surface px-2 py-1.5 text-xs"
            >
              {STROKE_WIDTHS.map((w) => (
                <option key={w.value} value={w.value}>{w.label}</option>
              ))}
            </select>
          )}

          {mode === "eraser" && (
            <select
              value={eraserWidth}
              onChange={(e) => setEraserWidth(Number(e.target.value))}
              className="rounded-lg border border-input bg-surface px-2 py-1.5 text-xs"
            >
              {ERASER_WIDTHS.map((w) => (
                <option key={w.value} value={w.value}>{w.label}</option>
              ))}
            </select>
          )}

          {mode === "text" && (
            <>
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                className="rounded-lg border border-input bg-surface px-2 py-1.5 text-xs"
              >
                {FONT_FAMILIES.map((f) => (
                  <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>
                ))}
              </select>
              <select
                value={fontWeight}
                onChange={(e) => setFontWeight(e.target.value)}
                className="rounded-lg border border-input bg-surface px-2 py-1.5 text-xs"
              >
                {FONT_WEIGHTS.map((w) => (
                  <option key={w.value} value={w.value}>{w.label}</option>
                ))}
              </select>
            </>
          )}

          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            title="Undo the last stroke or text"
            className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted disabled:opacity-40"
          >
            <Undo2 className="size-3.5" /> Undo
          </button>

          <button
            type="button"
            onClick={handleClear}
            title="Clear the whole board for everyone"
            className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted"
          >
            <Trash2 className="size-3.5" /> Clear
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Close (drawing stays visible until Clear)"
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold hover:bg-muted"
          >
            <X className="size-3.5" /> Close
          </button>
        </div>
      </div>

      {!isLive && (
        <p className="fixed left-1/2 top-4 z-80 -translate-x-1/2 rounded-full border border-dashed border-border bg-card/95 px-3 py-1 text-[11px] text-muted-foreground shadow">
          Not on a live contest page - this is a local scratchpad only, nothing is broadcast.
        </p>
      )}
      {isLive && (
        <p className="fixed left-1/2 top-4 z-80 -translate-x-1/2 rounded-full border border-correct/30 bg-correct/10 px-3 py-1 text-[11px] font-semibold text-correct-fg shadow">
          Live - candidates in this contest see this as you draw
        </p>
      )}
    </div>
  );
}

/** The header toggle: a pen icon beside the notification bell that
 *  turns solid/"bold" while the annotation overlay is open, dull/
 *  outline otherwise - mirrors the active-state treatment used for nav
 *  icons elsewhere (e.g. the mobile bottom nav). */
export function AnnotationTool() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const roomMatch = pathname.match(/^\/admin\/rooms\/([^/]+)$/);
  const roomId = roomMatch?.[1];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={open ? "Close the annotation tool" : "Draw or write on screen to narrate a topic"}
        className={`flex size-9 items-center justify-center rounded-full border transition-colors ${
          open ? "border-ink bg-ink text-paper" : "border-border text-muted-foreground hover:text-foreground"
        }`}
      >
        <PenLine className="size-4" strokeWidth={open ? 2.5 : 2} />
      </button>
      {/* Always mounted (not `{open && ...}`) so its item history
          survives closing/reopening the tool - a viewer's own copy
          lives for as long as they're on the room page, completely
          independent of the host's toolbar being open or closed, so
          unmounting here on every close used to silently wipe only the
          HOST's local copy: they'd see a blank board on reopen while
          students still carried everything drawn before, and the two
          sides drifted further apart every time the tool was toggled.
          `open` now only controls this component's own visibility. */}
      <AnnotationOverlay roomId={roomId} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
