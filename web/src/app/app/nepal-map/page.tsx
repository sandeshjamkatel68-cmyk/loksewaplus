"use client";

import { Map } from "lucide-react";
import { useT } from "@/lib/i18n/language-context";
import { NepalMap } from "@/components/nepal-map/nepal-map";

export default function NepalMapPage() {
  const { language } = useT();
  return (
    <div>
      <div className="mb-5 flex items-center gap-2.5">
        <span className="flex size-10 items-center justify-center rounded-full bg-flag/10 text-flag-fg">
          <Map className="size-5" />
        </span>
        <div>
          <h1 className={`font-headline text-2xl font-semibold ${language === "ne" ? "lang-ne" : ""}`}>
            {language === "ne" ? "नेपालको नक्सा" : "Explore Nepal"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {language === "ne"
              ? "जिल्ला र हिमशिखरहरू ट्याप गरेर लोकसेवा-सान्दर्भिक तथ्यहरू हेर्नुहोस्।"
              : "Tap a district or peak to see Loksewa-relevant GK facts."}
          </p>
        </div>
      </div>
      <NepalMap />
    </div>
  );
}
