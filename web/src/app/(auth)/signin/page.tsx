"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Capacitor } from "@capacitor/core";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { signInSchema, type SignInInput } from "@/lib/schemas/auth";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);

  // The native app's entry URL is this page directly (see
  // capacitor.config.ts — chosen specifically so an unauthenticated
  // user never has to see the marketing landing page flash by first).
  // An already-authenticated user opening the app still lands here
  // first, so bounce them straight to the dashboard.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let cancelled = false;
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled || !data.session) return;
      router.replace("/app/dashboard");
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({ resolver: zodResolver(signInSchema) });

  async function onSubmit(values: SignInInput) {
    setServerError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword(values);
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

  async function oauth(provider: "google" | "facebook") {
    setServerError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) setServerError(error.message);
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="font-headline text-2xl font-semibold">Welcome back</h1>
      <p className="mt-1 text-sm text-muted-foreground">Sign in to continue your preparation.</p>

      <div className="mt-6 space-y-2.5">
        <Button variant="outlined" className="w-full" onClick={() => oauth("google")} type="button">
          Continue with Google
        </Button>
        <Button variant="outlined" className="w-full" onClick={() => oauth("facebook")} type="button">
          Continue with Facebook
        </Button>
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> OR <span className="h-px flex-1 bg-border" />
      </div>

      {(serverError || searchParams.get("error")) && (
        <p className="mb-4 rounded-lg border border-wrong/30 bg-wrong/5 px-3 py-2 text-sm text-wrong">
          {serverError ?? "Something went wrong signing you in. Please try again."}
        </p>
      )}

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label className="mb-1.5 block text-sm font-medium">Email Address</label>
          <Input type="email" placeholder="ram.sharma@example.com" {...register("email")} />
          {errors.email && <p className="mt-1 text-xs text-wrong">{errors.email.message}</p>}
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-sm font-medium">Password</label>
            <Link href="/forgot" className="text-xs font-medium text-secondary">Forgot password?</Link>
          </div>
          <Input type="password" placeholder="••••••••••••" {...register("password")} />
          {errors.password && <p className="mt-1 text-xs text-wrong">{errors.password.message}</p>}
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />} Sign in
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Don&apos;t have an account? <Link href="/signup" className="font-semibold text-secondary">Sign up</Link>
      </p>
    </Card>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
