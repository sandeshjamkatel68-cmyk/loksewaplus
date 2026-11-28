"use client";

import { use, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Bookmark, Grid3x3, Loader2, Timer, X, ZoomIn } from "lucide-react";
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
import { parsePassageQuestion } from "@/lib/parse-passage-question";
import { parseLetteredQuestion } from "@/lib/parse-lettered-question";
import { QuestionPalette } from "@/components/quiz/question-palette";
import { ReportQuestionButton } from "@/components/report-question-button";
import { LanguageToggle } from "@/components/app-shell/language-toggle";
import { useT, type Language } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";
import { seededShuffle } from "@/lib/seeded-shuffle";
import { useSwipe } from "@/lib/hooks/use-swipe";
import { useOnlineStatus } from "@/lib/hooks/use-online-status";
import { parseMatchQuestion } from "@/lib/parse-match-question";
import { parseTableQuestion } from "@/lib/parse-table-question";
import { TableQuestionBlock } from "@/components/quiz/table-question";
import { parseShapeQuestion } from "@/lib/parse-shape-question";
import { ShapeQuestionBlock } from "@/components/quiz/shape-question";
import { useOfflineSet } from "@/lib/offline/downloads";
import { OfflinePlayer } from "./offline-player";
import { EmptyState } from "@/components/ui/empty-state";
import { CloudOff } from "lucide-react";
import { PremiumLock } from "@/components/premium-lock";
import { useCurrentProfile } from "@/lib/queries/profile";
import {
  useClearAnswer,
  useLinkComprehensionMcqAttempt,
  useOrCreateAttempt,
  useSaveAnswer,
  useSaveSubjectiveAnswer,
  useSetWithQuestions,
  useSubmitAttempt,
  useToggleBookmark,
  useToggleUserBookmark,
} from "@/lib/queries/quiz";

