"use client";

import { useState } from "react";
import { Check, Loader2, Shield, GraduationCap, Landmark, FileLock2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useCategories } from "@/lib/queries/taxonomy";
import { useUpdateMajorMinor } from "@/lib/queries/profile";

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
 *
 * Always shown Nepali-first (not gated behind the app's EN/NE toggle,
 * which defaults to English until a visitor flips it) — this is a
 * Nepali-first exam-prep app and the question itself only ever reads
 * right in Nepali. English stays visible as a smaller second line on
 * each category so it's still unambiguous which one is which.
 */
export function MajorMinorDialog({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { data: categories } = useCategories();
  const updateMajorMinor = useUpdateMajorMinor();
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
              <DialogTitle className="lang-ne">तपाईंको मुख्य विषय कुन हो?</DialogTitle>
              <DialogDescription className="lang-ne">
                तपाईं सबैभन्दा बढी तयारी गर्दै गरेको परीक्षा श्रेणी छान्नुहोस्।
              </DialogDescription>
            </DialogHeader>
            <div className="max-h-80 space-y-1.5 overflow-y-auto">
              {categories.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.icon ?? ""] ?? Shield;
                const selected = major === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setMajor(cat.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors ${
                      selected ? "border-secondary/40 bg-secondary/[0.06]" : "border-border hover:bg-muted/60"
                    }`}
                  >
                    <span
                      className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                        selected ? "bg-secondary text-white" : "bg-secondary/10 text-secondary-fg"
                      }`}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="lang-ne block text-sm font-semibold">{cat.name_ne}</span>
                      <span className="block truncate text-xs text-muted-foreground">{cat.name_en}</span>
                    </span>
                    <span
                      className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                        selected ? "border-secondary bg-secondary" : "border-border"
                      }`}
                    >
                      {selected && <Check className="size-3 text-white" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end pt-2">
              <Button size="sm" disabled={!major} onClick={() => setStep("minor")} className="lang-ne">
                अगाडि बढ्नुहोस्
              </Button>
            </div>
          </>
        )}
        {step === "minor" && (
          <>
            <DialogHeader>
              <DialogTitle className="lang-ne">अरू केही विषय पनि तयारी गर्दै हुनुहुन्छ?</DialogTitle>
              <DialogDescription className="lang-ne">
                तपाईं तयारी गर्दै गरेका अन्य श्रेणीहरू पनि छान्नुहोस्। ऐच्छिक हो — मुख्य विषय मात्र भए छोड्नुहोस्।
              </DialogDescription>
            </DialogHeader>
            <div className="max-h-80 space-y-1.5 overflow-y-auto">
              {categories
                .filter((cat) => cat.id !== major)
                .map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.icon ?? ""] ?? Shield;
                  const checked = minors.has(cat.id);
                  return (
                    // A div, not a button — Checkbox below is itself a
                    // real <button role="checkbox"> (Radix), and a
                    // button can't nest inside another button (invalid
                    // HTML, breaks click handling/hydration).
                    <div
                      key={cat.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleMinor(cat.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleMinor(cat.id);
                        }
                      }}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors ${
                        checked ? "border-secondary/40 bg-secondary/[0.06]" : "border-border hover:bg-muted/60"
                      }`}
                    >
                      <span
                        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                          checked ? "bg-secondary text-white" : "bg-secondary/10 text-secondary-fg"
                        }`}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="lang-ne block text-sm font-semibold">{cat.name_ne}</span>
                        <span className="block truncate text-xs text-muted-foreground">{cat.name_en}</span>
                      </span>
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleMinor(cat.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="shrink-0"
                      />
                    </div>
                  );
                })}
            </div>
            <div className="flex items-center justify-between gap-3 pt-2">
              <Button variant="ghost" size="sm" className="lang-ne" onClick={() => finish([])} disabled={updateMajorMinor.isPending}>
                छोड्नुहोस्
              </Button>
              <Button size="sm" className="lang-ne" onClick={() => finish(Array.from(minors))} disabled={updateMajorMinor.isPending}>
                {updateMajorMinor.isPending && <Loader2 className="size-3.5 animate-spin" />} पूरा गर्नुहोस्
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
