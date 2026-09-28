"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAdminAnalytics } from "@/lib/queries/admin/analytics";
import { cn } from "@/lib/utils";

const RANGES = [7, 30, 90] as const;

const AXIS_TICK = { fontSize: 11, fill: "var(--muted-foreground)" };
const TOOLTIP_STYLE = {
  borderRadius: 10,
  borderColor: "var(--border)",
  fontSize: 12,
  background: "var(--card)",
  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
};

function shortDay(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function fmtWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function hourLabel(h: number) {
  const suffix = h < 12 ? "am" : "pm";
  return `${h % 12 === 0 ? 12 : h % 12}${suffix}`;
}

function Tile({ label, value, sub, loading }: { label: string; value: string | number; sub?: string; loading: boolean }) {
  return (
    <Card className="p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-data text-3xl font-bold">
        {loading ? <Loader2 className="size-6 animate-spin text-muted-foreground" /> : value}
      </p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </Card>
  );
}

function ChartCard({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h3 className="font-headline text-lg font-semibold">{title}</h3>
      {hint && <p className="mb-3 text-xs text-muted-foreground">{hint}</p>}
      <div className={cn("h-64 w-full", !hint && "mt-3")}>{children}</div>
    </Card>
  );
}

export default function AdminAnalyticsPage() {
  const [days, setDays] = useState<number>(30);
  const { data, isLoading, isError } = useAdminAnalytics(days);
  const t = data?.totals;

  const daily = (data?.daily ?? []).map((d) => ({ ...d, label: shortDay(d.day) }));
  const hourly = (data?.hourly ?? []).map((h) => ({ ...h, label: hourLabel(h.hour) }));
  const topSets = (data?.top_sets ?? []).map((s) => ({
    ...s,
    short: s.title.length > 28 ? s.title.slice(0, 27) + "…" : s.title,
  }));
  const completion = t && t.quizzes > 0 ? Math.round((t.quizzes_completed / t.quizzes) * 100) : 0;

  return (
    <AdminShell title="Analytics">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Who is using the app, when they log in, and what they play. Times shown in your local timezone; the hour chart is Nepal time.
        </p>
        <div className="flex gap-1.5" role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <Button key={r} size="sm" variant={days === r ? "primary" : "outlined"} onClick={() => setDays(r)}>
              Last {r} days
            </Button>
          ))}
        </div>
      </div>

      {isError && <Card className="mb-5 p-4 text-sm text-wrong-fg">Couldn&apos;t load analytics. Check that you have staff access.</Card>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Total users" value={t?.users.toLocaleString() ?? 0} sub={`+${t?.new_users ?? 0} in last ${days} days`} loading={isLoading} />
        <Tile label="Active users" value={t?.active_users.toLocaleString() ?? 0} sub={`${t?.active_now ?? 0} active in the last 15 min`} loading={isLoading} />
        <Tile label="Quizzes started" value={t?.quizzes.toLocaleString() ?? 0} sub={`${completion}% completed`} loading={isLoading} />
        <Tile label="Average score" value={t?.avg_score != null ? `${t.avg_score}%` : "—"} sub={`${t?.logins ?? 0} logins`} loading={isLoading} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Activity over time" hint="Distinct active users and quizzes started, per day">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 6" />
              <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} minTickGap={28} />
              <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
              <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ fontWeight: 600 }} />
              <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="active_users" name="Active users" stroke="var(--color-secondary)" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="quizzes" name="Quizzes" stroke="var(--color-sindoor)" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="New signups" hint="Accounts created per day">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 6" />
              <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} minTickGap={28} />
              <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
              <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ fontWeight: 600 }} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
              <Bar dataKey="signups" name="Signups" fill="var(--color-correct)" radius={[4, 4, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="When people log in" hint="Logins by hour of day (Nepal time)">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hourly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 6" />
              <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={2} />
              <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
              <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ fontWeight: 600 }} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
              <Bar dataKey="logins" name="Logins" fill="var(--color-secondary)" radius={[4, 4, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Most played sets" hint="Quizzes started per set">
          {topSets.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No quizzes in this range.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topSets} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="4 6" />
                <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="short" tick={AXIS_TICK} axisLine={false} tickLine={false} width={150} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                  labelFormatter={(_l, p) => p?.[0]?.payload?.title ?? ""}
                  formatter={(v) => [v, "Plays"]}
                />
                <Bar dataKey="plays" name="Plays" fill="var(--color-sindoor)" radius={[0, 4, 4, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-0">
          <p className="border-b border-border p-4 text-sm font-semibold">Recent logins</p>
          <ul className="max-h-96 divide-y divide-border overflow-y-auto">
            {data?.recent_logins.length === 0 && <li className="p-4 text-sm text-muted-foreground">No logins recorded yet.</li>}
            {data?.recent_logins.map((l, i) => (
              <li key={i} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{l.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{l.email}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{fmtWhen(l.created_at)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-0">
          <p className="border-b border-border p-4 text-sm font-semibold">Recent quizzes played</p>
          <ul className="max-h-96 divide-y divide-border overflow-y-auto">
            {data?.recent_quizzes.length === 0 && <li className="p-4 text-sm text-muted-foreground">No quizzes yet.</li>}
            {data?.recent_quizzes.map((q, i) => (
              <li key={i} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{q.set_title ?? "Deleted set"}</p>
                  <p className="truncate text-xs text-muted-foreground">{q.name} · {fmtWhen(q.started_at)}</p>
                </div>
                <span className="shrink-0 font-data text-xs">
                  {q.percentage !== null ? `${Math.round(q.percentage)}%` : q.status.replace("_", " ")}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-5 p-0">
        <div className="flex items-center justify-between border-b border-border p-4">
          <p className="text-sm font-semibold">Most active users (last {days} days)</p>
          <Link href="/admin/users" className="text-sm font-medium text-secondary-fg">All users</Link>
        </div>
        <table className="w-full text-sm">
          <tbody>
            {data?.top_users.length === 0 && (
              <tr><td className="p-4 text-muted-foreground">No quiz activity in this range.</td></tr>
            )}
            {data?.top_users.map((u, i) => (
              <tr key={i} className="border-b border-border last:border-0">
                <td className="p-3 font-data text-xs text-muted-foreground">{i + 1}</td>
                <td className="p-3">
                  <p className="font-medium">{u.name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </td>
                <td className="p-3 text-right font-data">{u.quizzes} quizzes</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </AdminShell>
  );
}
