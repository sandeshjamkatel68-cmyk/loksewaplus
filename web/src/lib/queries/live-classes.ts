import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type LiveClass = {
  id: string;
  title_en: string;
  title_ne: string;
  description_en: string | null;
  description_ne: string | null;
  instructor: string | null;
  starts_at: string;
  duration_minutes: number;
  join_url: string | null;
  access: "free" | "premium";
  status: "scheduled" | "live" | "ended" | "cancelled";
  recording_url: string | null;
  thumbnail_url: string | null;
  category_id: string | null;
  categories: { name_en: string; name_ne: string } | null;
};

/** Upcoming/live classes plus anything that ended in the last 3 days
 *  (still worth showing if it has a recording link), newest-relevant
 *  first. Cancelled classes are excluded entirely. */
export function useLiveClasses() {
  return useQuery({
    queryKey: ["live-classes"],
    staleTime: 30 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const cutoff = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from("live_classes")
        .select("*, categories(name_en, name_ne)")
        .neq("status", "cancelled")
        .gte("starts_at", cutoff)
        .order("starts_at", { ascending: true });
      if (error) throw error;
      return data as unknown as LiveClass[];
    },
  });
}

/** The single soonest upcoming/live class, for a dashboard teaser card,
 *  null when nothing is scheduled. */
export function useNextLiveClass() {
  const { data } = useLiveClasses();
  if (!data) return undefined;
  const now = Date.now();
  const upcoming = data
    .filter((c) => c.status === "live" || (c.status === "scheduled" && new Date(c.starts_at).getTime() + c.duration_minutes * 60000 > now))
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  return upcoming[0] ?? null;
}

/** Past classes that have a recording link, independent of the main
 *  list's 3-day cutoff - a dedicated browsable archive instead of
 *  recordings quietly aging out of the only list that showed them. */
export function useLiveClassRecordings() {
  return useQuery({
    queryKey: ["live-class-recordings"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("live_classes")
        .select("*, categories(name_en, name_ne)")
        .not("recording_url", "is", null)
        .order("starts_at", { ascending: false });
      if (error) throw error;
      return data as unknown as LiveClass[];
    },
  });
}

/** How many students have joined each class - a security definer RPC
 *  (see 0094_live_class_join_counts.sql) since the joins table's own
 *  RLS only lets a student see their own row. */
export function useLiveClassJoinCounts(classIds: string[]) {
  return useQuery({
    queryKey: ["live-class-join-counts", classIds.slice().sort().join(",")],
    enabled: classIds.length > 0,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("get_live_class_join_counts", { p_class_ids: classIds });
      if (error) throw error;
      return new Map(data.map((r) => [r.live_class_id, Number(r.join_count)]));
    },
  });
}

/** Records that this student clicked Join, best-effort, never blocks
 *  opening the real Meet link even if the write fails. */
export function useRecordLiveClassJoin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (liveClassId: string) => {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      await supabase
        .from("live_class_joins")
        .upsert(
          { live_class_id: liveClassId, user_id: auth.user.id, user_agent: navigator.userAgent },
          { onConflict: "live_class_id,user_id", ignoreDuplicates: true },
        );
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["live-classes"] }),
  });
}
