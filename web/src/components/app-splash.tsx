"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";

const SESSION_KEY = "loksewaplus:splash-shown";

/**
 * Brief animated branding screen shown once per session on cold load,
 * for the *website* only. Skipped entirely inside the Capacitor
 * Android app — that already gets its own native static splash on
 * launch, and stacking this animated one right after it read as two
 * different splash screens back to back rather than one smooth
 * handoff, so the native app just goes straight to content.
 */
export function AppSplash() {
  // Lazy initializer, not an effect: decides + records "already shown"
  // exactly once per real mount. Scheduling the fade timers in a
  // *separate* effect keyed on `phase` (below) matters because React's
  // dev-mode Strict Mode mounts every component twice (mount → cleanup
  // → mount again) — an early-return-guarded effect here would let the
  // first mount's timers get cleared on cleanup with nothing left to
  // reschedule them, permanently stranding the splash visible.
  const [phase, setPhase] = useState<"hidden" | "visible" | "exiting">(() => {
    if (typeof window === "undefined") return "hidden";
    if (Capacitor.isNativePlatform()) return "hidden";
    if (window.sessionStorage.getItem(SESSION_KEY)) return "hidden";
    window.sessionStorage.setItem(SESSION_KEY, "1");
    return "visible";
  });

  useEffect(() => {
    if (phase !== "visible") return;
    const exitTimer = setTimeout(() => setPhase("exiting"), 1000);
    const hideTimer = setTimeout(() => setPhase("hidden"), 1450);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);
    };
  }, [phase]);

  if (phase === "hidden") return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ink transition-opacity duration-[450ms] ease-out ${
        phase === "exiting" ? "opacity-0" : "opacity-100"
      }`}
      aria-hidden="true"
    >
      <div className="animate-splash-in flex flex-col items-center gap-4">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-secondary font-headline text-2xl font-bold text-white">
          L+
        </span>
        <div className="flex flex-col items-center gap-0.5">
          <p className="lang-ne text-xl font-semibold text-paper">लोकसेवा प्लस</p>
          <p className="text-sm font-medium tracking-[0.2em] text-paper/60">LOKSEWA PLUS</p>
        </div>
      </div>
    </div>
  );
}
