"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { Loader2, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type Status = "loading" | "pending" | "expired" | "denied" | "approved";

const APPROVE_PATH = "/qr-approve";

function QrLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<Status>("loading");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const expiryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (expiryTimeoutRef.current) clearTimeout(expiryTimeoutRef.current);
  }, []);

  const start = useCallback(async () => {
    stopPolling();
    setStatus("loading");
    setQrDataUrl(null);

    const res = await fetch("/api/qr-login/create", { method: "POST" });
    if (!res.ok) {
      setStatus("expired");
      return;
    }
    const { token, expiresAt } = (await res.json()) as { token: string; expiresAt: string };
    tokenRef.current = token;

    const approveUrl = `${window.location.origin}${APPROVE_PATH}?token=${token}`;
    setQrDataUrl(await QRCode.toDataURL(approveUrl, { width: 260, margin: 1 }));
    setStatus("pending");

    expiryTimeoutRef.current = setTimeout(() => {
      stopPolling();
      setStatus((s) => (s === "pending" ? "expired" : s));
    }, new Date(expiresAt).getTime() - Date.now());

    pollRef.current = setInterval(async () => {
      const currentToken = tokenRef.current;
      if (!currentToken) return;
      const statusRes = await fetch(`/api/qr-login/status?token=${currentToken}`);
      const body = (await statusRes.json()) as {
        status: "pending" | "approved" | "expired" | "denied";
        access_token?: string;
        refresh_token?: string;
      };

      if (body.status === "pending") return;
      stopPolling();

      if (body.status === "approved" && body.access_token && body.refresh_token) {
        setStatus("approved");
        const supabase = createClient();
        await supabase.auth.setSession({ access_token: body.access_token, refresh_token: body.refresh_token });
        router.push(searchParams.get("redirect") || "/admin");
        router.refresh();
        return;
      }

      setStatus(body.status === "denied" ? "denied" : "expired");
    }, 1500);
  }, [router, searchParams, stopPolling]);

  useEffect(() => {
    start();
    return stopPolling;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on mount, `start` re-created is fine since it's not re-invoked here
  }, []);

  return (
    <Card className="flex flex-col items-center gap-4 p-6 text-center sm:p-8">
      <div>
        <h1 className="font-headline text-2xl font-semibold">Sign in with QR code</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Open Loksewa Plus on your phone, scan this code with your camera, then approve the sign-in there.
        </p>
      </div>

      <div className="flex size-[276px] items-center justify-center rounded-xl border border-border bg-white p-2">
        {status === "loading" && <Loader2 className="size-6 animate-spin text-muted-foreground" />}
        {status === "pending" && qrDataUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- locally generated data URL, not a remote image
          <img src={qrDataUrl} alt="QR code to sign in" className="size-full" />
        )}
        {status === "approved" && (
          <div className="flex flex-col items-center gap-2 text-correct-fg">
            <Loader2 className="size-6 animate-spin" />
            <p className="text-sm font-medium">Signed in — redirecting...</p>
          </div>
        )}
        {(status === "expired" || status === "denied") && (
          <div className="flex flex-col items-center gap-3 px-4">
            <p className="text-sm text-muted-foreground">
              {status === "expired" ? "This code has expired." : "Sign-in was denied on your phone."}
            </p>
            <Button size="sm" variant="outlined" onClick={start} type="button">
              <RefreshCw className="size-3.5" /> Get a new code
            </Button>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">Codes expire after 2 minutes and can only be used once.</p>
    </Card>
  );
}

export function QrLoginPage() {
  return (
    <Suspense>
      <QrLoginForm />
    </Suspense>
  );
}
