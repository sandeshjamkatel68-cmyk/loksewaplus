import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useCurrentProfile } from "@/lib/queries/profile";
import { seededShuffle } from "@/lib/seeded-shuffle";
import { shownName } from "@/lib/anon-name";

export type RunnerQuestion = {
  id: string;
  type: string;
  questionEn: string;
  questionNe: string;
  difficulty: string;
  marks: number;
  imageUrl: string | null;
  options: { id: string; label: string; textEn: string; textNe: string }[];
};

type AttemptAnswerRow = {
  question_id: string;
  selected_option_ids: string[];
  is_bookmarked: boolean;
  subjective_answer: string | null;
};
type AttemptForSetData = { attempt: { id: string; [k: string]: unknown }; answers: AttemptAnswerRow[] };

/**
 * Patches the cached attempt-for-set answers immediately on click,
 * instead of waiting for the save round-trip + refetch before the UI
 * reflects a selection, that wait is what made picking an MCQ option
 * or clearing/bookmarking one feel sluggish. Matched by key prefix
 * (not the full [setId, userId] key) since only one such query is ever
 * active during a quiz session. Rolled back in onError, reconciled
 * with the server in onSettled.
 */
function patchAttemptAnswer(
  queryClient: ReturnType<typeof useQueryClient>,
  questionId: string,
  patch: Partial<AttemptAnswerRow>,
) {
  const previous = queryClient.getQueriesData<AttemptForSetData>({ queryKey: ["attempt-for-set"] });
  queryClient.setQueriesData<AttemptForSetData>({ queryKey: ["attempt-for-set"] }, (old) => {
    if (!old) return old;
    const exists = old.answers.some((a) => a.question_id === questionId);
    const answers = exists
      ? old.answers.map((a) => (a.question_id === questionId ? { ...a, ...patch } : a))
      : [
          ...old.answers,
          {
            question_id: questionId,
            selected_option_ids: [],
            is_bookmarked: false,
            subjective_answer: null,
            ...patch,
          },
        ];
    return { ...old, answers };
  });
  return previous;
}

function rollbackAttemptAnswer(
  queryClient: ReturnType<typeof useQueryClient>,
  previous: [readonly unknown[], AttemptForSetData | undefined][],
) {
  previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
}

export function useSetWithQuestions(setId: string) {
  return useQuery({
    queryKey: ["set-with-questions", setId],
    // Question/option text for an already-published set essentially
    // never changes mid-session, cache it so re-entering the same set
    // (e.g. via Previous/Next across a resumed attempt) doesn't refetch.
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const supabase = createClient();

      // set and set_questions don't depend on each other, fire both
      // at once instead of waiting on one before starting the other.
      const [{ data: set, error: setErr }, { data: setQuestions, error: sqErr }] = await Promise.all([
        supabase.from("question_sets").select("*").eq("id", setId).single(),
        supabase.from("set_questions").select("sort_order, marks_override, questions(*)").eq("set_id", setId).order("sort_order"),
      ]);
      if (setErr) throw setErr;
      if (sqErr) throw sqErr;

      // Draft questions have no visible options (question_options_public
      // only exposes published ones), so they would render as a bare
      // question with nothing to pick. Leave them out until published.
      const publishedQuestions = setQuestions.filter(
        (sq) => (sq.questions as { status?: string } | null)?.status === "published",
      );
      const questionIds = publishedQuestions.map((sq) => (sq.questions as { id: string }).id);
      const { data: options, error: optErr } = await supabase
        .from("question_options_public")
        .select("*")
        .in("question_id", questionIds)
        .order("sort_order");
      if (optErr) throw optErr;

      const questions: RunnerQuestion[] = publishedQuestions.map((sq) => {
        const q = sq.questions as {
          id: string;
          type: string;
          question_en: string;
          question_ne: string;
          difficulty: string;
          marks: number;
          image_url: string | null;
        };
        return {
          id: q.id,
          type: q.type,
          questionEn: q.question_en,
          questionNe: q.question_ne,
          difficulty: q.difficulty,
          marks: sq.marks_override ?? q.marks,
          imageUrl: q.image_url,
          options: options
            .filter((o) => o.question_id === q.id)
            .map((o) => ({ id: o.id, label: o.label, textEn: o.text_en, textNe: o.text_ne })),
        };
      });

      return { set, questions };
    },
    enabled: !!setId,
  });
}

