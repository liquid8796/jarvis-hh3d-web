import { NextResponse } from "next/server";
import { authorizeCronRequest } from "@/lib/auth/cronSecret";
import { readControlDoc } from "@/lib/control/read";
import { reviewCompanionNurtureDuty } from "@/lib/validation/githubStations";
import { runGithubVisibilitySchedule } from "@/lib/services/githubVisibilitySchedule";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!authorizeCronRequest(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const activeSiteId = (await readControlDoc())?.activeSiteId ?? null;
    const duty = reviewCompanionNurtureDuty(process.env.SITE_ID ?? "", activeSiteId);
    if (!duty.feed) return NextResponse.json({ ok: true, skipped: true, why: duty.why });
    const result = await runGithubVisibilitySchedule();
    return NextResponse.json(result, { status: result.ok ? 200 : 503 });
  } catch {
    return NextResponse.json({ ok: false, message: "Chưa xác minh được backend đang hoạt động; giữ nguyên visibility các repo." }, { status: 503 });
  }
}
