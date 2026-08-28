"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";

/**
 * Android's hardware/gesture back button doesn't reliably drive
 * Next.js's client-side (History API) navigation on its own inside a
 * Capacitor WebView — with no listener registered, it can end up
 * appearing to do nothing, or reload the same screen instead of
 * actually going back. Driving it explicitly through the app's own
 * router fixes that. Exits the app once there's nothing left to go
 * back to, matching standard Android back behavior.
 */
export function NativeBackButton() {
  const router = useRouter();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const handle = App.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) {
        router.back();
      } else {
        App.exitApp();
      }
    });

    return () => {
      handle.then((h) => h.remove());
    };
  }, [router]);

  return null;
}
