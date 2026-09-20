"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, MonitorSmartphone, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Result = "approved" | "denied" | "error" | null;

export function QrApproveCard({ token, email }: { token: string | null; email: string }) {
  const [submitting, setSubmitting] = useState<"approve" | "deny" | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function respond(action: "approve" | "deny") {
    if (!token) return;
    setSubmitting(action);
    const res = await fetch(`/api/qr-login/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    setSubmitting(null);
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setErrorMessage(body?.error ?? "Something went wrong.");
      setResult("error");
      return;
    }
    setResult(action === "approve" ? "approved" : "denied");
  }

  if (!token) {
    return (
      <Card className="flex flex-col items-center gap-2 p-6 text-center sm:p-8">
        <XCircle className="size-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">No sign-in code was given.</p>
      </Card>
    );
  }

  if (result === "approved") {
    return (
      <Card className="flex flex-col items-center gap-2 p-6 text-center sm:p-8">
        <CheckCircle2 className="size-8 text-correct-fg" />
        <p className="font-medium">You&apos;re signed in on your other device.</p>
      </Card>
    );
  }

  if (result === "denied") {
    return (
      <Card className="flex flex-col items-center gap-2 p-6 text-center sm:p-8">
        <XCircle className="size-8 text-muted-foreground" />
        <p className="font-medium">Sign-in denied.</p>
      </Card>
    );
  }

  if (result === "error") {
    return (
      <Card className="flex flex-col items-center gap-2 p-6 text-center sm:p-8">
        <XCircle className="size-8 text-wrong-fg" />
        <p className="font-medium">{errorMessage}</p>
        <p className="text-sm text-muted-foreground">Generate a new code on the other device and try again.</p>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col items-center gap-4 p-6 text-center sm:p-8">
      <MonitorSmartphone className="size-8 text-secondary-fg" />
      <div>
        <h1 className="font-headline text-xl font-semibold">Sign in on another device?</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Someone is trying to sign in as <span className="font-medium text-foreground">{email}</span> on another
          device. Only approve this if it&apos;s you.
        </p>
      </div>
      <div className="flex w-full gap-2.5">
        <Button variant="outlined" className="flex-1" disabled={submitting !== null} onClick={() => respond("deny")}>
          {submitting === "deny" && <Loader2 className="size-4 animate-spin" />} Deny
        </Button>
        <Button className="flex-1" disabled={submitting !== null} onClick={() => respond("approve")}>
          {submitting === "approve" && <Loader2 className="size-4 animate-spin" />} Approve
        </Button>
      </div>
    </Card>
  );
}
