"use client";

import { useState } from "react";
import { Check, Loader2, Shield, GraduationCap, Landmark, FileLock2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCategories } from "@/lib/queries/taxonomy";
import { useUpdateMajorMinor } from "@/lib/queries/profile";

const CATEGORY_ICONS: Record<string, typeof Shield> = {
  shield: Shield,
  "grad-cap": GraduationCap,
  bank: Landmark,
  "file-lock": FileLock2,
};

/**
 * The forced first-run onboarding question: which exam category is a
 * student mainly preparing for. A pure signal for admin reporting (see
 * /admin/student-focus) - never touches preferred_category_ids, so
 * answering this never restricts what a student can browse.
 *
 * Deliberately one question, one tap: an earlier version also asked
 * for any number of "minor" categories as a second step, which just
 * meant asking a brand-new user two onboarding questions before they'd
 * seen the app at all. Forced/non-dismissible (shown once, gated on
 * major_category_id being unset), but a single question is "don't
 * bother them" - a second optional step isn't, even when skippable.
 *
 * Always shown Nepali-first (not gated behind the app's EN/NE toggle,
 * which defaults to English until a visitor flips it), this is a
 * Nepali-first exam-prep app and the question itself only ever reads
 * right in Nepali. English stays visible as a smaller second line on
 * each category so it's still unambiguous which one is which.
 */
export function MajorMinorDialog({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { data: categories } = useCategories();
  const updateMajorMinor = useUpdateMajorMinor();
  const [major, setMajor] = useState<string | null>(null);

  function finish() {
    updateMajorMinor.mutate({ userId, majorCategoryId: major, minorCategoryIds: [] }, { onSuccess: onClose });
  }

  if (!categories || categories.length === 0) return null;

  return (
    <Dialog open onOpenChange={() => {}}>
      <DialogContent showClose={false} onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="lang-ne text-xl">तपाईंको मुख्य विषय कुन हो?</DialogTitle>
          <DialogDescription className="lang-ne">
            तपाईं सबैभन्दा बढी तयारी गर्दै गरेको परीक्षा श्रेणी छान्नुहोस्।
          </DialogDescription>
        </DialogHeader>
        <div className="-mr-2 max-h-[22rem] space-y-2 overflow-y-auto pr-2">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.icon ?? ""] ?? Shield;
            const selected = major === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setMajor(cat.id)}
                className={`flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-colors ${
                  selected ? "border-secondary bg-secondary/[0.06]" : "border-border hover:bg-muted/50"
                }`}
              >
                <Icon
                  className={`size-5 shrink-0 ${selected ? "text-secondary-fg" : "text-muted-foreground"}`}
                  strokeWidth={1.6}
                />
                <span className="min-w-0 flex-1">
                  <span className="lang-ne block text-[15px] font-semibold leading-snug">{cat.name_ne}</span>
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
        <div className="flex justify-end pt-1">
          <Button disabled={!major || updateMajorMinor.isPending} onClick={finish} className="lang-ne w-full sm:w-auto">
            {updateMajorMinor.isPending && <Loader2 className="size-4 animate-spin" />} पूरा गर्नुहोस्
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
