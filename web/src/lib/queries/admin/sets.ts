import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export type AdminSetFilters = {
  categoryId?: string;
  levelId?: string;
  subjectId?: string;
  status?: string;
};

export function useAdminSets(filters: AdminSetFilters) {
  return useQuery({
    queryKey: ["admin-sets", filters],
    queryFn: async () => {
      const supabase = createClient();
      let query = supabase
        .from("question_sets")
        .select(
          "*, categories(name_en), levels(name_en), subjects(name_en), set_questions(count)",
        )
        .order("subject_id")
        .order("set_number");

      if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
      if (filters.levelId) query = query.eq("level_id", filters.levelId);
      if (filters.subjectId) query = query.eq("subject_id", filters.subjectId);
      if (filters.status) query = query.eq("status", filters.status as "draft" | "published" | "archived");

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as Array<{
        id: string;
        title_en: string;
        title_ne: string;
        set_number: string | null;
        status: "draft" | "published" | "archived";
        mode: string;
        access: string;
        total_marks: number;
        categories: { name_en: string } | null;
        levels: { name_en: string } | null;
        subjects: { name_en: string } | null;
        set_questions: { count: number }[];
      }>;
    },
  });
}

export function useAdminSet(setId: string | undefined) {
  return useQuery({
    queryKey: ["admin-set", setId],
    enabled: !!setId,
    queryFn: async () => {
      const supabase = createClient();

      const { data: set, error: setErr } = await supabase
        .from("question_sets")
        .select("*")
        .eq("id", setId!)
        .single();
      if (setErr) throw setErr;

      const { data: setQuestions, error: sqErr } = await supabase
        .from("set_questions")
        .select("question_id, sort_order, marks_override, questions(id, question_en, question_ne, type, marks, status)")
        .eq("set_id", setId!)
        .order("sort_order");
      if (sqErr) throw sqErr;

      return {
        set,
        questions: setQuestions as unknown as Array<{
          question_id: string;
          sort_order: number;
          marks_override: number | null;
          questions: { id: string; question_en: string; question_ne: string; type: string; marks: number; status: string };
        }>,
      };
    },
  });
}

/** Question bank rows for the "add to set" search, scoped to one subject via its topics. */
export function useQuestionBankForSubject(subjectId: string | undefined, search: string, excludeIds: string[]) {
  return useQuery({
    queryKey: ["question-bank-for-subject", subjectId, search],
    enabled: !!subjectId,
    queryFn: async () => {
      const supabase = createClient();

      const { data: topics, error: topicErr } = await supabase
        .from("topics")
        .select("id")
        .eq("subject_id", subjectId!);
      if (topicErr) throw topicErr;
      if (!topics.length) return [];

      const { data: tags, error: tagErr } = await supabase
        .from("question_topics")
        .select("question_id")
        .in("topic_id", topics.map((t) => t.id));
      if (tagErr) throw tagErr;
      const questionIds = [...new Set((tags ?? []).map((t) => t.question_id))];
      if (!questionIds.length) return [];

      let query = supabase
        .from("questions")
        .select("id, question_en, question_ne, type, marks, status")
        .in("id", questionIds)
        .order("created_at", { ascending: false })
        .limit(200);
      if (search) query = query.ilike("question_en", `%${search}%`);

      const { data, error } = await query;
      if (error) throw error;
      return data.filter((q) => !excludeIds.includes(q.id));
    },
  });
}

async function recomputeTotalMarks(setId: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("set_questions")
    .select("marks_override, questions(marks)")
    .eq("set_id", setId);
  if (error) throw error;

  const total = (data as unknown as { marks_override: number | null; questions: { marks: number } }[]).reduce(
    (sum, row) => sum + (row.marks_override ?? row.questions.marks),
    0,
  );

  await supabase.from("question_sets").update({ total_marks: total }).eq("id", setId);
}

