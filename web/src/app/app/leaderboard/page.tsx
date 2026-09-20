"use client";

import { useState } from "react";
import Link from "next/link";
import { Crown, Loader2, Sparkles, Trophy, TrendingUp } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLeaderboard, useLeaderboardPresence, type LeaderboardRow } from "@/lib/queries/leaderboard";
import { avatarTint } from "@/lib/anon-name";
import { cn } from "@/lib/utils";

const PODIUM = {
  1: { height: "h-28 sm:h-36", ring: "ring-flag", block: "from-flag/90 to-flag/50", text: "text-ink" },
  2: { height: "h-20 sm:h-24", ring: "ring-slate-300", block: "from-slate-300/90 to-slate-400/40", text: "text-ink" },
  3: { height: "h-16 sm:h-20", ring: "ring-amber-600", block: "from-amber-600/90 to-amber-700/40", text: "text-paper" },
} as const;

function PodiumSpot({ entry, online }: { entry: LeaderboardRow; online: boolean }) {
  const place = (entry.rank === 1 || entry.rank === 2 ? entry.rank : 3) as 1 | 2 | 3;
  const style = PODIUM[place];
  const first = place === 1;

  return (
    <div className="flex min-w-0 flex-1 basis-0 flex-col items-center">
      <div className="relative mb-2">
        {first && <Crown className="absolute -top-6 left-1/2 size-7 -translate-x-1/2 text-flag drop-shadow" />}
        <Avatar className={cn("ring-4 ring-offset-2 ring-offset-ink", style.ring, first ? "size-20 sm:size-24" : "size-14 sm:size-16")}>
          <AvatarFallback className="bg-paper text-lg font-semibold text-ink">
            {entry.name.charAt(0)}
          </AvatarFallback>
        </Avatar>
        {online && <span className="absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-ink bg-correct" />}
      </div>
      <p className="line-clamp-2 w-full break-words text-center text-sm font-semibold leading-tight sm:text-base">{entry.name}</p>
      <p className="mb-2 text-xs font-medium text-flag sm:text-sm">{entry.xp.toLocaleString()} XP</p>
      <div
        className={cn(
          "flex w-full items-start justify-center rounded-t-xl bg-gradient-to-b pt-2 shadow-inner",
          style.height,
          style.block,
        )}
      >
        <span className={cn("font-stat text-3xl font-bold sm:text-4xl", style.text)}>{entry.rank}</span>
      </div>
    </div>
  );
}

