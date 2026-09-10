import type { Metadata } from "next";
import { QrLoginPage } from "@/components/auth/qr-login-page";

export const metadata: Metadata = {
  title: "Sign in with QR code",
  description: "Sign in to Loksewa Plus by scanning a QR code with your phone.",
  alternates: { canonical: "/qr-login" },
};

export default function Page() {
  return <QrLoginPage />;
}
