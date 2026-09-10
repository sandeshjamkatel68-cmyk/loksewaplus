"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Laptop, Loader2, Smartphone } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMySessions, useRevokeSession } from "@/lib/queries/devices";

function deviceLabel(userAgent: string | null) {
  if (!userAgent) return { label: "Unknown device", isMobile: false };
  const isMobile = /Android|iPhone|iPad/i.test(userAgent);
  let os = "Unknown OS";
  if (/Android/i.test(userAgent)) os = "Android";
  else if (/iPhone|iPad/i.test(userAgent)) os = "iOS";
  else if (/Windows/i.test(userAgent)) os = "Windows";
  else if (/Mac OS X/i.test(userAgent)) os = "macOS";
  else if (/Linux/i.test(userAgent)) os = "Linux";

  let browser = "Browser";
  if (/Edg\//i.test(userAgent)) browser = "Edge";
  else if (/Chrome\//i.test(userAgent)) browser = "Chrome";
  else if (/Firefox\//i.test(userAgent)) browser = "Firefox";
  else if (/Safari\//i.test(userAgent)) browser = "Safari";

  return { label: `${browser} on ${os}`, isMobile };
}

function timeAgo(iso: string | null) {
  if (!iso) return "Unknown";
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function LinkedDevicesPage() {
  const router = useRouter();
  const { data: sessions, isLoading } = useMySessions();
  const revoke = useRevokeSession();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <button type="button" onClick={() => router.back()} className="flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft className="size-4" /> Back
      </button>

      <div>
        <h1 className="font-headline text-2xl font-semibold">Linked devices</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Everywhere you&apos;re currently signed in. Log out any device that isn&apos;t you.
        </p>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading...
        </div>
      )}

      <div className="space-y-2.5">
        {sessions?.map((s) => {
          const { label, isMobile } = deviceLabel(s.user_agent);
          const Icon = isMobile ? Smartphone : Laptop;
          const confirming = confirmingId === s.id;
          return (
            <Card key={s.id} className="flex items-center gap-3 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary/10">
                <Icon className="size-5 text-secondary" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium">{label}</p>
                  {s.is_current && <Badge variant="success">This device</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">Last active {timeAgo(s.updated_at ?? s.created_at)}</p>
              </div>
              {!s.is_current && (
                confirming ? (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={revoke.isPending}
                      onClick={() => {
                        revoke.mutate(s.id);
                        setConfirmingId(null);
                      }}
                    >
                      {revoke.isPending && <Loader2 className="size-3.5 animate-spin" />} Confirm
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmingId(null)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button variant="outlined" size="sm" className="shrink-0" onClick={() => setConfirmingId(s.id)}>
                    Log out
                  </Button>
                )
              )}
            </Card>
          );
        })}
      </div>

      {!isLoading && sessions?.length === 0 && (
        <Card className="p-6 text-center text-sm text-muted-foreground">No active sessions found.</Card>
      )}
    </div>
  );
}
