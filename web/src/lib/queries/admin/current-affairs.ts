import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export function useAdminCurrentAffairs() {
  return useQuery({
    queryKey: ["admin-current-affairs"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("current_affairs")
        .select("*, questions(question_en, question_ne, ai_generated)")
        .order("event_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useSearchQuestionsForCurrentAffairs(search: string) {
  return useQuery({
    queryKey: ["search-questions-current-affairs", search],
    enabled: search.length > 1,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("questions")
        .select("id, question_en, question_ne, type")
        .in("type", ["mcq_single", "mcq_multi", "true_false"])
        .eq("status", "published")
        .ilike("question_en", `%${search}%`)
        .limit(20);
      if (error) throw error;
      return data;
    },
  });
}

export type CurrentAffairInput = {
  titleEn: string;
  titleNe: string;
  bodyEn: string;
  bodyNe: string;
  eventDate: string;
  sourceUrl: string;
  imageUrl: string;
  contentType: "news" | "notice" | "link" | "mcq";
  questionId: string | null;
  status: "draft" | "published" | "archived";
};

export function useCreateCurrentAffair() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CurrentAffairInput) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("current_affairs")
        .insert({
          title_en: input.titleEn,
          title_ne: input.titleNe,
          body_en: input.bodyEn || null,
          body_ne: input.bodyNe || null,
          event_date: input.eventDate,
          source_url: input.sourceUrl || null,
          image_url: input.imageUrl || null,
          content_type: input.contentType,
          question_id: input.contentType === "mcq" ? input.questionId : null,
          status: input.status,
        })
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "create_current_affair", entityType: "current_affair", entityId: data.id, after: data });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-current-affairs"] }),
  });
}

export function useUpdateCurrentAffair(id: string) {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CurrentAffairInput) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("current_affairs")
        .update({
          title_en: input.titleEn,
          title_ne: input.titleNe,
          body_en: input.bodyEn || null,
          body_ne: input.bodyNe || null,
          event_date: input.eventDate,
          source_url: input.sourceUrl || null,
          image_url: input.imageUrl || null,
          content_type: input.contentType,
          question_id: input.contentType === "mcq" ? input.questionId : null,
          status: input.status,
        })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "update_current_affair", entityType: "current_affair", entityId: id, after: data });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-current-affairs"] }),
  });
}

export function useDeleteCurrentAffair() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("current_affairs").delete().eq("id", id);
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "delete_current_affair", entityType: "current_affair", entityId: id });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-current-affairs"] }),
  });
}
