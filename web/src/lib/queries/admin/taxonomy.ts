import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { naturalCompare } from "@/lib/utils";
import { writeAuditLog } from "./audit-log";

export function useAdminCategories() {
  return useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
}

export function useAdminLevels(categoryId: string | undefined) {
  return useQuery({
    queryKey: ["admin-levels", categoryId],
    enabled: !!categoryId,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("levels")
        .select("*")
        .eq("category_id", categoryId!)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });
}

export function useAdminSubjects(levelId: string | undefined) {
  return useQuery({
    queryKey: ["admin-subjects", levelId],
    enabled: !!levelId,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("subjects")
        .select("*")
        .eq("level_id", levelId!)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });
}

/** All subjects under a category, regardless of level, used anywhere
 *  the Level tier is hidden from the admin UI (categories only ever
 *  have one auto-created "General" level under that convention). */
export function useAdminSubjectsByCategory(categoryId: string | undefined) {
  return useQuery({
    queryKey: ["admin-subjects-by-category", categoryId],
    enabled: !!categoryId,
    queryFn: async () => {
      const supabase = createClient();
      const { data: levelRows, error: levelErr } = await supabase
        .from("levels")
        .select("id")
        .eq("category_id", categoryId!);
      if (levelErr) throw levelErr;
      const levelIds = (levelRows ?? []).map((l) => l.id);
      if (levelIds.length === 0) return [];
      const { data, error } = await supabase
        .from("subjects")
        .select("*")
        .in("level_id", levelIds)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });
}

/** All topics for a subject, scoped correctly (every row genuinely
 *  belongs to this subject) but returned in **depth-first hierarchical
 *  order with a `depth`** instead of flat sort_order: a subject like
 *  Section Officer nests General Awareness / Aptitude Test / English
 *  Language Competence Test and each of their own sub-units under one
 *  subject_id, so a flat alphabetical-ish list mixes branches together
 *  and reads as "everything, not just this section." Depth lets the
 *  dropdown indent each row under its real parent so the hierarchy is
 *  visible instead of implied. */
export function useAdminTopics(subjectId: string | undefined) {
  return useQuery({
    queryKey: ["admin-topics", subjectId],
    enabled: !!subjectId,
    queryFn: async () => {
      const supabase = createClient();
      const { data: topics, error } = await supabase
        .from("topics")
        .select("*")
        .eq("subject_id", subjectId!)
        .order("sort_order")
        .order("name_en");
      if (error) throw error;

      const { data: tags } = await supabase
        .from("question_topics")
        .select("topic_id")
        .in("topic_id", topics.map((t) => t.id));

      const counts = new Map<string, number>();
      for (const t of tags ?? []) counts.set(t.topic_id, (counts.get(t.topic_id) ?? 0) + 1);

      const childrenOf = new Map<string, typeof topics>();
      for (const t of topics) {
        const key = t.parent_topic_id ?? "__root__";
        (childrenOf.get(key) ?? childrenOf.set(key, []).get(key)!).push(t);
      }
      for (const siblings of childrenOf.values()) siblings.sort((a, b) => naturalCompare(a.name_en, b.name_en));

      const ordered: Array<(typeof topics)[number] & { questionCount: number; depth: number }> = [];
      function visit(parentKey: string, depth: number) {
        for (const t of childrenOf.get(parentKey) ?? []) {
          ordered.push({ ...t, questionCount: counts.get(t.id) ?? 0, depth });
          visit(t.id, depth + 1);
        }
      }
      visit("__root__", 0);

      return ordered;
    },
  });
}

function useTaxonomyMutations() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();
  return { user, queryClient };
}

export function useCreateCategory() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { nameEn: string; nameNe: string; slug: string }) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("categories")
        .insert({ name_en: input.nameEn, name_ne: input.nameNe, slug: input.slug })
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "create_category", entityType: "category", entityId: data.id, after: data });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-categories"] }),
  });
}

export function useCreateLevel() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { categoryId: string; nameEn: string; nameNe: string; slug: string }) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("levels")
        .insert({ category_id: input.categoryId, name_en: input.nameEn, name_ne: input.nameNe, slug: input.slug })
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "create_level", entityType: "level", entityId: data.id, after: data });
      return data;
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-levels", vars.categoryId] }),
  });
}

