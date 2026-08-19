import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export function useFeatureFlags() {
  return useQuery({
    queryKey: ["feature-flags"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.from("feature_flags").select("*").order("key");
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateFeatureFlag() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { key: string; enabled: boolean; rolloutPercent: number }) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("feature_flags")
        .update({ enabled: input.enabled, rollout_percent: input.rolloutPercent })
        .eq("key", input.key);
      if (error) throw error;

      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: "update_feature_flag",
          entityType: "feature_flag",
          entityId: input.key,
          after: { enabled: input.enabled, rollout_percent: input.rolloutPercent },
        });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["feature-flags"] }),
  });
}

export function useCreateFeatureFlag() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { key: string; description: string }) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("feature_flags")
        .insert({ key: input.key, description: input.description || null, enabled: false, rollout_percent: 0 });
      if (error) throw error;

      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: "create_feature_flag",
          entityType: "feature_flag",
          entityId: input.key,
          after: { key: input.key, description: input.description },
        });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["feature-flags"] }),
  });
}
