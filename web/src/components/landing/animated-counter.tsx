"use client";

import { useEffect, useRef, useState } from "react";

/** Counts up from 0 to `value` once scrolled into view. Server renders
 *  the real final number (see the `<noscript>`-safe initial state
 *  below) so this is a progressive enhancement, not a source of truth —
 *  nothing here can regress SEO or first paint. `delay` (ms) holds off
 *  the count-up start — for a row of several of these (e.g. the hero
 *  stats, already visible on load) firing all at once instantly reads
 *  as an abrupt flash rather than a deliberate reveal; staggering each
 *  one slightly makes it feel considered instead of instant/robotic. */
export function AnimatedCounter({ value, suffix = "", delay = 0 }: { value: number; suffix?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);
  const started = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const node = ref.current;
    if (!node || started.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started.current) return;
        started.current = true;
        observer.disconnect();
        setDisplay(0);
        timeoutRef.current = setTimeout(() => {
          const duration = 1200;
          const start = performance.now();
          function tick(now: number) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplay(Math.round(value * eased));
            if (progress < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        }, delay);
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      clearTimeout(timeoutRef.current);
    };
  }, [value, delay]);

  return (
    <span ref={ref}>
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}
