import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });
}

/**
 * Resolves a category/level/subject slug chain to their row ids + names.
 * Three round trips (categories -> levels -> subjects), each scoped by
 * the parent id — simpler and more robust than one deeply nested
 * PostgREST embedded filter, and this path isn't hot enough to matter.
 */
export function useSubjectBySlugs(categorySlug: string, levelSlug: string, subjectSlug: string) {
  return useQuery({
    queryKey: ["subject-by-slugs", categorySlug, levelSlug, subjectSlug],
    queryFn: async () => {
      const supabase = createClient();

      const { data: category, error: catErr } = await supabase
        .from("categories")
        .select("id, name_en, name_ne")
        .eq("slug", categorySlug)
        .single();
      if (catErr) throw catErr;

      const { data: level, error: levelErr } = await supabase
        .from("levels")
        .select("id, name_en, name_ne")
        .eq("category_id", category.id)
        .eq("slug", levelSlug)
        .single();
      if (levelErr) throw levelErr;

      const { data: subject, error: subjErr } = await supabase
        .from("subjects")
        .select("id, name_en, name_ne")
        .eq("level_id", level.id)
        .eq("slug", subjectSlug)
        .single();
      if (subjErr) throw subjErr;

      return { category, level, subject };
    },
  });
}

export function useSetsForSubject(subjectId: string | undefined) {
  return useQuery({
    queryKey: ["sets-for-subject", subjectId],
    enabled: !!subjectId,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("question_sets")
        .select(
          "id, title_en, title_ne, slug, set_number, duration_seconds, total_marks, mode, access, status, set_questions(count)",
        )
        .eq("subject_id", subjectId!)
        .eq("status", "published")
        .order("set_number");
      if (error) throw error;
      return data as unknown as Array<{
        id: string;
        title_en: string;
        title_ne: string;
        slug: string;
        set_number: string | null;
        duration_seconds: number;
        total_marks: number;
        mode: string;
        access: string;
        status: string;
        set_questions: { count: number }[];
      }>;
    },
  });
}
