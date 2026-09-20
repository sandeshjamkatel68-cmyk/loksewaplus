import { Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";

export type PaletteQuestionState = "answered" | "unanswered" | "current";

export function QuestionPalette({
  total,
  current,
  answered,
  bookmarked,
  onSelect,
  className,
}: {
  total: number;
  current: number;
  answered: Set<number>;
  bookmarked: Set<number>;
  onSelect?: (n: number) => void;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-6", className)}>
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
        const isCurrent = n === current;
        const isAnswered = answered.has(n);
        const isBookmarked = bookmarked.has(n);
        return (
          <button
            key={n}
            type="button"
            onClick={() => onSelect?.(n)}
            className={cn(
              "relative flex aspect-square items-center justify-center rounded-full border-2 font-data text-sm font-semibold transition-colors",
              isCurrent
                ? "border-wrong text-wrong-fg"
                : isBookmarked
                  ? "border-flag text-flag-fg"
                  : isAnswered
                    ? "border-ink bg-ink text-paper"
                    : "border-border text-muted-foreground",
            )}
          >
            {n}
            {isBookmarked && (
              <Bookmark className="absolute -right-1 -top-1 size-3.5 fill-flag text-flag-fg" />
            )}
          </button>
        );
      })}
    </div>
  );
}
