import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

/**
 * All published sections at once, newest first — the student page
 * groups these by published_date (real Gorkhapatra GK content only
 * ever runs on Wednesdays) and orders bastugat -> bisayagat -> mcq
 * within each date, so it fetches everything in one query rather than
 * one query per tab.
 */
export function useGorkhapatraEntries() {
  return useQuery({
    queryKey: ["gorkhapatra"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("gorkhapatra_entries")
        .select("*, questions(question_en, question_ne)")
        .eq("status", "published")
        .order("published_date", { ascending: false })
        .limit(150);
      if (error) throw error;
      return data;
    },
  });
}

/** Fetched on demand ("Reveal answer") for an mcq entry, not preloaded with the list. */
export function useGorkhapatraMcqOptions(entryId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["gorkhapatra-mcq-options", entryId],
    enabled,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("get_gorkhapatra_mcq_options", { p_entry_id: entryId });
      if (error) throw error;
      return data;
    },
  });
}
