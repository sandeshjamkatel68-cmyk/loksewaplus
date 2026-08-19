import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

export function useNotices() {
  return useQuery({
    queryKey: ["notices"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("notices")
        .select("*")
        .eq("status", "published")
        .order("publish_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });
}

export function useUnreadNotices() {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["unread-notices", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();
      const { data: notices, error } = await supabase
        .from("notices")
        .select("*")
        .eq("status", "published")
        .order("publish_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      if (notices.length === 0) return [];

      const { data: reads } = await supabase
        .from("notice_reads")
        .select("notice_id")
        .eq("user_id", user!.id)
        .in("notice_id", notices.map((n) => n.id));

      const readIds = new Set((reads ?? []).map((r) => r.notice_id));
      return notices.filter((n) => !readIds.has(n.id));
    },
  });
}

export function useMarkNoticeRead() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (noticeId: string) => {
      if (!user) return;
      const supabase = createClient();
      const { error } = await supabase
        .from("notice_reads")
        .upsert({ notice_id: noticeId, user_id: user.id }, { onConflict: "notice_id,user_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["unread-notices"] });
    },
  });
}
