"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Loader2 } from "lucide-react";
import { use, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { useT } from "@/lib/i18n/language-context";
import { useCategoryBySlug, useLevelsForCategory } from "@/lib/queries/taxonomy";

export default function LevelSelectionPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = use(params);
  const { language } = useT();
  const router = useRouter();

  const { data: cat, isLoading: catLoading, isError: catError } = useCategoryBySlug(category);
  const { data: levels, isLoading: levelsLoading } = useLevelsForCategory(cat?.id);

  // A category only ever has one hidden "General" level in practice
  // (see the CSV importer / New Question form) — skip straight past
  // this screen instead of making it a real pick-a-level step. Only
  // falls through to the picker below for legacy categories that
  // genuinely still have more than one.
  useEffect(() => {
    if (levels && levels.length === 1) {
      router.replace(`/app/exams/${category}/${levels[0].slug}`);
    }
  }, [levels, category, router]);

  if (levels && levels.length === 1) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/app/exams"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> Back
        </Link>
        {cat && (
          <h1 className="font-headline text-2xl font-semibold sm:text-3xl">
            {language === "ne" ? cat.name_ne : cat.name_en}
          </h1>
        )}
      </div>

      {(catLoading || levelsLoading) && (
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading levels...
        </div>
      )}

      {catError && (
        <Card className="p-5 text-sm text-muted-foreground">This category doesn&apos;t exist.</Card>
      )}

      {cat && levels && levels.length === 0 && (
        <Card className="p-5 text-sm text-muted-foreground">No levels published yet for this category.</Card>
      )}

      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {levels?.map((level) => (
          <Link key={level.id} href={`/app/exams/${category}/${level.slug}`}>
            <Card className="flex h-full min-h-40 flex-col justify-center gap-2 p-5 transition-all hover:-translate-y-0.5 hover:shadow-md">
              <h3 className="font-headline line-clamp-3 text-lg font-semibold">
                {language === "ne" ? level.name_ne : level.name_en}
              </h3>
              <p className={`line-clamp-2 text-sm text-muted-foreground ${language === "ne" ? "lang-ne" : ""}`}>
                {language === "ne" ? level.name_en : level.name_ne}
              </p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
