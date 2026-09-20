"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useCreateFeatureFlag, useFeatureFlags, useUpdateFeatureFlag } from "@/lib/queries/admin/feature-flags";

export default function AdminSettingsPage() {
  const { data: flags, isLoading } = useFeatureFlags();
  const updateFlag = useUpdateFeatureFlag();
  const createFlag = useCreateFeatureFlag();

  const [open, setOpen] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendingRollout, setPendingRollout] = useState<Record<string, string>>({});

  async function handleCreate() {
    if (!newKey.trim()) {
      setError("Key is required.");
      return;
    }
    setError(null);
    try {
      await createFlag.mutateAsync({ key: newKey.trim(), description: newDescription.trim() });
      setNewKey("");
      setNewDescription("");
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <AdminShell title="Settings">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Feature flags: toggle experimental features and control staged rollout percentage.
        </p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-4" /> New flag
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create a feature flag</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              {error && <p className="text-sm text-wrong-fg">{error}</p>}
              <Input placeholder="Key (e.g. new_leaderboard_ui)" value={newKey} onChange={(e) => setNewKey(e.target.value)} />
              <Input placeholder="Description (optional)" value={newDescription} onChange={(e) => setNewDescription(e.target.value)} />
              <Button className="w-full" onClick={handleCreate} disabled={createFlag.isPending}>
                {createFlag.isPending && <Loader2 className="size-4 animate-spin" />} Create flag
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading flags...
        </div>
      )}

      {!isLoading && flags && flags.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          No feature flags yet. Create one to control a staged rollout.
        </Card>
      )}

      <div className="space-y-3">
        {flags?.map((flag) => (
          <Card key={flag.key} className="flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-data text-sm font-semibold">{flag.key}</p>
              {flag.description && <p className="text-xs text-muted-foreground">{flag.description}</p>}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Rollout %</span>
              <Input
                type="number"
                min="0"
                max="100"
                className="w-20"
                value={pendingRollout[flag.key] ?? flag.rollout_percent}
                onChange={(e) => setPendingRollout((p) => ({ ...p, [flag.key]: e.target.value }))}
                onBlur={() => {
                  const value = Number(pendingRollout[flag.key] ?? flag.rollout_percent);
                  if (value !== flag.rollout_percent) {
                    updateFlag.mutate({ key: flag.key, enabled: flag.enabled, rolloutPercent: Math.max(0, Math.min(100, value)) });
                  }
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => updateFlag.mutate({ key: flag.key, enabled: !flag.enabled, rolloutPercent: flag.rollout_percent })}
              disabled={updateFlag.isPending}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                flag.enabled ? "bg-correct text-white" : "bg-muted text-muted-foreground"
              }`}
            >
              {flag.enabled ? "Enabled" : "Disabled"}
            </button>
          </Card>
        ))}
      </div>
    </AdminShell>
  );
}
