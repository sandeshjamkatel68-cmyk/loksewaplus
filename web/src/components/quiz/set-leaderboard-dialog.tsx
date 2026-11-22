"use client";

import { Trophy, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useSetLeaderboard } from "@/lib/queries/quiz";
import { cn } from "@/lib/utils";

/** Per-set rank, shown from the result page - distinct from the global
 *  XP leaderboard: this ranks every attempt on this one set, so a
 *  student can see exactly where they stand against everyone else who
 *  played it. */
export function SetLeaderboardDialog({ setId }: { setId: string }) {
  const { data, isLoading } = useSetLeaderboard(setId);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outlined" size="lg">
          <Trophy className="size-4" /> Rank for this set
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Set leaderboard</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading rank...
          </div>
        ) : !data || data.rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No ranked attempts on this set yet - be the first.
          </p>
        ) : (
          <div className="space-y-1.5">
            {data.rows.map((r) => (
              <div
                key={r.userId}
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-3 py-2 text-sm",
                  r.isMe ? "border-flag bg-flag/10 font-semibold" : "border-border",
                )}
              >
                <span className="w-6 shrink-0 text-center font-data text-muted-foreground">{r.rank}</span>
                <span className="flex-1 truncate">{r.isMe ? `${r.name} (you)` : r.name}</span>
                <span className="font-data text-xs text-muted-foreground">
                  {r.score}/{r.maxScore}
                </span>
                <span className="font-data font-semibold">{r.percentage}%</span>
              </div>
            ))}
            {data.me && data.me.rank > data.rows.length && (
              <div className="flex items-center gap-3 rounded-lg border border-flag bg-flag/10 px-3 py-2 text-sm font-semibold">
                <span className="w-6 shrink-0 text-center font-data text-muted-foreground">{data.me.rank}</span>
                <span className="flex-1 truncate">{data.me.name} (you)</span>
                <span className="font-data text-xs text-muted-foreground">
                  {data.me.score}/{data.me.maxScore}
                </span>
                <span className="font-data font-semibold">{data.me.percentage}%</span>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
