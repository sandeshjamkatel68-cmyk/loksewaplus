"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Loader2, Newspaper } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useGorkhapatraEntries, useGorkhapatraMcqOptions } from "@/lib/queries/gorkhapatra";
import { useCurrentAffairsNews } from "@/lib/queries/current-affairs";
import { ReportQuestionButton } from "@/components/report-question-button";
import { useT } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { BS_MONTH_NAMES_NE, convertGregorianToBs, formatWeekday } from "@/lib/calendar/convert";

// The real Gorkhapatra GK column only ever runs on Wednesdays — any
// entry dated otherwise isn't part of that column and doesn't belong
// on this page (the automated daily pull only writes gorkhapatra_entries
// on Wednesdays for the same reason, see web/src/lib/gorkhapatra-pull.ts).
function isWednesday(dateStr: string) {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay() === 3;
}

const SECTION_LABEL: Record<string, string> = {
  bastugat: "वस्तुगत प्रश्नोत्तर",
  bisayagat: "विषयगत सामग्री",
  mcq: "बहुवैकल्पिक (MCQ)",
};
// Display order within a Wednesday's section — the full news paragraphs
// read first (that's the actual column), then the Q&A distilled from
// them, MCQ deliberately last.
const SECTION_ORDER = ["bastugat", "bisayagat", "mcq"] as const;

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

/** Full readable news paragraph — no reveal-gate, this is the actual
 *  article-style reading material, not a quiz teaser. */
function NewsEntry({
  titleEn,
  titleNe,
  bodyEn,
  bodyNe,
  imageUrl,
  sourceUrl,
}: {
  titleEn: string;
  titleNe: string;
  bodyEn: string | null;
  bodyNe: string | null;
  imageUrl: string | null;
  sourceUrl: string | null;
}) {
  const { language } = useT();
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- real Gorkhapatra thumbnail, external URL
        <img src={imageUrl} alt="" className="h-40 w-full shrink-0 rounded-lg border border-border object-cover sm:h-auto sm:w-40" />
      )}
      <div className="min-w-0 flex-1">
        <p className={cn("font-headline text-base font-semibold", language === "ne" && "lang-ne")}>
          {language === "ne" ? titleNe : titleEn}
        </p>
        <p className={cn("mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground", language === "ne" && "lang-ne")}>
          {(language === "ne" ? bodyNe : bodyEn) || (language === "ne" ? titleNe : titleEn)}
        </p>
        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-secondary"
          >
            Read full article on Gorkhapatra <ExternalLink className="size-3" />
          </a>
        )}
      </div>
    </div>
  );
}

type GorkhapatraEntry = NonNullable<ReturnType<typeof useGorkhapatraEntries>["data"]>[number];
type NewsRow = NonNullable<ReturnType<typeof useCurrentAffairsNews>["data"]>[number];

function WednesdaySection({ date, entries, news }: { date: string; entries: GorkhapatraEntry[]; news: NewsRow[] }) {
  const bs = convertGregorianToBs(...(date.split("-").map(Number) as [number, number, number]));

  const bySection = new Map<string, GorkhapatraEntry[]>();
  for (const e of entries) {
    bySection.set(e.section, [...(bySection.get(e.section) ?? []), e]);
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <Newspaper className="size-4.5 text-secondary" />
        <h2 className="lang-ne font-headline text-lg font-semibold">
          गोरखापत्र · {bs.bs.year} {BS_MONTH_NAMES_NE[bs.bs.month - 1]} {bs.bs.day}, {formatWeekday(bs.weekday, "ne")}
        </h2>
      </div>
      <div className="space-y-5">
        {news.length > 0 && (
          <div>
            <p className="lang-ne mb-2 text-sm font-semibold text-muted-foreground">समाचार</p>
            <div className="space-y-3">
              {news.map((n) => (
                <Card key={n.id} className="p-4">
                  <NewsEntry
                    titleEn={n.title_en}
                    titleNe={n.title_ne}
                    bodyEn={n.body_en}
                    bodyNe={n.body_ne}
                    imageUrl={n.image_url}
                    sourceUrl={n.source_url}
                  />
                </Card>
              ))}
            </div>
          </div>
        )}
        {SECTION_ORDER.map((section) => {
          const items = bySection.get(section);
          if (!items || items.length === 0) return null;
          return (
            <div key={section}>
              <p className="lang-ne mb-2 text-sm font-semibold text-muted-foreground">{SECTION_LABEL[section]}</p>
              <div className="space-y-3">
                {items.map((entry) => {
                  const q = entry.questions as { question_en: string; question_ne: string } | null;
                  return (
                    <Card key={entry.id} className="p-4">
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
        })}
      </div>
    </div>
  );
}

export default function GorkhapatraPage() {
  const { data: entries, isLoading: entriesLoading } = useGorkhapatraEntries();
  const { data: newsRows, isLoading: newsLoading } = useCurrentAffairsNews(200);
  const isLoading = entriesLoading || newsLoading;

  const wednesdayGroups = useMemo(() => {
    const entryGroups = new Map<string, GorkhapatraEntry[]>();
    for (const e of entries ?? []) {
      if (!isWednesday(e.published_date)) continue;
      entryGroups.set(e.published_date, [...(entryGroups.get(e.published_date) ?? []), e]);
    }
    const newsGroups = new Map<string, NewsRow[]>();
    for (const n of newsRows ?? []) {
      if (!isWednesday(n.event_date)) continue;
      newsGroups.set(n.event_date, [...(newsGroups.get(n.event_date) ?? []), n]);
    }
    const dates = new Set([...entryGroups.keys(), ...newsGroups.keys()]);
    return [...dates]
      .sort((a, b) => (a < b ? 1 : -1))
      .map((date) => ({ date, entries: entryGroups.get(date) ?? [], news: newsGroups.get(date) ?? [] }));
  }, [entries, newsRows]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 font-headline text-2xl font-semibold sm:text-3xl">
          <Newspaper className="size-6 text-secondary" /> गोरखापत्र · Gorkhapatra
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every Wednesday's Gorkhapatra GK column, replicated here — full news reading, objective Q&A, subject-wise material, and MCQs.
        </p>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && wednesdayGroups.length === 0 && (
        <Card className="flex flex-col items-center gap-2 p-10 text-center text-muted-foreground">
          <Newspaper className="size-8" />
          <p>Nothing published yet. Check back Wednesday.</p>
        </Card>
      )}

      {wednesdayGroups.map((group) => (
        <WednesdaySection key={group.date} date={group.date} entries={group.entries} news={group.news} />
      ))}
    </div>
  );
}
