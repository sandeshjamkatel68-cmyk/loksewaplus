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
        .select("question_id, wrong_count, last_wrong_at, mastered, questions(question_en, question_ne, difficulty)")
        .eq("user_id", user!.id)
        .order("last_wrong_at", { ascending: false });
      if (error) throw error;

      const rows = data.map((m) => ({
        questionId: m.question_id,
        wrongCount: m.wrong_count,
        mastered: m.mastered,
        question: m.questions as unknown as { question_en: string; question_ne: string; difficulty: string },
      }));

      return {
        rows,
        unmasteredCount: rows.filter((r) => !r.mastered).length,
        masteredCount: rows.filter((r) => r.mastered).length,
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
