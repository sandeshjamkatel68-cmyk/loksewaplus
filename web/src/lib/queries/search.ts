import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type SearchResult = {
  id: string;
  titleEn: string;
  titleNe: string;
  href: string;
  source: "set" | "study_material" | "nepal_fact";
};

export function useGlobalSearch(query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: ["global-search", q],
    enabled: q.length > 1,
    queryFn: async (): Promise<SearchResult[]> => {
      const supabase = createClient();
      const like = `%${q}%`;

      const [sets, materials, facts] = await Promise.all([
        supabase
          .from("question_sets")
          .select("id, title_en, title_ne")
          .eq("status", "published")
          .or(`title_en.ilike.${like},title_ne.ilike.${like}`)
          .limit(5),
        supabase
          .from("study_materials")
          .select("id, title_en, title_ne")
          .eq("status", "published")
          .or(`title_en.ilike.${like},title_ne.ilike.${like}`)
          .limit(5),
        supabase
          .from("nepal_facts")
          .select("id, name_en, name_ne")
          .eq("status", "published")
          .or(`name_en.ilike.${like},name_ne.ilike.${like}`)
          .limit(5),
      ]);

      const results: SearchResult[] = [];
      sets.data?.forEach((s) =>
        results.push({ id: s.id, titleEn: s.title_en, titleNe: s.title_ne, href: `/app/play/${s.id}`, source: "set" })
      );
      materials.data?.forEach((m) =>
        results.push({ id: m.id, titleEn: m.title_en, titleNe: m.title_ne, href: `/app/study-materials/${m.id}`, source: "study_material" })
      );
      facts.data?.forEach((f) =>
        results.push({ id: f.id, titleEn: f.name_en, titleNe: f.name_ne, href: `/app/nepal-map`, source: "nepal_fact" })
      );
      return results;
    },
  });
}
