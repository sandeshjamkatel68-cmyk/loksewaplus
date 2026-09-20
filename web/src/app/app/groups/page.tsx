"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Users, Plus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useCreateGroup, useJoinGroup, useMyGroups } from "@/lib/queries/groups";

export default function GroupsPage() {
  const { data: groups, isLoading } = useMyGroups();
  const createGroup = useCreateGroup();
  const joinGroup = useJoinGroup();

  const [newGroupName, setNewGroupName] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);

  async function handleCreate() {
    if (!newGroupName.trim()) return;
    setCreateError(null);
    try {
      await createGroup.mutateAsync({ name: newGroupName.trim() });
      setNewGroupName("");
      setCreateOpen(false);
    } catch (e) {
      setCreateError((e as Error).message);
    }
  }

  async function handleJoin() {
    if (!joinCode.trim()) return;
    setJoinError(null);
    try {
      await joinGroup.mutateAsync({ joinCode: joinCode.trim() });
      setJoinCode("");
    } catch (e) {
      setJoinError((e as Error).message);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Study Groups</h1>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-4" /> New group
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create a study group</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              {createError && <p className="text-sm text-wrong-fg">{createError}</p>}
              <Input
                placeholder="Group name"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
              />
              <Button className="w-full" onClick={handleCreate} disabled={createGroup.isPending || !newGroupName.trim()}>
                {createGroup.isPending && <Loader2 className="size-4 animate-spin" />} Create
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div>
        <div className="flex gap-2">
          <Input
            placeholder="Join with a code..."
            className="max-w-xs uppercase"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
          />
          <Button variant="outlined" onClick={handleJoin} disabled={joinGroup.isPending || !joinCode.trim()}>
            {joinGroup.isPending && <Loader2 className="size-4 animate-spin" />} Join
          </Button>
        </div>
        {joinError && <p className="mt-1.5 text-sm text-wrong-fg">{joinError}</p>}
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading groups...
        </div>
      )}

      {!isLoading && groups && groups.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          You&apos;re not in any groups yet. Create one or join with a code.
        </Card>
      )}

      <div className="space-y-3">
        {groups?.map((g) => (
          <Link key={g.id} href={`/app/groups/${g.id}`}>
            <Card className="flex items-center gap-3 p-4 hover:border-ink/40">
              <Avatar className="size-11">
                <AvatarFallback><Users className="size-5" /></AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{g.name}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {g.lastMessage ?? `Join code: ${g.join_code}`}
                </p>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{g.memberCount} members</span>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
