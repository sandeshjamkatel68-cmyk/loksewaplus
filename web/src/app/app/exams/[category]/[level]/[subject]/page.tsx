"use client";

import Link from "next/link";
import { ChevronLeft, Loader2 } from "lucide-react";
import { use } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n/language-context";
import { useSetCountsByTopicSlug, useSubjectBySlugs } from "@/lib/queries/taxonomy";
import { findSyllabusChapterBySlug } from "@/lib/pretest-syllabus";

export default function TopicSelectionPage({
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
  const { data: setCounts, isLoading: countsLoading } = useSetCountsByTopicSlug(chain?.subject.id);
  // Matched by the URL's own subject slug, not by parsing the DB
  // subject's name — decouples the static browsing structure entirely
  // from whatever an admin/CSV import names the subject row as.
  const chapter = findSyllabusChapterBySlug(subject);

  return (
    <div className="space-y-5">
      <div>
        <Link
          href={`/app/exams/${category}/${level}`}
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

      {(chainLoading || countsLoading) && (
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading topics...
        </div>
      )}

      {chainError && (
        <Card className="p-5 text-sm text-muted-foreground">
          No content published yet for this category/level/subject.
        </Card>
      )}

      {chain && !chapter && (
        <Card className="p-5 text-sm text-muted-foreground">No topics published yet for this chapter.</Card>
      )}

      {chapter && (
        <div className="grid auto-rows-fr gap-4 sm:grid-cols-2">
          {chapter.topics.map((t, i) => {
            const count = setCounts?.get(t.slug) ?? 0;
            return (
              <Link key={i} href={`/app/exams/${category}/${level}/${subject}/${t.slug}`}>
                {/* Real syllabus text, not a UI label — Nepali stays
                    primary/large regardless of the site's EN/NE toggle.
                    Shown in full (no truncation) since this is the exact
                    document wording, justified for a document-like read. */}
                <Card className="flex h-full flex-col gap-2 p-5 transition-all hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-start justify-between gap-2">
                    <span className="shrink-0 font-data text-xs text-muted-foreground">
                      {chapter.numberNe}.{["१", "२", "३", "४", "५", "६", "७"][i]}
                    </span>
                    {count === 0 && <Badge variant="outline" className="shrink-0">Coming soon</Badge>}
                  </div>
                  <h3 className="lang-ne text-justify font-headline text-lg font-semibold">{t.ne}</h3>
                  <p className="text-justify text-sm text-muted-foreground">{t.en}</p>
                  {count > 0 && (
                    <p className="text-xs text-muted-foreground">{count} set{count === 1 ? "" : "s"}</p>
                  )}
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
