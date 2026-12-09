"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, GripVertical, Loader2, Plus, RotateCcw, Shuffle, Trash2, X } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminCategories, useAdminLevels, useAdminSubjectsByCategory, useAdminTopics, useCreateLevel } from "@/lib/queries/admin/taxonomy";
import { CascadingTopicSelect } from "@/components/admin/cascading-topic-select";
import {
  useAddQuestionsToSet,
  useAdminSet,
  useDeleteSet,
  useSetShuffleQuestionsFlag,
  useShuffleSetQuestions,
  useUnshuffleSetQuestions,
  useQuestionBankSearch,
  useRemoveQuestionFromSet,
  useReorderSetQuestions,
  useSetStatus,
  useUpdateSet,
} from "@/lib/queries/admin/sets";
import { useCurrentProfile } from "@/lib/queries/profile";

const statusVariant: Record<string, "success" | "warning" | "default" | "danger"> = {
  published: "success",
  pending_review: "warning",
  draft: "default",
  archived: "danger",
};

const ANY = "__any__";

function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function AddQuestionDialog({ setId, excludeIds }: { setId: string; excludeIds: string[] }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  // Defaults to "Any" at every level: search the WHOLE bank, every
  // status (draft/in_review/published), including questions already
  // placed in other sets. Pre-scoping this to the current set's own
  // subject/topic (the old behavior) hid exactly the questions an
  // admin most needs to find here: ones authored or imported under a
  // different subject/topic than this set's own, or not tagged to any
  // topic at all. The Category/Subject/Topic selects still let an
  // admin narrow down on purpose, but never start narrowed.
  const [filterCategoryId, setFilterCategoryId] = useState(ANY);
  const [filterSubjectId, setFilterSubjectId] = useState(ANY);
  const [filterTopicId, setFilterTopicId] = useState(ANY);
  const [filterStatus, setFilterStatus] = useState(ANY);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { data: categories } = useAdminCategories();
  const { data: subjects } = useAdminSubjectsByCategory(filterCategoryId !== ANY ? filterCategoryId : undefined);
  const { data: topics } = useAdminTopics(filterSubjectId !== ANY ? filterSubjectId : undefined);

  const { data: results, isLoading } = useQuestionBankSearch(
    {
      categoryId: filterCategoryId !== ANY ? filterCategoryId : undefined,
      subjectId: filterSubjectId !== ANY ? filterSubjectId : undefined,
      topicId: filterTopicId !== ANY ? filterTopicId : undefined,
      status: filterStatus !== ANY ? filterStatus : undefined,
    },
    search,
    excludeIds,
  );
  const addQuestions = useAddQuestionsToSet(setId);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (!results) return;
    setSelected((prev) => (prev.size === results.length ? new Set() : new Set(results.map((q) => q.id))));
  }

  async function addSelected() {
    await addQuestions.mutateAsync([...selected]);
    setSelected(new Set());
    setOpen(false);
  }

  const selectedMarks = results?.filter((q) => selected.has(q.id)).reduce((sum, q) => sum + q.marks, 0) ?? 0;

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setSelected(new Set()); }}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="size-4" /> Add questions
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add questions to this set</DialogTitle>
        </DialogHeader>
        <Input
          placeholder="Search question text (English or Nepali)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Select
            value={filterCategoryId}
            onValueChange={(v) => {
              setFilterCategoryId(v);
              setFilterSubjectId(ANY);
              setFilterTopicId(ANY);
            }}
          >
            <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any category</SelectItem>
              {categories?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name_en}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select
            value={filterSubjectId}
            onValueChange={(v) => {
              setFilterSubjectId(v);
              setFilterTopicId(ANY);
            }}
            disabled={filterCategoryId === ANY}
          >
            <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Subject" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any subject</SelectItem>
              {subjects?.map((s) => <SelectItem key={s.id} value={s.id}>{s.name_en}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterTopicId} onValueChange={setFilterTopicId} disabled={filterSubjectId === ANY}>
            <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Topic" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any topic</SelectItem>
              {topics?.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {"  ".repeat(t.depth)}
                  {t.depth > 0 ? "↳ " : ""}
                  {t.name_en}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="h-9 w-40 text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="in_review">In review</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="retired">Retired</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Sorted newest upload first</p>
        </div>
        {!isLoading && results && results.length > 0 && (
          <label className="mt-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Checkbox checked={selected.size === results.length} onCheckedChange={toggleAll} />
            Select all {results.length} shown
          </label>
        )}
        <div className="mt-2 max-h-80 space-y-2 overflow-y-auto">
          {isLoading && (
            <div className="flex justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          )}
          {!isLoading && results?.length === 0 && (
            <p className="py-3 text-center text-sm text-muted-foreground">
              {filterCategoryId === ANY
                ? "No matching questions anywhere in the bank."
                : "No matching questions in this filter. Try widening Category/Subject/Topic to \"Any\"."}
            </p>
          )}
          {results?.map((q, i) => (
            <label
              key={q.id}
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 hover:bg-muted"
            >
              <span className="w-5 shrink-0 font-data text-xs text-muted-foreground">{i + 1}</span>
              <Checkbox checked={selected.has(q.id)} onCheckedChange={() => toggle(q.id)} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{q.question_en || q.question_ne}</p>
                <p className="text-xs capitalize text-muted-foreground">
                  {q.type.replace("_", " ")} · {q.status} · {timeAgo(q.created_at)}
                </p>
              </div>
              <Badge variant="outline" className="shrink-0">{q.marks} mk</Badge>
            </label>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
          <p className="text-sm text-muted-foreground">
            {selected.size} selected{selected.size > 0 ? ` · ${selectedMarks} marks` : ""}
          </p>
          <Button size="sm" disabled={selected.size === 0 || addQuestions.isPending} onClick={addSelected}>
            {addQuestions.isPending && <Loader2 className="size-4 animate-spin" />} Add {selected.size || ""} question{selected.size === 1 ? "" : "s"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function EditSetPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = use(params);
  const router = useRouter();
  const { data, isLoading } = useAdminSet(setId);
  const { data: categories } = useAdminCategories();

  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [levelId, setLevelId] = useState<string | undefined>();
  const [subjectId, setSubjectId] = useState<string | undefined>();
  const [topicId, setTopicId] = useState<string | undefined>();
  const { data: levels } = useAdminLevels(categoryId);
  const { data: subjects } = useAdminSubjectsByCategory(categoryId);
  const createLevel = useCreateLevel();

  const [titleEn, setTitleEn] = useState("");
  const [titleNe, setTitleNe] = useState("");
  const [setNumber, setSetNumber] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("20");
  const [passPercentage, setPassPercentage] = useState("40");
  const [access, setAccess] = useState<"free" | "premium">("free");
  const [examYear, setExamYear] = useState("");
  const [examBody, setExamBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!data || hydrated) return;
    setCategoryId(data.set.category_id ?? undefined);
    setLevelId(data.set.level_id ?? undefined);
    setSubjectId(data.set.subject_id ?? undefined);
    setTopicId(data.set.topic_id ?? undefined);
    setTitleEn(data.set.title_en);
    setTitleNe(data.set.title_ne);
    setSetNumber(data.set.set_number ?? "");
    setDurationMinutes(String(Math.round(data.set.duration_seconds / 60)));
    setPassPercentage(String(data.set.pass_percentage));
    setAccess(data.set.access as "free" | "premium");
    setExamYear(data.set.exam_year ? String(data.set.exam_year) : "");
    setExamBody(data.set.exam_body ?? "");
    setHydrated(true);
  }, [data, hydrated]);

  // No separate "Level" step in this editor - same hidden-"General"-
  // level convention as the question forms and the CSV importer. Only
  // kicks in once `hydrated`, so it never races the pre-fill above
  // setting the set's real (existing) levelId first.
  useEffect(() => {
    if (!hydrated || !categoryId || levelId) return;
    if (levels === undefined) return; // still loading
    if (levels.length > 0) {
      setLevelId(levels[0].id);
    } else if (!createLevel.isPending) {
      createLevel.mutate(
        { categoryId, nameEn: "General", nameNe: "General", slug: "general" },
        { onSuccess: (level) => setLevelId(level.id) },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, categoryId, levels, levelId]);

  const updateSet = useUpdateSet(setId);
  const setStatus = useSetStatus(setId);
  const deleteSet = useDeleteSet();
  const { profile } = useCurrentProfile();
  const isAdmin = profile?.role === "admin";
  const shuffleQuestions = useShuffleSetQuestions(setId);
  const unshuffleQuestions = useUnshuffleSetQuestions(setId);
  const setShuffleFlag = useSetShuffleQuestionsFlag(setId);
  const removeQuestion = useRemoveQuestionFromSet(setId);
  const reorder = useReorderSetQuestions(setId);

  async function saveMeta() {
    setError(null);
    if (!categoryId || !levelId || !subjectId) {
      setError("Select a category, level, and subject.");
      return;
    }
    try {
      await updateSet.mutateAsync({
        titleEn,
        titleNe,
        categoryId,
        levelId,
        subjectId,
        topicId: topicId ?? null,
        setNumber,
        descriptionEn: data?.set.description_en ?? "",
        descriptionNe: data?.set.description_ne ?? "",
        durationSeconds: (Number(durationMinutes) || 0) * 60,
        passPercentage: Number(passPercentage) || 40,
        mode: (data?.set.mode as "practice" | "mock" | "daily" | "room") ?? "practice",
        access,
        examYear: examYear.trim() ? Number(examYear) : null,
        examBody: examBody.trim(),
      });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this set permanently? This cannot be undone.")) return;
    try {
      await deleteSet.mutateAsync(setId);
      router.push("/admin/sets");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function move(index: number, dir: -1 | 1) {
    if (!data) return;
    const ids = data.questions.map((q) => q.question_id);
    const target = index + dir;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder.mutate(ids);
  }

  /** Drag a question straight to any position in one move instead of
   *  walking it there one Up/Down click at a time — moving a question
   *  from position 1 to 20 in a 25-question set used to take 19
   *  separate clicks (and 19 separate saves); dragging it is one. */
  function moveTo(from: number, to: number) {
    if (!data || from === to) return;
    const ids = data.questions.map((q) => q.question_id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    reorder.mutate(ids);
  }

  if (isLoading || !data) {
    return (
      <AdminShell title="Set">
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading set...
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell title={data.set.title_en}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge variant={statusVariant[data.set.status]}>{data.set.status.replace("_", " ")}</Badge>
          {data.set.status === "pending_review" && !isAdmin && (
            <p className="text-xs text-muted-foreground">Waiting for an admin to review and publish this.</p>
          )}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outlined" asChild>
            <Link href={`/admin/sets/${setId}/play`}>Play / Preview</Link>
          </Button>
          {isAdmin ? (
            <>
              {data.set.status !== "published" && (
                <Button size="sm" onClick={() => setStatus.mutate("published")} disabled={setStatus.isPending}>
                  Publish
                </Button>
              )}
              {data.set.status === "published" && (
                <Button size="sm" variant="outlined" onClick={() => setStatus.mutate("draft")} disabled={setStatus.isPending}>
                  Unpublish
                </Button>
              )}
              {data.set.status === "pending_review" && (
                <Button size="sm" variant="outlined" onClick={() => setStatus.mutate("draft")} disabled={setStatus.isPending}>
                  Send back to draft
                </Button>
              )}
            </>
          ) : (
            <>
              {(data.set.status === "draft" || data.set.status === "archived") && (
                <Button size="sm" onClick={() => setStatus.mutate("pending_review")} disabled={setStatus.isPending}>
                  Submit for review
                </Button>
              )}
            </>
          )}
          <Button
            size="sm"
            variant="outlined"
            disabled={shuffleQuestions.isPending || data.questions.length < 2}
            onClick={() => shuffleQuestions.mutate()}
            title="Randomizes the stored question order. Option order is never shuffled."
          >
            <Shuffle className="size-4" /> Shuffle questions
          </Button>
          {!!data.set.pre_shuffle_question_order?.length && (
            <Button
              size="sm"
              variant="outlined"
              disabled={unshuffleQuestions.isPending}
              onClick={() => unshuffleQuestions.mutate()}
              title="Restores the question order from right before the last shuffle."
            >
              <RotateCcw className="size-4" /> Unshuffle
            </Button>
          )}
          {data.set.status !== "archived" && (
            <Button size="sm" variant="outlined" onClick={() => setStatus.mutate("archived")} disabled={setStatus.isPending}>
              Archive
            </Button>
          )}
          {isAdmin && (
            <Button size="sm" variant="destructive" onClick={handleDelete} disabled={deleteSet.isPending}>
              <Trash2 className="size-4" /> Delete
            </Button>
          )}
        </div>
      </div>

      {error && <Card className="mb-4 border-wrong/30 bg-wrong/5 p-3 text-sm text-wrong-fg">{error}</Card>}

      <div className="grid min-w-0 gap-5 lg:grid-cols-[1fr_360px]">
        <Card className="min-w-0 p-5">
          <div className="mb-1 flex items-center justify-between">
            <p className="text-sm font-semibold">Questions ({data.questions.length}) · {data.set.total_marks} marks</p>
            {subjectId && (
              <AddQuestionDialog setId={setId} excludeIds={data.questions.map((q) => q.question_id)} />
            )}
          </div>
          <label className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
            <Checkbox
              checked={data.set.shuffle_questions}
              onCheckedChange={(v) => setShuffleFlag.mutate(!!v)}
              disabled={setShuffleFlag.isPending}
            />
            Randomize question order per student/attempt
            {!data.set.shuffle_questions && " (off, so the order below is exactly what every student sees)"}
          </label>
          {data.questions.length === 0 && (
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No questions yet. Add some from this subject's bank, or import a CSV with matching topic_path and set_number.
            </p>
          )}
          <div className="space-y-2">
            {data.questions.map((sq, i) => (
              <div
                key={sq.question_id}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== i) setDragOverIndex(i);
                }}
                onDragLeave={() => setDragOverIndex((cur) => (cur === i ? null : cur))}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null) moveTo(dragIndex, i);
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                className={`flex items-center gap-3 rounded-lg border p-3 transition-colors ${
                  dragOverIndex === i ? "border-secondary bg-secondary/5" : "border-border"
                } ${dragIndex === i ? "opacity-40" : ""}`}
              >
                <GripVertical
                  aria-hidden
                  className="size-4 shrink-0 cursor-grab text-muted-foreground/50 active:cursor-grabbing"
                />
                <span className="font-data text-xs text-muted-foreground">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{sq.questions.question_en || sq.questions.question_ne}</p>
                  <p className="text-xs capitalize text-muted-foreground">
                    {sq.questions.type.replace("_", " ")} · {sq.marks_override ?? sq.questions.marks} marks · {sq.questions.status}
                  </p>
                </div>
                <Link href={`/admin/questions/${sq.question_id}/edit`} className="shrink-0 text-xs font-medium text-secondary-fg hover:underline">
                  Edit
                </Link>
                <button aria-label="Move up" type="button" onClick={() => move(i, -1)} disabled={i === 0} className="text-muted-foreground hover:text-foreground disabled:opacity-30">
                  <ArrowUp className="size-4" />
                </button>
                <button aria-label="Move down" type="button" onClick={() => move(i, 1)} disabled={i === data.questions.length - 1} className="text-muted-foreground hover:text-foreground disabled:opacity-30">
                  <ArrowDown className="size-4" />
                </button>
                <button aria-label="Remove" type="button" onClick={() => removeQuestion.mutate(sq.question_id)} className="text-muted-foreground hover:text-wrong-fg">
                  <X className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="h-fit space-y-4 p-5">
          <p className="text-sm font-semibold">Set details</p>
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Path</p>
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
                value={subjectId ?? ""}
                disabled={!categoryId}
                onChange={(e) => { setSubjectId(e.target.value || undefined); setTopicId(undefined); }}
              >
                <option value="">Subject...</option>
                {subjects?.map((s) => <option key={s.id} value={s.id}>{s.name_en}</option>)}
              </select>
              <CascadingTopicSelect
                subjectId={subjectId}
                value={topicId}
                onChange={setTopicId}
                disabled={!subjectId}
                firstPlaceholder="Topic (optional)..."
                className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm disabled:opacity-50"
              />
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Title (English)</p>
            <Input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Title (नेपाली)</p>
            <Input className="lang-ne" value={titleNe} onChange={(e) => setTitleNe(e.target.value)} />
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Set number</p>
            <Input value={setNumber} onChange={(e) => setSetNumber(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Duration (min)</p>
              <Input type="number" min="0" value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Shows a real countdown and auto-submits when it hits 0. Set to 0 for untimed practice (counts up instead).
              </p>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Pass %</p>
              <Input type="number" min="0" max="100" value={passPercentage} onChange={(e) => setPassPercentage(e.target.value)} />
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Access</p>
            <div className="flex gap-1 rounded-lg border border-border p-1">
              {(["free", "premium"] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAccess(a)}
                  className={`flex-1 rounded-md py-1.5 text-sm capitalize ${access === a ? "bg-ink text-paper" : "text-muted-foreground"}`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Past exam paper (optional)</p>
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Exam body, e.g. Kharidar"
                value={examBody}
                onChange={(e) => setExamBody(e.target.value)}
              />
              <Input
                type="number"
                placeholder="Exam year, e.g. 2079"
                value={examYear}
                onChange={(e) => setExamYear(e.target.value)}
              />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Fill both to list this set on /app/past-papers as a real past exam paper.
            </p>
          </div>
          <Button className="w-full" onClick={saveMeta} disabled={updateSet.isPending}>
            {updateSet.isPending && <Loader2 className="size-4 animate-spin" />} Save details
          </Button>
        </Card>
      </div>
    </AdminShell>
  );
}
