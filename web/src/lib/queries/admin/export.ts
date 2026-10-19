import { useQuery } from "@tanstack/react-query";
import Papa from "papaparse";
import { createClient } from "@/lib/supabase/client";
import { IMPORT_FIELDS } from "./import";

/** Chunked .in() lookups, each chunk itself paginated via .range() —
 *  PostgREST silently caps a single response at its configured max row
 *  count (commonly 1000) regardless of how narrow the .in() list is, so
 *  one id-chunk whose rows exceed that (e.g. 500 question ids × up to 5
 *  options each) would otherwise come back truncated with no error.
 *  This project's data (6500+ questions, 26000+ options) crosses that
 *  line easily — confirmed live: without per-chunk pagination, the
 *  full-export CSV silently stopped at exactly 2000 rows. */
async function selectInChunks<T>(
  table: "set_questions" | "questions" | "question_options" | "question_answer_key",
  column: string,
  ids: string[],
  select: string,
  // .range() pagination is only deterministic (no dropped/duplicated
  // rows across pages) with a stable, fully-unique sort — a single
  // non-unique column still lets ties shuffle between pages, so this
  // takes every column needed to make the ordering unique (e.g.
  // set_questions' real key is (set_id, question_id), not just one).
  orderColumns: string[],
  // A .in() filter is sent as a URL query param — confirmed directly
  // against this project's Supabase instance that 500 UUIDs overflows
  // the ~16KB request header limit ("HeadersOverflowError"), which
  // silently produced wrong/partial results instead of a clean error
  // in some environments. 150 UUIDs stays comfortably under that even
  // with a long column-select list alongside it.
  chunkSize = 150,
): Promise<T[]> {
  const supabase = createClient();
  const pageSize = 1000;

  async function fetchChunk(chunk: string[]): Promise<T[]> {
    const chunkOut: T[] = [];
    let page = 0;
    // Pages within one chunk must stay sequential — each one decides
    // whether the next is needed — but separate chunks have no such
    // dependency (see the Promise.all below).
    while (true) {
      let q = supabase.from(table).select(select).in(column, chunk);
      for (const col of orderColumns) q = q.order(col);
      const { data, error } = await q.range(page * pageSize, page * pageSize + pageSize - 1);
      if (error) throw error;
      chunkOut.push(...((data ?? []) as T[]));
      if (!data || data.length < pageSize) break;
      page += 1;
    }
    return chunkOut;
  }

  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += chunkSize) chunks.push(ids.slice(i, i + chunkSize));
  const results = await Promise.all(chunks.map(fetchChunk));
  return results.flat();
}

export type ExportableSet = {
  id: string;
  title_en: string;
  set_number: string | null;
  status: string;
  question_count: number;
  category_name: string;
  subject_name: string;
  topic_name: string;
};

/** Every real set (admin-authored, has a subject), for the export
 *  picker — same "exclude ad-hoc mistake-practice sets" rule as the
 *  Sets admin page. */
export function useExportableSets() {
  return useQuery({
    queryKey: ["exportable-sets"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("question_sets")
        .select(
          "id, title_en, set_number, status, categories(name_en), subjects(name_en), topics(name_en), set_questions(count)",
        )
        .not("subject_id", "is", null)
        .order("title_en");
      if (error) throw error;
      return (
        data as unknown as Array<{
          id: string;
          title_en: string;
          set_number: string | null;
          status: string;
          categories: { name_en: string } | null;
          subjects: { name_en: string } | null;
          topics: { name_en: string } | null;
          set_questions: { count: number }[];
        }>
      ).map(
        (s): ExportableSet => ({
          id: s.id,
          title_en: s.title_en,
          set_number: s.set_number,
          status: s.status,
          question_count: s.set_questions[0]?.count ?? 0,
          category_name: s.categories?.name_en ?? "",
          subject_name: s.subjects?.name_en ?? "",
          topic_name: s.topics?.name_en ?? "",
        }),
      );
    },
  });
}

type TopicRow = { id: string; name_en: string; parent_topic_id: string | null };

/** Walks a topic's own ancestor chain (via parent_topic_id) up to its
 *  subject root, cached per subject so re-walking the same subject's
 *  tree for many sets doesn't re-fetch it. */
