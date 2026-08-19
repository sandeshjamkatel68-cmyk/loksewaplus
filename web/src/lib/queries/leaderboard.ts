import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

export type LeaderboardRow = {
  id: string;
  name: string;
  xp: number;
  rank: number;
};

/**
 * Only "global" scope + "all" period is backed by real data right now
 * — it's a direct ranking of profiles.xp. Category/level/institution
 * scoping has no schema to key off (a user isn't tied to one exam
 * category), and per-period (today/week/month) XP would need either a
 * live xp_events aggregation query or the leaderboard_snapshots job
 * from the spec — neither exists yet, so those combinations honestly
 * report "not available" instead of silently showing all-time numbers
 * under a misleading label.
 */
export function useLeaderboard(scope: string, period: string) {
  const { user } = useCurrentProfile();
  const supported = scope === "global" && period === "all";

  return useQuery({
    queryKey: ["leaderboard", scope, period, user?.id],
    enabled: supported,
    queryFn: async () => {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, xp")
        .gt("xp", 0)
        .order("xp", { ascending: false })
        .limit(50);
      if (error) throw error;

      const rows: LeaderboardRow[] = data.map((p, i) => ({
        id: p.id,
        name: [p.first_name, p.last_name].filter(Boolean).join(" ") || "Aspirant",
        xp: p.xp,
        rank: i + 1,
      }));

      let me = rows.find((r) => r.id === user?.id) ?? null;

      if (!me && user) {
        const { data: myProfile } = await supabase
          .from("profiles")
          .select("first_name, last_name, xp")
          .eq("id", user.id)
          .single();
        if (myProfile && myProfile.xp > 0) {
          const { count } = await supabase
            .from("profiles")
            .select("*", { count: "exact", head: true })
            .gt("xp", myProfile.xp);
          me = {
            id: user.id,
            name: [myProfile.first_name, myProfile.last_name].filter(Boolean).join(" ") || "Aspirant",
            xp: myProfile.xp,
            rank: (count ?? 0) + 1,
          };
        }
      }

      return { rows, me };
    },
  });
}
