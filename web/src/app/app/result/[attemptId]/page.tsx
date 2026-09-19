"use client";

import Link from "next/link";
import { use } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle, MinusCircle, Bookmark, Zap, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAttemptResult } from "@/lib/queries/quiz";
import { useT } from "@/lib/i18n/language-context";

export default function ResultPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = use(params);
  const { language } = useT();
  const { data, isLoading, isError } = useAttemptResult(attemptId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading result...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center text-sm text-muted-foreground">
        Couldn&apos;t load this result.
      </Card>
    );
  }

  const { attempt, comparisonAvg, bookmarkedCount, prevSet, nextSet } = data;
  const set = attempt.question_sets as { title_en: string; title_ne: string; pass_percentage: number } | null;
  const percentage = attempt.percentage ?? 0;
  const qualified = set ? percentage >= set.pass_percentage : false;
  const unattempted = attempt.skipped_count;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* OMR-style transcript */}
      <Card className="border-2 border-dashed border-ink/30 bg-ink p-6 text-center text-paper sm:p-8">
        <p className="text-xs uppercase tracking-[0.2em] text-paper/60">Official Transcript</p>
        <p className="mt-3 text-xs uppercase tracking-widest text-paper/50">
          {set ? (language === "ne" ? set.title_ne : set.title_en) : "Result"}
        </p>
        <p className="font-stat mt-4 text-5xl font-bold tabular-nums sm:text-6xl">
          {attempt.score}
          <span className="text-2xl text-paper/50">/{attempt.max_score}</span>
        </p>
        <p className="font-stat mt-1 text-lg text-secondary">{percentage}%</p>
        {attempt.status === "evaluated" ? (
          <span
            className={`mt-3 inline-block rounded border px-3 py-1 text-xs font-semibold ${
              qualified ? "border-correct/60 text-correct" : "border-wrong/60 text-wrong"
            }`}
          >
            STATUS: {qualified ? "QUALIFIED" : "NOT QUALIFIED"}
          </span>
        ) : (
          <span className="mt-3 inline-block rounded border border-flag/60 px-3 py-1 text-xs font-semibold text-flag">
            AWAITING MANUAL GRADING
          </span>
        )}
      </Card>

      {/* Stat tiles */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {[
          { label: "Correct", value: attempt.correct_count, icon: CheckCircle2, color: "text-correct" },
          { label: "Wrong", value: attempt.wrong_count, icon: XCircle, color: "text-wrong" },
          { label: "Unattempted", value: unattempted, icon: MinusCircle, color: "text-muted-foreground" },
          { label: "Bookmarked", value: bookmarkedCount, icon: Bookmark, color: "text-flag" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="flex flex-col items-center gap-1 p-3 text-center sm:p-4">
            <Icon className={`size-5 ${color}`} />
            <p className={`text-xl font-bold ${color}`}>{value}</p>
            <p className="text-[11px] text-muted-foreground sm:text-xs">{label}</p>
          </Card>
        ))}
      </div>

      {/* XP */}
      <Card className="flex items-center gap-3 p-4">
        <span className="flex size-9 items-center justify-center rounded-full bg-flag/15 text-flag">
          <Zap className="size-4.5 size-[18px]" />
        </span>
        <div>
          <p className="text-sm font-semibold">
            {attempt.xp_awarded > 0 ? `+${attempt.xp_awarded} XP earned` : "No XP earned"}
          </p>
          <p className="text-xs text-muted-foreground">
            {attempt.is_first_attempt
              ? attempt.xp_awarded > 0
                ? "First attempt at this set"
                : "Completed too quickly to count. Take your time next try"
              : "Repeat attempt. XP only counts once per set"}
          </p>
        </div>
      </Card>

      {/* Comparison */}
      {comparisonAvg !== null && (
        <Card className="p-5">
          <h3 className="mb-3 font-headline text-base font-semibold">Performance comparison</h3>
          <div className="flex items-center gap-6 text-sm">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-ink" /> Your score: {percentage}%
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-muted-foreground" /> Average: {Math.round(comparisonAvg)}%
            </span>
          </div>
          <p className="mt-3 rounded-lg bg-muted px-3 py-2.5 text-sm font-medium">
            {percentage >= comparisonAvg
              ? "You scored above the average for this set."
              : "You scored below the average for this set."}
          </p>
        </Card>
      )}

      {/* Move to the next/previous set within this series */}
      {prevSet || nextSet ? (
        <div className="flex gap-2">
          {prevSet ? (
            <Button asChild variant="outlined" size="lg" className="flex-1 justify-start">
              <Link href={`/app/play/${prevSet.id}`}>
                <ArrowLeft className="size-4" /> Set {prevSet.setNumber}
              </Link>
            </Button>
          ) : (
            <div className="flex-1" />
          )}
          {nextSet ? (
            <Button asChild size="lg" className="flex-1 justify-end">
              <Link href={`/app/play/${nextSet.id}`}>
                Set {nextSet.setNumber} <ArrowRight className="size-4" />
              </Link>
            </Button>
          ) : (
            <div className="flex-1" />
          )}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-border py-3 text-center text-sm text-muted-foreground">
          This is the only set in this series — no other sets to move to yet.
        </p>
      )}

      {/* Actions */}
      <div className="grid gap-2 sm:grid-cols-2">
        <Button asChild size="lg">
          <Link href={`/app/review/${attemptId}`}>Review answers</Link>
        </Button>
        <Button asChild variant="outlined" size="lg">
          <Link href="/app/mistakes">Practice my mistakes</Link>
        </Button>
        {attempt.set_id && (
          <Button asChild variant="outlined" size="lg">
            <Link href={`/app/play/${attempt.set_id}`}>Play again</Link>
          </Button>
        )}
        <Button asChild variant="outlined" size="lg">
          <Link href="/app/categories">Back to categories</Link>
        </Button>
        <Button asChild variant="secondary" size="lg" className="sm:col-span-2">
          <Link href="/app/dashboard">Go to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
