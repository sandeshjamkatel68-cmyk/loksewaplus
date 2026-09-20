"use client";

import { useMemo } from "react";
import { Crown, Medal, Trophy } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const CONFETTI_COLORS = ["#1a365d", "#e0a800", "#0f8a5f", "#5a6b84", "#101b2d"];

export function Confetti() {
  // Lightweight CSS-only confetti — no extra dependency for one
  // celebratory moment. useMemo so the random layout doesn't reshuffle
  // on every re-render (e.g. a score tick coming in over realtime).
  const pieces = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 1.2,
        duration: 2.4 + Math.random() * 1.6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotate: Math.random() * 360,
        size: 6 + Math.random() * 6,
      })),
    [],
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 animate-confetti-fall rounded-sm"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.4,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            transform: `rotate(${p.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}

export function WinnerCelebration({
  participants,
  myRank,
}: {
  participants: { user_id: string; name: string; score: number }[];
  myRank: { rank: number; score: number } | null;
}) {
  const [first, second, third] = participants;
  const iWon = myRank?.rank === 1;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-b from-ink to-ink/90 p-8 text-center text-paper">
      <Confetti />

      <p className="relative font-headline text-sm font-semibold uppercase tracking-widest text-flag">Room ended</p>

      {first ? (
        <>
          <div className="relative mt-4 flex items-end justify-center gap-4 sm:gap-8">
            {second && (
              <div className="flex flex-col items-center gap-1.5 pb-1">
                <Avatar className="size-14 border-2 border-paper/30 sm:size-16">
                  <AvatarFallback className="bg-white/10 text-paper">{second.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <Medal className="size-4 text-slate-300" />
                <p className="max-w-20 truncate text-xs font-medium sm:max-w-24 sm:text-sm">{second.name}</p>
                <p className="text-xs text-paper/60">{second.score} pts</p>
              </div>
            )}

            <div className="flex flex-col items-center gap-2">
              <Crown className="size-7 animate-bounce text-flag" />
              <Avatar className="size-20 border-4 border-flag shadow-[0_0_0_6px_rgba(224,168,0,0.15)] sm:size-24">
                <AvatarFallback className="bg-white/10 text-2xl text-paper">{first.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <p className="mt-1 max-w-28 truncate font-headline text-base font-bold sm:max-w-36 sm:text-lg">{first.name}</p>
              <p className="text-sm font-semibold text-flag">{first.score} pts · Winner</p>
            </div>

            {third && (
              <div className="flex flex-col items-center gap-1.5 pb-1">
                <Avatar className="size-14 border-2 border-paper/30 sm:size-16">
                  <AvatarFallback className="bg-white/10 text-paper">{third.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <Medal className="size-4 text-amber-600" />
                <p className="max-w-20 truncate text-xs font-medium sm:max-w-24 sm:text-sm">{third.name}</p>
                <p className="text-xs text-paper/60">{third.score} pts</p>
              </div>
            )}
          </div>

          <p className={cn("relative mt-6 text-sm", iWon ? "font-semibold text-flag" : "text-paper/70")}>
            {iWon
              ? "🎉 You won this room!"
              : myRank
                ? `You finished in position ${myRank.rank} with ${myRank.score} points.`
                : "You didn't score in this room."}
          </p>
        </>
      ) : (
        <div className="relative mt-4 flex flex-col items-center gap-2">
          <Trophy className="size-8 text-flag" />
          <p className="text-sm text-paper/70">No one scored in this room.</p>
        </div>
      )}
    </div>
  );
}
