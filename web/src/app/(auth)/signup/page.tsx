import type { Metadata } from "next";
import { SignUpFormPage } from "@/components/auth/signup-form-page";

export const metadata: Metadata = {
  title: "Sign Up",
  description: "Create a free Loksewa Plus account — reviewed practice questions, mistake tracking, and live quiz rooms.",
  alternates: { canonical: "/signup" },
};

export default function SignUpPage() {
  return <SignUpFormPage />;
}
