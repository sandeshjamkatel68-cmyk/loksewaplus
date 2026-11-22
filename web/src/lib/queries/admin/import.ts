import { useMutation, useQueryClient } from "@tanstack/react-query";
import Papa from "papaparse";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export const IMPORT_FIELDS = [
  "question_type",
  "body_en",
  "body_ne",
  "primary_language",
  "option_a_en",
  "option_a_ne",
  "option_b_en",
  "option_b_ne",
  "option_c_en",
  "option_c_ne",
  "option_d_en",
  "option_d_ne",
  "option_e_en",
  "option_e_ne",
  "correct_options",
  "correct_text",
  "correct_numeric",
  "numeric_tolerance",
  "explanation_en",
  "explanation_ne",
  "difficulty",
  "marks",
  "negative_marks",
  "topic_path",
  "source",
  "year_asked",
  "image_url",
  "status",
  "set_number",
  "set_title_en",
  "set_title_ne",
] as const;

export type ImportField = (typeof IMPORT_FIELDS)[number];

const REQUIRED_FIELDS: ImportField[] = [
  "question_type",
  "body_en",
  "body_ne",
  "difficulty",
  "marks",
  "topic_path",
  "status",
];

const QUESTION_TYPES = new Set(["mcq_single", "mcq_multi", "true_false", "fill_blank", "numeric"]);
const DIFFICULTIES = new Set(["easy", "medium", "hard"]);
const STATUSES = new Set(["draft", "in_review", "published", "retired"]);
const OPTION_LETTERS = ["A", "B", "C", "D", "E"] as const;
const TRUE_FALSE_OPTIONS = [
  { label: "A" as const, textEn: "True", textNe: "सत्य" },
  { label: "B" as const, textEn: "False", textNe: "गलत" },
];

export type ParsedFile = { headers: string[]; rows: Record<string, string>[] };

export async function parseImportFile(file: File): Promise<ParsedFile> {
  const ext = file.name.split(".").pop()?.toLowerCase();

  if (ext === "xlsx" || ext === "xls") {
    const XLSX = await import("xlsx");
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { defval: "", raw: false });
    const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
    return { headers, rows };
  }

  const text = await file.text();
  const result = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
  const headers = result.meta.fields ?? [];
  return { headers, rows: result.data };
}

/** Best-effort starting guess: exact/normalized name match against known field keys. */
export function guessMapping(headers: string[]): Partial<Record<ImportField, string>> {
  const mapping: Partial<Record<ImportField, string>> = {};
  for (const field of IMPORT_FIELDS) {
    const match = headers.find((h) => h.trim().toLowerCase().replace(/[\s-]+/g, "_") === field);
    if (match) mapping[field] = match;
  }
  return mapping;
}

export type MappedQuestion = {
  rowNumber: number;
  questionEn: string;
  questionNe: string;
  type: "mcq_single" | "mcq_multi" | "true_false" | "fill_blank" | "numeric";
  primaryLanguage: "en" | "ne" | null;
  options: { label: "A" | "B" | "C" | "D" | "E"; textEn: string; textNe: string }[];
  correctLabels: ("A" | "B" | "C" | "D" | "E")[];
  correctText: string;
  correctNumeric: number | null;
  numericTolerance: number;
  explanationEn: string;
  explanationNe: string;
  difficulty: "easy" | "medium" | "hard";
  marks: number;
  negativeMarks: number;
  category: string;
  subject: string;
  /** Everything after Category > Subject in topic_path, one entry per
   *  nested level (e.g. ["Topic Wise MCQ", "Model Set 3"]), matches
   *  the topics table's own arbitrary-depth nesting (parent_topic_id),
   *  so a CSV can land exactly where a syllabus subtree needs it
   *  instead of being forced into one flat topic under the subject. */
  topicPath: string[];
  source: string;
  yearAsked: number | null;
  imageUrl: string;
  status: "draft" | "in_review" | "published" | "retired";
  setNumber: string;
  setTitleEn: string;
  setTitleNe: string;
};

export type ValidationError = { row: number; field: string; message: string };

