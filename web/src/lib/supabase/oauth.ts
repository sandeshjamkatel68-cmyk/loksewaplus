import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { createClient } from "@/lib/supabase/client";

const NATIVE_REDIRECT = "com.loksewaplus.app://auth-callback";

/**
 * Google/Facebook refuse to complete OAuth inside an embedded WebView
 * (an anti-phishing policy, not something we can configure around),
 * which is exactly what the Capacitor app renders in. On native, this
 * opens the OAuth URL in the system browser (a trusted Chrome Custom
 * Tab) instead of navigating the in-app WebView there directly; the
 * hand-back is caught by NativeOAuthListener via a deep link. On web,
 * behavior is unchanged — supabase-js's own automatic redirect.
 */
export async function startOAuth(provider: "google" | "facebook"): Promise<string | null> {
  const supabase = createClient();

  if (Capacitor.isNativePlatform()) {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: NATIVE_REDIRECT, skipBrowserRedirect: true },
    });
    if (error) return error.message;
    if (data.url) await Browser.open({ url: data.url });
    return null;
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  return error?.message ?? null;
}
