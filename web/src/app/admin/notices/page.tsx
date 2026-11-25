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
  type NoticeInput,
  useAdminNotices,
  useCreateNotice,
  useDeleteNotice,
  useUpdateNotice,
} from "@/lib/queries/admin/notices";
import { useCurrentProfile } from "@/lib/queries/profile";

type Notice = ReturnType<typeof useAdminNotices>["data"] extends (infer T)[] | undefined ? T : never;

const EMPTY: NoticeInput = {
  titleEn: "",
  titleNe: "",
  bodyEn: "",
  bodyNe: "",
  priority: "normal",
  audience: "all",
  publishAt: "",
  expiresAt: "",
  status: "published",
};

const statusVariant: Record<string, "success" | "default" | "danger"> = {
  published: "success",
  draft: "default",
  archived: "danger",
};

function toLocalInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function NoticeFormDialog({
  notice,
  trigger,
}: {
  notice?: Notice;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<NoticeInput>(
    notice
      ? {
          titleEn: notice.title_en,
          titleNe: notice.title_ne,
          bodyEn: notice.body_en ?? "",
          bodyNe: notice.body_ne ?? "",
          priority: notice.priority,
          audience: notice.audience,
          publishAt: toLocalInputValue(notice.publish_at),
          expiresAt: toLocalInputValue(notice.expires_at),
          status: notice.status,
        }
      : EMPTY,
  );
  const [error, setError] = useState<string | null>(null);

  const createNotice = useCreateNotice();
  const updateNotice = useUpdateNotice(notice?.id ?? "");
  const isPending = createNotice.isPending || updateNotice.isPending;

  async function submit() {
    setError(null);
    if (!form.titleEn.trim() || !form.titleNe.trim()) {
      setError("Enter a title in both languages.");
      return;
    }
    try {
      const payload: NoticeInput = {
        ...form,
        publishAt: form.publishAt ? new Date(form.publishAt).toISOString() : "",
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : "",
      };
      if (notice) {
        await updateNotice.mutateAsync(payload);
      } else {
        await createNotice.mutateAsync(payload);
      }
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v && !notice) setForm(EMPTY); }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{notice ? "Edit notice" : "New notice"}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[70vh] space-y-3 overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Title (English)" value={form.titleEn} onChange={(e) => setForm((f) => ({ ...f, titleEn: e.target.value }))} />
            <Input placeholder="शीर्षक (नेपाली)" className="lang-ne" value={form.titleNe} onChange={(e) => setForm((f) => ({ ...f, titleNe: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Textarea placeholder="Body (English, optional)" value={form.bodyEn} onChange={(e) => setForm((f) => ({ ...f, bodyEn: e.target.value }))} />
            <Textarea placeholder="विवरण (नेपाली, वैकल्पिक)" className="lang-ne" value={form.bodyNe} onChange={(e) => setForm((f) => ({ ...f, bodyNe: e.target.value }))} />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Priority</p>
            <div className="flex gap-1 rounded-lg border border-border p-1">
              {(["normal", "high"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, priority: p }))}
                  className={`flex-1 rounded-md py-1.5 text-sm capitalize ${form.priority === p ? "bg-ink text-paper" : "text-muted-foreground"}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Audience</p>
            <div className="flex gap-1 rounded-lg border border-border p-1">
              {(["all", "level", "institution"] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, audience: a }))}
                  className={`flex-1 rounded-md py-1.5 text-sm capitalize ${form.audience === a ? "bg-ink text-paper" : "text-muted-foreground"}`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Publish at</p>
              <Input type="datetime-local" value={form.publishAt} onChange={(e) => setForm((f) => ({ ...f, publishAt: e.target.value }))} />
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Expires at (optional)</p>
              <Input type="datetime-local" value={form.expiresAt} onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))} />
            </div>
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
            {isPending && <Loader2 className="size-4 animate-spin" />} {notice ? "Save changes" : "Create notice"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminNoticesPage() {
  const { data: notices, isLoading } = useAdminNotices();
  const deleteNotice = useDeleteNotice();
  const { profile } = useCurrentProfile();
  const isAdmin = profile?.role === "admin";

  return (
    <AdminShell title="Notices">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <Badge variant="outline" className="mr-2">{notices?.length ?? 0} total</Badge>
          Notices appear in every student's dashboard and notification bell.
        </p>
        <NoticeFormDialog
          trigger={
            <Button>
              <Plus className="size-4" /> New notice
            </Button>
          }
        />
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading notices...
        </div>
      )}

      {!isLoading && notices && notices.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          No notices yet. Create one to announce something to every student.
        </Card>
      )}

      <div className="space-y-3">
        {notices?.map((n) => (
          <Card key={n.id} className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{n.title_en}</p>
                <Badge variant={statusVariant[n.status]}>{n.status}</Badge>
                {n.priority === "high" && <Badge variant="warning">High priority</Badge>}
                <Badge variant="outline" className="capitalize">{n.audience}</Badge>
              </div>
              <p className="lang-ne mt-0.5 text-sm text-muted-foreground">{n.title_ne}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Publishes {new Date(n.publish_at).toLocaleString()}
                {n.expires_at && ` · Expires ${new Date(n.expires_at).toLocaleString()}`}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <NoticeFormDialog notice={n} trigger={<Button size="sm" variant="outlined">Edit</Button>} />
              {isAdmin && (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => confirm(`Delete "${n.title_en}"?`) && deleteNotice.mutate(n.id)}
                  disabled={deleteNotice.isPending}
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
