"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

// Only fires when the root layout itself throws — route-level errors
// are caught by error.tsx instead. Next.js requires this file to
// render its own <html>/<body> since it fully replaces the root
// layout when triggered, so it can't rely on layout.tsx's providers
// (fonts, theme script, etc.) — kept deliberately minimal.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif" }}>
        <div
          style={{
            display: "flex",
            minHeight: "100vh",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 1rem",
            textAlign: "center",
            background: "#f7f7f5",
          }}
        >
          <span
            style={{
              display: "flex",
              width: "4rem",
              height: "4rem",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "1rem",
              background: "#1a365d",
              color: "#fff",
              fontWeight: 700,
              fontSize: "1.5rem",
            }}
          >
            L+
          </span>
          <h1 style={{ marginTop: "1.5rem", fontSize: "1.5rem", fontWeight: 600, color: "#101b2d" }}>
            Something went wrong
          </h1>
          <p style={{ marginTop: "0.5rem", maxWidth: "24rem", fontSize: "0.875rem", color: "#4a5568" }}>
            This wasn&apos;t supposed to happen. Reloading usually fixes it — if it keeps happening, let us know.
          </p>
          <button
            onClick={() => reset()}
            style={{
              marginTop: "1.5rem",
              padding: "0.5rem 1.25rem",
              borderRadius: "0.5rem",
              border: "none",
              background: "#1a365d",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
