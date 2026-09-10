import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { STAFF_ROLES } from "@/lib/auth/staff-roles";
import { LinkedDevicesPage } from "@/components/settings/linked-devices-page";

// This is an admin-side convenience, same as QR login — not shown to
// student accounts (see the role check hiding its Settings entry too).
export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin?redirect=/app/settings/devices");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !STAFF_ROLES.has(profile.role)) {
    redirect("/app/settings");
  }

  return <LinkedDevicesPage />;
}
