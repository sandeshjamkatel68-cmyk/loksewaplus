import * as Sentry from "@sentry/nextjs";

// No-ops safely when NEXT_PUBLIC_SENTRY_DSN is unset (e.g. local dev,
// or before a Sentry project has been created) — Sentry.init() treats
// an empty/undefined dsn as "disabled" rather than throwing.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  // Session Replay is deliberately not enabled — this app shows real
  // student quiz answers and account data; recording screen sessions
  // needs an explicit privacy-review decision, not a default-on flag.
});

// Required so the SDK can tag errors with the route being navigated
// to/from, instead of just the current one.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
