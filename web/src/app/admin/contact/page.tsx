"use client";

import { Loader2, Mail } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminContactMessages, useUpdateContactMessageStatus } from "@/lib/queries/admin/contact";

const statusVariant: Record<string, "default" | "success" | "outline"> = {
  new: "default",
  read: "outline",
  archived: "outline",
};

export default function AdminContactPage() {
  const { data: messages, isLoading } = useAdminContactMessages();
  const updateStatus = useUpdateContactMessageStatus();

  return (
    <AdminShell title="Contact Messages">
      {isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading messages...
        </div>
      )}

      {!isLoading && messages?.length === 0 && (
        <Card className="flex flex-col items-center gap-2 p-10 text-center text-muted-foreground">
          <Mail className="size-8" />
          <p>No messages yet.</p>
        </Card>
      )}

      <div className="space-y-3">
        {messages?.map((m) => (
          <Card key={m.id} className={`p-5 ${m.status === "new" ? "border-secondary/40" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{m.name}</p>
                <a href={`mailto:${m.email}`} className="text-sm text-secondary-fg underline">
                  {m.email}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={statusVariant[m.status]} className="uppercase">{m.status}</Badge>
                <span className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString()}</span>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm text-slate">{m.message}</p>
            <div className="mt-4 flex gap-2">
              {m.status !== "read" && (
                <Button
                  size="sm"
                  variant="outlined"
                  onClick={() => updateStatus.mutate({ id: m.id, status: "read" })}
                  disabled={updateStatus.isPending}
                >
                  Mark read
                </Button>
              )}
              {m.status !== "archived" && (
                <Button
                  size="sm"
                  variant="outlined"
                  onClick={() => updateStatus.mutate({ id: m.id, status: "archived" })}
                  disabled={updateStatus.isPending}
                >
                  Archive
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </AdminShell>
  );
}