export default function QuizRunnerPage({
  params,
}: {
  params: Promise<{ setId: string }>;
}) {
  const { setId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const comprehensionAttemptId = searchParams.get("comprehensionAttemptId");
  // Local to this quiz only - the NE/EN toggle here switches the
  // question/answer text, not the app's UI language (nav labels etc).
  // Seeded from the app-wide language as a sensible starting point,
  // but changing it must never write back to the global preference.
  const { language: appLanguage } = useT();
  const { profile } = useCurrentProfile();
  const [language, setLanguage] = useState<Language>(appLanguage);
  const [current, setCurrent] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isOnline = useOnlineStatus();
  const { data: offlineSet, isLoading: offlineLoading } = useOfflineSet(!isOnline ? setId : undefined);
  const { data: setData, isLoading: setLoading, isError: setError } = useSetWithQuestions(isOnline ? setId : "");
  const { data: attemptData, isLoading: attemptLoading } = useOrCreateAttempt(isOnline ? setId : "");
  const saveAnswer = useSaveAnswer(attemptData?.attempt.id);
  const saveSubjectiveAnswer = useSaveSubjectiveAnswer(attemptData?.attempt.id);
  const clearAnswer = useClearAnswer(attemptData?.attempt.id);
  const toggleBookmark = useToggleBookmark(attemptData?.attempt.id);
  const toggleUserBookmark = useToggleUserBookmark();
  const submitAttempt = useSubmitAttempt();
  const linkComprehension = useLinkComprehensionMcqAttempt();
  const [subjectiveDraft, setSubjectiveDraft] = useState<string>("");

  // Randomized per attempt, not per page load - seeded off the attempt
  // id so the order stays stable across Previous/Next and reloads
  // within this one attempt, but two different attempts (or two
  // different students) at the same set see different orders. Sets
  // uploaded from one CSV otherwise always play back in the exact
  // sequence they were typed in, which both looks scripted and makes
  // memorized answer-position patterns possible.
  const attemptId = attemptData?.attempt.id;
  // Option order is never shuffled, even when a set has shuffle_options
  // set - some options reference each other by position ("Both A and
  // C", "All of the above"), so randomizing their order can make an
  // option nonsensical or silently wrong. Only question order varies
  // per attempt.
  const questions = useMemo(() => {
    const raw = setData?.questions ?? [];
    if (!attemptId) return raw;
    return setData?.set.shuffle_questions ? seededShuffle(raw, `${attemptId}:questions`) : raw;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setData?.questions, attemptId, setData?.set.shuffle_questions]);
  const total = questions.length;
  const question = questions[current - 1];
  const swipe = useSwipe(
    () => setCurrent((c) => Math.min(total, c + 1)),
    () => setCurrent((c) => Math.max(1, c - 1)),
  );

  const answersByQuestion = useMemo(() => {
    const map = new Map<string, { selectedOptionIds: string[]; bookmarked: boolean; subjectiveAnswer: string }>();
    for (const a of attemptData?.answers ?? []) {
      map.set(a.question_id, {
        selectedOptionIds: a.selected_option_ids,
        bookmarked: a.is_bookmarked,
        subjectiveAnswer: a.subjective_answer ?? "",
      });
    }
    return map;
  }, [attemptData]);

  const answered = useMemo(() => {
    const set = new Set<number>();
    questions.forEach((q, i) => {
      const a = answersByQuestion.get(q.id);
      if (
        q.type === "subjective" || q.type === "fill_blank" || q.type === "numeric"
          ? (a?.subjectiveAnswer.trim().length ?? 0) > 0
          : (a?.selectedOptionIds.length ?? 0) > 0
      ) {
        set.add(i + 1);
      }
    });
    return set;
  }, [questions, answersByQuestion]);

  // On resuming an in-progress attempt, jump straight to the first
  // unanswered question instead of always starting back at question 1,
  // otherwise resuming a half-finished set means scrolling/paging
  // through everything already answered. Only runs once per attempt
  // (guarded by attemptId), so it never fights the user's own
  // navigation once they're in.
  const [resumedFor, setResumedFor] = useState<string | undefined>();
  useEffect(() => {
    const attemptId = attemptData?.attempt.id;
    if (!attemptId || total === 0 || resumedFor === attemptId) return;
    setResumedFor(attemptId);
    let firstUnanswered = total + 1;
    for (let i = 1; i <= total; i++) {
      if (!answered.has(i)) {
        firstUnanswered = i;
        break;
      }
    }
    if (firstUnanswered <= total) setCurrent(firstUnanswered);
  }, [attemptData?.attempt.id, total, answered, resumedFor]);

  useEffect(() => {
    if (question) setSubjectiveDraft(answersByQuestion.get(question.id)?.subjectiveAnswer ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question?.id]);

  function handleSubjectiveBlur() {
    if (!question) return;
    saveSubjectiveAnswer.mutate({ questionId: question.id, answer: subjectiveDraft });
  }

  const bookmarked = useMemo(() => {
    const set = new Set<number>();
    questions.forEach((q, i) => {
      if (answersByQuestion.get(q.id)?.bookmarked) set.add(i + 1);
    });
    return set;
  }, [questions, answersByQuestion]);

  const selectedOptionId = question ? answersByQuestion.get(question.id)?.selectedOptionIds[0] : undefined;
  const isBookmarked = question ? (answersByQuestion.get(question.id)?.bookmarked ?? false) : false;
  const [imageZoomed, setImageZoomed] = useState(false);
  useEffect(() => setImageZoomed(false), [question?.id]);

  // Short options (True/False, single words/letters, short numbers) look
  // lost and waste vertical space stacked one-per-row - a 2-up grid
  // reads as organized instead. Anything longer stays full-width so
  // real sentences never get cramped or wrapped awkwardly.
  const SHORT_OPTION_MAX_CHARS = 14;
  const optionsAreShort =
    !!question &&
    question.type !== "subjective" &&
    question.type !== "fill_blank" &&
    question.type !== "numeric" &&
    question.options.length > 0 &&
    question.options.every((o) => Math.max(o.textEn.length, o.textNe.length) <= SHORT_OPTION_MAX_CHARS);

  // Countdown for timed sets; count-up for untimed practice sets.
  const durationSeconds = setData?.set.duration_seconds ?? 0;
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, []);
  const remaining = durationSeconds > 0 ? Math.max(0, durationSeconds - elapsed) : null;

  async function handleSubmit() {
    if (!attemptData || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      if (question?.type === "subjective" || question?.type === "fill_blank" || question?.type === "numeric") {
        await saveSubjectiveAnswer.mutateAsync({ questionId: question.id, answer: subjectiveDraft });
      }
      await submitAttempt.mutateAsync(attemptData.attempt.id);
      if (comprehensionAttemptId) {
        await linkComprehension.mutateAsync({ comprehensionAttemptId, mcqAttemptId: attemptData.attempt.id });
        router.push(`/app/typing/comprehension/result/${comprehensionAttemptId}`);
      } else {
        router.push(`/app/result/${attemptData.attempt.id}`);
      }
    } catch {
      setSubmitting(false);
      setSubmitError(
        navigator.onLine
          ? "Couldn't submit your attempt. Please try again."
          : "You're offline. Your answers are saved, so submit again once you're back online."
      );
    }
  }

  useEffect(() => {
    if (remaining === 0 && !submitting) {
      handleSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  if (!isOnline) {
    if (offlineLoading) {
      return (
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Checking downloaded sets...
        </div>
      );
    }
    if (!offlineSet) {
      return (
        <EmptyState
          icon={CloudOff}
          title="Not available offline"
          hint="You're offline and haven't downloaded this set. Connect to the internet, open this set once, and tap Download for offline to practice it without a connection next time."
          action={{ label: "Back to categories", href: "/app/categories" }}
        />
      );
    }
    return <OfflinePlayer offlineSet={offlineSet} initialLanguage={language} />;
  }

  if (setLoading || attemptLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading quiz...
      </div>
    );
  }

  if (setError || !setData || total === 0 || !question) {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center text-sm text-muted-foreground">
        {!setError && setData && total === 0
          ? "This set doesn't have any questions yet. Check back later."
          : "This set couldn't be loaded."}
        <div className="mt-4">
          <Button asChild variant="outlined">
            <Link href="/app/categories">Back to exams</Link>
          </Button>
        </div>
      </Card>
    );
  }

  if (setData.set.access === "premium" && !profile?.is_premium) {
    return (
      <PremiumLock
        title="This set is a premium set"
        description="Upgrade to Premium to play it. Your progress on free sets is never affected."
      />
    );
  }

  function formatTime(totalSeconds: number) {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  return (
    <div className="grid min-w-0 gap-3 sm:gap-5 lg:grid-cols-[1fr_280px]">
      <div className="min-w-0 space-y-2.5 sm:space-y-4">
        {/* Header */}
        <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl bg-ink px-3 py-2 text-paper sm:px-4 sm:py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              aria-label="Exit quiz"
              onClick={() => {
                // Land back on whatever set-picker page the user actually
                // came from (e.g. Model Set 1's Topic Wise MCQ list), not
                // a generic categories root - same back() + fallback
                // pattern as the browsing tree's own BackLink.
                if (typeof window !== "undefined" && window.history.length > 1) router.back();
                else router.push("/app/categories");
              }}
              className="shrink-0 opacity-80 hover:opacity-100"
            >
              <X className="size-5" />
            </button>
            <p className="min-w-0 flex-1 truncate text-sm font-semibold">
              {language === "ne" ? setData.set.title_ne : setData.set.title_en}
            </p>
          </div>
          <div className="flex w-full items-center justify-end gap-2 sm:w-auto sm:gap-3">
            <span className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 font-data text-sm">
              <Timer className="size-4" /> {formatTime(remaining ?? elapsed)}
            </span>
            <LanguageToggle value={language} onChange={setLanguage} />
            <Button variant="inverted" size="sm" onClick={handleSubmit} disabled={submitting}>
              {submitting && <Loader2 className="size-4 animate-spin" />} Submit
            </Button>
          </div>
        </div>
        <Progress value={(current / total) * 100} indicatorClassName="bg-secondary" />
        {submitError && (
          <p className="rounded-lg bg-wrong/10 px-3 py-2 text-sm text-wrong-fg">{submitError}</p>
        )}

        {/* Question card, swipe left/right on touch screens to move between questions */}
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
              value={subjectiveDraft}
              onChange={(e) => setSubjectiveDraft(e.target.value)}
              onBlur={handleSubjectiveBlur}
            />
          ) : question.type === "fill_blank" ? (
            <Input
              placeholder="Type your answer here..."
              value={subjectiveDraft}
              onChange={(e) => setSubjectiveDraft(e.target.value)}
              onBlur={handleSubjectiveBlur}
            />
          ) : question.type === "numeric" ? (
            <Input
              type="number"
              inputMode="decimal"
              placeholder="Enter a number..."
              value={subjectiveDraft}
              onChange={(e) => setSubjectiveDraft(e.target.value)}
              onBlur={handleSubjectiveBlur}
            />
          ) : (
            <div className={cn(optionsAreShort ? "grid grid-cols-2 gap-2 sm:gap-2.5" : "space-y-2 sm:space-y-2.5")}>
              {question.options.map((opt, i) => (
                <OMRBubble
                  key={opt.id}
                  letter={String.fromCharCode(65 + i)}
                  label={language === "ne" ? opt.textNe : opt.textEn}
                  state={selectedOptionId === opt.id ? "selected" : "default"}
                  onClick={() => saveAnswer.mutate({ questionId: question.id, optionId: opt.id })}
                />
              ))}
            </div>
          )}
        </Card>
        </div>

        {/* Secondary controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <Button
            variant={isBookmarked ? "primary" : "outlined"}
            size="sm"
            className="px-2.5 sm:px-3"
            onClick={() => {
              const bookmarked = !isBookmarked;
              toggleBookmark.mutate({ questionId: question.id, bookmarked });
              toggleUserBookmark.mutate({ questionId: question.id, bookmarked });
            }}
          >
            <Bookmark className="size-4" /> Bookmark
          </Button>
          <Button variant="outlined" size="sm" className="px-2.5 sm:px-3" onClick={() => clearAnswer.mutate({ questionId: question.id })}>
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
              <QuestionPalette
                total={total}
                current={current}
                answered={answered}
                bookmarked={bookmarked}
                onSelect={setCurrent}
              />
              <Button size="lg" className="mt-2" onClick={handleSubmit} disabled={submitting}>
                {submitting && <Loader2 className="size-4 animate-spin" />} Submit test
              </Button>
            </SheetContent>
          </Sheet>
        </div>

        {/* Previous/Next for lg+ screens - the fixed bottom bar below is
            lg:hidden (mobile only), and the desktop sidebar only ever had
            a Submit button, so wide screens had no way to step through
            questions at all other than clicking numbers in the palette.
            Plain inline row, no fixed positioning needed since desktop
            has no safe-area/viewport-height pressure like mobile does. */}
        <div className="hidden items-center justify-between gap-2 lg:flex">
          <Button
            variant="outlined"
            disabled={current === 1}
            onClick={() => setCurrent((c) => Math.max(1, c - 1))}
          >
            Previous
          </Button>
          {current === total ? (
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting && <Loader2 className="size-4 animate-spin" />} Submit
            </Button>
          ) : (
            <Button onClick={() => setCurrent((c) => Math.min(total, c + 1))}>Next</Button>
          )}
        </div>

        <ReportQuestionButton
          questionId={question.id}
          className="w-full justify-center rounded-lg border border-border py-2 text-sm hover:border-wrong/40 hover:bg-wrong/5 sm:py-2.5"
        />

        {/* Spacer reserving room for the fixed Previous/Next/Submit bar
            below (same width range it's visible: lg:hidden) so it never
            covers the last bit of real content. Sized a bit larger than
            the bar's own height, not just matched to it, since phones
            vary in how much safe-area inset they add at the bottom. */}
        <div className="h-20 lg:hidden" aria-hidden />
      </div>

      {/* Previous/Next/Submit - fixed to the viewport bottom, same
          proven pattern as MobileBottomNav (which this page already
          hides itself, freeing this exact space): solid background,
          a real top border, and safe-area padding, not just a floating
          box with a shadow. That's what made an earlier sticky attempt
          here look broken; this one is built the same way as the nav
          bar that already works correctly everywhere else in the app. */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex justify-between gap-2 border-t border-border bg-card px-3 pb-[calc(0.625rem+env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] lg:hidden">
        <Button
          variant="outlined"
          disabled={current === 1}
          onClick={() => setCurrent((c) => Math.max(1, c - 1))}
        >
          Previous
        </Button>
        {current === total ? (
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting && <Loader2 className="size-4 animate-spin" />} Submit
          </Button>
        ) : (
          <Button onClick={() => setCurrent((c) => Math.min(total, c + 1))}>Next</Button>
        )}
      </div>

      {/* Desktop palette sidebar */}
      <Card className="hidden h-fit p-4 lg:block">
        <p className="mb-3 text-sm font-semibold">Question navigator</p>
        <QuestionPalette
          total={total}
          current={current}
          answered={answered}
          bookmarked={bookmarked}
          onSelect={setCurrent}
        />
        <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
          <p><span className="mr-2 inline-block size-2.5 rounded-full bg-ink" /> Answered</p>
          <p><span className="mr-2 inline-block size-2.5 rounded-full border border-border" /> Unanswered</p>
          <p><span className="mr-2 inline-block size-2.5 rounded-full border border-flag" /> Bookmarked</p>
          <p><span className="mr-2 inline-block size-2.5 rounded-full border border-wrong" /> Current</p>
        </div>
        <Button size="lg" className="mt-5 w-full" onClick={handleSubmit} disabled={submitting}>
          {submitting && <Loader2 className="size-4 animate-spin" />} Submit test
        </Button>
      </Card>
    </div>
  );
}
