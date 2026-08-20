import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

// A single, module-level instance — not a fresh createBrowserClient()
// per call. supabase-js's autoRefreshToken keeps the access token
// alive via a timer owned by the client instance itself; a throwaway
// instance per call means that timer is created and immediately
// eligible for garbage collection before it ever fires, so the token
// silently expires ~1 hour after login (whenever the tab stays open
// that long) and every auth-dependent call — including RLS checks
// like `owner_id = auth.uid()` — starts failing from then on, even
// though publicly-readable data (e.g. profiles) keeps looking fine
// and masks it. This was the real cause behind study-group creation
// intermittently failing with a stale/expired session.
let browserClient: ReturnType<typeof createBrowserClient<Database>> | undefined;

export function createClient() {
  if (!browserClient) {
    browserClient = createBrowserClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    );
  }
  return browserClient;
}
