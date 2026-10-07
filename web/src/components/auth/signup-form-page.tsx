"use client";

import Link from "next/link";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { createClient } from "@/lib/supabase/client";
import { startOAuth } from "@/lib/supabase/oauth";
import { signUpSchema, type SignUpInput } from "@/lib/schemas/auth";
import { useT } from "@/lib/i18n/language-context";
import { GoogleIcon } from "@/components/auth/oauth-icons";

export function SignUpFormPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const { language } = useT();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({ resolver: zodResolver(signUpSchema) });

  async function onSubmit(values: SignUpInput) {
    setServerError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          first_name: values.firstName,
          last_name: values.lastName,
          dob: values.dob,
          phone: values.phone,
          preferred_language: language,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setServerError(error.message);
      return;
    }
    setSubmittedEmail(values.email);
  }

  async function oauth(provider: "google") {
    setServerError(null);
    const errorMessage = await startOAuth(provider);
    if (errorMessage) setServerError(errorMessage);
  }

  if (submittedEmail) {
    return (
      <Card className="flex flex-col items-center gap-3 p-8 text-center">
        <MailCheck className="size-10 text-correct-fg" />
        <h1 className="font-headline text-xl font-semibold">Check your email</h1>
        <p className="text-sm text-muted-foreground">
          We sent a confirmation link to <span className="font-medium text-foreground">{submittedEmail}</span>.
          Click it to activate your account, then sign in.
        </p>
        <Button asChild className="mt-2">
          <Link href="/signin">Go to sign in</Link>
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="font-headline text-2xl font-semibold">Create your account</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Join thousands of aspirants preparing for excellence.
      </p>

      <div className="mt-6 space-y-2.5">
        <Button variant="outlined" className="w-full" onClick={() => oauth("google")} type="button">
          <GoogleIcon className="size-4.5" /> Continue with Google
        </Button>
      </div>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> OR <span className="h-px flex-1 bg-border" />
      </div>

      {serverError && (
        <p className="mb-4 rounded-lg border border-wrong/30 bg-wrong/5 px-3 py-2 text-sm text-wrong-fg">
          {serverError}
        </p>
      )}

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="firstName" className="mb-1.5 block text-sm font-medium">First Name</label>
            <Input id="firstName" placeholder="Ram" {...register("firstName")} />
            {errors.firstName && <p className="mt-1 text-xs text-wrong-fg">{errors.firstName.message}</p>}
          </div>
          <div>
            <label htmlFor="lastName" className="mb-1.5 block text-sm font-medium">Last Name</label>
            <Input id="lastName" placeholder="Sharma" {...register("lastName")} />
            {errors.lastName && <p className="mt-1 text-xs text-wrong-fg">{errors.lastName.message}</p>}
          </div>
        </div>
        <div>
          <label htmlFor="dob" className="mb-1.5 block text-sm font-medium">Date of Birth</label>
          <Input id="dob" type="date" {...register("dob")} />
          {errors.dob && <p className="mt-1 text-xs text-wrong-fg">{errors.dob.message}</p>}
        </div>
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email Address</label>
          <Input id="email" type="email" placeholder="ram.sharma@example.com" {...register("email")} />
          {errors.email && <p className="mt-1 text-xs text-wrong-fg">{errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">Mobile Number</label>
          <Input id="phone" type="tel" inputMode="numeric" placeholder="98XXXXXXXX" maxLength={10} {...register("phone")} />
          {errors.phone && <p className="mt-1 text-xs text-wrong-fg">{errors.phone.message}</p>}
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium">Password</label>
          <div className="relative">
            <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••••••" {...register("password")} />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-wrong-fg">{errors.password.message}</p>}
        </div>
        <div>
          <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium">Confirm Password</label>
          <Input id="confirmPassword" type="password" placeholder="••••••••••••" {...register("confirmPassword")} />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-wrong-fg">{errors.confirmPassword.message}</p>
          )}
        </div>
        <div>
          <label className="flex items-start gap-2 text-sm text-muted-foreground">
            <Controller
              name="acceptTerms"
              control={control}
              render={({ field }) => (
                <Checkbox
                  className="mt-0.5"
                  checked={field.value === true}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
              )}
            />
            I agree to the <Link href="/terms" className="text-secondary-fg underline">Terms</Link> and{" "}
            <Link href="/privacy" className="text-secondary-fg underline">Privacy Policy</Link>
          </label>
          {errors.acceptTerms && <p className="mt-1 text-xs text-wrong-fg">{errors.acceptTerms.message}</p>}
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />} Create account
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already have an account? <Link href="/signin" className="font-semibold text-secondary-fg">Sign in</Link>
      </p>
    </Card>
  );
}
