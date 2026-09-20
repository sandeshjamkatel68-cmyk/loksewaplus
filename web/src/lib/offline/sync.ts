"use client";

import { createClient } from "@/lib/supabase/client";
import { idbDelete, idbGet, idbGetAll, idbPut } from "@/lib/offline/db";
import type { OfflineSet, PendingAttempt } from "@/lib/offline/types";

export async function queueOfflineAttempt(input: Omit<PendingAttempt, "id" | "status">) {
  const attempt: PendingAttempt = {
    ...input,
    id: `offline-${crypto.randomUUID()}`,
    status: "pending",
  };
  await idbPut("pendingAttempts", attempt);
  return attempt;
}

export async function getPendingAttempts() {
  const all = await idbGetAll<PendingAttempt>("pendingAttempts");
  return all.filter((a) => a.status === "pending" || a.status === "failed");
}

/**
 * Replays each queued offline attempt through the exact same writes the
 * live quiz flow makes (seed attempt_answers, save each answer, call
 * submit_attempt) so grading is identical whichever way the answers
 * arrived — real scoring only ever happens server-side.
 */
export async function syncPendingAttempts(): Promise<{ synced: number; failed: number }> {
  const pending = await getPendingAttempts();
  if (pending.length === 0) return { synced: 0, failed: 0 };

  const supabase = createClient();
  let synced = 0;
  let failed = 0;

  for (const item of pending) {
    try {
      await idbPut("pendingAttempts", { ...item, status: "syncing" });

      const offlineSet = await idbGet<OfflineSet>("sets", item.setId);
      const questionIds = offlineSet?.questions.map((q) => q.id) ?? item.answers.map((a) => a.questionId);

      const { data: attempt, error: attemptErr } = await supabase
        .from("attempts")
        .insert({
          user_id: item.userId,
          set_id: item.setId,
          status: "in_progress",
          started_at: item.startedAt,
        })
        .select("id")
        .single();
      if (attemptErr) throw attemptErr;

      // One row per question (even unanswered — graded as skipped),
      // same as useOrCreateAttempt's seeding step online.
      const { error: seedErr } = await supabase
        .from("attempt_answers")
        .insert(questionIds.map((question_id) => ({ attempt_id: attempt.id, question_id })));
      if (seedErr) throw seedErr;

      for (const a of item.answers) {
        const hasSelection = a.selectedOptionIds.length > 0;
        const hasSubjective = a.subjectiveAnswer.trim().length > 0;
        if (!hasSelection && !hasSubjective && !a.isBookmarked) continue;
        const { error: ansErr } = await supabase.from("attempt_answers").upsert(
          {
            attempt_id: attempt.id,
            question_id: a.questionId,
            ...(hasSelection ? { selected_option_ids: a.selectedOptionIds } : {}),
            ...(hasSubjective ? { subjective_answer: a.subjectiveAnswer } : {}),
            ...(a.isBookmarked ? { is_bookmarked: true } : {}),
          },
          { onConflict: "attempt_id,question_id" },
        );
        if (ansErr) throw ansErr;
      }

      const { error: submitErr } = await supabase.rpc("submit_attempt", { p_attempt_id: attempt.id });
      if (submitErr) throw submitErr;

      await idbPut("pendingAttempts", { ...item, status: "synced", syncedAttemptId: attempt.id });
      synced++;
    } catch (e) {
      await idbPut("pendingAttempts", {
        ...item,
        status: "failed",
        lastError: e instanceof Error ? e.message : "Sync failed",
      });
      failed++;
    }
  }

  return { synced, failed };
}

export async function getSyncedAttempts() {
  const all = await idbGetAll<PendingAttempt>("pendingAttempts");
  return all.filter((a) => a.status === "synced");
}

export async function dismissSyncedAttempt(id: string) {
  await idbDelete("pendingAttempts", id);
}
