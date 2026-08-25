"use client";

import Link from "next/link";
import { ChevronLeft, Loader2 } from "lucide-react";
import { use } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n/language-context";
import { useSubjectBySlugs, useTopicsForSubject } from "@/lib/queries/taxonomy";
import { findSyllabusChapterByName } from "@/lib/pretest-syllabus";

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
  const { data: topics, isLoading: topicsLoading } = useTopicsForSubject(chain?.subject.id);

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

      {chain && <ChapterSyllabus nameEn={chain.subject.name_en} />}

      {(chainLoading || topicsLoading) && (
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading topics...
        </div>
      )}

      {chainError && (
        <Card className="p-5 text-sm text-muted-foreground">
          No content published yet for this category/level/subject.
        </Card>
      )}

      {chain && topics && topics.length === 0 && (
        <Card className="p-5 text-sm text-muted-foreground">No topics published yet for this chapter.</Card>
      )}

      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {topics?.map((t) => (
          <Link key={t.id} href={`/app/exams/${category}/${level}/${subject}/${t.slug}`}>
            {/* Real syllabus topic text, not a UI label — Nepali stays
                primary/large regardless of the site's EN/NE toggle. */}
            <Card className="flex h-full min-h-40 flex-col justify-center gap-2 p-5 transition-all hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <h3 className="lang-ne font-headline line-clamp-3 text-lg font-semibold">{t.name_ne}</h3>
                {t.setCount === 0 && <Badge variant="outline" className="shrink-0">Coming soon</Badge>}
              </div>
              <p className="line-clamp-2 text-sm text-muted-foreground">{t.name_en}</p>
              {t.setCount > 0 && (
                <p className="text-xs text-muted-foreground">{t.setCount} set{t.setCount === 1 ? "" : "s"}</p>
              )}
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

/**
 * Static, hardcoded chapter sub-topic list (1.1, 1.2, ...) shown before
 * the actual topics — the real document's full breakdown for this
 * chapter, shown regardless of how the underlying topics have been
 * structured/renamed/merged as content gets authored. Only renders for
 * chapters that exist in the syllabus reference data.
 */
function ChapterSyllabus({ nameEn }: { nameEn: string }) {
  const chapter = findSyllabusChapterByName(nameEn);
  if (!chapter) return null;

  return (
    <Card className="p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Syllabus for this chapter</p>
      <ol className="mt-3 space-y-3">
        {chapter.topics.map((topic, i) => (
          <li key={i} className="flex gap-2 text-sm">
            <span className="shrink-0 text-muted-foreground">
              {chapter.numberNe}.{["१", "२", "३", "४", "५", "६", "७"][i]}
            </span>
            <span>
              <span className="lang-ne block font-medium">{topic.ne}</span>
              <span className="block text-muted-foreground">{topic.en}</span>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
