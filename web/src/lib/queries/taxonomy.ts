import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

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

/** Top-level topics under a subject, with how many published sets exist
 *  under each — including topics with 0 sets, so the full syllabus
 *  structure is browsable even before content exists. A topic that has
 *  been split into syllabus sub-units (e.g. Kharidar's "1. Solar System
 *  and Geography" -> "1.1/1.2/1.3") carries no sets of its own; its
 *  count here is the sum of its children's, so the parent card still
 *  shows a real total. */
export function useTopicsForSubject(subjectId: string | undefined) {
  return useQuery({
    queryKey: ["topics-for-subject", subjectId],
    enabled: !!subjectId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      // sort_order ties (e.g. everything left at its 0 default) render in
      // whatever order Postgres happens to return them, which reshuffles
      // topics like a stray "General" between exam-year topics on every
      // load — name_en as a tiebreaker keeps that stable and sensible.
      const { data: allTopics, error } = await supabase
        .from("topics")
        .select("id, name_en, name_ne, slug, sort_order, parent_topic_id")
        .eq("subject_id", subjectId!)
        .order("sort_order")
        .order("name_en");
      if (error) throw error;

      const { data: sets } = await supabase
        .from("question_sets")
        .select("topic_id, set_questions(count)")
        .eq("subject_id", subjectId!)
        .eq("status", "published");

      const setCountByTopic = new Map<string, number>();
      for (const s of sets ?? []) {
        if (!s.topic_id) continue;
        setCountByTopic.set(s.topic_id, (setCountByTopic.get(s.topic_id) ?? 0) + 1);
      }

      const topics = allTopics.filter((t) => !t.parent_topic_id);
      return topics.map((t) => {
        const children = allTopics.filter((c) => c.parent_topic_id === t.id);
        const own = setCountByTopic.get(t.id) ?? 0;
        const fromChildren = children.reduce((sum, c) => sum + (setCountByTopic.get(c.id) ?? 0), 0);
        return { ...t, setCount: own + fromChildren, hasChildren: children.length > 0 };
      });
    },
  });
}

/** Sub-units of a single topic (e.g. Kharidar's "1. Solar System and
 *  Geography" -> its 1.1/1.2/1.3 children), each with its own set count.
 *  Empty when the topic has no sub-units, which the topic page uses to
 *  fall back to listing sets directly. */
export function useChildTopics(topicId: string | undefined) {
  return useQuery({
    queryKey: ["child-topics", topicId],
    enabled: !!topicId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();
      const { data: children, error } = await supabase
        .from("topics")
        .select("id, name_en, name_ne, slug, sort_order")
        .eq("parent_topic_id", topicId!)
        .order("sort_order")
        .order("name_en");
      if (error) throw error;
      if (children.length === 0) return children.map((c) => ({ ...c, setCount: 0 }));

      const { data: sets } = await supabase
        .from("question_sets")
        .select("topic_id, set_questions(count)")
        .in("topic_id", children.map((c) => c.id))
        .eq("status", "published");

      const setCountByTopic = new Map<string, number>();
      for (const s of sets ?? []) {
        if (!s.topic_id) continue;
        setCountByTopic.set(s.topic_id, (setCountByTopic.get(s.topic_id) ?? 0) + 1);
      }
      return children.map((c) => ({ ...c, setCount: setCountByTopic.get(c.id) ?? 0 }));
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

export function useTopicBySlugs(
  categorySlug: string,
  levelSlug: string,
  subjectSlug: string,
  topicSlug: string,
  subtopicSlug?: string,
) {
  return useQuery({
    queryKey: ["topic-by-slugs", categorySlug, levelSlug, subjectSlug, topicSlug, subtopicSlug],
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

      const { data: topic, error: topicErr } = await supabase
        .from("topics")
        .select("id, name_en, name_ne")
        .eq("subject_id", subject.id)
        .eq("slug", topicSlug)
        .single();
      if (topicErr) throw topicErr;

      if (!subtopicSlug) return { category, level, subject, topic, subtopic: null };

      const { data: subtopic, error: subtopicErr } = await supabase
        .from("topics")
        .select("id, name_en, name_ne")
        .eq("parent_topic_id", topic.id)
        .eq("slug", subtopicSlug)
        .single();
      if (subtopicErr) throw subtopicErr;

      return { category, level, subject, topic, subtopic };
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
