"use client";

import Link from "next/link";
import { ChevronLeft, Loader2 } from "lucide-react";
import { use } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/language-context";
import { useSetsForSubject, useSubjectBySlugs } from "@/lib/queries/taxonomy";
import { findSyllabusChapterByName } from "@/lib/pretest-syllabus";

type SetRow = NonNullable<ReturnType<typeof useSetsForSubject>["data"]>[number];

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

      {chain && <ChapterSyllabus nameEn={chain.subject.name_en} />}

      {chain && sets && sets.length === 0 && (
        <Card className="p-5 text-sm text-muted-foreground">
          No published sets in {language === "ne" ? chain.subject.name_ne : chain.subject.name_en} yet.
        </Card>
      )}

      {sets && <SetGroups sets={sets} />}
    </div>
  );
}

/**
 * Static, hardcoded chapter sub-topic list (1.1, 1.2, ...) shown before
 * the actual practice sets — the real document's full breakdown for
 * this chapter, shown regardless of whether each sub-topic has content
 * yet, so a student sees the whole scope of the chapter up front. Only
 * renders for chapters that exist in the syllabus reference data.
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

/**
 * Sets optionally scope to a Topic (e.g. real syllabi number practice
 * sets per topic within a chapter, not per whole subject). Groups by
 * topic when present, with a heading per topic; any legacy sets with
 * no topic_id (existing subjects, e.g. Environment & Population) fall
 * into one heading-less group so today's flat look is unchanged when
 * nothing in a subject has adopted topics yet.
 */
function SetGroups({ sets }: { sets: SetRow[] }) {
  const groups = new Map<string, { name: string | null; nameNe: string | null; sortOrder: number; sets: SetRow[] }>();
  for (const set of sets) {
    const key = set.topic_id ?? "__ungrouped";
    if (!groups.has(key)) {
      groups.set(key, {
        name: set.topics?.name_en ?? null,
        nameNe: set.topics?.name_ne ?? null,
        sortOrder: set.topics?.sort_order ?? Number.MAX_SAFE_INTEGER,
        sets: [],
      });
    }
    groups.get(key)!.sets.push(set);
  }

  const ordered = [...groups.values()].sort((a, b) => a.sortOrder - b.sortOrder);
  const onlyUngrouped = ordered.length === 1 && ordered[0].name === null;

  return (
    <div className="space-y-6">
      {ordered.map((group) => (
        <div key={group.name ?? "ungrouped"}>
          {/* Real syllabus topic text, not a UI label — Nepali stays
              primary/large here regardless of the site's EN/NE toggle,
              same treatment as the chapter cards above. */}
          {!onlyUngrouped && group.name && (
            <Card className="mb-3 p-4">
              <h2 className="lang-ne font-headline text-lg font-semibold">{group.nameNe}</h2>
              <p className="text-sm text-muted-foreground">{group.name}</p>
            </Card>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.sets.map((set) => (
              <SetCard key={set.id} set={set} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function SetCard({ set }: { set: SetRow }) {
  const questionCount = set.set_questions?.[0]?.count ?? 0;
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-2">
        <span className="flex size-8 items-center justify-center rounded-md bg-muted font-data text-xs font-semibold">
          {set.set_number ?? "—"}
        </span>
        <Badge variant="outline" className="capitalize">
          {set.mode}
        </Badge>
      </div>
      <div>
        <h3 className="lang-ne font-headline text-base font-semibold">{set.title_ne}</h3>
        <p className="text-sm text-muted-foreground">{set.title_en}</p>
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
}
