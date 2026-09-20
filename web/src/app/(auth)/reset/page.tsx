"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { resetPasswordSchema } from "@/lib/schemas/auth";
import { z } from "zod";

type Input = z.infer<typeof resetPasswordSchema>;

export default function ResetPasswordPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Input>({ resolver: zodResolver(resetPasswordSchema) });

  async function onSubmit(values: Input) {
    setServerError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: values.password });
    if (error) {
      setServerError(error.message);
      return;
    }
    router.push("/app/dashboard");
  }

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="font-headline text-2xl font-semibold">Set a new password</h1>
      <p className="mt-1 text-sm text-muted-foreground">Choose a new password for your account.</p>

      {serverError && (
        <p className="mt-4 rounded-lg border border-wrong/30 bg-wrong/5 px-3 py-2 text-sm text-wrong-fg">
          {serverError}
        </p>
      )}

      <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium">New Password</label>
          <Input id="password" type="password" placeholder="••••••••••••" {...register("password")} />
          {errors.password && <p className="mt-1 text-xs text-wrong-fg">{errors.password.message}</p>}
        </div>
        <div>
          <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium">Confirm Password</label>
          <Input id="confirmPassword" type="password" placeholder="••••••••••••" {...register("confirmPassword")} />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-wrong-fg">{errors.confirmPassword.message}</p>
          )}
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />} Update password
        </Button>
      </form>
    </Card>
  );
}