function makeTopicPathResolver() {
  const supabase = createClient();
  // Caches the in-flight promise, not just the resolved map — many
  // sets sharing a subject get walked concurrently (see Promise.all
  // below), and without this each would kick off its own duplicate
  // fetch for the same subject before the first one resolved.
  const topicsBySubject = new Map<string, Promise<Map<string, TopicRow>>>();

  function loadSubjectTopics(subjectId: string) {
    const cached = topicsBySubject.get(subjectId);
    if (cached) return cached;
    const promise = Promise.resolve(
      supabase
        .from("topics")
        .select("id, name_en, parent_topic_id")
        .eq("subject_id", subjectId)
        .then(({ data, error }) => {
          if (error) throw error;
          return new Map<string, TopicRow>((data as TopicRow[]).map((t) => [t.id, t]));
        }),
    );
    topicsBySubject.set(subjectId, promise);
    return promise;
  }

  return async function topicChain(subjectId: string, topicId: string | null): Promise<string[]> {
    if (!topicId) return [];
    const map = await loadSubjectTopics(subjectId);
    const chain: string[] = [];
    let cur: string | null = topicId;
    while (cur) {
      const t: TopicRow | undefined = map.get(cur);
      if (!t) break;
      chain.unshift(t.name_en);
      cur = t.parent_topic_id;
    }
    return chain;
  };
}

type QuestionRow = {
  id: string;
  type: "mcq_single" | "mcq_multi" | "true_false" | "fill_blank" | "numeric" | "subjective";
  question_en: string;
  question_ne: string;
  explanation_en: string | null;
  explanation_ne: string | null;
  difficulty: string;
  marks: number;
  negative_marks: number;
  source: string | null;
  year_asked: number | null;
  image_url: string | null;
  primary_language: string;
  status: string;
};
type OptionRow = { question_id: string; label: "A" | "B" | "C" | "D" | "E"; text_en: string; text_ne: string; is_correct: boolean };
type AnswerKeyRow = { question_id: string; correct_text: string | null; correct_numeric: number | null; numeric_tolerance: number | null };

/** Builds one CSV, in the exact same column shape as the import
 *  template (IMPORT_FIELDS), so a downloaded-then-corrected file can be
 *  re-uploaded through the same wizard. Pass setIds to limit it to a
 *  chosen set of sets, or omit for every real set in the question bank. */
