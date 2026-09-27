"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { FileQuestion } from "lucide-react";
import { use } from "react";
import { Card } from "@/components/ui/card";
import { SetCard } from "@/components/exams/set-card";
import { CardGridSkeleton } from "@/components/ui/skeleton";
import { BackLink } from "@/components/exams/back-link";
import { useSetsForTopic, useTopicBySlugs } from "@/lib/queries/taxonomy";

export default function SubtopicSetSelectionPage({
  params,
}: {
  params: Promise<{ category: string; level: string; subject: string; topic: string; subtopic: string }>;
}) {
  const { category, level, subject, topic, subtopic } = use(params);

  const { data: chain, isLoading: chainLoading, isError: chainError } = useTopicBySlugs(
    category,
    level,
    subject,
    topic,
    subtopic,
  );
  const { data: sets, isLoading: setsLoading } = useSetsForTopic(chain?.subtopic?.id);

  return (
    <div className="space-y-5">
      <div>
        <BackLink fallbackHref={`/app/${category}/${level}/${subject}/${topic}`} />
        {chain?.subtopic && (
          <>
            <p className="truncate text-xs uppercase tracking-wide text-muted-foreground">
              {chain.category.name_en} &gt; {chain.subject.name_en} &gt; {chain.topic.name_en}
            </p>
            <h1 className="lang-ne font-headline text-2xl font-semibold sm:text-3xl">
              {chain.subtopic.name_ne}
            </h1>
            <p className="text-sm text-muted-foreground">{chain.subtopic.name_en}</p>
          </>
        )}
      </div>

      {(chainLoading || setsLoading) && <CardGridSkeleton />}

      {chainError && (
        <Card className="p-5 text-sm text-muted-foreground">This topic doesn&apos;t exist.</Card>
      )}

      {chain?.subtopic && sets && sets.length === 0 && (
        <EmptyState icon={FileQuestion} title="No sets here yet" hint="New sets are added regularly. Check back soon." />
      )}

      <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sets?.map((set) => <SetCard key={set.id} set={set} />)}
      </div>
    </div>
  );
}
