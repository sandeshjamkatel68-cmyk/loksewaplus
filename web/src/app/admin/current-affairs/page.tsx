"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  type CurrentAffairInput,
  useAdminCurrentAffairs,
  useCreateCurrentAffair,
  useDeleteCurrentAffair,
  useSearchQuestionsForCurrentAffairs,
  useUpdateCurrentAffair,
} from "@/lib/queries/admin/current-affairs";
import { useCreateQuestion } from "@/lib/queries/admin/questions";

type CurrentAffair = NonNullable<ReturnType<typeof useAdminCurrentAffairs>["data"]>[number];

const EMPTY: CurrentAffairInput = {
  titleEn: "",
  titleNe: "",
  bodyEn: "",
  bodyNe: "",
  eventDate: new Date().toISOString().slice(0, 10),
  sourceUrl: "",
  imageUrl: "",
  contentType: "news",
  questionId: null,
  status: "published",
};

const statusVariant: Record<string, "success" | "default" | "danger"> = {
  published: "success",
  draft: "default",
  archived: "danger",
};

const typeVariant: Record<string, "outline" | "warning" | "success"> = {
  news: "outline",
  notice: "warning",
  link: "outline",
  mcq: "success",
};

function QuestionPicker({ value, onSelect }: { value: string | null; onSelect: (id: string, label: string) => void }) {
  const [search, setSearch] = useState("");
  const { data: results, isLoading } = useSearchQuestionsForCurrentAffairs(search);

  return (
    <div>
      <Input placeholder="Search published MCQ/True-False questions..." value={search} onChange={(e) => setSearch(e.target.value)} />
      {value && <p className="mt-1.5 text-xs text-correct">A question is selected below.</p>}
      {isLoading && (
        <div className="flex justify-center py-3">
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        </div>
      )}
      <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
        {results?.map((q) => (
          <button
            key={q.id}
            type="button"
            onClick={() => onSelect(q.id, q.question_en || q.question_ne)}
            className={`block w-full truncate rounded-lg border p-2 text-left text-sm ${value === q.id ? "border-secondary bg-secondary/5" : "border-border"}`}
          >
            {q.question_en || q.question_ne}
          </button>
        ))}
      </div>
    </div>
  );
}

const EMPTY_NEW_MCQ = {
  questionEn: "",
  questionNe: "",
  optionsEn: { A: "", B: "", C: "", D: "" } as Record<"A" | "B" | "C" | "D", string>,
  optionsNe: { A: "", B: "", C: "", D: "" } as Record<"A" | "B" | "C" | "D", string>,
  correctLabel: "A" as "A" | "B" | "C" | "D",
};

