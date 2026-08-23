import { useMutation } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

export type ReportReason = "wrong_answer" | "unclear" | "typo" | "duplicate" | "other";

export function useReportQuestion() {
  const { user } = useCurrentProfile();

  return useMutation({
    mutationFn: async (input: { questionId: string; reason: ReportReason; message: string }) => {
      if (!user) throw new Error("Not signed in");
      const supabase = createClient();
      const { error } = await supabase.from("question_reports").insert({
        question_id: input.questionId,
        reported_by: user.id,
        reason: input.reason,
        message: input.message || null,
      });
      if (error) throw error;
    },
  });
}
