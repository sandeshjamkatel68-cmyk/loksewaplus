"use client";

import Link from "next/link";
import { ChevronLeft, Loader2 } from "lucide-react";
import { use } from "react";
import { Card } from "@/components/ui/card";
import { SetCard } from "@/components/exams/set-card";
import { useSetsForTopic, useTopicBySlugs } from "@/lib/queries/taxonomy";

export default function TopicSetSelectionPage({
  params,
}: {
  params: Promise<{ category: string; level: string; subject: string; topic: string }>;
}) {
  const { category, level, subject, topic } = use(params);

  const { data: chain, isLoading: chainLoading, isError: chainError } = useTopicBySlugs(
    category,
    level,
    subject,
    topic,
  );
  const { data: sets, isLoading: setsLoading } = useSetsForTopic(chain?.topic.id);

  return (
    <div className="space-y-5">
      <div>
        <Link
          href={`/app/exams/${category}/${level}/${subject}`}
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> Back
        </Link>
        {chain && (
          <>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {chain.category.name_en} &gt; {chain.subject.name_en} &gt; {chain.topic.name_en}
            </p>
            {/* Real syllabus topic text, not a UI label — Nepali stays
                primary/large regardless of the site's EN/NE toggle. */}
            <h1 className="lang-ne font-headline text-2xl font-semibold sm:text-3xl">
              {chain.topic.name_ne}
            </h1>
            <p className="text-sm text-muted-foreground">{chain.topic.name_en}</p>
          </>
        )}
      </div>

      {(chainLoading || setsLoading) && (
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading sets...
        </div>
      )}

      {chainError && (
        <Card className="p-5 text-sm text-muted-foreground">This topic doesn&apos;t exist.</Card>
      )}

      {chain && sets && sets.length === 0 && (
        <Card className="p-5 text-sm text-muted-foreground">No published sets here yet — check back soon.</Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sets?.map((set) => <SetCard key={set.id} set={set} />)}
      </div>
    </div>
  );
}
