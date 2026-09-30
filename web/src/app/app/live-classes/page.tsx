"use client";

import { useEffect, useState } from "react";
import { Video } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useT } from "@/lib/i18n/language-context";
import { useLiveClasses, useRecordLiveClassJoin, type LiveClass } from "@/lib/queries/live-classes";
import { cn } from "@/lib/utils";

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function ClassRow({ liveClass, now, language }: { liveClass: LiveClass; now: number; language: "en" | "ne" }) {
  const recordJoin = useRecordLiveClassJoin();
  const startMs = new Date(liveClass.starts_at).getTime();
  const endMs = startMs + liveClass.duration_minutes * 60000;
  const canJoin = liveClass.status === "live" || (now >= startMs - 10 * 60000 && now <= endMs);
  const isLiveNow = liveClass.status === "live" || (now >= startMs && now <= endMs);
  const isPast = now > endMs || liveClass.status === "ended";

  const title = language === "ne" ? liveClass.title_ne : liveClass.title_en;

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3 last:border-0 sm:flex-nowrap sm:gap-4">
      <div className="w-16 shrink-0 font-data text-xs text-muted-foreground sm:w-20">
        <p>{dateLabel(liveClass.starts_at)}</p>
        <p>{timeLabel(liveClass.starts_at)}</p>
      </div>

      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm font-medium", language === "ne" && "lang-ne")}>{title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {liveClass.instructor || "Loksewa Plus"}
          {liveClass.categories && ` · ${liveClass.categories.name_en}`}
          {" · "}
          {liveClass.duration_minutes} min
        </p>
      </div>

      <div className="shrink-0">
        {isLiveNow && liveClass.join_url && (
          <Button size="sm" onClick={() => recordJoin.mutate(liveClass.id)} asChild>
            <a href={liveClass.join_url} target="_blank" rel="noreferrer">Join now</a>
          </Button>
        )}
        {!isLiveNow && canJoin && liveClass.join_url && (
          <Button size="sm" variant="outlined" onClick={() => recordJoin.mutate(liveClass.id)} asChild>
            <a href={liveClass.join_url} target="_blank" rel="noreferrer">Join</a>
          </Button>
        )}
        {!isLiveNow && !canJoin && !isPast && (
          <span className="text-xs text-muted-foreground">Not started</span>
        )}
        {isPast && liveClass.recording_url && (
          <Button size="sm" variant="outlined" asChild>
            <a href={liveClass.recording_url} target="_blank" rel="noreferrer">Recording</a>
          </Button>
        )}
        {isPast && !liveClass.recording_url && (
          <span className="text-xs text-muted-foreground">Ended</span>
        )}
      </div>
    </div>
  );
}

export default function LiveClassesPage() {
  const { language } = useT();
  const { data: liveClasses, isLoading } = useLiveClasses();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Live Classes</h1>

      {isLoading && <p className="py-10 text-center text-sm text-muted-foreground">Loading...</p>}

      {!isLoading && (!liveClasses || liveClasses.length === 0) && (
        <EmptyState icon={Video} title="No live classes scheduled" hint="Check back later." />
      )}

      {!isLoading && liveClasses && liveClasses.length > 0 && (
        <Card className="p-0">
          {liveClasses.map((c) => (
            <ClassRow key={c.id} liveClass={c} now={now} language={language} />
          ))}
        </Card>
      )}
    </div>
  );
}