export async function exportSetsToCsv(setIds?: string[]): Promise<string> {
  const supabase = createClient();

  type SetRow = {
    id: string;
    title_en: string;
    title_ne: string;
    set_number: string | null;
    subject_id: string;
    topic_id: string | null;
    categories: { name_en: string } | null;
    subjects: { name_en: string } | null;
  };
  const sets: SetRow[] = [];
  {
    let page = 0;
    const pageSize = 1000;
    while (true) {
      let setsQuery = supabase
        .from("question_sets")
        .select("id, title_en, title_ne, set_number, subject_id, topic_id, categories(name_en), subjects(name_en)")
        .not("subject_id", "is", null)
        .order("title_en")
        .order("id")
        .range(page * pageSize, page * pageSize + pageSize - 1);
      if (setIds && setIds.length > 0) setsQuery = setsQuery.in("id", setIds);
      const { data, error } = await setsQuery;
      if (error) throw error;
      sets.push(...((data ?? []) as unknown as SetRow[]));
      if (!data || data.length < pageSize) break;
      page += 1;
    }
  }
  if (sets.length === 0) return Papa.unparse({ fields: [...IMPORT_FIELDS], data: [] });

  const topicChain = makeTopicPathResolver();
  const topicPathBySet = new Map<string, string>();
  await Promise.all(
    sets.map(async (s) => {
      const chain = await topicChain(s.subject_id, s.topic_id);
      const path = [s.categories?.name_en, s.subjects?.name_en, ...chain].filter(Boolean).join(" > ");
      topicPathBySet.set(s.id, path);
    }),
  );

  const setQuestionRows = await selectInChunks<{ set_id: string; question_id: string; sort_order: number }>(
    "set_questions",
    "set_id",
    sets.map((s) => s.id),
    "set_id, question_id, sort_order",
    ["set_id", "question_id"],
  );
  setQuestionRows.sort((a, b) => a.sort_order - b.sort_order);

  const questionIds = [...new Set(setQuestionRows.map((r) => r.question_id))];
  // These three only ever depend on questionIds, not on each other —
  // fetching them one after another was most of this function's wall
  // time against a remote DB; run them concurrently instead.
  const [questions, options, answerKeys] = await Promise.all([
    selectInChunks<QuestionRow>(
      "questions",
      "id",
      questionIds,
      "id, type, question_en, question_ne, explanation_en, explanation_ne, difficulty, marks, negative_marks, source, year_asked, image_url, primary_language, status",
      ["id"],
    ),
    selectInChunks<OptionRow>(
      "question_options",
      "question_id",
      questionIds,
      "question_id, label, text_en, text_ne, is_correct",
      // (question_id, label) is this table's real unique constraint.
      ["question_id", "label"],
    ),
    selectInChunks<AnswerKeyRow>(
      "question_answer_key",
      "question_id",
      questionIds,
      "question_id, correct_text, correct_numeric, numeric_tolerance",
      ["question_id"],
    ),
  ]);
  const questionById = new Map(questions.map((q) => [q.id, q]));
  const optionsByQuestion = new Map<string, OptionRow[]>();
  for (const o of options) {
    if (!optionsByQuestion.has(o.question_id)) optionsByQuestion.set(o.question_id, []);
    optionsByQuestion.get(o.question_id)!.push(o);
  }
  const answerKeyByQuestion = new Map(answerKeys.map((k) => [k.question_id, k]));

  const setById = new Map(sets.map((s) => [s.id, s]));
  const csvRows: string[][] = [];

  for (const sq of setQuestionRows) {
    const set = setById.get(sq.set_id);
    const q = questionById.get(sq.question_id);
    if (!set || !q) continue;
    const opts = (optionsByQuestion.get(q.id) ?? []).sort((a, b) => a.label.localeCompare(b.label));
    const optByLabel = new Map(opts.map((o) => [o.label, o]));
    const key = answerKeyByQuestion.get(q.id);

    let correctOptions = "";
    if (q.type === "true_false") {
      const aCorrect = optByLabel.get("A")?.is_correct;
      correctOptions = aCorrect ? "true" : "false";
    } else if (q.type === "mcq_single" || q.type === "mcq_multi") {
      correctOptions = opts
        .filter((o) => o.is_correct)
        .map((o) => o.label)
        .join(",");
    }

    const row: Record<(typeof IMPORT_FIELDS)[number], string> = {
      question_type: q.type,
      body_en: q.question_en ?? "",
      body_ne: q.question_ne ?? "",
      primary_language: q.primary_language ?? "",
      option_a_en: optByLabel.get("A")?.text_en ?? "",
      option_a_ne: optByLabel.get("A")?.text_ne ?? "",
      option_b_en: optByLabel.get("B")?.text_en ?? "",
      option_b_ne: optByLabel.get("B")?.text_ne ?? "",
      option_c_en: optByLabel.get("C")?.text_en ?? "",
      option_c_ne: optByLabel.get("C")?.text_ne ?? "",
      option_d_en: optByLabel.get("D")?.text_en ?? "",
      option_d_ne: optByLabel.get("D")?.text_ne ?? "",
      option_e_en: optByLabel.get("E")?.text_en ?? "",
      option_e_ne: optByLabel.get("E")?.text_ne ?? "",
      correct_options: correctOptions,
      correct_text: key?.correct_text ?? "",
      correct_numeric: key?.correct_numeric != null ? String(key.correct_numeric) : "",
      numeric_tolerance: key?.numeric_tolerance != null ? String(key.numeric_tolerance) : "",
      explanation_en: q.explanation_en ?? "",
      explanation_ne: q.explanation_ne ?? "",
      difficulty: q.difficulty ?? "",
      marks: String(q.marks ?? ""),
      negative_marks: String(q.negative_marks ?? ""),
      topic_path: topicPathBySet.get(set.id) ?? "",
      source: q.source ?? "",
      year_asked: q.year_asked != null ? String(q.year_asked) : "",
      image_url: q.image_url ?? "",
      status: q.status ?? "",
      set_number: set.set_number ?? "",
      set_title_en: set.title_en ?? "",
      set_title_ne: set.title_ne ?? "",
    };
    csvRows.push(IMPORT_FIELDS.map((f) => row[f]));
  }

  return Papa.unparse({ fields: [...IMPORT_FIELDS], data: csvRows });
}

export function downloadCsv(csv: string, filename: string) {
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