export function validateRows(
  rows: Record<string, string>[],
  mapping: Partial<Record<ImportField, string>>,
): { valid: MappedQuestion[]; errors: ValidationError[] } {
  const valid: MappedQuestion[] = [];
  const errors: ValidationError[] = [];

  rows.forEach((row, i) => {
    const rowNumber = i + 1;
    const get = (field: ImportField) => (mapping[field] ? (row[mapping[field]!] ?? "").trim() : "");
    const rowErrors: ValidationError[] = [];
    const fail = (field: string, message: string) => rowErrors.push({ row: rowNumber, field, message });

    for (const field of REQUIRED_FIELDS) {
      if (!get(field)) fail(field, "Required field is empty");
    }

    const type = get("question_type").toLowerCase();
    if (get("question_type") && !QUESTION_TYPES.has(type)) {
      fail("question_type", `"${get("question_type")}" must be one of mcq_single, mcq_multi, true_false, fill_blank, numeric`);
    }

    const difficulty = get("difficulty").toLowerCase();
    if (get("difficulty") && !DIFFICULTIES.has(difficulty)) {
      fail("difficulty", `"${get("difficulty")}" is not easy/medium/hard`);
    }

    const status = (get("status") || "draft").toLowerCase();
    if (get("status") && !STATUSES.has(status)) {
      fail("status", `"${get("status")}" is not draft/in_review/published/retired`);
    }

    const marksRaw = get("marks");
    const marks = marksRaw ? Number(marksRaw) : 2;
    if (marksRaw && (Number.isNaN(marks) || marks <= 0)) {
      fail("marks", "Marks must be a positive number");
    }

    const negativeMarksRaw = get("negative_marks");
    const negativeMarks = negativeMarksRaw ? Number(negativeMarksRaw) : 0.5;
    if (negativeMarksRaw && Number.isNaN(negativeMarks)) {
      fail("negative_marks", "Negative marks must be a number");
    }

    const yearAskedRaw = get("year_asked");
    const yearAsked = yearAskedRaw ? Number(yearAskedRaw) : null;
    if (yearAskedRaw && (Number.isNaN(yearAsked) || !Number.isInteger(yearAsked))) {
      fail("year_asked", "Year asked must be a whole number");
    }

    const primaryLanguageRaw = get("primary_language").toLowerCase();
    if (primaryLanguageRaw && primaryLanguageRaw !== "en" && primaryLanguageRaw !== "ne") {
      fail("primary_language", `"${get("primary_language")}" must be en or ne`);
    }

    // Category > Subject > Topic[ > SubTopic > ...], no separate Level
    // segment (every category gets one hidden "General" level under the
    // hood, never shown to a CSV author or a browsing student). Anything
    // past the second ">" nests as real sub-topics, one per segment, the
    // same arbitrary-depth structure the app already uses for deep
    // syllabus trees (e.g. Section Officer > English Language
    // Competence Test > Topic Wise MCQ > Model Set 3 is a 2-segment
    // topic path under that subject).
    const topicPathRaw = get("topic_path");
    const topicParts = topicPathRaw.split(">").map((p) => p.trim()).filter(Boolean);
    if (topicPathRaw && topicParts.length < 3) {
      fail("topic_path", `Expected "Category > Subject > Topic" (or deeper, e.g. "Category > Subject > Topic > Sub-topic"), got ${topicParts.length} segment(s)`);
    }

    // A row whose topic_path would nest a new topic under one that
    // already holds sets directly is never rejected, the commit-time
    // resolver (makeTaxonomyResolver) auto-collapses that extra segment
    // onto the existing topic instead, and reports it on the
    // import-complete screen. See that function for why.

    let options: { label: "A" | "B" | "C" | "D" | "E"; textEn: string; textNe: string }[] = [];
    let correctLabels: ("A" | "B" | "C" | "D" | "E")[] = [];
    let correctText = "";
    let correctNumeric: number | null = null;
    const numericToleranceRaw = get("numeric_tolerance");
    const numericTolerance = numericToleranceRaw ? Number(numericToleranceRaw) : 0;

    if (type === "mcq_single" || type === "mcq_multi") {
      for (const letter of OPTION_LETTERS) {
        const textEn = get(`option_${letter.toLowerCase()}_en` as ImportField);
        const textNe = get(`option_${letter.toLowerCase()}_ne` as ImportField);
        if (textEn && textNe) options.push({ label: letter, textEn, textNe });
      }
      if (options.length < 2) fail("options", "At least 2 complete options (A, B) are required");

      const rawLabels = get("correct_options").toUpperCase().split(",").map((s) => s.trim()).filter(Boolean);
      const labels = rawLabels.filter((l): l is (typeof OPTION_LETTERS)[number] => (OPTION_LETTERS as readonly string[]).includes(l));
      if (rawLabels.length === 0) {
        fail("correct_options", "Required field is empty");
      } else if (labels.length !== rawLabels.length) {
        fail("correct_options", `"${get("correct_options")}" contains a letter outside A-E`);
      } else if (type === "mcq_single" && labels.length !== 1) {
        fail("correct_options", "mcq_single requires exactly one correct option");
      } else if (labels.some((l) => !options.some((o) => o.label === l))) {
        fail("correct_options", "References an option with no text for this row");
      } else {
        correctLabels = labels;
      }
    } else if (type === "true_false") {
      options = TRUE_FALSE_OPTIONS;
      const raw = get("correct_options").toLowerCase();
      if (raw !== "true" && raw !== "false") {
        fail("correct_options", `"${get("correct_options")}" must be true or false for a true_false row`);
      } else {
        correctLabels = [raw === "true" ? "A" : "B"];
      }
    } else if (type === "fill_blank") {
      correctText = get("correct_text");
      if (!correctText) fail("correct_text", "Required field is empty");
    } else if (type === "numeric") {
      const raw = get("correct_numeric");
      correctNumeric = raw ? Number(raw) : null;
      if (!raw) {
        fail("correct_numeric", "Required field is empty");
      } else if (Number.isNaN(correctNumeric)) {
        fail("correct_numeric", `"${raw}" is not a number`);
      }
      if (numericToleranceRaw && Number.isNaN(numericTolerance)) {
        fail("numeric_tolerance", "Numeric tolerance must be a number");
      }
    }

    errors.push(...rowErrors);

    if (rowErrors.length === 0) {
      valid.push({
        rowNumber,
        questionEn: get("body_en"),
        questionNe: get("body_ne"),
        type: type as MappedQuestion["type"],
        primaryLanguage: (primaryLanguageRaw || null) as MappedQuestion["primaryLanguage"],
        options,
        correctLabels,
        correctText,
        correctNumeric,
        numericTolerance,
        explanationEn: get("explanation_en"),
        explanationNe: get("explanation_ne"),
        difficulty: difficulty as MappedQuestion["difficulty"],
        marks,
        negativeMarks,
        category: topicParts[0],
        subject: topicParts[1],
        topicPath: topicParts.slice(2),
        source: get("source"),
        yearAsked,
        imageUrl: get("image_url"),
        status: status as MappedQuestion["status"],
        setNumber: get("set_number"),
        setTitleEn: get("set_title_en"),
        setTitleNe: get("set_title_ne"),
      });
    }
  });

  return { valid, errors };
}

