"use client";

import { useEffect, useRef, useState } from "react";

const SESSION_KEY = "loksewaplus:splash-shown";

/**
 * Animated branding screen shown once per session on cold load, on
 * both the website and the Android app. Android still shows its own
 * native static launch image first (android:windowBackground) — that
 * frame is an unavoidable OS-level thing that paints before the
 * WebView/JS has even started, so it can't be this animation or run
 * any longer than the OS takes to hand off. This component is what
 * actually runs afterward on both platforms, so it's the one place
 * that needs to match — previously it was skipped entirely on native,
 * leaving Android with only that static image and no real animated
 * loading screen at all.
 */
export function AppSplash() {
  // Always starts "hidden" so server and client render identically on
  // first paint (a lazy useState initializer that reads
  // window/sessionStorage here would make the client's first render
  // disagree with the server's, which is a real hydration mismatch —
  // caught via Next's dev-mode overlay, not just theoretical). The
  // decision to show happens in an effect below, after hydration.
  const [phase, setPhase] = useState<"hidden" | "visible" | "exiting">("hidden");
  const startedRef = useRef(false);

  useEffect(() => {
    // Strict Mode (dev) mounts every component twice; the ref (unlike
    // a plain guarded early-return) survives that so this body still
    // only ever runs once per real mount.
    if (startedRef.current) return;
    if (window.sessionStorage.getItem(SESSION_KEY)) return;
    startedRef.current = true;
    window.sessionStorage.setItem(SESSION_KEY, "1");
    setPhase("visible");
  }, []);

  // One timer per phase, not both scheduled together off "visible": a
  // single effect keyed on `phase` that fires setTimeout(1000) *and*
  // setTimeout(1450) both re-runs when phase flips to "exiting" (its
  // own dependency), and that re-run's cleanup cancels the still-
  // pending 1450ms timer before the guard blocks rescheduling it —
  // phase gets permanently stuck at "exiting", opacity 0 but still
  // `fixed inset-0` in the DOM, silently eating every click on the
  // page forever. Caught by a Playwright click that timed out in
  // production. Splitting the transition into one timer per phase
  // fixes it: each phase schedules only its own next step.
  useEffect(() => {
    if (phase === "visible") {
      const t = setTimeout(() => setPhase("exiting"), 2200);
      return () => clearTimeout(t);
    }
    if (phase === "exiting") {
      const t = setTimeout(() => {
        // Clears the inline navy background layout.tsx's init script
        // forces for this same cold-start path — otherwise it outlives
        // the splash and permanently overrides the real (light-theme)
        // page background underneath for the rest of the session.
        document.documentElement.style.background = "";
        setPhase("hidden");
      }, 450);
      return () => clearTimeout(t);
    }
  }, [phase]);

  if (phase === "hidden") return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ink transition-opacity duration-[450ms] ease-out ${
        phase === "exiting" ? "pointer-events-none opacity-0" : "opacity-100"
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
