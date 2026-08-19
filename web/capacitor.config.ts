import type { CapacitorConfig } from "@capacitor/cli";

// This app has real server-side pieces (auth middleware, API routes,
// SSR pages) that can't be statically bundled offline, so the native
// shell loads the live deployed site directly rather than a local
// webDir build — same pattern as any "installable web app" wrapper.
// Requires network connectivity, same as the website itself.
const config: CapacitorConfig = {
  appId: "com.loksewaplus.app",
  appName: "Loksewa Plus",
  webDir: "public",
  server: {
    // Points straight at /signin, not the marketing landing page ("/")
    // — that page's static HTML paints before any client JS can run,
    // so a client-side redirect off of "/" always flashes the real
    // marketing content first. Loading /signin directly means an
    // unauthenticated user sees the right screen from the first paint,
    // no flash; an already-authenticated user gets bounced to the
    // dashboard by a check on that same page (see (auth)/signin/page.tsx).
    url: "https://loksewaplus-sepia.vercel.app/signin",
    androidScheme: "https",
  },
};

export default config;
