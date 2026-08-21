import type { Metadata } from "next";
import { SignInFormPage } from "@/components/auth/signin-form-page";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to Loksewa Plus to continue your Loksewa exam preparation.",
  alternates: { canonical: "/signin" },
};

export default function SignInPage() {
  return <SignInFormPage />;
}
