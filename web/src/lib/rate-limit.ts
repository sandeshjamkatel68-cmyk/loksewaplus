import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

function clientIp(request: Request) {
  // Vercel sets these itself; a client can't spoof them past the edge.
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

/**
 * Returns a 429 response when `name` has been hit more than `max` times from
 * this caller (per IP, or per `identity` when given) within `windowSeconds`;
 * otherwise null. Fails open on database errors so an outage in the limiter
 * can't lock everyone out.
 */
export async function rateLimit(
  request: Request,
  name: string,
  max: number,
  windowSeconds: number,
  identity?: string,
): Promise<NextResponse | null> {
  try {
    const { data, error } = await createAdminClient().rpc("check_rate_limit", {
      p_key: `${name}:${identity ?? clientIp(request)}`,
      p_max: max,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      console.error("rate limit check failed", error);
      return null;
    }
    if (data === false) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down and try again shortly." },
        { status: 429, headers: { "Retry-After": String(windowSeconds) } },
      );
    }
  } catch (e) {
    console.error("rate limit check failed", e);
  }
  return null;
}
