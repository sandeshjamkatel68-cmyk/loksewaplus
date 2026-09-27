"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronLeft, EyeOff, Eye, Loader2, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AuthorAvatar, TeamBadge, timeAgo } from "@/components/community/community-bits";
import { useCurrentProfile } from "@/lib/queries/profile";
import {
  topicLabel,
  useAcceptAnswer,
  useCommunityThread,
  useDeleteCommunityItem,
  usePostAnswer,
  useSetCommunityStatus,
  type CommunityAnswer,
} from "@/lib/queries/community";
import { cn } from "@/lib/utils";

export default function CommunityThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user, profile } = useCurrentProfile();
  const isStaff = profile?.role === "staff" || profile?.role === "reviewer" || profile?.role === "admin";
  const { data, isLoading, isError } = useCommunityThread(id);
  const postAnswer = usePostAnswer(id);
  const accept = useAcceptAnswer(id);
  const del = useDeleteCommunityItem();
  const setStatus = useSetCommunityStatus();
  const [draft, setDraft] = useState("");

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="mx-auto max-w-lg p-6 text-center text-sm text-muted-foreground">
        This question isn&apos;t available.
        <div className="mt-4">
          <Button asChild variant="outlined">
            <Link href="/app/community">Back to Ask &amp; Answer</Link>
          </Button>
        </div>
      </Card>
    );
  }

  const { question, answers } = data;
  const isAsker = user?.id === question.author_id;
  const canAccept = isAsker || isStaff;
  const hidden = question.status === "hidden";

  // The accepted answer floats to the top; the rest stay oldest-first.
  const ordered = [...answers].sort((a, b) => Number(b.id === question.accepted_answer_id) - Number(a.id === question.accepted_answer_id));

  async function submitAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (draft.trim().length < 2 || postAnswer.isPending) return;
    await postAnswer.mutateAsync(draft).then(() => setDraft(""), () => {});
  }

  function removeQuestion() {
    if (!confirm("Delete this question and all its answers?")) return;
    del.mutate({ kind: "question", id: question.id }, { onSuccess: () => router.push("/app/community") });
  }

  function removeAnswer(a: CommunityAnswer) {
    if (confirm("Delete this answer?")) del.mutate({ kind: "answer", id: a.id });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/app/community" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" /> Back to Ask &amp; Answer
      </Link>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{topicLabel(question.topic)}</Badge>
          {hidden && <Badge variant="danger">Hidden</Badge>}
          {question.accepted_answer_id && <Badge variant="success">Solved</Badge>}
        </div>
        <h1 className="mt-2 font-headline text-xl font-semibold leading-snug sm:text-2xl">{question.title}</h1>
        {question.body && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{question.body}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <AuthorAvatar id={question.author_id} author={question.author} />
          <span className="font-medium text-foreground">{question.author.name}</span>
          {question.author_is_staff && <TeamBadge />}
          <span>· {timeAgo(question.created_at)}</span>
          <span className="ml-auto flex gap-1">
            {isStaff && (
              <Button
                size="sm"
                variant="outlined"
                onClick={() => setStatus.mutate({ kind: "question", id: question.id, status: hidden ? "published" : "hidden" })}
              >
                {hidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />} {hidden ? "Restore" : "Hide"}
              </Button>
            )}
            {(isAsker || isStaff) && (
              <Button size="sm" variant="outlined" onClick={removeQuestion} aria-label="Delete question">
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </span>
        </div>
      </Card>

      <h2 className="font-headline text-lg font-semibold">
        {answers.length === 0 ? "No answers yet" : `${answers.length} answer${answers.length === 1 ? "" : "s"}`}
      </h2>

      <div className="space-y-3">
        {ordered.map((a) => {
          const isAccepted = a.id === question.accepted_answer_id;
          const mine = a.author_id === user?.id;
          return (
            <Card
              key={a.id}
              className={cn("p-4 sm:p-5", isAccepted && "border-correct/40 bg-correct/5", a.status === "hidden" && "opacity-60")}
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <AuthorAvatar id={a.author_id} author={a.author} />
                <span className="font-medium text-foreground">{a.author.name}</span>
                {a.is_official && <TeamBadge />}
                <span>· {timeAgo(a.created_at)}</span>
                {a.status === "hidden" && <Badge variant="danger">Hidden</Badge>}
                {isAccepted && (
                  <span className="ml-auto inline-flex items-center gap-1 font-medium text-correct-fg">
                    <CheckCircle2 className="size-4" /> Accepted answer
                  </span>
                )}
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{a.body}</p>
              {(canAccept || mine || isStaff) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {canAccept && a.status === "published" && (
                    <Button size="sm" variant="outlined" disabled={accept.isPending} onClick={() => accept.mutate(a.id)}>
                      <CheckCircle2 className="size-3.5" /> {isAccepted ? "Unmark as accepted" : "This solved it"}
                    </Button>
                  )}
                  {isStaff && (
                    <Button
                      size="sm"
                      variant="outlined"
                      onClick={() => setStatus.mutate({ kind: "answer", id: a.id, status: a.status === "hidden" ? "published" : "hidden" })}
                    >
                      {a.status === "hidden" ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                      {a.status === "hidden" ? "Restore" : "Hide"}
                    </Button>
                  )}
                  {(mine || isStaff) && (
                    <Button size="sm" variant="outlined" onClick={() => removeAnswer(a)} aria-label="Delete answer">
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {!hidden && (
        <Card className="p-4 sm:p-5">
          <form onSubmit={submitAnswer} className="space-y-3">
            <label htmlFor="answer" className="text-sm font-semibold">
              {isStaff ? "Answer as the Loksewa Plus team" : "Your answer"}
            </label>
            <Textarea
              id="answer"
              rows={4}
              placeholder="Share what you know, be clear and kind."
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={5000}
            />
            {postAnswer.isError && <p className="text-sm text-wrong-fg">{(postAnswer.error as Error).message}</p>}
            <Button type="submit" disabled={draft.trim().length < 2 || postAnswer.isPending}>
              {postAnswer.isPending ? <Loader2 className="size-4 animate-spin" /> : "Post answer"}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
