import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { shownName } from "@/lib/anon-name";
import { convertBsToGregorian, convertGregorianToBs } from "@/lib/calendar/convert";

export type LeaderboardRow = {
  id: string;
  name: string;
  xp: number;
  rank: number;
};

export type LeaderboardPeriod = "today" | "week" | "month" | "all";

const NPT_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;

/**
 * Start of the ranking window as a UTC ISO string, or null for all time.
 * Windows follow Nepal time: a day starts at midnight NPT, a week on
 * Sunday, a month on the 1st of the current Bikram Sambat month.
 */
export function periodStart(period: LeaderboardPeriod, now = new Date()): string | null {
  if (period === "all") return null;
  const npt = new Date(now.getTime() + NPT_OFFSET_MS);
  let y = npt.getUTCFullYear();
  let m = npt.getUTCMonth() + 1;
  let d = npt.getUTCDate();

  if (period === "week") {
    const back = npt.getUTCDay();
    const s = new Date(Date.UTC(y, m - 1, d - back));
    y = s.getUTCFullYear();
    m = s.getUTCMonth() + 1;
    d = s.getUTCDate();
  } else if (period === "month") {
    const bs = convertGregorianToBs(y, m, d).bs;
    const first = convertBsToGregorian(bs.year, bs.month, 1).gregorian;
    y = first.year;
    m = first.month;
    d = first.day;
  }
  return new Date(Date.UTC(y, m - 1, d) - NPT_OFFSET_MS).toISOString();
}

/**
 * Ranked XP for a window, optionally within one category — computed by
 * the get_leaderboard database function from xp_events, so every window
 * (today / week / month / all time) is real. `me` is the caller's row,
 * present even when they're outside the returned top entries.
 */
export function useLeaderboard(period: LeaderboardPeriod, categoryId: string | null) {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["leaderboard", period, categoryId, user?.id],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("get_leaderboard", {
        p_since: periodStart(period),
        p_category: categoryId,
        p_limit: 50,
      });
      if (error) throw error;

      const all: LeaderboardRow[] = data.map((r) => ({
        id: r.user_id,
        name: shownName(r.user_id, r.display_name),
        xp: Number(r.points),
        rank: Number(r.rank),
      }));
      const meRow = data.find((r) => r.is_me);
      const me = meRow ? all.find((r) => r.id === meRow.user_id)! : null;
      const rows = all.filter((r) => r.rank <= 50);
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
