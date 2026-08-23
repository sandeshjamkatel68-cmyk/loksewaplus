"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  type GorkhapatraEntryInput,
  type GorkhapatraSection,
  useAdminGorkhapatraEntries,
  useCreateGorkhapatraEntry,
  useDeleteGorkhapatraEntry,
  useSearchQuestionsForGorkhapatra,
  useUpdateGorkhapatraEntry,
} from "@/lib/queries/admin/gorkhapatra";

type GorkhapatraEntry = NonNullable<ReturnType<typeof useAdminGorkhapatraEntries>["data"]>[number];

const SECTIONS: { value: GorkhapatraSection; label: string }[] = [
  { value: "mcq", label: "Gorkhapatra MCQ" },
  { value: "bastugat", label: "Bastugat Prashna Uttar" },
  { value: "bisayagat", label: "Bisayagat Samagri" },
];

const statusVariant: Record<string, "success" | "default" | "danger"> = {
  published: "success",
  draft: "default",
  archived: "danger",
};

function emptyForm(section: GorkhapatraSection): GorkhapatraEntryInput {
  return {
    section,
    publishedDate: new Date().toISOString().slice(0, 10),
    questionId: null,
    questionEn: "",
    questionNe: "",
    answerEn: "",
    answerNe: "",
    imageUrl: "",
    sourceUrl: "",
    status: "published",
  };
}

function QuestionPicker({ value, onSelect }: { value: string | null; onSelect: (id: string, label: string) => void }) {
  const [search, setSearch] = useState("");
  const { data: results, isLoading } = useSearchQuestionsForGorkhapatra(search);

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

function EntryFormDialog({
  section,
  item,
  trigger,
}: {
  section: GorkhapatraSection;
  item?: GorkhapatraEntry;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<GorkhapatraEntryInput>(
    item
      ? {
          section: item.section,
          publishedDate: item.published_date,
          questionId: item.question_id,
          questionEn: item.question_en,
          questionNe: item.question_ne,
          answerEn: item.answer_en,
          answerNe: item.answer_ne,
          imageUrl: item.image_url ?? "",
          sourceUrl: item.source_url ?? "",
          status: item.status,
        }
      : emptyForm(section),
  );
  const [questionLabel, setQuestionLabel] = useState(
    item?.questions ? (item.questions as { question_en: string }).question_en : "",
  );
  const [error, setError] = useState<string | null>(null);

  const createOne = useCreateGorkhapatraEntry();
  const updateOne = useUpdateGorkhapatraEntry(item?.id ?? "");
  const isPending = createOne.isPending || updateOne.isPending;

  async function submit() {
    setError(null);
    if (form.section === "mcq" && !form.questionId) {
      setError("Select a question for this MCQ entry.");
      return;
    }
    if (form.section !== "mcq" && (!form.questionEn.trim() || !form.answerEn.trim())) {
      setError("Enter both the question and the answer.");
      return;
    }
    try {
      if (item) await updateOne.mutateAsync(form);
      else await createOne.mutateAsync(form);
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v && !item) { setForm(emptyForm(section)); setQuestionLabel(""); } }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? "Edit entry" : "New entry"} — {SECTIONS.find((s) => s.value === section)?.label}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[70vh] space-y-3 overflow-y-auto">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Published date (Wednesday)</p>
            <Input type="date" value={form.publishedDate} onChange={(e) => setForm((f) => ({ ...f, publishedDate: e.target.value }))} />
          </div>

          {form.section === "mcq" ? (
            <QuestionPicker
              value={form.questionId}
              onSelect={(id, label) => { setForm((f) => ({ ...f, questionId: id })); setQuestionLabel(label); }}
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Textarea placeholder="Question (English)" value={form.questionEn} onChange={(e) => setForm((f) => ({ ...f, questionEn: e.target.value }))} />
                <Textarea placeholder="प्रश्न (नेपाली)" className="lang-ne" value={form.questionNe} onChange={(e) => setForm((f) => ({ ...f, questionNe: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Textarea placeholder="Answer (English)" value={form.answerEn} onChange={(e) => setForm((f) => ({ ...f, answerEn: e.target.value }))} />
                <Textarea placeholder="उत्तर (नेपाली)" className="lang-ne" value={form.answerNe} onChange={(e) => setForm((f) => ({ ...f, answerNe: e.target.value }))} />
              </div>
            </>
          )}
          {questionLabel && form.section === "mcq" && (
            <p className="rounded-lg border border-border bg-muted p-2 text-xs text-muted-foreground">{questionLabel}</p>
          )}

          <Input placeholder="Source URL (optional)" value={form.sourceUrl} onChange={(e) => setForm((f) => ({ ...f, sourceUrl: e.target.value }))} />
          {form.section !== "mcq" && (
            <div>
              <Input
                placeholder="Image URL (optional — e.g. a scan of the Gorkhapatra page)"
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

export default function AdminGorkhapatraPage() {
  const [section, setSection] = useState<GorkhapatraSection>("mcq");
  const { data: items, isLoading } = useAdminGorkhapatraEntries(section);
  const deleteOne = useDeleteGorkhapatraEntry(section);

  return (
    <AdminShell title="Gorkhapatra">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <Badge variant="outline" className="mr-2">{items?.length ?? 0} in this section</Badge>
          Always reachable in the app, whether or not there's content — published every Wednesday.
        </p>
        <EntryFormDialog section={section} trigger={<Button><Plus className="size-4" /> New entry</Button>} />
      </div>

      <Tabs value={section} onValueChange={(v) => setSection(v as GorkhapatraSection)} className="mb-4">
        <TabsList>
          {SECTIONS.map((s) => (
            <TabsTrigger key={s.value} value={s.value}>{s.label}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && items && items.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          Nothing in {SECTIONS.find((s) => s.value === section)?.label} yet.
        </Card>
      )}

      <div className="space-y-3">
        {items?.map((item) => {
          const q = item.questions as { question_en: string; question_ne: string } | null;
          return (
            <Card key={item.id} className="flex items-start justify-between gap-3 p-4">
              {item.image_url && (
                // eslint-disable-next-line @next/next/no-img-element -- admin-pasted external URL, not a local/static asset
                <img src={item.image_url} alt="" className="size-14 shrink-0 rounded-lg border border-border object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">
                    {item.section === "mcq" ? (q?.question_en ?? "(no question linked)") : item.question_en}
                  </p>
                  <Badge variant={statusVariant[item.status]}>{item.status}</Badge>
                </div>
                {item.section !== "mcq" && <p className="lang-ne mt-0.5 text-sm text-muted-foreground">{item.answer_en}</p>}
                <p className="mt-1 text-xs text-muted-foreground">{new Date(item.published_date).toLocaleDateString()}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <EntryFormDialog section={section} item={item} trigger={<Button size="sm" variant="outlined">Edit</Button>} />
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => confirm("Delete this entry?") && deleteOne.mutate(item.id)}
                  disabled={deleteOne.isPending}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </AdminShell>
  );
}
