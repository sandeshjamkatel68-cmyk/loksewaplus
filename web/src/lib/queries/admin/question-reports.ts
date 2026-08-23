import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

export function useAdminQuestionReports() {
  return useQuery({
    queryKey: ["admin-question-reports"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("question_reports")
        .select("*, questions(question_en, question_ne), profiles(first_name, last_name, email)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateQuestionReportStatus() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "reviewed" | "resolved" | "dismissed" }) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("question_reports")
        .update({ status, reviewed_by: user?.id, reviewed_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-question-reports"] }),
  });
}
