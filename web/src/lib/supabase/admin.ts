import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Service-role client — bypasses RLS entirely. Never import this file
 * from anything that can end up in a client bundle (enforced by the
 * `server-only` import above, which throws at build time if it is).
 * Reserved for admin Server Actions and Edge Functions, e.g. CSV import
 * commits and XP/grading writes described in initialplan.md §4.3.
 *
 * Requires SUPABASE_SECRET_KEY (Project Settings → API → Secret keys) —
 * not set yet as of this commit, so calling this before that key is
 * added to `.env.local` will throw. Nothing in the app calls it yet.
 */
export function createAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
