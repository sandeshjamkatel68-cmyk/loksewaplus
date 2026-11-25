"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Lock, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type Option = { id: string; label: string; textEn: string; isCorrect: boolean };
type Question = { id: string; questionEn: string; options: Option[] };

/** A real interactive 5-question practice round, not a scripted
 *  animation - replaces the old auto-cycling fake demo. Light-themed
 *  to match its sibling exhibit cards (a dark navy card stood out as
 *  the one inconsistent panel in an otherwise all-light grid). Answers
 *  are revealed instantly per question (same trade-off a free public
 *  demo always makes), but the final score is blurred behind a
 *  signup/signin prompt - "practice here, log in to see how you did"
 *  is the actual conversion mechanic the product should lead with. */
export function HomepageMiniQuiz({ questions }: { questions: Question[] }) {
  const [index, setIndex] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  if (questions.length === 0) return null;
  const q = questions[index];

  function pick(opt: Option) {
    if (pickedId) return;
    setPickedId(opt.id);
    if (opt.isCorrect) setCorrectCount((c) => c + 1);
    setTimeout(() => {
      if (index + 1 < questions.length) {
        setIndex((i) => i + 1);
        setPickedId(null);
      } else {
        setDone(true);
      }
    }, 900);
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-4 p-6 text-center">
        <p className="font-data text-[11px] uppercase tracking-widest text-slate">Round complete</p>
        <p className="relative font-stat text-5xl font-bold tabular-nums text-ink">
          <span className="blur-sm select-none">{correctCount}/5</span>
          <Lock className="absolute inset-0 m-auto size-6 text-flag-fg" />
        </p>
        <p className="max-w-[22ch] text-sm text-slate">Create a free account to see your score and keep practicing.</p>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <Button asChild size="sm">
            <Link href="/signup">Sign up free</Link>
          </Button>
          <Button asChild variant="outlined" size="sm">
            <Link href="/signin">Sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 p-6">
      <p className="font-data text-xs text-slate">Question {index + 1} / {questions.length}</p>
      <h3 className="text-lg font-semibold leading-snug text-ink">{q.questionEn}</h3>
      <div className="space-y-2.5">
        {q.options.map((opt) => {
          const isPicked = pickedId === opt.id;
          const revealed = !!pickedId;
          const state = revealed && opt.isCorrect ? "correct" : revealed && isPicked ? "wrong" : "default";
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => pick(opt)}
              disabled={!!pickedId}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-all ${
                state === "correct"
                  ? "border-correct bg-correct/10"
                  : state === "wrong"
                    ? "border-wrong bg-wrong/10"
                    : "border-border hover:bg-muted/50"
              }`}
            >
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full border font-data text-xs ${
                  state === "correct"
                    ? "border-correct bg-correct text-white"
                    : state === "wrong"
                      ? "border-wrong bg-wrong text-white"
                      : "border-border text-muted-foreground"
                }`}
              >
                {state === "correct" ? <Check className="size-3.5" /> : state === "wrong" ? <X className="size-3.5" /> : opt.label}
              </span>
              <span className="text-foreground">{opt.textEn}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
