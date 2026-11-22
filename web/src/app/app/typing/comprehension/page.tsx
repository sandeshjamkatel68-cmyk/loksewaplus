"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { BookOpen, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { BackLink } from "@/components/exams/back-link";
import { usePublishedPassageSets } from "@/lib/queries/comprehension-typing";

function ComprehensionTypingList() {
  const searchParams = useSearchParams();
  const topicId = searchParams.get("topicId");
  const { data, isLoading } = usePublishedPassageSets(topicId);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        {topicId && <BackLink fallbackHref="/app/typing" />}
        <p className="font-data text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Reading comprehension typing
        </p>
        <h1 className="mt-1 font-headline text-3xl font-semibold sm:text-4xl">Typing + comprehension</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Type a real exam-style passage against the clock, then answer the same 5 comprehension questions real
          candidates get asked about it - practices both halves of the Computer Skill Test together.
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      ) : !data || data.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted-foreground">No passages published yet.</Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.map((p) => (
            <Link key={p.id} href={`/app/typing/comprehension/${p.id}`}>
              <Card className="flex h-full flex-col gap-2 p-4 transition-colors hover:border-ink/30">
                <BookOpen className="size-5 text-secondary-fg" strokeWidth={1.6} />
                <p className="line-clamp-2 font-semibold">{p.titleEn}</p>
                <p className="mt-auto flex items-center gap-2 font-data text-xs text-muted-foreground">
                  <span>{Math.round(p.durationSeconds / 60)} min typing</span>
                  <span>·</span>
                  <span>{p.totalMcqMarks} marks MCQ</span>
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ComprehensionTypingListPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      }
    >
      <ComprehensionTypingList />
    </Suspense>
  );
}
