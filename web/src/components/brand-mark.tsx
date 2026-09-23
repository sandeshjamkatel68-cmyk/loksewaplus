import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: { box: "size-8", icon: "size-4" },
  md: { box: "size-9", icon: "size-4.5" },
} as const;

/**
 * The small inline logo mark used in every header/sidebar/footer next
 * to the "Loksewa Plus" wordmark — same graduation-cap glyph as the
 * app icon and splash screen (see app-splash.tsx and the Android
 * mipmap icons), just without the plus badge, which reads as clutter
 * at 32-36px.
 */
export function BrandMark({ size = "md", className }: { size?: keyof typeof SIZES; className?: string }) {
  const s = SIZES[size];
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-lg bg-ink", s.box, className)}>
      <GraduationCap className={cn(s.icon, "text-paper")} strokeWidth={1.8} />
    </span>
  );
}
