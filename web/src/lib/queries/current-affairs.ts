import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export function useRecentCurrentAffairs(limit = 5) {
  return useQuery({
    queryKey: ["current-affairs", limit],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("current_affairs")
        .select("*, questions(question_en, question_ne)")
        .eq("status", "published")
        .order("event_date", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data;
    },
  });
}

/** Just the news teasers (full paragraph + source link, no quiz options) — used to show real Gorkhapatra-day reading material on /app/gorkhapatra. */
export function useCurrentAffairsNews(limit = 100) {
  return useQuery({
    queryKey: ["current-affairs-news", limit],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("current_affairs")
        .select("id, title_en, title_ne, body_en, body_ne, event_date, source_url, image_url")
        .eq("status", "published")
        .eq("content_type", "news")
        .order("event_date", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data;
    },
  });
}

/** Fetched on demand ("Reveal answer") for an mcq-type entry, not preloaded with the list. */
export function useCurrentAffairOptions(currentAffairId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["current-affair-options", currentAffairId],
    enabled,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("get_current_affair_options", {
        p_current_affair_id: currentAffairId,
      });
      if (error) throw error;
      return data;
    },
  });
}
