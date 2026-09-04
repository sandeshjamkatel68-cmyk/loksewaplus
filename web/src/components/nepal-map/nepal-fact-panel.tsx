import { Mountain } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { NepalFact } from "@/lib/queries/nepal-facts";

export const PROVINCE_NAMES: Record<number, { en: string; ne: string }> = {
  1: { en: "Koshi", ne: "कोशी" },
  2: { en: "Madhesh", ne: "मधेश" },
  3: { en: "Bagmati", ne: "बागमती" },
  4: { en: "Gandaki", ne: "गण्डकी" },
  5: { en: "Lumbini", ne: "लुम्बिनी" },
  6: { en: "Karnali", ne: "कर्णाली" },
  7: { en: "Sudurpashchim", ne: "सुदूरपश्चिम" },
};

export function NepalFactPanel({ fact, language }: { fact: NepalFact; language: "en" | "ne" }) {
  const isNe = language === "ne";
  const isPeak = fact.kind === "peak";

  return (
    <div className={isNe ? "lang-ne" : ""}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {isPeak && (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#8a725c]/15 text-[#8a725c]">
              <Mountain className="size-4" />
            </span>
          )}
          <p className="font-headline text-lg font-semibold leading-tight">{isNe ? fact.name_ne : fact.name_en}</p>
        </div>
        {fact.province && (
          <Badge variant="outline" className="shrink-0">
            {isNe ? PROVINCE_NAMES[fact.province].ne : PROVINCE_NAMES[fact.province].en}
          </Badge>
        )}
        {isPeak && fact.elevation_m && (
          <Badge className="shrink-0 border-none bg-[#8a725c] text-white">
            {fact.elevation_m.toLocaleString()} m
          </Badge>
        )}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
        {(fact.headquarters_en || fact.headquarters_ne) && (
          <div>
            <p className="text-xs text-muted-foreground">{isNe ? "सदरमुकाम" : "Headquarters"}</p>
            <p className="font-medium">{isNe ? fact.headquarters_ne : fact.headquarters_en}</p>
          </div>
        )}
        {fact.area_sq_km && (
          <div>
            <p className="text-xs text-muted-foreground">{isNe ? "क्षेत्रफल" : "Area"}</p>
            <p className="font-medium">{fact.area_sq_km.toLocaleString()} km²</p>
          </div>
        )}
        {fact.population && (
          <div>
            <p className="text-xs text-muted-foreground">{isNe ? "जनसंख्या" : "Population"}</p>
            <p className="font-medium">{fact.population.toLocaleString()}</p>
          </div>
        )}
        {!isPeak && fact.elevation_m && (
          <div>
            <p className="text-xs text-muted-foreground">{isNe ? "उचाइ" : "Elevation"}</p>
            <p className="font-medium">{fact.elevation_m.toLocaleString()} m</p>
          </div>
        )}
      </div>

      {(fact.famous_places_en || fact.famous_places_ne) && (
        <div className="mt-2">
          <p className="text-xs text-muted-foreground">{isPeak ? (isNe ? "क्षेत्र" : "Region") : isNe ? "प्रसिद्ध स्थलहरू" : "Famous places"}</p>
          <p className="text-sm">{isNe ? fact.famous_places_ne : fact.famous_places_en}</p>
        </div>
      )}

      {(fact.facts_en || fact.facts_ne) && (
        <p className={`mt-3 rounded-md p-2.5 text-sm text-foreground ${isPeak ? "bg-[#8a725c]/10" : "bg-secondary/10"}`}>
          {isNe ? fact.facts_ne : fact.facts_en}
        </p>
      )}
    </div>
  );
}
