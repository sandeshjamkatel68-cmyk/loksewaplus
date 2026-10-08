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
import { useAdminMajorMinorStats, useAdminStudentFocusList } from "@/lib/queries/admin/analytics";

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

  const { data: stats } = useAdminMajorMinorStats();
  const { data: pageData, isLoading, isFetching } = useAdminStudentFocusList(search, pageSize, page);
  const rows = pageData?.rows;
  const total = pageData?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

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
                <tr key={r.id} className="border-b border-border last:border-0">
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
    </AdminShell>
  );
}
