"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Download, Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useResetUserMfa, useSuspendUser, useUpdateUserRole } from "@/lib/queries/admin/users";
import { fetchAllAdminUsers, useAdminUserActivity, useAdminUsersPage } from "@/lib/queries/admin/analytics";
import { roleLabel } from "@/lib/role-labels";
import { useCurrentProfile } from "@/lib/queries/profile";

const roleVariant: Record<string, "danger" | "default" | "outline"> = {
  admin: "danger",
  reviewer: "outline",
  staff: "outline",
  student: "default",
};

const PAGE_SIZES = [25, 50, 100, 200, 500];

function resolveUserName(u: { first_name: string | null; last_name: string | null; email: string | null }) {
  const name = [u.first_name, u.last_name].filter(Boolean).join(" ");
  if (name) return name;
  if (u.email) return u.email.split("@")[0];
  return "Unnamed";
}

function fmtDateTime(iso: string | null) {
  if (!iso) return "Never";
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function timeAgo(iso: string | null) {
  if (!iso) return "Never";
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function csvCell(v: unknown) {
  const str = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export default function AdminUsersPage() {
  return (
    <Suspense>
      <AdminUsersPageInner />
    </Suspense>
  );
}

function AdminUsersPageInner() {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [pendingRole, setPendingRole] = useState<string | undefined>();
  const [pageSize, setPageSize] = useState(50);
  const { profile } = useCurrentProfile();
  const isAdmin = profile?.role === "admin";
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState(false);

  const { data: pageData, isLoading, isFetching } = useAdminUsersPage(search, roleFilter, pageSize, page);
  const users = pageData?.rows;
  const total = pageData?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const { data: activity, isLoading: activityLoading } = useAdminUserActivity(selected);
  const updateRole = useUpdateUserRole();
  const suspend = useSuspendUser();
  const resetMfa = useResetUserMfa();
  const [mfaResult, setMfaResult] = useState<string | null>(null);

  const user = users?.find((u) => u.id === selected);

  async function exportCsv() {
    setExporting(true);
    try {
      const all = await fetchAllAdminUsers(search, roleFilter);
      const header = ["Name", "Email", "Phone", "Role", "Status", "XP", "Joined", "Last login", "Logins", "Quizzes taken", "Last quiz"];
      const lines = [header.join(",")].concat(
        all.map((u) =>
          [resolveUserName(u), u.email, u.phone, u.role, u.status, u.xp, u.created_at, u.last_login_at, u.login_count, u.quizzes_taken, u.last_quiz_at]
            .map(csvCell)
            .join(","),
        ),
      );
      const blob = new Blob([lines.join("\n")], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "users.csv";
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  return (
    <AdminShell title="Users">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {total.toLocaleString()} user{total === 1 ? "" : "s"} match
          {users && users.length > 0 &&
            ` · showing ${(page * pageSize + 1).toLocaleString()}–${(page * pageSize + users.length).toLocaleString()}`}
        </p>
        {isAdmin && (
          <Button variant="outlined" size="sm" disabled={exporting || total === 0} onClick={exportCsv}>
            {exporting ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />} Export all as CSV
          </Button>
        )}
      </div>

      <Card className="mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_200px_200px]">
        <Input
          placeholder="Name, email, or phone..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
        <Select
          value={roleFilter}
          onValueChange={(v) => {
            setRoleFilter(v);
            setPage(0);
          }}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="student">Student</SelectItem>
            <SelectItem value="staff">Co-admin</SelectItem>
            <SelectItem value="reviewer">Reviewer</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outlined"
          onClick={() => {
            setSearch("");
            setRoleFilter("all");
            setPage(0);
          }}
        >
          Reset filters
        </Button>
      </Card>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading users...
        </div>
      )}

      {!isLoading && users && users.length === 0 && (
        <Card className="p-8 text-center text-sm text-muted-foreground">No users match these filters.</Card>
      )}

      {!isLoading && users && users.length > 0 && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <th className="p-3">User</th>
                <th className="hidden p-3 lg:table-cell">Phone</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="hidden p-3 md:table-cell">Joined</th>
                <th className="p-3">Last login</th>
                <th className="hidden p-3 text-right sm:table-cell">Quizzes</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  onClick={() => {
                    setSelected(u.id);
                    setPendingRole(u.role);
                  }}
                  className={`cursor-pointer border-b border-border last:border-0 hover:bg-muted/50 ${u.status === "suspended" ? "bg-wrong/5" : ""}`}
                >
                  <td className="flex items-center gap-3 p-3">
                    <Avatar className="size-8"><AvatarFallback className="text-xs">{(u.first_name || u.email || "?").charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                    <div>
                      <p className="font-medium">{resolveUserName(u)}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                  </td>
                  <td className="hidden p-3 font-data text-muted-foreground lg:table-cell">{u.phone || "-"}</td>
                  <td className="p-3"><Badge variant={roleVariant[u.role]} className="uppercase">{roleLabel(u.role)}</Badge></td>
                  <td className="p-3 capitalize text-muted-foreground">{u.status}</td>
                  <td className="hidden p-3 text-muted-foreground md:table-cell">{timeAgo(u.created_at)}</td>
                  <td className="p-3 text-muted-foreground" title={fmtDateTime(u.last_login_at)}>{timeAgo(u.last_login_at)}</td>
                  <td className="hidden p-3 text-right font-data sm:table-cell">{u.quizzes_taken}</td>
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
              <Button variant="outlined" size="sm" disabled={page === 0} onClick={() => setPage(0)}>First</Button>
              <Button variant="outlined" size="icon" aria-label="Previous page" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
                <ChevronLeft className="size-4" />
              </Button>
              <Button variant="outlined" size="icon" aria-label="Next page" disabled={page >= pageCount - 1} onClick={() => setPage((p) => p + 1)}>
                <ChevronRight className="size-4" />
              </Button>
              <Button variant="outlined" size="sm" disabled={page >= pageCount - 1} onClick={() => setPage(pageCount - 1)}>Last</Button>
            </div>
          </div>
        </Card>
      )}

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side="right">
          {user && (
            <>
              <SheetHeader>
                <SheetTitle>User Profile</SheetTitle>
              </SheetHeader>
              <div className="flex items-center gap-3">
                <Avatar className="size-14 shrink-0"><AvatarFallback className="text-lg">{(user.first_name || user.email || "?").charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{resolveUserName(user)}</p>
                  <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                  {user.phone && <p className="truncate font-data text-sm text-muted-foreground">{user.phone}</p>}
                </div>
                <Badge variant={roleVariant[user.role]} className="ml-auto shrink-0 uppercase">{roleLabel(user.role)}</Badge>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Card className="p-3 text-center">
                  <p className="font-data text-lg font-bold">{user.xp}</p>
                  <p className="text-[11px] text-muted-foreground">XP</p>
                </Card>
                <Card className="p-3 text-center">
                  <p className="font-data text-lg font-bold capitalize">{user.status}</p>
                  <p className="text-[11px] text-muted-foreground">Status</p>
                </Card>
                <Card className="p-3 text-center">
                  <p className="font-data text-lg font-bold">{user.quizzes_taken}</p>
                  <p className="text-[11px] text-muted-foreground">Quizzes taken</p>
                </Card>
                <Card className="p-3 text-center">
                  <p className="font-data text-lg font-bold">{user.login_count}</p>
                  <p className="text-[11px] text-muted-foreground">Logins</p>
                </Card>
              </div>
              <p className="text-xs text-muted-foreground">
                Joined {fmtDateTime(user.created_at)} · Last login {fmtDateTime(user.last_login_at)}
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

              {isAdmin && (
              <Card className="p-4">
                <p className="mb-3 text-sm font-semibold">Admin actions</p>
                <div className="space-y-2">
                  <Select value={pendingRole} onValueChange={setPendingRole}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="student">Student</SelectItem>
                      <SelectItem value="staff">Co-admin</SelectItem>
                      <SelectItem value="reviewer">Reviewer</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    className="w-full"
                    disabled={!pendingRole || pendingRole === user.role || updateRole.isPending}
                    onClick={() =>
                      pendingRole &&
                      updateRole.mutate({ userId: user.id, role: pendingRole, previousRole: user.role })
                    }
                  >
                    {updateRole.isPending && <Loader2 className="size-4 animate-spin" />} Save role
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="w-full"
                    disabled={suspend.isPending}
                    onClick={() => suspend.mutate({ userId: user.id, suspend: user.status !== "suspended" })}
                  >
                    {user.status === "suspended" ? "Reactivate" : "Suspend"}
                  </Button>
                  <Button
                    variant="outlined"
                    size="sm"
                    className="w-full"
                    disabled={resetMfa.isPending}
                    onClick={async () => {
                      setMfaResult(null);
                      try {
                        const result = await resetMfa.mutateAsync(user.id);
                        setMfaResult(
                          result.deletedCount > 0
                            ? `Removed ${result.deletedCount} MFA factor(s). They'll be prompted to re-enroll.`
                            : result.message ?? "No MFA factors to reset.",
                        );
                      } catch (e) {
                        setMfaResult((e as Error).message);
                      }
                    }}
                  >
                    {resetMfa.isPending && <Loader2 className="size-4 animate-spin" />} Reset MFA
                  </Button>
                  {mfaResult && <p className="text-xs text-muted-foreground">{mfaResult}</p>}
                </div>
              </Card>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>
    </AdminShell>
  );
}
