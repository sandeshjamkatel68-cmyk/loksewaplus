"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ListTree, Loader2 } from "lucide-react";
import { use, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n/language-context";
import {
  useLevelBySlugs,
  useSetCountsBySubjectForLevel,
  useSubjectImagesForLevel,
  useSubjectsForLevel,
} from "@/lib/queries/taxonomy";
import { PRETEST_SYLLABUS } from "@/lib/pretest-syllabus";
import { CHAPTER_ICONS } from "@/lib/pretest-chapter-icons";

const IS_PRETEST = (category: string, level: string) => category === "sangathit-sanstha-pretest" && level === "pretest";

export default function SubjectSelectionPage({
  params,
}: {
  params: Promise<{ category: string; level: string }>;
}) {
  const { category, level } = use(params);
  const { language } = useT();
  const router = useRouter();

  const { data: chain, isLoading: chainLoading, isError: chainError } = useLevelBySlugs(category, level);
  const { data: subjects, isLoading: subjectsLoading } = useSubjectsForLevel(chain?.level.id);
  const { data: subjectImages } = useSubjectImagesForLevel(chain?.level.id);
  const { data: subjectSetCounts } = useSetCountsBySubjectForLevel(chain?.level.id);

  // Flat categories (e.g. Pretest Full Set) have exactly one subject —
  // skip straight past this picker, same as the level picker already
  // does for categories with only one level.
  useEffect(() => {
    if (!IS_PRETEST(category, level) && subjects && subjects.length === 1) {
      router.replace(`/app/exams/${category}/${level}/${subjects[0].slug}`);
    }
  }, [subjects, category, level, router]);

  if (!IS_PRETEST(category, level) && subjects && subjects.length === 1) {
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

      {IS_PRETEST(category, level) && (
        <Link
          href={`/app/exams/${category}/${level}/syllabus`}
          className="lang-ne flex items-center gap-2 rounded-lg border border-secondary/30 bg-secondary/5 px-4 py-3 text-sm font-medium text-secondary hover:bg-secondary/10"
        >
          <ListTree className="size-4 shrink-0" /> पूर्ण पाठ्यक्रम हेर्नुहोस् — सबै अध्याय र उपविषय एकैचोटि
        </Link>
      )}

      {chainError && (
        <Card className="p-5 text-sm text-muted-foreground">This level doesn&apos;t exist.</Card>
      )}

      {IS_PRETEST(category, level) ? (
        // All 10 chapters, always, in order — not dependent on the
        // subjects table being complete/correctly named/sorted. See
        // lib/pretest-syllabus.ts for why.
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {PRETEST_SYLLABUS.map((chapter) => {
            const { icon: Icon, tint } = CHAPTER_ICONS[chapter.slug] ?? CHAPTER_ICONS["geography-population-environment"];
            const imageUrl = subjectImages?.get(chapter.slug);
            return (
              <Link key={chapter.slug} href={`/app/exams/${category}/${level}/${chapter.slug}`}>
                <Card
                  className="relative flex aspect-square h-full flex-col items-center justify-center gap-3 overflow-hidden p-4 text-center transition-all hover:-translate-y-0.5 hover:shadow-md"
                  style={
                    imageUrl
                      ? { backgroundImage: `url(${imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
                      : undefined
                  }
                >
                  {imageUrl && <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/10" />}
                  <span className={`relative flex size-14 shrink-0 items-center justify-center rounded-2xl ${imageUrl ? "bg-white/15 text-white backdrop-blur-sm" : tint}`}>
                    <Icon className="size-7" />
                  </span>
                  <h3 className={`lang-ne relative font-headline line-clamp-3 text-sm font-semibold sm:text-base ${imageUrl ? "text-white" : ""}`}>
                    {chapter.numberNe}. {chapter.titleNe}
                  </h3>
                  <p className={`relative text-xs ${imageUrl ? "text-white/80" : "text-muted-foreground"}`}>{chapter.marksNe}</p>
                </Card>
              </Link>
            );
          })}
        </div>
      ) : (
        <>
          {(chainLoading || subjectsLoading) && (
            <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Loading subjects...
            </div>
          )}

          {chain && subjects && subjects.length === 0 && (
            <Card className="p-5 text-sm text-muted-foreground">No subjects published yet for this level.</Card>
          )}

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {subjects?.map((subject) => {
              const count = subjectSetCounts?.get(subject.id) ?? 0;
              const imageUrl = subjectImages?.get(subject.slug);
              return (
                <Link key={subject.id} href={`/app/exams/${category}/${level}/${subject.slug}`}>
                  {/* This is real Loksewa syllabus text (chapter names straight
                      from the official document), not a UI label to translate —
                      Nepali stays primary/large here regardless of the site's
                      EN/NE toggle, the same way Gorkhapatra's column names do. */}
                  <Card
                    className="relative flex aspect-square h-full flex-col items-center justify-center gap-2 overflow-hidden p-4 text-center transition-all hover:-translate-y-0.5 hover:shadow-md"
                    style={
                      imageUrl
                        ? { backgroundImage: `url(${imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
                        : undefined
                    }
                  >
                    {imageUrl && <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/10" />}
                    {count === 0 && <Badge variant="outline" className="relative text-[10px]">Coming soon</Badge>}
                    <h3 className={`lang-ne relative font-headline line-clamp-4 text-sm font-semibold sm:text-base ${imageUrl ? "text-white" : ""}`}>
                      {subject.name_ne}
                    </h3>
                    <p className={`relative line-clamp-2 text-xs ${imageUrl ? "text-white/80" : "text-muted-foreground"}`}>
                      {subject.name_en}
                    </p>
                    {count > 0 && <p className={`relative text-xs ${imageUrl ? "text-white/80" : "text-muted-foreground"}`}>{count} set{count === 1 ? "" : "s"}</p>}
                  </Card>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
