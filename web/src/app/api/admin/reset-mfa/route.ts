import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Only admins can reset another user's MFA" }, { status: 403 });
  }

  const limited = await rateLimit(request, "reset-mfa", 10, 60, user.id);
  if (limited) return limited;

  const { targetUserId } = ((await request.json().catch(() => null)) ?? {}) as { targetUserId?: string };
  if (!targetUserId || typeof targetUserId !== "string") {
    return NextResponse.json({ error: "targetUserId is required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: targetUser, error: getUserErr } = await admin.auth.admin.getUserById(targetUserId);
  if (getUserErr || !targetUser.user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const factors = targetUser.user.factors ?? [];
  if (factors.length === 0) {
    return NextResponse.json({ deletedCount: 0, message: "This user has no MFA factors to reset." });
  }

  for (const factor of factors) {
    const { error: deleteErr } = await admin.auth.admin.mfa.deleteFactor({ id: factor.id, userId: targetUserId });
    if (deleteErr) {
      return NextResponse.json({ error: deleteErr.message }, { status: 502 });
    }
  }

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: "reset_user_mfa",
    entity_type: "user",
    entity_id: targetUserId,
    after: { factors_removed: factors.length },
  });

  return NextResponse.json({ deletedCount: factors.length });
}
