"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const SESSION_KEY = "lsp-login-recorded";

/** Logs one login event per browser session so admins can see who was
 *  active and when. The server also dedupes within 30 minutes, so this
 *  is best-effort and never blocks or surfaces errors to the user. */
export function LoginRecorder() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // sessionStorage blocked — still record, server dedupes.
    }
    createClient()
      .rpc("record_login", { p_user_agent: navigator.userAgent })
      .then(() => undefined, () => undefined);
  }, []);
  return null;
}
