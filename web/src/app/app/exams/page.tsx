"use client";

import Link from "next/link";
import { Landmark, FileLock2, GraduationCap, Shield, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/language-context";
import { useCategories } from "@/lib/queries/taxonomy";

const icons: Record<string, typeof Shield> = {
  shield: Shield,
  "grad-cap": GraduationCap,
  bank: Landmark,
  "file-lock": FileLock2,
};

export default function ExamsPage() {
  const { t, language } = useT();
  const { data: categories, isLoading, isError } = useCategories();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-headline text-2xl font-semibold sm:text-3xl">
          {language === "ne" ? "परीक्षा श्रेणीहरू" : "Exam Categories"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {language === "ne"
            ? "तयारी सुरु गर्न श्रेणी छान्नुहोस्। सबै सामग्री आधिकारिक रूपमा प्रमाणित छ।"
            : "Select a category to begin your preparation. All materials are officially verified."}
        </p>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading categories...
        </div>
      )}

      {isError && (
        <Card className="border-wrong/30 bg-wrong/5 p-5 text-sm text-wrong">
          Couldn&apos;t load exam categories. Please try again.
        </Card>
      )}

      {categories && categories.length === 0 && (
        <Card className="p-5 text-sm text-muted-foreground">No categories published yet.</Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories?.map((cat) => {
          const Icon = icons[cat.icon ?? ""] ?? Shield;
          const imageUrl = cat.image_url;
          return (
            <Card
              key={cat.id}
              className="relative flex flex-col gap-3 overflow-hidden p-5"
              style={
                imageUrl
                  ? { backgroundImage: `url(${imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
                  : undefined
              }
            >
              {imageUrl && <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/10" />}
              <div className="relative flex items-start justify-between">
                {cat.code && <Badge className={imageUrl ? "border-white/30 bg-white/15 text-white" : undefined}>{cat.code}</Badge>}
                <Icon className={`size-5 ${imageUrl ? "text-white/90" : "text-muted-foreground"}`} />
              </div>
              <div className="relative">
                <h3 className={`font-headline text-lg font-semibold ${imageUrl ? "text-white" : ""}`}>
                  {language === "ne" ? cat.name_ne : cat.name_en}
                </h3>
                <p className={`text-sm ${language === "ne" ? "lang-ne" : ""} ${imageUrl ? "text-white/80" : "text-muted-foreground"}`}>
                  {language === "ne" ? cat.name_en : cat.name_ne}
                </p>
              </div>
              {(cat.description_en || cat.description_ne) && (
                <p className={`relative text-sm ${imageUrl ? "text-white/80" : "text-muted-foreground"}`}>
                  {language === "ne" ? cat.description_ne : cat.description_en}
                </p>
              )}
              <div className={`relative mt-auto flex items-center justify-end border-t pt-3 ${imageUrl ? "border-white/20" : "border-border"}`}>
                <Button asChild size="sm">
                  <Link href={`/app/exams/${cat.slug}`}>
                    {t("common.startPrep")}
                  </Link>
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
