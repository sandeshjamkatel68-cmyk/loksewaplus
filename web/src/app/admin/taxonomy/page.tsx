"use client";

import { useRef, useState } from "react";
import { AlertTriangle, Camera, ChevronLeft, ChevronRight, FileText, FolderTree, KeyRound, Loader2, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  useAdminCategories,
  useAdminLevels,
  useAdminSubjects,
  useAdminTopics,
  useCreateCategory,
  useCreateLevel,
  useCreateSubject,
  useCreateTopic,
  useDeleteCategory,
  useDeleteLevel,
  useDeleteSubject,
  useDeleteTopic,
  useMergeTopic,
  useUpdateCategory,
  useUpdateLevel,
  useUpdateSubject,
  useUpdateTopic,
  useUploadTaxonomyImage,
} from "@/lib/queries/admin/taxonomy";
import { useCurrentProfile } from "@/lib/queries/profile";
import {
  useAdminTopicDocuments,
  useDeleteTopicDocument,
  useSetTopicDocumentPin,
  useUploadTopicDocument,
} from "@/lib/queries/admin/topic-documents";

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function AddNodeDialog({
  label,
  onCreate,
}: {
  label: string;
  onCreate: (nameEn: string, nameNe: string) => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  const [nameEn, setNameEn] = useState("");
  const [nameNe, setNameNe] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!nameEn.trim() || !nameNe.trim()) return;
    setBusy(true);
    try {
      await onCreate(nameEn.trim(), nameNe.trim());
      setNameEn("");
      setNameNe("");
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button aria-label="Add" className="text-muted-foreground hover:text-foreground">
          <Plus className="size-4" />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New {label}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input placeholder="Name (English)" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
          <Input placeholder="नाम (नेपाली)" className="lang-ne" value={nameNe} onChange={(e) => setNameNe(e.target.value)} />
          <Button className="w-full" onClick={submit} disabled={busy || !nameEn.trim() || !nameNe.trim()}>
            {busy && <Loader2 className="size-4 animate-spin" />} Create
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Fixes a typo'd or accidentally-junk category/level/subject/topic
 *  name without having to delete and recreate it (which loses
 *  anything already attached underneath) — the only fix path that
 *  existed before this was delete-and-recreate, or for topics
 *  specifically, create-the-right-one-and-merge. */
function RenameNodeDialog({
  label,
  currentNameEn,
  currentNameNe,
  onRename,
}: {
  label: string;
  currentNameEn: string;
  currentNameNe: string;
  onRename: (nameEn: string, nameNe: string) => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  const [nameEn, setNameEn] = useState(currentNameEn);
  const [nameNe, setNameNe] = useState(currentNameNe);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!nameEn.trim() || !nameNe.trim()) return;
    setBusy(true);
    try {
      await onRename(nameEn.trim(), nameNe.trim());
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setNameEn(currentNameEn);
          setNameNe(currentNameNe);
        }
      }}
    >
      <DialogTrigger asChild>
        <button
          aria-label="Rename"
          onClick={(e) => e.stopPropagation()}
          className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:border-secondary/40 hover:text-secondary-fg"
        >
          <Pencil className="size-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename {label}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input placeholder="Name (English)" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
          <Input placeholder="नाम (नेपाली)" className="lang-ne" value={nameNe} onChange={(e) => setNameNe(e.target.value)} />
          <Button className="w-full" onClick={submit} disabled={busy || !nameEn.trim() || !nameNe.trim()}>
            {busy && <Loader2 className="size-4 animate-spin" />} Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DeleteNodeDialog({
  label,
  name,
  onDelete,
}: {
  label: string;
  name: string;
  onDelete: () => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await onDelete();
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setError(null);
      }}
    >
      <DialogTrigger asChild>
        <button
          aria-label="Delete"
          onClick={(e) => e.stopPropagation()}
          className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:border-wrong/30 hover:text-wrong-fg"
        >
          <Trash2 className="size-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete {label}?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Permanently delete &quot;{name}&quot;. This can&apos;t be undone.
        </p>
        {error && (
          <p className="rounded-lg border border-wrong/30 bg-wrong/5 px-3 py-2 text-sm text-wrong-fg">{error}</p>
        )}
        <Button variant="destructive" className="w-full" onClick={confirm} disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />} Delete
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function ImageUploadButton({
  table,
  id,
  parentId,
  imageUrl,
}: {
  table: "categories" | "subjects" | "topics";
  id: string;
  parentId?: string;
  imageUrl: string | null | undefined;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadTaxonomyImage();

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload.mutate({ table, id, parentId, file });
          e.target.value = "";
        }}
      />
      <button
        type="button"
        title="Set background image"
        onClick={(e) => {
          e.stopPropagation();
          inputRef.current?.click();
        }}
        className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:text-foreground overflow-hidden"
      >
        {upload.isPending ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="size-full object-cover" />
        ) : (
          <Camera className="size-3.5" />
        )}
      </button>
    </>
  );
}

