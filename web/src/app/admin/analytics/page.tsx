"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Loader2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAdminInsights, useAdminMajorMinorStats, type Insights } from "@/lib/queries/admin/analytics";
import { cn } from "@/lib/utils";

const PRESETS = [7, 30, 90] as const;

const AXIS_TICK = { fontSize: 11, fill: "var(--muted-foreground)" };
const TOOLTIP_STYLE = {
  borderRadius: 10,
  borderColor: "var(--border)",
  fontSize: 12,
  background: "var(--card)",
  boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
};
const GRID = { vertical: false, stroke: "var(--border)", strokeDasharray: "4 6" } as const;

function isoDay(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDay(d);
}

function shortDay(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function fmtWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function hourLabel(h: number) {
  return `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "am" : "pm"}`;
}

function pct(n: number, d: number) {
  return d > 0 ? Math.round((n / d) * 100) : 0;
}

function csvCell(v: unknown) {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function Delta({ cur, prev, points }: { cur: number | null; prev: number | null; points?: boolean }) {
  if (cur === null || prev === null) return null;
  const diff = cur - prev;
  if (points) {
    if (diff === 0) return <span className="text-muted-foreground">no change</span>;
    return (
      <span className={diff > 0 ? "text-correct-fg" : "text-wrong-fg"}>
        {diff > 0 ? "▲" : "▼"} {Math.abs(Math.round(diff * 10) / 10)} pts
      </span>
    );
  }
  if (prev === 0) return cur > 0 ? <span className="text-correct-fg">▲ new</span> : <span className="text-muted-foreground">no change</span>;
  const change = Math.round((diff / prev) * 100);
  if (change === 0) return <span className="text-muted-foreground">no change</span>;
  return (
    <span className={change > 0 ? "text-correct-fg" : "text-wrong-fg"}>
      {change > 0 ? "▲" : "▼"} {Math.abs(change) > 500 ? "500%+" : `${Math.abs(change)}%`}
    </span>
  );
}

function Tile({
  label,
  value,
  children,
  loading,
}: {
  label: string;
  value: string | number;
  children?: React.ReactNode;
  loading: boolean;
}) {
  return (
    <Card className="p-4 sm:p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1.5 font-data text-2xl font-bold sm:text-3xl">
        {loading ? <Loader2 className="size-6 animate-spin text-muted-foreground" /> : value}
      </p>
      {children && <p className="mt-1 text-xs">{children}</p>}
    </Card>
  );
}

function ChartCard({ title, hint, children, className }: { title: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={cn("p-5", className)}>
      <h3 className="font-headline text-lg font-semibold">{title}</h3>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-3 h-64 w-full">{children}</div>
    </Card>
  );
}

function HBar({ rows, color }: { rows: { label: string; value: number }[]; color: string }) {
  if (rows.length === 0) return <p className="py-10 text-center text-sm text-muted-foreground">No data in this range.</p>;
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
        <Bar dataKey="value" name="Count" fill={color} radius={[0, 4, 4, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function ListCard({ title, empty, children, action }: { title: string; empty?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <Card className="p-0">
      <div className="flex items-center justify-between gap-2 border-b border-border p-4">
        <p className="text-sm font-semibold">{title}</p>
        {action}
      </div>
      {empty ? <p className="p-4 text-sm text-muted-foreground">{empty}</p> : children}
    </Card>
  );
}

export default function AdminAnalyticsPage() {
  const [preset, setPreset] = useState<number | "custom">(30);
  const [customFrom, setCustomFrom] = useState(daysAgo(29));
  const [customTo, setCustomTo] = useState(daysAgo(0));

  const from = preset === "custom" ? customFrom : daysAgo(preset - 1);
  const to = preset === "custom" ? customTo : daysAgo(0);
  const { data, isLoading, isError, isFetching } = useAdminInsights(from, to);
  const { data: majorMinor } = useAdminMajorMinorStats();
  const t = data?.totals;
  const days = data?.range.days ?? 0;

  const daily = (data?.daily ?? []).map((d) => ({
    ...d,
    label: shortDay(d.day),
    new_users: Math.max(0, d.active_users - d.returning_users),
  }));
  const hourly = (data?.hourly ?? []).map((h) => ({ ...h, label: hourLabel(h.hour) }));
  const completion = t ? pct(t.completed, t.quizzes) : 0;
  const stickiness = t && t.mau_30 > 0 ? Math.round((t.dau_30 / t.mau_30) * 1000) / 10 : 0;

  function exportAtRisk() {
    if (!data) return;
    const lines = [["Name", "Email", "Last active", "Quizzes played"].join(",")].concat(
      data.at_risk.users.map((u) => [u.name, u.email, u.last_active, u.quizzes].map(csvCell).join(",")),
    );
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "at-risk-users.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell title="Analytics">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-xl text-sm text-muted-foreground">
          Who uses the app, when, and what they play. Days are Nepal time. Every number is compared with the previous period of the same length.
          {isFetching && <Loader2 className="ml-2 inline size-3.5 animate-spin" />}
        </p>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Date range">
          {PRESETS.map((r) => (
            <Button key={r} size="sm" variant={preset === r ? "primary" : "outlined"} onClick={() => setPreset(r)}>
              {r} days
            </Button>
          ))}
          <Button size="sm" variant={preset === "custom" ? "primary" : "outlined"} onClick={() => setPreset("custom")}>
            Custom
          </Button>
          {preset === "custom" && (
            <>
              <Input type="date" className="h-9 w-40" value={customFrom} max={customTo} onChange={(e) => e.target.value && setCustomFrom(e.target.value)} />
              <span className="text-muted-foreground">to</span>
              <Input type="date" className="h-9 w-40" value={customTo} min={customFrom} max={daysAgo(0)} onChange={(e) => e.target.value && setCustomTo(e.target.value)} />
            </>
          )}
        </div>
      </div>

      {isError && <Card className="mb-5 p-4 text-sm text-wrong-fg">Couldn&apos;t load analytics. Check that you have staff access.</Card>}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
        <Tile label="Active users" value={t?.active_users.toLocaleString() ?? 0} loading={isLoading}>
          {t && <Delta cur={t.active_users} prev={t.active_users_prev} />}
        </Tile>
        <Tile label="New signups" value={t?.new_users.toLocaleString() ?? 0} loading={isLoading}>
          {t && <Delta cur={t.new_users} prev={t.new_users_prev} />}
        </Tile>
        <Tile label="Quizzes started" value={t?.quizzes.toLocaleString() ?? 0} loading={isLoading}>
          {t && <Delta cur={t.quizzes} prev={t.quizzes_prev} />}
        </Tile>
        <Tile label="Quizzes finished" value={t?.completed.toLocaleString() ?? 0} loading={isLoading}>
          {t && (
            <>
              <Delta cur={t.completed} prev={t.completed_prev} /> <span className="text-muted-foreground">· {completion}% finish</span>
            </>
          )}
        </Tile>
        <Tile label="Average score" value={t?.avg_score != null ? `${t.avg_score}%` : "—"} loading={isLoading}>
          {t && <Delta cur={t.avg_score} prev={t.avg_score_prev} points />}
        </Tile>
        <Tile label="Online now" value={t?.online_now ?? 0} loading={isLoading}>
          <span className="text-muted-foreground">last 30 min · {t?.users.toLocaleString() ?? 0} total users</span>
        </Tile>
      </div>

      <Tabs defaultValue="overview" className="mt-6">
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="growth">Retention &amp; funnel</TabsTrigger>
          <TabsTrigger value="content">Content health</TabsTrigger>
          <TabsTrigger value="users">Users &amp; activity</TabsTrigger>
        </TabsList>

        {/* ───────── Overview ───────── */}
        <TabsContent value="overview" className="mt-5 space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title="Activity over time" hint="Users active and quizzes started, per day">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid {...GRID} />
                  <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} minTickGap={28} />
                  <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ fontWeight: 600 }} />
                  <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="active_users" name="Active users" stroke="var(--color-secondary)" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                  <Line type="monotone" dataKey="quizzes" name="Quizzes started" stroke="var(--color-tertiary)" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="New vs returning users" hint="Who was active each day: first-day users vs people who came back">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid {...GRID} />
                  <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} minTickGap={28} />
                  <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ fontWeight: 600 }} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
                  <Legend iconType="square" wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="returning_users" name="Returning" stackId="u" fill="var(--color-secondary)" maxBarSize={22} />
                  <Bar dataKey="new_users" name="New" stackId="u" fill="var(--color-correct)" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="When people log in" hint="Logins by hour of day (Nepal time)">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid {...GRID} />
                  <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={2} />
                  <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ fontWeight: 600 }} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
                  <Bar dataKey="logins" name="Logins" fill="var(--color-secondary)" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Devices" hint="Distinct users by platform, from login user agents (recorded from the rollout onward)">
              <HBar rows={(data?.platforms ?? []).map((p) => ({ label: p.platform, value: p.users }))} color="var(--color-sindoor)" />
            </ChartCard>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <ListCard title="Playing right now" empty={data && data.playing_now.length === 0 ? "Nobody has a quiz in progress." : undefined}>
              <ul className="max-h-72 divide-y divide-border overflow-y-auto">
                {data?.playing_now.map((p, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{p.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{p.set_title ?? "Deleted set"}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">{fmtWhen(p.updated_at)}</span>
                  </li>
                ))}
              </ul>
            </ListCard>

            <ListCard title="Browsers" empty={data && data.browsers.length === 0 ? "No login data yet." : undefined}>
              <div className="p-4">
                {data?.browsers.map((b) => {
                  const total = data.browsers.reduce((s, x) => s + x.users, 0);
                  return (
                    <div key={b.browser} className="mb-2.5 last:mb-0">
                      <div className="mb-1 flex justify-between text-xs">
                        <span>{b.browser}</span>
                        <span className="font-data text-muted-foreground">{b.users} · {pct(b.users, total)}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted">
                        <div className="h-full rounded-full bg-secondary" style={{ width: `${pct(b.users, total)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </ListCard>
          </div>
        </TabsContent>

        {/* ───────── Retention & funnel ───────── */}
        <TabsContent value="growth" className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Tile label="Avg daily active (30d)" value={t?.dau_30 ?? 0} loading={isLoading} />
            <Tile label="Monthly active (30d)" value={t?.mau_30.toLocaleString() ?? 0} loading={isLoading} />
            <Tile label="Stickiness (DAU ÷ MAU)" value={`${stickiness}%`} loading={isLoading}>
              <span className="text-muted-foreground">above 20% is healthy for an exam-prep app</span>
            </Tile>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-5">
              <h3 className="font-headline text-lg font-semibold">Signup funnel</h3>
              <p className="mb-4 text-xs text-muted-foreground">Users who signed up in this range, and how far they got</p>
              {data && (
                <ul className="space-y-3">
                  {[
                    { label: "Signed up", n: data.funnel.signed_up },
                    { label: "Started a quiz", n: data.funnel.started_quiz },
                    { label: "Finished a quiz", n: data.funnel.completed_quiz },
                    { label: "Came back another day", n: data.funnel.came_back },
                  ].map((step, i, arr) => {
                    const top = arr[0].n;
                    const prev = i > 0 ? arr[i - 1].n : step.n;
                    return (
                      <li key={step.label}>
                        <div className="mb-1 flex items-baseline justify-between text-sm">
                          <span className="font-medium">{step.label}</span>
                          <span className="font-data text-xs text-muted-foreground">
                            {step.n.toLocaleString()} · {pct(step.n, top)}%
                            {i > 0 && prev > 0 && <span className="text-wrong-fg"> (−{pct(prev - step.n, prev)}% from previous step)</span>}
                          </span>
                        </div>
                        <div className="h-3 rounded-full bg-muted">
                          <div className="h-full rounded-full bg-secondary" style={{ width: `${pct(step.n, top)}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card className="p-5">
              <h3 className="font-headline text-lg font-semibold">Retention by signup week</h3>
              <p className="mb-3 text-xs text-muted-foreground">
                Share of each week&apos;s new users who came back within 1, 7 and 30 days. Blank = too recent to measure.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase text-muted-foreground">
                      <th className="py-2 pr-3">Week of</th><th className="pr-3">Users</th>
                      <th className="px-1 text-center">Day 1</th><th className="px-1 text-center">Day 7</th><th className="px-1 text-center">Day 30</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.cohorts.map((c) => (
                      <tr key={c.week} className="border-t border-border">
                        <td className="py-2 pr-3 font-data text-xs">{shortDay(c.week)}</td>
                        <td className="pr-3 font-data text-xs">{c.size}</td>
                        {([[c.d1_r, c.d1_n], [c.d7_r, c.d7_n], [c.d30_r, c.d30_n]] as const).map(([r, n], i) => {
                          const v = pct(r, n);
                          return (
                            <td key={i} className="p-1">
                              {n > 0 ? (
                                <div
                                  className="rounded-md py-1.5 text-center font-data text-xs font-semibold"
                                  style={{ background: `color-mix(in srgb, var(--color-secondary) ${Math.min(100, v * 1.4)}%, transparent)` }}
                                  title={`${r} of ${n} users`}
                                >
                                  {v}%
                                </div>
                              ) : (
                                <div className="py-1.5 text-center text-xs text-muted-foreground">–</div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <ListCard
            title={`At-risk users${data ? ` (${data.at_risk.count})` : ""}`}
            empty={data && data.at_risk.users.length === 0 ? "No lapsed users right now." : undefined}
            action={
              <Button size="sm" variant="outlined" onClick={exportAtRisk} disabled={!data || data.at_risk.users.length === 0}>
                <Download className="size-3.5" /> Export
              </Button>
            }
          >
            <p className="border-b border-border px-4 py-2 text-xs text-muted-foreground">
              Students who played at least one quiz but haven&apos;t been active in the last 7–60 days. Good targets for a reminder.
            </p>
            <table className="w-full text-sm">
              <tbody>
                {data?.at_risk.users.map((u) => (
                  <tr key={u.id} className="border-b border-border last:border-0">
                    <td className="p-3">
                      <p className="font-medium">{u.name}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="p-3 text-right text-xs text-muted-foreground">last active {shortDay(u.last_active)}</td>
                    <td className="p-3 text-right font-data text-xs">{u.quizzes} quizzes</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ListCard>
        </TabsContent>

        {/* ───────── Content health ───────── */}
        <TabsContent value="content" className="mt-5 space-y-5">
          <QuestionTable
            title="Hardest questions"
            hint="Lowest correct rate (finished attempts, at least 5 answers). Open one to check the answer key."
            rows={data?.hard_questions}
          />
          <QuestionTable
            title="Most skipped questions"
            hint="Questions students leave blank most often."
            rows={data?.skipped_questions}
            skipFirst
          />

          <ListCard title="Set health" empty={data && data.set_health.length === 0 ? "Not enough plays in this range (needs 3+ per set)." : undefined}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="p-3">Set</th><th className="p-3 text-right">Plays</th><th className="p-3 text-right">Finished</th>
                    <th className="p-3 text-right">Avg score</th><th className="hidden p-3 text-right sm:table-cell">Avg time</th>
                    <th className="hidden p-3 text-right md:table-cell">Answered before quitting</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.set_health.map((s) => (
                    <tr key={s.id} className="border-b border-border last:border-0">
                      <td className="max-w-[280px] truncate p-3 font-medium">
                        <Link href={`/admin/sets/${s.id}`} className="hover:underline">{s.title}</Link>
                      </td>
                      <td className="p-3 text-right font-data">{s.plays}</td>
                      <td className={cn("p-3 text-right font-data", s.completion_pct < 40 && "text-wrong-fg")}>{s.completion_pct}%</td>
                      <td className="p-3 text-right font-data">{s.avg_score ?? "—"}{s.avg_score !== null && "%"}</td>
                      <td className="hidden p-3 text-right font-data sm:table-cell">{s.avg_minutes ? `${s.avg_minutes}m` : "—"}</td>
                      <td className="hidden p-3 text-right font-data md:table-cell">{s.avg_answered_before_quit ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ListCard>

          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title="Plays by exam category">
              <HBar rows={(data?.by_category ?? []).map((c) => ({ label: c.name, value: c.plays }))} color="var(--color-sindoor)" />
            </ChartCard>
            <ChartCard title="Plays by subject">
              <HBar rows={(data?.by_subject ?? []).map((c) => ({ label: c.name, value: c.plays }))} color="var(--color-secondary)" />
            </ChartCard>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard
              title="Major focus"
              hint={`What students picked as their main category · ${majorMinor?.total_answered ?? 0} answered`}
            >
              <HBar
                rows={(majorMinor?.major ?? []).map((c) => ({ label: c.name_en, value: c.count }))}
                color="var(--color-sindoor)"
              />
            </ChartCard>
            <ChartCard title="Minor focus" hint="Other categories students are also preparing for">
              <HBar
                rows={(majorMinor?.minor ?? []).map((c) => ({ label: c.name_en, value: c.count }))}
                color="var(--color-secondary)"
              />
            </ChartCard>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <ListCard
              title={`Never played sets${data ? ` (${data.never_played.count})` : ""}`}
              empty={data && data.never_played.sets.length === 0 ? "Every published set has been played." : undefined}
            >
              <ul className="divide-y divide-border">
                {data?.never_played.sets.map((s, i) => (
                  <li key={i} className="flex justify-between gap-3 px-4 py-2 text-sm">
                    <span className="truncate">{s.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{s.subject}</span>
                  </li>
                ))}
              </ul>
            </ListCard>

            <ListCard title="Feature usage">
              <div className="grid grid-cols-2 gap-px bg-border">
                {data &&
                  [
                    { label: "Typing tests", value: data.features.typing_tests, sub: `${data.features.typing_users} users` },
                    { label: "Bookmarks added", value: data.features.bookmarks, sub: `${data.features.bookmark_users} users` },
                    { label: "Community questions", value: data.features.community_questions, sub: "asked" },
                    { label: "Community answers", value: data.features.community_answers, sub: "posted" },
                  ].map((f) => (
                    <div key={f.label} className="bg-card p-4">
                      <p className="text-xs text-muted-foreground">{f.label}</p>
                      <p className="font-data text-2xl font-bold">{f.value}</p>
                      <p className="text-xs text-muted-foreground">{f.sub}</p>
                    </div>
                  ))}
              </div>
            </ListCard>
          </div>
        </TabsContent>

        {/* ───────── Users & activity ───────── */}
        <TabsContent value="users" className="mt-5 space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <ListCard title="Recent logins" empty={data && data.recent_logins.length === 0 ? "No logins recorded yet." : undefined}>
              <ul className="max-h-96 divide-y divide-border overflow-y-auto">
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
            </ListCard>

            <ListCard title="Recent quizzes played" empty={data && data.recent_quizzes.length === 0 ? "No quizzes yet." : undefined}>
              <ul className="max-h-96 divide-y divide-border overflow-y-auto">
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
            </ListCard>
          </div>

          <ListCard
            title={`Most active users (${days} days)`}
            empty={data && data.top_users.length === 0 ? "No quiz activity in this range." : undefined}
            action={<Link href="/admin/users" className="text-sm font-medium text-secondary-fg">All users</Link>}
          >
            <table className="w-full text-sm">
              <tbody>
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
          </ListCard>
        </TabsContent>
      </Tabs>
    </AdminShell>
  );
}

function QuestionTable({
  title,
  hint,
  rows,
  skipFirst,
}: {
  title: string;
  hint: string;
  rows: Insights["hard_questions"] | undefined;
  skipFirst?: boolean;
}) {
  return (
    <ListCard title={title} empty={rows && rows.length === 0 ? "Not enough answers in this range yet." : undefined}>
      <p className="border-b border-border px-4 py-2 text-xs text-muted-foreground">{hint}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
              <th className="p-3">Question</th>
              <th className="p-3 text-right">{skipFirst ? "Skipped" : "Correct"}</th>
              <th className="p-3 text-right">{skipFirst ? "Correct" : "Skipped"}</th>
              <th className="hidden p-3 text-right sm:table-cell">Answers</th>
            </tr>
          </thead>
          <tbody>
            {rows?.map((q) => (
              <tr key={q.id} className="border-b border-border last:border-0">
                <td className="max-w-[420px] p-3">
                  <Link href={`/admin/questions/${q.id}/edit`} className="line-clamp-2 whitespace-pre-line hover:underline">
                    {q.text}
                  </Link>
                </td>
                <td className={cn("p-3 text-right font-data", !skipFirst && q.correct_pct < 25 && "text-wrong-fg")}>
                  {skipFirst ? q.skip_pct : q.correct_pct}%
                </td>
                <td className="p-3 text-right font-data text-muted-foreground">{skipFirst ? q.correct_pct : q.skip_pct}%</td>
                <td className="hidden p-3 text-right font-data text-muted-foreground sm:table-cell">{q.n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ListCard>
  );
}
