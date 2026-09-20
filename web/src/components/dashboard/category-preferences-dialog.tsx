"use client";

import { useState } from "react";
import { Loader2, Shield, GraduationCap, Landmark, FileLock2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { useCategories } from "@/lib/queries/taxonomy";
import { useUpdateCategoryPreferences } from "@/lib/queries/profile";

const CATEGORY_ICONS: Record<string, typeof Shield> = {
  shield: Shield,
  "grad-cap": GraduationCap,
  bank: Landmark,
  "file-lock": FileLock2,
};

/**
 * Two callers: the dashboard shows this once (forceChoice=true — not
 * dismissible via outside-click/Escape, "Skip" is the only way out)
 * while profiles.onboarding_complete is false; Settings reopens the
 * same dialog later to change the choice (forceChoice=false, normal
 * dismissible dialog, pre-filled with the current preference).
 */
export function CategoryPreferencesDialog({
  userId,
  initialCategoryIds,
  forceChoice = false,
  onClose,
}: {
  userId: string;
  initialCategoryIds?: string[] | null;
  forceChoice?: boolean;
  onClose?: () => void;
}) {
  const { data: categories } = useCategories();
  const updatePreferences = useUpdateCategoryPreferences();
  // null = "everything" (either untouched, or that's the saved preference)
  const [selected, setSelected] = useState<Set<string> | null>(
    initialCategoryIds ? new Set(initialCategoryIds) : null,
  );

  const allIds = categories?.map((c) => c.id) ?? [];
  const isAllSelected = selected === null || selected.size === allIds.length;

  function toggle(id: string) {
    const current = new Set(selected ?? allIds);
    if (current.has(id)) current.delete(id);
    else current.add(id);
    setSelected(current);
  }

  function submit(categoryIds: string[] | null) {
    updatePreferences.mutate({ userId, categoryIds }, { onSuccess: onClose });
  }

  if (!categories || categories.length === 0) return null;

  return (
    <Dialog open onOpenChange={(next) => { if (!next) onClose?.(); }}>
      <DialogContent
        showClose={forceChoice ? false : undefined}
        onInteractOutside={forceChoice ? (e) => e.preventDefault() : undefined}
        onEscapeKeyDown={forceChoice ? (e) => e.preventDefault() : undefined}
      >
        <DialogHeader>
          <DialogTitle>What would you like to focus on?</DialogTitle>
          <DialogDescription>
            Pick the categories you&apos;re preparing for — your dashboard will highlight just those. Leave
            everything checked if you&apos;re not sure yet.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-80 space-y-1 overflow-y-auto">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon ?? ""] ?? Shield;
            const checked = selected === null ? true : selected.has(cat.id);
            return (
              <label
                key={cat.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-muted"
              >
                <Checkbox checked={checked} onCheckedChange={() => toggle(cat.id)} />
                <Icon className="size-4 text-secondary-fg" />
                <span className="text-sm font-medium">{cat.name_en}</span>
              </label>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-3 pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => (forceChoice ? submit(null) : onClose?.())}
            disabled={updatePreferences.isPending}
          >
            {forceChoice ? "Skip for now" : "Cancel"}
          </Button>
          <Button
            size="sm"
            disabled={updatePreferences.isPending || (selected !== null && selected.size === 0)}
            onClick={() => submit(isAllSelected ? null : Array.from(selected!))}
          >
            {updatePreferences.isPending && <Loader2 className="size-3.5 animate-spin" />}
            {isAllSelected ? "Show me everything" : "Save my focus"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