/**
 * Checks every valid row's topic_path Category and Subject segments
 * against what actually exists in the DB, and fails the row instead of
 * silently letting the importer auto-create a near-miss duplicate.
 * Category and Subject are a small, curated set (every real Pretest
 * chapter is already there), a CSV that doesn't hit one exactly
 * almost always means stale/mistyped text (e.g. the category's old
 * name before a rename), not a genuinely new chapter. Topic is left
 * alone: sub-topics are numerous enough, and legitimately added to,
 * that auto-creating one is still the right default.
 */
export async function validateTaxonomyAgainstDb(rows: MappedQuestion[]): Promise<ValidationError[]> {
  const supabase = createClient();
  const errors: ValidationError[] = [];
  if (rows.length === 0) return errors;

  const [{ data: categories }, { data: levels }, { data: subjects }] = await Promise.all([
    supabase.from("categories").select("id, name_en"),
    supabase.from("levels").select("id, category_id"),
    supabase.from("subjects").select("id, name_en, level_id"),
  ]);
  if (!categories || !levels || !subjects) return errors;

  const categoryNames = categories.map((c) => c.name_en).sort();
  const catByLowerName = new Map(categories.map((c) => [c.name_en.toLowerCase(), c]));
  const categoryIdByLevelId = new Map(levels.map((l) => [l.id, l.category_id]));

  // subject name -> its category id (a subject only ever belongs to one
  // category in practice, the hidden "General" level convention).
  const subjectsByCategoryId = new Map<string, string[]>();
  const validSubjectKeys = new Set<string>();
  const subjectIdByKey = new Map<string, string>();
  for (const s of subjects) {
    const categoryId = categoryIdByLevelId.get(s.level_id);
    if (!categoryId) continue;
    const key = `${categoryId}:${s.name_en.toLowerCase()}`;
    validSubjectKeys.add(key);
    subjectIdByKey.set(key, s.id);
    (subjectsByCategoryId.get(categoryId) ?? subjectsByCategoryId.set(categoryId, []).get(categoryId)!).push(s.name_en);
  }

  for (const row of rows) {
    const category = catByLowerName.get(row.category.toLowerCase());
    if (!category) {
      const suggestion = closestMatch(row.category, categoryNames);
      errors.push({
        row: row.rowNumber,
        field: "topic_path",
        message:
          `Category "${row.category}" doesn't exist. This would silently create a new duplicate category instead of landing in the right one.` +
          (suggestion ? ` Did you mean "${suggestion}"?` : "") +
          ` Existing categories: ${categoryNames.join(", ")}.`,
      });
      continue;
    }
    const subjectKey = `${category.id}:${row.subject.toLowerCase()}`;
    const subjectId = subjectIdByKey.get(subjectKey);
    if (!subjectId) {
      const existingList = (subjectsByCategoryId.get(category.id) ?? []).sort();
      const suggestion = closestMatch(row.subject, existingList);
      errors.push({
        row: row.rowNumber,
        field: "topic_path",
        message:
          `Subject "${row.subject}" doesn't exist under "${category.name_en}". This would silently create a new duplicate subject instead of landing in the right one.` +
          (suggestion ? ` Did you mean "${suggestion}"?` : "") +
          ` Existing subjects there: ${existingList.join(", ") || "(none yet)"}.`,
      });
      continue;
    }
  }

  return errors;
}

