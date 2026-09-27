"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { COMMUNITY_TOPICS, useAskQuestion, type CommunityTopic } from "@/lib/queries/community";

export default function AskQuestionPage() {
  const router = useRouter();
  const ask = useAskQuestion();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [topic, setTopic] = useState<CommunityTopic>("exam");
  const valid = title.trim().length >= 8;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || ask.isPending) return;
    const id = await ask.mutateAsync({ title, body, topic }).catch(() => null);
    if (id) router.push(`/app/community/${id}`);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/app/community" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" /> Back to Ask &amp; Answer
      </Link>
      <div>
        <h1 className="font-headline text-2xl font-semibold sm:text-3xl">Ask a question</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Be specific, mention the exam, subject or set if it&apos;s about a particular question. You&apos;ll be notified when someone answers.
        </p>
      </div>

      <Card className="p-5 sm:p-6">
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="q-topic" className="text-sm font-medium">Topic</label>
            <div id="q-topic" className="mt-2 flex flex-wrap gap-1.5">
              {COMMUNITY_TOPICS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setTopic(t.value)}
                  className={`rounded-full border px-3 py-1.5 text-xs ${topic === t.value ? "border-secondary bg-secondary/10 font-medium text-secondary-fg" : "border-border text-muted-foreground hover:bg-muted"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="q-title" className="text-sm font-medium">Your question</label>
            <Input
              id="q-title"
              className="mt-1.5"
              placeholder="e.g. Which syllabus topics matter most for the Kharidar paper?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              required
            />
          </div>
          <div>
            <label htmlFor="q-body" className="text-sm font-medium">Details <span className="font-normal text-muted-foreground">(optional)</span></label>
            <Textarea id="q-body" className="mt-1.5" rows={6} value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} />
          </div>
          {ask.isError && <p className="text-sm text-wrong-fg">{(ask.error as Error).message}</p>}
          <Button type="submit" size="lg" disabled={!valid || ask.isPending} className="w-full sm:w-auto">
            {ask.isPending ? <Loader2 className="size-4 animate-spin" /> : "Post question"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
