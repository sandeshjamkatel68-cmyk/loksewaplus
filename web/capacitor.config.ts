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
    url: "https://loksewaplus-sepia.vercel.app",
    androidScheme: "https",
  },
};

export default config;