/** Classic edit-distance, used only to surface a "did you mean...?"
 *  suggestion on a taxonomy mismatch: a mistyped or stale category/
 *  subject name is the overwhelmingly common case, not a genuinely new
 *  one, so pointing at the nearest existing name saves a trip to the
 *  Taxonomy page to copy-paste the exact spelling. */
function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

function closestMatch(target: string, candidates: string[]): string | null {
  if (candidates.length === 0) return null;
  const t = target.toLowerCase();
  let best = candidates[0];
  let bestDist = levenshtein(t, best.toLowerCase());
  for (const c of candidates.slice(1)) {
    const d = levenshtein(t, c.toLowerCase());
    if (d < bestDist) {
      best = c;
      bestDist = d;
    }
  }
  // Only surface it as a real suggestion when it's close enough to be
  // plausibly the same word, otherwise "did you mean X" for a totally
  // unrelated name is more confusing than helpful.
  return bestDist <= Math.max(3, Math.ceil(target.length * 0.4)) ? best : null;
}

export function errorsToCsv(errors: ValidationError[]): string {
  return Papa.unparse({
    fields: ["row", "field", "message"],
    data: errors.map((e) => [e.row, e.field, e.message]),
  });
}

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9ऀ-ॿ]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

type TaxonomyCreated = { categories: string[]; levels: string[]; subjects: string[]; topics: string[] };
type FuzzyTopicMatch = { typed: string; matchedTo: string };
type CollapsedTopicSegment = { typed: string; landedOn: string };

