import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Friendly empty state: layered icon "illustration", a title, a hint and an optional action. */
export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
  action?: { label: string; href: string };
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center",
        className,
      )}
    >
      <div className="relative flex size-24 items-center justify-center" aria-hidden="true">
        <span className="absolute inset-0 rounded-full bg-secondary/5" />
        <span className="absolute inset-3 rounded-full bg-secondary/10" />
        <span className="absolute -right-1 top-3 size-2.5 rounded-full bg-flag/60" />
        <span className="absolute -left-1 bottom-5 size-2 rounded-full bg-correct/50" />
        <span className="absolute bottom-1 right-4 size-1.5 rounded-full bg-secondary/40" />
        <span className="relative flex size-14 items-center justify-center rounded-2xl bg-card text-secondary-fg shadow-sm ring-1 ring-border">
          <Icon className="size-7" />
        </span>
      </div>
      <div className="max-w-xs space-y-1">
        <p className="font-headline text-base font-semibold">{title}</p>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="mt-1 rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground transition-colors hover:bg-secondary/90"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
