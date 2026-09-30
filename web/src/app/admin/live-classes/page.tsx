"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2, Users, Video } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAdminCategories } from "@/lib/queries/admin/taxonomy";
import {
  type LiveClassInput,
  useAdminLiveClassAttendance,
  useAdminLiveClasses,
  useCreateLiveClass,
  useDeleteLiveClass,
  useUpdateLiveClass,
} from "@/lib/queries/admin/live-classes";

type LiveClass = ReturnType<typeof useAdminLiveClasses>["data"] extends (infer T)[] | undefined ? T : never;

const NO_CATEGORY = "__none__";

const EMPTY: LiveClassInput = {
  titleEn: "",
  titleNe: "",
  descriptionEn: "",
  descriptionNe: "",
  instructor: "",
  startsAt: "",
  durationMinutes: 60,
  joinUrl: "",
  categoryId: null,
  access: "free",
  status: "scheduled",
  recordingUrl: "",
};

const statusVariant: Record<string, "success" | "warning" | "default" | "danger"> = {
  live: "warning",
  scheduled: "default",
  ended: "success",
  cancelled: "danger",
};

function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function LiveClassFormDialog({ liveClass, trigger }: { liveClass?: LiveClass; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { data: categories } = useAdminCategories();
  const [form, setForm] = useState<LiveClassInput>(
    liveClass
      ? {
          titleEn: liveClass.title_en,
          titleNe: liveClass.title_ne,
          descriptionEn: liveClass.description_en ?? "",
          descriptionNe: liveClass.description_ne ?? "",
          instructor: liveClass.instructor ?? "",
          startsAt: toLocalInputValue(liveClass.starts_at),
          durationMinutes: liveClass.duration_minutes,
          joinUrl: liveClass.join_url ?? "",
          categoryId: liveClass.category_id,
          access: liveClass.access,
          status: liveClass.status,
          recordingUrl: liveClass.recording_url ?? "",
        }
      : EMPTY,
  );
  const [error, setError] = useState<string | null>(null);

  const createLiveClass = useCreateLiveClass();
  const updateLiveClass = useUpdateLiveClass(liveClass?.id ?? "");
  const isPending = createLiveClass.isPending || updateLiveClass.isPending;

  async function submit() {
    setError(null);
    if (!form.titleEn.trim() || !form.titleNe.trim()) {
      setError("Enter a title in both languages.");
      return;
    }
    if (!form.startsAt) {
      setError("Set a start time.");
      return;
    }
    if (!form.joinUrl.trim() && form.status !== "cancelled") {
      setError("Paste the Google Meet link students will join — create it in Google Meet or your Classroom course first, then paste the link here.");
      return;
    }
    try {
      const payload: LiveClassInput = { ...form, startsAt: new Date(form.startsAt).toISOString() };
      if (liveClass) {
        await updateLiveClass.mutateAsync(payload);
      } else {
        await createLiveClass.mutateAsync(payload);
      }
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v && !liveClass) setForm(EMPTY); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{liveClass ? "Edit live class" : "New live class"}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[70vh] space-y-3 overflow-y-auto">
          <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
            Start the meeting yourself in Google Meet (or from your Classroom course, so it uses your Workspace
            premium features — bigger participant cap, recording, live streaming), copy its link, and paste it as
            the Join URL below. Students click Join here and it opens the real Meet call in a new tab.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Title (English)" value={form.titleEn} onChange={(e) => setForm((f) => ({ ...f, titleEn: e.target.value }))} />
            <Input placeholder="शीर्षक (नेपाली)" className="lang-ne" value={form.titleNe} onChange={(e) => setForm((f) => ({ ...f, titleNe: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Textarea placeholder="Description (English, optional)" value={form.descriptionEn} onChange={(e) => setForm((f) => ({ ...f, descriptionEn: e.target.value }))} />
            <Textarea placeholder="विवरण (नेपाली, वैकल्पिक)" className="lang-ne" value={form.descriptionNe} onChange={(e) => setForm((f) => ({ ...f, descriptionNe: e.target.value }))} />
          </div>

          <Input placeholder="Instructor name (optional)" value={form.instructor} onChange={(e) => setForm((f) => ({ ...f, instructor: e.target.value }))} />
          <Input
            placeholder="Google Meet join link — https://meet.google.com/..."
            value={form.joinUrl}
            onChange={(e) => setForm((f) => ({ ...f, joinUrl: e.target.value }))}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Starts at</p>
              <Input type="datetime-local" value={form.startsAt} onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))} />
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Duration (min)</p>
              <Input
                type="number"
                min={5}
                value={form.durationMinutes}
                onChange={(e) => setForm((f) => ({ ...f, durationMinutes: Number(e.target.value) || 60 }))}
              />
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Category (optional)</p>
            <Select
              value={form.categoryId ?? NO_CATEGORY}
              onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v === NO_CATEGORY ? null : v }))}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_CATEGORY}>General (no category)</SelectItem>
                {categories?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name_en}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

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
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Status</p>
            <div className="flex gap-1 rounded-lg border border-border p-1">
              {(["scheduled", "live", "ended", "cancelled"] as const).map((s) => (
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
            <p className="mt-1 text-xs text-muted-foreground">
              Flip to &quot;Live&quot; yourself when you actually start the Meet call, and &quot;Ended&quot; when it&apos;s over — status doesn&apos;t change on its own.
            </p>
          </div>

          <Input
            placeholder="Recording link (optional, add after the class ends)"
            value={form.recordingUrl}
            onChange={(e) => setForm((f) => ({ ...f, recordingUrl: e.target.value }))}
          />

          {error && <p className="text-sm text-wrong-fg">{error}</p>}

          <Button className="w-full" onClick={submit} disabled={isPending}>
            {isPending && <Loader2 className="size-4 animate-spin" />} {liveClass ? "Save changes" : "Create live class"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AttendanceCount({ liveClassId }: { liveClassId: string }) {
  const { data: count } = useAdminLiveClassAttendance(liveClassId);
  if (count === undefined) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Users className="size-3.5" /> {count} joined
    </span>
  );
}

export default function AdminLiveClassesPage() {
  const { data: liveClasses, isLoading } = useAdminLiveClasses();
  const deleteLiveClass = useDeleteLiveClass();

  return (
    <AdminShell title="Live Classes">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <Badge variant="outline" className="mr-2">{liveClasses?.length ?? 0} total</Badge>
          Schedule a live class with a real Google Meet link. Students see it under Live Classes and join the
          actual Meet call.
        </p>
        <LiveClassFormDialog
          trigger={
            <Button>
              <Plus className="size-4" /> New live class
            </Button>
          }
        />
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading live classes...
        </div>
      )}

      {!isLoading && liveClasses && liveClasses.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          No live classes yet. Create one and paste in a Google Meet link to get started.
        </Card>
      )}

      <div className="space-y-3">
        {liveClasses?.map((c) => (
          <Card key={c.id} className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{c.title_en}</p>
                <Badge variant={statusVariant[c.status]} className="capitalize">{c.status}</Badge>
                {c.access === "premium" && <Badge variant="warning">Premium</Badge>}
                {c.categories && <Badge variant="outline">{c.categories.name_en}</Badge>}
              </div>
              <p className="lang-ne mt-0.5 text-sm text-muted-foreground">{c.title_ne}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(c.starts_at).toLocaleString()} · {c.duration_minutes} min
                {c.instructor && ` · ${c.instructor}`}
              </p>
              <div className="mt-1.5 flex items-center gap-3">
                {c.join_url ? (
                  <a href={c.join_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-secondary-fg hover:underline">
                    <Video className="size-3.5" /> Open Meet link
                  </a>
                ) : (
                  <span className="text-xs text-wrong-fg">No Meet link set yet</span>
                )}
                <AttendanceCount liveClassId={c.id} />
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <LiveClassFormDialog liveClass={c} trigger={<Button size="sm" variant="outlined">Edit</Button>} />
              <Button
                size="sm"
                variant="destructive"
                onClick={() => confirm(`Delete "${c.title_en}"?`) && deleteLiveClass.mutate(c.id)}
                disabled={deleteLiveClass.isPending}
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
