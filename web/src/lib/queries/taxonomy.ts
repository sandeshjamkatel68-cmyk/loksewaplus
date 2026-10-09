import { useMutation, useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { naturalCompare } from "@/lib/utils";

// set_number is a text column, so Postgres orders it as text: "1", "10",
// "11", "2", "3"... Once a topic has more than 9 sets that scrambles the
// list ("Set 10" right after "Set 1"). Order it numerically instead.
function bySetNumber(
  a: { set_number: string | null; title_en: string },
  b: { set_number: string | null; title_en: string },
) {
  const na = parseInt(a.set_number ?? "", 10);
  const nb = parseInt(b.set_number ?? "", 10);
  if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
  if (isNaN(na) !== isNaN(nb)) return isNaN(na) ? 1 : -1;
  return a.title_en.localeCompare(b.title_en, undefined, { numeric: true });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      // The raw table (filtered by is_active), not categories_with_content:
      // Pretest's whole design is to be browsable as a static structure
      // with "Coming soon" badges before any question exists underneath
      // it, so hiding the category entirely while it's empty would defeat
      // that. The content-filtered view is still used for the sitemap,
      // where hiding thin/empty pages from search engines is the goal.
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order")
        .order("name_en");
      if (error) throw error;
      return data;
    },
  });
}

/**
 * Resolves a category/level/subject slug chain to their row ids + names.
 * Three round trips (categories -> levels -> subjects), each scoped by
 * the parent id — simpler and more robust than one deeply nested
 * PostgREST embedded filter, and this path isn't hot enough to matter.
 */
export function useSubjectBySlugs(categorySlug: string, levelSlug: string, subjectSlug: string) {
  return useQuery({
    queryKey: ["subject-by-slugs", categorySlug, levelSlug, subjectSlug],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();

      const { data: category, error: catErr } = await supabase
        .from("categories")
        .select("id, name_en, name_ne")
        .eq("slug", categorySlug)
        .single();
      if (catErr) throw catErr;

      const { data: level, error: levelErr } = await supabase
        .from("levels")
        .select("id, name_en, name_ne")
        .eq("category_id", category.id)
        .eq("slug", levelSlug)
        .single();
      if (levelErr) throw levelErr;

      const { data: subject, error: subjErr } = await supabase
        .from("subjects")
        .select("id, name_en, name_ne")
        .eq("level_id", level.id)
        .eq("slug", subjectSlug)
        .single();
      if (subjErr) throw subjErr;

      return { category, level, subject };
    },
  });
}

export function useCategoryBySlug(categorySlug: string) {
  return useQuery({
    queryKey: ["category-by-slug", categorySlug],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("categories")
        .select("id, name_en, name_ne, slug")
        .eq("slug", categorySlug)
        .single();
      if (error) throw error;
      return data;
    },
  });
}

export function useLevelsForCategory(categoryId: string | undefined) {
  return useQuery({
    queryKey: ["levels-for-category", categoryId],
    enabled: !!categoryId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      // Raw table, not levels_with_content — same reasoning as
      // useCategories: a level (e.g. Pretest) must stay reachable while
      // its static structure is still empty of real questions.
      const { data, error } = await supabase
        .from("levels")
        .select("id, name_en, name_ne, slug")
        .eq("category_id", categoryId!)
        .order("sort_order")
        .order("name_en");
      if (error) throw error;
      return data;
    },
  });
}

export function useLevelBySlugs(categorySlug: string, levelSlug: string) {
  return useQuery({
    queryKey: ["level-by-slugs", categorySlug, levelSlug],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();

      const { data: category, error: catErr } = await supabase
        .from("categories")
        .select("id, name_en, name_ne")
        .eq("slug", categorySlug)
        .single();
      if (catErr) throw catErr;

      const { data: level, error: levelErr } = await supabase
        .from("levels")
        .select("id, name_en, name_ne")
        .eq("category_id", category.id)
        .eq("slug", levelSlug)
        .single();
      if (levelErr) throw levelErr;

      return { category, level };
    },
  });
}

