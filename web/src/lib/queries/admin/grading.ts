import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type GradingQueueItem = {
  answerId: string;
  attemptId: string;
  questionId: string;
  questionEn: string;
  questionNe: string;
  marks: number;
  candidateAnswer: string;
  timeSpentSeconds: number;
  candidateName: string;
  submittedAt: string | null;
  modelAnswerEn: string;
  modelAnswerNe: string;
  rubric: { criterionEn: string; criterionNe: string; points: number }[];
};

export function useGradingQueue() {
  return useQuery({
    queryKey: ["grading-queue"],
    queryFn: async (): Promise<GradingQueueItem[]> => {
      const supabase = createClient();

      const { data: answers, error } = await supabase
        .from("attempt_answers")
        .select("id, attempt_id, question_id, subjective_answer, time_spent_seconds, created_at")
        .is("marks_awarded", null)
        .not("subjective_answer", "is", null);
      if (error) throw error;
      if (answers.length === 0) return [];

      const questionIds = [...new Set(answers.map((a) => a.question_id))];
      const attemptIds = [...new Set(answers.map((a) => a.attempt_id))];

      const [{ data: questions }, { data: attempts }, { data: modelAnswers }, { data: rubrics }] = await Promise.all([
        supabase.from("questions").select("id, question_en, question_ne, marks, type").in("id", questionIds),
        supabase.from("attempts").select("id, user_id, submitted_at, status").in("id", attemptIds),
        supabase.from("question_model_answers").select("*").in("question_id", questionIds),
        supabase.from("question_rubrics").select("*").in("question_id", questionIds).order("sort_order"),
      ]);

      const subjectiveQuestionIds = new Set((questions ?? []).filter((q) => q.type === "subjective").map((q) => q.id));
      const pendingAttemptIds = new Set((attempts ?? []).filter((a) => a.status === "submitted").map((a) => a.id));

      const userIds = [...new Set((attempts ?? []).map((a) => a.user_id))];
      const { data: profiles } = await supabase.from("profiles").select("id, first_name, last_name").in("id", userIds);

      const questionMap = new Map((questions ?? []).map((q) => [q.id, q]));
      const attemptMap = new Map((attempts ?? []).map((a) => [a.id, a]));
      const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
      const modelAnswerMap = new Map((modelAnswers ?? []).map((m) => [m.question_id, m]));

      const rubricMap = new Map<string, { criterionEn: string; criterionNe: string; points: number }[]>();
      for (const r of rubrics ?? []) {
        const list = rubricMap.get(r.question_id) ?? [];
        list.push({ criterionEn: r.criterion_en, criterionNe: r.criterion_ne, points: r.points });
        rubricMap.set(r.question_id, list);
      }

      return answers
        .filter((a) => subjectiveQuestionIds.has(a.question_id) && pendingAttemptIds.has(a.attempt_id))
        .map((a) => {
          const q = questionMap.get(a.question_id)!;
          const attempt = attemptMap.get(a.attempt_id);
          const profile = attempt ? profileMap.get(attempt.user_id) : undefined;
          const modelAnswer = modelAnswerMap.get(a.question_id);
          return {
            answerId: a.id,
            attemptId: a.attempt_id,
            questionId: a.question_id,
            questionEn: q.question_en,
            questionNe: q.question_ne,
            marks: q.marks,
            candidateAnswer: a.subjective_answer ?? "",
            timeSpentSeconds: a.time_spent_seconds,
            candidateName: profile ? [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Candidate" : "Candidate",
            submittedAt: attempt?.submitted_at ?? null,
            modelAnswerEn: modelAnswer?.answer_en ?? "",
            modelAnswerNe: modelAnswer?.answer_ne ?? "",
            rubric: rubricMap.get(a.question_id) ?? [],
          };
        })
        .sort((x, y) => (x.submittedAt ?? "").localeCompare(y.submittedAt ?? ""));
    },
  });
}

export function useGradeAnswer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { answerId: string; marks: number; feedback: string }) => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("grade_subjective_answer", {
        p_answer_id: input.answerId,
        p_marks: input.marks,
        p_feedback: input.feedback || null,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["grading-queue"] }),
  });
}
