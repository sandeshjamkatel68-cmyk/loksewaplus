import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

export function useDashboardStats() {
  const { user, profile } = useCurrentProfile();

  return useQuery({
    queryKey: ["dashboard-stats", user?.id, profile?.xp],
    // Wait for the profile to actually load — computing rank/XP off a
    // not-yet-fetched profile (xp defaulting to 0) previously produced
    // a wrong rank and a "Total XP: 0" that contradicted the sidebar.
    enabled: !!user && !!profile,
    queryFn: async () => {
      const supabase = createClient();

      const { data: attempts, error: attemptsErr } = await supabase
        .from("attempts")
        .select("percentage")
        .eq("user_id", user!.id)
        .in("status", ["submitted", "evaluated"]);
      if (attemptsErr) throw attemptsErr;

      const examsTaken = attempts.length;
      const averageScore =
        examsTaken > 0
          ? Math.round(attempts.reduce((sum, a) => sum + (a.percentage ?? 0), 0) / examsTaken)
          : 0;

      const { count: higherXpCount, error: rankErr } = await supabase
        .from("public_profiles")
        .select("*", { count: "exact", head: true })
        .gt("xp", profile?.xp ?? 0);
      if (rankErr) throw rankErr;

      return {
        examsTaken,
        averageScore,
        globalRank: (higherXpCount ?? 0) + 1,
        totalXp: profile?.xp ?? 0,
      };
    },
  });
}

export function useMistakeBankSummary() {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["mistake-bank-summary", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();
      const { count, error } = await supabase
        .from("user_mistakes")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user!.id)
        .eq("mastered", false);
      if (error) throw error;
      return { unmasteredCount: count ?? 0 };
    },
  });
}

export function useRecentPerformance() {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["recent-performance", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data, error } = await supabase
        .from("attempts")
        .select("percentage, submitted_at")
        .eq("user_id", user!.id)
        .in("status", ["submitted", "evaluated"])
        .gte("submitted_at", thirtyDaysAgo.toISOString())
        .order("submitted_at");
      if (error) throw error;

      return data.map((a) => ({
        day: a.submitted_at ? new Date(a.submitted_at).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "",
        score: a.percentage ?? 0,
      }));
    },
  });
}

export function useContinueAttempt() {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["continue-attempt", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();
      const { data: attempt, error } = await supabase
        .from("attempts")
        .select("id, set_id, question_sets(title_en, title_ne)")
        .eq("user_id", user!.id)
        .eq("status", "in_progress")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!attempt) return null;

      const { data: answers } = await supabase
        .from("attempt_answers")
        .select("selected_option_ids, subjective_answer")
        .eq("attempt_id", attempt.id);

      const total = answers?.length ?? 0;
      // MCQ/true-false answers land in selected_option_ids; fill_blank,
      // numeric, and subjective answers land in subjective_answer
      // instead — counting only selected_option_ids undercounted any
      // set containing those types (see the same check in the quiz
      // player itself, app/play/[setId]/page.tsx).
      const answered =
        answers?.filter((a) => a.selected_option_ids.length > 0 || (a.subjective_answer?.trim().length ?? 0) > 0).length ?? 0;

      return { attempt, total, answered };
    },
  });
}

export function useDashboardNotices() {
  return useQuery({
    queryKey: ["dashboard-notices"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("notices")
        .select("*")
        .eq("status", "published")
        .order("publish_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
  });
}
