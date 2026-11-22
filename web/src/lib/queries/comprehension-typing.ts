import { useQuery, useMutation } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type PassageSet = {
  id: string;
  titleEn: string;
  titleNe: string;
  passageEn: string;
  passageNe: string | null;
  lang: "en" | "ne";
  durationSeconds: number;
  mcqSetId: string;
};

export function usePublishedPassageSets(topicId?: string | null) {
  return useQuery({
    queryKey: ["typing-passage-sets", topicId ?? null],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      let query = supabase
        .from("typing_passage_sets")
        .select("id, title_en, title_ne, duration_seconds, mcq_set_id, question_sets(total_marks)")
        .eq("status", "published")
        .order("sort_order");
      if (topicId) query = query.eq("topic_id", topicId);
      const { data, error } = await query;
      if (error) throw error;
      return data.map((d) => ({
        id: d.id,
        titleEn: d.title_en,
        titleNe: d.title_ne,
        durationSeconds: d.duration_seconds,
        totalMcqMarks: (d.question_sets as unknown as { total_marks: number } | null)?.total_marks ?? 0,
      }));
    },
  });
}

/** Just a count, for showing/hiding the "Typing practice" tile on a
 *  topic's own browse page without fetching the full passage rows. */
export function useTypingPassageCountForTopic(topicId: string | undefined) {
  return useQuery({
    queryKey: ["typing-passage-count", topicId],
    enabled: !!topicId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { count, error } = await supabase
        .from("typing_passage_sets")
        .select("id", { count: "exact", head: true })
        .eq("status", "published")
        .eq("topic_id", topicId!);
      if (error) throw error;
      return count ?? 0;
    },
  });
}

export function usePassageSet(id: string | null) {
  return useQuery({
    queryKey: ["typing-passage-set", id],
    enabled: !!id,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("typing_passage_sets")
        .select("id, title_en, title_ne, passage_en, passage_ne, lang, duration_seconds, mcq_set_id")
        .eq("id", id!)
        .single();
      if (error) throw error;
      return {
        id: data.id,
        titleEn: data.title_en,
        titleNe: data.title_ne,
        passageEn: data.passage_en,
        passageNe: data.passage_ne,
        lang: data.lang,
        durationSeconds: data.duration_seconds,
        mcqSetId: data.mcq_set_id,
      } satisfies PassageSet;
    },
  });
}

export function useSubmitComprehensionTyping() {
  return useMutation({
    mutationFn: async ({ passageSetId, typed }: { passageSetId: string; typed: string }) => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("submit_comprehension_typing", {
        p_passage_set_id: passageSetId,
        p_typed: typed,
      });
      if (error) throw error;
      return data;
    },
  });
}

export function useComprehensionAttemptResult(id: string | null) {
  return useQuery({
    queryKey: ["comprehension-attempt-result", id],
    enabled: !!id,
    queryFn: async () => {
      const supabase = createClient();
      const { data: attempt, error } = await supabase
        .from("comprehension_attempts")
        .select(
          "id, gross_wpm, net_wpm, accuracy, typing_marks, mcq_attempt_id, status, typing_passage_sets(title_en, title_ne)",
        )
        .eq("id", id!)
        .single();
      if (error) throw error;

      let mcq: { score: number; maxScore: number; percentage: number } | null = null;
      if (attempt.mcq_attempt_id) {
        const { data: mcqAttempt } = await supabase
          .from("attempts")
          .select("score, max_score, percentage")
          .eq("id", attempt.mcq_attempt_id)
          .single();
        if (mcqAttempt) {
          mcq = { score: mcqAttempt.score ?? 0, maxScore: mcqAttempt.max_score ?? 0, percentage: mcqAttempt.percentage ?? 0 };
        }
      }

      const set = attempt.typing_passage_sets as unknown as { title_en: string; title_ne: string } | null;
      return {
        id: attempt.id,
        titleEn: set?.title_en ?? "Reading comprehension",
        titleNe: set?.title_ne ?? "पठन बोध",
        grossWpm: attempt.gross_wpm,
        netWpm: attempt.net_wpm,
        accuracy: attempt.accuracy,
        typingMarks: attempt.typing_marks,
        mcqAttemptId: attempt.mcq_attempt_id,
        status: attempt.status,
        mcq,
      };
    },
  });
}