export default function LeaderboardPage() {
  const [scope, setScope] = useState("global");
  const [period, setPeriod] = useState("all");
  const { data, isLoading } = useLeaderboard(scope, period);
  const onlineIds = useLeaderboardPresence();

  const supported = scope === "global" && period === "all";
  const rows = data?.rows ?? [];
  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3);
  const me = data?.me;
  const meIndex = me ? rows.findIndex((r) => r.id === me.id) : -1;
  const meInTop = meIndex >= 0;
  const topXp = rows[0]?.xp || 1;
  const gapToNext = me && meIndex > 0 ? rows[meIndex - 1].xp - me.xp : null;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Rankings</h1>
          <p className="text-sm text-muted-foreground">The most dedicated aspirants, ranked by XP.</p>
        </div>
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-flag/15 text-flag-fg">
          <Trophy className="size-6" />
        </span>
      </div>

      {supported && me && (
        <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-secondary to-ink p-5 text-white">
          <div className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
          <div className="relative flex items-center gap-4">
            <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <span className="text-[10px] font-medium uppercase tracking-wider text-white/70">Rank</span>
              <span className="font-stat text-2xl font-bold leading-none">{me.rank}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-white/70">Your standing</p>
              <p className="font-stat text-xl font-bold">{me.xp.toLocaleString()} XP</p>
              {gapToNext !== null && gapToNext > 0 ? (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-white/80">
                  <TrendingUp className="size-3.5" /> {gapToNext.toLocaleString()} XP to pass the next rank
                </p>
              ) : meIndex === 0 ? (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-white/80">
                  <Crown className="size-3.5" /> You&apos;re leading the pack
                </p>
              ) : null}
            </div>
            <Button asChild size="sm" variant="secondary" className="shrink-0 bg-white/15 text-white hover:bg-white/25">
              <Link href="/app/categories">Earn XP</Link>
            </Button>
          </div>
        </Card>
      )}

      {onlineIds.size > 0 && (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-correct opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-correct" />
          </span>
          {onlineIds.size} aspirant{onlineIds.size === 1 ? "" : "s"} online now
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Tabs value={scope} onValueChange={setScope}>
          <TabsList>
            <TabsTrigger value="global">Global</TabsTrigger>
            <TabsTrigger value="category">Category</TabsTrigger>
            <TabsTrigger value="level">Level</TabsTrigger>
            <TabsTrigger value="institution">Institution</TabsTrigger>
          </TabsList>
        </Tabs>

        <Tabs value={period} onValueChange={setPeriod}>
          <TabsList>
            <TabsTrigger value="today">Today</TabsTrigger>
            <TabsTrigger value="week">This week</TabsTrigger>
            <TabsTrigger value="month">This month</TabsTrigger>
            <TabsTrigger value="all">All time</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {!supported && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          This ranking view isn&apos;t available yet. Only the global, all-time leaderboard is live so
          far.
        </Card>
      )}

      {supported && isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading rankings...
        </div>
      )}

      {supported && !isLoading && rows.length === 0 && (
        <EmptyState
          icon={Trophy}
          title="No one has earned XP yet"
          hint="Finish a set to claim the top spot."
          action={{ label: "Start practicing", href: "/app/categories" }}
        />
      )}

      {supported && !isLoading && rows.length > 0 && (
        <>
          {/* Podium — 1st in the middle and tallest. Adapts to however many
              real entries exist (1-3) instead of reserving phantom slots. */}
          <Card className="relative overflow-hidden border-0 bg-gradient-to-b from-ink via-ink to-[#1b2b47] px-4 pb-0 pt-10 text-paper sm:px-8">
            <div className="pointer-events-none absolute left-1/2 top-0 size-56 -translate-x-1/2 rounded-full bg-flag/20 blur-3xl" aria-hidden="true" />
            <div className="relative flex items-end justify-center gap-2 sm:gap-4">
              {(top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3).map((entry) => (
                <PodiumSpot key={entry.id} entry={entry} online={onlineIds.has(entry.id)} />
              ))}
            </div>
          </Card>

          {rest.length > 0 && (
            <div className="stagger space-y-2.5">
              {rest.map((entry) => {
                const isMe = me?.id === entry.id;
                return (
                  <Card
                    key={entry.id}
                    className={cn(
                      "flex items-center gap-3 p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-md sm:gap-4 sm:p-4",
                      isMe && "border-2 border-secondary bg-secondary/5",
                    )}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted font-stat text-sm font-semibold text-muted-foreground">
                      {entry.rank}
                    </span>
                    <div className="relative shrink-0">
                      <Avatar className="size-11">
                        <AvatarFallback className={cn("font-semibold", avatarTint(entry.id))}>
                          {entry.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      {onlineIds.has(entry.id) && (
                        <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-card bg-correct" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate text-base font-semibold">
                        <span className="truncate">{entry.name}</span>
                        {isMe && <Badge variant="sindoor">You</Badge>}
                      </p>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-secondary/70"
                          style={{ width: `${Math.max(4, Math.round((entry.xp / topXp) * 100))}%` }}
                        />
                      </div>
                    </div>
                    <p className="shrink-0 text-right font-stat text-base font-semibold">
                      {entry.xp.toLocaleString()}
                      <span className="ml-1 text-xs font-medium text-muted-foreground">XP</span>
                    </p>
                  </Card>
                );
              })}
            </div>
          )}

          {me && !meInTop && (
            <Card className="flex items-center gap-3 border-2 border-secondary bg-secondary/5 p-3.5 sm:p-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-stat text-sm font-semibold text-secondary-foreground">
                {me.rank}
              </span>
              <Avatar className="size-11 shrink-0">
                <AvatarFallback className={cn("font-semibold", avatarTint(me.id))}>{me.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 truncate text-base font-semibold">
                  <span className="truncate">{me.name}</span>
                  <Badge variant="sindoor">You</Badge>
                </p>
              </div>
              <p className="shrink-0 font-stat text-base font-semibold">
                {me.xp.toLocaleString()}
                <span className="ml-1 text-xs font-medium text-muted-foreground">XP</span>
              </p>
            </Card>
          )}

          {/* Genuinely few real entries so far — an honest nudge instead
              of trailing off into blank space. */}
          {rows.length < 3 && (
            <Card className="flex flex-col items-center gap-2 border-dashed p-6 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-flag/10 text-flag-fg">
                <Sparkles className="size-5" />
              </span>
              <p className="text-sm font-semibold">Rankings are still filling up</p>
              <p className="max-w-xs text-sm text-muted-foreground">
                Only {rows.length} {rows.length === 1 ? "aspirant has" : "aspirants have"} scored so far. Play a
                set and claim an early spot.
              </p>
              <Button asChild size="sm" className="mt-1">
                <Link href="/app/categories">Start a quiz</Link>
              </Button>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
