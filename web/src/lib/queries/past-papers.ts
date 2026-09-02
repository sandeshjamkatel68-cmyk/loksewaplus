import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type ExamPaperSet = {
  id: string;
  title_en: string;
  title_ne: string;
  slug: string;
  set_number: string | null;
  duration_seconds: number;
  total_marks: number;
  mode: string;
  access: string;
  exam_year: number | null;
  exam_body: string;
  set_questions: { count: number }[];
};

export function useExamPapers() {
  return useQuery({
    queryKey: ["exam-papers"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("question_sets")
        .select(
          "id, title_en, title_ne, slug, set_number, duration_seconds, total_marks, mode, access, exam_year, exam_body, set_questions(count)"
        )
        .not("exam_body", "is", null)
        .eq("status", "published")
        .order("exam_body")
        .order("exam_year", { ascending: false });
      if (error) throw error;
      return data as unknown as ExamPaperSet[];
    },
  });
}
