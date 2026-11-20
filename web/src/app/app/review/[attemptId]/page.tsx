"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, ChevronLeft, ChevronRight, Info, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OMRBubble } from "@/components/quiz/omr-bubble";
import { MathText } from "@/components/quiz/math-text";
import { MatchQuestionTable } from "@/components/quiz/match-question";
import { PassageQuestionBlock } from "@/components/quiz/passage-question";
import { LetteredQuestionBlock } from "@/components/quiz/lettered-question";
import { ReportQuestionButton } from "@/components/report-question-button";
import { LanguageToggle } from "@/components/app-shell/language-toggle";
import { useAttemptReview, useToggleUserBookmark } from "@/lib/queries/quiz";
import { parseMatchQuestion } from "@/lib/parse-match-question";
import { parseTableQuestion } from "@/lib/parse-table-question";
import { TableQuestionBlock } from "@/components/quiz/table-question";
import { parseShapeQuestion } from "@/lib/parse-shape-question";
import { ShapeQuestionBlock } from "@/components/quiz/shape-question";
import { parsePassageQuestion } from "@/lib/parse-passage-question";
import { parseLetteredQuestion } from "@/lib/parse-lettered-question";
import { useBookmarkedQuestionIds } from "@/lib/queries/bookmarks";
import { useT, type Language } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

