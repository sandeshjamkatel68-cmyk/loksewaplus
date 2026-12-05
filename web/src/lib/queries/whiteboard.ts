import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

// A live "describe the topic" overlay a host can draw/write on top of
// their screen, broadcast in real time to anyone currently on the
// matching contest room page. Deliberately NOT backed by a database
// table - purely transient narration aids, no migration needed.
//
// Coordinates are fractions of a shared ANCHOR, resolved ONCE per
// gesture (at pointerdown / text-confirm / drag-start) and then reused
// for every point in that same stroke - not re-resolved point by
// point. A natural "circle this option" gesture almost always overshoots
// the option row's own small box (people draw bigger than the target),
// so re-resolving per point let a single stroke silently flip between
// reference frames partway through: the first few points near Option A
// resolve against A's box, later points that drift past A's bottom
// edge resolve against the whole-card box instead, and a receiver with
// a differently-shaped layout reconstructs those two halves in two
// unrelated places - the stroke still looks clean, just relocated.
// Locking the anchor at gesture start keeps the WHOLE shape - even the
// parts that overshoot - consistently positioned relative to the one
// thing (an option row, or the question card) both sides share.
//
// Both sides keep the SAME ordered item list (WhiteboardItem[]) and
// redraw it from scratch on every change, rather than drawing once and
// forgetting - that's what makes Undo (drop the last item, redraw) and
// dragging a text item (mutate its position, redraw) possible. A
// narration session is short enough that full redraws are free.

export type WhiteboardAnchor = { kind: "option"; label: string } | { kind: "card" } | { kind: "viewport" };
export type WhiteboardPoint = { x: number; y: number };
export type WhiteboardStroke = {
  kind: "stroke";
  id: string;
  anchor: WhiteboardAnchor;
  color: string;
  width: number;
  erase: boolean;
  points: WhiteboardPoint[];
};
export type WhiteboardText = {
  kind: "text";
  id: string;
  anchor: WhiteboardAnchor;
  x: number;
  y: number;
  text: string;
  color: string;
  fontFamily: string;
  fontWeight: string;
};
export type WhiteboardItem = WhiteboardStroke | WhiteboardText;

function channelName(roomId: string) {
  return `whiteboard-${roomId}`;
}

function getAnchorRect(): DOMRect | null {
  if (typeof document === "undefined") return null;
  const el = document.querySelector("[data-whiteboard-anchor]");
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 ? rect : null;
}

function getOptionRect(label: string): DOMRect | null {
  if (typeof document === "undefined") return null;
  const el = document.querySelector(`[data-whiteboard-option="${label}"]`);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 ? rect : null;
}

function rectFor(anchor: WhiteboardAnchor): DOMRect | null {
  if (anchor.kind === "option") {
    // Falls through to the card if this device's layout has no
    // matching option row right now (e.g. a different question is
    // showing) rather than vanishing the item entirely.
    return getOptionRect(anchor.label) ?? getAnchorRect();
  }
  if (anchor.kind === "card") return getAnchorRect();
  return null;
}

// How far outside an option row's own box the gesture can START and
// still count as "about that option" - generous enough to start a
// circle gesture just above/beside the row, not only dead on it.
const OPTION_SNAP_DISTANCE = 40;

function distanceToRect(x: number, y: number, rect: DOMRect): number {
  const dx = Math.max(rect.left - x, 0, x - rect.right);
  const dy = Math.max(rect.top - y, 0, y - rect.bottom);
  return Math.hypot(dx, dy);
}

/** Resolves the ONE anchor a whole gesture (a stroke, a text item, a
 *  drag) will be expressed relative to - call this once, at gesture
 *  start, and reuse the result for every subsequent point. */
export function resolveAnchor(clientX: number, clientY: number): WhiteboardAnchor {
  if (typeof document !== "undefined") {
    let best: { label: string; dist: number } | null = null;
    for (const el of document.querySelectorAll("[data-whiteboard-option]")) {
      const label = el.getAttribute("data-whiteboard-option");
      if (!label) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const dist = distanceToRect(clientX, clientY, rect);
      if (dist <= OPTION_SNAP_DISTANCE && (!best || dist < best.dist)) best = { label, dist };
    }
    if (best) return { kind: "option", label: best.label };
  }
  return getAnchorRect() ? { kind: "card" } : { kind: "viewport" };
}

