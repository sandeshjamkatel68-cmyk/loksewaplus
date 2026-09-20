// navigator.vibrate works in the Android WebView; it's a silent no-op
// on iOS Safari and desktop, so callers never need to feature-check.
export function haptic(kind: "tap" | "success" | "error" = "tap") {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  navigator.vibrate(kind === "tap" ? 10 : kind === "success" ? [15, 40, 15] : [30, 40, 30]);
}
