import Link from "next/link";
import { ArrowRight, Newspaper } from "lucide-react";
import { Card } from "@/components/ui/card";

// Deliberately always rendered, unlike CurrentAffairsCard — Gorkhapatra
// is a fixed weekly destination admins publish to every Wednesday, and
// should stay reachable from the dashboard even between publish days
// rather than disappearing when there's nothing new yet.
export function GorkhapatraCard() {
  return (
    <Link href="/app/gorkhapatra" className="block">
      <Card className="flex items-center gap-3 p-4 transition-colors hover:border-ink/30">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-secondary">
          <Newspaper className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-headline text-sm font-semibold">गोरखापत्र · Gorkhapatra</p>
          <p className="text-xs text-muted-foreground">Weekly MCQ, objective Q&A, and subject-wise material</p>
        </div>
        <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
      </Card>
    </Link>
  );
}
