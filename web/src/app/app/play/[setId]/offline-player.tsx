"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, CheckCircle2, CloudOff, Grid3x3, Loader2, Timer, X, ZoomIn } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { OMRBubble } from "@/components/quiz/omr-bubble";
import { MathText } from "@/components/quiz/math-text";
import { MatchQuestionTable } from "@/components/quiz/match-question";
import { PassageQuestionBlock } from "@/components/quiz/passage-question";
import { LetteredQuestionBlock } from "@/components/quiz/lettered-question";
import { QuestionPalette } from "@/components/quiz/question-palette";
import { LanguageToggle } from "@/components/app-shell/language-toggle";
import { type Language } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { seededShuffle } from "@/lib/seeded-shuffle";
import { useSwipe } from "@/lib/hooks/use-swipe";
import { parseMatchQuestion } from "@/lib/parse-match-question";
import { parseTableQuestion } from "@/lib/parse-table-question";
import { TableQuestionBlock } from "@/components/quiz/table-question";
import { parseShapeQuestion } from "@/lib/parse-shape-question";
import { ShapeQuestionBlock } from "@/components/quiz/shape-question";
import { parsePassageQuestion } from "@/lib/parse-passage-question";
import { parseLetteredQuestion } from "@/lib/parse-lettered-question";
import { createClient } from "@/lib/supabase/client";
import { queueOfflineAttempt } from "@/lib/offline/sync";
import type { OfflineAnswer, OfflineSet } from "@/lib/offline/types";

/**
 * Fully offline quiz player for a previously downloaded set. Answers
 * are kept in memory only and queued locally on finish — there's no
 * network call anywhere in this component, and no correct-answer data
 * ever reaches it (question_options_public omits is_correct). Real
 * grading happens once the queue syncs; see lib/offline/sync.ts.
 */