/** A topic can hold PDF documents (e.g. a scanned syllabus section),
 *  separate from question sets, each optionally PIN-gated. Lives in
 *  the selected-topic detail panel since that's already the natural
 *  "I'm managing this specific topic" context. */
function DocumentsPanel({ topicId, topicNameEn, topicNameNe }: { topicId: string; topicNameEn: string; topicNameNe: string }) {
  const { data: docs, isLoading } = useAdminTopicDocuments(topicId);
  const upload = useUploadTopicDocument();
  const setPin = useSetTopicDocumentPin();
  const del = useDeleteTopicDocument();
  const { profile } = useCurrentProfile();
  const isAdmin = profile?.role === "admin";

  const [open, setOpen] = useState(false);
  const [pin, setPin2] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!file) return;
    if (pin && !/^\d{4}$/.test(pin)) {
      setError("PIN must be exactly 4 digits.");
      return;
    }
    setError(null);
    try {
      await upload.mutateAsync({ topicId, titleEn: topicNameEn, titleNe: topicNameNe, file, pin: pin || null });
      setPin2("");
      setFile(null);
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function resetPin(documentId: string) {
    const next = window.prompt("New 4-digit PIN (leave blank to remove the PIN):");
    if (next === null) return;
    if (next !== "" && !/^\d{4}$/.test(next)) {
      window.alert("PIN must be exactly 4 digits.");
      return;
    }
    setPin.mutate({ documentId, topicId, pin: next || null });
  }

  return (
    <div className="mt-5 border-t border-border pt-5">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-semibold">Documents (PDF)</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button className="flex items-center gap-1 text-xs font-medium text-secondary-fg hover:underline">
              <Upload className="size-3.5" /> Add document
            </button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New document</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="rounded-lg border border-border bg-muted/30 px-3 py-2">
                <p className="text-sm font-medium">{topicNameEn}</p>
                <p className="lang-ne text-xs text-muted-foreground">{topicNameNe}</p>
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/50">
                <span className={file ? "truncate font-medium" : "text-muted-foreground"}>
                  {file ? file.name : "Choose a PDF file..."}
                </span>
                <span className="shrink-0 rounded-md border border-border px-2 py-1 text-xs font-medium">Browse</span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
              </label>
              <Input
                placeholder="4-digit PIN (optional)"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin2(e.target.value.replace(/\D/g, "").slice(0, 4))}
              />
              {error && <p className="text-xs text-wrong-fg">{error}</p>}
              <Button className="w-full" onClick={submit} disabled={upload.isPending || !file}>
                {upload.isPending && <Loader2 className="size-4 animate-spin" />} Upload
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      {!isLoading && (!docs || docs.length === 0) && (
        <p className="text-xs text-muted-foreground">No documents yet.</p>
      )}
      <div className="space-y-1.5">
        {docs?.map((d) => (
          <div key={d.id} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
            <FileText className="size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{d.title_en}</p>
              <p className="lang-ne truncate text-xs text-muted-foreground">{d.title_ne}</p>
            </div>
            {d.pin_hash && (
              <Badge variant="outline" className="shrink-0 gap-1">
                <KeyRound className="size-3" /> PIN
              </Badge>
            )}
            <button
              onClick={() => resetPin(d.id)}
              className="shrink-0 rounded-md border border-border p-1.5 text-muted-foreground hover:text-foreground"
              title={d.pin_hash ? "Reset or remove PIN" : "Set a PIN"}
            >
              <KeyRound className="size-3.5" />
            </button>
            {isAdmin && (
              <button
                onClick={() => {
                  if (window.confirm(`Delete "${d.title_en}"? This can't be undone.`)) {
                    del.mutate({ documentId: d.id, topicId, filePath: d.file_path, titleEn: d.title_en });
                  }
                }}
                className="shrink-0 rounded-md border border-border p-1.5 text-muted-foreground hover:text-wrong-fg"
              >
                <Trash2 className="size-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TaxonomyPage() {
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [levelId, setLevelId] = useState<string | undefined>();
  const [subjectId, setSubjectId] = useState<string | undefined>();
  const [mergeTarget, setMergeTarget] = useState<string | undefined>();

  const { data: categories, isLoading: catLoading } = useAdminCategories();
  const { data: levels, isLoading: levelLoading } = useAdminLevels(categoryId);
  const { data: subjects, isLoading: subjectLoading } = useAdminSubjects(levelId);
  const { data: topics, isLoading: topicLoading } = useAdminTopics(subjectId);

  const createCategory = useCreateCategory();
  const createLevel = useCreateLevel();
  const createSubject = useCreateSubject();
  const createTopic = useCreateTopic();
  const mergeTopic = useMergeTopic();
  const deleteCategory = useDeleteCategory();
  const deleteLevel = useDeleteLevel();
  const deleteSubject = useDeleteSubject();
  const deleteTopic = useDeleteTopic();
  const updateCategory = useUpdateCategory();
  const updateLevel = useUpdateLevel();
  const updateSubject = useUpdateSubject();
  const updateTopic = useUpdateTopic();
  const { profile } = useCurrentProfile();
  const isAdmin = profile?.role === "admin";

  // Topics can nest arbitrarily deep (a topic's own sub-topics, and
  // theirs, and so on), so this column behaves like a tiny file browser
  // instead of a flat list: topicStack is the drill-down path, its last
  // entry is the folder currently open. Root-level topics (no parent)
  // show when the stack is empty.
  type TopicRow = NonNullable<typeof topics>[number];
  const [topicStack, setTopicStack] = useState<TopicRow[]>([]);
  const openTopic = topicStack.at(-1);
  const visibleTopics =
    topics?.filter((t) => (t.parent_topic_id ?? null) === (openTopic?.id ?? null)) ?? [];
  const childCountOf = (id: string) => topics?.filter((t) => t.parent_topic_id === id).length ?? 0;

  const selectedTopic = openTopic;
  const mergeCandidates =
    topics?.filter((t) => t.id !== selectedTopic?.id && (t.parent_topic_id ?? null) === (selectedTopic?.parent_topic_id ?? null)) ?? [];

  const columns = [
    {
      title: "Categories",
      singular: "category",
      loading: catLoading,
      items: categories ?? [],
      selectedId: categoryId,
      emptyHint: "Add your first exam category to get started.",
      onSelect: (id: string) => {
        setCategoryId(id);
        setLevelId(undefined);
        setSubjectId(undefined);
        setTopicStack([]);
      },
      imageTable: "categories" as const,
      add: (
        <AddNodeDialog
          label="category"
          onCreate={(en, ne) => createCategory.mutateAsync({ nameEn: en, nameNe: ne, slug: slugify(en) })}
        />
      ),
      onDelete: (item: { id: string; name_en: string }) =>
        deleteCategory.mutateAsync({ categoryId: item.id, nameEn: item.name_en }).then(() => {
          if (item.id === categoryId) {
            setCategoryId(undefined);
            setLevelId(undefined);
            setSubjectId(undefined);
            setTopicStack([]);
          }
        }),
      onRename: (item: { id: string; name_en: string; name_ne: string }, nameEn: string, nameNe: string) =>
        updateCategory.mutateAsync({ id: item.id, nameEn, nameNe }),
    },
    {
      title: "Levels",
      singular: "level",
      loading: levelLoading,
      items: levels ?? [],
      selectedId: levelId,
      emptyHint: categoryId ? "No levels yet. Add one for this category." : "Select a category first.",
      onSelect: (id: string) => {
        setLevelId(id);
        setSubjectId(undefined);
        setTopicStack([]);
      },
      add: categoryId && (
        <AddNodeDialog
          label="level"
          onCreate={(en, ne) => createLevel.mutateAsync({ categoryId, nameEn: en, nameNe: ne, slug: slugify(en) })}
        />
      ),
      onDelete: (item: { id: string; name_en: string }) =>
        deleteLevel.mutateAsync({ levelId: item.id, categoryId: categoryId!, nameEn: item.name_en }).then(() => {
          if (item.id === levelId) {
            setLevelId(undefined);
            setSubjectId(undefined);
            setTopicStack([]);
          }
        }),
      onRename: (item: { id: string; name_en: string; name_ne: string }, nameEn: string, nameNe: string) =>
        updateLevel.mutateAsync({ id: item.id, categoryId: categoryId!, nameEn, nameNe }),
    },
    {
      title: "Subjects",
      singular: "subject",
      loading: subjectLoading,
      items: subjects ?? [],
      selectedId: subjectId,
      emptyHint: levelId ? "No subjects yet. Add one for this level." : "Select a level first.",
      onSelect: (id: string) => {
        setSubjectId(id);
        setTopicStack([]);
      },
      imageTable: "subjects" as const,
      imageParentId: levelId,
      add: levelId && (
        <AddNodeDialog
          label="subject"
          onCreate={(en, ne) => createSubject.mutateAsync({ levelId, nameEn: en, nameNe: ne, slug: slugify(en) })}
        />
      ),
      onDelete: (item: { id: string; name_en: string }) =>
        deleteSubject.mutateAsync({ subjectId: item.id, levelId: levelId!, nameEn: item.name_en }).then(() => {
          if (item.id === subjectId) {
            setSubjectId(undefined);
            setTopicStack([]);
          }
        }),
      onRename: (item: { id: string; name_en: string; name_ne: string }, nameEn: string, nameNe: string) =>
        updateSubject.mutateAsync({ id: item.id, levelId: levelId!, categoryId, nameEn, nameNe }),
    },
    {
      title: "Topics",
      singular: "topic",
      loading: topicLoading,
      items: visibleTopics,
      selectedId: undefined,
      emptyHint: !subjectId
        ? "Select a subject first."
        : openTopic
          ? "No sub-topics yet. Add one, or use this topic directly for sets."
          : "No topics yet. Add one for this subject.",
      onSelect: (id: string) => {
        const item = visibleTopics.find((t) => t.id === id);
        if (item) setTopicStack((prev) => [...prev, item]);
      },
      imageTable: "topics" as const,
      imageParentId: subjectId,
      childBadge: (id: string) => childCountOf(id),
      header: subjectId && (
        <div className="mb-2 flex items-center gap-1 px-1 text-xs text-muted-foreground">
          {topicStack.length > 0 && (
            <button
              onClick={() => setTopicStack((prev) => prev.slice(0, -1))}
              className="flex items-center gap-0.5 rounded px-1 py-0.5 hover:bg-foreground/5 hover:text-foreground"
            >
              <ChevronLeft className="size-3.5" /> Back
            </button>
          )}
          <span className="truncate">
            {topicStack.length === 0
              ? "Root"
              : topicStack.map((t) => t.name_en).join(" > ")}
          </span>
        </div>
      ),
      add: subjectId && (
        <AddNodeDialog
          label={openTopic ? `sub-topic of "${openTopic.name_en}"` : "topic"}
          onCreate={(en, ne) =>
            createTopic.mutateAsync({ subjectId, nameEn: en, nameNe: ne, slug: slugify(en), parentTopicId: openTopic?.id })
          }
        />
      ),
      onDelete: (item: { id: string; name_en: string }) =>
        deleteTopic.mutateAsync({ topicId: item.id, subjectId: subjectId!, nameEn: item.name_en }),
      onRename: (item: { id: string; name_en: string; name_ne: string }, nameEn: string, nameNe: string) =>
        updateTopic.mutateAsync({ id: item.id, subjectId: subjectId!, nameEn, nameNe }),
    },
  ];

  return (
    <AdminShell title="Taxonomy Management">
      <p className="mb-5 text-sm text-muted-foreground">
        Configure hierarchical structure for exam classification. Select a category to drill into its
        levels, subjects, and topics.
      </p>

      <div className="grid gap-4 lg:grid-cols-4">
        {columns.map((col) => (
          <Card key={col.title} className="p-3">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-xs font-semibold uppercase text-muted-foreground">{col.title}</p>
              {col.add}
            </div>
            {"header" in col && col.header}
            {col.loading && (
              <div className="flex justify-center py-4">
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
              </div>
            )}
            {!col.loading && col.items.length === 0 && (
              <div className="flex flex-col items-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-6 text-center">
                <FolderTree className="size-4 text-muted-foreground/60" />
                <p className="text-xs text-muted-foreground">{col.emptyHint}</p>
              </div>
            )}
            <div className="space-y-1">
              {col.items.map((item) => (
                <div key={item.id} className="flex items-center gap-1.5">
                  <button
                    onClick={() => col.onSelect(item.id)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm ${
                      col.selectedId === item.id ? "border-secondary bg-secondary/5" : "border-border"
                    }`}
                  >
                    <div>
                      <p className="font-medium">{item.name_en}</p>
                      <p className="lang-ne text-xs text-muted-foreground">{item.name_ne}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {"questionCount" in item && <Badge variant="outline">{item.questionCount}</Badge>}
                      {"childBadge" in col && col.childBadge?.(item.id)! > 0 && (
                        <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                          {col.childBadge?.(item.id)} <ChevronRight className="size-3" />
                        </span>
                      )}
                    </div>
                  </button>
                  {"imageTable" in col && col.imageTable && (col.imageTable === "categories" || col.imageParentId) && (
                    <ImageUploadButton
                      table={col.imageTable}
                      id={item.id}
                      parentId={"imageParentId" in col ? col.imageParentId : undefined}
                      imageUrl={"image_url" in item ? (item.image_url as string | null) : null}
                    />
                  )}
                  {"onRename" in col && (
                    <RenameNodeDialog
                      label={col.singular}
                      currentNameEn={item.name_en}
                      currentNameNe={item.name_ne}
                      onRename={(nameEn, nameNe) => col.onRename(item, nameEn, nameNe)}
                    />
                  )}
                  {"onDelete" in col && isAdmin && (
                    <DeleteNodeDialog
                      label={col.singular}
                      name={item.name_en}
                      onDelete={() => col.onDelete(item)}
                    />
                  )}
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {selectedTopic && (
        <Card className="mt-5 p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-headline text-lg font-semibold">{selectedTopic.name_en}</h3>
              <p className="lang-ne text-sm text-muted-foreground">{selectedTopic.name_ne}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{selectedTopic.questionCount} QUESTIONS</Badge>
              <RenameNodeDialog
                label="topic"
                currentNameEn={selectedTopic.name_en}
                currentNameNe={selectedTopic.name_ne}
                onRename={(nameEn, nameNe) => updateTopic.mutateAsync({ id: selectedTopic.id, subjectId: subjectId!, nameEn, nameNe })}
              />
              {isAdmin && (
                <DeleteNodeDialog
                  label="topic"
                  name={selectedTopic.name_en}
                  onDelete={() =>
                    deleteTopic
                      .mutateAsync({ topicId: selectedTopic.id, subjectId: subjectId!, nameEn: selectedTopic.name_en })
                      .then(() => setTopicStack((prev) => prev.slice(0, -1)))
                  }
                />
              )}
            </div>
          </div>

          <DocumentsPanel topicId={selectedTopic.id} topicNameEn={selectedTopic.name_en} topicNameNe={selectedTopic.name_ne} />

          <div className="mt-5 border-t border-border pt-5">
            <p className="mb-1 text-sm font-semibold">Merge this topic</p>
            <p className="mb-3 text-xs text-muted-foreground">Select target topic</p>
            <div className="flex flex-wrap gap-3">
              <Select value={mergeTarget} onValueChange={setMergeTarget}>
                <SelectTrigger className="max-w-xs"><SelectValue placeholder="Choose a topic..." /></SelectTrigger>
                <SelectContent>
                  {mergeCandidates.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name_en}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="destructive"
                disabled={!mergeTarget || mergeTopic.isPending}
                onClick={() => {
                  if (!mergeTarget || !subjectId) return;
                  mergeTopic.mutate(
                    { sourceTopicId: selectedTopic.id, targetTopicId: mergeTarget, subjectId },
                    { onSuccess: () => { setTopicStack((prev) => prev.slice(0, -1)); setMergeTarget(undefined); } },
                  );
                }}
              >
                {mergeTopic.isPending && <Loader2 className="size-4 animate-spin" />} Merge
              </Button>
            </div>
            <p className="mt-3 flex items-start gap-2 rounded-lg border border-wrong/30 bg-wrong/5 p-3 text-xs text-wrong-fg">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              Merging is permanent and will be logged in the audit trail. All {selectedTopic.questionCount}{" "}
              question(s) currently under &quot;{selectedTopic.name_en}&quot; will be permanently moved to
              the target topic, and this topic node will be deleted.
            </p>
          </div>
        </Card>
      )}
    </AdminShell>
  );
}
