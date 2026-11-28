import { Lock } from "lucide-react";
import { Card } from "@/components/ui/card";

/** Shared "this needs Premium" gate - shown instead of the real
 *  content wherever access === "premium" and the signed-in profile
 *  isn't (profiles.is_premium). No checkout exists yet, so there's
 *  nothing to link to here - just the honest "not open yet" note,
 *  swapped for a real Upgrade button once a payment flow ships. */
export function PremiumLock({
  title = "This is a premium feature",
  description = "Upgrade to unlock this and everything else marked Premium.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Card className="mx-auto flex max-w-lg flex-col items-center gap-3 p-8 text-center">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-flag/15 text-flag-fg">
        <Lock className="size-5" />
      </span>
      <div>
        <p className="font-headline text-lg font-semibold">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <p className="mt-1 rounded-full border border-dashed border-border px-3 py-1 text-xs text-muted-foreground">
        Premium subscriptions aren&apos;t open yet - check back soon.
      </p>
    </Card>
  );
}