export function useOrCreateAttempt(setId: string) {
  const { user } = useCurrentProfile();

  return useQuery({
    queryKey: ["attempt-for-set", setId, user?.id],
    enabled: !!setId && !!user,
    queryFn: async () => {
      const supabase = createClient();

      const { data: existing, error: findErr } = await supabase
        .from("attempts")
        .select("*")
        .eq("user_id", user!.id)
        .eq("set_id", setId)
        .eq("status", "in_progress")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (findErr) throw findErr;

      let attempt = existing;

      if (!attempt) {
        const { data: created, error: createErr } = await supabase
          .from("attempts")
          .insert({ user_id: user!.id, set_id: setId, status: "in_progress" })
          .select("*")
          .single();

        if (createErr) {
          // A DB-level unique constraint (attempts_one_in_progress_per_user_set,
          // see migration 0031) guarantees only one in_progress attempt per
          // (user, set) can exist. If we lose a race against another
          // in-flight create for this same set - e.g. a stale query
          // refetch triggered by an answer-save's invalidation landing
          // right as a submit completes, this insert fails with 23505
          // instead of silently producing a duplicate. Re-select the
          // winner instead of erroring out.
          if (createErr.code === "23505") {
            const { data: winner, error: refetchErr } = await supabase
              .from("attempts")
              .select("*")
              .eq("user_id", user!.id)
              .eq("set_id", setId)
              .eq("status", "in_progress")
              .single();
            if (refetchErr) throw refetchErr;
            attempt = winner;
          } else {
            throw createErr;
          }
        } else {
          attempt = created;

          // Pre-seed one attempt_answers row per question so unanswered
          // questions still get graded as "skipped" instead of vanishing
          // from submit_attempt's loop entirely.
          const { data: setQuestions, error: sqErr } = await supabase
            .from("set_questions")
            .select("question_id, questions!inner(status)")
            .eq("set_id", setId)
            .eq("questions.status", "published");
          if (sqErr) throw sqErr;

          const { error: seedErr } = await supabase.from("attempt_answers").insert(
            setQuestions.map((sq) => ({ attempt_id: attempt!.id, question_id: sq.question_id })),
          );
          if (seedErr) throw seedErr;
        }
      }

      const { data: answers, error: answersErr } = await supabase
        .from("attempt_answers")
        .select("question_id, selected_option_ids, is_bookmarked, subjective_answer")
        .eq("attempt_id", attempt.id);
      if (answersErr) throw answersErr;

      return { attempt, answers };
    },
  });
}

export function useSaveAnswer(attemptId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ questionId, optionId }: { questionId: string; optionId: string }) => {
      if (!attemptId) return;
      const supabase = createClient();
      const { error } = await supabase
        .from("attempt_answers")
        .upsert(
          { attempt_id: attemptId, question_id: questionId, selected_option_ids: [optionId] },
          { onConflict: "attempt_id,question_id" },
        );
      if (error) throw error;
    },
    onMutate: ({ questionId, optionId }) =>
      ({ previous: patchAttemptAnswer(queryClient, questionId, { selected_option_ids: [optionId] }) }),
    onError: (_err, _vars, context) => context && rollbackAttemptAnswer(queryClient, context.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["attempt-for-set"] }),
  });
}

export function useSaveSubjectiveAnswer(attemptId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ questionId, answer }: { questionId: string; answer: string }) => {
      if (!attemptId) return;
      const supabase = createClient();
      const { error } = await supabase
        .from("attempt_answers")
        .upsert(
          { attempt_id: attemptId, question_id: questionId, subjective_answer: answer },
          { onConflict: "attempt_id,question_id" },
        );
      if (error) throw error;
    },
    onMutate: ({ questionId, answer }) =>
      ({ previous: patchAttemptAnswer(queryClient, questionId, { subjective_answer: answer }) }),
    onError: (_err, _vars, context) => context && rollbackAttemptAnswer(queryClient, context.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["attempt-for-set"] }),
  });
}

export function useClearAnswer(attemptId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ questionId }: { questionId: string }) => {
      if (!attemptId) return;
      const supabase = createClient();
      const { error } = await supabase
        .from("attempt_answers")
        .upsert(
          { attempt_id: attemptId, question_id: questionId, selected_option_ids: [] },
          { onConflict: "attempt_id,question_id" },
        );
      if (error) throw error;
    },
    onMutate: ({ questionId }) =>
      ({ previous: patchAttemptAnswer(queryClient, questionId, { selected_option_ids: [] }) }),
    onError: (_err, _vars, context) => context && rollbackAttemptAnswer(queryClient, context.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["attempt-for-set"] }),
  });
}

export function useToggleBookmark(attemptId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ questionId, bookmarked }: { questionId: string; bookmarked: boolean }) => {
      if (!attemptId) return;
      const supabase = createClient();
      const { error } = await supabase
        .from("attempt_answers")
        .upsert(
          { attempt_id: attemptId, question_id: questionId, is_bookmarked: bookmarked },
          { onConflict: "attempt_id,question_id" },
        );
      if (error) throw error;
    },
    onMutate: ({ questionId, bookmarked }) =>
      ({ previous: patchAttemptAnswer(queryClient, questionId, { is_bookmarked: bookmarked }) }),
    onError: (_err, _vars, context) => context && rollbackAttemptAnswer(queryClient, context.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["attempt-for-set"] }),
  });
}