export function useSubjectsForLevel(levelId: string | undefined) {
  return useQuery({
    queryKey: ["subjects-for-level", levelId],
    enabled: !!levelId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      // Raw table, not subjects_with_content — same reasoning as
      // useCategories/useLevelsForCategory: a subject (chapter) must
      // stay browsable, showing "Coming soon", while it's still empty
      // of real content, not disappear entirely.
      const { data, error } = await supabase
        .from("subjects")
        .select("id, name_en, name_ne, slug, image_url")
        .eq("level_id", levelId!)
        .order("sort_order")
        .order("name_en");
      if (error) throw error;
      return data;
    },
  });
}

/** How many published sets exist per subject, for a level — used to show "Coming soon" on subject cards without hiding empty ones entirely. */
export function useSetCountsBySubjectForLevel(levelId: string | undefined) {
  return useQuery({
    queryKey: ["set-counts-by-subject-for-level", levelId],
    enabled: !!levelId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data: subjects, error: subjErr } = await supabase
        .from("subjects")
        .select("id")
        .eq("level_id", levelId!);
      if (subjErr) throw subjErr;
      const subjectIds = subjects.map((s) => s.id);
      if (subjectIds.length === 0) return new Map<string, number>();

      const { data: sets, error: setsErr } = await supabase
        .from("question_sets")
        .select("subject_id")
        .in("subject_id", subjectIds)
        .eq("status", "published");
      if (setsErr) throw setsErr;

      const counts = new Map<string, number>();
      for (const s of sets) {
        if (!s.subject_id) continue;
        counts.set(s.subject_id, (counts.get(s.subject_id) ?? 0) + 1);
      }
      return counts;
    },
  });
}

type TopicRow = { id: string; name_en: string; name_ne: string; slug: string; sort_order: number; parent_topic_id: string | null };

/** Fetches every topic + published set count for a subject once, then
 *  hands back a lookup that answers "direct+all-descendant set count"
 *  and "does this topic have children" for any topic id in the tree —
 *  topics can nest arbitrarily deep (e.g. Section Officer's General
 *  Awareness -> History, Culture & Social System -> Major Historical
 *  Events), so a parent's card must sum its whole subtree, not just its
 *  immediate children. */
function useSubjectTopicTree(subjectId: string | undefined) {
  return useQuery({
    queryKey: ["subject-topic-tree", subjectId],
    enabled: !!subjectId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      // sort_order ties (e.g. everything left at its 0 default) render in
      // whatever order Postgres happens to return them, which reshuffles
      // topics like a stray "General" between exam-year topics on every
      // load — name_en as a tiebreaker keeps that stable and sensible.
      const { data: topics, error } = await supabase
        .from("topics")
        .select("id, name_en, name_ne, slug, sort_order, parent_topic_id")
        .eq("subject_id", subjectId!)
        .order("sort_order")
        .order("name_en");
      if (error) throw error;

      const { data: sets } = await supabase
        .from("question_sets")
        .select("topic_id")
        .eq("subject_id", subjectId!)
        .eq("status", "published");

      const ownSetCount = new Map<string, number>();
      for (const s of sets ?? []) {
        if (!s.topic_id) continue;
        ownSetCount.set(s.topic_id, (ownSetCount.get(s.topic_id) ?? 0) + 1);
      }

      // A topic with a PDF document but no question sets isn't "coming
      // soon" — it just has reading material instead of a quiz. Students
      // can't SELECT topic_documents directly (staff-only RLS), so this
      // goes through a security-definer RPC that returns only topic_ids.
      const { data: docTopicIds } = await supabase.rpc("topics_with_documents", { p_subject_id: subjectId! });
      const ownHasDocument = new Set(docTopicIds ?? []);

      const childrenOf = new Map<string, TopicRow[]>();
      for (const t of topics as TopicRow[]) {
        const key = t.parent_topic_id ?? "__root__";
        if (!childrenOf.has(key)) childrenOf.set(key, []);
        childrenOf.get(key)!.push(t);
      }

      const subtreeCountCache = new Map<string, number>();
      function subtreeCount(topicId: string): number {
        if (subtreeCountCache.has(topicId)) return subtreeCountCache.get(topicId)!;
        let total = ownSetCount.get(topicId) ?? 0;
        for (const child of childrenOf.get(topicId) ?? []) total += subtreeCount(child.id);
        subtreeCountCache.set(topicId, total);
        return total;
      }

      const subtreeHasDocumentCache = new Map<string, boolean>();
      function subtreeHasDocument(topicId: string): boolean {
        if (subtreeHasDocumentCache.has(topicId)) return subtreeHasDocumentCache.get(topicId)!;
        const result =
          ownHasDocument.has(topicId) || (childrenOf.get(topicId) ?? []).some((child) => subtreeHasDocument(child.id));
        subtreeHasDocumentCache.set(topicId, result);
        return result;
      }

      return { topics: topics as TopicRow[], childrenOf, subtreeCount, subtreeHasDocument };
    },
  });
}

