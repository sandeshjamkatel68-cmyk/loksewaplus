"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Video } from "lucide-react";
import { Card } from "@/components/ui/card";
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

/** Shows nothing when there's no upcoming/live class. */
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

  return (
    <Link href="/app/live-classes">
      <Card className="flex items-center gap-3 p-3.5 sm:p-4">
        <Video className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            <span className={cn(language === "ne" && "lang-ne")}>{title}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {isLiveNow
              ? "Live now"
              : countdown ??
                new Date(nextClass.starts_at).toLocaleString(undefined, {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  hour: "numeric",
                  minute: "2-digit",
                })}
          </p>
        </div>
      </Card>
    </Link>
  );
}