export function OfflinePlayer({ offlineSet, initialLanguage }: { offlineSet: OfflineSet; initialLanguage: Language }) {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [current, setCurrent] = useState(1);
  const [answers, setAnswers] = useState<Map<string, OfflineAnswer>>(new Map());
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [startedAtRef] = useState(() => new Date().toISOString());
  const [localId] = useState(() => crypto.randomUUID());
  const [imageZoomed, setImageZoomed] = useState(false);

  // Option order is never shuffled — see the online player for why
  // (some options reference each other by position, e.g. "Both A and
  // C", "All of the above").
  const questions = useMemo(() => {
    const raw = offlineSet.questions;
    return offlineSet.shuffleQuestions ? seededShuffle(raw, `${localId}:questions`) : raw;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offlineSet.id]);
  const total = questions.length;
  const question = questions[current - 1];
  const swipe = useSwipe(
    () => setCurrent((c) => Math.min(total, c + 1)),
    () => setCurrent((c) => Math.max(1, c - 1)),
  );

  const answered = useMemo(() => {
    const set = new Set<number>();
    questions.forEach((q, i) => {
      const a = answers.get(q.id);
      const hasAnswer =
        q.type === "subjective" || q.type === "fill_blank" || q.type === "numeric"
          ? (a?.subjectiveAnswer.trim().length ?? 0) > 0
          : (a?.selectedOptionIds.length ?? 0) > 0;
      if (hasAnswer) set.add(i + 1);
    });
    return set;
  }, [questions, answers]);

  const bookmarked = useMemo(() => {
    const set = new Set<number>();
    questions.forEach((q, i) => {
      if (answers.get(q.id)?.isBookmarked) set.add(i + 1);
    });
    return set;
  }, [questions, answers]);

  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => setImageZoomed(false), [current]);

  function currentAnswer(): OfflineAnswer {
    return (
      question &&
      answers.get(question.id)
    ) ?? { questionId: question?.id ?? "", selectedOptionIds: [], subjectiveAnswer: "", isBookmarked: false };
  }

  function patch(questionId: string, patchValue: Partial<OfflineAnswer>) {
    setAnswers((prev) => {
      const next = new Map(prev);
      const existing = next.get(questionId) ?? { questionId, selectedOptionIds: [], subjectiveAnswer: "", isBookmarked: false };
      next.set(questionId, { ...existing, ...patchValue });
      return next;
    });
  }

  function formatTime(totalSeconds: number) {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  async function finish() {
    if (saving) return;
    setSaving(true);
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) {
      setSaving(false);
      return;
    }
    await queueOfflineAttempt({
      setId: offlineSet.id,
      setTitleEn: offlineSet.titleEn,
      userId,
      startedAt: startedAtRef,
      finishedAt: new Date().toISOString(),
      answers: Array.from(answers.values()),
    });
    setSaving(false);
    setSaved(true);
  }

  if (total === 0 || !question) {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center text-sm text-muted-foreground">
        This downloaded set has no questions.
      </Card>
    );
  }

  if (saved) {
    return (
      <Card className="mx-auto max-w-lg space-y-4 p-6 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-correct/10 text-correct-fg">
          <CheckCircle2 className="size-7" />
        </span>
        <div>
          <p className="font-headline text-lg font-semibold">Saved for later grading</p>
          <p className="mt-1 text-sm text-muted-foreground">
            You answered {answered.size} of {total} questions offline. Your real score, XP, and streak will be
            worked out the moment you&apos;re back online, this app checks automatically.
          </p>
        </div>
        <Button asChild size="lg" className="w-full">
          <Link href="/app/dashboard">Back to dashboard</Link>
        </Button>
      </Card>
    );
  }

  const answer = currentAnswer();
  const SHORT_OPTION_MAX_CHARS = 14;
  const optionsAreShort =
    question.type !== "subjective" &&
    question.type !== "fill_blank" &&
    question.type !== "numeric" &&
    question.options.length > 0 &&
    question.options.every((o) => Math.max(o.textEn.length, o.textNe.length) <= SHORT_OPTION_MAX_CHARS);

  return (
    <div className="grid min-w-0 gap-3 sm:gap-5 lg:grid-cols-[1fr_280px]">
      <div className="min-w-0 space-y-2.5 sm:space-y-4">
        <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl bg-ink px-3 py-2 text-paper sm:px-4 sm:py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Link aria-label="Exit quiz" href="/app/categories" className="shrink-0 opacity-80 hover:opacity-100">
              <X className="size-5" />
            </Link>
            <p className="min-w-0 flex-1 truncate text-sm font-semibold">
              {language === "ne" ? offlineSet.titleNe : offlineSet.titleEn}
            </p>
          </div>
          <div className="flex w-full items-center justify-end gap-2 sm:w-auto sm:gap-3">
            <span className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 font-data text-sm">
              <Timer className="size-4" /> {formatTime(elapsed)}
            </span>
            <LanguageToggle value={language} onChange={setLanguage} />
            <Button variant="inverted" size="sm" onClick={finish} disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />} Finish
            </Button>
          </div>
        </div>
        <p className="flex items-center justify-center gap-1.5 rounded-lg bg-flag/10 px-3 py-2 text-center text-xs font-medium text-flag-fg">
          <CloudOff className="size-3.5 shrink-0" /> Offline practice: graded once you&apos;re back online
        </p>
        <Progress value={(current / total) * 100} indicatorClassName="bg-secondary" />

        <div {...swipe}>
          <Card className="p-3.5 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center gap-2 font-data text-xs text-muted-foreground sm:mb-3">
              <span>QUESTION {current} | {total}</span>
              <Badge variant="outline">{question.marks} MARK</Badge>
              <Badge variant="outline" className="capitalize">{question.difficulty}</Badge>
            </div>
            {question.imageUrl && (
              <>
                <button
                  type="button"
                  onClick={() => setImageZoomed(true)}
                  className="group relative mb-3 block w-full overflow-hidden rounded-lg border border-border bg-muted/30 sm:mb-5"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={question.imageUrl} alt="" className="mx-auto max-h-80 w-auto max-w-full object-contain" />
                  <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-ink/80 px-2 py-1 text-[11px] font-medium text-paper opacity-90 group-active:opacity-100">
                    <ZoomIn className="size-3" /> Tap to zoom
                  </span>
                </button>
                <Dialog open={imageZoomed} onOpenChange={setImageZoomed}>
                  <DialogContent className="!max-w-none !w-[calc(100%-2rem)] sm:!w-auto p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={question.imageUrl} alt="" className="max-h-[85dvh] w-auto max-w-full object-contain" />
                  </DialogContent>
                </Dialog>
              </>
            )}
            {(() => {
              const questionText = language === "ne" ? question.questionNe : question.questionEn;
              const parsedTable = parseTableQuestion(questionText);
              const parsedShape = parsedTable ? null : parseShapeQuestion(questionText);
              const parsedMatch = parsedTable || parsedShape ? null : parseMatchQuestion(questionText);
              const parsedPassage = parsedTable || parsedShape || parsedMatch ? null : parsePassageQuestion(questionText);
              const parsedLettered = parsedTable || parsedShape || parsedMatch || parsedPassage ? null : parseLetteredQuestion(questionText);
              if (parsedTable) {
                return (
                  <div className="mb-3 sm:mb-5">
                    <TableQuestionBlock parsed={parsedTable} langNe={language === "ne"} />
                  </div>
                );
              }
              if (parsedShape) {
                return (
                  <div className="mb-3 sm:mb-5">
                    <ShapeQuestionBlock parsed={parsedShape} langNe={language === "ne"} />
                  </div>
                );
              }
              if (parsedMatch) {
                return (
                  <div className="mb-3 text-lg sm:mb-5">
                    <MatchQuestionTable parsed={parsedMatch} langNe={language === "ne"} />
                  </div>
                );
              }
              if (parsedPassage) {
                return (
                  <div className="mb-3 sm:mb-5">
                    <PassageQuestionBlock parsed={parsedPassage} langNe={language === "ne"} />
                  </div>
                );
              }
              if (parsedLettered) {
                return (
                  <div className="mb-3 sm:mb-5">
                    <LetteredQuestionBlock parsed={parsedLettered} langNe={language === "ne"} />
                  </div>
                );
              }
              return (
                <h2 className={cn("mb-3 whitespace-pre-line text-lg font-semibold sm:mb-5", language === "ne" && "lang-ne")}>
                  <MathText text={questionText} />
                </h2>
              );
            })()}

            {question.type === "subjective" ? (
              <Textarea
                placeholder="Type your answer here..."
                className="min-h-48"
                value={answer.subjectiveAnswer}
                onChange={(e) => patch(question.id, { subjectiveAnswer: e.target.value })}
              />
            ) : question.type === "fill_blank" ? (
              <Input
                placeholder="Type your answer here..."
                value={answer.subjectiveAnswer}
                onChange={(e) => patch(question.id, { subjectiveAnswer: e.target.value })}
              />
            ) : question.type === "numeric" ? (
              <Input
                type="number"
                inputMode="decimal"
                placeholder="Enter a number..."
                value={answer.subjectiveAnswer}
                onChange={(e) => patch(question.id, { subjectiveAnswer: e.target.value })}
              />
            ) : (
              <div className={cn(optionsAreShort ? "grid grid-cols-2 gap-2 sm:gap-2.5" : "space-y-2 sm:space-y-2.5")}>
                {question.options.map((opt, i) => (
                  <OMRBubble
                    key={opt.id}
                    letter={String.fromCharCode(65 + i)}
                    label={language === "ne" ? opt.textNe : opt.textEn}
                    state={answer.selectedOptionIds[0] === opt.id ? "selected" : "default"}
                    onClick={() => patch(question.id, { selectedOptionIds: [opt.id] })}
                  />
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <Button
            variant={answer.isBookmarked ? "primary" : "outlined"}
            size="sm"
            className="px-2.5 sm:px-3"
            onClick={() => patch(question.id, { isBookmarked: !answer.isBookmarked })}
          >
            <Bookmark className="size-4" /> Bookmark
          </Button>
          <Button
            variant="outlined"
            size="sm"
            className="px-2.5 sm:px-3"
            onClick={() => patch(question.id, { selectedOptionIds: [], subjectiveAnswer: "" })}
          >
            <span className="sm:hidden">Clear</span>
            <span className="hidden sm:inline">Clear selection</span>
          </Button>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outlined" size="sm" className="px-2.5 lg:hidden sm:px-3">
                <Grid3x3 className="size-4" /> {current}/{total}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom">
              <SheetHeader>
                <SheetTitle>Questions</SheetTitle>
                <p className="text-sm text-muted-foreground">
                  {answered.size} answered · {total - answered.size} remaining · {bookmarked.size} bookmarked
                </p>
              </SheetHeader>
              <QuestionPalette total={total} current={current} answered={answered} bookmarked={bookmarked} onSelect={setCurrent} />
              <Button size="lg" className="mt-2" onClick={finish} disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin" />} Finish
              </Button>
            </SheetContent>
          </Sheet>
        </div>

        {/* Previous/Next for lg+ screens — same gap as the online player:
            the fixed bar below is lg:hidden and the desktop sidebar only
            has Finish, so wide screens had no way to step through
            questions other than clicking the palette. */}
        <div className="hidden items-center justify-between gap-2 lg:flex">
          <Button variant="outlined" disabled={current === 1} onClick={() => setCurrent((c) => Math.max(1, c - 1))}>
            Previous
          </Button>
          {current === total ? (
            <Button onClick={finish} disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />} Finish
            </Button>
          ) : (
            <Button onClick={() => setCurrent((c) => Math.min(total, c + 1))}>Next</Button>
          )}
        </div>

        <div className="h-20 lg:hidden" aria-hidden />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 flex justify-between gap-2 border-t border-border bg-card px-3 pb-[calc(0.625rem+env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] lg:hidden">
        <Button variant="outlined" disabled={current === 1} onClick={() => setCurrent((c) => Math.max(1, c - 1))}>
          Previous
        </Button>
        {current === total ? (
          <Button onClick={finish} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />} Finish
          </Button>
        ) : (
          <Button onClick={() => setCurrent((c) => Math.min(total, c + 1))}>Next</Button>
        )}
      </div>

      <Card className="hidden h-fit p-4 lg:block">
        <p className="mb-3 text-sm font-semibold">Question navigator</p>
        <QuestionPalette total={total} current={current} answered={answered} bookmarked={bookmarked} onSelect={setCurrent} />
        <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
          <p><span className="mr-2 inline-block size-2.5 rounded-full bg-ink" /> Answered</p>
          <p><span className="mr-2 inline-block size-2.5 rounded-full border border-border" /> Unanswered</p>
          <p><span className="mr-2 inline-block size-2.5 rounded-full border border-flag" /> Bookmarked</p>
        </div>
        <Button size="lg" className="mt-5 w-full" onClick={finish} disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" />} Finish
        </Button>
      </Card>
    </div>
  );
}
