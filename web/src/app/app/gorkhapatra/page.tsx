"use client";

import { useState } from "react";
import { ExternalLink, Loader2, Newspaper } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGorkhapatraEntries, useGorkhapatraMcqOptions } from "@/lib/queries/gorkhapatra";
import { ReportQuestionButton } from "@/components/report-question-button";
import type { GorkhapatraSection } from "@/lib/queries/admin/gorkhapatra";
import { useT } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

// These are the section's actual Gorkhapatra column names, not a UI
// label to translate — always shown in Nepali regardless of the
// site's EN/NE toggle, the same way a proper noun wouldn't change.
const TABS: { value: GorkhapatraSection; label: string }[] = [
  { value: "mcq", label: "बहुवैकल्पिक (MCQ)" },
  { value: "bastugat", label: "वस्तुगत प्रश्नोत्तर" },
  { value: "bisayagat", label: "विषयगत सामग्री" },
];

function McqEntry({
  id,
  questionId,
  questionEn,
  questionNe,
}: {
  id: string;
  questionId: string;
  questionEn: string;
  questionNe: string;
}) {
  const { language } = useT();
  const [revealed, setRevealed] = useState(false);
  const { data: options, isLoading } = useGorkhapatraMcqOptions(id, revealed);

  return (
    <div>
      <p className={cn("text-sm font-medium", language === "ne" && "lang-ne")}>
        {language === "ne" ? questionNe : questionEn}
      </p>
      {!revealed ? (
        <button type="button" onClick={() => setRevealed(true)} className="mt-2 text-xs font-semibold text-secondary">
          Reveal answer
        </button>
      ) : (
        <div className="mt-2 space-y-1">
          {isLoading && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
          {options?.map((o) => (
            <p
              key={o.id}
              className={cn(
                "rounded-md px-2 py-1 text-xs",
                o.is_correct ? "bg-correct/10 font-semibold text-correct" : "text-muted-foreground",
              )}
            >
              {o.label}. {language === "ne" ? o.text_ne : o.text_en}
            </p>
          ))}
          <ReportQuestionButton questionId={questionId} className="mt-1" />
        </div>
      )}
    </div>
  );
}

function QaEntry({
  questionEn,
  questionNe,
  answerEn,
  answerNe,
  imageUrl,
  sourceUrl,
}: {
  questionEn: string;
  questionNe: string;
  answerEn: string;
  answerNe: string;
  imageUrl: string | null;
  sourceUrl: string | null;
}) {
  const { language } = useT();
  const [revealed, setRevealed] = useState(false);

  return (
    <div className={imageUrl ? "flex gap-3" : ""}>
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- admin-pasted external URL, not a local/static asset
        <img src={imageUrl} alt="" className="size-16 shrink-0 rounded-lg border border-border object-cover" />
      )}
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-medium", language === "ne" && "lang-ne")}>
          {language === "ne" ? questionNe : questionEn}
        </p>
        {!revealed ? (
          <button type="button" onClick={() => setRevealed(true)} className="mt-2 text-xs font-semibold text-secondary">
            Reveal answer
          </button>
        ) : (
          <p className={cn("mt-2 rounded-md bg-correct/10 px-2 py-1.5 text-sm font-medium text-correct", language === "ne" && "lang-ne")}>
            {language === "ne" ? answerNe : answerEn}
          </p>
        )}
        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-secondary"
          >
            Source <ExternalLink className="size-3" />
          </a>
        )}
      </div>
    </div>
  );
}

export default function GorkhapatraPage() {
  const [section, setSection] = useState<GorkhapatraSection>("mcq");
  const { data: entries, isLoading } = useGorkhapatraEntries(section);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 font-headline text-2xl font-semibold sm:text-3xl">
          <Newspaper className="size-6 text-secondary" /> गोरखापत्र · Gorkhapatra
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every Wednesday's Gorkhapatra GK column, replicated here — MCQs, objective Q&A, and subject-wise material.
        </p>
      </div>

      <Tabs value={section} onValueChange={(v) => setSection(v as GorkhapatraSection)}>
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && entries && entries.length === 0 && (
        <Card className="flex flex-col items-center gap-2 p-10 text-center text-muted-foreground">
          <Newspaper className="size-8" />
          <p>Nothing published in this section yet. Check back Wednesday.</p>
        </Card>
      )}

      <div className="space-y-3">
        {entries?.map((entry) => {
          const q = entry.questions as { question_en: string; question_ne: string } | null;
          return (
            <Card key={entry.id} className="p-4">
              <p className="mb-2 text-xs text-muted-foreground">{new Date(entry.published_date).toLocaleDateString()}</p>
              {entry.section === "mcq" && q ? (
                <McqEntry id={entry.id} questionId={entry.question_id!} questionEn={q.question_en} questionNe={q.question_ne} />
              ) : (
                <QaEntry
                  questionEn={entry.question_en}
                  questionNe={entry.question_ne}
                  answerEn={entry.answer_en}
                  answerNe={entry.answer_ne}
                  imageUrl={entry.image_url}
                  sourceUrl={entry.source_url}
                />
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
