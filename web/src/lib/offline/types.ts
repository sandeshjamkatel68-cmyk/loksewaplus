import type { RunnerQuestion } from "@/lib/queries/quiz";

export type OfflineSet = {
  id: string;
  titleEn: string;
  titleNe: string;
  durationSeconds: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  passPercentage: number;
  questions: RunnerQuestion[];
  downloadedAt: string;
};

export type OfflineAnswer = {
  questionId: string;
  selectedOptionIds: string[];
  subjectiveAnswer: string;
  isBookmarked: boolean;
};

export type PendingAttempt = {
  id: string;
  setId: string;
  setTitleEn: string;
  userId: string;
  startedAt: string;
  finishedAt: string;
  answers: OfflineAnswer[];
  status: "pending" | "syncing" | "synced" | "failed";
  syncedAttemptId?: string;
  lastError?: string;
};