/** Finds each taxonomy node by name (case-insensitive), creating it (and its ancestors) if missing. Cache keyed by "level:name" scopes lookups within one import run. */
function makeTaxonomyResolver() {
  const cache = new Map<string, string>();
  const created: TaxonomyCreated = { categories: [], levels: [], subjects: [], topics: [] };
  const fuzzyTopicMatches: FuzzyTopicMatch[] = [];
  const collapsedSegments: CollapsedTopicSegment[] = [];

  async function resolve(categoryName: string, subjectName: string, topicPath: string[]) {
    const supabase = createClient();

    // Category is never auto-created here, validateTaxonomyAgainstDb
    // already blocks the commit step for any row whose category isn't
    // an exact match, so reaching this with an unknown name means that
    // gate was bypassed. Fail loudly instead of silently spawning a
    // duplicate category (see this file's git history for how many
    // times that exact mistake has happened).
    const categoryId = await findOrCreate(
      cache,
      `category:${categoryName}`,
      async () => {
        const { data } = await supabase.from("categories").select("id").ilike("name_en", categoryName).maybeSingle();
        return data?.id ?? null;
      },
      async () => {
        throw new Error(`Category "${categoryName}" doesn't exist. Re-run validation before committing.`);
      },
    );

    // One hidden level per category, the schema still models Category
    // > Level > Subject, but CSV authors and browsing students only
    // ever deal with Category > Subject > Set. "General" here is never
    // shown as a pickable step anywhere in the app.
    const levelId = await findOrCreate(
      cache,
      `level:${categoryId}`,
      async () => {
        const { data } = await supabase.from("levels").select("id").eq("category_id", categoryId).order("sort_order").limit(1).maybeSingle();
        return data?.id ?? null;
      },
      async () => {
        const { data, error } = await supabase
          .from("levels")
          .insert({ category_id: categoryId, name_en: "General", name_ne: "General", slug: "general" })
          .select("id")
          .single();
        if (error) throw error;
        created.levels.push("General");
        return data.id;
      },
    );

    // Subject is likewise never auto-created, same reasoning as
    // category above.
    const subjectId = await findOrCreate(
      cache,
      `subject:${levelId}:${subjectName}`,
      async () => {
        const { data } = await supabase.from("subjects").select("id").eq("level_id", levelId).ilike("name_en", subjectName).maybeSingle();
        return data?.id ?? null;
      },
      async () => {
        throw new Error(`Subject "${subjectName}" doesn't exist under this category. Re-run validation before committing.`);
      },
    );

    // Walk the topic path one segment at a time, nesting each under the
    // previous one (parent_topic_id), same arbitrary-depth structure
    // as the rest of the taxonomy, so "Topic Wise MCQ > Model Set 3"
    // creates/reuses "Topic Wise MCQ" then nests "Model Set 3" under it,
    // instead of one flat topic per row like the old 3-segment-only
    // importer did.
    let parentTopicId: string | null = null;
    let parentTopicName = "";
    let topicId = "";
    for (let i = 0; i < topicPath.length; i++) {
      const topicName = topicPath[i];

      // Never let a set-holding topic also gain a child topic: if the
      // parent we're about to nest under already has sets directly on
      // it, stop here and land on that parent instead of creating or
      // descending into a new child -- whatever the rest of the path
      // says, however it's worded. This is a silent, automatic fix, not
      // a validation error: an extra topic_path segment splitting a
      // topic's sets across a stray near-empty child is what actually
      // happened in production every time this came up, so there's no
      // real case where creating that child was the right call.
      if (parentTopicId) {
        const { count } = await supabase
          .from("question_sets")
          .select("*", { count: "exact", head: true })
          .eq("topic_id", parentTopicId);
        if (count && count > 0) {
          collapsedSegments.push({ typed: topicPath.slice(i).join(" > "), landedOn: parentTopicName });
          break;
        }
      }

      const cacheKey = `topic:${subjectId}:${parentTopicId ?? "root"}:${topicName.toLowerCase()}`;
      topicId = await findOrCreate(
        cache,
        cacheKey,
        async () => {
          // Exact (case-insensitive) match first. Falling short of that,
          // check this topic's actual siblings (same subject + same
          // parent) for a close spelling/wording match and reuse it
          // instead of silently spawning a near-duplicate, this is
          // exactly how "Previous Year MCQ" and a later "previous year"
          // ended up as two different topics with sets split across
          // them. Only a genuinely new name (no close sibling) creates
          // a new topic, same as before.
          let siblingsQuery = supabase.from("topics").select("id, name_en").eq("subject_id", subjectId);
          siblingsQuery = parentTopicId ? siblingsQuery.eq("parent_topic_id", parentTopicId) : siblingsQuery.is("parent_topic_id", null);
          const { data: siblings } = await siblingsQuery;
          if (!siblings || siblings.length === 0) return null;

          const exact = siblings.find((sib) => sib.name_en.toLowerCase() === topicName.toLowerCase());
          if (exact) return exact.id;

          const matchName = closestMatch(topicName, siblings.map((sib) => sib.name_en));
          const reused = matchName ? siblings.find((sib) => sib.name_en === matchName) : undefined;
          if (reused) fuzzyTopicMatches.push({ typed: topicName, matchedTo: reused.name_en });
          return reused?.id ?? null;
        },
        async () => {
          const { data, error } = await supabase
            .from("topics")
            .insert({ subject_id: subjectId, parent_topic_id: parentTopicId, name_en: topicName, name_ne: topicName, slug: slugify(topicName) })
            .select("id")
            .single();
          if (error) throw error;
          created.topics.push(topicName);
          return data.id;
        },
      );
      parentTopicId = topicId;
      parentTopicName = topicName;
    }

    return { categoryId, levelId, subjectId, topicId };
  }

  return { resolve, created, fuzzyTopicMatches, collapsedSegments };
}

type SetCreated = { titleEn: string; setNumber: string }[];

/**
 * Finds or creates a question_set for one (topicId, setNumber) pair,
 * mirroring the taxonomy resolver's cache-then-create pattern. Keyed
 * by topic, not subject: two different topics under the same subject
 * can each have their own "Set 1" without colliding, matching how a
 * real syllabus numbers practice sets per topic within a chapter. New
 * sets land as drafts regardless of the row's own question status, a
 * set being playable is a separate, explicit publish action (see
 * admin/sets), not implied by its questions being published.
 */
