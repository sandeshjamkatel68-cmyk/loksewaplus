import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type Insights = {
  range: { from: string; to: string; days: number };
  totals: {
    users: number;
    new_users: number; new_users_prev: number;
    active_users: number; active_users_prev: number;
    logins: number; logins_prev: number;
    quizzes: number; quizzes_prev: number;
    completed: number; completed_prev: number;
    avg_score: number | null; avg_score_prev: number | null;
    online_now: number;
    dau_30: number;
    mau_30: number;
  };
  daily: { day: string; signups: number; active_users: number; returning_users: number; quizzes: number; completed: number }[];
  hourly: { hour: number; logins: number }[];
  cohorts: { week: string; size: number; d1_n: number; d1_r: number; d7_n: number; d7_r: number; d30_n: number; d30_r: number }[];
  funnel: { signed_up: number; started_quiz: number; completed_quiz: number; came_back: number };
  hard_questions: QuestionStat[];
  skipped_questions: QuestionStat[];
  set_health: {
    id: string; title: string; plays: number; completion_pct: number;
    avg_score: number | null; avg_minutes: number | null; avg_answered_before_quit: number | null;
  }[];
  platforms: { platform: string; logins: number; users: number }[];
  browsers: { browser: string; users: number }[];
  at_risk: { count: number; users: { id: string; email: string | null; name: string; last_active: string; quizzes: number }[] };
  playing_now: { name: string; email: string | null; set_title: string | null; updated_at: string }[];
  by_category: { name: string; plays: number; users: number }[];
  by_subject: { name: string; plays: number }[];
  never_played: { count: number; sets: { title: string; subject: string }[] };
  features: {
    typing_tests: number; typing_users: number;
    community_questions: number; community_answers: number;
    bookmarks: number; bookmark_users: number;
  };
  recent_logins: { created_at: string; email: string | null; name: string }[];
  recent_quizzes: {
    started_at: string; status: string; percentage: number | null;
    email: string | null; name: string; set_title: string | null;
  }[];
  top_users: { name: string; email: string | null; quizzes: number }[];
};

export type MajorMinorStats = {
  total_answered: number;
  major: { id: string; name_en: string; count: number }[];
  minor: { id: string; name_en: string; count: number }[];
};

export function useAdminMajorMinorStats() {
  return useQuery({
    queryKey: ["admin-major-minor-stats"],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const { data, error } = await createClient().rpc("admin_major_minor_stats");
      if (error) throw error;
      return data as unknown as MajorMinorStats;
    },
  });
}

export type StudentFocusRow = {
  id: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  role: "student" | "staff" | "reviewer" | "admin";
  status: string;
  xp: number;
  created_at: string;
  major_name: string | null;
  minor_names: string[];
  last_login_at: string | null;
  login_count: number;
  quizzes_taken: number;
  last_quiz_at: string | null;
};

export function useAdminStudentFocusList(search: string, pageSize: number, page: number) {
  return useQuery({
    queryKey: ["admin-student-focus", search, pageSize, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await createClient().rpc("admin_student_focus_list", {
        p_search: search,
        p_limit: pageSize,
        p_offset: page * pageSize,
      });
      if (error) throw error;
      return data as unknown as { total: number; rows: StudentFocusRow[] };
    },
  });
}

export type QuestionStat = {
  id: string; text: string; n: number; correct_pct: number; skip_pct: number; avg_secs: number | null;
};

export function useAdminInsights(from: string, to: string) {
  return useQuery({
    queryKey: ["admin-insights", from, to],
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await createClient().rpc("admin_insights", { p_from: from, p_to: to });
      if (error) throw error;
      return data as unknown as Insights;
    },
  });
}

export type AdminUserRow = {
  id: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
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
