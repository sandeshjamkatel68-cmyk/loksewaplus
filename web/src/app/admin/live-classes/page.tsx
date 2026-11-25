"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, Plus, Trash2, Users, Video } from "lucide-react";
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
import { useCurrentProfile } from "@/lib/queries/profile";
import { classifyPlatform } from "@/lib/classify-platform";
import {
  type LiveClassInput,
  useAdminLiveClassAttendance,
  useAdminLiveClasses,
  useCreateLiveClass,
  useDeleteLiveClass,
  useUpdateLiveClass,
  useUploadLiveClassThumbnail,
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

function resolveAttendeeName(p: { first_name: string | null; last_name: string | null; email: string | null } | null) {
  const name = [p?.first_name, p?.last_name].filter(Boolean).join(" ");
  if (name) return name;
  if (p?.email) return p.email.split("@")[0];
  return "Unknown";
}

function AttendanceDialog({ liveClass, trigger }: { liveClass: LiveClass; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { data: attendees, isLoading } = useAdminLiveClassAttendance(open ? liveClass.id : undefined);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Who joined - {liveClass.title_en}</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">
          This is who clicked <span className="font-medium">Join</span> on our site and when, not real in-meeting
          duration. Exact join/leave time per person is tracked by Google Meet itself (your Workspace premium plan's
          own attendance report), not something we can see once they leave our tab.
        </p>
        {isLoading && (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading...
          </div>
        )}
        {!isLoading && attendees && attendees.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">Nobody has clicked Join yet.</p>
        )}
        {!isLoading && attendees && attendees.length > 0 && (
          <div className="max-h-96 space-y-2 overflow-y-auto">
            {attendees.map((a) => {
              const platform = classifyPlatform(a.user_agent);
              return (
                <div key={a.user_id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{resolveAttendeeName(a.profiles)}</p>
                    <p className="truncate text-xs text-muted-foreground">{a.profiles?.email}</p>
                  </div>
                  <div className="shrink-0 text-right text-xs text-muted-foreground">
                    <p>{new Date(a.joined_at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</p>
                    {platform && <p>{platform}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ThumbnailUploader({ liveClass }: { liveClass: LiveClass }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadLiveClassThumbnail();

  return (
    <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
      {liveClass.thumbnail_url ? (
        <Image src={liveClass.thumbnail_url} alt="" fill sizes="64px" className="object-cover" unoptimized />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <Video className="size-5" />
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload.mutate({ liveClassId: liveClass.id, file });
          e.target.value = "";
        }}
      />
      <button
        type="button"
        title="Set thumbnail"
        onClick={() => inputRef.current?.click()}
        className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition-opacity hover:bg-black/50 hover:opacity-100"
        disabled={upload.isPending}
      >
        {upload.isPending ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
      </button>
    </div>
  );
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
      setError("Paste the Google Meet link students will join. Create it in Google Meet or your Classroom course first, then paste the link here.");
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
            premium features - bigger participant cap, recording, live streaming), copy its link, and paste it as
            the Join URL below. Students click Join here and it opens the real Meet call in a new tab.
          </p>

          {liveClass && (
            <div className="flex items-center gap-3">
              <ThumbnailUploader liveClass={liveClass} />
              <p className="text-xs text-muted-foreground">
                Hover the thumbnail and click to upload an image. Shown next to the title in the student list and
                on the dashboard. Save the class first to add one to a brand new class.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Title (English)" value={form.titleEn} onChange={(e) => setForm((f) => ({ ...f, titleEn: e.target.value }))} />
            <Input placeholder="शीर्षक (नेपाली)" className="lang-ne" value={form.titleNe} onChange={(e) => setForm((f) => ({ ...f, titleNe: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Textarea placeholder="Description (English, optional)" value={form.descriptionEn} onChange={(e) => setForm((f) => ({ ...f, descriptionEn: e.target.value }))} />
            <Textarea placeholder="विवरण (नेपाली, वैकल्पिक)" className="lang-ne" value={form.descriptionNe} onChange={(e) => setForm((f) => ({ ...f, descriptionNe: e.target.value }))} />
          </div>

          <Input
            placeholder="Instructor / channel name (optional)"
            value={form.instructor}
            onChange={(e) => setForm((f) => ({ ...f, instructor: e.target.value }))}
          />
          <Input
            placeholder="Google Meet join link - https://meet.google.com/..."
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
              Flip to &quot;Live&quot; yourself when you actually start the Meet call, and &quot;Ended&quot; when it&apos;s over; status doesn&apos;t change on its own.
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

function AttendanceCount({ liveClass }: { liveClass: LiveClass }) {
  const { data: attendees } = useAdminLiveClassAttendance(liveClass.id);
  return (
    <AttendanceDialog
      liveClass={liveClass}
      trigger={
        <button type="button" className="inline-flex items-center gap-1 text-xs text-secondary-fg hover:underline">
          <Users className="size-3.5" /> {attendees === undefined ? "…" : attendees.length} joined
        </button>
      }
    />
  );
}

export default function AdminLiveClassesPage() {
  const { data: liveClasses, isLoading } = useAdminLiveClasses();
  const deleteLiveClass = useDeleteLiveClass();
  const { profile } = useCurrentProfile();
  const isAdmin = profile?.role === "admin";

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
            <div className="flex min-w-0 flex-1 gap-3">
              <ThumbnailUploader liveClass={c} />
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
                  <AttendanceCount liveClass={c} />
                </div>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <LiveClassFormDialog liveClass={c} trigger={<Button size="sm" variant="outlined">Edit</Button>} />
              {isAdmin && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => confirm(`Delete "${c.title_en}"?`) && deleteLiveClass.mutate(c.id)}
                  disabled={deleteLiveClass.isPending}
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
