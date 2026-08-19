import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type AdminSearchResult =
  | { type: "question"; id: string; label: string; sublabel: string }
  | { type: "user"; id: string; label: string; sublabel: string };

export function useAdminGlobalSearch(query: string) {
  return useQuery({
    queryKey: ["admin-global-search", query],
    enabled: query.trim().length >= 2,
    queryFn: async (): Promise<AdminSearchResult[]> => {
      const supabase = createClient();
      const term = `%${query.trim()}%`;

      const [{ data: questions }, { data: users }] = await Promise.all([
        supabase.from("questions").select("id, question_en, status").ilike("question_en", term).limit(5),
        supabase
          .from("profiles")
          .select("id, first_name, last_name, email")
          .or(`email.ilike.${term},first_name.ilike.${term},last_name.ilike.${term}`)
          .limit(5),
      ]);

      const results: AdminSearchResult[] = [];
      for (const q of questions ?? []) {
        results.push({ type: "question", id: q.id, label: q.question_en, sublabel: q.status });
      }
      for (const u of users ?? []) {
        results.push({
          type: "user",
          id: u.id,
          label: [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email || "Unnamed",
          sublabel: u.email ?? "",
        });
      }
      return results;
    },
  });
}
