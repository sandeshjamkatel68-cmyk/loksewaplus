"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Crown, Flame, Loader2, Medal, Sparkles, Target, TrendingUp, Trophy, Users } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  useLeaderboard,
  useLeaderboardPresence,
  type LeaderboardPeriod,
  type LeaderboardRow,
} from "@/lib/queries/leaderboard";
import { useCategories } from "@/lib/queries/taxonomy";
import { BS_MONTH_NAMES_EN, convertGregorianToBs } from "@/lib/calendar/convert";
import { avatarTint } from "@/lib/anon-name";
import { cn } from "@/lib/utils";

const PERIODS: { value: LeaderboardPeriod; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "all", label: "All time" },
];

const EMPTY_TITLE: Record<LeaderboardPeriod, string> = {
  today: "No XP earned today yet",
  week: "No XP earned this week yet",
  month: "No XP earned this month yet",
  all: "No one has earned XP yet",
};

const PODIUM = {
  1: { height: "h-32 sm:h-44", ring: "ring-flag", block: "from-flag/95 to-flag/50", text: "text-ink" },
  2: { height: "h-24 sm:h-32", ring: "ring-slate-300", block: "from-slate-200/95 to-slate-400/40", text: "text-ink" },
  3: { height: "h-20 sm:h-24", ring: "ring-amber-600", block: "from-amber-600/95 to-amber-700/40", text: "text-paper" },
} as const;

function PodiumSpot({ entry, online }: { entry: LeaderboardRow; online: boolean }) {
  const place = (entry.rank === 1 || entry.rank === 2 ? entry.rank : 3) as 1 | 2 | 3;
  const style = PODIUM[place];
  const first = place === 1;

  return (
    <div className="flex min-w-0 flex-1 basis-0 flex-col items-center">
      <div className="relative mb-2">
        {first && <Crown className="absolute -top-7 left-1/2 size-8 -translate-x-1/2 text-flag drop-shadow" />}
        <Avatar
          className={cn(
            "ring-4 ring-offset-2 ring-offset-ink",
            style.ring,
            first ? "size-20 sm:size-28" : "size-14 sm:size-20",
          )}
        >
          <AvatarFallback className={cn("bg-paper font-semibold text-ink", first ? "text-2xl sm:text-3xl" : "text-lg sm:text-2xl")}>
            {entry.name.charAt(0)}
          </AvatarFallback>
        </Avatar>
        {online && <span className="absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-ink bg-correct" />}
      </div>
      <p className="line-clamp-2 w-full break-words px-1 text-center text-sm font-semibold leading-tight sm:text-lg">
        {entry.name}
      </p>
      <p className="mb-2 text-xs font-medium text-flag sm:text-base">{entry.xp.toLocaleString()} XP</p>
      <div
        className={cn(
          "flex w-full items-start justify-center rounded-t-2xl bg-gradient-to-b pt-2 shadow-inner",
          style.height,
          style.block,
        )}
      >
        <span className={cn("font-stat text-3xl font-bold sm:text-5xl", style.text)}>{entry.rank}</span>
      </div>
    </div>
  );
}

