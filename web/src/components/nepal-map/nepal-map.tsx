"use client";

import { useEffect, useMemo, useRef, useState, type WheelEvent, type PointerEvent } from "react";
import { Mountain, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useT } from "@/lib/i18n/language-context";
import { useNepalFacts, type NepalFact } from "@/lib/queries/nepal-facts";
import { DISTRICT_PATHS, PEAK_MARKERS, NEPAL_MAP_VIEWBOX } from "@/lib/nepal-map/districts.generated";
import { physiographicRegionOf, PHYSIOGRAPHIC_REGION_COLORS } from "@/lib/nepal-map/physiographic-regions";
import { NepalFactPanel } from "./nepal-fact-panel";

const PROVINCE_FILL: Record<number, string> = {
  1: "#c8dce8",
  2: "#f3d9b1",
  3: "#c9e0cf",
  4: "#d9d0ea",
  5: "#f0cfc9",
  6: "#f4e3a1",
  7: "#c3dfd6",
};

type Layer = "districts" | "peaks" | "both";
type ViewMode = "political" | "physical";

const [VB_X, VB_Y, VB_W, VB_H] = NEPAL_MAP_VIEWBOX.split(" ").map(Number);

function useInView<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, inView };
}

/**
 * A small layered range (a taller center peak flanked by two lower shoulders)
 * with shaded rock faces and a snow cap — reads as "mountain" rather than a
 * flat single triangle, and gently bobs so the peaks layer doesn't feel like
 * a static list of dots pinned to blank space.
 */
