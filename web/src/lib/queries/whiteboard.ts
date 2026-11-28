import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

// A live "describe the topic" overlay a host can draw/write on top of
// their screen, broadcast in real time to anyone currently on the
// matching contest room page. Deliberately NOT backed by a database
// table: strokes are high-frequency and purely transient narration aids
// (nothing anyone needs to query or replay later), so a plain Supabase
// Realtime broadcast channel - no RLS, no migration - is the right
// tool. Coordinates travel as fractions of the sender's own viewport
// (0..1), not pixels, so they land in roughly the same place on a
// receiver's screen regardless of its own window size. Both sides draw
// incrementally straight onto a <canvas> as events arrive, rather than
// keeping every point in React state and re-rendering - a narration
// stroke can be hundreds of points, and this is a drawing surface, not
// a data table.

export type WhiteboardPoint = { x: number; y: number };
export type WhiteboardTextPayload = {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  fontFamily: string;
  fontWeight: string;
};

function channelName(roomId: string) {
  return `whiteboard-${roomId}`;
}

/** Host side: send-only. */
export function useWhiteboardBroadcast(roomId: string | undefined) {
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);

  useEffect(() => {
    if (!roomId) return;
    const supabase = createClient();
    const channel = supabase.channel(channelName(roomId));
    // Sends before the channel finishes joining are silently dropped,
    // so channelRef is only populated once SUBSCRIBED actually fires,
    // not right after calling subscribe().
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") channelRef.current = channel;
    });
    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [roomId]);

  function startStroke(id: string, point: WhiteboardPoint, color: string, width: number, erase = false) {
    channelRef.current?.send({ type: "broadcast", event: "stroke_start", payload: { id, point, color, width, erase } });
  }
  function addPoint(id: string, point: WhiteboardPoint) {
    channelRef.current?.send({ type: "broadcast", event: "stroke_point", payload: { id, point } });
  }
  function addText(item: WhiteboardTextPayload) {
    channelRef.current?.send({ type: "broadcast", event: "text", payload: item });
  }
  function clear() {
    channelRef.current?.send({ type: "broadcast", event: "clear", payload: {} });
  }

  return { startStroke, addPoint, addText, clear, isLive: !!roomId };
}

function drawTextOnCanvas(ctx: CanvasRenderingContext2D, item: WhiteboardTextPayload, canvas: HTMLCanvasElement) {
  const fontSize = Math.round(canvas.clientHeight * 0.032);
  ctx.font = `${item.fontWeight} ${fontSize}px ${item.fontFamily}`;
  ctx.fillStyle = item.color;
  ctx.textBaseline = "top";
  ctx.fillText(item.text, item.x * canvas.clientWidth, item.y * canvas.clientHeight);
}

/** Viewer side: receive-only, draws straight onto the given canvas as
 *  events arrive. Starting fresh on mount (no history fetch) is
 *  deliberate - joining mid-draw starts from a blank board, same as
 *  walking into a room mid-sentence. */
export function useWhiteboardViewer(roomId: string | undefined, canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const lastPointRef = useRef<Map<string, WhiteboardPoint>>(new Map());
  const strokeStyleRef = useRef<Map<string, { color: string; width: number; erase: boolean }>>(new Map());

  useEffect(() => {
    if (!roomId) return;
    const supabase = createClient();

    function withCtx(fn: (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) fn(ctx, canvas);
    }

    const channel = supabase
      .channel(channelName(roomId))
      .on("broadcast", { event: "stroke_start" }, ({ payload }) => {
        const { id, point, color, width, erase } = payload as {
          id: string; point: WhiteboardPoint; color: string; width: number; erase?: boolean;
        };
        lastPointRef.current.set(id, point);
        strokeStyleRef.current.set(id, { color, width, erase: !!erase });
        withCtx((ctx, canvas) => {
          ctx.globalCompositeOperation = erase ? "destination-out" : "source-over";
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(point.x * canvas.clientWidth, point.y * canvas.clientHeight, width / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = "source-over";
        });
      })
      .on("broadcast", { event: "stroke_point" }, ({ payload }) => {
        const { id, point } = payload as { id: string; point: WhiteboardPoint };
        const prev = lastPointRef.current.get(id);
        const style = strokeStyleRef.current.get(id);
        lastPointRef.current.set(id, point);
        if (!prev || !style) return;
        withCtx((ctx, canvas) => {
          ctx.globalCompositeOperation = style.erase ? "destination-out" : "source-over";
          ctx.strokeStyle = style.color;
          ctx.lineWidth = style.width;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(prev.x * canvas.clientWidth, prev.y * canvas.clientHeight);
          ctx.lineTo(point.x * canvas.clientWidth, point.y * canvas.clientHeight);
          ctx.stroke();
          ctx.globalCompositeOperation = "source-over";
        });
      })
      .on("broadcast", { event: "text" }, ({ payload }) => {
        withCtx((ctx, canvas) => drawTextOnCanvas(ctx, payload as WhiteboardTextPayload, canvas));
      })
      .on("broadcast", { event: "clear" }, () => {
        withCtx((ctx, canvas) => ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight));
        lastPointRef.current.clear();
        strokeStyleRef.current.clear();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);
}

export { drawTextOnCanvas };
