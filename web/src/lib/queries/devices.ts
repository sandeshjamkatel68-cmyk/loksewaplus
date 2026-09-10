import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export function useMySessions() {
  return useQuery({
    queryKey: ["my-sessions"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("list_my_sessions");
      if (error) throw error;
      return data;
    },
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: string) => {
      const supabase = createClient();
      const { error } = await supabase.rpc("revoke_my_session", { target_session_id: sessionId });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-sessions"] }),
  });
}
