"use client";

import { useState } from "react";
import { CheckCircle2, Flag, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useReportQuestion, type ReportReason } from "@/lib/queries/question-reports";

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "wrong_answer", label: "Answer looks wrong" },
  { value: "unclear", label: "Question is unclear" },
  { value: "typo", label: "Typo / translation issue" },
  { value: "duplicate", label: "Duplicate question" },
  { value: "other", label: "Something else" },
];

/**
 * Dropped into any screen that shows a real question — quiz play,
 * review, mistake bank, current affairs / Gorkhapatra teasers — so a
 * mistake surfaces to staff instead of just confusing whoever hit it.
 */
export function ReportQuestionButton({ questionId, className }: { questionId: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("wrong_answer");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const report = useReportQuestion();

  async function submit() {
    try {
      await report.mutateAsync({ questionId, reason, message });
      setSent(true);
    } catch {
      // report.error renders below
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) {
          setSent(false);
          setMessage("");
          setReason("wrong_answer");
        }
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className={`inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-wrong-fg ${className ?? ""}`}
        >
          <Flag className="size-3.5" /> Report an issue
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        {sent ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <CheckCircle2 className="size-8 text-correct-fg" />
            <p className="font-semibold">Thanks — reported.</p>
            <p className="text-sm text-muted-foreground">A reviewer will take a look.</p>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Report an issue with this question</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-1.5">
                {REASONS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setReason(r.value)}
                    className={`rounded-lg border px-3 py-2 text-left text-sm ${
                      reason === r.value ? "border-secondary bg-secondary/5 font-medium" : "border-border"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <Textarea
                placeholder="Add details (optional) — e.g. what you think the correct answer is"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={2000}
              />
              {report.isError && <p className="text-sm text-wrong-fg">Couldn&apos;t send that. Try again.</p>}
              <Button className="w-full" onClick={submit} disabled={report.isPending}>
                {report.isPending && <Loader2 className="size-4 animate-spin" />} Submit report
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
