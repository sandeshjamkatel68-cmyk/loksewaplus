"use client";

import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, Video } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useT } from "@/lib/i18n/language-context";
import { useLiveClassRecordings } from "@/lib/queries/live-classes";
import { cn } from "@/lib/utils";

export default function LiveClassRecordingsPage() {
  const { language } = useT();
  const { data: recordings, isLoading } = useLiveClassRecordings();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <Link href="/app/live-classes" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" /> Back to live classes
        </Link>
        <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Recordings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Missed a session? Watch the recording any time.</p>
      </div>

      {isLoading && <p className="py-10 text-center text-sm text-muted-foreground">Loading...</p>}

      {!isLoading && (!recordings || recordings.length === 0) && (
        <EmptyState icon={Video} title="No recordings yet" hint="Recordings appear here once a class ends." />
      )}

      {recordings && recordings.length > 0 && (
        <Card className="p-0">
          {recordings.map((c) => {
            const title = language === "ne" ? c.title_ne : c.title_en;
            return (
              <div key={c.id} className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3 last:border-0 sm:flex-nowrap">
                <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {c.thumbnail_url ? (
                    <Image src={c.thumbnail_url} alt="" fill sizes="44px" className="object-cover" unoptimized />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                      <Video className="size-4" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate text-sm font-medium", language === "ne" && "lang-ne")}>{title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {c.instructor || "Loksewa Plus"}
                    {c.categories && ` · ${c.categories.name_en}`}
                    {" · "}
                    {new Date(c.starts_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <Button size="sm" variant="outlined" asChild className="shrink-0">
                  <a href={c.recording_url!} target="_blank" rel="noreferrer">Watch</a>
                </Button>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
