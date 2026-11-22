"use client";

import { use } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useComprehensionAttemptResult } from "@/lib/queries/comprehension-typing";

export default function ComprehensionResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isLoading, isError } = useComprehensionAttemptResult(id);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading result...
      </div>
    );
  }

  if (isError || !data) {
    return <Card className="mx-auto max-w-lg p-6 text-center text-sm text-muted-foreground">Couldn&apos;t load this result.</Card>;
  }

  const totalMarks = data.typingMarks + (data.mcq?.score ?? 0);
  const totalMax = 2.5 + (data.mcq?.maxScore ?? 0);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <p className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Combined result
        </p>
        <h1 className="mt-1 font-headline text-2xl font-semibold">{data.titleEn}</h1>
      </div>

      <Card className="relative overflow-hidden border-2 border-dashed border-ink/30 bg-ink p-6 text-center text-paper sm:p-8">
        <p className="text-xs uppercase tracking-[0.2em] text-paper/60">Total score</p>
        <p className="font-stat mt-3 text-5xl font-bold tabular-nums sm:text-6xl">
          {totalMarks.toFixed(2)}
          <span className="text-2xl text-paper/50">/{totalMax.toFixed(2)}</span>
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card className="space-y-2 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Typing</p>
          <p className="font-stat text-2xl font-bold">
            {data.typingMarks.toFixed(2)}
            <span className="text-sm font-medium text-muted-foreground">/2.5</span>
          </p>
          <p className="font-data text-xs text-muted-foreground">
            {data.netWpm} net wpm &middot; {data.accuracy}% accuracy
          </p>
        </Card>
        <Card className="space-y-2 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Comprehension MCQs</p>
          {data.mcq ? (
            <>
              <p className="font-stat text-2xl font-bold">
                {data.mcq.score}
                <span className="text-sm font-medium text-muted-foreground">/{data.mcq.maxScore}</span>
              </p>
              <p className="font-data text-xs text-muted-foreground">{data.mcq.percentage}%</p>
            </>
          ) : (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> Not answered yet
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {data.mcqAttemptId && (
          <Button asChild variant="outlined" size="lg">
            <Link href={`/app/review/${data.mcqAttemptId}`}>Review MCQ answers</Link>
          </Button>
        )}
        <Button asChild variant="outlined" size="lg">
          <Link href="/app/typing/comprehension">More passages</Link>
        </Button>
        <Button asChild variant="secondary" size="lg" className="sm:col-span-2">
          <Link href="/app/typing">Back to typing practice</Link>
        </Button>
      </div>
    </div>
  );
}
