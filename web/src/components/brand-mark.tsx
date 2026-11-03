import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: { box: "size-8", icon: "size-4", dot: "size-2.5" },
  md: { box: "size-9", icon: "size-4.5", dot: "size-3" },
} as const;

/**
 * The small inline logo mark used in every header/sidebar/footer next
 * to the "Loksewa Plus" wordmark, same graduation-cap glyph as the app
 * icon and splash screen (see app-splash.tsx and the Android mipmap
 * icons). A solid dark-ink box previously filled this whole size —
 * read as heavy/placeholder-like rather than a real mark, especially
 * repeated down a sidebar. Now a plain ink outline ring instead of a
 * filled box, with the existing gold "flag" accent carried over from
 * the splash screen's plus-badge as a small corner dot instead of a
 * full badge (a full badge reads as clutter at this size, same reason
 * it was dropped before — the dot keeps the accent without the
 * clutter). No gradient, no box fill.
 */
export function BrandMark({ size = "md", className }: { size?: keyof typeof SIZES; className?: string }) {
  const s = SIZES[size];
  return (
    <span className={cn("relative flex shrink-0 items-center justify-center rounded-lg border-2 border-foreground", s.box, className)}>
      <GraduationCap className={cn(s.icon, "text-foreground")} strokeWidth={1.8} />
      <span className={cn("absolute -right-1 -top-1 rounded-full bg-flag", s.dot)} />
    </span>
  );
}
