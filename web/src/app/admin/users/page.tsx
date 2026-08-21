"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminUsers, useResetUserMfa, useSuspendUser, useUpdateUserRole } from "@/lib/queries/admin/users";

const roleVariant: Record<string, "danger" | "default" | "outline"> = {
  admin: "danger",
  reviewer: "outline",
  staff: "outline",
  student: "default",
};

function resolveUserName(u: { first_name: string | null; last_name: string | null; email: string | null }) {
  const name = [u.first_name, u.last_name].filter(Boolean).join(" ");
  if (name) return name;
  if (u.email) return u.email.split("@")[0];
  return "Unnamed";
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

  const { data: users, isLoading } = useAdminUsers(search, roleFilter);
  const updateRole = useUpdateUserRole();
  const suspend = useSuspendUser();
  const resetMfa = useResetUserMfa();
  const [mfaResult, setMfaResult] = useState<string | null>(null);

  const user = users?.find((u) => u.id === selected);

  return (
    <AdminShell title="Users">
      <p className="mb-4 text-sm text-muted-foreground">{users?.length ?? 0} shown</p>

      <Card className="mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_200px_200px]">
        <Input placeholder="Name or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="student">Student</SelectItem>
            <SelectItem value="staff">Staff</SelectItem>
            <SelectItem value="reviewer">Reviewer</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outlined" onClick={() => { setSearch(""); setRoleFilter("all"); }}>Reset filters</Button>
      </Card>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading users...
        </div>
      )}

      {!isLoading && users && users.length > 0 && (
        <Card className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <th className="p-3">User</th><th className="p-3">Role</th><th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  onClick={() => { setSelected(u.id); setPendingRole(u.role); }}
                  className={`cursor-pointer border-b border-border last:border-0 hover:bg-muted/50 ${u.status === "suspended" ? "bg-wrong/5" : ""}`}
                >
                  <td className="flex items-center gap-3 p-3">
                    <Avatar className="size-8"><AvatarFallback className="text-xs">{(u.first_name || u.email || "?").charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                    <div>
                      <p className="font-medium">{resolveUserName(u)}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                  </td>
                  <td className="p-3"><Badge variant={roleVariant[u.role]} className="uppercase">{u.role}</Badge></td>
                  <td className="p-3 text-muted-foreground capitalize">{u.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
                <Avatar className="size-14"><AvatarFallback className="text-lg">{(user.first_name || user.email || "?").charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                <div>
                  <p className="font-semibold">{resolveUserName(user)}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                </div>
                <Badge variant={roleVariant[user.role]} className="ml-auto uppercase">{user.role}</Badge>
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
              </div>

              <Card className="p-4">
                <p className="mb-3 text-sm font-semibold">Admin actions</p>
                <div className="space-y-2">
                  <Select value={pendingRole} onValueChange={setPendingRole}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="student">Student</SelectItem>
                      <SelectItem value="staff">Staff</SelectItem>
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
            </>
          )}
        </SheetContent>
      </Sheet>
    </AdminShell>
  );
}