export function useCreateSubject() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { levelId: string; nameEn: string; nameNe: string; slug: string }) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("subjects")
        .insert({ level_id: input.levelId, name_en: input.nameEn, name_ne: input.nameNe, slug: input.slug })
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "create_subject", entityType: "subject", entityId: data.id, after: data });
      return data;
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-subjects", vars.levelId] }),
  });
}

export function useCreateTopic() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { subjectId: string; nameEn: string; nameNe: string; slug: string; parentTopicId?: string }) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("topics")
        .insert({
          subject_id: input.subjectId,
          name_en: input.nameEn,
          name_ne: input.nameNe,
          slug: input.slug,
          parent_topic_id: input.parentTopicId ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "create_topic", entityType: "topic", entityId: data.id, after: data });
      return data;
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-topics", vars.subjectId] }),
  });
}

/** Renames a category (name_en/name_ne only — slug is left alone since
 *  it can be used in public URLs and renaming it would break links).
 *  Filled a real gap: the only way to fix a misspelled or accidentally
 *  junk category name before this was delete-and-recreate, which loses
 *  anything already attached underneath it. */
export function useUpdateCategory() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { id: string; nameEn: string; nameNe: string }) => {
      const supabase = createClient();
      const { data: before } = await supabase.from("categories").select("*").eq("id", input.id).single();
      const { data, error } = await supabase
        .from("categories")
        .update({ name_en: input.nameEn, name_ne: input.nameNe })
        .eq("id", input.id)
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "rename_category", entityType: "category", entityId: data.id, before, after: data });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-categories"] }),
  });
}

export function useUpdateLevel() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { id: string; categoryId: string; nameEn: string; nameNe: string }) => {
      const supabase = createClient();
      const { data: before } = await supabase.from("levels").select("*").eq("id", input.id).single();
      const { data, error } = await supabase
        .from("levels")
        .update({ name_en: input.nameEn, name_ne: input.nameNe })
        .eq("id", input.id)
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "rename_level", entityType: "level", entityId: data.id, before, after: data });
      return data;
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-levels", vars.categoryId] }),
  });
}

export function useUpdateSubject() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { id: string; levelId: string; categoryId?: string; nameEn: string; nameNe: string }) => {
      const supabase = createClient();
      const { data: before } = await supabase.from("subjects").select("*").eq("id", input.id).single();
      const { data, error } = await supabase
        .from("subjects")
        .update({ name_en: input.nameEn, name_ne: input.nameNe })
        .eq("id", input.id)
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "rename_subject", entityType: "subject", entityId: data.id, before, after: data });
      return data;
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin-subjects", vars.levelId] });
      if (vars.categoryId) queryClient.invalidateQueries({ queryKey: ["admin-subjects-by-category", vars.categoryId] });
    },
  });
}

export function useUpdateTopic() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { id: string; subjectId: string; nameEn: string; nameNe: string }) => {
      const supabase = createClient();
      const { data: before } = await supabase.from("topics").select("*").eq("id", input.id).single();
      const { data, error } = await supabase
        .from("topics")
        .update({ name_en: input.nameEn, name_ne: input.nameNe })
        .eq("id", input.id)
        .select()
        .single();
      if (error) throw error;
      if (user) await writeAuditLog({ actorId: user.id, action: "rename_topic", entityType: "topic", entityId: data.id, before, after: data });
      return data;
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-topics", vars.subjectId] }),
  });
}

const IMAGE_TABLE_INVALIDATION_KEY: Record<"categories" | "subjects" | "topics", string> = {
  categories: "admin-categories",
  subjects: "admin-subjects",
  topics: "admin-topics",
};

/** Uploads a background image to the public taxonomy-images bucket and
 *  points categories.image_url / subjects.image_url / topics.image_url
 *  at the resulting URL, used for the exam browsing card backgrounds. */
