import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

/**
 * "Daily quiz" used to link to the literal URL /app/play/daily — not a
 * real set id, so it always failed to load. An admin now designates a
 * set as the daily quiz by setting its mode to "daily" in Admin > Sets;
 * this picks whichever one was published most recently.
 */
export function useTodaysDailyQuiz() {
  return useQuery({
    queryKey: ["todays-daily-quiz"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("question_sets")
        .select("id, title_en, title_ne")
        .eq("mode", "daily")
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}
