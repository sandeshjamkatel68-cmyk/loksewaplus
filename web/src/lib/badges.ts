import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

export type BadgeStats = {
  xp: number;
  longestStreakDays: number;
  attemptsCompleted: number;
  mistakesMastered: number;
};

/**
 * Everything badges are computed from — all of it already lives on
 * profiles or is a cheap count, so badges are derived on read rather
 * than persisted. No schema change, and there's no way for an award to
 * be missed or duplicated, since there's nothing to award: a badge is
 * "earned" exactly when its condition is true right now.
 */
export function useBadgeStats() {
  const { user, profile } = useCurrentProfile();

  return useQuery({
    queryKey: ["badge-stats", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<BadgeStats> => {
      const supabase = createClient();
      const [{ count: attemptsCompleted }, { count: mistakesMastered }] = await Promise.all([
        supabase
          .from("attempts")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user!.id)
          .in("status", ["submitted", "evaluated"]),
        supabase
          .from("user_mistakes")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user!.id)
          .eq("mastered", true),
      ]);
      return {
        xp: profile?.xp ?? 0,
        longestStreakDays: profile?.longest_streak_days ?? 0,
        attemptsCompleted: attemptsCompleted ?? 0,
        mistakesMastered: mistakesMastered ?? 0,
      };
    },
  });
}

export type BadgeDef = {
  id: string;
  titleEn: string;
  titleNe: string;
  descriptionEn: (threshold: number) => string;
  descriptionNe: (threshold: number) => string;
  icon: "zap" | "flame" | "target" | "brain";
  thresholds: number[];
  metric: (s: BadgeStats) => number;
};

export const BADGE_DEFS: BadgeDef[] = [
  {
    id: "xp",
    titleEn: "XP Collector",
    titleNe: "XP सङ्कलक",
    descriptionEn: (t) => `Earn ${t.toLocaleString()} XP`,
    descriptionNe: (t) => `${t.toLocaleString()} XP कमाउनुहोस्`,
    icon: "zap",
    thresholds: [100, 500, 1500, 5000, 15000],
    metric: (s) => s.xp,
  },
  {
    id: "streak",
    titleEn: "On a Roll",
    titleNe: "निरन्तरता",
    descriptionEn: (t) => `Reach a ${t}-day streak`,
    descriptionNe: (t) => `${t} दिनको लगातार अभ्यास`,
    icon: "flame",
    thresholds: [3, 7, 14, 30, 100],
    metric: (s) => s.longestStreakDays,
  },
  {
    id: "attempts",
    titleEn: "Dedicated Practice",
    titleNe: "समर्पित अभ्यास",
    descriptionEn: (t) => `Finish ${t} sets`,
    descriptionNe: (t) => `${t} सेट पूरा गर्नुहोस्`,
    icon: "target",
    thresholds: [1, 10, 50, 150, 500],
    metric: (s) => s.attemptsCompleted,
  },
  {
    id: "mastery",
    titleEn: "Mistake Slayer",
    titleNe: "गल्ती सुधारक",
    descriptionEn: (t) => `Master ${t} mistakes you'd gotten wrong before`,
    descriptionNe: (t) => `पहिले गल्ती भएका ${t} प्रश्न सुधार्नुहोस्`,
    icon: "brain",
    thresholds: [5, 20, 50, 150, 400],
    metric: (s) => s.mistakesMastered,
  },
];

/** The badge's current tier: how many thresholds have been cleared (0 = none earned yet). */
export function currentTier(def: BadgeDef, stats: BadgeStats) {
  const value = def.metric(stats);
  let tier = 0;
  for (const t of def.thresholds) {
    if (value >= t) tier++;
    else break;
  }
  return tier;
}