export default function ReviewPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = use(params);
  // Local to this review only, same as the quiz player's own toggle,
  // switching it must never touch the app-wide language preference.
  const { language: appLanguage } = useT();
  const [language, setLanguage] = useState<Language>(appLanguage);
  const [filter, setFilter] = useState("all");
  const [index, setIndex] = useState(0);

  const { data: rows, isLoading, isError } = useAttemptReview(attemptId);
  const { data: bookmarkedIds } = useBookmarkedQuestionIds();
  const toggleBookmark = useToggleUserBookmark();

  const isUnattempted = (r: { type: string; selected_option_ids: string[]; subjective_answer: string | null }) =>
    r.type === "subjective" || r.type === "fill_blank" || r.type === "numeric"
      ? !r.subjective_answer?.trim()
      : r.selected_option_ids.length === 0;

  const counts = useMemo(() => {
    const all = rows?.length ?? 0;
    const wrong = rows?.filter((r) => r.is_correct === false).length ?? 0;
    const bookmarked = rows?.filter((r) => r.is_bookmarked).length ?? 0;
    const unattempted = rows?.filter(isUnattempted).length ?? 0;
    return { all, wrong, bookmarked, unattempted };
  }, [rows]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    switch (filter) {
      case "wrong":
        return rows.filter((r) => r.is_correct === false);
      case "bookmarked":
        return rows.filter((r) => r.is_bookmarked);
      case "unattempted":
        return rows.filter(isUnattempted);
      default:
        return rows;
    }
  }, [rows, filter]);

  const question = filtered[index];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading review...
      </div>
    );
  }

  if (isError || !rows) {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center text-sm text-muted-foreground">
        Couldn&apos;t load this review. The attempt may not be submitted yet.
      </Card>
    );
  }

  // Zero questions answered - nothing meaningful to review, and showing
  // every correct answer for a quiz the student never actually tried
  // just hands out free answers. Reachable via direct link even though
  // the result page no longer offers this route.
  if (rows.length > 0 && rows.every(isUnattempted)) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <Link href={`/app/result/${attemptId}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" /> Back to result
        </Link>
        <Card className="p-6 text-center text-sm text-muted-foreground">
          You didn&apos;t answer any questions in this attempt, so there&apos;s no review to show. Give it a real attempt and come back.
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link href={`/app/result/${attemptId}`} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ChevronLeft className="size-4" /> Back to result
          </Link>
          <h1 className="font-headline text-2xl font-semibold">Review answers</h1>
        </div>
        <LanguageToggle value={language} onChange={setLanguage} className="mt-1 shrink-0" />
      </div>

      <Tabs
        value={filter}
        onValueChange={(v) => {
          setFilter(v);
          setIndex(0);
        }}
      >
        <TabsList>
          <TabsTrigger value="all">All {counts.all}</TabsTrigger>
          <TabsTrigger value="wrong">Wrong {counts.wrong}</TabsTrigger>
          <TabsTrigger value="bookmarked">Bookmarked {counts.bookmarked}</TabsTrigger>
          <TabsTrigger value="unattempted">Unattempted {counts.unattempted}</TabsTrigger>
        </TabsList>
      </Tabs>

      {!question ? (
        <Card className="p-6 text-center text-sm text-muted-foreground">No questions in this filter.</Card>
      ) : (
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-data text-xs text-muted-foreground">
              Question {index + 1} of {filtered.length}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  toggleBookmark.mutate({
                    questionId: question.question_id,
                    bookmarked: !bookmarkedIds?.has(question.question_id),
                  })
                }
              >
                <Bookmark
                  className={cn(
                    "size-4",
                    bookmarkedIds?.has(question.question_id) && "fill-flag text-flag-fg",
                  )}
                />
                {bookmarkedIds?.has(question.question_id) ? "Saved" : "Save"}
              </Button>
              {question.type !== "subjective" && question.marks_awarded !== null && (
              <span
                className={`rounded border px-2 py-0.5 font-data text-xs font-semibold ${
                  question.is_correct
                    ? "border-correct text-correct-fg"
                    : isUnattempted(question)
                      ? "border-muted-foreground text-muted-foreground"
                      : "border-wrong text-wrong-fg"
                }`}
              >
                {question.is_correct ? "CORRECT" : isUnattempted(question) ? "UNATTEMPTED" : "INCORRECT"}
              </span>
              )}
            </div>
          </div>
          {(() => {
            const questionText = language === "ne" ? question.question_ne : question.question_en;
            const parsedTable = parseTableQuestion(questionText);
            const parsedShape = parsedTable ? null : parseShapeQuestion(questionText);
            const parsedMatch = parsedTable || parsedShape ? null : parseMatchQuestion(questionText);
            const parsedPassage = parsedTable || parsedShape || parsedMatch ? null : parsePassageQuestion(questionText);
            const parsedLettered = parsedTable || parsedShape || parsedMatch || parsedPassage ? null : parseLetteredQuestion(questionText);
            if (parsedTable) {
              return (
                <div className="mb-5">
                  <TableQuestionBlock parsed={parsedTable} langNe={language === "ne"} />
                </div>
              );
            }
            if (parsedShape) {
              return (
                <div className="mb-5">
                  <ShapeQuestionBlock parsed={parsedShape} langNe={language === "ne"} />
                </div>
              );
            }
            if (parsedMatch) {
              return (
                <div className="mb-5 text-lg">
                  <MatchQuestionTable parsed={parsedMatch} langNe={language === "ne"} />
                </div>
              );
            }
            if (parsedPassage) {
              return (
                <div className="mb-5">
                  <PassageQuestionBlock parsed={parsedPassage} langNe={language === "ne"} />
                </div>
              );
            }
            if (parsedLettered) {
              return (
                <div className="mb-5">
                  <LetteredQuestionBlock parsed={parsedLettered} langNe={language === "ne"} />
                </div>
              );
            }
            return (
              <h2 className={cn("mb-5 whitespace-pre-line text-lg font-semibold", language === "ne" && "lang-ne")}>
                <MathText text={questionText} />
              </h2>
            );
          })()}

          {question.type === "subjective" ? (
            <div className="space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Your answer</p>
                <div className="whitespace-pre-wrap rounded-lg border border-border bg-muted p-4 text-sm">
                  {question.subjective_answer || <span className="text-muted-foreground">No answer submitted.</span>}
                </div>
              </div>
              {question.marks_awarded === null ? (
                <span className="inline-block rounded border border-flag/60 px-3 py-1 font-data text-xs font-semibold text-flag-fg">
                  PENDING GRADING
                </span>
              ) : (
                <div className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm">
                  <span className="rounded-md bg-muted px-2 py-1 font-data text-xs">MARKS</span>
                  <span className="flex-1 font-semibold">
                    {question.marks_awarded} / {question.marks}
                  </span>
                </div>
              )}
              {question.reviewer_feedback && (
                <div className="rounded-lg bg-muted p-4">
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <Info className="size-3.5" /> Reviewer feedback
                  </p>
                  <p className="text-sm">{question.reviewer_feedback}</p>
                </div>
              )}
            </div>
          ) : question.type === "fill_blank" || question.type === "numeric" ? (
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Your answer</p>
                <div
                  className={cn(
                    "rounded-lg border p-4 text-sm",
                    question.is_correct
                      ? "border-correct bg-correct/5"
                      : question.subjective_answer
                        ? "border-wrong bg-wrong/5"
                        : "border-border bg-muted",
                  )}
                >
                  {question.subjective_answer || <span className="text-muted-foreground">No answer submitted.</span>}
                </div>
              </div>
              {!question.is_correct && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Correct answer</p>
                  <div className="rounded-lg border border-correct bg-correct/5 p-4 text-sm">
                    {question.type === "fill_blank"
                      ? question.correct_text?.split("|").join(" / ")
                      : question.correct_numeric}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {question.options.map((opt) => {
                const isYourAnswer = question.selected_option_ids.includes(opt.id);
                const isCorrect = opt.is_correct;
                const state = isCorrect ? "correct" : isYourAnswer ? "wrong" : "default";
                return (
                  <div key={opt.id} className="relative">
                    <OMRBubble letter={opt.label} label={language === "ne" ? opt.text_ne : opt.text_en} state={state} />
                    {(isYourAnswer || isCorrect) && (
                      <span
                        className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold ${
                          isCorrect ? "text-correct-fg" : "text-wrong-fg"
                        }`}
                      >
                        {isCorrect ? "Correct answer" : "Your answer"}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {(question.explanation_en || question.explanation_ne) && (
            <div className="mt-5 rounded-lg bg-muted p-4">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Info className="size-3.5" /> Explanation
              </p>
              {/* Falls back to whichever language actually has text - a
                  CSV import can legitimately fill in only one language's
                  explanation (e.g. Nepali-only for reasoning questions),
                  and the toggle's language shouldn't make that silently
                  disappear. */}
              <p className="text-sm">
                <MathText
                  text={
                    (language === "ne" ? question.explanation_ne : question.explanation_en) ||
                    question.explanation_en ||
                    question.explanation_ne ||
                    ""
                  }
                />
              </p>
            </div>
          )}

          <div className="mt-4 border-t border-border pt-3">
            <ReportQuestionButton questionId={question.question_id} />
          </div>
        </Card>
      )}

      <div className="flex justify-between">
        <Button variant="outlined" disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
          <ChevronLeft className="size-4" /> Previous
        </Button>
        <Button
          variant="inverted"
          disabled={index >= filtered.length - 1}
          onClick={() => setIndex((i) => Math.min(filtered.length - 1, i + 1))}
        >
          Next <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
