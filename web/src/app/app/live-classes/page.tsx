"use client";

import { useEffect, useState } from "react";
import { Calendar, ExternalLink, PlayCircle, Radio, Video } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useT } from "@/lib/i18n/language-context";
import { useLiveClasses, useRecordLiveClassJoin, type LiveClass } from "@/lib/queries/live-classes";
import { cn } from "@/lib/utils";

function timeUntil(iso: string, now: number) {
  const diff = new Date(iso).getTime() - now;
  if (diff <= 0) return null;
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `in ${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `in ${hrs}h ${mins % 60}m`;
  const days = Math.floor(hrs / 24);
  return `in ${days}d`;
}

function ClassCard({ liveClass, now, language }: { liveClass: LiveClass; now: number; language: "en" | "ne" }) {
  const recordJoin = useRecordLiveClassJoin();
  const startMs = new Date(liveClass.starts_at).getTime();
  const endMs = startMs + liveClass.duration_minutes * 60000;
  // A class can be clicked into 10 minutes before it starts (Meet lets
  // the host and early joiners into the waiting room by then anyway),
  // through to its scheduled end — matches how joining a real Meet
  // call actually works, not an arbitrary app-only window.
  const canJoin = liveClass.status === "live" || (now >= startMs - 10 * 60000 && now <= endMs);
  const isLiveNow = liveClass.status === "live" || (now >= startMs && now <= endMs);
  const isPast = now > endMs || liveClass.status === "ended";
  const until = !isPast && !isLiveNow ? timeUntil(liveClass.starts_at, now) : null;

  const title = language === "ne" ? liveClass.title_ne : liveClass.title_en;
  const description = language === "ne" ? liveClass.description_ne : liveClass.description_en;

  return (
    <Card className={cn("p-4", isLiveNow && "border-wrong/40")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            {isLiveNow && (
              <Badge variant="danger" className="flex items-center gap-1">
                <Radio className="size-3 animate-pulse" /> Live now
              </Badge>
            )}
            {until && <Badge variant="outline">{until}</Badge>}
            {liveClass.access === "premium" && <Badge variant="warning">Premium</Badge>}
            {liveClass.categories && <Badge variant="outline">{liveClass.categories.name_en}</Badge>}
          </div>
          <p className={cn("font-headline font-semibold", language === "ne" && "lang-ne")}>{title}</p>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="size-3.5" />
            {new Date(liveClass.starts_at).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
            {" · "}
            {liveClass.duration_minutes} min
            {liveClass.instructor && ` · ${liveClass.instructor}`}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {liveClass.join_url && canJoin && (
          <Button asChild size="sm" onClick={() => recordJoin.mutate(liveClass.id)}>
            <a href={liveClass.join_url} target="_blank" rel="noreferrer">
              <Video className="size-4" /> Join Live Class
            </a>
          </Button>
        )}
        {liveClass.join_url && !canJoin && !isPast && (
          <Button size="sm" variant="outlined" disabled>
            <Video className="size-4" /> Opens 10 min before start
          </Button>
        )}
        {isPast && liveClass.recording_url && (
          <Button asChild size="sm" variant="outlined">
            <a href={liveClass.recording_url} target="_blank" rel="noreferrer">
              <PlayCircle className="size-4" /> Watch recording
            </a>
          </Button>
        )}
        {isPast && !liveClass.recording_url && (
          <Badge variant="outline">Class ended</Badge>
        )}
      </div>
    </Card>
  );
}

export default function LiveClassesPage() {
  const { language } = useT();
  const { data: liveClasses, isLoading } = useLiveClasses();
  const [now, setNow] = useState(() => Date.now());

  // Ticks every 30s so the countdown and the "Join" button's 10-minute
  // window update live without a manual refresh.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const upcoming = (liveClasses ?? []).filter((c) => {
    const end = new Date(c.starts_at).getTime() + c.duration_minutes * 60000;
    return end >= now;
  });
  const past = (liveClasses ?? []).filter((c) => {
    const end = new Date(c.starts_at).getTime() + c.duration_minutes * 60000;
    return end < now;
  });

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Live Classes</h1>
        <p className="text-sm text-muted-foreground">
          Real Google Meet sessions — tap Join and it opens the actual live call in a new tab.
        </p>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <ExternalLink className="size-4 animate-pulse" /> Loading live classes...
        </div>
      )}

      {!isLoading && upcoming.length === 0 && past.length === 0 && (
        <EmptyState icon={Video} title="No live classes scheduled" hint="Check back later — announcements will show up here when one's scheduled." />
      )}

      {upcoming.length > 0 && (
        <div className="space-y-3">
          {upcoming.map((c) => (
            <ClassCard key={c.id} liveClass={c} now={now} language={language} />
          ))}
        </div>
      )}

      {past.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold text-muted-foreground">Recently ended</p>
          <div className="space-y-3">
            {past.map((c) => (
              <ClassCard key={c.id} liveClass={c} now={now} language={language} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