export function useUploadTaxonomyImage() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { table: "categories" | "subjects" | "topics"; id: string; parentId?: string; file: File }) => {
      const supabase = createClient();
      const ext = input.file.name.split(".").pop() ?? "jpg";
      const path = `${input.table}/${input.id}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("taxonomy-images")
        .upload(path, input.file, { upsert: true, cacheControl: "3600" });
      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from("taxonomy-images").getPublicUrl(path);
      const imageUrl = publicUrlData.publicUrl;

      const { data, error } = await supabase
        .from(input.table)
        .update({ image_url: imageUrl })
        .eq("id", input.id)
        .select()
        .single();
      if (error) throw error;

      const entityType = input.table === "categories" ? "category" : input.table.slice(0, -1);
      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: `update_${entityType}_image`,
          entityType,
          entityId: input.id,
          after: { image_url: imageUrl },
        });
      }
      return data;
    },
    onSuccess: (_data, vars) => {
      const key = IMAGE_TABLE_INVALIDATION_KEY[vars.table];
      queryClient.invalidateQueries({ queryKey: vars.parentId ? [key, vars.parentId] : [key] });
    },
  });
}

export function useMergeTopic() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { sourceTopicId: string; targetTopicId: string; subjectId: string }) => {
      const supabase = createClient();

      const { data: taggedQuestions } = await supabase
        .from("question_topics")
        .select("question_id")
        .eq("topic_id", input.sourceTopicId);

      if (taggedQuestions && taggedQuestions.length > 0) {
        await supabase
          .from("question_topics")
          .upsert(
            taggedQuestions.map((q) => ({ question_id: q.question_id, topic_id: input.targetTopicId })),
            { onConflict: "question_id,topic_id", ignoreDuplicates: true },
          );
      }

      await supabase.from("question_topics").delete().eq("topic_id", input.sourceTopicId);
      const { error } = await supabase.from("topics").delete().eq("id", input.sourceTopicId);
      if (error) throw error;

      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: "merge_topic",
          entityType: "topic",
          entityId: input.sourceTopicId,
          before: { source: input.sourceTopicId, target: input.targetTopicId, questions_moved: taggedQuestions?.length ?? 0 },
        });
      }
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-topics", vars.subjectId] }),
  });
}

/** Every delete below blocks (throws, doesn't cascade) if real content
 *  - a set, or a question merely tagged to a topic in scope but not
 *  yet in a set - would be orphaned by the DB's own cascade/set-null
 *  behavior on these FKs. A node is only ever removed once it's
 *  genuinely empty, the same check done by hand before every taxonomy
 *  cleanup earlier in this project's history, now built into the UI
 *  instead of a one-off script each time. */

async function topicAndDescendantIds(supabase: ReturnType<typeof createClient>, topicId: string): Promise<string[]> {
  const ids = [topicId];
  let frontier = [topicId];
  while (frontier.length > 0) {
    const { data: children, error } = await supabase.from("topics").select("id").in("parent_topic_id", frontier);
    if (error) throw error;
    frontier = (children ?? []).map((c) => c.id);
    ids.push(...frontier);
  }
  return ids;
}

async function assertNoTaggedQuestions(supabase: ReturnType<typeof createClient>, topicIds: string[], label: string) {
  if (topicIds.length === 0) return;
  const { count, error } = await supabase
    .from("question_topics")
    .select("*", { count: "exact", head: true })
    .in("topic_id", topicIds);
  if (error) throw error;
  if (count && count > 0) {
    throw new Error(`Can't delete - ${count} question(s) are still tagged to ${label}. Move or untag them first.`);
  }
}

export function useDeleteTopic() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { topicId: string; subjectId: string; nameEn: string }) => {
      const supabase = createClient();
      const ids = await topicAndDescendantIds(supabase, input.topicId);

      const { count: setCount, error: setErr } = await supabase
        .from("question_sets")
        .select("*", { count: "exact", head: true })
        .in("topic_id", ids);
      if (setErr) throw setErr;
      if (setCount && setCount > 0) {
        throw new Error(`Can't delete - ${setCount} set(s) are still under "${input.nameEn}" or its sub-topics. Move or delete them first.`);
      }
      await assertNoTaggedQuestions(supabase, ids, `"${input.nameEn}" or its sub-topics`);

      const { error } = await supabase.from("topics").delete().eq("id", input.topicId);
      if (error) throw error;

      if (user) {
        await writeAuditLog({ actorId: user.id, action: "delete_topic", entityType: "topic", entityId: input.topicId, before: { name_en: input.nameEn } });
      }
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-topics", vars.subjectId] }),
  });
}

