import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export function useReviewQueue() {
  return useQuery({
    queryKey: ["review-queue"],
    queryFn: async () => {
      const supabase = createClient();
      const { data: questions, error } = await supabase
        .from("questions")
        .select("*")
        .eq("status", "in_review")
        .order("created_at", { ascending: true });
      if (error) throw error;

      if (questions.length === 0) return [];

      const { data: options } = await supabase
        .from("question_options")
        .select("*")
        .in("question_id", questions.map((q) => q.id))
        .order("sort_order");

      return questions.map((q) => ({
        ...q,
        options: (options ?? []).filter((o) => o.question_id === q.id),
      }));
    },
  });
}

type Decision = "approve" | "reject" | "request_changes";

export function useReviewDecision() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { questionId: string; decision: Decision; comment?: string }) => {
      const supabase = createClient();
      const newStatus = input.decision === "approve" ? "published" : "draft";

      const { data, error } = await supabase
        .from("questions")
        .update({
          status: newStatus,
          reviewed_by: user?.id ?? null,
          reviewed_at: new Date().toISOString(),
          review_comment: input.comment || null,
        })
        .eq("id", input.questionId)
        .select()
        .single();
      if (error) throw error;

      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: `review_${input.decision}`,
          entityType: "question",
          entityId: input.questionId,
          after: { status: newStatus },
          comment: input.comment,
        });
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["review-queue"] });
      queryClient.invalidateQueries({ queryKey: ["admin-questions"] });
    },
  });
}
