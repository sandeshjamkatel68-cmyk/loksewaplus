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
    <Card className={cn("flex items-center justify-between gap-3 p-4 sm:p-5", className)}>
      <div>
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="font-stat text-3xl font-semibold tabular-nums">{value}</p>
      </div>
      {icon && (
        <div className="hidden size-11 shrink-0 sm:flex items-center justify-center rounded-xl bg-foreground/5 text-foreground">
          {icon}
        </div>
      )}
    </Card>
  );
}
