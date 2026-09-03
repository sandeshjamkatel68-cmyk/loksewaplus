"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

// Only loads on public, unauthenticated pages (landing, /exams browsing,
// /contact, /privacy, /terms) — never under /app or /admin. A quiz in
// progress is exactly the kind of screen where a stray tap on an ad
// counts as invalid traffic against the AdSense account, so it's safer
// to never load the script there at all rather than rely on the AdSense
// dashboard's URL-exclusion setting.
const EXCLUDED_PREFIXES = ["/app", "/admin"];

export function AdsenseLoader() {
  const pathname = usePathname();
  if (EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return null;

  return (
    <Script
      async
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8665269312728517"
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  );
}
