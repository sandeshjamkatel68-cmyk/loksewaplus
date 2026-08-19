import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { writeAuditLog } from "./audit-log";

export type AdminQuestionFilters = {
  status?: string;
  difficulty?: string;
  search?: string;
};

export function useAdminQuestions(filters: AdminQuestionFilters) {
  return useQuery({
    queryKey: ["admin-questions", filters],
    queryFn: async () => {
      const supabase = createClient();
      let query = supabase.from("questions").select("*").order("created_at", { ascending: false }).limit(50);

      if (filters.status) query = query.eq("status", filters.status as "draft" | "in_review" | "published" | "retired");
      if (filters.difficulty) query = query.eq("difficulty", filters.difficulty as "easy" | "medium" | "hard");
      if (filters.search) query = query.ilike("question_en", `%${filters.search}%`);

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

type NewQuestionInput = {
  questionEn: string;
  questionNe: string;
  explanationEn: string;
  explanationNe: string;
  difficulty: "easy" | "medium" | "hard";
  marks: number;
  negativeMarks: number;
  source: string;
  topicIds: string[];
  status: "draft" | "in_review";
} & (
  | {
      type: "mcq_single" | "mcq_multi" | "true_false";
      options: { label: "A" | "B" | "C" | "D" | "E"; textEn: string; textNe: string }[];
      correctLabels: ("A" | "B" | "C" | "D" | "E")[];
    }
  | {
      type: "subjective";
      modelAnswerEn: string;
      modelAnswerNe: string;
      rubric: { criterionEn: string; criterionNe: string; points: number }[];
    }
  | {
      type: "fill_blank";
      correctText: string;
    }
  | {
      type: "numeric";
      correctNumeric: number;
      numericTolerance: number;
    }
);

export function useCreateQuestion() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: NewQuestionInput) => {
      const supabase = createClient();

      const { data: question, error: qErr } = await supabase
        .from("questions")
        .insert({
          type: input.type,
          question_en: input.questionEn,
          question_ne: input.questionNe,
          explanation_en: input.explanationEn,
          explanation_ne: input.explanationNe,
          difficulty: input.difficulty,
          marks: input.marks,
          negative_marks: input.negativeMarks,
          source: input.source || null,
          status: input.status,
          created_by: user?.id ?? null,
        })
        .select()
        .single();
      if (qErr) throw qErr;

      if (input.type === "mcq_single" || input.type === "mcq_multi" || input.type === "true_false") {
        const { error: optErr } = await supabase.from("question_options").insert(
          input.options.map((o, i) => ({
            question_id: question.id,
            label: o.label,
            text_en: o.textEn,
            text_ne: o.textNe,
            is_correct: input.correctLabels.includes(o.label),
            sort_order: i + 1,
          })),
        );
        if (optErr) throw optErr;
      } else if (input.type === "subjective") {
        const { error: modelErr } = await supabase.from("question_model_answers").insert({
          question_id: question.id,
          answer_en: input.modelAnswerEn,
          answer_ne: input.modelAnswerNe,
        });
        if (modelErr) throw modelErr;

        if (input.rubric.length > 0) {
          const { error: rubricErr } = await supabase.from("question_rubrics").insert(
            input.rubric.map((r, i) => ({
              question_id: question.id,
              criterion_en: r.criterionEn,
              criterion_ne: r.criterionNe,
              points: r.points,
              sort_order: i + 1,
            })),
          );
          if (rubricErr) throw rubricErr;
        }
      } else if (input.type === "fill_blank") {
        const { error: keyErr } = await supabase
          .from("question_answer_key")
          .insert({ question_id: question.id, correct_text: input.correctText });
        if (keyErr) throw keyErr;
      } else if (input.type === "numeric") {
        const { error: keyErr } = await supabase.from("question_answer_key").insert({
          question_id: question.id,
          correct_numeric: input.correctNumeric,
          numeric_tolerance: input.numericTolerance,
        });
        if (keyErr) throw keyErr;
      }

      if (input.topicIds.length > 0) {
        const { error: topicErr } = await supabase
          .from("question_topics")
          .insert(input.topicIds.map((topicId) => ({ question_id: question.id, topic_id: topicId })));
        if (topicErr) throw topicErr;
      }

      if (user) {
        await writeAuditLog({
          actorId: user.id,
          action: input.status === "in_review" ? "submit_question_for_review" : "save_question_draft",
          entityType: "question",
          entityId: question.id,
          after: question,
        });
      }

      return question;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-questions"] }),
  });
}

export function usePublishQuestion() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (questionId: string) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("questions")
        .update({ status: "published" })
        .eq("id", questionId)
        .select()
        .single();
      if (error) throw error;
      if (user) {
        await writeAuditLog({ actorId: user.id, action: "publish_question", entityType: "question", entityId: questionId, after: { status: "published" } });
      }
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-questions"] }),
  });
}

export function useRetireQuestion() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (questionId: string) => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("questions")
        .update({ status: "retired" })
        .eq("id", questionId)
        .select()
        .single();
      if (error) throw error;
      if (user) {
        await writeAuditLog({ actorId: user.id, action: "retire_question", entityType: "question", entityId: questionId, after: { status: "retired" } });
      }
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-questions"] }),
  });
}