/** Top-level topics under a subject, with how many published sets exist
 *  under each (summed across the whole subtree) — including topics with
 *  0 sets, so the full syllabus structure is browsable even before
 *  content exists. */
export function useTopicsForSubject(subjectId: string | undefined) {
  const { data, isLoading, isError } = useSubjectTopicTree(subjectId);
  const result = data
    ? data.childrenOf
        .get("__root__")
        ?.map((t) => ({
          ...t,
          setCount: data.subtreeCount(t.id),
          hasDocuments: data.subtreeHasDocument(t.id),
          hasChildren: (data.childrenOf.get(t.id)?.length ?? 0) > 0,
        }))
        .sort((a, b) => naturalCompare(a.name_en, b.name_en)) ?? []
    : undefined;
  return { data: result, isLoading, isError };
}

/** Children of a single topic at any depth (e.g. Section Officer's
 *  "General Awareness" -> its 1.1-1.8 units, or one of those units ->
 *  its own real sub-items), each with its whole-subtree set count.
 *  Empty when the topic has no children, which the topic page uses to
 *  fall back to listing sets directly. */
export function useChildTopics(topicId: string | undefined) {
  return useQuery({
    queryKey: ["child-topics", topicId],
    enabled: !!topicId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data: topic, error: topicErr } = await supabase
        .from("topics")
        .select("subject_id")
        .eq("id", topicId!)
        .single();
      if (topicErr) throw topicErr;

      const { data: allTopics, error } = await supabase
        .from("topics")
        .select("id, name_en, name_ne, slug, sort_order, parent_topic_id")
        .eq("subject_id", topic.subject_id)
        .order("sort_order")
        .order("name_en");
      if (error) throw error;

      const { data: sets } = await supabase
        .from("question_sets")
        .select("topic_id")
        .eq("subject_id", topic.subject_id)
        .eq("status", "published");

      const ownSetCount = new Map<string, number>();
      for (const s of sets ?? []) {
        if (!s.topic_id) continue;
        ownSetCount.set(s.topic_id, (ownSetCount.get(s.topic_id) ?? 0) + 1);
      }

      // A topic with a PDF document but no question sets isn't "coming
      // soon" — see the matching comment in useSubjectTopicTree above.
      const { data: docTopicIds } = await supabase.rpc("topics_with_documents", { p_subject_id: topic.subject_id });
      const ownHasDocument = new Set(docTopicIds ?? []);

      const childrenOf = new Map<string, TopicRow[]>();
      for (const t of allTopics as TopicRow[]) {
        const key = t.parent_topic_id ?? "__root__";
        if (!childrenOf.has(key)) childrenOf.set(key, []);
        childrenOf.get(key)!.push(t);
      }

      const subtreeCountCache = new Map<string, number>();
      function subtreeCount(id: string): number {
        if (subtreeCountCache.has(id)) return subtreeCountCache.get(id)!;
        let total = ownSetCount.get(id) ?? 0;
        for (const child of childrenOf.get(id) ?? []) total += subtreeCount(child.id);
        subtreeCountCache.set(id, total);
        return total;
      }

      const subtreeHasDocumentCache = new Map<string, boolean>();
      function subtreeHasDocument(id: string): boolean {
        if (subtreeHasDocumentCache.has(id)) return subtreeHasDocumentCache.get(id)!;
        const result = ownHasDocument.has(id) || (childrenOf.get(id) ?? []).some((child) => subtreeHasDocument(child.id));
        subtreeHasDocumentCache.set(id, result);
        return result;
      }

      const children = childrenOf.get(topicId!) ?? [];
      return children
        .map((c) => ({
          ...c,
          setCount: subtreeCount(c.id),
          hasDocuments: subtreeHasDocument(c.id),
          hasChildren: (childrenOf.get(c.id)?.length ?? 0) > 0,
        }))
        .sort((a, b) => naturalCompare(a.name_en, b.name_en));
    },
  });
}

