import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { GorkhapatraSection } from "@/lib/queries/admin/gorkhapatra";

export function useGorkhapatraEntries(section: GorkhapatraSection) {
  return useQuery({
    queryKey: ["gorkhapatra", section],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("gorkhapatra_entries")
        .select("*, questions(question_en, question_ne)")
        .eq("section", section)
        .eq("status", "published")
        .order("published_date", { ascending: false })
        .limit(50);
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