export function toFraction(anchor: WhiteboardAnchor, clientX: number, clientY: number): WhiteboardPoint {
  const rect = rectFor(anchor);
  if (rect) return { x: (clientX - rect.left) / rect.width, y: (clientY - rect.top) / rect.height };
  return { x: clientX / window.innerWidth, y: clientY / window.innerHeight };
}

export function toPixel(anchor: WhiteboardAnchor, p: WhiteboardPoint): { x: number; y: number } {
  const rect = rectFor(anchor);
  if (rect) return { x: rect.left + p.x * rect.width, y: rect.top + p.y * rect.height };
  return { x: p.x * window.innerWidth, y: p.y * window.innerHeight };
}

export function textFontSize(canvas: HTMLCanvasElement): number {
  return Math.round(canvas.clientHeight * 0.032);
}

// A canvas <text> draw ignores \n entirely and never wraps on its
// own - a longer narration (now composed in a real multi-line,
// scrollable textarea, see annotation-tool.tsx) needs both: hard
// breaks where the author pressed Enter, and soft-wrapping anything
// still too wide for the screen it's rendered on, which can be a very
// different width than wherever it was written.
function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    const words = paragraph.split(" ");
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    lines.push(line);
  }
  return lines;
}

// How much blank margin to always leave at the canvas's right edge,
// and the narrowest a wrapped block is ever allowed to get - below
// that it starts shifting the whole block left instead of squeezing
// lines down to one word each.
const TEXT_EDGE_MARGIN = 16;
const TEXT_MIN_WRAP_WIDTH = 160;

/** Shared by drawing and hit-testing so a text item's clickable box
 *  always matches exactly where it actually rendered. Wrapping to a
 *  fixed fraction of the canvas regardless of WHERE on it the text
 *  starts ran lines straight off the right edge whenever the anchor
 *  point was already more than ~40% of the way across - the available
 *  room is canvas width minus that x, not canvas width alone. If that's
 *  too tight to wrap into anything reasonable, the whole block's start
 *  shifts left instead (clamped to the left edge too) rather than
 *  wrapping down to one word per line. */
function layoutText(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, item: WhiteboardText) {
  const { x, y } = toPixel(item.anchor, item);
  const fontSize = textFontSize(canvas);
  ctx.font = `${item.fontWeight} ${fontSize}px ${item.fontFamily}`;
  const desiredMaxWidth = Math.max(canvas.clientWidth * 0.6, 200);
  const drawX = Math.max(TEXT_EDGE_MARGIN, Math.min(x, canvas.clientWidth - TEXT_EDGE_MARGIN - TEXT_MIN_WRAP_WIDTH));
  const maxWidth = Math.min(desiredMaxWidth, canvas.clientWidth - TEXT_EDGE_MARGIN - drawX);
  const lines = wrapTextLines(ctx, item.text, maxWidth);
  const lineHeight = fontSize * 1.25;
  return { drawX, y, lines, lineHeight, fontSize };
}

export function drawItem(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, item: WhiteboardItem) {
  if (item.kind === "text") {
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = item.color;
    ctx.textBaseline = "top";
    const { drawX, y, lines, lineHeight } = layoutText(ctx, canvas, item);
    lines.forEach((line, i) => ctx.fillText(line, drawX, y + i * lineHeight));
    return;
  }
  ctx.globalCompositeOperation = item.erase ? "destination-out" : "source-over";
  if (item.points.length === 0) return;
  if (item.points.length === 1) {
    const p = toPixel(item.anchor, item.points[0]);
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, item.width / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = item.color;
    ctx.lineWidth = item.width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    const first = toPixel(item.anchor, item.points[0]);
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < item.points.length; i++) {
      const p = toPixel(item.anchor, item.points[i]);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
}

export function redrawAll(canvas: HTMLCanvasElement, items: WhiteboardItem[]) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  for (const item of items) drawItem(ctx, canvas, item);
}

/** Hit-tests a point against every text item (topmost/last first), for
 *  click-to-drag. Needs the same ctx.font the item was drawn with to
 *  measure its width. */
export function hitTestText(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  items: WhiteboardItem[],
  clientX: number,
  clientY: number,
): WhiteboardText | null {
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (item.kind !== "text") continue;
    const { drawX, y, lines, lineHeight } = layoutText(ctx, canvas, item);
    const width = Math.max(...lines.map((l) => ctx.measureText(l).width), 0);
    const height = lines.length * lineHeight;
    if (clientX >= drawX - 4 && clientX <= drawX + width + 4 && clientY >= y - 4 && clientY <= y + height + 4) {
      return item;
    }
  }
  return null;
}

