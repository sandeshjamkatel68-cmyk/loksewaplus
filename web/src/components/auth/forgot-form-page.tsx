"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { forgotPasswordSchema } from "@/lib/schemas/auth";
import { z } from "zod";

type Input = z.infer<typeof forgotPasswordSchema>;

export function ForgotFormPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Input>({ resolver: zodResolver(forgotPasswordSchema) });

  async function onSubmit(values: Input) {
    setServerError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/auth/callback?redirect=/reset`,
    });
    if (error) {
      setServerError(error.message);
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <Card className="flex flex-col items-center gap-3 p-8 text-center">
        <MailCheck className="size-10 text-correct-fg" />
        <h1 className="font-headline text-xl font-semibold">Check your email</h1>
        <p className="text-sm text-muted-foreground">
          If an account exists for that address, we&apos;ve sent a password reset link.
        </p>
        <Button asChild className="mt-2">
          <Link href="/signin">Back to sign in</Link>
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="font-headline text-2xl font-semibold">Reset your password</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Enter your email and we&apos;ll send you a reset link.
      </p>

      {serverError && (
        <p className="mt-4 rounded-lg border border-wrong/30 bg-wrong/5 px-3 py-2 text-sm text-wrong-fg">
          {serverError}
        </p>
      )}

      <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email Address</label>
          <Input id="email" type="email" placeholder="ram.sharma@example.com" {...register("email")} />
          {errors.email && <p className="mt-1 text-xs text-wrong-fg">{errors.email.message}</p>}
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />} Send reset link
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        <Link href="/signin" className="font-semibold text-secondary-fg">Back to sign in</Link>
      </p>
    </Card>
  );
}
