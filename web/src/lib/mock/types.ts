export type Difficulty = "easy" | "medium" | "hard";

export type Category = {
  id: string;
  code: string;
  nameEn: string;
  nameNe: string;
  slug: string;
  descriptionEn: string;
  descriptionNe: string;
  modules: number;
  icon: "shield" | "grad-cap" | "bank" | "file-lock";
  locked?: boolean;
};

export type Level = {
  id: string;
  categoryId: string;
  nameEn: string;
  nameNe: string;
  slug: string;
};

export type Subject = {
  id: string;
  levelId: string;
  nameEn: string;
  nameNe: string;
  slug: string;
};

export type Topic = {
  id: string;
  subjectId: string;
  nameEn: string;
  nameNe: string;
  slug: string;
  setNumber: string;
  questionCount: number;
  durationMinutes: number;
  difficulty: Difficulty;
  bestScorePct?: number;
  attempts?: number;
  progressPct?: number;
  premium?: boolean;
  locked?: boolean;
};

export type QuestionOption = {
  id: string;
  label: "A" | "B" | "C" | "D";
  textEn: string;
  textNe: string;
};

export type Question = {
  id: string;
  questionEn: string;
  questionNe: string;
  explanationEn: string;
  explanationNe: string;
  options: QuestionOption[];
  correctOptionId: string;
  difficulty: Difficulty;
  marks: number;
  subjectNameEn: string;
  subjectNameNe: string;
  source?: string;
};

export type LeaderboardEntry = {
  rank: number;
  name: string;
  xp: number;
  avatarUrl?: string;
  levelTag: string;
  delta?: number;
};

export type GroupMessage = {
  id: string;
  authorName: string;
  self?: boolean;
  body: string;
  attachment?: { name: string; sizeLabel: string; pages?: string };
  questionCard?: { number: number; text: string };
  timestamp: string;
};

export type Notice = {
  id: string;
  titleEn: string;
  titleNe: string;
  date: string;
  priority: "normal" | "high";
};
