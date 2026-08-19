import { useMutation, useQueryClient } from "@tanstack/react-query";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export const IMPORT_FIELDS = [
  "question_en",
  "question_ne",
  "type",
  "option_a_en",
  "option_a_ne",
  "option_b_en",
  "option_b_ne",
  "option_c_en",
  "option_c_ne",
  "option_d_en",
  "option_d_ne",
  "correct_answer",
  "explanation_en",
  "explanation_ne",
  "difficulty",
  "marks",
  "negative_marks",
  "category",
  "level",
  "subject",
  "topic",
  "source",
] as const;

export type ImportField = (typeof IMPORT_FIELDS)[number];

const REQUIRED_FIELDS: ImportField[] = [
  "question_en",
  "question_ne",
  "option_a_en",
  "option_a_ne",
  "option_b_en",
  "option_b_ne",
  "correct_answer",
  "difficulty",
  "marks",
  "category",
  "level",
  "subject",
  "topic",
];

const DIFFICULTIES = new Set(["easy", "medium", "hard"]);
const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

export type ParsedFile = { headers: string[]; rows: Record<string, string>[] };

export async function parseImportFile(file: File): Promise<ParsedFile> {
  const ext = file.name.split(".").pop()?.toLowerCase();

  if (ext === "xlsx" || ext === "xls") {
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
  type: "mcq_single" | "mcq_multi" | "true_false" | "subjective";
  options: { label: "A" | "B" | "C" | "D"; textEn: string; textNe: string }[];
  correctLabel: "A" | "B" | "C" | "D";
  explanationEn: string;
  explanationNe: string;
  difficulty: "easy" | "medium" | "hard";
  marks: number;
  negativeMarks: number;
  category: string;
  level: string;
  subject: string;
  topic: string;
  source: string;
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

    for (const field of REQUIRED_FIELDS) {
      if (!get(field)) {
        errors.push({ row: rowNumber, field, message: "Required field is empty" });
      }
    }

    const difficulty = get("difficulty").toLowerCase();
    if (get("difficulty") && !DIFFICULTIES.has(difficulty)) {
      errors.push({ row: rowNumber, field: "difficulty", message: `"${get("difficulty")}" is not easy/medium/hard` });
    }

    const marks = Number(get("marks"));
    if (get("marks") && (Number.isNaN(marks) || marks <= 0)) {
      errors.push({ row: rowNumber, field: "marks", message: "Marks must be a positive number" });
    }

    const negativeMarksRaw = get("negative_marks");
    const negativeMarks = negativeMarksRaw ? Number(negativeMarksRaw) : 0;
    if (negativeMarksRaw && Number.isNaN(negativeMarks)) {
      errors.push({ row: rowNumber, field: "negative_marks", message: "Negative marks must be a number" });
    }

    const options: { label: "A" | "B" | "C" | "D"; textEn: string; textNe: string }[] = [];
    for (const letter of OPTION_LETTERS) {
      const textEn = get(`option_${letter.toLowerCase()}_en` as ImportField);
      const textNe = get(`option_${letter.toLowerCase()}_ne` as ImportField);
      if (textEn && textNe) options.push({ label: letter, textEn, textNe });
    }
    if (options.length < 2) {
      errors.push({ row: rowNumber, field: "options", message: "At least 2 complete options (A, B) are required" });
    }

    const correctAnswer = get("correct_answer").toUpperCase();
    const correctLabel = OPTION_LETTERS.find((l) => l === correctAnswer);
    if (get("correct_answer") && !correctLabel) {
      errors.push({ row: rowNumber, field: "correct_answer", message: `"${get("correct_answer")}" is not A/B/C/D` });
    } else if (correctLabel && !options.some((o) => o.label === correctLabel)) {
      errors.push({ row: rowNumber, field: "correct_answer", message: `Option ${correctLabel} has no text for this row` });
    }

    const hasRowErrors = errors.some((e) => e.row === rowNumber);
    if (!hasRowErrors && correctLabel) {
      valid.push({
        rowNumber,
        questionEn: get("question_en"),
        questionNe: get("question_ne"),
        type: (get("type") || "mcq_single") as MappedQuestion["type"],
        options,
        correctLabel,
        explanationEn: get("explanation_en"),
        explanationNe: get("explanation_ne"),
        difficulty: difficulty as MappedQuestion["difficulty"],
        marks,
        negativeMarks,
        category: get("category"),
        level: get("level"),
        subject: get("subject"),
        topic: get("topic"),
        source: get("source"),
      });
    }
  });

  return { valid, errors };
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

