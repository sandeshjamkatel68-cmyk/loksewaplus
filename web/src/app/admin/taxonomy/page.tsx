"use client";

import { useState } from "react";
import { AlertTriangle, FolderTree, Loader2, Plus } from "lucide-react";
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
  useMergeTopic,
} from "@/lib/queries/admin/taxonomy";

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
        <button className="text-muted-foreground hover:text-foreground">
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

export default function TaxonomyPage() {
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [levelId, setLevelId] = useState<string | undefined>();
  const [subjectId, setSubjectId] = useState<string | undefined>();
  const [topicId, setTopicId] = useState<string | undefined>();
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

  const selectedTopic = topics?.find((t) => t.id === topicId);
  const mergeCandidates = topics?.filter((t) => t.id !== topicId) ?? [];

  const columns = [
    {
      title: "Categories",
      loading: catLoading,
      items: categories ?? [],
      selectedId: categoryId,
      emptyHint: "Add your first exam category to get started.",
      onSelect: (id: string) => {
        setCategoryId(id);
        setLevelId(undefined);
        setSubjectId(undefined);
        setTopicId(undefined);
      },
      add: (
        <AddNodeDialog
          label="category"
          onCreate={(en, ne) => createCategory.mutateAsync({ nameEn: en, nameNe: ne, slug: slugify(en) })}
        />
      ),
    },
    {
      title: "Levels",
      loading: levelLoading,
      items: levels ?? [],
      selectedId: levelId,
      emptyHint: categoryId ? "No levels yet — add one for this category." : "Select a category first.",
      onSelect: (id: string) => {
        setLevelId(id);
        setSubjectId(undefined);
        setTopicId(undefined);
      },
      add: categoryId && (
        <AddNodeDialog
          label="level"
          onCreate={(en, ne) => createLevel.mutateAsync({ categoryId, nameEn: en, nameNe: ne, slug: slugify(en) })}
        />
      ),
    },
    {
      title: "Subjects",
      loading: subjectLoading,
      items: subjects ?? [],
      selectedId: subjectId,
      emptyHint: levelId ? "No subjects yet — add one for this level." : "Select a level first.",
      onSelect: (id: string) => {
        setSubjectId(id);
        setTopicId(undefined);
      },
      add: levelId && (
        <AddNodeDialog
          label="subject"
          onCreate={(en, ne) => createSubject.mutateAsync({ levelId, nameEn: en, nameNe: ne, slug: slugify(en) })}
        />
      ),
    },
    {
      title: "Topics",
      loading: topicLoading,
      items: topics ?? [],
      selectedId: topicId,
      emptyHint: subjectId ? "No topics yet — add one for this subject." : "Select a subject first.",
      onSelect: (id: string) => setTopicId(id),
      add: subjectId && (
        <AddNodeDialog
          label="topic"
          onCreate={(en, ne) => createTopic.mutateAsync({ subjectId, nameEn: en, nameNe: ne, slug: slugify(en) })}
        />
      ),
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
                <button
                  key={item.id}
                  onClick={() => col.onSelect(item.id)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm ${
                    col.selectedId === item.id ? "border-secondary bg-secondary/5" : "border-border"
                  }`}
                >
                  <div>
                    <p className="font-medium">{item.name_en}</p>
                    <p className="lang-ne text-xs text-muted-foreground">{item.name_ne}</p>
                  </div>
                  {"questionCount" in item && <Badge variant="outline">{item.questionCount}</Badge>}
                </button>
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
            <Badge variant="outline">{selectedTopic.questionCount} QUESTIONS</Badge>
          </div>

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
                    { onSuccess: () => { setTopicId(undefined); setMergeTarget(undefined); } },
                  );
                }}
              >
                {mergeTopic.isPending && <Loader2 className="size-4 animate-spin" />} Merge
              </Button>
            </div>
            <p className="mt-3 flex items-start gap-2 rounded-lg border border-wrong/30 bg-wrong/5 p-3 text-xs text-wrong">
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
