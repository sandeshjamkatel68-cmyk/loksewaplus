"use client";

import { useState } from "react";
import { Flame, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentProfile } from "@/lib/queries/profile";
import { useStudyConsistency } from "@/lib/queries/progress";
import { cn } from "@/lib/utils";

const levelClass = ["bg-muted", "bg-ink/20", "bg-ink/40", "bg-ink/70", "bg-ink"];

const PERIODS = [
  { value: "7", label: "7 days", days: 7 },
  { value: "30", label: "30 days", days: 30 },
  { value: "90", label: "3 months", days: 90 },
  { value: "365", label: "All time", days: 365 },
];

export default function ProgressPage() {
  const [period, setPeriod] = useState("30");
  const { profile } = useCurrentProfile();
  const periodDays = PERIODS.find((p) => p.value === period)?.days ?? 30;
  const { data, isLoading } = useStudyConsistency(periodDays);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-2xl font-semibold sm:text-3xl">प्रगति विवरण</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your real study activity, day by day</p>
      </div>

      <Tabs value={period} onValueChange={setPeriod}>
        <TabsList>
          {PERIODS.map((p) => (
            <TabsTrigger key={p.value} value={p.value}>{p.label}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="font-data text-3xl font-bold">{profile?.streak_days ?? 0}</p>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Current streak (days)</p>
        </Card>
        <Card className="p-5">
          <p className="flex items-center gap-1.5 font-data text-3xl font-bold">
            <Flame className="size-6 text-flag" /> {profile?.longest_streak_days ?? 0}
          </p>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Longest streak (days)</p>
        </Card>
        <Card className="p-5">
          <p className="font-data text-3xl font-bold">{data?.activeDays ?? 0}</p>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Active days in this period
          </p>
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="font-headline text-base font-semibold">Study Consistency (अध्ययन निरन्तरता)</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Each square is one day. Darker means more exams attempted that day.
        </p>

        {isLoading && (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading activity...
          </div>
        )}

        {!isLoading && data && (
          <>
            <div
              className="mt-5 grid grid-flow-col gap-1.5 overflow-x-auto pb-2"
              style={{ gridTemplateRows: "repeat(7, minmax(0, 1fr))" }}
            >
              {data.days.map((day) => (
                <span
                  key={day.date}
                  title={`${day.date}: ${day.count} exam${day.count === 1 ? "" : "s"}`}
                  className={cn("size-3.5 shrink-0 rounded-sm sm:size-4", levelClass[day.level])}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center justify-end gap-1 text-xs text-muted-foreground">
              Less
              {levelClass.map((c) => (
                <span key={c} className={cn("size-3 rounded-sm", c)} />
              ))}
              More
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
