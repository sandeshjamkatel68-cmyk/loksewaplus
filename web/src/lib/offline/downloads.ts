"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { idbDelete, idbGet, idbGetAll, idbPut } from "@/lib/offline/db";
import type { OfflineSet } from "@/lib/offline/types";

const QUERY_KEY = ["offline-downloaded-sets"];

async function fetchSetForDownload(setId: string): Promise<OfflineSet> {
  const supabase = createClient();

  const [{ data: set, error: setErr }, { data: setQuestions, error: sqErr }] = await Promise.all([
    supabase.from("question_sets").select("*").eq("id", setId).single(),
    supabase.from("set_questions").select("sort_order, marks_override, questions(*)").eq("set_id", setId).order("sort_order"),
  ]);
  if (setErr) throw setErr;
  if (sqErr) throw sqErr;

  const questionIds = setQuestions.map((sq) => (sq.questions as { id: string }).id);
  // question_options_public never includes is_correct (see migration
  // 0013) — downloading a set for offline practice must not leak the
  // answer key onto the device. Grading only ever happens server-side,
  // whether the answers arrive live or via the offline sync queue.
  const { data: options, error: optErr } = await supabase
    .from("question_options_public")
    .select("*")
    .in("question_id", questionIds)
    .order("sort_order");
  if (optErr) throw optErr;

  const questions = setQuestions.map((sq) => {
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

  return {
    id: set.id,
    titleEn: set.title_en,
    titleNe: set.title_ne,
    durationSeconds: set.duration_seconds,
    shuffleQuestions: set.shuffle_questions,
    shuffleOptions: set.shuffle_options,
    passPercentage: set.pass_percentage,
    questions,
    downloadedAt: new Date().toISOString(),
  };
}

export function useDownloadedSetIds() {
  const [ids, setIds] = useState<Set<string>>(new Set());
  const refresh = useCallback(() => {
    idbGetAll<OfflineSet>("sets").then((all) => setIds(new Set(all.map((s) => s.id))));
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  return { downloadedIds: ids, refresh };
}

export function useDownloadedSets() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => idbGetAll<OfflineSet>("sets"),
  });
}

export function useOfflineSet(setId: string | undefined) {
  const [offlineSet, setOfflineSet] = useState<OfflineSet | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(!!setId);

  useEffect(() => {
    if (!setId) {
      setOfflineSet(undefined);
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    idbGet<OfflineSet>("sets", setId).then((result) => {
      if (cancelled) return;
      setOfflineSet(result);
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [setId]);

  return { data: offlineSet, isLoading };
}

export function useDownloadSet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (setId: string) => {
      const offlineSet = await fetchSetForDownload(setId);
      await idbPut("sets", offlineSet);
      return offlineSet;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}

export function useDeleteDownload() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (setId: string) => idbDelete("sets", setId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}
