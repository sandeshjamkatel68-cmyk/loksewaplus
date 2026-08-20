import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export type StudyDay = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 };

/** Real per-day attempt activity for the heatmap, replacing what used to be a pseudo-random placeholder. */
export function useStudyConsistency(periodDays: number) {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["study-consistency", user?.id, periodDays],
    enabled: !!user,
    queryFn: async () => {
      const supabase = createClient();
      const start = new Date();
      start.setDate(start.getDate() - (periodDays - 1));
      start.setHours(0, 0, 0, 0);

      const { data, error } = await supabase
        .from("attempts")
        .select("submitted_at")
        .eq("user_id", user!.id)
        .in("status", ["submitted", "evaluated"])
        .gte("submitted_at", start.toISOString());
      if (error) throw error;

      const countByDate = new Map<string, number>();
      for (const row of data) {
        if (!row.submitted_at) continue;
        const key = toDateKey(new Date(row.submitted_at));
        countByDate.set(key, (countByDate.get(key) ?? 0) + 1);
      }

      const days: StudyDay[] = [];
      for (let i = 0; i < periodDays; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const key = toDateKey(d);
        const count = countByDate.get(key) ?? 0;
        const level = count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4;
        days.push({ date: key, count, level });
      }

      return { days, activeDays: countByDate.size };
    },
  });
}