/** Finds each taxonomy node by name (case-insensitive), creating it (and its ancestors) if missing. Cache keyed by "level:name" scopes lookups within one import run. */
function makeTaxonomyResolver() {
  const cache = new Map<string, string>();
  const created: TaxonomyCreated = { categories: [], levels: [], subjects: [], topics: [] };

  async function resolve(categoryName: string, levelName: string, subjectName: string, topicName: string) {
    const supabase = createClient();

    const categoryId = await findOrCreate(
      cache,
      `category:${categoryName}`,
      async () => {
        const { data } = await supabase.from("categories").select("id").ilike("name_en", categoryName).maybeSingle();
        return data?.id ?? null;
      },
      async () => {
        const { data, error } = await supabase
          .from("categories")
          .insert({ name_en: categoryName, name_ne: categoryName, slug: slugify(categoryName) })
          .select("id")
          .single();
        if (error) throw error;
        created.categories.push(categoryName);
        return data.id;
      },
    );

    const levelId = await findOrCreate(
      cache,
      `level:${categoryId}:${levelName}`,
      async () => {
        const { data } = await supabase.from("levels").select("id").eq("category_id", categoryId).ilike("name_en", levelName).maybeSingle();
        return data?.id ?? null;
      },
      async () => {
        const { data, error } = await supabase
          .from("levels")
          .insert({ category_id: categoryId, name_en: levelName, name_ne: levelName, slug: slugify(levelName) })
          .select("id")
          .single();
        if (error) throw error;
        created.levels.push(levelName);
        return data.id;
      },
    );

    const subjectId = await findOrCreate(
      cache,
      `subject:${levelId}:${subjectName}`,
      async () => {
        const { data } = await supabase.from("subjects").select("id").eq("level_id", levelId).ilike("name_en", subjectName).maybeSingle();
        return data?.id ?? null;
      },
      async () => {
        const { data, error } = await supabase
          .from("subjects")
          .insert({ level_id: levelId, name_en: subjectName, name_ne: subjectName, slug: slugify(subjectName) })
          .select("id")
          .single();
        if (error) throw error;
        created.subjects.push(subjectName);
        return data.id;
      },
    );

    const topicId = await findOrCreate(
      cache,
      `topic:${subjectId}:${topicName}`,
      async () => {
        const { data } = await supabase.from("topics").select("id").eq("subject_id", subjectId).ilike("name_en", topicName).maybeSingle();
        return data?.id ?? null;
      },
      async () => {
        const { data, error } = await supabase
          .from("topics")
          .insert({ subject_id: subjectId, name_en: topicName, name_ne: topicName, slug: slugify(topicName) })
          .select("id")
          .single();
        if (error) throw error;
        created.topics.push(topicName);
        return data.id;
      },
    );

    return topicId;
  }

  return { resolve, created };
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

      let successCount = 0;
      for (const row of input.rows) {
        const topicId = await taxonomy.resolve(row.category, row.level, row.subject, row.topic);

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
            status: "draft",
            created_by: user.id,
          })
          .select()
          .single();
        if (qErr) throw qErr;

        const { error: optErr } = await supabase.from("question_options").insert(
          row.options.map((o, i) => ({
            question_id: question.id,
            label: o.label,
            text_en: o.textEn,
            text_ne: o.textNe,
            is_correct: o.label === row.correctLabel,
            sort_order: i + 1,
          })),
        );
        if (optErr) throw optErr;

        const { error: topicErr } = await supabase.from("question_topics").insert({ question_id: question.id, topic_id: topicId });
        if (topicErr) throw topicErr;

        successCount += 1;
        input.onProgress?.({ done: successCount, total: input.rows.length });
      }

      const { data: job, error: jobErr } = await supabase
        .from("import_jobs")
        .insert({
          uploaded_by: user.id,
          filename: input.filename,
          row_count: input.totalRowCount,
          success_count: successCount,
          error_count: input.errorCount,
          created_taxonomy: taxonomy.created,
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

      return { job, successCount, created: taxonomy.created };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-questions"] }),
  });
}
