"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";

/** Plain <iframe src={url}> — this app tried a custom pdf.js/react-pdf
 *  canvas renderer here first, chasing a "doesn't work on mobile" bug,
 *  but that renderer itself turned out to silently fail in ways that
 *  never surfaced a catchable error on a real phone (its background
 *  Worker, CDN range-request handling, etc. — see git history on this
 *  file for the full trail). The thing that's actually been proven to
 *  work on every real device tested is the browser's own native PDF
 *  viewer: confirmed live that opening this exact signed URL directly
 *  (not embedded) renders perfectly, and Supabase Storage's response
 *  carries no X-Frame-Options/frame-ancestors header that would stop
 *  it being framed either. So: trust the browser, not a custom
 *  renderer — an iframe is simpler and, unlike the custom renderer,
 *  demonstrably reliable. */
export function PdfViewer({ url }: { url: string }) {
  const [loaded, setLoaded] = useState(false);

  // iframes don't reliably fire a load error for PDF content the way
  // they would for a broken image, so this is a backstop: if it
  // hasn't signaled loaded within a few seconds, something's wrong —
  // show the direct-link escape hatch instead of leaving a blank pane
  // with no way out.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setLoaded(false);
    setSlow(false);
    const timer = window.setTimeout(() => setSlow(true), 8000);
    return () => window.clearTimeout(timer);
  }, [url]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-3 py-2">
        <p className="text-xs text-muted-foreground">
          {loaded ? "Viewing" : "Loading..."}
        </p>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="flex shrink-0 items-center gap-1 text-xs font-medium text-secondary-fg hover:underline"
        >
          Open in new tab <ExternalLink className="size-3" />
        </a>
      </div>
      <div className="relative min-h-0 flex-1 bg-muted/40">
        {!loaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
            {slow && (
              <div>
                <p className="text-sm text-muted-foreground">Taking longer than usual.</p>
                <a href={url} target="_blank" rel="noreferrer" className="text-sm font-medium text-secondary-fg hover:underline">
                  Open it in a new tab instead
                </a>
              </div>
            )}
          </div>
        )}
        <iframe
          key={url}
          src={url}
          title="Document"
          onLoad={() => setLoaded(true)}
          className="size-full border-0"
        />
      </div>
    </div>
  );
}
