"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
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
  const [error, setError] = useState<string | null>(null);

  const createOne = useCreateCurrentAffair();
  const updateOne = useUpdateCurrentAffair(item?.id ?? "");
  const isPending = createOne.isPending || updateOne.isPending;

  async function submit() {
    setError(null);
    if (!form.titleEn.trim() || !form.titleNe.trim()) {
      setError("Enter a title in both languages.");
      return;
    }
    if (form.contentType === "mcq" && !form.questionId) {
      setError("Select a question for an MCQ entry.");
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
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v && !item) { setForm(EMPTY); setQuestionLabel(""); } }}>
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
            <QuestionPicker
              value={form.questionId}
              onSelect={(id, label) => { setForm((f) => ({ ...f, questionId: id })); setQuestionLabel(label); }}
            />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Textarea placeholder="Body (English, optional)" value={form.bodyEn} onChange={(e) => setForm((f) => ({ ...f, bodyEn: e.target.value }))} />
              <Textarea placeholder="विवरण (नेपाली, वैकल्पिक)" className="lang-ne" value={form.bodyNe} onChange={(e) => setForm((f) => ({ ...f, bodyNe: e.target.value }))} />
            </div>
          )}
          {questionLabel && form.contentType === "mcq" && (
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

export default function AdminCurrentAffairsPage() {
  const { data: items, isLoading } = useAdminCurrentAffairs();
  const deleteOne = useDeleteCurrentAffair();

  return (
    <AdminShell title="Current Affairs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <Badge variant="outline" className="mr-2">{items?.length ?? 0} total</Badge>
          Shown on every student&apos;s dashboard once published — nothing shows until you add something here.
        </p>
        <CurrentAffairFormDialog trigger={<Button><Plus className="size-4" /> New entry</Button>} />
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
