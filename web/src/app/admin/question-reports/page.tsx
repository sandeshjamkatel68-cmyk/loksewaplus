"use client";

import { useState } from "react";
import Link from "next/link";
import { Flag, Loader2, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAdminQuestionReports, useDeleteQuestionReport, useUpdateQuestionReportStatus } from "@/lib/queries/admin/question-reports";
import { useCurrentProfile } from "@/lib/queries/profile";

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
  const deleteReport = useDeleteQuestionReport();
  const { profile } = useCurrentProfile();
  const isAdmin = profile?.role === "admin";
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const openCount = reports?.filter((r) => r.status === "open").length ?? 0;

  return (
    <AdminShell title="Question Reports">
      <p className="mb-4 text-sm text-muted-foreground">
        <Badge variant={openCount > 0 ? "danger" : "outline"} className="mr-2">{openCount} open</Badge>
        Issues students flagged directly from a question during quiz play, review, current affairs, or Gorkhapatra.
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
          const isFinal = r.status === "resolved" || r.status === "dismissed";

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

              {isFinal ? (
                r.admin_response && (
                  <p className="mt-3 rounded-lg border border-correct/30 bg-correct/5 p-3 text-sm">
                    <span className="font-semibold">Sent to {reporterName}: </span>
                    {r.admin_response}
                  </p>
                )
              ) : (
                <Textarea
                  value={drafts[r.id] ?? ""}
                  onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
                  placeholder="Optional note to the reporter: what you fixed, or why it's not an issue. Left blank sends a default thank-you message."
                  className="mt-3 min-h-16 text-sm"
                />
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {r.question_id && (
                  <Button asChild size="sm" variant="outlined">
                    <Link href={`/admin/questions/${r.question_id}/edit`}>Edit question</Link>
                  </Button>
                )}
                {r.status !== "reviewed" && r.status === "open" && (
                  <Button size="sm" variant="outlined" onClick={() => updateStatus.mutate({ id: r.id, status: "reviewed" })} disabled={updateStatus.isPending}>
                    Mark reviewed
                  </Button>
                )}
                {!isFinal && (
                  <>
                    <Button
                      size="sm"
                      variant="outlined"
                      onClick={() => updateStatus.mutate({ id: r.id, status: "resolved", adminResponse: drafts[r.id] })}
                      disabled={updateStatus.isPending}
                    >
                      Mark resolved & notify
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => updateStatus.mutate({ id: r.id, status: "dismissed", adminResponse: drafts[r.id] })}
                      disabled={updateStatus.isPending}
                    >
                      Dismiss & notify
                    </Button>
                  </>
                )}
                {isFinal && isAdmin && (
                  <Button
                    size="sm"
                    variant="outlined"
                    onClick={() => confirm("Remove this report from the queue?") && deleteReport.mutate(r.id)}
                    disabled={deleteReport.isPending}
                  >
                    <Trash2 className="size-3.5" /> Delete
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
