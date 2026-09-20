"use client";

import { Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAuditLog } from "@/lib/queries/admin/audit";
import { useAdminDashboardStats, useQuestionStatusBreakdown } from "@/lib/queries/admin/dashboard";
import { cn } from "@/lib/utils";

const statusLabel: Record<string, string> = {
  draft: "Draft",
  in_review: "In Review",
  published: "Published",
  retired: "Retired",
};

const statusColor: Record<string, string> = {
  draft: "bg-muted-foreground",
  in_review: "bg-flag",
  published: "bg-correct",
  retired: "bg-wrong",
};

export default function AdminDashboardPage() {
  const { data: stats, isLoading: statsLoading } = useAdminDashboardStats();
  const { data: activity, isLoading: activityLoading } = useAuditLog(8);
  const { data: breakdown, isLoading: breakdownLoading } = useQuestionStatusBreakdown();

  const cards = [
    { label: "Total Users", value: stats?.totalUsers },
    { label: "Published Sets", value: stats?.publishedSets },
    { label: "Pending Reviews", value: stats?.pendingReviews, tag: stats && stats.pendingReviews > 0 ? "Needs attention" : undefined },
    { label: "New Signups Today", value: stats?.newSignupsToday },
  ];

  return (
    <AdminShell title="System Overview">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{s.label}</p>
              {s.tag && <Badge variant="sindoor">{s.tag}</Badge>}
            </div>
            <p className="mt-2 font-data text-3xl font-bold">
              {statsLoading ? <Loader2 className="size-6 animate-spin text-muted-foreground" /> : s.value}
            </p>
          </Card>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-headline text-lg font-semibold">Recent Activity</h3>
            <a href="/admin/audit" className="text-sm font-medium text-secondary-fg">View all</a>
          </div>
          {activityLoading && (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Loading...
            </div>
          )}
          {!activityLoading && (!activity || activity.length === 0) && (
            <p className="py-6 text-center text-sm text-muted-foreground">No admin actions recorded yet.</p>
          )}
          {!activityLoading && activity && activity.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="pb-2 pr-3">Action</th>
                    <th className="pb-2 pr-3">Entity</th>
                    <th className="pb-2 pr-3">User</th>
                    <th className="pb-2">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {activity.map((a) => (
                    <tr key={a.id} className="border-b border-border last:border-0">
                      <td className="py-2.5 pr-3">{a.action}</td>
                      <td className="py-2.5 pr-3">
                        <Badge variant="outline" className="uppercase">{a.entity_type}</Badge>
                      </td>
                      <td className="py-2.5 pr-3 text-muted-foreground">
                        {a.actor ? [a.actor.first_name, a.actor.last_name].filter(Boolean).join(" ") || a.actor.email : "Unknown"}
                      </td>
                      <td className="py-2.5 text-muted-foreground">{new Date(a.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <h3 className="mb-3 font-headline text-base font-semibold">Content Pipeline Snapshot</h3>
            {breakdownLoading && (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
              </div>
            )}
            {!breakdownLoading && breakdown && (
              <div className="space-y-3 text-sm">
                {breakdown.map((b) => (
                  <div key={b.status}>
                    <div className={cn("flex justify-between", b.count > 0 && "mb-1")}>
                      <span className={cn(b.count === 0 && "text-muted-foreground")}>{statusLabel[b.status]}</span>
                      <span className={cn("font-data", b.count === 0 && "text-muted-foreground")}>{b.count}</span>
                    </div>
                    {b.count > 0 && <Progress value={b.percent} indicatorClassName={statusColor[b.status]} />}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