export function useDeleteSubject() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { subjectId: string; levelId: string; nameEn: string }) => {
      const supabase = createClient();

      const { count: setCount, error: setErr } = await supabase
        .from("question_sets")
        .select("*", { count: "exact", head: true })
        .eq("subject_id", input.subjectId);
      if (setErr) throw setErr;
      if (setCount && setCount > 0) {
        throw new Error(`Can't delete - ${setCount} set(s) are still under "${input.nameEn}". Move or delete them first.`);
      }

      const { data: topics, error: topicsErr } = await supabase.from("topics").select("id").eq("subject_id", input.subjectId);
      if (topicsErr) throw topicsErr;
      await assertNoTaggedQuestions(supabase, (topics ?? []).map((t) => t.id), `a topic under "${input.nameEn}"`);

      const { error } = await supabase.from("subjects").delete().eq("id", input.subjectId);
      if (error) throw error;

      if (user) {
        await writeAuditLog({ actorId: user.id, action: "delete_subject", entityType: "subject", entityId: input.subjectId, before: { name_en: input.nameEn } });
      }
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-subjects", vars.levelId] }),
  });
}

export function useDeleteLevel() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { levelId: string; categoryId: string; nameEn: string }) => {
      const supabase = createClient();

      const { count: setCount, error: setErr } = await supabase
        .from("question_sets")
        .select("*", { count: "exact", head: true })
        .eq("level_id", input.levelId);
      if (setErr) throw setErr;
      if (setCount && setCount > 0) {
        throw new Error(`Can't delete - ${setCount} set(s) are still under "${input.nameEn}". Move or delete them first.`);
      }

      const { data: subjects, error: subjErr } = await supabase.from("subjects").select("id").eq("level_id", input.levelId);
      if (subjErr) throw subjErr;
      const subjectIds = (subjects ?? []).map((s) => s.id);
      if (subjectIds.length > 0) {
        const { data: topics, error: topicsErr } = await supabase.from("topics").select("id").in("subject_id", subjectIds);
        if (topicsErr) throw topicsErr;
        await assertNoTaggedQuestions(supabase, (topics ?? []).map((t) => t.id), `a topic under "${input.nameEn}"`);
      }

      const { error } = await supabase.from("levels").delete().eq("id", input.levelId);
      if (error) throw error;

      if (user) {
        await writeAuditLog({ actorId: user.id, action: "delete_level", entityType: "level", entityId: input.levelId, before: { name_en: input.nameEn } });
      }
    },
    onSuccess: (_data, vars) => queryClient.invalidateQueries({ queryKey: ["admin-levels", vars.categoryId] }),
  });
}

export function useDeleteCategory() {
  const { user, queryClient } = useTaxonomyMutations();
  return useMutation({
    mutationFn: async (input: { categoryId: string; nameEn: string }) => {
      const supabase = createClient();

      const { count: setCount, error: setErr } = await supabase
        .from("question_sets")
        .select("*", { count: "exact", head: true })
        .eq("category_id", input.categoryId);
      if (setErr) throw setErr;
      if (setCount && setCount > 0) {
        throw new Error(`Can't delete - ${setCount} set(s) are still under "${input.nameEn}". Move or delete them first.`);
      }

      const { data: levels, error: levelsErr } = await supabase.from("levels").select("id").eq("category_id", input.categoryId);
      if (levelsErr) throw levelsErr;
      const levelIds = (levels ?? []).map((l) => l.id);
      if (levelIds.length > 0) {
        const { data: subjects, error: subjErr } = await supabase.from("subjects").select("id").in("level_id", levelIds);
        if (subjErr) throw subjErr;
        const subjectIds = (subjects ?? []).map((s) => s.id);
        if (subjectIds.length > 0) {
          const { data: topics, error: topicsErr } = await supabase.from("topics").select("id").in("subject_id", subjectIds);
          if (topicsErr) throw topicsErr;
          await assertNoTaggedQuestions(supabase, (topics ?? []).map((t) => t.id), `a topic under "${input.nameEn}"`);
        }
      }

      const { error } = await supabase.from("categories").delete().eq("id", input.categoryId);
      if (error) throw error;

      if (user) {
        await writeAuditLog({ actorId: user.id, action: "delete_category", entityType: "category", entityId: input.categoryId, before: { name_en: input.nameEn } });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-categories"] }),
  });
}