function NewMcqAuthor({
  value,
  onChange,
}: {
  value: typeof EMPTY_NEW_MCQ;
  onChange: (v: typeof EMPTY_NEW_MCQ) => void;
}) {
  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <div className="grid grid-cols-2 gap-2">
        <Textarea placeholder="Question (English)" value={value.questionEn} onChange={(e) => onChange({ ...value, questionEn: e.target.value })} />
        <Textarea placeholder="प्रश्न (नेपाली)" className="lang-ne" value={value.questionNe} onChange={(e) => onChange({ ...value, questionNe: e.target.value })} />
      </div>
      {(["A", "B", "C", "D"] as const).map((label) => (
        <div key={label} className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...value, correctLabel: label })}
            className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
              value.correctLabel === label ? "border-correct bg-correct/10 text-correct" : "border-border text-muted-foreground"
            }`}
            title="Mark as correct answer"
          >
            {label}
          </button>
          <Input
            placeholder={`Option ${label} (English)`}
            value={value.optionsEn[label]}
            onChange={(e) => onChange({ ...value, optionsEn: { ...value.optionsEn, [label]: e.target.value } })}
          />
          <Input
            placeholder={`विकल्प ${label} (नेपाली)`}
            className="lang-ne"
            value={value.optionsNe[label]}
            onChange={(e) => onChange({ ...value, optionsNe: { ...value.optionsNe, [label]: e.target.value } })}
          />
        </div>
      ))}
      <p className="text-xs text-muted-foreground">Click a letter to mark it as the correct answer — currently {value.correctLabel}.</p>
    </div>
  );
}

function CurrentAffairFormDialog({ item, trigger }: { item?: CurrentAffair; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<CurrentAffairInput>(
    item
      ? {
          titleEn: item.title_en,
          titleNe: item.title_ne,
          bodyEn: item.body_en ?? "",
          bodyNe: item.body_ne ?? "",
          eventDate: item.event_date,
          sourceUrl: item.source_url ?? "",
          imageUrl: item.image_url ?? "",
          contentType: item.content_type,
          questionId: item.question_id,
          status: item.status,
        }
      : EMPTY,
  );
  const [questionLabel, setQuestionLabel] = useState(
    item?.questions ? (item.questions as { question_en: string }).question_en : "",
  );
  // Editing an entry that already links a question keeps the picker so
  // you can see/swap what's linked; a fresh entry defaults to writing a
  // brand-new MCQ on the spot instead of requiring one to already exist
  // in the question bank first.
  const [mcqMode, setMcqMode] = useState<"existing" | "new">(item?.question_id ? "existing" : "new");
  const [newMcq, setNewMcq] = useState(EMPTY_NEW_MCQ);
  const [error, setError] = useState<string | null>(null);

  const createOne = useCreateCurrentAffair();
  const updateOne = useUpdateCurrentAffair(item?.id ?? "");
  const createQuestion = useCreateQuestion();
  const isPending = createOne.isPending || updateOne.isPending || createQuestion.isPending;

  async function submit() {
    setError(null);
    if (!form.titleEn.trim() || !form.titleNe.trim()) {
      setError("Enter a title in both languages.");
      return;
    }

    let finalForm = form;
    if (form.contentType === "mcq") {
      if (mcqMode === "existing" && !form.questionId) {
        setError("Select a question for an MCQ entry.");
        return;
      }
      if (mcqMode === "new") {
        const options = (["A", "B", "C", "D"] as const).map((label) => ({
          label,
          textEn: newMcq.optionsEn[label],
          textNe: newMcq.optionsNe[label],
        }));
        if (!newMcq.questionEn.trim() || !newMcq.questionNe.trim() || options.some((o) => !o.textEn.trim() || !o.textNe.trim())) {
          setError("Fill in the question and all 4 options in both languages.");
          return;
        }
        try {
          const question = await createQuestion.mutateAsync({
            type: "mcq_single",
            questionEn: newMcq.questionEn,
            questionNe: newMcq.questionNe,
            explanationEn: "",
            explanationNe: "",
            difficulty: "medium",
            marks: 1,
            negativeMarks: 0,
            source: form.sourceUrl,
            topicIds: [],
            status: "published",
            options,
            correctLabels: [newMcq.correctLabel],
          });
          finalForm = { ...form, questionId: question.id };
        } catch (e) {
          setError((e as Error).message);
          return;
        }
      }
    }

    try {
      if (item) await updateOne.mutateAsync(finalForm);
      else await createOne.mutateAsync(finalForm);
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v && !item) { setForm(EMPTY); setQuestionLabel(""); setMcqMode("new"); setNewMcq(EMPTY_NEW_MCQ); } }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? "Edit current affairs entry" : "New current affairs entry"}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[70vh] space-y-3 overflow-y-auto">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Type</p>
            <div className="flex gap-1 rounded-lg border border-border p-1">
              {(["news", "notice", "link", "mcq"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, contentType: t }))}
                  className={`flex-1 rounded-md py-1.5 text-sm capitalize ${form.contentType === t ? "bg-ink text-paper" : "text-muted-foreground"}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Title (English)" value={form.titleEn} onChange={(e) => setForm((f) => ({ ...f, titleEn: e.target.value }))} />
            <Input placeholder="शीर्षक (नेपाली)" className="lang-ne" value={form.titleNe} onChange={(e) => setForm((f) => ({ ...f, titleNe: e.target.value }))} />
          </div>

          <Input type="date" value={form.eventDate} onChange={(e) => setForm((f) => ({ ...f, eventDate: e.target.value }))} />

          {form.contentType === "mcq" ? (
            <div className="space-y-2">
              <div className="flex gap-1 rounded-lg border border-border p-1">
                {(["new", "existing"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMcqMode(m)}
                    className={`flex-1 rounded-md py-1.5 text-sm ${mcqMode === m ? "bg-ink text-paper" : "text-muted-foreground"}`}
                  >
                    {m === "new" ? "Write new question" : "Pick from question bank"}
                  </button>
                ))}
              </div>
              {mcqMode === "new" ? (
                <NewMcqAuthor value={newMcq} onChange={setNewMcq} />
              ) : (
                <QuestionPicker
                  value={form.questionId}
                  onSelect={(id, label) => { setForm((f) => ({ ...f, questionId: id })); setQuestionLabel(label); }}
                />
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Textarea placeholder="Body (English, optional)" value={form.bodyEn} onChange={(e) => setForm((f) => ({ ...f, bodyEn: e.target.value }))} />
              <Textarea placeholder="विवरण (नेपाली, वैकल्पिक)" className="lang-ne" value={form.bodyNe} onChange={(e) => setForm((f) => ({ ...f, bodyNe: e.target.value }))} />
            </div>
          )}
          {questionLabel && form.contentType === "mcq" && mcqMode === "existing" && (
            <p className="rounded-lg border border-border bg-muted p-2 text-xs text-muted-foreground">{questionLabel}</p>
          )}

          {form.contentType === "link" && (
            <Input placeholder="https://..." value={form.sourceUrl} onChange={(e) => setForm((f) => ({ ...f, sourceUrl: e.target.value }))} />
          )}
          {form.contentType !== "link" && (
            <Input placeholder="Source URL (optional)" value={form.sourceUrl} onChange={(e) => setForm((f) => ({ ...f, sourceUrl: e.target.value }))} />
          )}
          {form.contentType !== "mcq" && (
            <div>
              <Input
                placeholder="Image URL (optional — e.g. a Gorkhapatra clipping/photo)"
                value={form.imageUrl}
                onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
              />
              {form.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- admin-pasted external URL, not a local/static asset
                <img src={form.imageUrl} alt="" className="mt-2 max-h-40 rounded-lg border border-border object-cover" />
              )}
            </div>
          )}

          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Status</p>
            <div className="flex gap-1 rounded-lg border border-border p-1">
              {(["draft", "published", "archived"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, status: s }))}
                  className={`flex-1 rounded-md py-1.5 text-sm capitalize ${form.status === s ? "bg-ink text-paper" : "text-muted-foreground"}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-wrong">{error}</p>}

          <Button className="w-full" onClick={submit} disabled={isPending}>
            {isPending && <Loader2 className="size-4 animate-spin" />} {item ? "Save changes" : "Create entry"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PullNowButton() {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const queryClient = useQueryClient();

  async function run() {
    setPending(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/gorkhapatra-pull", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Pull failed");
      setResult(
        `${data.newsInserted} news item${data.newsInserted === 1 ? "" : "s"} added, ${data.mcqsDrafted} MCQ${data.mcqsDrafted === 1 ? "" : "s"} drafted for review, ${data.bastugatPublished + data.bisayagatPublished} Gorkhapatra Q&A published${data.skippedDuplicate ? `, ${data.skippedDuplicate} already seen` : ""}.`,
      );
      queryClient.invalidateQueries({ queryKey: ["admin-current-affairs"] });
    } catch (e) {
      setResult((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="outlined" onClick={run} disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Pull latest news now
      </Button>
      {result && <p className="max-w-xs text-right text-xs text-muted-foreground">{result}</p>}
    </div>
  );
}

export default function AdminCurrentAffairsPage() {
  const { data: items, isLoading } = useAdminCurrentAffairs();
  const deleteOne = useDeleteCurrentAffair();

  return (
    <AdminShell title="Current Affairs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <Badge variant="outline" className="mr-2">{items?.length ?? 0} total</Badge>
          Shown on every student&apos;s dashboard once published — nothing shows until you add something here.
          News auto-pulls daily from Gorkhapatra; AI-drafted MCQs need review before they publish.
        </p>
        <div className="flex items-center gap-2">
          <PullNowButton />
          <CurrentAffairFormDialog trigger={<Button><Plus className="size-4" /> New entry</Button>} />
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && items && items.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          Nothing yet. Add a news blurb, notice, link, or MCQ teaser for the dashboard.
        </Card>
      )}

      <div className="space-y-3">
        {items?.map((item) => (
          <Card key={item.id} className="flex items-start justify-between gap-3 p-4">
            {item.image_url && (
              // eslint-disable-next-line @next/next/no-img-element -- admin-pasted external URL, not a local/static asset
              <img src={item.image_url} alt="" className="size-14 shrink-0 rounded-lg border border-border object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{item.title_en}</p>
                <Badge variant={statusVariant[item.status]}>{item.status}</Badge>
                <Badge variant={typeVariant[item.content_type]} className="capitalize">{item.content_type}</Badge>
                {(item.questions as { ai_generated?: boolean } | null)?.ai_generated && (
                  <Badge variant="warning">
                    <Sparkles className="size-3" /> AI-drafted
                  </Badge>
                )}
              </div>
              <p className="lang-ne mt-0.5 text-sm text-muted-foreground">{item.title_ne}</p>
              <p className="mt-1 text-xs text-muted-foreground">{new Date(item.event_date).toLocaleDateString()}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <CurrentAffairFormDialog item={item} trigger={<Button size="sm" variant="outlined">Edit</Button>} />
              <Button
                size="sm"
                variant="destructive"
                onClick={() => confirm(`Delete "${item.title_en}"?`) && deleteOne.mutate(item.id)}
                disabled={deleteOne.isPending}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </AdminShell>
  );
}
