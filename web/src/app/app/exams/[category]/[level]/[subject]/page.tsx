"use client";

import Link from "next/link";
import { ChevronLeft, Loader2 } from "lucide-react";
import { use } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/language-context";
import { useSetsForSubject, useSubjectBySlugs } from "@/lib/queries/taxonomy";

export default function SetSelectionPage({
  params,
}: {
  params: Promise<{ category: string; level: string; subject: string }>;
}) {
  const { category, level, subject } = use(params);
  const { language } = useT();

  const { data: chain, isLoading: chainLoading, isError: chainError } = useSubjectBySlugs(
    category,
    level,
    subject,
  );
  const { data: sets, isLoading: setsLoading } = useSetsForSubject(chain?.subject.id);

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/app/exams"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> Back
        </Link>
        {chain && (
          <>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {chain.category.name_en} &gt; {chain.level.name_en} &gt; {chain.subject.name_en}
            </p>
            <h1 className="font-headline text-2xl font-semibold sm:text-3xl">
              {language === "ne" ? chain.subject.name_ne : chain.subject.name_en}
            </h1>
          </>
        )}
      </div>

      {(chainLoading || setsLoading) && (
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading sets...
        </div>
      )}

      {chainError && (
        <Card className="p-5 text-sm text-muted-foreground">
          No content published yet for this category/level/subject.
        </Card>
      )}

      {chain && sets && sets.length === 0 && (
        <Card className="p-5 text-sm text-muted-foreground">
          No published sets in {language === "ne" ? chain.subject.name_ne : chain.subject.name_en} yet.
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sets?.map((set) => {
          const questionCount = set.set_questions?.[0]?.count ?? 0;
          return (
            <Card key={set.id} className="flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="flex size-8 items-center justify-center rounded-md bg-muted font-data text-xs font-semibold">
                  {set.set_number ?? "—"}
                </span>
                <Badge variant="outline" className="capitalize">
                  {set.mode}
                </Badge>
              </div>
              <div>
                <h3 className="font-headline text-base font-semibold">
                  {language === "ne" ? set.title_ne : set.title_en}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {language === "ne" ? set.title_en : set.title_ne}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>{questionCount} questions</span>
                <span>·</span>
                <span>{Math.round(set.duration_seconds / 60)} min</span>
                <span>·</span>
                <span>{set.total_marks} marks</span>
              </div>
              {set.access === "premium" && <Badge variant="warning">Premium</Badge>}
              <div className="mt-auto pt-1">
                <Button asChild variant="outlined" className="w-full">
                  <Link href={`/app/play/${set.id}`}>Start</Link>
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
