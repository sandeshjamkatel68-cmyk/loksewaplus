"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { LogOut, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { OMRBubble } from "@/components/quiz/omr-bubble";
import { MathText } from "@/components/quiz/math-text";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { WinnerCelebration } from "@/components/rooms/winner-celebration";
import { createClient } from "@/lib/supabase/client";
import { useQuery } from "@tanstack/react-query";
import {
  useJoinRoom,
  useRoom,
  useRoomEvents,
  useRoomParticipants,
  useSubmitRoomAnswer,
} from "@/lib/queries/rooms";
import { useCurrentProfile } from "@/lib/queries/profile";
import { useT } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

function useLiveQuestion(questionId: string | undefined) {
  return useQuery({
    queryKey: ["room-live-question", questionId],
    enabled: !!questionId,
    queryFn: async () => {
      const supabase = createClient();
      const { data: question, error } = await supabase
        .from("questions")
        .select("id, question_en, question_ne, explanation_en, explanation_ne")
        .eq("id", questionId!)
        .single();
      if (error) throw error;

      const { data: options } = await supabase
        .from("question_options_public")
        .select("*")
        .eq("question_id", questionId!)
        .order("sort_order");

      return { ...question, options: options ?? [] };
    },
  });
}

export default function RoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = use(params);
  const { language } = useT();
  const { user } = useCurrentProfile();

  const { data: room } = useRoom(roomId);
  const joinRoom = useJoinRoom(roomId);
  const { data: latestEvent } = useRoomEvents(roomId);
  const { data: participants } = useRoomParticipants(roomId);
  const submitAnswer = useSubmitRoomAnswer();

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{ isCorrect: boolean } | null>(null);
  const [answeredQuestionId, setAnsweredQuestionId] = useState<string | null>(null);

  useEffect(() => {
    joinRoom.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const currentQuestionId = latestEvent?.payload.question_id;
  const { data: liveQuestion } = useLiveQuestion(currentQuestionId);

  // Reset local answer state whenever a new question is shown.
  useEffect(() => {
    if (latestEvent?.type === "question_shown") {
      setSelectedOptionId(null);
      setSubmittedResult(null);
      setAnsweredQuestionId(null);
    }
  }, [latestEvent]);

  const myRank = useMemo(() => {
    if (!participants || !user) return null;
    const idx = participants.findIndex((p) => p.user_id === user.id);
    return idx === -1 ? null : { rank: idx + 1, score: participants[idx].score };
  }, [participants, user]);

  async function handleSelect(optionId: string) {
    if (!currentQuestionId || answeredQuestionId === currentQuestionId) return;
    setSelectedOptionId(optionId);
    const result = await submitAnswer.mutateAsync({
      roomId,
      questionId: currentQuestionId,
      selectedOptionIds: [optionId],
    });
    setSubmittedResult({ isCorrect: (result as { is_correct: boolean }).is_correct });
    setAnsweredQuestionId(currentQuestionId);
  }

  const phase = latestEvent?.type ?? "waiting";

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl bg-ink px-4 py-3 text-paper">
          <p className="font-headline text-sm font-semibold sm:text-base">{room?.title_en ?? "Live room"}</p>
          <Badge variant={room?.status === "live" ? "sindoor" : "outline"} className="uppercase">
            {room?.status ?? "…"}
          </Badge>
        </div>

        {phase === "waiting" && (
          <Card className="flex flex-col items-center gap-3 p-10 text-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Waiting for the host to start the next question...</p>
          </Card>
        )}

        {phase === "question_shown" && liveQuestion && (
          <Card className="flex flex-col items-center gap-6 p-8 text-center">
            <p className="font-data text-xs text-muted-foreground">
              Question {(latestEvent?.payload.question_index ?? 0) + 1} / {latestEvent?.payload.total_questions ?? "?"}
            </p>
            <h2 className={cn("text-xl font-semibold", language === "ne" && "lang-ne")}>
              <MathText text={language === "ne" ? liveQuestion.question_ne : liveQuestion.question_en} />
            </h2>
            <p className="text-sm text-muted-foreground">
              <MathText text={language === "ne" ? liveQuestion.question_en : liveQuestion.question_ne} />
            </p>
            <div className="grid w-full gap-2.5 sm:grid-cols-2">
              {liveQuestion.options.map((opt) => (
                <OMRBubble
                  key={opt.id}
                  letter={opt.label}
                  label={language === "ne" ? opt.text_ne : opt.text_en}
                  state={selectedOptionId === opt.id ? "selected" : "default"}
                  onClick={() => handleSelect(opt.id)}
                />
              ))}
            </div>
            {answeredQuestionId === currentQuestionId && (
              <p className="text-xs text-muted-foreground">Answer locked in. Waiting for the host to reveal.</p>
            )}
          </Card>
        )}

        {phase === "answers_locked" && liveQuestion && (
          <Card className="space-y-5 p-6">
            <div className="flex items-center justify-between font-data text-xs text-muted-foreground">
              <span>Answers locked</span>
              {submittedResult && (
                <span className={cn("font-semibold", submittedResult.isCorrect ? "text-correct-fg" : "text-wrong-fg")}>
                  {submittedResult.isCorrect ? "CORRECT" : "INCORRECT"}
                </span>
              )}
            </div>
            <h2 className={cn("text-xl font-semibold", language === "ne" && "lang-ne")}>
              <MathText text={language === "ne" ? liveQuestion.question_ne : liveQuestion.question_en} />
            </h2>
            <div className="space-y-2.5">
              {liveQuestion.options.map((opt) => {
                const isCorrect = latestEvent?.payload.correct_option_ids?.includes(opt.id);
                const isMine = opt.id === selectedOptionId;
                return (
                  <OMRBubble
                    key={opt.id}
                    letter={opt.label}
                    label={language === "ne" ? opt.text_ne : opt.text_en}
                    state={isCorrect ? "correct" : isMine ? "wrong" : "default"}
                  />
                );
              })}
            </div>
            {(liveQuestion.explanation_en || liveQuestion.explanation_ne) && (
              <div className="rounded-lg bg-muted p-4">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Explanation
                </p>
                <p className="text-sm">
                  <MathText
                    text={
                      (language === "ne" ? liveQuestion.explanation_ne : liveQuestion.explanation_en) ||
                      liveQuestion.explanation_en ||
                      liveQuestion.explanation_ne ||
                      ""
                    }
                  />
                </p>
              </div>
            )}
            {myRank && (
              <div className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm">
                <span className="rounded-md bg-muted px-2 py-1 font-data text-xs">YOUR RANK {myRank.rank}</span>
                <span className="flex-1 font-semibold">{myRank.score} pts</span>
              </div>
            )}
          </Card>
        )}

        {phase === "ended" && (
          <div className="space-y-4">
            <WinnerCelebration participants={participants ?? []} myRank={myRank} />
            <div className="text-center">
              <Link href="/app/rooms" className="text-sm font-medium text-secondary-fg">
                Back to rooms
              </Link>
            </div>
          </div>
        )}

        <Link
          href="/app/rooms"
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-2 text-xs text-wrong-fg lg:hidden"
        >
          <LogOut className="size-4" /> Exit room
        </Link>
      </div>

      <Card className="hidden h-fit p-4 lg:block">
        <p className="mb-3 font-semibold">Live Leaderboard</p>
        {(!participants || participants.length === 0) && (
          <p className="text-sm text-muted-foreground">No one has scored yet.</p>
        )}
        <div className="space-y-2">
          {participants?.slice(0, 10).map((p, i) => (
            <div key={p.user_id} className={cn("flex items-center gap-2 text-sm", p.user_id === user?.id && "font-semibold text-secondary-fg")}>
              <span className="w-5 text-center font-data text-xs text-muted-foreground">{i + 1}</span>
              <Avatar className="size-7">
                <AvatarFallback className="text-xs">{p.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <span className="flex-1 truncate">{p.name}</span>
              <span className="font-data text-xs font-semibold">{p.score}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
