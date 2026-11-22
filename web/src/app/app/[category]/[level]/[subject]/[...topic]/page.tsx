"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ChevronRight, FileQuestion, Keyboard } from "lucide-react";
import { use, useEffect } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SetCard } from "@/components/exams/set-card";
import { CardGridSkeleton } from "@/components/ui/skeleton";
import { BackLink } from "@/components/exams/back-link";
import { TopicDocuments } from "@/components/exams/topic-documents";
import { useChildTopics, useSetsForTopic, useTopicChainBySlugs, useTopicDocuments } from "@/lib/queries/taxonomy";
import { useTypingPassageCountForTopic } from "@/lib/queries/comprehension-typing";

export default function TopicSetSelectionPage({
  params,
}: {
  params: Promise<{ category: string; level: string; subject: string; topic: string[] }>;
}) {
  const { category, level, subject, topic: topicPath } = use(params);
  const router = useRouter();

  const { data: chain, isLoading: chainLoading, isError: chainError } = useTopicChainBySlugs(
    category,
    level,
    subject,
    topicPath,
  );
  const current = chain?.chain.at(-1);
  const { data: children, isLoading: childrenLoading } = useChildTopics(current?.id);
  const hasChildren = !!children && children.length > 0;
  // Always fetched once the topic itself is known - a topic can
  // legitimately hold its own sets AND have sub-topics at the same
  // time (e.g. CSV content landing directly on "Previous Year MCQ"
  // while it also happens to have a sub-topic). Previously this only
  // fetched sets when the topic had zero children, so any sub-topic,
  // even an accidental, empty one from a CSV typo, silently hid every
  // real set directly on its parent. Showing both unconditionally
  // means a stray topic can, at worst, show up as one harmless extra
  // "Coming soon" card next to the real sets, never hide them.
  const { data: sets, isLoading: setsLoading } = useSetsForTopic(current?.id);
  const { data: documents } = useTopicDocuments(current?.id);
  const { data: typingPassageCount } = useTypingPassageCountForTopic(current?.id);

  // A pure leaf topic (no sub-topics at all) holding exactly one set is
  // really just a name for that set, not a real chooser - skip straight
  // to the quiz instead of making the user land on a list of one card
  // and tap Start again. Anything with children, or 2+ sets, still
  // shows the normal picker.
  const singleSet = !hasChildren && sets && sets.length === 1 ? sets[0] : undefined;
  useEffect(() => {
    if (singleSet) router.replace(`/app/play/${singleSet.id}`);
  }, [singleSet, router]);

  const loading = chainLoading || childrenLoading || setsLoading || !!singleSet;
  const basePath = `/app/${category}/${level}/${subject}`;
  const parentPath = topicPath.length > 1 ? `${basePath}/${topicPath.slice(0, -1).join("/")}` : basePath;

  return (
    <div className="space-y-5">
      <div>
        <BackLink fallbackHref={parentPath} />
        {chain && current && (
          <>
            <p className="truncate text-xs uppercase tracking-wide text-muted-foreground">
              {chain.category.name_en} &gt; {chain.subject.name_en}
              {chain.chain.slice(0, -1).map((t) => (
                <span key={t.id}> &gt; {t.name_en}</span>
              ))}
            </p>
            {/* Real syllabus topic text, not a UI label - Nepali stays
                primary/large regardless of the site's EN/NE toggle. */}
            <h1 className="lang-ne font-headline text-2xl font-semibold sm:text-3xl">{current.name_ne}</h1>
            <p className="text-sm text-muted-foreground">{current.name_en}</p>
          </>
        )}
      </div>

      {loading && <CardGridSkeleton />}

      {chainError && (
        <Card className="p-5 text-sm text-muted-foreground">This topic doesn&apos;t exist.</Card>
      )}

      {!loading && (hasChildren || !!typingPassageCount) && (
        <div className="stagger grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {children?.map((c) => (
            <Link key={c.id} href={`${basePath}/${[...topicPath, c.slug].join("/")}`}>
              <Card className="group flex h-full flex-col gap-3 p-5 transition-all hover:-translate-y-0.5 hover:border-secondary/30 hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-foreground/5 text-foreground">
                    <BookOpen className="size-5" />
                  </span>
                  {c.setCount === 0 && !c.hasDocuments && <Badge variant="outline" className="shrink-0 text-[10px]">Coming soon</Badge>}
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
          {!!typingPassageCount && current && (
            <Link href={`/app/typing/comprehension?topicId=${current.id}`}>
              <Card className="group flex h-full flex-col gap-3 p-5 transition-all hover:-translate-y-0.5 hover:border-secondary/30 hover:shadow-md">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-foreground/5 text-foreground">
                  <Keyboard className="size-5" />
                </span>
                <div className="flex-1">
                  <h3 className="lang-ne line-clamp-3 font-headline text-base font-bold sm:text-lg">टाइपिङ अभ्यास</h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">Typing Practice</p>
                </div>
                <p className="flex items-center gap-1 text-xs font-medium text-secondary-fg">
                  {typingPassageCount} passage{typingPassageCount === 1 ? "" : "s"}
                  <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </p>
              </Card>
            </Link>
          )}
        </div>
      )}

      {!loading && sets && sets.length > 0 && (
        <div>
          {/* Only labeled when sub-topics are also showing above - a pure
              leaf topic (the common case) doesn't need a redundant
              "Sets" heading above its own set grid. */}
          {hasChildren && <p className="mb-3 text-sm font-semibold text-muted-foreground">Sets</p>}
          <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sets.map((set) => <SetCard key={set.id} set={set} />)}
          </div>
        </div>
      )}

      {!loading && <TopicDocuments topicId={current?.id} />}

      {!loading && !hasChildren && sets && sets.length === 0 && (!documents || documents.length === 0) && (
        <EmptyState icon={FileQuestion} title="No sets here yet" hint="New sets are added regularly. Check back soon." />
      )}
    </div>
  );
}
