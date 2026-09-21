"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Bookmark,
  ClipboardList,
  FileLock2,
  FileStack,
  Flame,
  GraduationCap,
  HelpCircle,
  Landmark,
  Loader2,
  Map,
  Newspaper,
  Radio,
  Shield,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/dashboard/stat-card";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

// recharts is heavy; load it only once the dashboard has data to plot.
const PerformanceChart = dynamic(
  () => import("@/components/dashboard/performance-chart").then((m) => m.PerformanceChart),
  { ssr: false, loading: () => <Skeleton className="h-56 w-full" /> },
);
import { useT } from "@/lib/i18n/language-context";
import { useCurrentProfile } from "@/lib/queries/profile";
import { useCategories } from "@/lib/queries/taxonomy";
import { CategoryPreferencesDialog } from "@/components/dashboard/category-preferences-dialog";
import { NamePromptDialog, shouldAskForName } from "@/components/dashboard/name-prompt-dialog";
import { useRoomsList } from "@/lib/queries/rooms";
import { useStartMistakePractice } from "@/lib/queries/mistakes";
import { useTodaysDailyQuiz } from "@/lib/queries/daily-quiz";
import { useMarkNoticeRead, useUnreadNotices } from "@/lib/queries/notices";
import { DateConverterCard } from "@/components/dashboard/date-converter-card";
import { useBadgeStats, BADGE_DEFS, currentTier } from "@/lib/badges";
import { ExamCountdownCard } from "@/components/dashboard/exam-countdown-card";
import { convertGregorianToBs, formatBs, formatWeekday } from "@/lib/calendar/convert";
import {
  useContinueAttempt,
  useDashboardStats,
  useMistakeBankSummary,
  useRecentPerformance,
} from "@/lib/queries/dashboard";

function formatStartsIn(scheduledAt: string): string {
  const diffMs = new Date(scheduledAt).getTime() - Date.now();
  if (diffMs <= 0) return "starting soon";
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 60) return `starts in ${minutes} min`;
  const hours = Math.round(minutes / 60);
  return `starts in ${hours} hour${hours === 1 ? "" : "s"}`;
}

// Same lookup as /app/categories, kept in sync there — dashboard quick
// actions show categories directly instead of a single "Exams" tile
// that led to an intermediate listing page.
const CATEGORY_ICONS: Record<string, typeof Shield> = {
  shield: Shield,
  "grad-cap": GraduationCap,
  bank: Landmark,
  "file-lock": FileLock2,
};

