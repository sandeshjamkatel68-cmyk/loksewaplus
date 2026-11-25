"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, MessageCircleQuestion, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/components/community/community-bits";
import {
  topicLabel,
  useAdminCommunityQuestions,
  useDeleteCommunityItem,
  useSetCommunityStatus,
  useUnansweredCommunityCount,
  type AdminCommunityFilter,
} from "@/lib/queries/community";
import { useCurrentProfile } from "@/lib/queries/profile";

const TABS: { value: AdminCommunityFilter; label: string }[] = [
  { value: "unanswered", label: "Needs a team answer" },
  { value: "all", label: "All" },
  { value: "hidden", label: "Hidden" },
];

export default function AdminCommunityPage() {
  const [filter, setFilter] = useState<AdminCommunityFilter>("unanswered");
  const { data: questions, isLoading } = useAdminCommunityQuestions(filter);
  const { data: unanswered } = useUnansweredCommunityCount();
  const setStatus = useSetCommunityStatus();
  const del = useDeleteCommunityItem();
  const { profile } = useCurrentProfile();
  const isAdmin = profile?.role === "admin";

  return (
    <AdminShell title="Ask & Answer">
      <p className="mb-4 text-sm text-muted-foreground">
        <Badge variant={(unanswered ?? 0) > 0 ? "danger" : "outline"} className="mr-2">{unanswered ?? 0} waiting</Badge>
        Questions students posted in the app. Open a thread to answer as the Loksewa Plus team, hide or delete anything inappropriate.
      </p>

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Button key={t.value} size="sm" variant={filter === t.value ? "primary" : "outlined"} onClick={() => setFilter(t.value)}>
            {t.label}
          </Button>
        ))}
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && questions?.length === 0 && (
        <Card className="flex flex-col items-center gap-2 p-10 text-center text-muted-foreground">
          <MessageCircleQuestion className="size-8" />
          <p>{filter === "unanswered" ? "Nothing waiting for an answer." : "No questions here."}</p>
        </Card>
      )}

      <div className="space-y-3">
        {questions?.map((q) => (
          <Card key={q.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{topicLabel(q.topic)}</Badge>
                  {q.status === "hidden" && <Badge variant="danger">Hidden</Badge>}
                  {q.official_answered && <Badge variant="success">Team answered</Badge>}
                  <span className="text-xs text-muted-foreground">
                    {q.answer_count} answer{q.answer_count === 1 ? "" : "s"} · {q.author.name} · {timeAgo(q.created_at)}
                  </span>
                </div>
                <p className="font-medium">{q.title}</p>
                {q.body && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{q.body}</p>}
              </div>
              <div className="flex gap-2">
                <Button asChild size="sm">
                  <Link href={`/app/community/${q.id}`}>Open &amp; answer</Link>
                </Button>
                <Button
                  size="sm"
                  variant="outlined"
                  onClick={() => setStatus.mutate({ kind: "question", id: q.id, status: q.status === "hidden" ? "published" : "hidden" })}
                >
                  {q.status === "hidden" ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  {q.status === "hidden" ? "Restore" : "Hide"}
                </Button>
                {isAdmin && (
                  <Button
                    size="sm"
                    variant="outlined"
                    aria-label="Delete question"
                    onClick={() => confirm("Delete this question and all its answers?") && del.mutate({ kind: "question", id: q.id })}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </AdminShell>
  );
}
