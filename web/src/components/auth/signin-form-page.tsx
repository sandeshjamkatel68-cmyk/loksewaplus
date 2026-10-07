"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { GoogleIcon } from "@/components/auth/oauth-icons";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { startOAuth } from "@/lib/supabase/oauth";
import { signInSchema, type SignInInput } from "@/lib/schemas/auth";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);

  // An already-authenticated user reopening the native app (which
  // enters directly on this page — see capacitor.config.ts) or hitting
  // this URL on the web is normally bounced to the dashboard
  // server-side, before this page ever renders — see the isAuthPage
  // check in lib/supabase/middleware.ts. That never runs, though, when
  // this page is served from the service worker's cache while fully
  // offline (no server involved at all) — the exact case a cold app
  // reopen with no connection hits. This client-side fallback covers
  // just that gap: getSession() reads the locally persisted session
  // with no network call, so it works offline too.
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace(searchParams.get("redirect") || "/app/dashboard");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({ resolver: zodResolver(signInSchema) });

  async function onSubmit(values: SignInInput) {
    setServerError(null);
    const supabase = createClient();

    // A phone number isn't a real auth identifier (no phone/OTP
    // provider configured) — resolve it to the account's email first,
    // the same way the form would work if someone just typed the
    // email directly.
    let email = values.identifier;
    if (/^9\d{9}$/.test(values.identifier)) {
      const { data: resolvedEmail, error: lookupError } = await supabase.rpc("lookup_email_by_phone", {
        p_phone: values.identifier,
      });
      if (lookupError || !resolvedEmail) {
        setServerError("No account found with that phone number.");
        return;
      }
      email = resolvedEmail;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password: values.password });
    if (error) {
      setServerError(error.message);
      return;
    }

    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.nextLevel === "aal2" && aal.nextLevel !== aal.currentLevel) {
      router.push("/mfa");
      router.refresh();
      return;
    }

    router.push(searchParams.get("redirect") || "/app/dashboard");
    router.refresh();
  }

  async function oauth(provider: "google") {
    setServerError(null);
    const errorMessage = await startOAuth(provider);
    if (errorMessage) setServerError(errorMessage);
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="font-headline text-2xl font-semibold">Welcome back</h1>
      <p className="mt-1 text-sm text-muted-foreground">Sign in to continue your preparation.</p>

      <div className="mt-6 space-y-2.5">
        <Button variant="outlined" className="w-full" onClick={() => oauth("google")} type="button">
          <GoogleIcon className="size-4.5" /> Continue with Google
        </Button>
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> OR <span className="h-px flex-1 bg-border" />
      </div>

      {(serverError || searchParams.get("error")) && (
        <p className="mb-4 rounded-lg border border-wrong/30 bg-wrong/5 px-3 py-2 text-sm text-wrong-fg">
          {serverError ?? "Something went wrong signing you in. Please try again."}
        </p>
      )}

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label htmlFor="identifier" className="mb-1.5 block text-sm font-medium">Email or Phone Number</label>
          <Input id="identifier" placeholder="ram.sharma@example.com or 98XXXXXXXX" {...register("identifier")} />
          {errors.identifier && <p className="mt-1 text-xs text-wrong-fg">{errors.identifier.message}</p>}
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <Link href="/forgot" className="text-xs font-medium text-secondary-fg">Forgot password?</Link>
          </div>
          <Input id="password" type="password" placeholder="••••••••••••" {...register("password")} />
          {errors.password && <p className="mt-1 text-xs text-wrong-fg">{errors.password.message}</p>}
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />} Sign in
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Don&apos;t have an account? <Link href="/signup" className="font-semibold text-secondary-fg">Sign up</Link>
      </p>
      {/* QR sign-in is an admin-only convenience — only surfaced when the
          user got here via the /admin auth redirect, not on a plain
          student sign-in visit. */}
      {searchParams.get("redirect")?.startsWith("/admin") && (
        <p className="mt-2 text-center text-sm">
          <Link href={`/qr-login?redirect=${encodeURIComponent(searchParams.get("redirect")!)}`} className="font-semibold text-secondary-fg">
            Sign in with QR code
          </Link>
        </p>
      )}
    </Card>
  );
}

export function SignInFormPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
