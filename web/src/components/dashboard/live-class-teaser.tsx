"use client";

import Link from "next/link";
import { Video } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useNextLiveClass } from "@/lib/queries/live-classes";
import { useT } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

/** Shows nothing when there's no upcoming/live class. */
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
      <Card className="flex items-center gap-3 p-3.5 sm:p-4">
        <Video className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            <span className={cn(language === "ne" && "lang-ne")}>{title}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {isLiveNow
              ? "Live now"
              : new Date(nextClass.starts_at).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
          </p>
        </div>
      </Card>
    </Link>
  );
}
