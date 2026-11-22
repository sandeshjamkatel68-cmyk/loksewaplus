"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Fades + slides a section up once it enters the viewport. Pure CSS
 * transition (see [data-reveal] in globals.css) driven by a single
 * IntersectionObserver per instance, no animation library, so it
 * doesn't touch the bundle-size/TBT work already done on this page.
 */
export function Reveal({
  children,
  delayMs = 0,
  className,
}: {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let revealTimer: ReturnType<typeof setTimeout> | null = null;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          revealTimer = setTimeout(() => setRevealed(true), delayMs);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    // Fail-safe: content must never depend entirely on the observer
    // actually firing (a thrown error elsewhere on the page, an odd
    // browser quirk) - if it hasn't revealed itself after a few
    // seconds regardless of scroll position, show it anyway.
    const fallback = setTimeout(() => setRevealed(true), 4000);
    return () => {
      observer.disconnect();
      if (revealTimer) clearTimeout(revealTimer);
      clearTimeout(fallback);
    };
  }, [delayMs]);

  return (
    <div ref={ref} data-reveal data-revealed={revealed} className={className}>
      {children}
    </div>
  );
}
