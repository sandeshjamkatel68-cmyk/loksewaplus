import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { STAFF_ROLES } from "@/lib/auth/staff-roles";
import { rateLimit } from "@/lib/rate-limit";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Called from the phone, which is already signed in, and mints a fresh
 *  session for that same account and hands it to the waiting laptop. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  // QR sign-in exists for admin convenience, so restrict it to staff
  // accounts so it's not an alternate login surface for everyone.
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !STAFF_ROLES.has(profile.role)) {
    return NextResponse.json({ error: "QR sign-in is only available for staff accounts." }, { status: 403 });
  }

  const limited = await rateLimit(request, "qr-approve", 20, 60, user.id);
  if (limited) return limited;

  const { token } = ((await request.json().catch(() => null)) ?? {}) as { token?: string };
  if (!token || typeof token !== "string") {
    return NextResponse.json({ error: "token is required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: row } = await admin
    .from("qr_login_requests")
    .select("id, status, expires_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();

  if (!row || row.status !== "pending" || new Date(row.expires_at) < new Date()) {
    return NextResponse.json({ error: "This QR code has expired." }, { status: 410 });
  }

  // A fresh pair, not the caller's current one; inherits the same AAL
  // (if the phone did TOTP, the laptop lands signed in at aal2 too).
  const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
  if (refreshErr || !refreshed.session) {
    console.error("qr approve: refreshSession failed", refreshErr);
    return NextResponse.json({ error: "Could not complete sign-in. Please try again." }, { status: 500 });
  }

  const { error: updateErr } = await admin
    .from("qr_login_requests")
    .update({
      status: "approved",
      approved_by: user.id,
      access_token: refreshed.session.access_token,
      refresh_token: refreshed.session.refresh_token,
    })
    .eq("id", row.id);
  if (updateErr) {
    console.error("qr approve: update failed", updateErr);
    return NextResponse.json({ error: "Could not complete sign-in. Please try again." }, { status: 500 });
  }

  await admin.from("audit_logs").insert({
    actor_id: user.id,
    action: "qr_login_approved",
    entity_type: "qr_login_requests",
    entity_id: row.id,
  });

  return NextResponse.json({ ok: true });
}
