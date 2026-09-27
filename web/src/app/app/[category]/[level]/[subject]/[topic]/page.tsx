"use client";

import Link from "next/link";
import { BookOpen, ChevronRight, FileQuestion } from "lucide-react";
import { use } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SetCard } from "@/components/exams/set-card";
import { CardGridSkeleton } from "@/components/ui/skeleton";
import { BackLink } from "@/components/exams/back-link";
import { useChildTopics, useSetsForTopic, useTopicBySlugs } from "@/lib/queries/taxonomy";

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
  const { data: children, isLoading: childrenLoading } = useChildTopics(chain?.topic.id);
  const hasChildren = !!children && children.length > 0;
  const { data: sets, isLoading: setsLoading } = useSetsForTopic(!childrenLoading && !hasChildren ? chain?.topic.id : undefined);

  const loading = chainLoading || childrenLoading || (!hasChildren && setsLoading);

  return (
    <div className="space-y-5">
      <div>
        <BackLink fallbackHref={`/app/${category}/${level}/${subject}`} />
        {chain && (
          <>
            <p className="truncate text-xs uppercase tracking-wide text-muted-foreground">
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

      {loading && <CardGridSkeleton />}

      {chainError && (
        <Card className="p-5 text-sm text-muted-foreground">This topic doesn&apos;t exist.</Card>
      )}

      {!loading && hasChildren && (
        <div className="stagger grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {children.map((c) => (
            <Link key={c.id} href={`/app/${category}/${level}/${subject}/${topic}/${c.slug}`}>
              <Card className="group flex h-full flex-col gap-3 p-5 transition-all hover:-translate-y-0.5 hover:border-secondary/30 hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-foreground/5 text-foreground">
                    <BookOpen className="size-5" />
                  </span>
                  {c.setCount === 0 && <Badge variant="outline" className="shrink-0 text-[10px]">Coming soon</Badge>}
                </div>
                <div className="flex-1">
                  <h3 className="lang-ne line-clamp-3 font-headline text-base font-bold sm:text-lg">{c.name_ne}</h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{c.name_en}</p>
                </div>
                {c.setCount > 0 && (
                  <p className="flex items-center gap-1 text-xs font-medium text-secondary-fg">
                    {c.setCount} set{c.setCount === 1 ? "" : "s"}
                    <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </p>
                )}
              </Card>
            </Link>
          ))}
        </div>
      )}

      {!loading && !hasChildren && (
        <>
          {sets && sets.length === 0 && (
            <EmptyState icon={FileQuestion} title="No sets here yet" hint="New sets are added regularly. Check back soon." />
          )}
          <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sets?.map((set) => <SetCard key={set.id} set={set} />)}
          </div>
        </>
      )}
    </div>
  );
}
