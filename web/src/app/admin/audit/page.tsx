"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuditLog } from "@/lib/queries/admin/audit";

export default function AuditLogPage() {
  const { data: logs, isLoading } = useAuditLog();
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <AdminShell title="Audit Log">
      <p className="mb-4 text-sm text-muted-foreground">{logs?.length ?? 0} records shown</p>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      {!isLoading && logs && logs.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          No admin actions recorded yet. Take an action (publish a question, change a role) and it
          will show up here.
        </Card>
      )}

      <div className="space-y-2">
        {logs?.map((l) => {
          const isOpen = expanded === l.id;
          const hasDiff = l.before || l.after;
          return (
            <Card key={l.id} className={isOpen ? "border-l-4 border-l-secondary p-0" : "p-0"}>
              <button
                onClick={() => setExpanded(isOpen ? null : l.id)}
                className="flex w-full flex-wrap items-center gap-3 p-4 text-left"
              >
                <span className="font-data text-xs text-muted-foreground">
                  {new Date(l.created_at).toLocaleString()}
                </span>
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  {l.actor ? [l.actor.first_name, l.actor.last_name].filter(Boolean).join(" ") || l.actor.email : "Unknown"}
                  {l.actor && <Badge variant={l.actor.role === "admin" ? "sindoor" : "outline"} className="uppercase">{l.actor.role}</Badge>}
                </span>
                <span className="flex-1 text-sm text-muted-foreground">{l.action}</span>
                <Badge variant="outline" className="uppercase">{l.entity_type}</Badge>
                {hasDiff ? (isOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />) : null}
              </button>

              {isOpen && hasDiff && (
                <div className="border-t border-border p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {l.before !== null && (
                      <Card className="border-wrong/30 bg-wrong/5 p-3">
                        <p className="mb-1 text-xs font-semibold text-wrong-fg">BEFORE</p>
                        <pre className="overflow-x-auto font-data text-xs">{JSON.stringify(l.before, null, 2)}</pre>
                      </Card>
                    )}
                    {l.after !== null && (
                      <Card className="border-correct/30 bg-correct/5 p-3">
                        <p className="mb-1 text-xs font-semibold text-correct-fg">AFTER</p>
                        <pre className="overflow-x-auto font-data text-xs">{JSON.stringify(l.after, null, 2)}</pre>
                      </Card>
                    )}
                  </div>
                  {l.comment && (
                    <Card className="mt-3 p-3 text-sm">
                      <p className="text-xs font-semibold text-muted-foreground">COMMENT</p>
                      <p className="mt-1">&quot;{l.comment}&quot;</p>
                    </Card>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </AdminShell>
  );
}
