"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Video } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNextLiveClass } from "@/lib/queries/live-classes";
import { useT } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

function formatCountdown(ms: number) {
  const totalMinutes = Math.max(0, Math.round(ms / 60000));
  if (totalMinutes < 1) return "starting now";
  if (totalMinutes < 60) return `starts in ${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours < 24) return `starts in ${hours}h ${minutes}m`;
  return null; // too far out, falls back to the plain date/time below
}

/** Shows nothing when there's no upcoming/live class. Live classes get
 *  the same bg-ink/pulsing-dot/CTA treatment as the dashboard's Live
 *  Room banner, since a plain white card with no Join button and no
 *  visual urgency for an event that's live *right now* undersold it -
 *  a student could easily scroll past it without noticing. */
export function LiveClassTeaser() {
  const { language } = useT();
  const nextClass = useNextLiveClass();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  if (!nextClass) return null;

  const startMs = new Date(nextClass.starts_at).getTime();
  const isLiveNow = nextClass.status === "live" || (now >= startMs && now <= startMs + nextClass.duration_minutes * 60000);
  const title = language === "ne" ? nextClass.title_ne : nextClass.title_en;
  const countdown = !isLiveNow ? formatCountdown(startMs - now) : null;

  if (isLiveNow) {
    return (
      <Card className="flex items-center justify-between gap-3 border-ink bg-ink p-4 text-paper">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative flex size-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-secondary" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-paper/60">Live class</p>
            <p className={cn("truncate text-sm font-semibold", language === "ne" && "lang-ne")}>{title}</p>
          </div>
        </div>
        <Button asChild variant="inverted" size="sm" className="shrink-0">
          <Link href="/app/live-classes">Join now</Link>
        </Button>
      </Card>
    );
  }

  return (
    <Link href="/app/live-classes">
      <Card className="flex items-center gap-3 border-secondary/25 bg-secondary/5 p-3.5 transition-all hover:-translate-y-0.5 hover:border-secondary/50 hover:shadow-sm sm:p-4">
        <Video className="size-8 shrink-0 text-secondary-fg" strokeWidth={1.5} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            <span className={cn(language === "ne" && "lang-ne")}>{title}</span>
          </p>
          <p className="truncate text-xs font-medium text-secondary-fg">
            {countdown ??
              new Date(nextClass.starts_at).toLocaleString(undefined, {
                weekday: "short",
                day: "numeric",
                month: "short",
                hour: "numeric",
                minute: "2-digit",
              })}
          </p>
        </div>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </Card>
    </Link>
  );
}