function RankRow({
  entry,
  isMe,
  online,
  topXp,
}: {
  entry: LeaderboardRow;
  isMe: boolean;
  online: boolean;
  topXp: number;
}) {
  return (
    <Card
      className={cn(
        "flex items-center gap-3 p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-md sm:gap-4 sm:p-4",
        isMe && "border-2 border-secondary bg-secondary/5",
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-stat text-sm font-semibold text-muted-foreground">
        {entry.rank}
      </span>
      <div className="relative shrink-0">
        <Avatar className="size-11 sm:size-12">
          <AvatarFallback className={cn("font-semibold", avatarTint(entry.id))}>{entry.name.charAt(0)}</AvatarFallback>
        </Avatar>
        {online && <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-card bg-correct" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-base font-semibold">
          <span className="truncate">{entry.name}</span>
          {isMe && <Badge variant="sindoor">You</Badge>}
        </p>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-gradient-to-r from-secondary to-secondary/60"
            style={{ width: `${Math.max(4, Math.round((entry.xp / topXp) * 100))}%` }}
          />
        </div>
      </div>
      <p className="shrink-0 text-right font-stat text-lg font-semibold">
        {entry.xp.toLocaleString()}
        <span className="ml-1 text-xs font-medium text-muted-foreground">XP</span>
      </p>
    </Card>
  );
}

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<LeaderboardPeriod>("all");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const { data, isLoading, isError } = useLeaderboard(period, categoryId);
  const { data: categories } = useCategories();
  const onlineIds = useLeaderboardPresence();

  const rows = data?.rows ?? [];
  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3);
  const me = data?.me;
  const meIndex = me ? rows.findIndex((r) => r.id === me.id) : -1;
  const meInTop = meIndex >= 0;
  const topXp = rows[0]?.xp || 1;
  const aboveMe = me ? [...rows].reverse().find((r) => r.xp > me.xp) : undefined;
  const gapToNext = me && aboveMe ? aboveMe.xp - me.xp : null;
  const categoryName = categories?.find((c) => c.id === categoryId)?.name_en;

  const windowNote = useMemo(() => {
    const now = new Date();
    const bs = convertGregorianToBs(now.getFullYear(), now.getMonth() + 1, now.getDate()).bs;
    if (period === "today") return "Resets every day at midnight, Nepal time";
    if (period === "week") return "Counting from Sunday, Nepal time";
    if (period === "month") return `Counting from 1 ${BS_MONTH_NAMES_EN[bs.month - 1]} ${bs.year}`;
    return "Everything you've earned since joining";
  }, [period]);

  const standing = (
    <>
    {me ? (
      <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-secondary to-ink p-5 text-white">
        <div className="pointer-events-none absolute -right-8 -top-8 size-36 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <div className="relative flex items-center gap-4">
          <div className="flex size-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
            <span className="text-[10px] font-medium uppercase tracking-wider text-white/70">Your rank</span>
            <span className="font-stat text-3xl font-bold leading-none">{me.rank}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-white/70">Your standing</p>
            <p className="font-stat text-2xl font-bold">{me.xp.toLocaleString()} XP</p>
            {gapToNext !== null && gapToNext > 0 ? (
              <p className="mt-1 flex items-center gap-1 text-xs text-white/80">
                <TrendingUp className="size-3.5 shrink-0" /> {gapToNext.toLocaleString()} XP to pass the next rank
              </p>
            ) : me.rank === 1 ? (
              <p className="mt-1 flex items-center gap-1 text-xs text-white/80">
                <Crown className="size-3.5 shrink-0" /> You&apos;re leading the pack
              </p>
            ) : null}
          </div>
        </div>
        <Button asChild size="sm" className="relative mt-4 w-full bg-white text-ink hover:bg-white/90">
          <Link href="/app/categories">Earn more XP</Link>
        </Button>
      </Card>
    ) : (
      <Card className="space-y-3 border-dashed p-5 text-center">
        <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-secondary/10 text-secondary-fg">
          <Target className="size-5" />
        </span>
        <p className="font-semibold">You&apos;re not on the board yet</p>
        <p className="text-sm text-muted-foreground">
          {period === "all"
            ? "Finish a set to earn your first XP and appear here."
            : "Finish a set in this window to appear here."}
        </p>
        <Button asChild size="sm">
          <Link href="/app/categories">Start a quiz</Link>
        </Button>
      </Card>
    )}
    </>
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-flag/15 text-flag-fg">
            <Trophy className="size-6" />
          </span>
          <div>
            <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Rankings</h1>
            <p className="text-sm text-muted-foreground">
              {categoryName ? `Top aspirants in ${categoryName}` : "The most dedicated aspirants, ranked by XP"}
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Ranking period"
          className="flex w-full gap-1 overflow-x-auto rounded-full border border-border bg-card p-1 shadow-sm sm:w-auto"
        >
          {PERIODS.map((p) => (
            <button
              key={p.value}
              role="tab"
              aria-selected={period === p.value}
              onClick={() => setPeriod(p.value)}
              className={cn(
                "flex-1 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors sm:flex-none",
                period === p.value ? "bg-ink text-paper shadow" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category filter */}
      {categories && categories.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: null as string | null, name_en: "All exams" }, ...categories].map((c) => (
            <button
              key={c.id ?? "all"}
              onClick={() => setCategoryId(c.id)}
              aria-pressed={categoryId === c.id}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                categoryId === c.id
                  ? "border-secondary bg-secondary text-secondary-foreground"
                  : "border-border bg-card text-foreground hover:border-secondary/40 hover:bg-muted",
              )}
            >
              {c.name_en}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span>{windowNote}</span>
        {onlineIds.size > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-correct opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-correct" />
            </span>
            {onlineIds.size} aspirant{onlineIds.size === 1 ? "" : "s"} online now
          </span>
        )}
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading rankings...
        </div>
      )}

      {isError && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          Couldn&apos;t load the rankings. Please try again in a moment.
        </Card>
      )}

      {!isLoading && !isError && rows.length === 0 && (
        <EmptyState
          icon={Trophy}
          title={EMPTY_TITLE[period]}
          hint="Finish a set to claim the top spot."
          action={{ label: "Start practicing", href: "/app/categories" }}
        />
      )}

      {!isLoading && !isError && rows.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
          {/* Main column */}
          <div className="min-w-0 space-y-5">
            <div className="lg:hidden">{standing}</div>

            <Card className="relative overflow-hidden border-0 bg-gradient-to-b from-ink via-ink to-[#1b2b47] px-4 pb-0 pt-12 text-paper sm:px-10">
              <div className="pointer-events-none absolute left-1/2 top-0 size-72 -translate-x-1/2 rounded-full bg-flag/20 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -left-10 bottom-10 size-40 rounded-full bg-secondary/30 blur-3xl" aria-hidden="true" />
              <div className="relative mx-auto flex max-w-xl items-end justify-center gap-2 sm:gap-5">
                {(top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3).map((entry) => (
                  <PodiumSpot key={entry.id} entry={entry} online={onlineIds.has(entry.id)} />
                ))}
              </div>
            </Card>

            {rest.length > 0 && (
              <div key={`${period}-${categoryId}`} className="stagger space-y-2.5">
                {rest.map((entry) => (
                  <RankRow
                    key={entry.id}
                    entry={entry}
                    isMe={me?.id === entry.id}
                    online={onlineIds.has(entry.id)}
                    topXp={topXp}
                  />
                ))}
              </div>
            )}

            {me && !meInTop && <RankRow entry={me} isMe online={onlineIds.has(me.id)} topXp={topXp} />}

            {rows.length < 3 && (
              <Card className="flex flex-col items-center gap-2 border-dashed p-6 text-center">
                <span className="flex size-11 items-center justify-center rounded-full bg-flag/10 text-flag-fg">
                  <Sparkles className="size-5" />
                </span>
                <p className="text-sm font-semibold">Rankings are still filling up</p>
                <p className="max-w-xs text-sm text-muted-foreground">
                  Only {rows.length} {rows.length === 1 ? "aspirant has" : "aspirants have"} scored here so far. Play
                  a set and claim an early spot.
                </p>
                <Button asChild size="sm" className="mt-1">
                  <Link href="/app/categories">Start a quiz</Link>
                </Button>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <div className="hidden lg:block">{standing}</div>

            <div className="grid grid-cols-3 gap-3 lg:grid-cols-1 xl:grid-cols-3">
              {[
                { icon: Users, label: "Ranked", value: rows.length >= 50 ? "50+" : String(rows.length), tint: "bg-secondary/10 text-secondary-fg" },
                { icon: Medal, label: "Top score", value: rows[0].xp.toLocaleString(), tint: "bg-flag/15 text-flag-fg" },
                { icon: Flame, label: "Online", value: String(onlineIds.size), tint: "bg-correct/10 text-correct-fg" },
              ].map(({ icon: Icon, label, value, tint }) => (
                <Card key={label} className="flex flex-col items-center gap-1 p-3 text-center lg:flex-row lg:gap-3 lg:text-left xl:flex-col xl:gap-1 xl:text-center">
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", tint)}>
                    <Icon className="size-4.5 size-[18px]" />
                  </span>
                  <div>
                    <p className="font-stat text-lg font-bold leading-tight">{value}</p>
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </div>
                </Card>
              ))}
            </div>

            <Card className="space-y-2.5 p-5">
              <p className="font-headline text-base font-semibold">How to climb</p>
              {[
                "Finish a set for the first time to earn XP.",
                "Repeat attempts don't add XP, so try new sets.",
                "Rushing through won't count — take your time.",
              ].map((tip) => (
                <p key={tip} className="flex gap-2 text-sm text-muted-foreground">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-secondary" />
                  {tip}
                </p>
              ))}
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
