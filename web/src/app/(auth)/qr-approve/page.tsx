import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { QrApproveCard } from "@/components/auth/qr-approve-card";

export const metadata: Metadata = {
  title: "Approve sign-in",
  robots: { index: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const redirectTo = token ? `/qr-approve?token=${token}` : "/qr-approve";
    redirect(`/signin?redirect=${encodeURIComponent(redirectTo)}`);
  }

  if (!token) {
    return <QrApproveCard token={null} email={user.email ?? ""} />;
  }

  return <QrApproveCard token={token} email={user.email ?? ""} />;
}
