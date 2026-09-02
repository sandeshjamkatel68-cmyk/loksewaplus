import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runGorkhapatraPull } from "@/lib/gorkhapatra-pull";

// Manual trigger for the same pull the daily cron runs — lets staff test
// or catch up on a quiet day without waiting for the schedule.
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || !["staff", "reviewer", "admin"].includes(profile.role)) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const result = await runGorkhapatraPull();
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