export default function DashboardPage() {
  const router = useRouter();
  const { t, language } = useT();
  const { profile, user, isLoading: profileLoading } = useCurrentProfile();
  const { data: categories } = useCategories();
  const { data: stats } = useDashboardStats();
  const { data: mistakes } = useMistakeBankSummary();
  const startMistakePractice = useStartMistakePractice();
  const [mistakePracticeError, setMistakePracticeError] = useState<string | null>(null);
  const { data: dailyQuiz } = useTodaysDailyQuiz();
  const { data: notices } = useUnreadNotices();
  const markNoticeRead = useMarkNoticeRead();

  useEffect(() => {
    notices?.forEach((n) => markNoticeRead.mutate(n.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notices]);

  async function handlePracticeMistakes() {
    setMistakePracticeError(null);
    try {
      const setId = await startMistakePractice.mutateAsync();
      router.push(`/app/play/${setId}`);
    } catch (e) {
      setMistakePracticeError((e as Error).message);
    }
  }
  const { data: performance } = useRecentPerformance();
  const { data: continueAttempt } = useContinueAttempt();
  const { data: rooms } = useRoomsList();

  const liveRoom = rooms?.find((r) => r.status === "live");
  const nextScheduledRoom = rooms
    ?.filter((r) => r.status === "scheduled" && r.scheduled_at)
    .sort((a, b) => new Date(a.scheduled_at!).getTime() - new Date(b.scheduled_at!).getTime())[0];

  const displayName = profile
    ? [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Student"
    : "";

  const [nameAsked, setNameAsked] = useState(false);
  useEffect(() => {
    setNameAsked(shouldAskForName());
  }, []);

  const todayBs = useMemo(() => {
    const now = new Date();
    return convertGregorianToBs(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }, []);

  const { data: badgeStats } = useBadgeStats();
  const earnedBadgeCount = badgeStats
    ? BADGE_DEFS.filter((def) => currentTier(def, badgeStats) > 0).length
    : 0;

  return (
    <>
      {user && profile && !profile.onboarding_complete && (
        <CategoryPreferencesDialog userId={user.id} forceChoice />
      )}
      {user && profile && profile.onboarding_complete && (!profile.first_name?.trim() || profile.first_name.trim().toLowerCase() === "aspirant") && nameAsked && (
        <NamePromptDialog userId={user.id} onClose={() => setNameAsked(false)} />
      )}
    <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
      <div className="space-y-6 lg:col-span-2">
        {/* Greeting strip */}
        <div>
          <p className={`font-headline text-3xl font-semibold sm:text-4xl ${language === "ne" ? "lang-ne" : "lang-en"}`}>
            {profileLoading ? (
              <Loader2 className="inline size-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                {t("dashboard.greeting")}, {displayName}
              </>
            )}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {t("dashboard.subtitle")}
            {(profile?.streak_days ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-flag/10 px-2 py-0.5 text-xs font-semibold text-flag-fg">
                <Flame className="size-3.5" /> {profile!.streak_days} day streak
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-2 py-0.5 text-xs font-semibold text-secondary-fg">
              {formatWeekday(todayBs.weekday, language)}, {formatBs(todayBs.bs, language)}
            </span>
            {earnedBadgeCount > 0 && (
              <Link
                href="/app/progress"
                className="inline-flex items-center gap-1 rounded-full bg-correct/10 px-2 py-0.5 text-xs font-semibold text-correct-fg hover:bg-correct/20"
              >
                <Award className="size-3.5" /> {earnedBadgeCount} badge{earnedBadgeCount === 1 ? "" : "s"}
              </Link>
            )}
          </p>
        </div>

        <ExamCountdownCard />

        {/* Live room banner — only shown when a room is actually live */}
        {liveRoom && (
          <Card className="flex items-center justify-between border-ink bg-ink p-4 text-paper">
            <div className="flex items-center gap-3">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-secondary" />
              </span>
              <div>
                <p className={`text-sm font-semibold ${language === "ne" ? "lang-ne" : ""}`}>
                  Live now: {language === "ne" ? liveRoom.title_ne : liveRoom.title_en}
                </p>
              </div>
            </div>
            <Button asChild variant="inverted" size="sm">
              <Link href={`/app/rooms/${liveRoom.id}`}>Join room</Link>
            </Button>
          </Card>
        )}

        {/* Continue where you left off — real, only shown if an in-progress attempt exists */}
        {continueAttempt && (
          <Card className="border-none bg-secondary p-5 text-secondary-foreground">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/80">
              Continue where you left off
            </p>
            <p className="mt-1 font-headline text-lg font-semibold">
              {language === "ne"
                ? (continueAttempt.attempt.question_sets as { title_ne: string })?.title_ne
                : (continueAttempt.attempt.question_sets as { title_en: string })?.title_en}
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-white"
                style={{
                  width: `${continueAttempt.total > 0 ? (continueAttempt.answered / continueAttempt.total) * 100 : 0}%`,
                }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span>{continueAttempt.answered}/{continueAttempt.total}</span>
              <Button asChild variant="inverted" size="sm">
                <Link href={`/app/play/${continueAttempt.attempt.set_id}`}>Resume</Link>
              </Button>
            </div>
          </Card>
        )}

        {/* Quick actions */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {categories
            ?.filter((cat) => !profile?.preferred_category_ids || profile.preferred_category_ids.includes(cat.id))
            .map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon ?? ""] ?? Shield;
            return (
              <Link key={cat.id} href={`/app/${cat.slug}`} className="h-full">
                <Card className="flex h-full flex-col items-center justify-center gap-3 p-5 text-center transition-all hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex size-12 items-center justify-center rounded-full bg-secondary/10 text-secondary-fg">
                    <Icon className="size-5" />
                  </span>
                  <span className="text-sm font-medium">{cat.name_en}</span>
                </Card>
              </Link>
            );
          })}
          {[
            { href: "/app/rooms", label: "Rooms", icon: Radio, tint: "bg-secondary/10 text-secondary-fg" },
            { href: "/app/bookmarks", label: "Bookmarks", icon: Bookmark, tint: "bg-correct/10 text-correct-fg" },
            { href: "/app/leaderboard", label: "Leaderboard", icon: Trophy, tint: "bg-flag/10 text-flag-fg" },
            { href: "/app/nepal-map", label: "Nepal Map", icon: Map, tint: "bg-flag/10 text-flag-fg" },
            { href: "/app/past-papers", label: "Past Papers", icon: FileStack, tint: "bg-secondary/10 text-secondary-fg" },
            { href: "/app/study-materials/61eaa61b-c158-4c85-9e18-6c6934017cbd", label: "Gorkhapatra Notes", icon: Newspaper, tint: "bg-correct/10 text-correct-fg" },
          ].map(({ href, label, icon: Icon, tint }) => (
            <Link key={href} href={href} className="h-full">
              <Card className="flex h-full flex-col items-center justify-center gap-3 p-5 text-center transition-all hover:-translate-y-0.5 hover:shadow-md">
                <span className={`flex size-12 items-center justify-center rounded-full ${tint}`}>
                  <Icon className="size-5" />
                </span>
                <span className="text-sm font-medium">{label}</span>
              </Card>
            </Link>
          ))}
          {dailyQuiz ? (
            <Link href={`/app/play/${dailyQuiz.id}`} className="h-full">
              <Card className="flex h-full flex-col items-center justify-center gap-3 p-5 text-center transition-all hover:-translate-y-0.5 hover:shadow-md">
                <span className="flex size-12 items-center justify-center rounded-full bg-flag/10 text-flag-fg">
                  <HelpCircle className="size-5" />
                </span>
                <span className="text-sm font-medium">Daily quiz</span>
              </Card>
            </Link>
          ) : (
            <Card
              className="flex h-full flex-col items-center justify-center gap-3 p-5 text-center opacity-50"
              title="No daily quiz has been published yet"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-flag/10 text-flag-fg">
                <HelpCircle className="size-5" />
              </span>
              <span className="text-sm font-medium">Daily quiz</span>
            </Card>
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label={t("dashboard.examsTaken")} value={stats?.examsTaken ?? "—"} icon={<ClipboardList className="size-5" />} />
          <StatCard label={t("dashboard.averageScore")} value={stats ? `${stats.averageScore}%` : "—"} icon={<Target className="size-5" />} />
          <StatCard label="Global rank" value={stats ? `${stats.globalRank}` : "—"} icon={<Trophy className="size-5" />} />
          <StatCard label="Total XP" value={stats?.totalXp ?? "—"} icon={<Zap className="size-5" />} />
        </div>

        {/* Performance chart */}
        <Card>
          <CardHeader>
            <CardTitle>Your progress</CardTitle>
          </CardHeader>
          <CardContent>
            {performance && performance.length >= 2 ? (
              <PerformanceChart data={performance} />
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Complete a few more exams to see your trend here.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-8">
        <DateConverterCard />

        {/* Mistake bank */}
        <Card className="border-flag/40 bg-flag/5 p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-full bg-flag/15 text-flag-fg">
              <Target className="size-4.5" />
            </span>
            <p className="text-sm font-semibold">{t("dashboard.mistakeBank")}</p>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {mistakes
              ? mistakes.unmasteredCount > 0
                ? `${mistakes.unmasteredCount} questions you got wrong are waiting`
                : "No unmastered mistakes right now. Nice work"
              : "Loading..."}
          </p>
          <Button
            className="mt-4 w-full"
            disabled={!mistakes?.unmasteredCount || startMistakePractice.isPending}
            onClick={handlePracticeMistakes}
          >
            {startMistakePractice.isPending && <Loader2 className="size-4 animate-spin" />}
            {t("dashboard.practiceMistakes")}
          </Button>
          {mistakePracticeError && <p className="mt-2 text-xs text-wrong-fg">{mistakePracticeError}</p>}
          <Link href="/app/mistakes" className="mt-2 block text-center text-xs text-muted-foreground hover:text-foreground">
            View mistake bank
          </Link>
        </Card>

        {/* Notices — hidden entirely when there's nothing to show,
            rather than a card with just "No notices yet" in it. */}
        {notices && notices.length > 0 && (
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>{t("dashboard.notices")}</CardTitle>
              <Link href="/app/notices" className="text-sm font-medium text-secondary-fg">
                {t("common.viewAll")}
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {notices.map((n) => (
                <div key={n.id} className="flex gap-2 border-b border-border pb-3 last:border-0 last:pb-0">
                  <span
                    className={`mt-1.5 size-1.5 shrink-0 rounded-full ${n.priority === "high" ? "bg-secondary" : "bg-slate"}`}
                  />
                  <div>
                    <p className="text-sm font-medium leading-snug">
                      {language === "ne" ? n.title_ne : n.title_en}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(n.publish_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Upcoming rooms — same treatment: nothing to show, nothing rendered. */}
        {(liveRoom || nextScheduledRoom) && (
          <Card>
            <CardHeader className="flex-row items-center gap-2.5 space-y-0">
              <span className="flex size-9 items-center justify-center rounded-full bg-secondary/10 text-secondary-fg">
                <Radio className="size-4.5" />
              </span>
              <CardTitle>Upcoming rooms</CardTitle>
            </CardHeader>
            <CardContent>
              <p className={`text-sm text-muted-foreground ${language === "ne" ? "lang-ne" : ""}`}>
                {nextScheduledRoom &&
                  `${language === "ne" ? nextScheduledRoom.title_ne : nextScheduledRoom.title_en} · ${formatStartsIn(nextScheduledRoom.scheduled_at!)}`}
              </p>
              <Button asChild variant="outlined" size="sm" className="mt-3">
                <Link href="/app/rooms">
                  View rooms <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
    </>
  );
}
