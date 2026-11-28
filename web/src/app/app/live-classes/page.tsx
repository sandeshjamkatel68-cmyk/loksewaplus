"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CalendarPlus, Lock, Search, Users, Video } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/empty-state";
import { useT } from "@/lib/i18n/language-context";
import { useCategories } from "@/lib/queries/taxonomy";
import { useCurrentProfile } from "@/lib/queries/profile";
import { useLiveClasses, useLiveClassJoinCounts, useRecordLiveClassJoin, type LiveClass } from "@/lib/queries/live-classes";
import { buildIcsDataUrl } from "@/lib/ics-event";
import { cn } from "@/lib/utils";

const ANY_CATEGORY = "__any__";

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function ClassRow({
  liveClass,
  now,
  language,
  joinCount,
}: {
  liveClass: LiveClass;
  now: number;
  language: "en" | "ne";
  joinCount: number | undefined;
}) {
  const recordJoin = useRecordLiveClassJoin();
  const { profile } = useCurrentProfile();
  const locked = liveClass.access === "premium" && !profile?.is_premium;
  const startMs = new Date(liveClass.starts_at).getTime();
  const endMs = startMs + liveClass.duration_minutes * 60000;
  const canJoin = liveClass.status === "live" || (now >= startMs - 10 * 60000 && now <= endMs);
  const isLiveNow = liveClass.status === "live" || (now >= startMs && now <= endMs);
  // status === "live" always wins, even past its scheduled end time -
  // an admin who forgot to end a session shouldn't make the row show
  // "Join now" and "Ended" at once.
  const isPast = !isLiveNow && (now > endMs || liveClass.status === "ended");
  const isUpcoming = !isLiveNow && !isPast;

  const title = language === "ne" ? liveClass.title_ne : liveClass.title_en;

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3 last:border-0 sm:flex-nowrap sm:gap-4">
      <div className="w-16 shrink-0 font-data text-xs text-muted-foreground sm:w-20">
        <p>{dateLabel(liveClass.starts_at)}</p>
        <p>{timeLabel(liveClass.starts_at)}</p>
      </div>

      <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
        {liveClass.thumbnail_url ? (
          <Image src={liveClass.thumbnail_url} alt="" fill sizes="44px" className="object-cover" unoptimized />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <Video className="size-4" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className={cn("flex items-center gap-1.5 truncate text-sm font-medium", language === "ne" && "lang-ne")}>
          {title}
          {liveClass.access === "premium" && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-flag/15 px-1.5 py-0.5 text-[10px] font-semibold text-flag-fg">
              <Lock className="size-2.5" /> Premium
            </span>
          )}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {liveClass.instructor || "Loksewa Plus"}
          {liveClass.categories && ` · ${liveClass.categories.name_en}`}
          {" · "}
          {liveClass.duration_minutes} min
          {!!joinCount && (
            <>
              {" · "}
              <span className="inline-flex items-center gap-0.5">
                <Users className="size-3" /> {joinCount} joined
              </span>
            </>
          )}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isUpcoming && (
          <Button size="sm" variant="ghost" asChild title="Add to calendar">
            <a
              href={buildIcsDataUrl({
                title,
                description: liveClass.join_url ?? undefined,
                startsAt: liveClass.starts_at,
                durationMinutes: liveClass.duration_minutes,
                url: liveClass.join_url,
              })}
              download={`${title}.ics`}
            >
              <CalendarPlus className="size-4" />
            </a>
          </Button>
        )}
        {locked && (isLiveNow || canJoin) && liveClass.join_url && (
          <Button size="sm" variant="outlined" disabled title="Premium subscriptions aren't open yet - check back soon.">
            <Lock className="size-3.5" /> Premium
          </Button>
        )}
        {!locked && isLiveNow && liveClass.join_url && (
          <Button size="sm" onClick={() => recordJoin.mutate(liveClass.id)} asChild>
            <a href={liveClass.join_url} target="_blank" rel="noreferrer">Join now</a>
          </Button>
        )}
        {!locked && !isLiveNow && canJoin && liveClass.join_url && (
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
  const { data: categories } = useCategories();
  const [now, setNow] = useState(() => Date.now());
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(ANY_CATEGORY);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const filtered = useMemo(() => {
    if (!liveClasses) return [];
    const q = search.trim().toLowerCase();
    return liveClasses.filter((c) => {
      if (categoryId !== ANY_CATEGORY && c.category_id !== categoryId) return false;
      if (!q) return true;
      return (
        c.title_en.toLowerCase().includes(q) ||
        c.title_ne.toLowerCase().includes(q) ||
        (c.instructor ?? "").toLowerCase().includes(q)
      );
    });
  }, [liveClasses, search, categoryId]);

  const joinCounts = useLiveClassJoinCounts(filtered.map((c) => c.id));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Live Classes</h1>
        <Link href="/app/live-classes/recordings" className="text-sm font-medium text-secondary-fg hover:underline">
          Recordings
        </Link>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by title or instructor/channel..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={categoryId} onValueChange={setCategoryId}>
          <SelectTrigger className="sm:w-48"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY_CATEGORY}>All categories</SelectItem>
            {categories?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name_en}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading && <p className="py-10 text-center text-sm text-muted-foreground">Loading...</p>}

      {!isLoading && (!liveClasses || liveClasses.length === 0) && (
        <EmptyState icon={Video} title="No live classes scheduled" hint="Check back later." />
      )}

      {!isLoading && liveClasses && liveClasses.length > 0 && filtered.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">No classes match your search.</p>
      )}

      {filtered.length > 0 && (
        <Card className="p-0">
          {filtered.map((c) => (
            <ClassRow key={c.id} liveClass={c} now={now} language={language} joinCount={joinCounts.data?.get(c.id)} />
          ))}
        </Card>
      )}
    </div>
  );
}
