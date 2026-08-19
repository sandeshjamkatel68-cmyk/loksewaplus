import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export function useAdminUsers(search: string, roleFilter: string) {
  return useQuery({
    queryKey: ["admin-users", search, roleFilter],
    queryFn: async () => {
      const supabase = createClient();
      let query = supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(50);

      if (roleFilter && roleFilter !== "all") {
        query = query.eq("role", roleFilter as "student" | "staff" | "reviewer" | "admin");
      }
      if (search) query = query.or(`email.ilike.%${search}%,first_name.ilike.%${search}%,last_name.ilike.%${search}%`);

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateUserRole() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { userId: string; role: string; previousRole: string }) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ role: input.role as "student" | "staff" | "reviewer" | "admin" })
        .eq("id", input.userId);
      if (error) throw error;

      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: "change_user_role",
          entityType: "user",
          entityId: input.userId,
          before: { role: input.previousRole },
          after: { role: input.role },
        });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
  });
}

export function useResetUserMfa() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (targetUserId: string) => {
      const res = await fetch("/api/admin/reset-mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset MFA");
      return data as { deletedCount: number; message?: string };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
  });
}

export function useSuspendUser() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { userId: string; suspend: boolean }) => {
      const supabase = createClient();
      const newStatus = input.suspend ? "suspended" : "active";
      const { error } = await supabase.from("profiles").update({ status: newStatus }).eq("id", input.userId);
      if (error) throw error;

      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: input.suspend ? "suspend_user" : "reactivate_user",
          entityType: "user",
          entityId: input.userId,
          after: { status: newStatus },
        });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
  });
}
