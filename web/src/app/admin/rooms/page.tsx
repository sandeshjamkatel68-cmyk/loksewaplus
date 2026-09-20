"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Plus, Radio } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useAdminRoomsList, useCreateRoom } from "@/lib/queries/rooms";

function usePublishedSets() {
  return useQuery({
    queryKey: ["published-sets-for-rooms"],
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("question_sets")
        .select("id, title_en, title_ne")
        .eq("status", "published");
      if (error) throw error;
      return data;
    },
  });
}

const statusVariant: Record<string, "success" | "warning" | "default" | "danger"> = {
  live: "danger",
  scheduled: "warning",
  ended: "default",
  cancelled: "default",
};

export default function AdminRoomsPage() {
  const { data: rooms, isLoading } = useAdminRoomsList();
  const { data: sets } = usePublishedSets();
  const createRoom = useCreateRoom();

  const [open, setOpen] = useState(false);
  const [titleEn, setTitleEn] = useState("");
  const [titleNe, setTitleNe] = useState("");
  const [setId, setSetId] = useState("");
  const [duration, setDuration] = useState("30");
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    if (!titleEn.trim() || !titleNe.trim() || !setId) {
      setError("Title (both languages) and a question set are required.");
      return;
    }
    setError(null);
    try {
      await createRoom.mutateAsync({
        titleEn: titleEn.trim(),
        titleNe: titleNe.trim(),
        setId,
        questionDurationSeconds: Number(duration) || 30,
      });
      setTitleEn("");
      setTitleNe("");
      setSetId("");
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <AdminShell title="Live Rooms">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Host synchronized live quiz sessions.</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" /> New room
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create a live room</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              {error && <p className="text-sm text-wrong-fg">{error}</p>}
              <Input placeholder="Title (English)" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
              <Input placeholder="शीर्षक (नेपाली)" className="lang-ne" value={titleNe} onChange={(e) => setTitleNe(e.target.value)} />
              <select
                className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm"
                value={setId}
                onChange={(e) => setSetId(e.target.value)}
              >
                <option value="">Choose a published question set...</option>
                {sets?.map((s) => (
                  <option key={s.id} value={s.id}>{s.title_en}</option>
                ))}
              </select>
              <div>
                <p className="mb-1.5 text-xs text-muted-foreground">Seconds per question</p>
                <Input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} />
              </div>
              <Button className="w-full" onClick={handleCreate} disabled={createRoom.isPending}>
                {createRoom.isPending && <Loader2 className="size-4 animate-spin" />} Create room
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading rooms...
        </div>
      )}

      {!isLoading && rooms && rooms.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">No rooms yet. Create one.</Card>
      )}

      <div className="space-y-3">
        {rooms?.map((r) => (
          <Link key={r.id} href={`/admin/rooms/${r.id}`}>
            <Card className="flex items-center gap-4 p-4 hover:border-ink/40">
              <span className="flex size-11 items-center justify-center rounded-full bg-secondary/10 text-secondary-fg">
                <Radio className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{r.title_en}</p>
                <p className="truncate text-sm text-muted-foreground">{r.title_ne}</p>
              </div>
              <Badge variant={statusVariant[r.status]} className="uppercase">{r.status}</Badge>
            </Card>
          </Link>
        ))}
      </div>
    </AdminShell>
  );
}
