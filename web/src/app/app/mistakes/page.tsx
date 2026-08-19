"use client";

import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMistakeBank } from "@/lib/queries/mistakes";
import { useT } from "@/lib/i18n/language-context";

export default function MistakesPage() {
  const { language } = useT();
  const { data, isLoading } = useMistakeBank();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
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
        <>
          <Card className="p-5">
            <p className="font-data text-4xl font-bold">{data.unmasteredCount}</p>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Unmastered mistakes
            </p>
            {data.masteredCount > 0 && (
              <p className="mt-2 text-sm text-correct">{data.masteredCount} mastered so far</p>
            )}
          </Card>

          {data.rows.length === 0 ? (
            <Card className="p-6 text-center text-sm text-muted-foreground">
              No mistakes yet — nice work, or you haven&apos;t taken an exam yet.
            </Card>
          ) : (
            <div className="space-y-3">
              {data.rows.map((r) => (
                <Card key={r.questionId} className="flex items-start gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {language === "ne" ? r.question.question_ne : r.question.question_en}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="capitalize">{r.question.difficulty}</Badge>
                      <Badge variant="outline">Missed {r.wrongCount}x</Badge>
                      {r.mastered && <Badge variant="success">Mastered</Badge>}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          <Card className="p-5 text-center text-sm text-muted-foreground">
            Practising your mistake bank as its own quiz is coming soon.
          </Card>
        </>
      )}
    </div>
  );
}
