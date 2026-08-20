import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export function useAdminNotices() {
  return useQuery({
    queryKey: ["admin-notices"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("notices")
        .select("*")
        .order("publish_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export type NoticeInput = {
  titleEn: string;
  titleNe: string;
  bodyEn: string;
  bodyNe: string;
  priority: "normal" | "high";
  audience: "all" | "level" | "institution";
  publishAt: string;
  expiresAt: string;
  status: "draft" | "published" | "archived";
};

export function useCreateNotice() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: NoticeInput) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("notices")
        .insert({
          title_en: input.titleEn,
          title_ne: input.titleNe,
          body_en: input.bodyEn || null,
          body_ne: input.bodyNe || null,
          priority: input.priority,
          audience: input.audience,
          publish_at: input.publishAt || new Date().toISOString(),
          expires_at: input.expiresAt || null,
          status: input.status,
        })
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "create_notice", entityType: "notice", entityId: data.id, after: data });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-notices"] }),
  });
}

export function useUpdateNotice(noticeId: string) {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: NoticeInput) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("notices")
        .update({
          title_en: input.titleEn,
          title_ne: input.titleNe,
          body_en: input.bodyEn || null,
          body_ne: input.bodyNe || null,
          priority: input.priority,
          audience: input.audience,
          publish_at: input.publishAt || new Date().toISOString(),
          expires_at: input.expiresAt || null,
          status: input.status,
        })
        .eq("id", noticeId)
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "update_notice", entityType: "notice", entityId: noticeId, after: data });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-notices"] }),
  });
}

export function useDeleteNotice() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (noticeId: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("notices").delete().eq("id", noticeId);
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "delete_notice", entityType: "notice", entityId: noticeId });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-notices"] }),
  });
}
