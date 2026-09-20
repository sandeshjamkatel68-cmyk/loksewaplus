import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const limited = await rateLimit(request, "qr-deny", 20, 60, user.id);
  if (limited) return limited;

  const { token } = ((await request.json().catch(() => null)) ?? {}) as { token?: string };
  if (!token || typeof token !== "string") {
    return NextResponse.json({ error: "token is required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: row } = await admin
    .from("qr_login_requests")
    .select("id, status")
    .eq("token_hash", hashToken(token))
    .maybeSingle();

  if (!row || row.status !== "pending") {
    return NextResponse.json({ error: "This QR code has expired." }, { status: 410 });
  }

  await admin.from("qr_login_requests").update({ status: "denied", approved_by: user.id }).eq("id", row.id);

  await admin.from("audit_logs").insert({
    actor_id: user.id,
    action: "qr_login_denied",
    entity_type: "qr_login_requests",
    entity_id: row.id,
  });

  return NextResponse.json({ ok: true });
}
