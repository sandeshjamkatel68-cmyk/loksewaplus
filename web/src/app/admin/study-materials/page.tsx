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
  type StudyMaterialInput,
  useAdminStudyMaterials,
  useCreateStudyMaterial,
  useDeleteStudyMaterial,
  useStudyMaterialCategories,
  useUpdateStudyMaterial,
} from "@/lib/queries/admin/study-materials";
import { useCurrentProfile } from "@/lib/queries/profile";

type StudyMaterial = NonNullable<ReturnType<typeof useAdminStudyMaterials>["data"]>[number];

const statusVariant: Record<string, "success" | "default" | "danger"> = {
  published: "success",
  draft: "default",
  archived: "danger",
};

function emptyForm(category: string): StudyMaterialInput {
  return {
    titleEn: "",
    titleNe: "",
    category,
    contentEn: "",
    contentNe: "",
    sourceUrl: "",
    access: "free",
    status: "draft",
  };
}

function MaterialFormDialog({
  category,
  item,
  trigger,
}: {
  category: string;
  item?: StudyMaterial;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<StudyMaterialInput>(
    item
      ? {
          titleEn: item.title_en,
          titleNe: item.title_ne,
          category: item.category,
          contentEn: item.content_en,
          contentNe: item.content_ne,
          sourceUrl: item.source_url ?? "",
          access: item.access,
          status: item.status,
        }
      : emptyForm(category),
  );
  const [error, setError] = useState<string | null>(null);
  const { data: categories } = useStudyMaterialCategories();

  const createOne = useCreateStudyMaterial();
  const updateOne = useUpdateStudyMaterial(item?.id ?? "");
  const isPending = createOne.isPending || updateOne.isPending;

  async function submit() {
    setError(null);
    if (!form.titleEn.trim() || !form.titleNe.trim()) {
      setError("Enter a title in both languages.");
      return;
    }
    if (!form.category.trim()) {
      setError("Enter a category tag.");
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
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v && !item) setForm(emptyForm(category)); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? "Edit study material" : "New study material"}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[70vh] space-y-3 overflow-y-auto">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Category tag</p>
            <Input
              list="study-material-categories"
              placeholder="e.g. Gorkhapatra, Bank, TSC..."
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            />
            <datalist id="study-material-categories">
              {categories?.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Title (English)" value={form.titleEn} onChange={(e) => setForm((f) => ({ ...f, titleEn: e.target.value }))} />
            <Input placeholder="शीर्षक (नेपाली)" className="lang-ne" value={form.titleNe} onChange={(e) => setForm((f) => ({ ...f, titleNe: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Textarea placeholder="Content (English)" className="min-h-48" value={form.contentEn} onChange={(e) => setForm((f) => ({ ...f, contentEn: e.target.value }))} />
            <Textarea placeholder="सामग्री (नेपाली)" className="lang-ne min-h-48" value={form.contentNe} onChange={(e) => setForm((f) => ({ ...f, contentNe: e.target.value }))} />
          </div>

          <Input placeholder="Source URL (optional)" value={form.sourceUrl} onChange={(e) => setForm((f) => ({ ...f, sourceUrl: e.target.value }))} />

          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Access</p>
            <div className="flex gap-1 rounded-lg border border-border p-1">
              {(["free", "premium"] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, access: a }))}
                  className={`flex-1 rounded-md py-1.5 text-sm capitalize ${form.access === a ? "bg-ink text-paper" : "text-muted-foreground"}`}
                >
                  {a}
                </button>
              ))}
            </div>
            {form.access === "premium" && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Premium gates download/export only, reading is always free. No payment processor is wired up yet.
              </p>
            )}
          </div>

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

          {error && <p className="text-sm text-wrong-fg">{error}</p>}

          <Button className="w-full" onClick={submit} disabled={isPending}>
            {isPending && <Loader2 className="size-4 animate-spin" />} {item ? "Save changes" : "Create material"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminStudyMaterialsPage() {
  const [category, setCategory] = useState("");
  const { data: categories } = useStudyMaterialCategories();
  const { data: items, isLoading } = useAdminStudyMaterials(category);
  const deleteOne = useDeleteStudyMaterial();
  const { profile } = useCurrentProfile();
  const isAdmin = profile?.role === "admin";

  return (
    <AdminShell title="Study Materials">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <Badge variant="outline" className="mr-2">{items?.length ?? 0} shown</Badge>
          Readable reference documents, tagged by category, separate from the exam question bank.
        </p>
        <MaterialFormDialog category={category} trigger={<Button><Plus className="size-4" /> New material</Button>} />
      </div>

      <Card className="mb-4 flex flex-wrap gap-2 p-4">
        <Button variant={category === "" ? "primary" : "outlined"} size="sm" onClick={() => setCategory("")}>
          All categories
        </Button>
        {categories?.map((c) => (
          <Button key={c} variant={category === c ? "primary" : "outlined"} size="sm" onClick={() => setCategory(c)}>
            {c}
          </Button>
        ))}
      </Card>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && items && items.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          No study materials {category ? `in "${category}"` : "yet"}.
        </Card>
      )}

      <div className="space-y-3">
        {items?.map((item) => (
          <Card key={item.id} className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{item.title_en}</p>
                <Badge variant="outline">{item.category}</Badge>
                {item.access === "premium" && <Badge variant="warning">Premium</Badge>}
                <Badge variant={statusVariant[item.status]}>{item.status}</Badge>
              </div>
              <p className="lang-ne mt-0.5 text-sm text-muted-foreground">{item.title_ne}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <MaterialFormDialog category={category} item={item} trigger={<Button size="sm" variant="outlined">Edit</Button>} />
              {isAdmin && (
                <Button aria-label="Delete"
                  size="sm"
                  variant="destructive"
                  onClick={() => confirm("Delete this study material?") && deleteOne.mutate(item.id)}
                  disabled={deleteOne.isPending}
                >
                  <Trash2 className="size-4" />
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </AdminShell>
  );
}
