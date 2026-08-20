import type { Metadata, Viewport } from "next";
import { Poppins, Mukta, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n/language-context";
import { QueryClientProvider } from "@/lib/query-client-provider";
import { ThemeProvider } from "@/lib/theme-context";
import { AppSplash } from "@/components/app-splash";
import { NativeOAuthListener } from "@/components/native-oauth-listener";

// Runs before hydration so a stored "dark"/"system"+OS-dark choice
// doesn't flash light first. Light stays the default with no script at
// all — see globals.css for why prefers-color-scheme is deliberately
// not auto-applied.
const themeInitScript = `
(function () {
  try {
    var stored = window.localStorage.getItem("loksewaplus:theme");
    var theme = stored === "dark" || stored === "system" ? stored : "light";
    if (theme === "system") {
      theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    document.documentElement.dataset.theme = theme;
  } catch (e) {}
})();
`;

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal"],
});

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Loksewa Plus",
  description: "Bilingual Loksewa exam preparation platform",
};

// Without this, mobile browsers (and the Android WebView) lay the
// page out on a wide desktop-like virtual canvas and zoom-to-fit it —
// which is why the md: desktop sidebar was showing up on phones, and
// why the whole page could be panned/moved around like a photo instead
// of behaving like an app screen.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${mukta.variable} ${ibmPlexMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider>
          <QueryClientProvider>
            <LanguageProvider>
              <AppSplash />
              <NativeOAuthListener />
              {children}
            </LanguageProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
