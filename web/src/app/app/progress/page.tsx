"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { useState } from "react";
import Link from "next/link";
import { BarChart3, ChevronRight, Flame, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentProfile } from "@/lib/queries/profile";
import { useAttemptHistory, useStudyConsistency } from "@/lib/queries/progress";
import { BadgeGrid } from "@/components/progress/badge-grid";
import { useT } from "@/lib/i18n/language-context";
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
  const { language } = useT();
  const periodDays = PERIODS.find((p) => p.value === period)?.days ?? 30;
  const { data, isLoading } = useStudyConsistency(periodDays);
  const { data: history, isLoading: historyLoading } = useAttemptHistory();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Progress</h1>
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
          <p className="font-stat text-3xl font-bold">{profile?.streak_days ?? 0}</p>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Current streak (days)</p>
        </Card>
        <Card className="p-5">
          <p className="font-stat flex items-center gap-1.5 text-3xl font-bold">
            <Flame className="size-6 text-flag-fg" /> {profile?.longest_streak_days ?? 0}
          </p>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Longest streak (days)</p>
        </Card>
        <Card className="p-5">
          <p className="font-stat text-3xl font-bold">{data?.activeDays ?? 0}</p>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Active days in this period
          </p>
        </Card>
      </div>

      <BadgeGrid />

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

      <Card className="p-5">
        <h3 className="font-headline text-base font-semibold">Your attempts</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Every set you&apos;ve completed — jump back into any result.
        </p>

        {historyLoading && (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading attempts...
          </div>
        )}

        {!historyLoading && (!history || history.length === 0) && (
          <EmptyState
            className="mt-4"
            icon={BarChart3}
            title="No attempts yet"
            hint="Your finished sets and scores will appear here."
            action={{ label: "Start a set", href: "/app/categories" }}
          />
        )}

        {history && history.length > 0 && (
          <div className="mt-4 max-h-[28rem] space-y-2 overflow-y-auto pr-1">
            {history.map((attempt) => {
              const qualified = (attempt.percentage ?? 0) >= 40;
              return (
                <Link key={attempt.id} href={`/app/result/${attempt.id}`}>
                  <div className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-muted/50">
                    <div className="min-w-0 flex-1">
                      <p className={cn("truncate text-sm font-medium", language === "ne" && "lang-ne")}>
                        {language === "ne" && attempt.titleNe ? attempt.titleNe : attempt.titleEn}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {attempt.submittedAt
                          ? new Date(attempt.submittedAt).toLocaleDateString(undefined, {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </p>
                    </div>
                    {attempt.status === "evaluated" ? (
                      <Badge variant={qualified ? "success" : "danger"}>
                        {attempt.score}/{attempt.maxScore} · {attempt.percentage ?? 0}%
                      </Badge>
                    ) : (
                      <Badge variant="warning">Awaiting grading</Badge>
                    )}
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
