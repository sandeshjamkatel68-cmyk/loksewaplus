import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LinkedDevicesPage } from "@/components/settings/linked-devices-page";

export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin?redirect=/app/settings/devices");

  return <LinkedDevicesPage />;
}
