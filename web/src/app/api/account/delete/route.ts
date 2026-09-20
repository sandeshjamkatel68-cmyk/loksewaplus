import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";

/**
 * Self-service account deletion. Deleting your own auth.users row
 * requires the admin API (no client-SDK "delete yourself" method
 * exists), so this route re-authenticates the caller server-side
 * first — nothing here trusts a client-supplied user id.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const limited = await rateLimit(request, "account-delete", 3, 3600, user.id);
  if (limited) return limited;

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("account delete failed", error);
    return NextResponse.json({ error: "Could not delete the account. Please try again." }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
