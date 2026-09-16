"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

/**
 * Every level of the /app/[category] browsing tree auto-skips forward via router.replace() when
 * it has exactly one child (one level, one subject...) — see the
 * `router.replace` calls in the category/level pages. replace() never
 * adds a history entry, so the collapsed intermediate pages never
 * really existed in the browser's history stack — router.back() lands
 * correctly one real step up without needing to know how many levels
 * got auto-skipped to reach here. `fallbackHref` only matters for a
 * direct/bookmarked deep link with no prior in-app history to pop.
 */
export function BackLink({ fallbackHref }: { fallbackHref: string }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        if (typeof window !== "undefined" && window.history.length > 1) router.back();
        else router.push(fallbackHref);
      }}
      className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ChevronLeft className="size-4" /> Back
    </button>
  );
}
