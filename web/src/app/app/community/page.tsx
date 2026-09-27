"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, CheckCircle2, Loader2, MessageCircleQuestion, MessageSquare, Plus, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { AuthorAvatar, TeamBadge, timeAgo } from "@/components/community/community-bits";
import {
  COMMUNITY_TOPICS,
  topicLabel,
  useCommunityQuestions,
  type CommunityFilter,
  type CommunityTopic,
} from "@/lib/queries/community";

const FILTERS: { value: CommunityFilter; label: string }[] = [
  { value: "all", label: "Latest" },
  { value: "unanswered", label: "Unanswered" },
  { value: "mine", label: "My questions" },
];

export default function CommunityPage() {
  const [filter, setFilter] = useState<CommunityFilter>("all");
  const [topic, setTopic] = useState<CommunityTopic | "">("");
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } = useCommunityQuestions({
    filter,
    topic,
    search,
  });
  const questions = data?.pages.flat() ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Ask &amp; Answer</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ask anything about exams, questions or the app. Other aspirants and our team answer here.
          </p>
        </div>
        <Button asChild>
          <Link href="/app/community/ask">
            <Plus className="size-4" /> Ask a question
          </Link>
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search questions..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button key={f.value} size="sm" variant={filter === f.value ? "primary" : "outlined"} onClick={() => setFilter(f.value)}>
            {f.label}
          </Button>
        ))}
      </div>
      <div className="-mt-2 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setTopic("")}
          className={`rounded-full border px-3 py-1 text-xs ${topic === "" ? "border-secondary bg-secondary/10 font-medium text-secondary-fg" : "border-border text-muted-foreground hover:bg-muted"}`}
        >
          All topics
        </button>
        {COMMUNITY_TOPICS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTopic(topic === t.value ? "" : t.value)}
            className={`rounded-full border px-3 py-1 text-xs ${topic === t.value ? "border-secondary bg-secondary/10 font-medium text-secondary-fg" : "border-border text-muted-foreground hover:bg-muted"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}
      {isError && <Card className="p-6 text-center text-sm text-muted-foreground">Couldn&apos;t load questions. Please try again.</Card>}

      {!isLoading && !isError && questions.length === 0 && (
        <EmptyState
          icon={MessageCircleQuestion}
          title={filter === "mine" ? "You haven't asked anything yet" : search ? "No matching questions" : "No questions here yet"}
          hint="Be the first to ask, our team reads every question."
          action={{ label: "Ask a question", href: "/app/community/ask" }}
        />
      )}

      <div className="space-y-3">
        {questions.map((q) => (
          <Link key={q.id} href={`/app/community/${q.id}`} className="block">
            <Card className="p-4 transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold leading-snug">{q.title}</h2>
                <span
                  className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                    q.accepted_answer_id
                      ? "bg-correct/15 text-correct-fg"
                      : q.answer_count > 0
                        ? "bg-secondary/10 text-secondary-fg"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {q.accepted_answer_id ? <CheckCircle2 className="size-3.5" /> : <MessageSquare className="size-3.5" />}
                  {q.answer_count}
                </span>
              </div>
              {q.body && <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{q.body}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <AuthorAvatar id={q.author_id} author={q.author} className="size-6" />
                <span className="font-medium text-foreground">{q.author.name}</span>
                {q.author_is_staff && <BadgeCheck className="size-3.5 text-secondary-fg" />}
                <span>· {timeAgo(q.created_at)}</span>
                <Badge variant="outline" className="ml-auto">{topicLabel(q.topic)}</Badge>
                {q.official_answered && <TeamBadge />}
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {hasNextPage && (
        <div className="text-center">
          <Button variant="outlined" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
            {isFetchingNextPage ? <Loader2 className="size-4 animate-spin" /> : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}
