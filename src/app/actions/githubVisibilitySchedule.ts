"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/guards";
import { hasPermission } from "@/lib/auth/permissions";
import { saveGithubVisibilitySchedule } from "@/lib/services/settings";
import { GithubVisibilityScheduleBusyError, parseGithubVisibilitySchedule } from "@/lib/validation/githubVisibilitySchedule";
import type { AdminResult } from "./admin";

export async function saveGithubVisibilityScheduleAction(
  _previous: AdminResult | null,
  formData: FormData,
): Promise<AdminResult> {
  const viewer = await requireAdmin();
  if (!hasPermission(viewer, "github_station.manage")) {
    throw new Error("Không có quyền quản lý repository GitHub.");
  }

  const payload = formData.get("githubVisibilitySchedule");
  if (typeof payload !== "string" || payload.length > 16_384) {
    return { ok: false, message: "Dữ liệu lịch visibility không hợp lệ." };
  }
  let input: unknown;
  try {
    input = JSON.parse(payload);
  } catch {
    return { ok: false, message: "Dữ liệu lịch visibility không hợp lệ." };
  }
  const parsed = parseGithubVisibilitySchedule(input);
  if (!parsed.ok) return parsed;

  try {
    await saveGithubVisibilitySchedule(parsed.value);
  } catch (error) {
    if (error instanceof GithubVisibilityScheduleBusyError) return { ok: false, message: error.message };
    return { ok: false, message: "Chưa lưu được lịch visibility. Hãy thử lại." };
  }
  revalidatePath("/admin");
  return {
    ok: true,
    message: parsed.value.enabled
      ? "Đã lưu lịch visibility. Hệ thống sẽ bắt đầu áp dụng trong lần kiểm tra kế tiếp (mỗi phút)."
      : "Đã lưu và tắt lịch visibility. Các repository giữ trạng thái hiện tại.",
  };
}
