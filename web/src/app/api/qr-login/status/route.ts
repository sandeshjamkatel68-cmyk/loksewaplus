import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Polled by the laptop every ~1.5s. No auth required — the random
 *  token itself is the credential for "which login request is mine". */
export async function GET(request: Request) {
  // Polled every ~1.5s (about 40/min) for up to 2 minutes.
  const limited = await rateLimit(request, "qr-status", 90, 60);
  if (limited) return limited;

  const token = new URL(request.url).searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "token is required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: row } = await admin
    .from("qr_login_requests")
    .select("id, status, expires_at, access_token, refresh_token")
    .eq("token_hash", hashToken(token))
    .maybeSingle();

  if (!row || new Date(row.expires_at) < new Date()) {
    return NextResponse.json({ status: "expired" });
  }

  if (row.status === "pending") {
    return NextResponse.json({ status: "pending" });
  }

  if (row.status === "denied") {
    await admin.from("qr_login_requests").delete().eq("id", row.id);
    return NextResponse.json({ status: "denied" });
  }

  // approved — burn-after-read so the tokens can never be replayed.
  await admin.from("qr_login_requests").delete().eq("id", row.id);
  return NextResponse.json({
    status: "approved",
    access_token: row.access_token,
    refresh_token: row.refresh_token,
  });
}
