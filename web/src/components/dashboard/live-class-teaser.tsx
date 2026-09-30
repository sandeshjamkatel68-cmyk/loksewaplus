"use client";

import Link from "next/link";
import { Radio, Video } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useNextLiveClass } from "@/lib/queries/live-classes";
import { useT } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

/** Shows nothing when there's no upcoming/live class — a dashboard
 *  teaser only earns its space when there's actually something to
 *  announce, same reasoning as ExamCountdownCard's own empty state. */
export function LiveClassTeaser() {
  const { language } = useT();
  const nextClass = useNextLiveClass();

  if (!nextClass) return null;

  const now = Date.now();
  const startMs = new Date(nextClass.starts_at).getTime();
  const isLiveNow = nextClass.status === "live" || (now >= startMs && now <= startMs + nextClass.duration_minutes * 60000);
  const title = language === "ne" ? nextClass.title_ne : nextClass.title_en;

  return (
    <Link href="/app/live-classes">
      <Card
        className={cn(
          "flex items-center gap-3 border-0 p-3.5 text-paper transition-transform hover:-translate-y-0.5 sm:p-4",
          isLiveNow ? "bg-wrong" : "bg-ink",
        )}
      >
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
          {isLiveNow ? <Radio className="size-5 animate-pulse" /> : <Video className="size-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {isLiveNow ? "Live now — " : "Upcoming live class — "}
            <span className={cn(language === "ne" && "lang-ne")}>{title}</span>
          </p>
          <p className="text-xs text-paper/70">
            {isLiveNow
              ? "Tap to join the call"
              : new Date(nextClass.starts_at).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
          </p>
        </div>
      </Card>
    </Link>
  );
}
