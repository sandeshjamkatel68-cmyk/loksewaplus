import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

// A live "describe the topic" overlay a host can draw/write on top of
// their screen, broadcast in real time to anyone currently on the
// matching contest room page. Deliberately NOT backed by a database
// table - purely transient narration aids, no migration needed.
//
// Coordinates are fractions of a shared ANCHOR element - the question/
// options card, tagged with [data-whiteboard-anchor] on both the
// host's Contest Control page and a student's room page - not the raw
// viewport. The host's layout (sidebar, wide question card) and a
// student's layout (no sidebar, narrower card) are never pixel-
// identical, so viewport-fraction coordinates land a mark next to
// Option A on the host next to Option B/C/D (or off to the side
// entirely) on a student's screen. Anchoring to the one element both
// screens actually share in content - the options card - keeps a mark
// near Option A next to Option A everywhere, regardless of how
// differently the rest of the page is laid out. Falls back to the
// viewport when no such element exists (e.g. using the tool outside a
// contest, as a local scratchpad).
//
// Both sides keep the SAME ordered item list (WhiteboardItem[]) and
// redraw it from scratch on every change, rather than drawing once and
// forgetting - that's what makes Undo (drop the last item, redraw) and
// dragging a text item (mutate its position, redraw) possible. A
// narration session is short enough that full redraws are free.

// Points land relative to whichever tagged option row ([data-whiteboard-
// option="A"|"B"|"C"|"D"]) they were drawn nearest to, not just the
// overall question card - a host narrates across several places that
// all show the same 4 options (the pre-show preview list, the live
// poll bars once revealed), and only option identity ("this is option
// B") is actually meaningful to carry across to a student's own
// differently-laid-out options. Points far from every option (e.g.
// free text in blank space) fall back to the whole-card anchor.
export type WhiteboardPoint = { x: number; y: number; optionLabel?: string };
export type WhiteboardStroke = {
  kind: "stroke";
  id: string;
  color: string;
  width: number;
  erase: boolean;
  points: WhiteboardPoint[];
};
export type WhiteboardText = {
  kind: "text";
  id: string;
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

export function getAnchorRect(): DOMRect | null {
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

// How far outside an option row's own box a point can land and still
// count as "about that option" - generous enough to cover a circled
// option or an arrow pointing at one from just above/below it.
const OPTION_SNAP_DISTANCE = 70;

function distanceToRect(x: number, y: number, rect: DOMRect): number {
  const dx = Math.max(rect.left - x, 0, x - rect.right);
  const dy = Math.max(rect.top - y, 0, y - rect.bottom);
  return Math.hypot(dx, dy);
}

function nearestOption(clientX: number, clientY: number): { label: string; rect: DOMRect } | null {
  if (typeof document === "undefined") return null;
  const els = document.querySelectorAll("[data-whiteboard-option]");
  let best: { label: string; rect: DOMRect; dist: number } | null = null;
  for (const el of els) {
    const label = el.getAttribute("data-whiteboard-option");
    if (!label) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    const dist = distanceToRect(clientX, clientY, rect);
    if (dist <= OPTION_SNAP_DISTANCE && (!best || dist < best.dist)) best = { label, rect, dist };
  }
  return best ? { label: best.label, rect: best.rect } : null;
}

export function toFraction(clientX: number, clientY: number): WhiteboardPoint {
  const option = nearestOption(clientX, clientY);
  if (option) {
    return {
      x: (clientX - option.rect.left) / option.rect.width,
      y: (clientY - option.rect.top) / option.rect.height,
      optionLabel: option.label,
    };
  }
  const rect = getAnchorRect();
  if (rect) return { x: (clientX - rect.left) / rect.width, y: (clientY - rect.top) / rect.height };
  return { x: clientX / window.innerWidth, y: clientY / window.innerHeight };
}

export function toPixel(p: WhiteboardPoint): { x: number; y: number } {
  if (p.optionLabel) {
    const rect = getOptionRect(p.optionLabel);
    if (rect) return { x: rect.left + p.x * rect.width, y: rect.top + p.y * rect.height };
    // This device's layout has no matching option row right now (e.g.
    // a different question is showing) - fall through to the card
    // anchor rather than vanishing the point entirely.
  }
  const rect = getAnchorRect();
  if (rect) return { x: rect.left + p.x * rect.width, y: rect.top + p.y * rect.height };
  return { x: p.x * window.innerWidth, y: p.y * window.innerHeight };
}

export function textFontSize(canvas: HTMLCanvasElement): number {
  return Math.round(canvas.clientHeight * 0.032);
}

export function drawItem(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, item: WhiteboardItem) {
  if (item.kind === "text") {
    const { x, y } = toPixel(item);
    ctx.globalCompositeOperation = "source-over";
    ctx.font = `${item.fontWeight} ${textFontSize(canvas)}px ${item.fontFamily}`;
    ctx.fillStyle = item.color;
    ctx.textBaseline = "top";
    ctx.fillText(item.text, x, y);
    return;
  }
  ctx.globalCompositeOperation = item.erase ? "destination-out" : "source-over";
  if (item.points.length === 0) return;
  if (item.points.length === 1) {
    const p = toPixel(item.points[0]);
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
    const first = toPixel(item.points[0]);
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < item.points.length; i++) {
      const p = toPixel(item.points[i]);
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
    const { x, y } = toPixel(item);
    const fontSize = textFontSize(canvas);
    ctx.font = `${item.fontWeight} ${fontSize}px ${item.fontFamily}`;
    const width = ctx.measureText(item.text).width;
    const height = fontSize * 1.3;
    if (clientX >= x - 4 && clientX <= x + width + 4 && clientY >= y - 4 && clientY <= y + height + 4) {
      return item;
    }
  }
  return null;
}

type BroadcastEvent =
  | { event: "stroke_start"; payload: { id: string; point: WhiteboardPoint; color: string; width: number; erase: boolean } }
  | { event: "stroke_point"; payload: { id: string; point: WhiteboardPoint } }
  | { event: "text"; payload: WhiteboardText }
  | { event: "text_move"; payload: { id: string; x: number; y: number } }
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
      return [...items, { kind: "stroke", id: e.payload.id, color: e.payload.color, width: e.payload.width, erase: e.payload.erase, points: [e.payload.point] }];
    case "stroke_point":
      return items.map((it) => (it.kind === "stroke" && it.id === e.payload.id ? { ...it, points: [...it.points, e.payload.point] } : it));
    case "text":
      return [...items, e.payload];
    case "text_move":
      return items.map((it) => (it.kind === "text" && it.id === e.payload.id ? { ...it, x: e.payload.x, y: e.payload.y } : it));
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
