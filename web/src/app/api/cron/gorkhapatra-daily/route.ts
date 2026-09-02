import { NextResponse } from "next/server";
import { runGorkhapatraPull } from "@/lib/gorkhapatra-pull";

// Vercel Cron calls this with `Authorization: Bearer ${CRON_SECRET}` per
// https://vercel.com/docs/cron-jobs/manage-cron-jobs#securing-cron-jobs
export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runGorkhapatraPull();
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
