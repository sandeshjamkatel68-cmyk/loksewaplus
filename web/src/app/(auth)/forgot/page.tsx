import type { Metadata } from "next";
import { ForgotFormPage } from "@/components/auth/forgot-form-page";

export const metadata: Metadata = {
  title: "Reset Your Password",
  description: "Request a password reset link for your Loksewa Plus account.",
  alternates: { canonical: "/forgot" },
  robots: { index: false, follow: true },
};

export default function ForgotPasswordPage() {
  return <ForgotFormPage />;
}
