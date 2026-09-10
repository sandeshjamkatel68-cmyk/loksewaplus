import { randomBytes, createHash } from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const TTL_SECONDS = 120;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** No auth required — this *is* the pre-login flow (the laptop calling
 *  this hasn't signed in yet). Only the sha256 hash is ever stored. */
export async function POST(request: Request) {
  const admin = createAdminClient();

  // Cheap opportunistic cleanup — no cron needed for a table this small.
  await admin.from("qr_login_requests").delete().lt("expires_at", new Date().toISOString());

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + TTL_SECONDS * 1000).toISOString();

  const { error } = await admin.from("qr_login_requests").insert({
    token_hash: hashToken(token),
    expires_at: expiresAt,
    request_ip: request.headers.get("x-forwarded-for") ?? null,
    request_user_agent: request.headers.get("user-agent") ?? null,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ token, expiresAt });
}
