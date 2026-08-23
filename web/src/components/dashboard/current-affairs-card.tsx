"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, ListChecks, Loader2, Newspaper } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useCurrentAffairOptions, useRecentCurrentAffairs } from "@/lib/queries/current-affairs";
import { ReportQuestionButton } from "@/components/report-question-button";
import { useT } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

function McqTeaser({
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
  const { data: options, isLoading } = useCurrentAffairOptions(id, revealed);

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

export function CurrentAffairsCard() {
  const { language } = useT();
  const { data: items, isLoading } = useRecentCurrentAffairs(5);

  // Nothing published yet — the whole card stays hidden rather than
  // showing an empty "Current Affairs" shell with nothing in it.
  if (!isLoading && (!items || items.length === 0)) return null;

  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2.5 space-y-0">
        <span className="flex size-9 items-center justify-center rounded-full bg-secondary/10 text-secondary">
          <Newspaper className="size-4.5" />
        </span>
        <CardTitle>Current Affairs</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        {items?.map((item) => {
          const q = item.questions as { question_en: string; question_ne: string } | null;
          return (
            <div key={item.id} className="border-b border-border pb-3 last:border-0 last:pb-0">
              <div className="mb-1 flex items-center gap-2">
                <Badge variant="outline" className="capitalize">{item.content_type}</Badge>
                <p className="text-xs text-muted-foreground">{new Date(item.event_date).toLocaleDateString()}</p>
              </div>

              {item.content_type === "mcq" && q ? (
                <McqTeaser id={item.id} questionId={item.question_id!} questionEn={q.question_en} questionNe={q.question_ne} />
              ) : (
                <div className={item.image_url ? "flex gap-3" : ""}>
                  {item.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element -- admin-pasted external URL, not a local/static asset
                    <img
                      src={item.image_url}
                      alt=""
                      className="size-16 shrink-0 rounded-lg border border-border object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className={cn("text-sm font-medium leading-snug", language === "ne" && "lang-ne")}>
                      {language === "ne" ? item.title_ne : item.title_en}
                    </p>
                    {(item.body_en || item.body_ne) && (
                      <p className={cn("mt-1 text-xs text-muted-foreground", language === "ne" && "lang-ne")}>
                        {language === "ne" ? item.body_ne : item.body_en}
                      </p>
                    )}
                    {item.source_url && (
                      <a
                        href={item.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-secondary"
                      >
                        {item.content_type === "link" ? "Open link" : "Read source"} <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        <Link
          href="/app/exams/current-affairs/daily/gorkhapatra"
          className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-border py-2.5 text-sm font-semibold text-secondary hover:bg-secondary/5"
        >
          <ListChecks className="size-4" /> Practice all Current Affairs MCQs
        </Link>
      </CardContent>
    </Card>
  );
}
