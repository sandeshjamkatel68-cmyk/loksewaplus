import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

/** Personal, targeted notifications (e.g. "your report was resolved") —
 *  distinct from the `notices` table, which is admin-broadcast content
 *  every user sees the same copy of. */
export function useUnreadPersonalNotifications() {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["unread-personal-notifications", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user!.id)
        .eq("is_read", false)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });
}

export function useMarkPersonalNotificationRead() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      if (!user) return;
      const supabase = createClient();
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notificationId)
        .eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["unread-personal-notifications"] }),
  });
}