export function useSubmitAttempt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (attemptId: string) => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("submit_attempt", { p_attempt_id: attemptId });
      if (error) throw error;
      return data;
    },
    // The dashboard's "continue where you left off" card, exam stats,
    // and recent-performance chart all cache their queries for 30s
    // (see query-client-provider.tsx); without invalidating here,
    // submitting and immediately navigating back to the dashboard kept
    // showing the just-finished attempt as still "in progress".
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["continue-attempt"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["recent-performance"] });
    },
  });
}

export function useAttemptResult(attemptId: string) {
  return useQuery({
    queryKey: ["attempt-result", attemptId],
    enabled: !!attemptId,
    queryFn: async () => {
      const supabase = createClient();
      const { data: attempt, error } = await supabase
        .from("attempts")
        .select("*, question_sets(title_en, title_ne, pass_percentage, topic_id, subject_id, set_number)")
        .eq("id", attemptId)
        .single();
      if (error) throw error;

      const setInfo = attempt.question_sets as {
        title_en: string | null;
        topic_id: string | null;
        subject_id: string | null;
        set_number: string | null;
      } | null;

      // Everything below only needs `attempt`, and none of it depends on
      // the others, run it all at once instead of as a waterfall.
      const bookmarkedCountP = supabase
        .from("attempt_answers")
        .select("*", { count: "exact", head: true })
        .eq("attempt_id", attemptId)
        .eq("is_bookmarked", true)
        .then((r) => r.count ?? 0);

      const comparisonAvgP = (async (): Promise<number | null> => {
        if (!attempt.set_id) return null;
        const { data: others } = await supabase
          .from("attempts")
          .select("percentage")
          .eq("set_id", attempt.set_id)
          .neq("id", attemptId)
          .in("status", ["submitted", "evaluated"]);
        if (!others || others.length === 0) return null;
        return others.reduce((sum, o) => sum + (o.percentage ?? 0), 0) / others.length;
      })();

      // Sibling sets, for the "Previous/Next set" buttons; set_number
      // is stored as text ("1", "10", "2", ...), so sort numerically
      // rather than trusting DB/lexicographic order. About a third of
      // published sets have no topic_id (organized directly under a
      // subject instead), so siblings are scoped by topic_id when one
      // exists and fall back to subject_id when it doesn't. A topic or
      // subject can also hold more than one distinct series sharing the
      // same numbering, so siblings are further scoped to sets whose
      // title matches the current set's title minus its trailing
      // "Set N", keeping navigation inside the same series.
      const siblingsP = (async () => {
        let prevSet: { id: string; setNumber: number } | null = null;
        let nextSet: { id: string; setNumber: number } | null = null;
        const groupColumn = setInfo?.topic_id ? "topic_id" : setInfo?.subject_id ? "subject_id" : null;
        const groupId = setInfo?.topic_id ?? setInfo?.subject_id ?? null;
        if (groupColumn && groupId) {
          const seriesKey = (title: string | null) => (title ?? "").replace(/\s*Set\s*\d+\s*$/i, "").trim();
          const currentSeries = seriesKey(setInfo!.title_en);
          const { data: siblings } = await supabase
            .from("question_sets")
            .select("id, title_en, set_number")
            .eq(groupColumn, groupId)
            .eq("status", "published");
          const sorted = (siblings ?? [])
            .filter((x) => seriesKey(x.title_en) === currentSeries)
            .map((x) => ({ id: x.id, setNumber: Number(x.set_number) }))
            .filter((x) => !Number.isNaN(x.setNumber))
            .sort((a, b) => a.setNumber - b.setNumber);
          const currentIndex = sorted.findIndex((x) => x.id === attempt.set_id);
          if (currentIndex > 0) prevSet = sorted[currentIndex - 1];
          if (currentIndex >= 0 && currentIndex < sorted.length - 1) nextSet = sorted[currentIndex + 1];
        }
        return { prevSet, nextSet };
      })();

      // One step up the browse hierarchy: the topic's set list when the
      // set has a topic, otherwise the subject's page. Subject and topic
      // lookups are independent, so they run together.
      const parentP = (async (): Promise<{ href: string; label: string } | null> => {
        if (!setInfo?.subject_id) return null;
        const [{ data: subj }, topicRes] = await Promise.all([
          supabase
            .from("subjects")
            .select("slug, name_en, levels(slug, categories(slug))")
            .eq("id", setInfo.subject_id)
            .maybeSingle(),
          setInfo.topic_id
            ? supabase.from("topics").select("slug, name_en").eq("id", setInfo.topic_id).maybeSingle()
            : Promise.resolve({ data: null }),
        ]);
        const lvl = subj?.levels as unknown as { slug: string; categories: { slug: string } | null } | null;
        if (!subj || !lvl?.categories) return null;
        const base = `/app/${lvl.categories.slug}/${lvl.slug}/${subj.slug}`;
        const topic = topicRes.data;
        return topic ? { href: `${base}/${topic.slug}`, label: topic.name_en } : { href: base, label: subj.name_en };
      })();

      const [bookmarkedCount, comparisonAvg, { prevSet, nextSet }, parent] = await Promise.all([
        bookmarkedCountP,
        comparisonAvgP,
        siblingsP,
        parentP,
      ]);

      return { attempt, comparisonAvg, bookmarkedCount, prevSet, nextSet, parent };
    },
  });
}