/** How many published sets exist per topic slug, for a subject — used to show real "N sets"/"Coming soon" on statically-rendered topic cards without depending on the topics table's own naming being clean. */
export function useSetCountsByTopicSlug(subjectId: string | undefined) {
  return useQuery({
    queryKey: ["set-counts-by-topic-slug", subjectId],
    enabled: !!subjectId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data: topics, error: topicsErr } = await supabase
        .from("topics")
        .select("id, slug")
        .eq("subject_id", subjectId!);
      if (topicsErr) throw topicsErr;
      const slugById = new Map(topics.map((t) => [t.id, t.slug]));

      const { data: sets, error: setsErr } = await supabase
        .from("question_sets")
        .select("topic_id")
        .eq("subject_id", subjectId!)
        .eq("status", "published");
      if (setsErr) throw setsErr;

      const counts = new Map<string, number>();
      for (const s of sets) {
        const slug = s.topic_id ? slugById.get(s.topic_id) : undefined;
        if (!slug) continue;
        counts.set(slug, (counts.get(slug) ?? 0) + 1);
      }
      return counts;
    },
  });
}

/** subjects.image_url keyed by slug, for a level — used to show an
 *  admin-uploaded background photo on the statically-rendered Pretest
 *  chapter cards instead of the default icon tile. */
export function useSubjectImagesForLevel(levelId: string | undefined) {
  return useQuery({
    queryKey: ["subject-images-for-level", levelId],
    enabled: !!levelId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("subjects")
        .select("slug, image_url")
        .eq("level_id", levelId!);
      if (error) throw error;
      return new Map(data.map((s) => [s.slug, s.image_url]));
    },
  });
}

/** topics.image_url keyed by slug, for a subject — same idea as
 *  useSubjectImagesForLevel but for the sub-topic cards. */
export function useTopicImagesForSubject(subjectId: string | undefined) {
  return useQuery({
    queryKey: ["topic-images-for-subject", subjectId],
    enabled: !!subjectId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("topics")
        .select("slug, image_url")
        .eq("subject_id", subjectId!);
      if (error) throw error;
      return new Map(data.map((t) => [t.slug, t.image_url]));
    },
  });
}

/** Resolves category/level/subject plus a topic path of any depth (e.g.
 *  Section Officer's General Awareness -> History, Culture & Social
 *  System -> Major Historical Events is 3 slugs deep) into the full
 *  chain of rows, walking one level at a time so each slug is matched
 *  against the correct parent. `chain.at(-1)` is the current topic. */
export function useTopicChainBySlugs(
  categorySlug: string,
  levelSlug: string,
  subjectSlug: string,
  topicSlugs: string[],
) {
  return useQuery({
    queryKey: ["topic-chain-by-slugs", categorySlug, levelSlug, subjectSlug, topicSlugs],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();

      const { data: category, error: catErr } = await supabase
        .from("categories")
        .select("id, name_en, name_ne")
        .eq("slug", categorySlug)
        .single();
      if (catErr) throw catErr;

      const { data: level, error: levelErr } = await supabase
        .from("levels")
        .select("id, name_en, name_ne")
        .eq("category_id", category.id)
        .eq("slug", levelSlug)
        .single();
      if (levelErr) throw levelErr;

      const { data: subject, error: subjErr } = await supabase
        .from("subjects")
        .select("id, name_en, name_ne")
        .eq("level_id", level.id)
        .eq("slug", subjectSlug)
        .single();
      if (subjErr) throw subjErr;

      const chain: { id: string; name_en: string; name_ne: string; slug: string }[] = [];
      let parentId: string | null = null;
      for (const slug of topicSlugs) {
        const base = supabase
          .from("topics")
          .select("id, name_en, name_ne, slug")
          .eq("subject_id", subject.id)
          .eq("slug", slug);
        let node: { id: string; name_en: string; name_ne: string; slug: string };
        if (parentId === null) {
          const r = await base.is("parent_topic_id", null).single();
          if (r.error) throw r.error;
          node = r.data;
        } else {
          const r = await base.eq("parent_topic_id", parentId).single();
          if (r.error) throw r.error;
          node = r.data;
        }
        chain.push(node);
        parentId = node.id;
      }

      return { category, level, subject, chain };
    },
  });
}

