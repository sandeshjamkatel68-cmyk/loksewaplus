"use client";

import { Brain, Flame, Lock, Target, Zap, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useT } from "@/lib/i18n/language-context";
import { useBadgeStats, BADGE_DEFS, currentTier, type BadgeDef } from "@/lib/badges";
import { cn } from "@/lib/utils";

const ICONS: Record<BadgeDef["icon"], LucideIcon> = { zap: Zap, flame: Flame, target: Target, brain: Brain };
const TINTS = ["bg-secondary/10 text-secondary-fg", "bg-flag/15 text-flag-fg", "bg-correct/10 text-correct-fg", "bg-wrong/10 text-wrong-fg"];
const TIER_LABEL = ["", "Bronze", "Silver", "Gold", "Platinum", "Diamond"];

export function BadgeGrid() {
  const { data: stats, isLoading } = useBadgeStats();
  const { language } = useT();

  if (isLoading || !stats) return null;

  return (
    <Card className="p-5">
      <h3 className="font-headline text-base font-semibold">Badges</h3>
      <p className="mt-1 text-sm text-muted-foreground">Earned automatically as you keep practicing.</p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {BADGE_DEFS.map((def, i) => {
          const Icon = ICONS[def.icon];
          const tier = currentTier(def, stats);
          const earned = tier > 0;
          const nextThreshold = def.thresholds[Math.min(tier, def.thresholds.length - 1)];
          const atMax = tier >= def.thresholds.length;
          const value = def.metric(stats);
          const progressPct = atMax ? 100 : Math.min(100, Math.round((value / nextThreshold) * 100));

          return (
            <div
              key={def.id}
              className={cn(
                "flex flex-col items-center gap-2 rounded-xl border p-3 text-center",
                earned ? "border-border bg-card" : "border-dashed border-border bg-muted/30",
              )}
            >
              <span
                className={cn(
                  "relative flex size-12 items-center justify-center rounded-2xl",
                  earned ? TINTS[i % TINTS.length] : "bg-muted text-muted-foreground",
                )}
              >
                {earned ? <Icon className="size-6" /> : <Lock className="size-5" />}
              </span>
              <div>
                <p className={cn("lang-ne text-xs font-semibold leading-tight", !earned && "text-muted-foreground")}>
                  {language === "ne" ? def.titleNe : def.titleEn}
                </p>
                {earned && <p className="mt-0.5 text-[10px] font-medium text-flag-fg">{TIER_LABEL[tier]}</p>}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {atMax
                  ? "Max tier reached"
                  : language === "ne"
                    ? def.descriptionNe(nextThreshold)
                    : def.descriptionEn(nextThreshold)}
              </p>
              {!atMax && (
                <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-secondary" style={{ width: `${progressPct}%` }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
