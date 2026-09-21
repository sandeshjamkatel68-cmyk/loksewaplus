"use client";

import { use, useState } from "react";
import { Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  useEndRoom,
  useLockAndReveal,
  useRoom,
  useRoomEvents,
  useRoomParticipants,
  useRoomQuestions,
  useShowQuestion,
  useStartRoom,
} from "@/lib/queries/rooms";
export default function AdminRoomControlPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = use(params);
  const [questionIndex, setQuestionIndex] = useState(0);

  const { data: room, isLoading: roomLoading } = useRoom(roomId);
  const { data: questions } = useRoomQuestions(room?.set_id);
  const { data: latestEvent } = useRoomEvents(roomId);
  const { data: participants } = useRoomParticipants(roomId);

  const startRoom = useStartRoom();
  const showQuestion = useShowQuestion(roomId);
  const lockAndReveal = useLockAndReveal(roomId);
  const endRoom = useEndRoom();

  if (roomLoading || !room) {
    return (
      <AdminShell title="Live Room Control">
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading room...
        </div>
      </AdminShell>
    );
  }

  const total = questions?.length ?? 0;
  const currentQuestion = questions?.[questionIndex];
  const isRevealed = latestEvent?.type === "answers_locked";
  const distribution = latestEvent?.type === "answers_locked" ? latestEvent.payload.distribution : undefined;
  const correctOptionIds = latestEvent?.type === "answers_locked" ? latestEvent.payload.correct_option_ids : undefined;

  async function handleShowQuestion() {
    if (!currentQuestion) return;
    await showQuestion.mutateAsync({
      questionId: currentQuestion.id,
      questionIndex,
      totalQuestions: total,
    });
  }

  async function handleLockAndReveal() {
    if (!currentQuestion) return;
    await lockAndReveal.mutateAsync(currentQuestion.id);
  }

  function handleNext() {
    setQuestionIndex((i) => Math.min(total - 1, i + 1));
  }

  return (
    <AdminShell title="Live Room Control">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-xl font-semibold">{room.title_en}</h2>
          <p className="text-sm text-muted-foreground">
            {room.participantCount} candidates joined · {room.status}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={room.status === "live" ? "danger" : "warning"} className="uppercase">{room.status}</Badge>
          {room.status === "scheduled" && (
            <Button size="sm" onClick={() => startRoom.mutate(roomId)} disabled={startRoom.isPending}>
              Start room
            </Button>
          )}
          {room.status === "live" && (
            <Button size="sm" variant="destructive" onClick={() => endRoom.mutate(roomId)} disabled={endRoom.isPending}>
              End room
            </Button>
          )}
        </div>
      </div>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <p className="text-xs font-semibold uppercase text-muted-foreground">
            Question {questionIndex + 1} of {total}
          </p>
          {currentQuestion && (
            <Card className="p-5">
              <h3 className="lang-ne mb-2 text-lg font-semibold">{currentQuestion.question_ne}</h3>
              <p className="mb-4 text-sm text-muted-foreground">{currentQuestion.question_en}</p>

              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={handleShowQuestion}
                  disabled={room.status !== "live" || showQuestion.isPending}
                >
                  {showQuestion.isPending && <Loader2 className="size-4 animate-spin" />} Show question
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleLockAndReveal}
                  disabled={room.status !== "live" || lockAndReveal.isPending}
                >
                  {lockAndReveal.isPending && <Loader2 className="size-4 animate-spin" />} Lock &amp; reveal
                </Button>
                <Button variant="outlined" onClick={handleNext} disabled={questionIndex >= total - 1}>
                  Next question
                </Button>
              </div>
            </Card>
          )}

          {isRevealed && distribution && (
            <Card className="p-5">
              <p className="mb-4 text-sm font-semibold">Live response distribution</p>
              <div className="flex items-end justify-around gap-4">
                {Object.entries(distribution).map(([label, count]) => {
                  const total = Object.values(distribution).reduce((s, v) => s + v, 0) || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={label} className="flex flex-col items-center gap-2">
                      <div className="flex h-28 w-10 items-end rounded bg-muted">
                        <div className="w-full rounded bg-slate" style={{ height: `${pct}%` }} />
                      </div>
                      <p className="text-xs font-semibold">{label} ({pct}%)</p>
                    </div>
                  );
                })}
              </div>
              {correctOptionIds && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Correct option id(s): {correctOptionIds.join(", ") || "none"}
                </p>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <p className="mb-3 font-semibold">Live Leaderboard</p>
            {(!participants || participants.length === 0) && (
              <p className="text-sm text-muted-foreground">No participants yet.</p>
            )}
            <div className="space-y-2">
              {participants?.slice(0, 12).map((p, i) => (
                <div key={p.user_id} className="flex items-center gap-2 text-sm">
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
      </div>
    </AdminShell>
  );
}
