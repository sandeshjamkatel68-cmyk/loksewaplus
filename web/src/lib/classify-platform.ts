/** Best-effort "what device/browser is this" from a raw User-Agent
 *  string — same buckets as the admin_analytics SQL platform/browser
 *  split (admin_insights), just reusable client-side for a per-row
 *  label (e.g. the live class attendance list) instead of an aggregate
 *  chart. Returns null when there's nothing to classify. */
export function classifyPlatform(ua: string | null | undefined): string | null {
  if (!ua) return null;

  const platform = /wv\)/i.test(ua) || /capacitor/i.test(ua)
    ? "Android app"
    : /android/i.test(ua)
      ? "Android"
      : /iphone|ipad/i.test(ua)
        ? "iOS"
        : /windows/i.test(ua)
          ? "Windows"
          : /macintosh|mac os/i.test(ua)
            ? "Mac"
            : /linux/i.test(ua)
              ? "Linux"
              : "Other device";

  const browser = /edg\//i.test(ua)
    ? "Edge"
    : /firefox/i.test(ua)
      ? "Firefox"
      : /wv\)/i.test(ua)
        ? "App"
        : /chrome|crios/i.test(ua)
          ? "Chrome"
          : /safari/i.test(ua)
            ? "Safari"
            : null;

  return browser ? `${platform} · ${browser}` : platform;
}
