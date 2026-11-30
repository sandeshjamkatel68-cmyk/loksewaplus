import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

// Supabase project host, derived from the same public URL the client
// already uses — needed in CSP connect-src/img-src (REST + Realtime
// websocket + Storage-served avatar images all live on this origin).
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseHost = supabaseUrl.replace(/^https?:\/\//, "");

// Next.js App Router streams RSC payloads via inline <script> tags that
// differ per request, so a hash-based script-src can't allow them —
// only 'unsafe-inline' (static rendering, kept) or per-request nonces
// (would force every page dynamic — rejected, see next.config.ts
// commit notes). React's own output-escaping remains the primary XSS
// defense either way.
// Google Analytics (gtag.js) and Microsoft Clarity are the third-party
// scripts this app loads (see layout.tsx) — each needs its own
// script-src/connect-src entries, or the browser silently blocks the
// script tag (script-src) or its telemetry beacons (connect-src)
// without a visible error anywhere but the console.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms https://pagead2.googlesyndication.com https://*.googlesyndication.com https://googleads.g.doubleclick.net https://partner.googleadservices.com https://www.googletagservices.com https://adservice.google.com https://fundingchoicesmessages.google.com https://*.adtrafficquality.google",
  "style-src 'self' 'unsafe-inline'",
  // gorkhapatraonline.com serves the thumbnail images on the daily
  // Gorkhapatra news pull (web/src/lib/gorkhapatra-pull.ts); c.clarity.ms
  // is Clarity's own tracking-pixel beacon (scripts.clarity.ms loads the
  // actual script, covered by the *.clarity.ms script-src entry above) —
  // without these the browser silently drops those requests.
  `img-src 'self' data: https://${supabaseHost} https://gorkhapatraonline.com https://*.clarity.ms https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.google.com.np https://*.adtrafficquality.google`,
  "font-src 'self'",
  `connect-src 'self' https://${supabaseHost} wss://${supabaseHost} https://www.googletagmanager.com https://*.google-analytics.com https://*.sentry.io https://www.clarity.ms https://*.clarity.ms https://pagead2.googlesyndication.com https://*.doubleclick.net https://*.adtrafficquality.google https://fundingchoicesmessages.google.com`,
  // Supabase Storage signed URLs are embedded directly in an <iframe>
  // to display PIN-unlocked topic PDFs (src/components/exams/topic-documents.tsx) — without
  // this origin here, CSP silently blocks the iframe and it just shows
  // a broken-document icon with no console error explaining why.
  `frame-src https://${supabaseHost} https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://*.googlesyndication.com https://www.google.com https://fundingchoicesmessages.google.com`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

// CSP and HSTS are production-only:
// - Next dev's Fast Refresh relies on eval() and injects its own
//   inline scripts, which the strict script-src below would block.
// - HSTS pins the browser to HTTPS-only for this host for up to two
//   years — sending it in dev would make http://localhost:3000
//   permanently redirect to a nonexistent https origin until manually
//   cleared in the browser.
if (process.env.NODE_ENV === "production") {
  securityHeaders.push(
    { key: "Content-Security-Policy", value: csp },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  );
}

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  // The /exams and /app/exams path segment was dropped in favor of
  // routing categories directly off the root (e.g. /loksewa/... instead
  // of /exams/loksewa/...). These URLs were already indexed and linked
  // externally, so permanent redirects preserve that instead of 404ing.
  async redirects() {
    return [
      { source: "/exams", destination: "/categories", permanent: true },
      { source: "/exams/:category", destination: "/:category", permanent: true },
      { source: "/exams/:category/:level/:subject", destination: "/:category/:level/:subject", permanent: true },
      { source: "/app/exams", destination: "/app/categories", permanent: true },
      { source: "/app/exams/:category", destination: "/app/:category", permanent: true },
      { source: "/app/exams/:category/:level", destination: "/app/:category/:level", permanent: true },
      { source: "/app/exams/:category/:level/:subject", destination: "/app/:category/:level/:subject", permanent: true },
      {
        source: "/app/exams/:category/:level/:subject/:topic",
        destination: "/app/:category/:level/:subject/:topic",
        permanent: true,
      },
    ];
  },
};

// org/project/authToken are only needed to upload source maps for
// readable stack traces — safe to leave unset (SENTRY_ORG,
// SENTRY_PROJECT, SENTRY_AUTH_TOKEN env vars) until a Sentry project
// exists; the plugin skips the upload step gracefully rather than
// failing the build.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: !process.env.CI,
});
