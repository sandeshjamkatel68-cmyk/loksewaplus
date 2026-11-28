"use client";

import Link from "next/link";
import { Loader2, Radio, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { useRoomsList } from "@/lib/queries/rooms";

export default function RoomsPage() {
  const { data: rooms, isLoading } = useRoomsList();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Live Contests</h1>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading contests...
        </div>
      )}

      {!isLoading && rooms && rooms.length === 0 && (
        <EmptyState
          icon={Radio}
          title="No live contests right now"
          hint="Live contests are timed quizzes everyone plays together. When one is scheduled or live, it shows up here and on your dashboard."
          action={{ label: "Practice meanwhile", href: "/app/categories" }}
        />
      )}

      <div className="space-y-3">
        {rooms?.map((r) => (
          <Card key={r.id} className="flex flex-wrap items-center gap-3 p-4 sm:gap-4">
            <span className={`flex size-11 items-center justify-center rounded-full ${r.status === "live" ? "bg-secondary/10 text-secondary-fg" : "bg-muted text-muted-foreground"}`}>
              <Radio className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{r.title_en}</p>
              {r.status === "live" ? (
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Users className="size-3.5" /> Live now
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">Scheduled</p>
              )}
            </div>
            {r.status === "live" ? <Badge variant="sindoor">LIVE</Badge> : <Badge variant="outline">SOON</Badge>}
            <Button asChild size="sm">
              <Link href={`/app/rooms/${r.id}`}>{r.status === "live" ? "Join" : "View"}</Link>
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