function makeSetResolver() {
  const cache = new Map<string, { id: string; nextSortOrder: number }>();
  const created: SetCreated = [];
  // One entry per pre-existing set this run touches (never for a set
  // created by this same run), the CSV's set_number is the only thing
  // that decides where a row lands, so a stale/copy-pasted number
  // silently piles new questions onto an unrelated set instead of
  // erroring. Surfaced non-blockingly after commit so that mistake is
  // visible immediately instead of discovered days later as a bloated
  // set, see this file's git history for exactly that happening twice.
  const appendedExisting = new Map<string, { titleEn: string; previousCount: number }>();

  async function resolve(input: {
    categoryId: string;
    levelId: string;
    subjectId: string;
    subjectName: string;
    topicId: string;
    topicName: string;
    setNumber: string;
    titleEn: string;
    titleNe: string;
  }): Promise<{ id: string; sortOrder: number }> {
    const supabase = createClient();
    const key = `${input.topicId}:${input.setNumber}`;
    const cached = cache.get(key);
    if (cached) {
      cached.nextSortOrder += 1;
      return { id: cached.id, sortOrder: cached.nextSortOrder };
    }

    const { data: existing } = await supabase
      .from("question_sets")
      .select("id, title_en, set_questions(sort_order)")
      .eq("topic_id", input.topicId)
      .eq("set_number", input.setNumber)
      .maybeSingle();

    let setId: string;
    let maxSortOrder = 0;

    if (existing) {
      setId = existing.id;
      const orders = (existing.set_questions as { sort_order: number }[] | null) ?? [];
      maxSortOrder = orders.reduce((max, o) => Math.max(max, o.sort_order), 0);
      if (maxSortOrder > 0) {
        appendedExisting.set(setId, { titleEn: existing.title_en, previousCount: orders.length });
      }
    } else {
      const titleEn = input.titleEn || `${input.topicName} Set ${input.setNumber}`;
      const titleNe = input.titleNe || `${input.topicName} सेट ${input.setNumber}`;
      const slug = await uniqueSetSlug(slugify(`${input.subjectName}-${input.topicName}-set-${input.setNumber}`));

      const { data, error } = await supabase
        .from("question_sets")
        .insert({
          title_en: titleEn,
          title_ne: titleNe,
          slug,
          category_id: input.categoryId,
          level_id: input.levelId,
          subject_id: input.subjectId,
          topic_id: input.topicId,
          set_number: input.setNumber,
          status: "draft",
        })
        .select("id")
        .single();
      if (error) throw error;
      setId = data.id;
      created.push({ titleEn, setNumber: input.setNumber });
    }

    cache.set(key, { id: setId, nextSortOrder: maxSortOrder + 1 });
    return { id: setId, sortOrder: maxSortOrder + 1 };
  }

  return { resolve, created, appendedExisting };
}

const AUTO_SET_CHUNK_SIZE = 20;

/**
 * Assigns a set_number automatically for rows that leave the column
 * blank, filling sets in chunks of AUTO_SET_CHUNK_SIZE questions per
 * topic (in CSV row order), the last set for a topic naturally gets
 * whatever remainder doesn't fill a full chunk. Resumes correctly
 * across separate import runs: the first row for a given topic looks
 * up that topic's existing sets and continues from wherever the
 * highest-numbered one left off, topping it up before starting a new
 * one, instead of restarting at Set 1 every time.
 */
function makeAutoSetChunker(chunkSize = AUTO_SET_CHUNK_SIZE) {
  const cache = new Map<string, { setNumber: number; countInSet: number }>();

  async function nextSetNumber(topicId: string): Promise<string> {
    let state = cache.get(topicId);
    if (!state) {
      const supabase = createClient();
      const { data: existingSets } = await supabase
        .from("question_sets")
        .select("set_number, set_questions(count)")
        .eq("topic_id", topicId);

      let maxNum = 0;
      let countInMax = 0;
      for (const s of (existingSets ?? []) as { set_number: string | null; set_questions: { count: number }[] }[]) {
        const n = Number(s.set_number);
        if (!Number.isNaN(n) && n > maxNum) {
          maxNum = n;
          countInMax = s.set_questions?.[0]?.count ?? 0;
        }
      }

      state =
        maxNum === 0
          ? { setNumber: 1, countInSet: 0 }
          : countInMax < chunkSize
            ? { setNumber: maxNum, countInSet: countInMax }
            : { setNumber: maxNum + 1, countInSet: 0 };
      cache.set(topicId, state);
    }

    if (state.countInSet >= chunkSize) {
      state.setNumber += 1;
      state.countInSet = 0;
    }
    state.countInSet += 1;
    return String(state.setNumber);
  }

  return { nextSetNumber };
}

