"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMistakeBank, useStartMistakePractice } from "@/lib/queries/mistakes";
import { useT } from "@/lib/i18n/language-context";

export default function MistakesPage() {
  const router = useRouter();
  const { language } = useT();
  const { data, isLoading } = useMistakeBank();
  const startMistakePractice = useStartMistakePractice();
  const [error, setError] = useState<string | null>(null);

  async function handlePractice() {
    setError(null);
    try {
      const setId = await startMistakePractice.mutateAsync();
      router.push(`/app/play/${setId}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Mistake Bank</h1>
        <p className="mt-1 text-sm text-muted-foreground">Questions you got wrong, ready to practise again</p>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && data && (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr] lg:items-start">
          <Card className="p-5 lg:sticky lg:top-20">
            <p className="font-data text-4xl font-bold">{data.dueCount}</p>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Due for review now
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {data.unmasteredCount} unmastered in total
              {data.masteredCount > 0 && <span className="text-correct-fg"> · {data.masteredCount} mastered</span>}
            </p>
            <Button
              className="mt-4 w-full"
              disabled={data.unmasteredCount === 0 || startMistakePractice.isPending}
              onClick={handlePractice}
            >
              {startMistakePractice.isPending && <Loader2 className="size-4 animate-spin" />}
              {data.dueCount > 0 ? "Practice what's due" : "Practice ahead of schedule"}
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">
              Mistakes you fix come back at growing intervals — 1, 2, 4 days and on — so a question only counts as
              mastered once you&apos;ve actually retained it, not just gotten it right once.
            </p>
            {error && <p className="mt-2 text-xs text-wrong-fg">{error}</p>}
          </Card>

          {data.rows.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No mistakes yet"
              hint="Nice work, or you haven't taken an exam yet. Wrong answers will collect here for practice."
              action={{ label: "Take an exam", href: "/app/categories" }}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {data.rows.map((r) => (
                <Card key={r.questionId} className="flex items-start gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {language === "ne" ? r.question.question_ne : r.question.question_en}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="capitalize">{r.question.difficulty}</Badge>
                      <Badge variant="outline">Missed {r.wrongCount}x</Badge>
                      {r.mastered ? (
                        <Badge variant="success">Mastered</Badge>
                      ) : r.isDue ? (
                        <Badge variant="warning">Due now</Badge>
                      ) : (
                        <Badge variant="outline">
                          Review in {Math.max(1, Math.ceil((new Date(r.nextReviewAt).getTime() - Date.now()) / 86400000))}d
                        </Badge>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
