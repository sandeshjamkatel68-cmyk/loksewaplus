"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { shownName } from "@/lib/anon-name";
import type { Database } from "@/lib/supabase/database.types";

type QuestionRow = Database["public"]["Tables"]["community_questions"]["Row"];
type AnswerRow = Database["public"]["Tables"]["community_answers"]["Row"];

export type CommunityTopic = QuestionRow["topic"];
export type CommunityFilter = "all" | "unanswered" | "mine";

export const COMMUNITY_TOPICS: { value: CommunityTopic; label: string }[] = [
  { value: "exam", label: "Exam & preparation" },
  { value: "question", label: "A specific question" },
  { value: "syllabus", label: "Syllabus" },
  { value: "app", label: "Website / app help" },
  { value: "other", label: "Other" },
];

export const topicLabel = (t: string) => COMMUNITY_TOPICS.find((x) => x.value === t)?.label ?? t;

export type CommunityAuthor = { name: string; avatarUrl: string | null };
export type CommunityQuestion = QuestionRow & { author: CommunityAuthor };
export type CommunityAnswer = AnswerRow & { author: CommunityAuthor };

const PAGE_SIZE = 20;

async function authorsFor(ids: string[]): Promise<Map<string, CommunityAuthor>> {
  const map = new Map<string, CommunityAuthor>();
  const unique = [...new Set(ids)];
  if (unique.length === 0) return map;
  const supabase = createClient();
  const { data } = await supabase
    .from("public_profiles")
    .select("id, display_name, avatar_url")
    .in("id", unique);
  for (const p of data ?? []) {
    if (!p.id) continue;
    map.set(p.id, { name: shownName(p.id, p.display_name ?? "Aspirant"), avatarUrl: p.avatar_url });
  }
  return map;
}

const unknownAuthor: CommunityAuthor = { name: "Aspirant", avatarUrl: null };

export function useCommunityQuestions(opts: { filter: CommunityFilter; topic: CommunityTopic | ""; search: string }) {
  const { user } = useCurrentProfile();
  const { filter, topic, search } = opts;
  return useInfiniteQuery({
    queryKey: ["community-questions", filter, topic, search, user?.id],
    enabled: !!user,
    initialPageParam: 0,
    staleTime: 30 * 1000,
    queryFn: async ({ pageParam }): Promise<CommunityQuestion[]> => {
      const supabase = createClient();
      let q = supabase
        .from("community_questions")
        .select("*")
        .eq("status", "published")
        .order("last_activity_at", { ascending: false })
        .range(pageParam, pageParam + PAGE_SIZE - 1);
      if (filter === "unanswered") q = q.eq("answer_count", 0);
      if (filter === "mine") q = q.eq("author_id", user!.id);
      if (topic) q = q.eq("topic", topic);
      const term = search.trim().replace(/[%,()*\\]/g, " ").trim();
      if (term) q = q.ilike("title", `%${term}%`);
      const { data, error } = await q;
      if (error) throw error;
      const authors = await authorsFor(data.map((r) => r.author_id));
      return data.map((r) => ({ ...r, author: authors.get(r.author_id) ?? unknownAuthor }));
    },
    getNextPageParam: (last, all) => (last.length < PAGE_SIZE ? undefined : all.length * PAGE_SIZE),
  });
}

export function useCommunityThread(id: string | undefined) {
  return useQuery({
    queryKey: ["community-thread", id],
    enabled: !!id,
    queryFn: async () => {
      const supabase = createClient();
      const { data: question, error } = await supabase
        .from("community_questions")
        .select("*")
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      if (!question) return null;
      const { data: answers, error: aErr } = await supabase
        .from("community_answers")
        .select("*")
        .eq("question_id", id!)
        .order("created_at", { ascending: true });
      if (aErr) throw aErr;
      const authors = await authorsFor([question.author_id, ...answers.map((a) => a.author_id)]);
      return {
        question: { ...question, author: authors.get(question.author_id) ?? unknownAuthor } as CommunityQuestion,
        answers: answers.map((a) => ({ ...a, author: authors.get(a.author_id) ?? unknownAuthor })) as CommunityAnswer[],
      };
    },
  });
}

function useInvalidateCommunity() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["community-questions"] });
    qc.invalidateQueries({ queryKey: ["community-thread"] });
    qc.invalidateQueries({ queryKey: ["admin-community"] });
  };
}

export function useAskQuestion() {
  const { user } = useCurrentProfile();
  const invalidate = useInvalidateCommunity();
  return useMutation({
    mutationFn: async (input: { title: string; body: string; topic: CommunityTopic }) => {
      if (!user) throw new Error("Please sign in first.");
      const supabase = createClient();
      const { data, error } = await supabase
        .from("community_questions")
        .insert({ author_id: user.id, title: input.title.trim(), body: input.body.trim() || null, topic: input.topic })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data.id;
    },
    onSuccess: invalidate,
  });
}

export function usePostAnswer(questionId: string) {
  const { user } = useCurrentProfile();
  const invalidate = useInvalidateCommunity();
  return useMutation({
    mutationFn: async (body: string) => {
      if (!user) throw new Error("Please sign in first.");
      const supabase = createClient();
      const { error } = await supabase
        .from("community_answers")
        .insert({ question_id: questionId, author_id: user.id, body: body.trim() });
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidate,
  });
}

export function useAcceptAnswer(questionId: string) {
  const invalidate = useInvalidateCommunity();
  return useMutation({
    mutationFn: async (answerId: string | null) => {
      const supabase = createClient();
      const { error } = await supabase.rpc("accept_community_answer", {
        p_question_id: questionId,
        p_answer_id: answerId,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidate,
  });
}

export function useDeleteCommunityItem() {
  const invalidate = useInvalidateCommunity();
  return useMutation({
    mutationFn: async ({ kind, id }: { kind: "question" | "answer"; id: string }) => {
      const supabase = createClient();
      const table = kind === "question" ? "community_questions" : "community_answers";
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidate,
  });
}

export function useSetCommunityStatus() {
  const invalidate = useInvalidateCommunity();
  return useMutation({
    mutationFn: async ({ kind, id, status }: { kind: "question" | "answer"; id: string; status: "published" | "hidden" }) => {
      const supabase = createClient();
      const table = kind === "question" ? "community_questions" : "community_answers";
      const { error } = await supabase.from(table).update({ status }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: invalidate,
  });
}

export type AdminCommunityFilter = "unanswered" | "all" | "hidden";

export function useAdminCommunityQuestions(filter: AdminCommunityFilter) {
  return useQuery({
    queryKey: ["admin-community", filter],
    queryFn: async (): Promise<CommunityQuestion[]> => {
      const supabase = createClient();
      let q = supabase
        .from("community_questions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (filter === "unanswered") q = q.eq("status", "published").eq("official_answered", false);
      if (filter === "hidden") q = q.eq("status", "hidden");
      const { data, error } = await q;
      if (error) throw error;
      const authors = await authorsFor(data.map((r) => r.author_id));
      return data.map((r) => ({ ...r, author: authors.get(r.author_id) ?? unknownAuthor }));
    },
  });
}

export function useUnansweredCommunityCount() {
  return useQuery({
    queryKey: ["admin-community", "unanswered-count"],
    queryFn: async () => {
      const supabase = createClient();
      const { count, error } = await supabase
        .from("community_questions")
        .select("id", { count: "exact", head: true })
        .eq("status", "published")
        .eq("official_answered", false);
      if (error) throw error;
      return count ?? 0;
    },
  });
}
