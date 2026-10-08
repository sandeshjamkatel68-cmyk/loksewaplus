"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Target } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAdminMajorMinorStats, useAdminStudentFocusList, useAdminUserActivity } from "@/lib/queries/admin/analytics";

const roleVariant: Record<string, "danger" | "default" | "outline"> = {
  admin: "danger",
  reviewer: "outline",
  staff: "outline",
  student: "default",
};

const AXIS_TICK = { fontSize: 11, fill: "var(--muted-foreground)" };
const TOOLTIP_STYLE = {
  borderRadius: 10,
  borderColor: "var(--border)",
  fontSize: 12,
  background: "var(--card)",
  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
};

function resolveUserName(u: { first_name: string | null; last_name: string | null; email: string | null }) {
  const name = [u.first_name, u.last_name].filter(Boolean).join(" ");
  if (name) return name;
  if (u.email) return u.email.split("@")[0];
  return "Unnamed";
}

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function HBar({ rows, color }: { rows: { label: string; value: number }[]; color: string }) {
  if (rows.length === 0) return <p className="py-10 text-center text-sm text-muted-foreground">No answers yet.</p>;
  const data = rows.map((r) => ({ ...r, short: r.label.length > 26 ? r.label.slice(0, 25) + "…" : r.label }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="4 6" />
        <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="short" tick={AXIS_TICK} axisLine={false} tickLine={false} width={140} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          labelFormatter={(_l, p) => p?.[0]?.payload?.label ?? ""}
        />
        <Bar dataKey="value" name="Students" fill={color} radius={[0, 4, 4, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const PAGE_SIZES = [25, 50, 100];

export default function AdminStudentFocusPage() {
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(50);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  const { data: stats } = useAdminMajorMinorStats();
  const { data: pageData, isLoading, isFetching } = useAdminStudentFocusList(search, pageSize, page);
  const rows = pageData?.rows;
  const total = pageData?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const { data: activity, isLoading: activityLoading } = useAdminUserActivity(selected);
  const student = rows?.find((r) => r.id === selected);

  return (
    <AdminShell title="Student Focus">
      <p className="mb-5 text-sm text-muted-foreground">
        What students told us they&apos;re actually preparing for — picked once at onboarding, doesn&apos;t
        restrict what they can browse.
      </p>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="font-headline text-lg font-semibold">Major focus</h3>
          <p className="text-xs text-muted-foreground">
            What students picked as their main category · {stats?.total_answered ?? 0} answered
          </p>
          <div className="mt-3 h-64 w-full">
            <HBar rows={(stats?.major ?? []).map((c) => ({ label: c.name_en, value: c.count }))} color="var(--color-sindoor)" />
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-headline text-lg font-semibold">Minor focus</h3>
          <p className="text-xs text-muted-foreground">Other categories students are also preparing for</p>
          <div className="mt-3 h-64 w-full">
            <HBar rows={(stats?.minor ?? []).map((c) => ({ label: c.name_en, value: c.count }))} color="var(--color-secondary)" />
          </div>
        </Card>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          <Target className="mr-1.5 inline size-4 text-muted-foreground" />
          {total.toLocaleString()} student{total === 1 ? "" : "s"} have answered
        </p>
      </div>

      <Card className="mb-4 p-4">
        <Input
          placeholder="Name or email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
      </Card>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && rows && rows.length === 0 && (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          {search ? "No matching students." : "Nobody has answered the major/minor question yet."}
        </Card>
      )}

      {!isLoading && rows && rows.length > 0 && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <th className="p-3">Student</th>
                <th className="p-3">Major</th>
                <th className="p-3">Minor</th>
                <th className="hidden p-3 md:table-cell">Answered</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelected(r.id)}
                  className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/50"
                >
                  <td className="p-3">
                    <p className="font-medium">{resolveUserName(r)}</p>
                    <p className="text-xs text-muted-foreground">{r.email}</p>
                  </td>
                  <td className="p-3">
                    {r.major_name ? <Badge variant="default">{r.major_name}</Badge> : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="p-3">
                    {r.minor_names.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {r.minor_names.map((n) => (
                          <Badge key={n} variant="outline">{n}</Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="hidden p-3 text-muted-foreground md:table-cell">{fmtDateTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-3 text-sm">
            <label className="flex items-center gap-2 text-muted-foreground">
              Rows per page
              <select
                className="rounded-lg border border-input bg-surface px-2 py-1 font-data text-xs"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(0);
                }}
              >
                {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <div className="flex items-center gap-2">
              {isFetching && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
              <span className="text-muted-foreground">Page {page + 1} of {pageCount.toLocaleString()}</span>
              <Button variant="outlined" size="icon" aria-label="Previous page" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
                <ChevronLeft className="size-4" />
              </Button>
              <Button variant="outlined" size="icon" aria-label="Next page" disabled={page >= pageCount - 1} onClick={() => setPage((p) => p + 1)}>
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side="right">
          {student && (
            <>
              <SheetHeader>
                <SheetTitle>Student Details</SheetTitle>
              </SheetHeader>
              <div className="flex items-center gap-3">
                <Avatar className="size-14 shrink-0">
                  <AvatarFallback className="text-lg">{(student.first_name || student.email || "?").charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{resolveUserName(student)}</p>
                  <p className="truncate text-sm text-muted-foreground">{student.email}</p>
                  {student.phone && <p className="truncate font-data text-sm text-muted-foreground">{student.phone}</p>}
                </div>
                <Badge variant={roleVariant[student.role]} className="ml-auto shrink-0 uppercase">{student.role}</Badge>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase text-muted-foreground">Major focus</p>
                {student.major_name ? <Badge variant="default">{student.major_name}</Badge> : <span className="text-sm text-muted-foreground">—</span>}
              </div>
              {student.minor_names.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase text-muted-foreground">Minor focus</p>
                  <div className="flex flex-wrap gap-1">
                    {student.minor_names.map((n) => (
                      <Badge key={n} variant="outline">{n}</Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <Card className="p-3 text-center">
                  <p className="font-data text-lg font-bold">{student.xp}</p>
                  <p className="text-[11px] text-muted-foreground">XP</p>
                </Card>
                <Card className="p-3 text-center">
                  <p className="font-data text-lg font-bold capitalize">{student.status}</p>
                  <p className="text-[11px] text-muted-foreground">Status</p>
                </Card>
                <Card className="p-3 text-center">
                  <p className="font-data text-lg font-bold">{student.quizzes_taken}</p>
                  <p className="text-[11px] text-muted-foreground">Quizzes taken</p>
                </Card>
                <Card className="p-3 text-center">
                  <p className="font-data text-lg font-bold">{student.login_count}</p>
                  <p className="text-[11px] text-muted-foreground">Logins</p>
                </Card>
              </div>
              <p className="text-xs text-muted-foreground">
                Joined {fmtDateTime(student.created_at)}
                {student.last_login_at && ` · Last login ${fmtDateTime(student.last_login_at)}`}
              </p>

              <Card className="p-4">
                <p className="mb-2 text-sm font-semibold">Recent quizzes</p>
                {activityLoading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
                {activity && activity.quizzes.length === 0 && <p className="text-xs text-muted-foreground">No quizzes played yet.</p>}
                <ul className="max-h-56 space-y-2 overflow-y-auto">
                  {activity?.quizzes.map((q) => (
                    <li key={q.id} className="flex items-start justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{q.set_title ?? "Deleted set"}</p>
                        <p className="text-muted-foreground">{fmtDateTime(q.started_at)}</p>
                      </div>
                      <span className="shrink-0 font-data">
                        {q.percentage !== null ? `${Math.round(q.percentage)}%` : q.status.replace("_", " ")}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-4">
                <p className="mb-2 text-sm font-semibold">Recent logins</p>
                {activity && activity.logins.length === 0 && <p className="text-xs text-muted-foreground">No logins recorded yet.</p>}
                <ul className="max-h-40 space-y-1.5 overflow-y-auto text-xs text-muted-foreground">
                  {activity?.logins.map((l, i) => (
                    <li key={i}>{fmtDateTime(l.created_at)}</li>
                  ))}
                </ul>
              </Card>
            </>
          )}
        </SheetContent>
      </Sheet>
    </AdminShell>
  );
}