type BroadcastEvent =
  | { event: "stroke_start"; payload: { id: string; anchor: WhiteboardAnchor; point: WhiteboardPoint; color: string; width: number; erase: boolean } }
  | { event: "stroke_point"; payload: { id: string; point: WhiteboardPoint } }
  | { event: "text"; payload: WhiteboardText }
  | { event: "text_move"; payload: { id: string; anchor: WhiteboardAnchor; x: number; y: number } }
  | { event: "undo"; payload: Record<string, never> }
  | { event: "clear"; payload: Record<string, never> };

/** Host side: send-only. */
export function useWhiteboardBroadcast(roomId: string | undefined) {
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);

  useEffect(() => {
    if (!roomId) return;
    const supabase = createClient();
    const channel = supabase.channel(channelName(roomId));
    // Sends before the channel finishes joining are silently dropped,
    // so channelRef is only populated once SUBSCRIBED actually fires.
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") channelRef.current = channel;
    });
    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [roomId]);

  function send(e: BroadcastEvent) {
    channelRef.current?.send({ type: "broadcast", event: e.event, payload: e.payload });
  }

  return { send, isLive: !!roomId };
}

/** Applies one incoming (or locally-generated) event to an items array,
 *  returning the new array - shared by the host (so its own Undo/drag
 *  logic matches exactly what a viewer does) and the viewer. */
export function applyWhiteboardEvent(items: WhiteboardItem[], e: BroadcastEvent): WhiteboardItem[] {
  switch (e.event) {
    case "stroke_start":
      return [...items, { kind: "stroke", id: e.payload.id, anchor: e.payload.anchor, color: e.payload.color, width: e.payload.width, erase: e.payload.erase, points: [e.payload.point] }];
    case "stroke_point":
      return items.map((it) => (it.kind === "stroke" && it.id === e.payload.id ? { ...it, points: [...it.points, e.payload.point] } : it));
    case "text":
      return [...items, e.payload];
    case "text_move":
      return items.map((it) => (it.kind === "text" && it.id === e.payload.id ? { ...it, anchor: e.payload.anchor, x: e.payload.x, y: e.payload.y } : it));
    case "undo":
      return items.slice(0, -1);
    case "clear":
      return [];
    default:
      return items;
  }
}

/** Viewer side: receive-only, mirrors the host's item list and redraws
 *  on every change. Starting fresh on mount (no history fetch) is
 *  deliberate - joining mid-draw starts from a blank board, same as
 *  walking into a room mid-sentence. */
export function useWhiteboardViewer(roomId: string | undefined, canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const itemsRef = useRef<WhiteboardItem[]>([]);

  useEffect(() => {
    if (!roomId) return;
    itemsRef.current = [];
    const supabase = createClient();

    function apply(e: BroadcastEvent) {
      itemsRef.current = applyWhiteboardEvent(itemsRef.current, e);
      const canvas = canvasRef.current;
      if (canvas) redrawAll(canvas, itemsRef.current);
    }

    const channel = supabase
      .channel(channelName(roomId))
      .on("broadcast", { event: "stroke_start" }, ({ payload }) => apply({ event: "stroke_start", payload } as BroadcastEvent))
      .on("broadcast", { event: "stroke_point" }, ({ payload }) => apply({ event: "stroke_point", payload } as BroadcastEvent))
      .on("broadcast", { event: "text" }, ({ payload }) => apply({ event: "text", payload } as BroadcastEvent))
      .on("broadcast", { event: "text_move" }, ({ payload }) => apply({ event: "text_move", payload } as BroadcastEvent))
      .on("broadcast", { event: "undo" }, () => apply({ event: "undo", payload: {} }))
      .on("broadcast", { event: "clear" }, () => apply({ event: "clear", payload: {} }))
      .subscribe();

    // The anchor card (and so the coordinate frame every item is
    // expressed in) can change size/position after mount - a question
    // changing, a layout reflow, device rotation. Re-running the exact
    // same redraw against the now-current anchor rect is enough to
    // keep everything aligned; the items themselves never change.
    const canvas = canvasRef.current;
    const onResize = () => { if (canvas) redrawAll(canvas, itemsRef.current); };
    const observer = canvas ? new ResizeObserver(onResize) : null;
    const anchor = document.querySelector("[data-whiteboard-anchor]");
    if (observer && anchor) observer.observe(anchor);
    window.addEventListener("resize", onResize);

    return () => {
      supabase.removeChannel(channel);
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);
}