export type SetLeaderboardRow = {
  userId: string;
  name: string;
  percentage: number;
  score: number;
  maxScore: number;
  durationTakenSeconds: number | null;
  rank: number;
  isMe: boolean;
};

/**
 * Ranks every user's best attempt on one set, same "top N plus my own
 * row" shape as the global XP leaderboard - lets a student see where
 * they stand against everyone else who's played this specific set,
 * distinct from the all-time XP leaderboard.
 */
export function useSetLeaderboard(setId: string | null) {
  return useQuery({
    queryKey: ["set-leaderboard", setId],
    enabled: !!setId,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("get_set_leaderboard", { p_set_id: setId!, p_limit: 50 });
      if (error) throw error;
      const rows: SetLeaderboardRow[] = data.map((r) => ({
        userId: r.user_id,
        name: shownName(r.user_id, r.display_name),
        percentage: Number(r.percentage ?? 0),
        score: Number(r.score ?? 0),
        maxScore: Number(r.max_score ?? 0),
        durationTakenSeconds: r.duration_taken_seconds,
        rank: Number(r.rank),
        isMe: r.is_me,
      }));
      const me = rows.find((r) => r.isMe) ?? null;
      return { rows: rows.filter((r) => r.rank <= 50), me };
    },
  });
}

/** Stitches a just-submitted MCQ attempt onto its comprehension typing
 *  run - see supabase/migrations/0091_comprehension_typing.sql. */
export function useLinkComprehensionMcqAttempt() {
  return useMutation({
    mutationFn: async ({
      comprehensionAttemptId,
      mcqAttemptId,
    }: {
      comprehensionAttemptId: string;
      mcqAttemptId: string;
    }) => {
      const supabase = createClient();
      const { error } = await supabase.rpc("link_comprehension_mcq_attempt", {
        p_comprehension_attempt_id: comprehensionAttemptId,
        p_mcq_attempt_id: mcqAttemptId,
      });
      if (error) throw error;
    },
  });
}

export function useToggleUserBookmark() {
  const { user } = useCurrentProfile();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ questionId, bookmarked }: { questionId: string; bookmarked: boolean }) => {
      if (!user) return;
      const supabase = createClient();
      if (bookmarked) {
        const { error } = await supabase
          .from("user_bookmarks")
          .upsert({ user_id: user.id, question_id: questionId }, { onConflict: "user_id,question_id" });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_bookmarks")
          .delete()
          .eq("user_id", user.id)
          .eq("question_id", questionId);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
      queryClient.invalidateQueries({ queryKey: ["bookmarked-question-ids"] });
    },
  });
}

export function useAttemptReview(attemptId: string) {
  return useQuery({
    queryKey: ["attempt-review", attemptId],
    enabled: !!attemptId,
    queryFn: async () => {
      const supabase = createClient();
      // get_attempt_review already returns rows in the set's real
      // canonical order (set_questions.sort_order). When the set
      // shuffled question order during the actual attempt, reproduce
      // that exact per-student order here too — same seededShuffle,
      // same `${attemptId}:questions` seed the play page used — so
      // review shows questions in the order the student actually saw
      // them, not always back in canonical order.
      const [{ data, error }, { data: attempt, error: attemptErr }] = await Promise.all([
        supabase.rpc("get_attempt_review", { p_attempt_id: attemptId }),
        supabase.from("attempts").select("set_id, question_sets(shuffle_questions)").eq("id", attemptId).single(),
      ]);
      if (error) throw error;
      if (attemptErr) throw attemptErr;

      const shuffleQuestions = (attempt?.question_sets as { shuffle_questions: boolean } | null)?.shuffle_questions ?? false;
      if (!shuffleQuestions) return data;
      return seededShuffle(data, `${attemptId}:questions`);
    },
  });
}