async function uniqueSetSlug(base: string): Promise<string> {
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

async function findOrCreate(
  cache: Map<string, string>,
  key: string,
  find: () => Promise<string | null>,
  create: () => Promise<string>,
): Promise<string> {
  const cached = cache.get(key);
  if (cached) return cached;
  const found = await find();
  const id = found ?? (await create());
  cache.set(key, id);
  return id;
}

export type CommitProgress = { done: number; total: number };

export function useCommitImport() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      filename: string;
      rows: MappedQuestion[];
      totalRowCount: number;
      errorCount: number;
      onProgress?: (progress: CommitProgress) => void;
    }) => {
      if (!user) throw new Error("Not signed in");
      const supabase = createClient();

      const { error: rateLimitErr } = await supabase.rpc("check_import_rate_limit");
      if (rateLimitErr) throw rateLimitErr;

      const taxonomy = makeTaxonomyResolver();
      const sets = makeSetResolver();
      const autoChunker = makeAutoSetChunker();
      const touchedSetIds = new Set<string>();

      // Re-uploading the same CSV is a completely normal, common action,
      // retrying after fixing one bad row, or just re-running the same
      // file by habit, and must be a safe no-op, never a duplicate-bomb.
      // This is what let one set balloon to 135 questions in production:
      // the same file was imported five separate times and every run
      // blindly inserted another copy of every question. Cached per set
      // (fetched once, updated locally as rows are added within this same
      // run) so a large CSV targeting one set doesn't re-fetch it every row.
      const normalizeQuestionText = (t: string) => t.toLowerCase().replace(/\s+/g, " ").trim();
      const existingTextsBySet = new Map<string, Set<string>>();
      async function textsAlreadyInSet(setId: string): Promise<Set<string>> {
        const cached = existingTextsBySet.get(setId);
        if (cached) return cached;
        const { data } = await supabase
          .from("set_questions")
          .select("questions(question_en)")
          .eq("set_id", setId);
        const texts = new Set(
          (data ?? []).map((r) => normalizeQuestionText((r.questions as unknown as { question_en: string }).question_en)),
        );
        existingTextsBySet.set(setId, texts);
        return texts;
      }

      let successCount = 0;
      const skippedDuplicates: { row: number; text: string }[] = [];
      const createdQuestionIds: string[] = [];
      const insertedCountBySet = new Map<string, number>();
      for (const row of input.rows) {
        const { categoryId, levelId, subjectId, topicId } = await taxonomy.resolve(
          row.category,
          row.subject,
          row.topicPath,
        );

        // Set membership is resolved before creating the question, not
        // after, specifically so the duplicate check below can run before
        // ever inserting a row.
        const setNumber = row.setNumber || (await autoChunker.nextSetNumber(topicId));
        const { id: setId, sortOrder } = await sets.resolve({
          categoryId,
          levelId,
          subjectId,
          subjectName: row.subject,
          topicId,
          topicName: row.topicPath[row.topicPath.length - 1],
          setNumber,
          titleEn: row.setTitleEn,
          titleNe: row.setTitleNe,
        });
        touchedSetIds.add(setId);

        const normalizedBody = normalizeQuestionText(row.questionEn);
        const existingTexts = await textsAlreadyInSet(setId);
        if (existingTexts.has(normalizedBody)) {
          skippedDuplicates.push({ row: row.rowNumber, text: row.questionEn.slice(0, 80) });
          successCount += 1;
          input.onProgress?.({ done: successCount, total: input.rows.length });
          continue;
        }

        const { data: question, error: qErr } = await supabase
          .from("questions")
          .insert({
            type: row.type,
            question_en: row.questionEn,
            question_ne: row.questionNe,
            explanation_en: row.explanationEn,
            explanation_ne: row.explanationNe,
            difficulty: row.difficulty,
            marks: row.marks,
            negative_marks: row.negativeMarks,
            source: row.source || null,
            image_url: row.imageUrl || null,
            year_asked: row.yearAsked,
            primary_language: row.primaryLanguage,
            status: row.status,
            created_by: user.id,
          })
          .select()
          .single();
        if (qErr) throw qErr;
        existingTexts.add(normalizedBody);

        if (row.type === "mcq_single" || row.type === "mcq_multi" || row.type === "true_false") {
          const { error: optErr } = await supabase.from("question_options").insert(
            row.options.map((o, i) => ({
              question_id: question.id,
              label: o.label,
              text_en: o.textEn,
              text_ne: o.textNe,
              is_correct: row.correctLabels.includes(o.label),
              sort_order: i + 1,
            })),
          );
          if (optErr) throw optErr;
        } else if (row.type === "fill_blank") {
          const { error: keyErr } = await supabase
            .from("question_answer_key")
            .insert({ question_id: question.id, correct_text: row.correctText });
          if (keyErr) throw keyErr;
        } else if (row.type === "numeric") {
          const { error: keyErr } = await supabase.from("question_answer_key").insert({
            question_id: question.id,
            correct_numeric: row.correctNumeric,
            numeric_tolerance: row.numericTolerance,
          });
          if (keyErr) throw keyErr;
        }

        const { error: topicErr } = await supabase.from("question_topics").insert({ question_id: question.id, topic_id: topicId });
        if (topicErr) throw topicErr;

        const { error: setQErr } = await supabase
          .from("set_questions")
          .insert({ set_id: setId, question_id: question.id, sort_order: sortOrder });
        if (setQErr) throw setQErr;

        createdQuestionIds.push(question.id);
        insertedCountBySet.set(setId, (insertedCountBySet.get(setId) ?? 0) + 1);
        successCount += 1;
        input.onProgress?.({ done: successCount, total: input.rows.length });
      }

      for (const setId of touchedSetIds) {
        const { data: setQuestions } = await supabase
          .from("set_questions")
          .select("marks_override, questions(marks)")
          .eq("set_id", setId);
        const total = ((setQuestions ?? []) as unknown as { marks_override: number | null; questions: { marks: number } }[]).reduce(
          (sum, r) => sum + (r.marks_override ?? r.questions.marks),
          0,
        );
        await supabase.from("question_sets").update({ total_marks: total }).eq("id", setId);
      }

      const appendedToExisting: { titleEn: string; previousCount: number; addedCount: number }[] = [];
      for (const [setId, { titleEn, previousCount }] of sets.appendedExisting) {
        const addedCount = insertedCountBySet.get(setId) ?? 0;
        if (addedCount > 0) appendedToExisting.push({ titleEn, previousCount, addedCount });
      }

      const { data: job, error: jobErr } = await supabase
        .from("import_jobs")
        .insert({
          uploaded_by: user.id,
          filename: input.filename,
          row_count: input.totalRowCount,
          success_count: successCount,
          error_count: input.errorCount,
          created_taxonomy: { ...taxonomy.created, sets: sets.created, fuzzyTopicMatches: taxonomy.fuzzyTopicMatches, collapsedSegments: taxonomy.collapsedSegments },
          status: "complete",
        })
        .select()
        .single();
      if (jobErr) throw jobErr;

      await writeAuditLog({
        actorId: user.id,
        action: "import_questions",
        entityType: "import_job",
        entityId: job.id,
        after: { filename: input.filename, success_count: successCount, error_count: input.errorCount },
      });

      return {
        job,
        successCount,
        created: { ...taxonomy.created, sets: sets.created },
        createdQuestionIds,
        fuzzyTopicMatches: taxonomy.fuzzyTopicMatches,
        collapsedSegments: taxonomy.collapsedSegments,
        skippedDuplicates,
        appendedToExisting,
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-questions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-sets"] });
    },
  });
}

/** Bulk-publishes questions this import run just created (skipping any
 *  the admin retired/edited to draft in between), closes the loop the
 *  importer otherwise leaves open: a CSV imported "as draft for review"
 *  or whose own status column said published-but-was-forced-to-draft
 *  used to require publishing every question by hand afterward. Does
 *  NOT publish the sets themselves (still a deliberate separate step
 *  from Sets), only the underlying questions. */
export function usePublishImportedQuestions() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (questionIds: string[]) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("questions")
        .update({ status: "published" })
        .in("id", questionIds)
        .eq("status", "draft")
        .select("id");
      if (error) throw error;
      if (user && data.length > 0) {
        await writeAuditLog({
          actorId: user.id,
          action: "bulk_publish_imported_questions",
          entityType: "import_job",
          entityId: null,
          after: { published_count: data.length },
        });
      }
      return { publishedCount: data.length };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-questions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-sets"] });
    },
  });
}
