"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { Loader2, Minus, Plus } from "lucide-react";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

// Self-hosted worker (same origin, bundled by Next) instead of a CDN
// URL — a cross-origin worker script would be silently blocked by this
// app's production CSP (no worker-src set, so it falls back to
// default-src 'self'), and more importantly this is the actual fix for
// the real bug: an <iframe src="<pdf-url>"> only renders a PDF because
// the DESKTOP browser happens to have a built-in PDF viewer plugin —
// mobile Chrome/Safari don't reliably have one, so the iframe showed
// blank/broken there. react-pdf renders every page itself (via pdf.js,
// to <canvas>), so it works identically on every device.
pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

const MIN_SCALE = 0.6;
const MAX_SCALE = 2.5;

/** Renders a PDF faithfully (true pdf.js rendering, not a browser
 *  plugin) at whatever width its container actually has — resizes
 *  live, so it's genuinely responsive on a phone, not just "doesn't
 *  overflow". Continuous vertical scroll through every page, since
 *  that's the natural reading pattern on mobile. */
export function PdfViewer({ url }: { url: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scaleAdjust, setScaleAdjust] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) setContainerWidth(width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Belt-and-suspenders against ever hanging silently again (the
  // underlying fetch aborting without onLoadError firing is exactly
  // what caused the real "blank white screen on mobile" bug) — if
  // nothing has resolved within 15s, surface the same actionable
  // fallback as a real error instead of spinning forever.
  useEffect(() => {
    setNumPages(null);
    setError(null);
    const timer = window.setTimeout(() => {
      setNumPages((n) => {
        if (n == null) setError("timeout");
        return n;
      });
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [url]);

  const pageWidth = containerWidth > 0 ? Math.min(containerWidth - 16, 900) * scaleAdjust : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-center gap-2 border-b border-border bg-card p-2">
        <button
          onClick={() => setScaleAdjust((s) => Math.max(MIN_SCALE, s - 0.15))}
          disabled={scaleAdjust <= MIN_SCALE}
          className="flex size-8 items-center justify-center rounded-full border border-border text-foreground disabled:opacity-40"
          aria-label="Zoom out"
        >
          <Minus className="size-4" />
        </button>
        <span className="min-w-[3.5rem] text-center text-xs text-muted-foreground">{Math.round(scaleAdjust * 100)}%</span>
        <button
          onClick={() => setScaleAdjust((s) => Math.min(MAX_SCALE, s + 0.15))}
          disabled={scaleAdjust >= MAX_SCALE}
          className="flex size-8 items-center justify-center rounded-full border border-border text-foreground disabled:opacity-40"
          aria-label="Zoom in"
        >
          <Plus className="size-4" />
        </button>
        {numPages != null && <span className="ml-2 text-xs text-muted-foreground">{numPages} page{numPages === 1 ? "" : "s"}</span>}
      </div>

      <div ref={containerRef} className="min-h-0 flex-1 overflow-auto bg-muted/40">
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm text-muted-foreground">Couldn&apos;t render this PDF for viewing.</p>
            <a href={url} target="_blank" rel="noreferrer" className="text-sm font-medium text-secondary-fg hover:underline">
              Open it in a new tab instead
            </a>
          </div>
        ) : (
          <Document
            file={url}
            // Supabase Storage is fronted by a CDN (Cloudflare) — two
            // range requests for "the same" file can land on different
            // edge nodes with a slightly different cached copy, and
            // pdf.js aborts the whole fetch the moment it sees an
            // ETag/length mismatch between chunks. That reproduced
            // 100% of the time on the real deployed site (CDN in the
            // path) while never failing on localhost (no CDN) —
            // confirmed live against both. Forcing one plain full-file
            // fetch instead of chunked range requests sidesteps it.
            options={{ disableStream: true, disableAutoFetch: true, disableRange: true }}
            onLoadSuccess={({ numPages: n }) => setNumPages(n)}
            onLoadError={() => setError("load-failed")}
            loading={
              <div className="flex h-full items-center justify-center p-10">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
              </div>
            }
            className="flex flex-col items-center gap-3 py-3"
          >
            {containerWidth > 0 &&
              Array.from({ length: numPages ?? 0 }, (_, i) => (
                <Page
                  key={i}
                  pageNumber={i + 1}
                  width={pageWidth}
                  className="overflow-hidden rounded-lg shadow-sm"
                  loading={<div className="flex h-40 items-center justify-center"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>}
                />
              ))}
          </Document>
        )}
      </div>
    </div>
  );
}

