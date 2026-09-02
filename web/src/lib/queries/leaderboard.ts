import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";

export type LeaderboardRow = {
  id: string;
  name: string;
  xp: number;
  rank: number;
};

function resolveName(p: { first_name: string | null; last_name: string | null; email?: string | null }) {
  const name = [p.first_name, p.last_name].filter(Boolean).join(" ");
  if (name) return name;
  if (p.email) return p.email.split("@")[0];
  return "Aspirant";
}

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
        .select("id, first_name, last_name, email, xp")
        .gt("xp", 0)
        .order("xp", { ascending: false })
        .limit(50);
      if (error) throw error;

      const rows: LeaderboardRow[] = data.map((p, i) => ({
        id: p.id,
        name: resolveName(p),
        xp: p.xp,
        rank: i + 1,
      }));

      let me = rows.find((r) => r.id === user?.id) ?? null;

      if (!me && user) {
        const { data: myProfile } = await supabase
          .from("profiles")
          .select("first_name, last_name, email, xp")
          .eq("id", user.id)
          .single();
        if (myProfile && myProfile.xp > 0) {
          const { count } = await supabase
            .from("profiles")
            .select("*", { count: "exact", head: true })
            .gt("xp", myProfile.xp);
          me = {
            id: user.id,
            name: resolveName(myProfile),
            xp: myProfile.xp,
            rank: (count ?? 0) + 1,
          };
        }
      }

      return { rows, me };
    },
  });
}

/**
 * Who else is looking at the leaderboard right now — a Supabase Realtime
 * Presence channel (distinct from the postgres_changes channels used for
 * rooms/groups: presence tracks "who's connected", not row changes).
 * Every tab with this page open tracks itself on a shared channel and
 * gets back the live set of everyone else's profile id.
 */
export function useLeaderboardPresence() {
  const { user, profile } = useCurrentProfile();
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (cancelled || !session) return;
      supabase.realtime.setAuth(session.access_token);

      channel = supabase.channel("leaderboard-presence", { config: { presence: { key: user.id } } });
      channel
        .on("presence", { event: "sync" }, () => {
          const state = channel!.presenceState();
          setOnlineIds(new Set(Object.keys(state)));
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            await channel!.track({ name: profile?.first_name ?? "Aspirant", online_at: new Date().toISOString() });
          }
        });
    });

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return onlineIds;
}
