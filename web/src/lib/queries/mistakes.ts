import { useMutation, useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

export function useMistakeBank() {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["mistake-bank", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("user_mistakes")
        .select("question_id, wrong_count, last_wrong_at, mastered, interval_days, next_review_at, questions(question_en, question_ne, difficulty)")
        .eq("user_id", user!.id)
        .order("next_review_at", { ascending: true });
      if (error) throw error;

      const now = Date.now();
      const rows = data.map((m) => ({
        questionId: m.question_id,
        wrongCount: m.wrong_count,
        mastered: m.mastered,
        intervalDays: m.interval_days,
        nextReviewAt: m.next_review_at,
        isDue: !m.mastered && new Date(m.next_review_at).getTime() <= now,
        question: m.questions as unknown as { question_en: string; question_ne: string; difficulty: string },
      }));

      return {
        rows,
        unmasteredCount: rows.filter((r) => !r.mastered).length,
        masteredCount: rows.filter((r) => r.mastered).length,
        dueCount: rows.filter((r) => r.isDue).length,
      };
    },
  });
}

/** Builds a small ad-hoc practice set from the user's current unmastered mistakes and returns its id, ready for /app/play/[setId]. */
export function useStartMistakePractice() {
  return useMutation({
    mutationFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("start_mistake_practice");
      if (error) throw error;
      return data;
    },
  });
}
