import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

export type TypingLang = "en" | "ne";

export type TypingResultResponse = {
  grossWpm: number;
  netWpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  xpAwarded: number;
  marks: number | null;
  correctWords: number;
  totalWords: number;
};

// Scoring happens server-side in submit_typing_result (see migration
// 0062) — the client sends the passage and what was actually typed, not
// a WPM/accuracy number it computed itself, so a tampered client can't
// hand itself XP.
export function useSubmitTypingResult() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: { lang: TypingLang; durationSeconds: 60 | 180 | 300; target: string; typed: string }) => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("submit_typing_result", {
        p_lang: args.lang,
        p_duration_seconds: args.durationSeconds,
        p_target: args.target,
        p_typed: args.typed,
      });
      if (error) throw error;
      return data as unknown as TypingResultResponse;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["typing-best"] });
      queryClient.invalidateQueries({ queryKey: ["typing-recent"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
  });
}

export function useTypingBest() {
  const { user } = useCurrentProfile();
  return useQuery({
    queryKey: ["typing-best", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.from("typing_best").select("*");
      if (error) throw error;
      return data;
    },
  });
}

export function useRecentTypingResults(limit = 8) {
  const { user } = useCurrentProfile();
  return useQuery({
    queryKey: ["typing-recent", user?.id, limit],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("typing_results")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data;
    },
  });
}