function PeakGlyph({ x, y, scale, active, delay }: { x: number; y: number; scale: number; active: boolean; delay: number }) {
  const s = (active ? 8 : 6.4) * scale;
  const h = s * 1.15;

  return (
    <g
      className="peak-glyph"
      style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${delay}ms` }}
      filter="url(#peak-shadow)"
    >
      {/* Shoulders — set back and lower, suggest a range rather than one summit */}
      <path d={`M ${x - s * 1.6} ${y + h * 0.32} L ${x - s * 0.55} ${y - h * 0.5} L ${x + s * 0.15} ${y + h * 0.32} Z`} fill="#8a7866" opacity={0.7} />
      <path d={`M ${x + s * 1.6} ${y + h * 0.32} L ${x + s * 0.55} ${y - h * 0.55} L ${x - s * 0.15} ${y + h * 0.32} Z`} fill="#7c6a58" opacity={0.7} />

      {/* Main peak: dark shaded face + lit face */}
      <path d={`M ${x} ${y - h} L ${x - s} ${y + h * 0.32} L ${x} ${y + h * 0.32} Z`} fill="#5c4c3d" />
      <path d={`M ${x} ${y - h} L ${x + s} ${y + h * 0.32} L ${x} ${y + h * 0.32} Z`} fill="#8a725c" />

      {/* Snow cap */}
      <path
        d={`M ${x} ${y - h} L ${x - s * 0.4} ${y - h * 0.28} L ${x - s * 0.12} ${y - h * 0.4} L ${x} ${y - h * 0.55} L ${x + s * 0.12} ${y - h * 0.4} L ${x + s * 0.4} ${y - h * 0.28} Z`}
        fill="#fff"
        className="peak-snow"
      />
    </g>
  );
}

export function NepalMap() {
  const { language } = useT();
  const { data: facts } = useNepalFacts();
  const [layer, setLayer] = useState<Layer>("districts");
  const [view, setView] = useState<ViewMode>("political");
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const { ref, inView } = useInView<HTMLDivElement>();

  const [viewBox, setViewBox] = useState({ x: VB_X, y: VB_Y, w: VB_W, h: VB_H });
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragState = useRef<{ x: number; y: number; vb: typeof viewBox } | null>(null);
  // Active touch points by pointer id, plus a snapshot taken the moment a
  // second finger lands — pinch-to-zoom needs both the starting distance
  // between fingers (to derive the zoom factor) and the starting viewBox
  // (so the map point under the fingers' midpoint stays there as it scales).
  const activePointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchState = useRef<{ dist: number; vb: typeof viewBox } | null>(null);
  const zoomScale = VB_W / viewBox.w;

  function zoomBy(factor: number, cx = viewBox.x + viewBox.w / 2, cy = viewBox.y + viewBox.h / 2) {
    setViewBox((vb) => {
      const newW = Math.min(VB_W, Math.max(VB_W / 8, vb.w / factor));
      const newH = (newW / vb.w) * vb.h;
      const relX = (cx - vb.x) / vb.w;
      const relY = (cy - vb.y) / vb.h;
      return { x: cx - relX * newW, y: cy - relY * newH, w: newW, h: newH };
    });
  }

  function resetZoom() {
    setViewBox({ x: VB_X, y: VB_Y, w: VB_W, h: VB_H });
  }

  function handleWheel(e: WheelEvent<SVGSVGElement>) {
    e.preventDefault();
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = viewBox.x + ((e.clientX - rect.left) / rect.width) * viewBox.w;
    const py = viewBox.y + ((e.clientY - rect.top) / rect.height) * viewBox.h;
    zoomBy(e.deltaY < 0 ? 1.25 : 0.8, px, py);
  }

  function pointerDistance() {
    const pts = [...activePointers.current.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  function handlePointerDown(e: PointerEvent<SVGSVGElement>) {
    (e.target as Element).setPointerCapture(e.pointerId);
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.current.size >= 2) {
      dragState.current = null;
      pinchState.current = { dist: pointerDistance(), vb: viewBox };
    } else {
      dragState.current = { x: e.clientX, y: e.clientY, vb: viewBox };
    }
  }
  function handlePointerMove(e: PointerEvent<SVGSVGElement>) {
    if (activePointers.current.has(e.pointerId)) {
      activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();

    if (activePointers.current.size >= 2 && pinchState.current) {
      const pts = [...activePointers.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const { vb, dist: startDist } = pinchState.current;
      const factor = startDist > 0 ? dist / startDist : 1;
      const newW = Math.min(VB_W, Math.max(VB_W / 8, vb.w / factor));
      const newH = (newW / vb.w) * vb.h;
      // Anchor: the map point under the fingers' midpoint when the pinch
      // started, expressed in the pre-pinch viewBox, stays under the
      // fingers' current midpoint as the map scales.
      const anchorX = vb.x + ((midX - rect.left) / rect.width) * vb.w;
      const anchorY = vb.y + ((midY - rect.top) / rect.height) * vb.h;
      const relX = (anchorX - vb.x) / vb.w;
      const relY = (anchorY - vb.y) / vb.h;
      setViewBox({ x: anchorX - relX * newW, y: anchorY - relY * newH, w: newW, h: newH });
      return;
    }

    if (!dragState.current) return;
    const dx = ((e.clientX - dragState.current.x) / rect.width) * dragState.current.vb.w;
    const dy = ((e.clientY - dragState.current.y) / rect.height) * dragState.current.vb.h;
    setViewBox({ ...dragState.current.vb, x: dragState.current.vb.x - dx, y: dragState.current.vb.y - dy });
  }
  function handlePointerUp(e: PointerEvent<SVGSVGElement>) {
    activePointers.current.delete(e.pointerId);
    pinchState.current = null;
    dragState.current =
      activePointers.current.size === 1
        ? { x: [...activePointers.current.values()][0].x, y: [...activePointers.current.values()][0].y, vb: viewBox }
        : null;
  }

  const factsBySlug = useMemo(() => {
    const map = new Map<string, NepalFact>();
    facts?.forEach((f) => map.set(f.slug, f));
    return map;
  }, [facts]);

  const hoveredFact = hoveredSlug ? factsBySlug.get(hoveredSlug) : undefined;
  const hoveredDistrict = hoveredSlug ? DISTRICT_PATHS.find((d) => d.slug === hoveredSlug) : undefined;
  const hoveredPeak = hoveredSlug ? PEAK_MARKERS.find((p) => p.slug === hoveredSlug) : undefined;
  // Anchor point for the hover card — a district's centroid, or a peak's
  // own marker position, so hovering a peak (not just clicking it) also
  // surfaces its facts on desktop, same as districts already do.
  const hoveredPoint = hoveredDistrict?.centroid ?? (hoveredPeak ? ([hoveredPeak.x, hoveredPeak.y] as const) : undefined);
  const selectedFact = selectedSlug ? factsBySlug.get(selectedSlug) : undefined;

  const showDistricts = layer === "districts" || layer === "both";
  const showPeaks = layer === "peaks" || layer === "both";
  const labelScale = Math.min(2.2, Math.max(0.6, zoomScale));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={layer} onValueChange={(v) => setLayer(v as Layer)}>
          <TabsList>
            <TabsTrigger value="districts">{language === "ne" ? "जिल्लाहरू" : "Districts"}</TabsTrigger>
            <TabsTrigger value="peaks">{language === "ne" ? "हिमशिखरहरू" : "Peaks"}</TabsTrigger>
            <TabsTrigger value="both">{language === "ne" ? "दुवै" : "Both"}</TabsTrigger>
          </TabsList>
        </Tabs>
        <Tabs value={view} onValueChange={(v) => setView(v as ViewMode)}>
          <TabsList>
            <TabsTrigger value="political">{language === "ne" ? "राजनीतिक" : "Political"}</TabsTrigger>
            <TabsTrigger value="physical">{language === "ne" ? "भौगोलिक" : "Physical"}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div ref={ref} className="relative mt-4 overflow-hidden rounded-xl border border-border bg-card p-2">
        <div className="absolute right-3 top-3 z-10 flex flex-col gap-1">
          <Button aria-label="Zoom in" size="icon" variant="outlined" className="size-8 bg-card" onClick={() => zoomBy(1.4)}>
            <ZoomIn className="size-4" />
          </Button>
          <Button aria-label="Zoom out" size="icon" variant="outlined" className="size-8 bg-card" onClick={() => zoomBy(1 / 1.4)}>
            <ZoomOut className="size-4" />
          </Button>
          <Button aria-label="Reset view" size="icon" variant="outlined" className="size-8 bg-card" onClick={resetZoom}>
            <RotateCcw className="size-4" />
          </Button>
        </div>

        <svg
          ref={svgRef}
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
          className="h-auto w-full touch-none"
          role="img"
          aria-label={language === "ne" ? "नेपालको नक्सा" : "Map of Nepal"}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <defs>
            <linearGradient id="nepal-map-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#eaf3fb" />
              <stop offset="100%" stopColor="#f8fafc" />
            </linearGradient>
            <filter id="peak-shadow" x="-50%" y="-50%" width="200%" height="200%">
              <feDropShadow dx="0" dy="0.6" stdDeviation="0.6" floodOpacity="0.25" />
            </filter>
          </defs>

          <rect x={VB_X} y={VB_Y} width={VB_W} height={VB_H} fill="url(#nepal-map-sky)" />

          {/* Faint country silhouette, always on — so the Peaks-only layer
              still reads as "mountains across Nepal" instead of icons
              floating on blank space when districts are hidden. */}
          {!showDistricts &&
            DISTRICT_PATHS.map((d) => <path key={`silhouette-${d.slug}`} d={d.d} fill="#e4ecf3" stroke="none" />)}

          {showDistricts &&
            DISTRICT_PATHS.map((d, i) => {
              const fill =
                view === "political"
                  ? (PROVINCE_FILL[d.province] ?? "#d8dee6")
                  : PHYSIOGRAPHIC_REGION_COLORS[physiographicRegionOf(d.slug)];
              return (
                <path
                  key={d.slug}
                  d={d.d}
                  data-slug={d.slug}
                  fill={fill}
                  stroke="var(--rule)"
                  strokeWidth={0.6}
                  className="cursor-pointer transition-[opacity,transform] duration-300 ease-out hover:brightness-95"
                  style={{
                    opacity: inView ? 1 : 0,
                    transformOrigin: "center",
                    transform: inView ? "scale(1)" : "scale(0.96)",
                    transitionDelay: `${Math.min(i, 60) * 8}ms`,
                    outline: hoveredSlug === d.slug || selectedSlug === d.slug ? "1.5px solid var(--secondary)" : "none",
                  }}
                  onMouseEnter={() => setHoveredSlug(d.slug)}
                  onMouseLeave={() => setHoveredSlug((s) => (s === d.slug ? null : s))}
                  onFocus={() => setHoveredSlug(d.slug)}
                  onClick={() => setSelectedSlug(d.slug)}
                  tabIndex={0}
                />
              );
            })}

          {showDistricts &&
            zoomScale > 0.9 &&
            DISTRICT_PATHS.map((d) => (
              <text
                key={`label-${d.slug}`}
                x={d.centroid[0]}
                y={d.centroid[1]}
                textAnchor="middle"
                fontSize={2.4 / labelScale + 1.6}
                fill="var(--ink)"
                className="pointer-events-none select-none"
                style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 0.6, strokeLinejoin: "round" }}
              >
                {language === "ne" ? factsBySlug.get(d.slug)?.name_ne ?? d.nameEn : d.nameEn}
              </text>
            ))}

          {showPeaks &&
            PEAK_MARKERS.map((p, i) => {
              const fact = factsBySlug.get(p.slug);
              const active = hoveredSlug === p.slug || selectedSlug === p.slug;
              const showLabel = active || zoomScale > 1.3;
              return (
                <g
                  key={p.slug}
                  className="cursor-pointer transition-[opacity,transform] duration-300 ease-out"
                  style={{
                    opacity: inView ? 1 : 0,
                    transformOrigin: `${p.x}px ${p.y}px`,
                    transform: inView ? "scale(1)" : "scale(0.5)",
                    transitionDelay: `${i * 25}ms`,
                  }}
                  onMouseEnter={() => setHoveredSlug(p.slug)}
                  onMouseLeave={() => setHoveredSlug((s) => (s === p.slug ? null : s))}
                  onClick={() => setSelectedSlug(p.slug)}
                >
                  {/* Invisible, generously-sized hit area — the drawn glyph
                      is thin and hard to land a finger on precisely once
                      zoomed out on a phone screen. */}
                  <circle cx={p.x} cy={p.y} r={9 * labelScale} fill="transparent" />
                  {active && <circle cx={p.x} cy={p.y} r={7 * labelScale} fill="var(--secondary)" opacity={0.18} className="peak-halo" />}
                  <PeakGlyph x={p.x} y={p.y} scale={labelScale} active={active} delay={i * 130} />
                  {showLabel && (
                    <text
                      x={p.x}
                      y={p.y - 9 * labelScale}
                      textAnchor="middle"
                      fontSize={2.6 / labelScale + 1.4}
                      fontWeight={600}
                      fill="var(--ink)"
                      className="pointer-events-none select-none"
                      style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 0.7, strokeLinejoin: "round" }}
                    >
                      {language === "ne" ? fact?.name_ne ?? p.nameEn : p.nameEn}
                    </text>
                  )}
                </g>
              );
            })}
        </svg>

        {hoveredFact && hoveredPoint && (() => {
          const leftPct = ((hoveredPoint[0] - viewBox.x) / viewBox.w) * 100;
          const topPct = ((hoveredPoint[1] - viewBox.y) / viewBox.h) * 100;
          // Centering the card on the point overflows the container near
          // the edges (a district like Kanchanpur sits close to the west
          // edge) — clamp the anchor point itself instead of the card, so
          // the card's edge stops at the container edge with a small
          // margin rather than spilling out and getting clipped.
          const clampedLeftPct = Math.min(88, Math.max(12, leftPct));
          const clampedTopPct = Math.max(8, topPct);
          return (
            <div
              className="pointer-events-none absolute z-10 hidden w-64 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover p-3 shadow-lg sm:block"
              style={{ left: `${clampedLeftPct}%`, top: `${clampedTopPct}%` }}
            >
              <NepalFactPanel fact={hoveredFact} language={language} />
            </div>
          );
        })()}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Mountain className="size-3.5" />
        {language === "ne"
          ? "ट्याप गर्नुहोस्, स्क्रोल गरेर जुम गर्नुहोस्, तान्नुहोस्"
          : "Tap for details, scroll to zoom, drag to pan"}
      </div>

      <Sheet open={!!selectedSlug} onOpenChange={(open) => !open && setSelectedSlug(null)}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>{language === "ne" ? "विवरण" : "Details"}</SheetTitle>
          </SheetHeader>
          {selectedFact ? (
            <NepalFactPanel fact={selectedFact} language={language} />
          ) : (
            <p className="text-sm text-muted-foreground">
              {language === "ne" ? "यस स्थानको विवरण अझै थपिएको छैन।" : "No facts added for this place yet."}
            </p>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
