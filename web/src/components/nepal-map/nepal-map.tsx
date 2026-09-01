"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Mountain } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useT } from "@/lib/i18n/language-context";
import { useNepalFacts, type NepalFact } from "@/lib/queries/nepal-facts";
import { DISTRICT_PATHS, PEAK_MARKERS, NEPAL_MAP_VIEWBOX } from "@/lib/nepal-map/districts.generated";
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

export function NepalMap() {
  const { language } = useT();
  const { data: facts } = useNepalFacts();
  const [layer, setLayer] = useState<Layer>("districts");
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const { ref, inView } = useInView<HTMLDivElement>();

  const factsBySlug = useMemo(() => {
    const map = new Map<string, NepalFact>();
    facts?.forEach((f) => map.set(f.slug, f));
    return map;
  }, [facts]);

  const hoveredFact = hoveredSlug ? factsBySlug.get(hoveredSlug) : undefined;
  const hoveredDistrict = hoveredSlug ? DISTRICT_PATHS.find((d) => d.slug === hoveredSlug) : undefined;
  const selectedFact = selectedSlug ? factsBySlug.get(selectedSlug) : undefined;

  const showDistricts = layer === "districts" || layer === "both";
  const showPeaks = layer === "peaks" || layer === "both";

  return (
    <div>
      <Tabs value={layer} onValueChange={(v) => setLayer(v as Layer)}>
        <TabsList>
          <TabsTrigger value="districts">
            {language === "ne" ? "जिल्लाहरू" : "Districts"}
          </TabsTrigger>
          <TabsTrigger value="peaks">
            {language === "ne" ? "हिमशिखरहरू" : "Peaks"}
          </TabsTrigger>
          <TabsTrigger value="both">{language === "ne" ? "दुवै" : "Both"}</TabsTrigger>
        </TabsList>
      </Tabs>

      <div ref={ref} className="relative mt-4 rounded-xl border border-border bg-card p-2">
        <svg
          viewBox={NEPAL_MAP_VIEWBOX}
          className="h-auto w-full"
          role="img"
          aria-label={language === "ne" ? "नेपालको नक्सा" : "Map of Nepal"}
        >
          {showDistricts &&
            DISTRICT_PATHS.map((d, i) => (
              <path
                key={d.slug}
                d={d.d}
                data-slug={d.slug}
                fill={PROVINCE_FILL[d.province] ?? "#d8dee6"}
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
            ))}

          {showPeaks &&
            PEAK_MARKERS.map((p) => (
              <g
                key={p.slug}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredSlug(p.slug)}
                onMouseLeave={() => setHoveredSlug((s) => (s === p.slug ? null : s))}
                onClick={() => setSelectedSlug(p.slug)}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={hoveredSlug === p.slug || selectedSlug === p.slug ? 5 : 3.5}
                  fill="var(--flag)"
                  stroke="white"
                  strokeWidth={1}
                  className="transition-all"
                />
              </g>
            ))}
        </svg>

        {/* Desktop hover card */}
        {hoveredFact && hoveredDistrict && (
          <div
            className="pointer-events-none absolute z-10 hidden w-64 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover p-3 shadow-lg sm:block"
            style={{
              left: `${(hoveredDistrict.centroid[0] / 800) * 100}%`,
              top: `${(hoveredDistrict.centroid[1] / 500) * 100}%`,
            }}
          >
            <NepalFactPanel fact={hoveredFact} language={language} />
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
        <Mountain className="size-3.5" />
        {language === "ne"
          ? "जिल्ला हेर्न ट्याप गर्नुहोस्, विवरणका लागि"
          : "Tap a district or peak to see details"}
      </div>

      {/* Mobile / tap details */}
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
