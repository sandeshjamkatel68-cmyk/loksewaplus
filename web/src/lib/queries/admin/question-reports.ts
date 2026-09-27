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
        // question_reports has two FK relationships to profiles
        // (reported_by, reviewed_by), so the embed must name which one
        // — the bare "profiles(...)" form is ambiguous and PostgREST
        // rejects the whole query with a PGRST201 error, silently
        // showing nothing in the admin UI.
        .select("*, questions(question_en, question_ne), profiles!question_reports_reported_by_fkey(first_name, last_name, email)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

const DEFAULT_MESSAGE: Record<"resolved" | "dismissed", string> = {
  resolved: "We looked into it and made a fix. Thanks for flagging this, it genuinely helps.",
  dismissed: "We looked into it and didn't find an issue with this question. Thanks for taking the time to report it.",
};

export function useUpdateQuestionReportStatus() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      status,
      adminResponse,
    }: {
      id: string;
      status: "reviewed" | "resolved" | "dismissed";
      adminResponse?: string;
    }) => {
      const supabase = createClient();

      // reported_by is needed to notify the right user — not returned
      // by the update itself, so fetched first.
      const { data: report, error: fetchErr } = await supabase
        .from("question_reports")
        .select("reported_by")
        .eq("id", id)
        .single();
      if (fetchErr) throw fetchErr;

      const { error } = await supabase
        .from("question_reports")
        .update({
          status,
          reviewed_by: user?.id,
          reviewed_at: new Date().toISOString(),
          admin_response: adminResponse || null,
        })
        .eq("id", id);
      if (error) throw error;

      // Only "resolved"/"dismissed" are conclusions worth notifying
      // about — "reviewed" just means someone looked at it, the
      // reporter isn't waiting on that one.
      if (status === "resolved" || status === "dismissed") {
        await supabase.from("notifications").insert({
          user_id: report.reported_by,
          type: "report_" + status,
          title: status === "resolved" ? "Your report was resolved" : "Your report was reviewed",
          body: adminResponse?.trim() || DEFAULT_MESSAGE[status],
        });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-question-reports"] }),
  });
}

export function useDeleteQuestionReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("question_reports").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-question-reports"] }),
  });
}
