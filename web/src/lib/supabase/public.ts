import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Anonymous, cookie-free client for public pages (landing, categories,
 * sitemap). Because it never reads cookies(), the pages using it can be
 * statically cached and revalidated (ISR) instead of rendering on every
 * request, which is what makes first paint fast.
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
