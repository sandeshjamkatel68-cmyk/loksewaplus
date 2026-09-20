"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Loader2, Sparkles } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useGradeAnswer, useGradingQueue } from "@/lib/queries/admin/grading";

type AiSuggestion = { suggestedMarks: number; feedback: string };

export default function EvaluationPage() {
  const { data: queue, isLoading } = useGradingQueue();
  const gradeAnswer = useGradeAnswer();

  const [index, setIndex] = useState(0);
  const [marks, setMarks] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<AiSuggestion | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const current = queue?.[index];

  useEffect(() => {
    setMarks(0);
    setFeedback("");
    setAiSuggestion(null);
    setAiError(null);
  }, [current?.answerId]);

  const wordCount = useMemo(() => current?.candidateAnswer.trim().split(/\s+/).filter(Boolean).length ?? 0, [current]);

  async function getAiSuggestion() {
    if (!current) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/admin/grade-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionEn: current.questionEn,
          questionNe: current.questionNe,
          rubric: current.rubric,
          modelAnswerEn: current.modelAnswerEn,
          modelAnswerNe: current.modelAnswerNe,
          candidateAnswer: current.candidateAnswer,
          maxMarks: current.marks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI suggestion failed");
      setAiSuggestion({ suggestedMarks: data.marks, feedback: data.feedback });
    } catch (e) {
      setAiError((e as Error).message);
    } finally {
      setAiLoading(false);
    }
  }

  function useSuggestion() {
    if (!aiSuggestion) return;
    setMarks(aiSuggestion.suggestedMarks);
    setFeedback(aiSuggestion.feedback);
  }

  async function handleSave() {
    if (!current) return;
    setSaveError(null);
    try {
      await gradeAnswer.mutateAsync({ answerId: current.answerId, marks, feedback });
      setIndex((i) => Math.min(i, (queue?.length ?? 1) - 2));
    } catch (e) {
      setSaveError((e as Error).message);
    }
  }

  if (isLoading) {
    return (
      <AdminShell title="Subjective Grading Workstation">
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading grading queue...
        </div>
      </AdminShell>
    );
  }

  if (!queue || queue.length === 0) {
    return (
      <AdminShell title="Subjective Grading Workstation">
        <Card className="p-10 text-center text-sm text-muted-foreground">
          All caught up. Nothing pending grading right now.
        </Card>
      </AdminShell>
    );
  }

  if (!current) {
    return (
      <AdminShell title="Subjective Grading Workstation">
        <Card className="p-10 text-center text-sm text-muted-foreground">All caught up for now.</Card>
      </AdminShell>
    );
  }

  return (
    <AdminShell title="Subjective Grading Workstation">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Eval {index + 1} / {queue.length} · {current.candidateName}
        </p>
        <div className="flex gap-2">
          <Button variant="outlined" size="sm" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
            <ChevronLeft className="size-4" /> Prev
          </Button>
          <Button variant="outlined" size="sm" disabled={index >= queue.length - 1} onClick={() => setIndex((i) => i + 1)}>
            Next <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {saveError && (
        <Card className="mb-4 border-wrong/30 bg-wrong/5 p-3 text-sm text-wrong-fg">{saveError}</Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[280px_1fr_300px]">
        <Card className="p-4">
          <p className="mb-2 text-sm font-semibold">Question</p>
          <p className="mb-1 lang-ne text-sm">{current.questionNe}</p>
          <p className="mb-4 text-xs text-muted-foreground">{current.questionEn}</p>
          {current.rubric.length > 0 ? (
            <>
              <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Grading Rubric</p>
              <div className="space-y-2 text-sm">
                {current.rubric.map((r, i) => (
                  <div key={i} className="flex justify-between border-b border-border pb-1.5 text-xs">
                    <span>{r.criterionEn || r.criterionNe}</span>
                    <span className="font-data font-semibold">{r.points}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">No rubric criteria set for this question.</p>
          )}
          <div className="mt-3 flex justify-between pt-1 text-sm font-semibold">
            <span>Total Potential</span>
            <span className="font-data">{current.marks}</span>
          </div>
          {(current.modelAnswerEn || current.modelAnswerNe) && (
            <div className="mt-4 rounded-lg bg-muted p-3">
              <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Model Answer</p>
              <p className="lang-ne text-xs">{current.modelAnswerNe}</p>
              <p className="mt-1 text-xs text-muted-foreground">{current.modelAnswerEn}</p>
            </div>
          )}
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-semibold">{current.candidateName}</span>
            <span>
              Words: {wordCount} · Time: {Math.floor(current.timeSpentSeconds / 60)}m {current.timeSpentSeconds % 60}s
            </span>
          </div>
          <div className="lang-ne max-h-[28rem] overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed">
            {current.candidateAnswer}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="border-secondary/30 bg-secondary/5 p-4">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-secondary-fg">
              <Sparkles className="size-4" /> AI Evaluation Assist
            </p>
            {!aiSuggestion && !aiLoading && !aiError && (
              <Button size="sm" variant="outlined" className="w-full" onClick={getAiSuggestion}>
                Get AI suggestion
              </Button>
            )}
            {aiLoading && (
              <div className="flex items-center justify-center gap-2 py-3 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Asking AI...
              </div>
            )}
            {aiError && (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs text-wrong-fg">
                  <AlertTriangle className="size-3.5" /> {aiError}
                </p>
                <Button size="sm" variant="outlined" className="w-full" onClick={getAiSuggestion}>
                  Retry
                </Button>
              </div>
            )}
            {aiSuggestion && (
              <>
                <p className="font-data text-2xl font-bold">
                  {aiSuggestion.suggestedMarks} <span className="text-sm font-normal text-muted-foreground">/ {current.marks}</span>
                </p>
                <p className="mt-2 text-xs text-muted-foreground">{aiSuggestion.feedback}</p>
                <Button size="sm" variant="outlined" className="mt-3 w-full" onClick={useSuggestion}>
                  Use suggestion
                </Button>
              </>
            )}
          </Card>

          <Card className="p-4">
            <p className="mb-3 text-sm font-semibold">Final evaluation</p>
            <div className="mb-3 flex items-center justify-center gap-4">
              <button
                onClick={() => setMarks((m) => Math.max(0, m - 0.5))}
                className="flex size-8 items-center justify-center rounded-full border border-border"
              >
                −
              </button>
              <span className="font-data text-3xl font-bold">{marks.toFixed(1)}</span>
              <button
                onClick={() => setMarks((m) => Math.min(current.marks, m + 0.5))}
                className="flex size-8 items-center justify-center rounded-full border border-border"
              >
                +
              </button>
            </div>
            <p className="mb-3 text-center text-xs text-muted-foreground">Max: {current.marks.toFixed(1)}</p>
            <p className="mb-1.5 text-sm font-medium">Examiner feedback (optional)</p>
            <Textarea
              placeholder="Enter specific feedback for the candidate..."
              className="mb-3"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
            <Button className="w-full" onClick={handleSave} disabled={gradeAnswer.isPending}>
              {gradeAnswer.isPending && <Loader2 className="size-4 animate-spin" />} Save marks &amp; continue
            </Button>
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
