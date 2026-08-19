import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export function useAdminDashboardStats() {
  return useQuery({
    queryKey: ["admin-dashboard-stats"],
    queryFn: async () => {
      const supabase = createClient();
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      // allSettled, not all: these are 5 independent counts feeding 4
      // separate stat tiles — one transient network hiccup on any single
      // request shouldn't leave every tile stuck on "Loading..." forever.
      // A settled-but-failed count just falls back to 0 for that tile.
      const results = await Promise.allSettled([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("question_sets").select("*", { count: "exact", head: true }).eq("status", "published"),
        supabase.from("questions").select("*", { count: "exact", head: true }).eq("status", "in_review"),
        supabase
          .from("attempt_answers")
          .select("*", { count: "exact", head: true })
          .is("marks_awarded", null)
          .not("subjective_answer", "is", null),
        supabase.from("profiles").select("*", { count: "exact", head: true }).gte("created_at", todayStart.toISOString()),
      ]);

      const count = (r: (typeof results)[number]) =>
        r.status === "fulfilled" ? (r.value.count ?? 0) : 0;
      const [totalUsers, publishedSets, inReviewQuestions, pendingSubjective, newSignupsToday] =
        results.map(count);

      return {
        totalUsers,
        publishedSets,
        pendingReviews: inReviewQuestions + pendingSubjective,
        newSignupsToday,
      };
    },
  });
}

const QUESTION_STATUSES = ["draft", "in_review", "published", "retired"] as const;

export function useQuestionStatusBreakdown() {
  return useQuery({
    queryKey: ["question-status-breakdown"],
    queryFn: async () => {
      const supabase = createClient();
      const counts = await Promise.all(
        QUESTION_STATUSES.map((status) =>
          supabase.from("questions").select("*", { count: "exact", head: true }).eq("status", status),
        ),
      );
      const total = counts.reduce((s, c) => s + (c.count ?? 0), 0);
      return QUESTION_STATUSES.map((status, i) => ({
        status,
        count: counts[i].count ?? 0,
        percent: total > 0 ? Math.round(((counts[i].count ?? 0) / total) * 100) : 0,
      }));
    },
  });
}
