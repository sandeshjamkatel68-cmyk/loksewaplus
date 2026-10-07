"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { X } from "lucide-react";
import Link from "next/link";

const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.loksewaplus.app";
const DISMISS_KEY = "loksewaplus:app-banner-dismissed";
const REPROMPT_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * A small "get the app" strip shown only to someone on an Android
 * phone browsing the plain website — never inside the installed
 * Capacitor app itself (Capacitor.isNativePlatform() is false there,
 * true inside the real app), and never on desktop or iOS, where
 * there's no matching Play Store listing to send them to.
 */
export function MobileWebAppBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    if (!/Android/i.test(navigator.userAgent)) return;
    try {
      const at = Number(window.localStorage.getItem(DISMISS_KEY));
      if (at && Date.now() - at < REPROMPT_AFTER_MS) return;
    } catch {}
    setVisible(true);
  }, []);

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
    setVisible(false);
  }

  if (!visible) return null;

  // Not sticky on purpose — every page already has its own sticky
  // top-0 header, and two sticky siblings both pinned to top:0 would
  // overlap each other during scroll instead of stacking. A plain
  // top-of-document strip still gets seen immediately on open, then
  // scrolls away normally with the rest of the page.
  return (
    <div className="relative z-50 flex items-center gap-2.5 bg-ink px-3 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] text-paper">
      <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 3.5v17a1 1 0 0 0 1.53.85l13.75-8.5a1 1 0 0 0 0-1.7L5.53 2.65A1 1 0 0 0 4 3.5Z" fill="url(#mwab-psg)" />
        <defs>
          <linearGradient id="mwab-psg" x1="4" y1="3" x2="19" y2="12" gradientUnits="userSpaceOnUse">
            <stop stopColor="#00D4FF" />
            <stop offset="0.5" stopColor="#5BE1A8" />
            <stop offset="1" stopColor="#FFCE00" />
          </linearGradient>
        </defs>
      </svg>
      <p className="min-w-0 flex-1 truncate text-xs">
        Get the लोकसेवा Plus app for a faster, smoother experience.
      </p>
      <Link
        href={PLAY_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={dismiss}
        className="shrink-0 rounded-md bg-paper px-2.5 py-1 text-xs font-semibold text-ink"
      >
        Get app
      </Link>
      <button aria-label="Dismiss" onClick={dismiss} className="shrink-0 text-paper/60">
        <X className="size-4" />
      </button>
    </div>
  );
}
