"use client";

import { useMemo } from "react";
import { FileStack, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SetCard } from "@/components/exams/set-card";
import { useT } from "@/lib/i18n/language-context";
import { useExamPapers } from "@/lib/queries/past-papers";

export default function PastPapersPage() {
  const { language } = useT();
  const { data: sets, isLoading, isError } = useExamPapers();

  const grouped = useMemo(() => {
    const map = new Map<string, typeof sets>();
    sets?.forEach((s) => {
      const key = s.exam_body;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    });
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [sets]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <span className="flex size-10 items-center justify-center rounded-full bg-secondary/10 text-secondary-fg">
          <FileStack className="size-5" />
        </span>
        <div>
          <h1 className="font-headline text-2xl font-semibold sm:text-3xl">
            {language === "ne" ? "विगतका प्रश्नपत्रहरू" : "Past Exam Papers"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {language === "ne"
              ? "वास्तविक विगतका लोकसेवा परीक्षाहरू, वर्ष र सेवा अनुसार।"
              : "Real past Loksewa exams, grouped by service and year — attempt them as a full timed mock."}
          </p>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {isError && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          {language === "ne" ? "प्रश्नपत्रहरू लोड गर्न सकिएन।" : "Couldn't load past papers."}
        </Card>
      )}

      {!isLoading && !isError && grouped.length === 0 && (
        <Card className="flex flex-col items-center gap-2 p-10 text-center text-muted-foreground">
          <FileStack className="size-8" />
          <p>{language === "ne" ? "अहिलेसम्म कुनै प्रश्नपत्र थपिएको छैन।" : "No past papers published yet — check back soon."}</p>
        </Card>
      )}

      {grouped.map(([examBody, examSets]) => (
        <div key={examBody}>
          <h2 className="mb-3 font-headline text-lg font-semibold">{examBody}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {examSets?.map((s) => <SetCard key={s.id} set={s} />)}
          </div>
        </div>
      ))}
    </div>
  );
}
