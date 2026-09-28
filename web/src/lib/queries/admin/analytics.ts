import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type AnalyticsData = {
  totals: {
    users: number;
    new_users: number;
    logins: number;
    active_users: number;
    quizzes: number;
    quizzes_completed: number;
    avg_score: number | null;
    active_now: number;
  };
  daily: { day: string; signups: number; active_users: number; quizzes: number }[];
  hourly: { hour: number; logins: number }[];
  top_sets: { title: string; plays: number; avg_score: number | null }[];
  top_users: { name: string; email: string | null; quizzes: number }[];
  recent_logins: { created_at: string; email: string | null; name: string }[];
  recent_quizzes: {
    started_at: string;
    status: string;
    percentage: number | null;
    email: string | null;
    name: string;
    set_title: string | null;
  }[];
};

export function useAdminAnalytics(days: number) {
  return useQuery({
    queryKey: ["admin-analytics", days],
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await createClient().rpc("admin_analytics", { p_days: days });
      if (error) throw error;
      return data as unknown as AnalyticsData;
    },
  });
}

export type AdminUserRow = {
  id: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  role: "student" | "staff" | "reviewer" | "admin";
  status: string;
  xp: number;
  created_at: string;
  last_login_at: string | null;
  login_count: number;
  quizzes_taken: number;
  last_quiz_at: string | null;
};

export function useAdminUsersPage(search: string, role: string, pageSize: number, page: number) {
  return useQuery({
    queryKey: ["admin-users", search, role, pageSize, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await createClient().rpc("admin_users_list", {
        p_search: search,
        p_role: role,
        p_limit: pageSize,
        p_offset: page * pageSize,
      });
      if (error) throw error;
      return data as unknown as { total: number; rows: AdminUserRow[] };
    },
  });
}

export type UserActivity = {
  logins: { created_at: string; user_agent: string | null }[];
  quizzes: {
    id: string;
    started_at: string;
    submitted_at: string | null;
    status: string;
    percentage: number | null;
    correct_count: number;
    wrong_count: number;
    duration_taken_seconds: number | null;
    set_title: string | null;
  }[];
};

export function useAdminUserActivity(userId: string | null) {
  return useQuery({
    queryKey: ["admin-user-activity", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await createClient().rpc("admin_user_activity", { p_user_id: userId! });
      if (error) throw error;
      return data as unknown as UserActivity;
    },
  });
}

/** Fetches every user matching the filters (in 1000-row pages) for CSV export. */
export async function fetchAllAdminUsers(search: string, role: string): Promise<AdminUserRow[]> {
  const supabase = createClient();
  const all: AdminUserRow[] = [];
  const size = 1000;
  for (let page = 0; page < 100; page++) {
    const { data, error } = await supabase.rpc("admin_users_list", {
      p_search: search,
      p_role: role,
      p_limit: size,
      p_offset: page * size,
    });
    if (error) throw error;
    const chunk = (data as unknown as { rows: AdminUserRow[] }).rows;
    all.push(...chunk);
    if (chunk.length < size) break;
  }
  return all;
}
