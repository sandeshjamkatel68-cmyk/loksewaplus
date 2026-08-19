import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export function useAuditLog(limit = 50) {
  return useQuery({
    queryKey: ["audit-log", limit],
    queryFn: async () => {
      const supabase = createClient();
      const { data: logs, error } = await supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;

      const actorIds = [...new Set(logs.map((l) => l.actor_id).filter((id): id is string => !!id))];
      const { data: actors } = actorIds.length
        ? await createClient().from("profiles").select("id, email, first_name, last_name, role").in("id", actorIds)
        : { data: [] as { id: string; email: string | null; first_name: string | null; last_name: string | null; role: string }[] };

      const actorMap = new Map((actors ?? []).map((a) => [a.id, a]));

      return logs.map((l) => ({
        ...l,
        actor: l.actor_id ? actorMap.get(l.actor_id) ?? null : null,
      }));
    },
  });
}
