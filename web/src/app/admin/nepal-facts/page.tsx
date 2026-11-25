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
  type NepalFactInput,
  type NepalFactKind,
  useAdminNepalFacts,
  useCreateNepalFact,
  useDeleteNepalFact,
  useUpdateNepalFact,
} from "@/lib/queries/admin/nepal-facts";
import { useCurrentProfile } from "@/lib/queries/profile";

type NepalFact = NonNullable<ReturnType<typeof useAdminNepalFacts>["data"]>[number];

const statusVariant: Record<string, "success" | "default"> = {
  published: "success",
  draft: "default",
};

function emptyForm(kind: NepalFactKind): NepalFactInput {
  return {
    kind,
    slug: "",
    nameEn: "",
    nameNe: "",
    province: null,
    headquartersEn: "",
    headquartersNe: "",
    areaSqKm: null,
    population: null,
    elevationM: null,
    famousPlacesEn: "",
    famousPlacesNe: "",
    factsEn: "",
    factsNe: "",
    status: "draft",
  };
}

function FactFormDialog({
  kind,
  item,
  trigger,
}: {
  kind: NepalFactKind;
  item?: NepalFact;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<NepalFactInput>(
    item
      ? {
          kind: item.kind,
          slug: item.slug,
          nameEn: item.name_en,
          nameNe: item.name_ne,
          province: item.province,
          headquartersEn: item.headquarters_en ?? "",
          headquartersNe: item.headquarters_ne ?? "",
          areaSqKm: item.area_sq_km,
          population: item.population,
          elevationM: item.elevation_m,
          famousPlacesEn: item.famous_places_en ?? "",
          famousPlacesNe: item.famous_places_ne ?? "",
          factsEn: item.facts_en,
          factsNe: item.facts_ne,
          status: item.status,
        }
      : emptyForm(kind)
  );
  const [error, setError] = useState<string | null>(null);

  const createOne = useCreateNepalFact();
  const updateOne = useUpdateNepalFact(item?.id ?? "");
  const isPending = createOne.isPending || updateOne.isPending;

  async function submit() {
    setError(null);
    if (!form.slug.trim() || !form.nameEn.trim() || !form.nameNe.trim()) {
      setError("Slug and both names are required.");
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
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v && !item) setForm(emptyForm(kind)); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? "Edit fact" : `New ${kind}`}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[70vh] space-y-3 overflow-y-auto">
          <Input
            placeholder="Slug (must match map geometry, e.g. kathmandu)"
            value={form.slug}
            onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Name (English)" value={form.nameEn} onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))} />
            <Input placeholder="नाम (नेपाली)" className="lang-ne" value={form.nameNe} onChange={(e) => setForm((f) => ({ ...f, nameNe: e.target.value }))} />
          </div>

          {kind === "district" && (
            <>
              <Input
                type="number"
                placeholder="Province (1-7)"
                value={form.province ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, province: e.target.value ? Number(e.target.value) : null }))}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Headquarters (English)" value={form.headquartersEn} onChange={(e) => setForm((f) => ({ ...f, headquartersEn: e.target.value }))} />
                <Input placeholder="सदरमुकाम (नेपाली)" className="lang-ne" value={form.headquartersNe} onChange={(e) => setForm((f) => ({ ...f, headquartersNe: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input type="number" placeholder="Area (sq km)" value={form.areaSqKm ?? ""} onChange={(e) => setForm((f) => ({ ...f, areaSqKm: e.target.value ? Number(e.target.value) : null }))} />
                <Input type="number" placeholder="Population" value={form.population ?? ""} onChange={(e) => setForm((f) => ({ ...f, population: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </>
          )}

          {kind === "peak" && (
            <Input
              type="number"
              placeholder="Elevation (m)"
              value={form.elevationM ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, elevationM: e.target.value ? Number(e.target.value) : null }))}
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Famous places (English)" value={form.famousPlacesEn} onChange={(e) => setForm((f) => ({ ...f, famousPlacesEn: e.target.value }))} />
            <Input placeholder="प्रसिद्ध स्थलहरू (नेपाली)" className="lang-ne" value={form.famousPlacesNe} onChange={(e) => setForm((f) => ({ ...f, famousPlacesNe: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Textarea placeholder="GK facts (English)" className="min-h-24" value={form.factsEn} onChange={(e) => setForm((f) => ({ ...f, factsEn: e.target.value }))} />
            <Textarea placeholder="ज्ञान तथ्यहरू (नेपाली)" className="lang-ne min-h-24" value={form.factsNe} onChange={(e) => setForm((f) => ({ ...f, factsNe: e.target.value }))} />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Status</p>
            <div className="flex gap-1 rounded-lg border border-border p-1">
              {(["draft", "published"] as const).map((s) => (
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
            {isPending && <Loader2 className="size-4 animate-spin" />} {item ? "Save changes" : "Create"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminNepalFactsPage() {
  const [kind, setKind] = useState<NepalFactKind>("district");
  const { data: items, isLoading } = useAdminNepalFacts(kind);
  const deleteOne = useDeleteNepalFact(kind);
  const { profile } = useCurrentProfile();
  const isAdmin = profile?.role === "admin";

  return (
    <AdminShell title="Nepal Facts">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <Badge variant="outline" className="mr-2">{items?.length ?? 0} shown</Badge>
          Powers the interactive Nepal map's hover/tap facts, slug must match the map geometry.
        </p>
        <FactFormDialog kind={kind} trigger={<Button><Plus className="size-4" /> New {kind}</Button>} />
      </div>

      <Tabs value={kind} onValueChange={(v) => setKind(v as NepalFactKind)}>
        <TabsList className="mb-4">
          <TabsTrigger value="district">Districts</TabsTrigger>
          <TabsTrigger value="peak">Peaks</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && items && items.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">No {kind} facts yet.</Card>
      )}

      <div className="space-y-3">
        {items?.map((item) => (
          <Card key={item.id} className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{item.name_en}</p>
                <Badge variant="outline">{item.slug}</Badge>
                {item.province && <Badge variant="outline">Province {item.province}</Badge>}
                <Badge variant={statusVariant[item.status]}>{item.status}</Badge>
              </div>
              <p className="lang-ne mt-0.5 text-sm text-muted-foreground">{item.name_ne}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <FactFormDialog kind={kind} item={item} trigger={<Button size="sm" variant="outlined">Edit</Button>} />
              {isAdmin && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => confirm(`Delete ${item.name_en}?`) && deleteOne.mutate(item.id)}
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
