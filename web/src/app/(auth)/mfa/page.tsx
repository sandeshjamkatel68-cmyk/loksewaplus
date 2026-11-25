"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Copy, Loader2, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useChallengeAndVerifyMfa, useEnrollMfa, useMfaFactors, useUnenrollMfa, useVerifyMfaEnrollment } from "@/lib/queries/mfa";

function MfaPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const enrollRequired = searchParams.get("enroll") === "required";

  const { data: factors, isLoading: factorsLoading } = useMfaFactors();
  const enroll = useEnrollMfa();
  const unenroll = useUnenrollMfa();
  const verifyEnrollment = useVerifyMfaEnrollment();
  const challengeAndVerify = useChallengeAndVerifyMfa();

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const enrollStarted = useRef(false);

  const verifiedFactor = factors?.find((f) => f.status === "verified");
  const mode = factorsLoading ? "loading" : verifiedFactor ? "challenge" : "enroll";

  // A factor left "unverified" (the user started enrolling, then closed
  // the tab or navigated away before entering a code) permanently blocks
  // every future enroll() call - Supabase refuses a second TOTP factor
  // while one is still unverified, and there's no way to re-fetch that
  // old factor's secret to resume it. Self-heals by discarding any
  // stale unverified factor first, then starting fresh - otherwise a
  // user who ever abandoned this screen once would be locked out of
  // the admin panel forever with no way back in except someone deleting
  // their factor directly in the database.
  useEffect(() => {
    if (mode !== "enroll" || enrollStarted.current || factorsLoading) return;
    enrollStarted.current = true;
    const stale = factors?.find((f) => f.status !== "verified");
    (stale ? unenroll.mutateAsync(stale.id) : Promise.resolve()).then(() => enroll.mutate());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, factorsLoading]);

  async function handleVerifyEnrollment() {
    if (!enroll.data) return;
    setError(null);
    try {
      await verifyEnrollment.mutateAsync({ factorId: enroll.data.id, code });
      router.push("/app/dashboard");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function handleChallenge() {
    if (!verifiedFactor) return;
    setError(null);
    try {
      await challengeAndVerify.mutateAsync({ factorId: verifiedFactor.id, code });
      router.push("/app/dashboard");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function copySecret() {
    if (enroll.data?.totp.secret) {
      await navigator.clipboard.writeText(enroll.data.totp.secret);
    }
  }

  if (mode === "loading") {
    return (
      <Card className="flex items-center justify-center gap-2 p-10">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  if (mode === "challenge") {
    return (
      <Card className="p-6 sm:p-8">
        <h1 className="font-headline text-2xl font-semibold">Two-factor verification</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter the 6-digit code from your authenticator app to continue.
        </p>

        {error && (
          <p className="mt-4 rounded-lg border border-wrong/30 bg-wrong/5 px-3 py-2 text-sm text-wrong-fg">{error}</p>
        )}

        <div className="mt-6">
          <Input
            placeholder="123456"
            className="text-center font-data text-lg tracking-widest"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
        </div>

        <Button
          size="lg"
          className="mt-6 w-full"
          onClick={handleChallenge}
          disabled={code.length !== 6 || challengeAndVerify.isPending}
        >
          {challengeAndVerify.isPending && <Loader2 className="size-4 animate-spin" />} Verify
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="font-headline text-2xl font-semibold">Add two-factor authentication</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {enrollRequired
          ? "Your role requires two-factor authentication before you can access the admin panel."
          : "Enhance your account security by adding an extra layer of protection."}
      </p>

      {enroll.isPending && (
        <div className="mt-6 flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Setting up...
        </div>
      )}

      {enroll.isError && (
        <p className="mt-4 rounded-lg border border-wrong/30 bg-wrong/5 px-3 py-2 text-sm text-wrong-fg">
          {(enroll.error as Error).message}
        </p>
      )}

      {enroll.data && (
        <>
          <Card className="mt-6 flex flex-col items-center gap-4 p-5">
            <div className="flex size-40 items-center justify-center rounded-lg border border-border bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- Supabase returns a data: URI, not a static asset */}
              <img src={enroll.data.totp.qr_code} alt="Scan with your authenticator app" className="size-full" />
            </div>
            <div className="w-full">
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">Manual Entry Key</p>
              <div className="flex items-center gap-2">
                <Input readOnly value={enroll.data.totp.secret} className="font-data text-xs" />
                <Button aria-label="Copy" variant="outlined" size="icon" onClick={copySecret} type="button">
                  <Copy className="size-4" />
                </Button>
              </div>
            </div>
          </Card>

          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold">Enter 6-digit code</p>
            <p className="mb-3 text-sm text-muted-foreground">
              Scan the QR code above with your authenticator app, then enter the code it generates.
            </p>
            <Input
              placeholder="123456"
              className="text-center font-data text-lg tracking-widest"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </div>

          {error && (
            <p className="mt-4 rounded-lg border border-wrong/30 bg-wrong/5 px-3 py-2 text-sm text-wrong-fg">{error}</p>
          )}

          <Button
            size="lg"
            className="mt-6 w-full"
            onClick={handleVerifyEnrollment}
            disabled={code.length !== 6 || verifyEnrollment.isPending}
          >
            {verifyEnrollment.isPending && <Loader2 className="size-4 animate-spin" />} <ShieldCheck className="size-4" /> Verify and enable
          </Button>
        </>
      )}
    </Card>
  );
}

export default function MfaPage() {
  return (
    <Suspense fallback={<Card className="p-10 text-center text-sm text-muted-foreground">Loading...</Card>}>
      <MfaPageInner />
    </Suspense>
  );
}
