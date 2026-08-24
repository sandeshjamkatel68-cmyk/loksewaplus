"use client";

import Link from "next/link";
import { ChevronLeft, Loader2 } from "lucide-react";
import { use } from "react";
import { Card } from "@/components/ui/card";
import { useT } from "@/lib/i18n/language-context";
import { useLevelBySlugs, useSubjectsForLevel } from "@/lib/queries/taxonomy";

export default function SubjectSelectionPage({
  params,
}: {
  params: Promise<{ category: string; level: string }>;
}) {
  const { category, level } = use(params);
  const { language } = useT();

  const { data: chain, isLoading: chainLoading, isError: chainError } = useLevelBySlugs(category, level);
  const { data: subjects, isLoading: subjectsLoading } = useSubjectsForLevel(chain?.level.id);

  return (
    <div className="space-y-5">
      <div>
        <Link
          href={`/app/exams/${category}`}
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> Back
        </Link>
        {chain && (
          <>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {chain.category.name_en} &gt; {chain.level.name_en}
            </p>
            <h1 className="font-headline text-2xl font-semibold sm:text-3xl">
              {language === "ne" ? chain.level.name_ne : chain.level.name_en}
            </h1>
          </>
        )}
      </div>

      {(chainLoading || subjectsLoading) && (
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading subjects...
        </div>
      )}

      {chainError && (
        <Card className="p-5 text-sm text-muted-foreground">This level doesn&apos;t exist.</Card>
      )}

      {chain && subjects && subjects.length === 0 && (
        <Card className="p-5 text-sm text-muted-foreground">No subjects published yet for this level.</Card>
      )}

      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {subjects?.map((subject) => (
          <Link key={subject.id} href={`/app/exams/${category}/${level}/${subject.slug}`}>
            <Card className="flex h-full min-h-40 flex-col justify-center gap-2 p-5 transition-all hover:-translate-y-0.5 hover:shadow-md">
              <h3 className="font-headline line-clamp-3 text-lg font-semibold">
                {language === "ne" ? subject.name_ne : subject.name_en}
              </h3>
              <p className={`line-clamp-2 text-sm text-muted-foreground ${language === "ne" ? "lang-ne" : ""}`}>
                {language === "ne" ? subject.name_en : subject.name_ne}
              </p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
