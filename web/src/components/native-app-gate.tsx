"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { createClient } from "@/lib/supabase/client";

/**
 * The marketing landing page makes sense for a website visitor who
 * needs convincing to sign up — it makes no sense inside the native
 * app, where installing it already established intent. On native only,
 * skip straight past it: logged in -> dashboard, not logged in ->
 * sign-in. Wraps the landing page content so that content never even
 * flashes on screen natively — `isNativePlatform()` is synchronous, so
 * the decision to hide is made before first paint; only the follow-up
 * session check (to pick dashboard vs sign-in) is async.
 */
export function NativeAppGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isNative] = useState(() => Capacitor.isNativePlatform());

  useEffect(() => {
    if (!isNative) return;
    let cancelled = false;
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      router.replace(data.session ? "/app/dashboard" : "/signin");
    });
    return () => {
      cancelled = true;
    };
  }, [isNative, router]);

  if (isNative) return null;
  return <>{children}</>;
}
