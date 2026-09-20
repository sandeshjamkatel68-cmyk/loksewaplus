"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { useState } from "react";
import Link from "next/link";
import { Loader2, Sparkles, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLeaderboard, useLeaderboardPresence } from "@/lib/queries/leaderboard";
import { cn } from "@/lib/utils";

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
  const meInTop = me && rows.some((r) => r.id === me.id);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Rankings</h1>
        <Trophy className="size-6 text-flag-fg" />
      </div>

      {onlineIds.size > 0 && (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-correct opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-correct" />
          </span>
          {onlineIds.size} aspirant{onlineIds.size === 1 ? "" : "s"} online now
        </p>
      )}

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
          {/* Podium — adapts to however many real entries exist (1-3),
              rather than always reserving 3 grid slots and leaving
              phantom empty columns when fewer users have any XP yet. */}
          <Card className="flex items-end justify-center gap-5 bg-gradient-to-b from-ink to-ink/90 p-6 text-paper sm:gap-10 sm:p-8">
            {(top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3).map((entry) => {
              if (!entry) return null;
              const isFirst = entry.rank === 1;
              const medalRing =
                entry.rank === 1 ? "border-flag" : entry.rank === 2 ? "border-slate-300" : "border-amber-700";
              return (
                <div key={entry.id} className="flex min-w-0 max-w-24 flex-1 flex-col items-center gap-2.5 sm:max-w-32">
                  <div className="relative">
                    <Avatar className={cn("border-2", medalRing, isFirst ? "size-20 sm:size-24" : "size-14 sm:size-16")}>
                      <AvatarFallback className="bg-white/10 text-lg text-paper">{entry.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    {onlineIds.has(entry.id) && (
                      <span className="absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-ink bg-correct" />
                    )}
                  </div>
                  <Badge
                    className={cn("border-white/20 bg-transparent", isFirst ? "text-flag" : "text-paper")}
                  >
                    {entry.rank}
                  </Badge>
                  <p className="w-full truncate text-center text-base font-semibold">{entry.name}</p>
                  <p className="text-sm text-flag">{entry.xp.toLocaleString()} XP</p>
                </div>
              );
            })}
          </Card>

          <div className="space-y-2.5">
            {rest.map((entry) => (
              <Card
                key={entry.id}
                className={cn(
                  "flex items-center gap-3.5 p-4 transition-all hover:-translate-y-0.5 hover:shadow-md",
                  me?.id === entry.id && "border-2 border-secondary",
                )}
              >
                <span className="w-7 text-center text-base text-muted-foreground">{entry.rank}</span>
                <div className="relative">
                  <Avatar className="size-11">
                    <AvatarFallback>{entry.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  {onlineIds.has(entry.id) && (
                    <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-card bg-correct" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">{entry.name}</p>
                </div>
                <p className="text-base font-semibold">{entry.xp.toLocaleString()} XP</p>
              </Card>
            ))}

            {me && !meInTop && (
              <Card className="flex items-center gap-3.5 border-2 border-secondary p-4">
                <span className="w-7 text-center text-base font-semibold text-secondary-fg">{me.rank}</span>
                <div className="relative">
                  <Avatar className="size-11">
                    <AvatarFallback>{me.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  {onlineIds.has(me.id) && (
                    <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-card bg-correct" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold">{me.name}</p>
                  <Badge variant="sindoor" className="mt-0.5">You</Badge>
                </div>
                <p className="text-base font-semibold">{me.xp.toLocaleString()} XP</p>
              </Card>
            )}
          </div>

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
