import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type NepalFact = {
  id: string;
  kind: "district" | "peak";
  slug: string;
  name_en: string;
  name_ne: string;
  province: number | null;
  headquarters_en: string | null;
  headquarters_ne: string | null;
  area_sq_km: number | null;
  population: number | null;
  elevation_m: number | null;
  famous_places_en: string | null;
  famous_places_ne: string | null;
  facts_en: string;
  facts_ne: string;
  status: "draft" | "published";
};

export function useNepalFacts() {
  return useQuery({
    queryKey: ["nepal-facts"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("nepal_facts")
        .select("*")
        .eq("status", "published");
      if (error) throw error;
      return data as NepalFact[];
    },
    staleTime: 60 * 60 * 1000,
  });
}
