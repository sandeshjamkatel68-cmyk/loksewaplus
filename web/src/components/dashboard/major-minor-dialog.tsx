"use client";

import { useState } from "react";
import { Loader2, Shield, GraduationCap, Landmark, FileLock2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCategories } from "@/lib/queries/taxonomy";
import { useUpdateMajorMinor } from "@/lib/queries/profile";
import { useT } from "@/lib/i18n/language-context";

const CATEGORY_ICONS: Record<string, typeof Shield> = {
  shield: Shield,
  "grad-cap": GraduationCap,
  bank: Landmark,
  "file-lock": FileLock2,
};

/**
 * The forced first-run onboarding question (replaces the old
 * category-preferences-only ask): pick one "major" category, then any
 * number of "minor" ones. Drives both an admin analytics signal
 * (major_category_id/minor_category_ids) and the dashboard's own
 * display filter (preferred_category_ids) — see useUpdateMajorMinor.
 * Two steps in one forced (non-dismissible) dialog; minor is skippable.
 * CategoryPreferencesDialog still exists separately for Settings, where
 * a user can later change just their displayed categories without
 * touching their recorded major/minor answer.
 */
export function MajorMinorDialog({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { data: categories } = useCategories();
  const updateMajorMinor = useUpdateMajorMinor();
  const { t, language } = useT();
  const [step, setStep] = useState<"major" | "minor">("major");
  const [major, setMajor] = useState<string | null>(null);
  const [minors, setMinors] = useState<Set<string>>(new Set());

  function toggleMinor(id: string) {
    const next = new Set(minors);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setMinors(next);
  }

  function finish(minorIds: string[]) {
    updateMajorMinor.mutate({ userId, majorCategoryId: major, minorCategoryIds: minorIds }, { onSuccess: onClose });
  }

  if (!categories || categories.length === 0) return null;

  return (
    <Dialog open onOpenChange={() => {}}>
      <DialogContent showClose={false} onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        {step === "major" && (
          <>
            <DialogHeader>
              <DialogTitle>{t("majorMinor.majorTitle")}</DialogTitle>
              <DialogDescription>{t("majorMinor.majorDescription")}</DialogDescription>
            </DialogHeader>
            <div className="max-h-80 space-y-1 overflow-y-auto">
              {categories.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.icon ?? ""] ?? Shield;
                const primary = language === "ne" ? cat.name_ne : cat.name_en;
                const secondary = language === "ne" ? cat.name_en : cat.name_ne;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setMajor(cat.id)}
                    className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left ${
                      major === cat.id ? "border-secondary bg-secondary/5" : "border-border hover:bg-muted"
                    }`}
                  >
                    <Icon className="size-4 shrink-0 text-secondary-fg" />
                    <span className="min-w-0">
                      <span className={`block text-sm font-medium ${language === "ne" ? "lang-ne" : ""}`}>{primary}</span>
                      {secondary && secondary !== primary && (
                        <span className="block text-xs text-muted-foreground">{secondary}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end pt-2">
              <Button size="sm" disabled={!major} onClick={() => setStep("minor")}>
                {t("majorMinor.continue")}
              </Button>
            </div>
          </>
        )}
        {step === "minor" && (
          <>
            <DialogHeader>
              <DialogTitle>{t("majorMinor.minorTitle")}</DialogTitle>
              <DialogDescription>{t("majorMinor.minorDescription")}</DialogDescription>
            </DialogHeader>
            <div className="max-h-80 space-y-1 overflow-y-auto">
              {categories
                .filter((cat) => cat.id !== major)
                .map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.icon ?? ""] ?? Shield;
                  const checked = minors.has(cat.id);
                  const primary = language === "ne" ? cat.name_ne : cat.name_en;
                  const secondary = language === "ne" ? cat.name_en : cat.name_ne;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => toggleMinor(cat.id)}
                      className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left ${
                        checked ? "border-secondary bg-secondary/5" : "border-border hover:bg-muted"
                      }`}
                    >
                      <Icon className="size-4 shrink-0 text-secondary-fg" />
                      <span className="min-w-0">
                        <span className={`block text-sm font-medium ${language === "ne" ? "lang-ne" : ""}`}>{primary}</span>
                        {secondary && secondary !== primary && (
                          <span className="block text-xs text-muted-foreground">{secondary}</span>
                        )}
                      </span>
                    </button>
                  );
                })}
            </div>
            <div className="flex items-center justify-between gap-3 pt-2">
              <Button variant="ghost" size="sm" onClick={() => finish([])} disabled={updateMajorMinor.isPending}>
                {t("majorMinor.skip")}
              </Button>
              <Button size="sm" onClick={() => finish(Array.from(minors))} disabled={updateMajorMinor.isPending}>
                {updateMajorMinor.isPending && <Loader2 className="size-3.5 animate-spin" />} {t("majorMinor.finish")}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
