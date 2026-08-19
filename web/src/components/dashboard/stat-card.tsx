import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export function StatCard({
  label,
  value,
  icon,
  className,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("flex items-center justify-between gap-3 p-4", className)}>
      <div>
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="font-data text-2xl font-semibold tabular-nums">{value}</p>
      </div>
      {icon && (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary">
          {icon}
        </div>
      )}
    </Card>
  );
}
