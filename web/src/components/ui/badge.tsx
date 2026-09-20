import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-mono font-medium tracking-wide",
  {
    variants: {
      variant: {
        default: "border-border bg-muted text-foreground",
        outline: "border-border bg-transparent text-foreground",
        ink: "border-transparent bg-ink text-paper",
        sindoor: "border-transparent bg-sindoor text-white",
        success: "border-correct/30 bg-correct/10 text-correct-fg",
        warning: "border-flag/40 bg-flag/10 text-flag-fg",
        danger: "border-wrong/30 bg-wrong/10 text-wrong-fg",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant, className }))}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