function slugify(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

async function uniqueSlug(base: string): Promise<string> {
  const supabase = createClient();
  let slug = base || "set";
  let n = 2;
  while (true) {
    const { data } = await supabase.from("question_sets").select("id").eq("slug", slug).maybeSingle();
    if (!data) return slug;
    slug = `${base}-${n}`;
    n += 1;
  }
}

type SetMetaInput = {
  titleEn: string;
  titleNe: string;
  categoryId: string;
  levelId: string;
  subjectId: string;
  setNumber: string;
  descriptionEn: string;
  descriptionNe: string;
  durationSeconds: number;
  passPercentage: number;
  mode: "practice" | "mock" | "daily" | "room";
  access: "free" | "premium";
};

export function useCreateSet() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SetMetaInput) => {
      const supabase = createClient();
      const slug = await uniqueSlug(slugify(`${input.titleEn}-${input.setNumber}`));

      const { data, error } = await supabase
        .from("question_sets")
        .insert({
          title_en: input.titleEn,
          title_ne: input.titleNe,
          slug,
          category_id: input.categoryId,
          level_id: input.levelId,
          subject_id: input.subjectId,
          set_number: input.setNumber || null,
          description_en: input.descriptionEn || null,
          description_ne: input.descriptionNe || null,
          duration_seconds: input.durationSeconds,
          pass_percentage: input.passPercentage,
          mode: input.mode,
          access: input.access,
          status: "draft",
          created_by: user?.id ?? null,
        })
        .select()
        .single();
      if (error) throw error;

      if (user) await writeAuditLog({ actorId: user.id, action: "create_set", entityType: "question_set", entityId: data.id, after: data });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-sets"] }),
  });
}

export function useUpdateSet(setId: string) {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: SetMetaInput) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("question_sets")
        .update({
          title_en: input.titleEn,
          title_ne: input.titleNe,
          category_id: input.categoryId,
          level_id: input.levelId,
          subject_id: input.subjectId,
          set_number: input.setNumber || null,
          description_en: input.descriptionEn || null,
          description_ne: input.descriptionNe || null,
          duration_seconds: input.durationSeconds,
          pass_percentage: input.passPercentage,
          mode: input.mode,
          access: input.access,
        })
        .eq("id", setId)
        .select()
        .single();
      if (error) throw error;

      if (user) await writeAuditLog({ actorId: user.id, action: "update_set", entityType: "question_set", entityId: setId, after: data });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-set", setId] });
      queryClient.invalidateQueries({ queryKey: ["admin-sets"] });
    },
  });
}

export function useSetStatus(setId: string) {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (status: "draft" | "published" | "archived") => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("question_sets")
        .update({ status, published_at: status === "published" ? new Date().toISOString() : null })
        .eq("id", setId)
        .select()
        .single();
      if (error) throw error;

      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: status === "published" ? "publish_set" : status === "archived" ? "archive_set" : "unpublish_set",
          entityType: "question_set",
          entityId: setId,
          after: { status },
        });
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-set", setId] });
      queryClient.invalidateQueries({ queryKey: ["admin-sets"] });
    },
  });
}

export function useDeleteSet() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (setId: string) => {
      const supabase = createClient();
      const { error } = await supabase.from("question_sets").delete().eq("id", setId);
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "delete_set", entityType: "question_set", entityId: setId });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-sets"] }),
  });
}

export function useAddQuestionToSet(setId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (questionId: string) => {
      const supabase = createClient();
      const { data: existing } = await supabase
        .from("set_questions")
        .select("sort_order")
        .eq("set_id", setId)
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle();
      const nextOrder = (existing?.sort_order ?? 0) + 1;

      const { error } = await supabase
        .from("set_questions")
        .insert({ set_id: setId, question_id: questionId, sort_order: nextOrder });
      if (error) throw error;

      await recomputeTotalMarks(setId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-set", setId] });
      queryClient.invalidateQueries({ queryKey: ["admin-sets"] });
    },
  });
}

export function useAddQuestionsToSet(setId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (questionIds: string[]) => {
      if (questionIds.length === 0) return;
      const supabase = createClient();
      const { data: existing } = await supabase
        .from("set_questions")
        .select("sort_order")
        .eq("set_id", setId)
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle();
      let nextOrder = existing?.sort_order ?? 0;

      const { error } = await supabase.from("set_questions").insert(
        questionIds.map((questionId) => ({ set_id: setId, question_id: questionId, sort_order: (nextOrder += 1) })),
      );
      if (error) throw error;

      await recomputeTotalMarks(setId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-set", setId] });
      queryClient.invalidateQueries({ queryKey: ["admin-sets"] });
    },
  });
}

export function useRemoveQuestionFromSet(setId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (questionId: string) => {
      const supabase = createClient();
      const { error } = await supabase
        .from("set_questions")
        .delete()
        .eq("set_id", setId)
        .eq("question_id", questionId);
      if (error) throw error;

      await recomputeTotalMarks(setId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-set", setId] });
      queryClient.invalidateQueries({ queryKey: ["admin-sets"] });
    },
  });
}

export function useReorderSetQuestions(setId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orderedQuestionIds: string[]) => {
      const supabase = createClient();
      for (let i = 0; i < orderedQuestionIds.length; i += 1) {
        const { error } = await supabase
          .from("set_questions")
          .update({ sort_order: i + 1 })
          .eq("set_id", setId)
          .eq("question_id", orderedQuestionIds[i]);
        if (error) throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-set", setId] }),
  });
}
