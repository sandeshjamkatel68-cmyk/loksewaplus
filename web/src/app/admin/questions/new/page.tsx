"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  useAdminCategories,
  useAdminLevels,
  useAdminSubjects,
  useAdminTopics,
} from "@/lib/queries/admin/taxonomy";
import { useCreateQuestion } from "@/lib/queries/admin/questions";

const LABELS = ["A", "B", "C", "D"] as const;

type Rubric = { criterionEn: string; criterionNe: string; points: number };

export default function NewQuestionPage() {
  const router = useRouter();
  const [type, setType] = useState<"mcq_single" | "subjective">("mcq_single");
  const [questionEn, setQuestionEn] = useState("");
  const [questionNe, setQuestionNe] = useState("");
  const [explanationEn, setExplanationEn] = useState("");
  const [explanationNe, setExplanationNe] = useState("");
  const [optionsEn, setOptionsEn] = useState<Record<string, string>>({ A: "", B: "", C: "", D: "" });
  const [optionsNe, setOptionsNe] = useState<Record<string, string>>({ A: "", B: "", C: "", D: "" });
  const [correct, setCorrect] = useState<"A" | "B" | "C" | "D">("A");
  const [modelAnswerEn, setModelAnswerEn] = useState("");
  const [modelAnswerNe, setModelAnswerNe] = useState("");
  const [rubric, setRubric] = useState<Rubric[]>([{ criterionEn: "", criterionNe: "", points: 1 }]);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [marks, setMarks] = useState("1");
  const [negativeMarks, setNegativeMarks] = useState("0");
  const [source, setSource] = useState("");
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [levelId, setLevelId] = useState<string | undefined>();
  const [subjectId, setSubjectId] = useState<string | undefined>();
  const [topicId, setTopicId] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  const { data: categories } = useAdminCategories();
  const { data: levels } = useAdminLevels(categoryId);
  const { data: subjects } = useAdminSubjects(levelId);
  const { data: topics } = useAdminTopics(subjectId);

  const createQuestion = useCreateQuestion();

  const parity =
    type === "mcq_single"
      ? questionEn.trim().length > 0 &&
        questionNe.trim().length > 0 &&
        LABELS.every((l) => optionsEn[l].trim().length > 0 && optionsNe[l].trim().length > 0)
      : questionEn.trim().length > 0 &&
        questionNe.trim().length > 0 &&
        modelAnswerEn.trim().length > 0 &&
        modelAnswerNe.trim().length > 0;

  async function submit(status: "draft" | "in_review") {
    setError(null);
    if (status === "in_review" && !parity) {
      setError("Every field in both languages is required before submitting for review.");
      return;
    }
    if (!questionEn.trim() && !questionNe.trim()) {
      setError("Enter the question text in at least one language.");
      return;
    }
    try {
      const question = await createQuestion.mutateAsync(
        type === "mcq_single"
          ? {
              type,
              questionEn,
              questionNe,
              explanationEn,
              explanationNe,
              options: LABELS.map((l) => ({ label: l, textEn: optionsEn[l], textNe: optionsNe[l] })),
              correctLabel: correct,
              difficulty,
              marks: Number(marks) || 1,
              negativeMarks: Number(negativeMarks) || 0,
              source,
              topicIds: topicId ? [topicId] : [],
              status,
            }
          : {
              type,
              questionEn,
              questionNe,
              explanationEn,
              explanationNe,
              modelAnswerEn,
              modelAnswerNe,
              rubric: rubric.filter((r) => r.criterionEn.trim() || r.criterionNe.trim()),
              difficulty,
              marks: Number(marks) || 1,
              negativeMarks: 0,
              source,
              topicIds: topicId ? [topicId] : [],
              status,
            },
      );
      router.push(`/admin/questions?highlight=${question.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const selectedTopic = topics?.find((t) => t.id === topicId);

  return (
    <AdminShell title="New question">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-headline text-xl font-semibold">New question</h2>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => router.push("/admin/questions")}>Cancel</Button>
          <Button variant="outlined" onClick={() => submit("draft")} disabled={createQuestion.isPending}>
            {createQuestion.isPending && <Loader2 className="size-4 animate-spin" />} Save draft
          </Button>
          <Button onClick={() => submit("in_review")} disabled={createQuestion.isPending}>
            {createQuestion.isPending && <Loader2 className="size-4 animate-spin" />} Save and submit for review
          </Button>
        </div>
      </div>

      {error && (
        <Card className="mb-4 border-wrong/30 bg-wrong/5 p-3 text-sm text-wrong">{error}</Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Card className="p-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold">नेपाली</p>
              <Textarea
                placeholder="प्रश्न यहाँ टाइप गर्नुहोस्..."
                className="min-h-24 lang-ne"
                value={questionNe}
                onChange={(e) => setQuestionNe(e.target.value)}
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">English</p>
              <Textarea
                placeholder="Type the question here..."
                className="min-h-24"
                value={questionEn}
                onChange={(e) => setQuestionEn(e.target.value)}
              />
            </div>
          </div>

          {type === "mcq_single" ? (
            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold">Options</p>
                <p className="text-xs text-muted-foreground">Select correct answer</p>
              </div>
              <div className="space-y-2.5">
                {LABELS.map((label) => (
                  <div
                    key={label}
                    className={`flex items-center gap-3 rounded-lg border p-3 ${correct === label ? "border-correct bg-correct/5" : "border-border"}`}
                  >
                    <span className={`flex size-7 shrink-0 items-center justify-center rounded-full font-data text-xs font-semibold ${correct === label ? "bg-correct text-white" : "border border-border"}`}>
                      {label}
                    </span>
                    <Input
                      placeholder={`विकल्प ${label}`}
                      className="lang-ne"
                      value={optionsNe[label]}
                      onChange={(e) => setOptionsNe((p) => ({ ...p, [label]: e.target.value }))}
                    />
                    <Input
                      placeholder={`Option ${label}`}
                      value={optionsEn[label]}
                      onChange={(e) => setOptionsEn((p) => ({ ...p, [label]: e.target.value }))}
                    />
                    <button
                      type="button"
                      onClick={() => setCorrect(label)}
                      className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${correct === label ? "border-correct bg-correct" : "border-border"}`}
                    >
                      {correct === label && <Check className="size-3 text-white" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-semibold">Model Answer (नेपाली)</p>
                  <Textarea
                    placeholder="नमूना उत्तर..."
                    className="min-h-24 lang-ne"
                    value={modelAnswerNe}
                    onChange={(e) => setModelAnswerNe(e.target.value)}
                  />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">Model Answer (English)</p>
                  <Textarea
                    placeholder="Model answer..."
                    className="min-h-24"
                    value={modelAnswerEn}
                    onChange={(e) => setModelAnswerEn(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold">Grading rubric</p>
                  <p className="text-xs text-muted-foreground">
                    {rubric.reduce((s, r) => s + (Number(r.points) || 0), 0)} / {marks} pts allocated
                  </p>
                </div>
                <div className="space-y-2">
                  {rubric.map((r, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-lg border border-border p-2.5">
                      <Input
                        placeholder="Criterion (नेपाली)"
                        className="lang-ne"
                        value={r.criterionNe}
                        onChange={(e) =>
                          setRubric((rows) => rows.map((row, j) => (j === i ? { ...row, criterionNe: e.target.value } : row)))
                        }
                      />
                      <Input
                        placeholder="Criterion (English)"
                        value={r.criterionEn}
                        onChange={(e) =>
                          setRubric((rows) => rows.map((row, j) => (j === i ? { ...row, criterionEn: e.target.value } : row)))
                        }
                      />
                      <Input
                        type="number"
                        step="0.5"
                        min="0"
                        className="w-20"
                        value={r.points}
                        onChange={(e) =>
                          setRubric((rows) => rows.map((row, j) => (j === i ? { ...row, points: Number(e.target.value) || 0 } : row)))
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setRubric((rows) => rows.filter((_, j) => j !== i))}
                        className="shrink-0 text-muted-foreground hover:text-wrong"
                        disabled={rubric.length === 1}
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="outlined"
                  size="sm"
                  className="mt-2"
                  onClick={() => setRubric((rows) => [...rows, { criterionEn: "", criterionNe: "", points: 1 }])}
                >
                  Add criterion
                </Button>
              </div>
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-sm font-semibold">Explanation (Optional)</p>
              <Textarea placeholder="स्पष्टीकरण..." className="lang-ne" value={explanationNe} onChange={(e) => setExplanationNe(e.target.value)} />
            </div>
            <div>
              <p className="mb-1.5 text-sm font-semibold opacity-0">.</p>
              <Textarea placeholder="Explanation..." value={explanationEn} onChange={(e) => setExplanationEn(e.target.value)} />
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card
            className={`flex items-center gap-2 p-4 ${parity ? "border-correct/30 bg-correct/5" : "border-flag/40 bg-flag/5"}`}
          >
            <Check className={`size-4 shrink-0 ${parity ? "text-correct" : "text-flag"}`} />
            <div>
              <p className={`text-sm font-semibold ${parity ? "text-correct" : "text-flag"}`}>Translation Parity</p>
              <p className="text-xs text-muted-foreground">
                {parity ? "Both languages complete — ready to publish." : "Fill in both languages for every field to submit for review."}
              </p>
            </div>
          </Card>

          <Card className="space-y-4 p-4">
            <div>
              <p className="mb-1.5 text-sm font-semibold">Type</p>
              <div className="flex gap-1 rounded-lg border border-border p-1">
                {(
                  [
                    { value: "mcq_single" as const, label: "MCQ" },
                    { value: "subjective" as const, label: "Subjective" },
                  ]
                ).map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setType(t.value)}
                    className={`flex-1 rounded-md py-1.5 text-sm ${type === t.value ? "bg-ink text-paper" : "text-muted-foreground"}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-sm font-semibold">Difficulty</p>
              <div className="flex gap-1 rounded-lg border border-border p-1">
                {(["easy", "medium", "hard"] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`flex-1 rounded-md py-1.5 text-sm capitalize ${difficulty === d ? "bg-ink text-paper" : "text-muted-foreground"}`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div className={type === "mcq_single" ? "grid grid-cols-2 gap-3" : ""}>
              <div>
                <p className="mb-1.5 text-sm font-semibold">Marks</p>
                <Input value={marks} onChange={(e) => setMarks(e.target.value)} type="number" step="0.5" min="0" />
              </div>
              {type === "mcq_single" && (
                <div>
                  <p className="mb-1.5 text-sm font-semibold text-wrong">Negative</p>
                  <Input value={negativeMarks} onChange={(e) => setNegativeMarks(e.target.value)} type="number" step="0.1" min="0" />
                </div>
              )}
            </div>
            <div>
              <p className="mb-1.5 text-sm font-semibold">Source Reference</p>
              <Input placeholder="e.g., Nepal Gazette 2079" value={source} onChange={(e) => setSource(e.target.value)} />
            </div>
            <div>
              <p className="mb-1.5 text-sm font-semibold">Syllabus Topic</p>
              <div className="space-y-2">
                <select
                  className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm"
                  value={categoryId ?? ""}
                  onChange={(e) => { setCategoryId(e.target.value || undefined); setLevelId(undefined); setSubjectId(undefined); setTopicId(undefined); }}
                >
                  <option value="">Category...</option>
                  {categories?.map((c) => <option key={c.id} value={c.id}>{c.name_en}</option>)}
                </select>
                <select
                  className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm disabled:opacity-50"
                  value={levelId ?? ""}
                  disabled={!categoryId}
                  onChange={(e) => { setLevelId(e.target.value || undefined); setSubjectId(undefined); setTopicId(undefined); }}
                >
                  <option value="">Level...</option>
                  {levels?.map((l) => <option key={l.id} value={l.id}>{l.name_en}</option>)}
                </select>
                <select
                  className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm disabled:opacity-50"
                  value={subjectId ?? ""}
                  disabled={!levelId}
                  onChange={(e) => { setSubjectId(e.target.value || undefined); setTopicId(undefined); }}
                >
                  <option value="">Subject...</option>
                  {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name_en}</option>)}
                </select>
                <select
                  className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm disabled:opacity-50"
                  value={topicId ?? ""}
                  disabled={!subjectId}
                  onChange={(e) => setTopicId(e.target.value || undefined)}
                >
                  <option value="">Topic...</option>
                  {topics?.map((t) => <option key={t.id} value={t.id}>{t.name_en}</option>)}
                </select>
              </div>
              {selectedTopic && (
                <div className="mt-2">
                  <Badge variant="outline">
                    {selectedTopic.name_en} <X className="ml-1 size-3 cursor-pointer" onClick={() => setTopicId(undefined)} />
                  </Badge>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