export function useSetsForTopic(topicId: string | undefined) {
  return useQuery({
    queryKey: ["sets-for-topic", topicId],
    enabled: !!topicId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("question_sets")
        .select("id, title_en, title_ne, slug, set_number, duration_seconds, total_marks, mode, access, status, set_questions(count)")
        .eq("topic_id", topicId!)
        .eq("status", "published")
        .order("set_number");
      if (error) throw error;
      const sets = data as unknown as Array<{
        id: string;
        title_en: string;
        title_ne: string;
        slug: string;
        set_number: string | null;
        duration_seconds: number;
        total_marks: number;
        mode: string;
        access: string;
        status: string;
        set_questions: { count: number }[];
      }>;
      return sets.sort(bySetNumber);
    },
  });
}

export type TopicDocument = { id: string; title_en: string; title_ne: string; has_pin: boolean };

/** A topic can also hold PDF documents (e.g. a syllabus-section
 *  scan), shown alongside its sub-topics/sets — never the set_questions
 *  path, since these aren't quizzes. */
export function useTopicDocuments(topicId: string | undefined) {
  return useQuery({
    queryKey: ["topic-documents", topicId],
    enabled: !!topicId,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("list_topic_documents", { p_topic_id: topicId! });
      if (error) throw error;
      return data as unknown as TopicDocument[];
    },
  });
}

/** Verifies the PIN (or passes through if the doc has none), records
 *  the unlock, and returns a signed URL ready to render — students
 *  can't SELECT topic_documents directly (staff-only RLS), so
 *  unlock_topic_document returns file_path itself (only on success);
 *  the signed-URL call right after only succeeds because the storage
 *  RLS policy sees the unlock row this same RPC just inserted. */
export function useUnlockTopicDocument() {
  return useMutation({
    mutationFn: async (input: { documentId: string; pin: string | null }) => {
      const supabase = createClient();
      const { data: filePath, error } = await supabase.rpc("unlock_topic_document", {
        p_document_id: input.documentId,
        p_pin: input.pin,
      });
      if (error) throw error;
      if (!filePath) throw new Error("Incorrect PIN.");

      const { data, error: signError } = await supabase.storage.from("topic-documents").createSignedUrl(filePath, 3600);
      if (signError) throw signError;
      return data.signedUrl;
    },
  });
}

export function useSetsForSubject(subjectId: string | undefined) {
  return useQuery({
    queryKey: ["sets-for-subject", subjectId],
    enabled: !!subjectId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("question_sets")
        .select(
          "id, title_en, title_ne, slug, set_number, duration_seconds, total_marks, mode, access, status, topic_id, topics(name_en, name_ne, sort_order), set_questions(count)",
        )
        .eq("subject_id", subjectId!)
        .eq("status", "published")
        .order("set_number");
      if (error) throw error;
      const sets = data as unknown as Array<{
        id: string;
        title_en: string;
        title_ne: string;
        slug: string;
        set_number: string | null;
        duration_seconds: number;
        total_marks: number;
        mode: string;
        access: string;
        status: string;
        topic_id: string | null;
        topics: { name_en: string; name_ne: string; sort_order: number } | null;
        set_questions: { count: number }[];
      }>;
      return sets.sort(bySetNumber);
    },
  });
}
