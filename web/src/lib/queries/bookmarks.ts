import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

export function useBookmarkedQuestionIds() {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["bookmarked-question-ids", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("user_bookmarks")
        .select("question_id")
        .eq("user_id", user!.id);
      if (error) throw error;
      return new Set(data.map((b) => b.question_id));
    },
  });
}

export function useBookmarks() {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["bookmarks", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("user_bookmarks")
        .select("question_id, note, created_at, questions(question_en, question_ne, difficulty)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;

      return data.map((b) => ({
        questionId: b.question_id,
        note: b.note,
        question: b.questions as unknown as { question_en: string; question_ne: string; difficulty: string },
      }));
    },
  });
}
