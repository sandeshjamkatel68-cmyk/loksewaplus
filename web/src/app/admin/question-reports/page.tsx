"use client";

import Link from "next/link";
import { Flag, Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminQuestionReports, useUpdateQuestionReportStatus } from "@/lib/queries/admin/question-reports";

const statusVariant: Record<string, "default" | "success" | "outline" | "danger"> = {
  open: "default",
  reviewed: "outline",
  resolved: "success",
  dismissed: "danger",
};

const reasonLabel: Record<string, string> = {
  wrong_answer: "Answer looks wrong",
  unclear: "Unclear",
  typo: "Typo / translation",
  duplicate: "Duplicate",
  other: "Other",
};

export default function AdminQuestionReportsPage() {
  const { data: reports, isLoading } = useAdminQuestionReports();
  const updateStatus = useUpdateQuestionReportStatus();

  const openCount = reports?.filter((r) => r.status === "open").length ?? 0;

  return (
    <AdminShell title="Question Reports">
      <p className="mb-4 text-sm text-muted-foreground">
        <Badge variant={openCount > 0 ? "danger" : "outline"} className="mr-2">{openCount} open</Badge>
        Issues students flagged directly from a question — quiz play, review, current affairs, or Gorkhapatra.
      </p>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && reports?.length === 0 && (
        <Card className="flex flex-col items-center gap-2 p-10 text-center text-muted-foreground">
          <Flag className="size-8" />
          <p>No reports yet.</p>
        </Card>
      )}

      <div className="space-y-3">
        {reports?.map((r) => {
          const q = r.questions as { question_en: string; question_ne: string } | null;
          const reporter = r.profiles as { first_name: string | null; last_name: string | null; email: string | null } | null;
          const reporterName = [reporter?.first_name, reporter?.last_name].filter(Boolean).join(" ") || reporter?.email?.split("@")[0] || "A student";

          return (
            <Card key={r.id} className={`p-5 ${r.status === "open" ? "border-wrong/40" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{q?.question_en ?? "(question deleted)"}</p>
                  <p className="lang-ne mt-0.5 text-sm text-muted-foreground">{q?.question_ne}</p>
                </div>
                <Badge variant={statusVariant[r.status]} className="uppercase">{r.status}</Badge>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="outline">{reasonLabel[r.reason]}</Badge>
                <span>{reporterName}</span>
                <span>·</span>
                <span>{new Date(r.created_at).toLocaleString()}</span>
              </div>

              {r.message && <p className="mt-2 rounded-lg bg-muted p-3 text-sm">{r.message}</p>}

              <div className="mt-4 flex flex-wrap gap-2">
                {q?.question_en && (
                  <Button asChild size="sm" variant="outlined">
                    <Link href={`/admin/questions?search=${encodeURIComponent(q.question_en.slice(0, 60))}`}>
                      Find in Questions
                    </Link>
                  </Button>
                )}
                {r.status !== "reviewed" && r.status === "open" && (
                  <Button size="sm" variant="outlined" onClick={() => updateStatus.mutate({ id: r.id, status: "reviewed" })} disabled={updateStatus.isPending}>
                    Mark reviewed
                  </Button>
                )}
                {r.status !== "resolved" && (
                  <Button size="sm" variant="outlined" onClick={() => updateStatus.mutate({ id: r.id, status: "resolved" })} disabled={updateStatus.isPending}>
                    Mark resolved
                  </Button>
                )}
                {r.status !== "dismissed" && (
                  <Button size="sm" variant="destructive" onClick={() => updateStatus.mutate({ id: r.id, status: "dismissed" })} disabled={updateStatus.isPending}>
                    Dismiss
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </AdminShell>
  );
}
