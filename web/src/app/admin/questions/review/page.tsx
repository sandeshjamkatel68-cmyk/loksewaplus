"use client";

import { useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2, X, MessageSquareWarning } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useReviewQueue, useReviewDecision } from "@/lib/queries/admin/review";

export default function ReviewQueuePage() {
  const { data: queue, isLoading } = useReviewQueue();
  const decide = useReviewDecision();
  const [index, setIndex] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);

  const question = queue?.[index];

  async function handleDecision(decision: "approve" | "reject" | "request_changes") {
    if (!question) return;
    setError(null);
    if (decision !== "approve" && !comment.trim()) {
      setError("A comment is required for reject and request changes.");
      return;
    }
    try {
      await decide.mutateAsync({ questionId: question.id, decision, comment: comment.trim() || undefined });
      setComment("");
      setIndex((i) => Math.max(0, Math.min(i, (queue?.length ?? 1) - 2)));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (isLoading) {
    return (
      <AdminShell title="Question Review Queue">
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading queue...
        </div>
      </AdminShell>
    );
  }

  if (!queue || queue.length === 0) {
    return (
      <AdminShell title="Question Review Queue">
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Nothing waiting for review right now.
        </Card>
      </AdminShell>
    );
  }

  if (!question) return null;

  return (
    <AdminShell title="Question Review Queue">
      <Card className="mb-4 flex items-center justify-between p-3">
        <span className="text-sm text-muted-foreground">Reviewing {index + 1} of {queue.length}</span>
        <div className="flex items-center gap-2">
          <Button aria-label="Previous" variant="outlined" size="icon" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button aria-label="Next" variant="outlined" size="icon" disabled={index >= queue.length - 1} onClick={() => setIndex((i) => i + 1)}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </Card>

      {error && <Card className="mb-4 border-wrong/30 bg-wrong/5 p-3 text-sm text-wrong-fg">{error}</Card>}

      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
          <span className="font-data font-semibold">#{question.id.slice(0, 8)}</span>
          <Badge variant="danger" className="capitalize">{question.difficulty}</Badge>
        </div>
        {question.source && <p className="mb-3 text-xs text-muted-foreground">Source: {question.source}</p>}

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="lang-ne mb-4 text-lg font-semibold">{question.question_ne}</p>
            {question.options.map((opt) => (
              <div
                key={opt.id}
                className={`mb-2 flex items-center gap-3 rounded-lg border p-3 ${opt.is_correct ? "border-correct bg-correct/5" : "border-border"}`}
              >
                <span className={`flex size-7 items-center justify-center rounded-full font-data text-xs font-semibold ${opt.is_correct ? "bg-correct text-white" : "border border-border"}`}>
                  {opt.label}
                </span>
                {opt.text_ne}
              </div>
            ))}
          </div>
          <div>
            <p className="mb-4 text-lg font-semibold">{question.question_en}</p>
            {question.options.map((opt) => (
              <div
                key={opt.id}
                className={`mb-2 flex items-center gap-3 rounded-lg border p-3 ${opt.is_correct ? "border-correct bg-correct/5 font-semibold" : "border-border"}`}
              >
                <span className={`flex size-7 items-center justify-center rounded-full font-data text-xs font-semibold ${opt.is_correct ? "bg-correct text-white" : "border border-border"}`}>
                  {opt.label}
                </span>
                {opt.text_en}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-1.5 text-sm font-semibold">
            Reviewer comment <span className="font-normal text-muted-foreground">(required for reject and request changes)</span>
          </p>
          <Textarea placeholder="Enter specific feedback for the creator..." value={comment} onChange={(e) => setComment(e.target.value)} />
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="destructive" onClick={() => handleDecision("reject")} disabled={decide.isPending}>
            <X className="size-4" /> Reject
          </Button>
          <Button
            variant="outlined"
            className="border-flag text-flag-fg hover:bg-flag/10"
            onClick={() => handleDecision("request_changes")}
            disabled={decide.isPending}
          >
            <MessageSquareWarning className="size-4" /> Request changes
          </Button>
          <Button className="ml-auto bg-correct hover:bg-correct/90" onClick={() => handleDecision("approve")} disabled={decide.isPending}>
            {decide.isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />} Approve and publish
          </Button>
        </div>
      </Card>
    </AdminShell>
  );
}
