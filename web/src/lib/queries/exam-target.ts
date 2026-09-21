"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

export function useUpdateExamTarget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { userId: string; examDate: string | null; categoryId: string | null }) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ target_exam_date: input.examDate, target_exam_category_id: input.categoryId })
        .eq("id", input.userId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["current-profile"] }),
  });
}

/** Days left, and how many of the target category's published sets are still unattempted. */
export function useStudyPlan() {
  const { user, profile } = useCurrentProfile();
  const examDate = profile?.target_exam_date ?? null;
  const categoryId = profile?.target_exam_category_id ?? null;

  return useQuery({
    queryKey: ["study-plan", user?.id, examDate, categoryId],
    enabled: !!user && !!examDate && !!categoryId,
    queryFn: async () => {
      const supabase = createClient();

      const [{ data: category, error: catErr }, { data: stats, error: statsErr }] = await Promise.all([
        supabase.from("categories").select("name_en, name_ne").eq("id", categoryId!).single(),
        supabase.rpc("get_study_plan_stats", { p_category: categoryId! }),
      ]);
      if (catErr) throw catErr;
      if (statsErr) throw statsErr;

      const row = stats?.[0];
      const totalSets = Number(row?.total_sets ?? 0);
      const remainingSets = Number(row?.remaining_sets ?? 0);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const target = new Date(examDate!);
      const daysLeft = Math.ceil((target.getTime() - today.getTime()) / 86400000);

      return {
        categoryNameEn: category?.name_en ?? "",
        categoryNameNe: category?.name_ne ?? "",
        daysLeft,
        totalSets,
        remainingSets,
        setsPerDay: daysLeft > 0 ? Math.ceil(remainingSets / daysLeft) : remainingSets,
      };
    },
  });
}
