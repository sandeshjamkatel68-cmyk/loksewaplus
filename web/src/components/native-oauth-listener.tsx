"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { createClient } from "@/lib/supabase/client";

/**
 * Google/Facebook refuse to complete OAuth inside an embedded WebView
 * (the exact surface this Capacitor app renders in) as an anti-
 * phishing policy — not something we can configure around. The fix is
 * opening the OAuth URL in the system browser (a trusted Chrome Custom
 * Tab, via Browser.open in the sign-in/sign-up pages) instead of
 * navigating the in-app WebView there directly, then catching the
 * hand-back here: Google approves -> Supabase exchanges the code for
 * its own auth code -> redirects the *system browser* to our custom
 * scheme (com.loksewaplus.app://auth-callback?code=...) -> Android
 * routes that to this app as an `appUrlOpen` event instead of loading
 * it as a page, since MainActivity declares a matching intent-filter.
 */
export function NativeOAuthListener() {
  const router = useRouter();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const handle = App.addListener("appUrlOpen", async ({ url }) => {
      if (!url.startsWith("com.loksewaplus.app://auth-callback")) return;

      const code = new URL(url).searchParams.get("code");
      await Browser.close().catch(() => {});
      if (!code) return;

      const supabase = createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        router.replace("/signin?error=auth_callback_failed");
        return;
      }
      router.replace("/app/dashboard");
    });

    return () => {
      handle.then((h) => h.remove());
    };
  }, [router]);

  return null;
}
