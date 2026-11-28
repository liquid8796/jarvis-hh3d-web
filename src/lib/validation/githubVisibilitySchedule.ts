import { z } from "zod";

export const MAX_GITHUB_VISIBILITY_WINDOWS = 8;
export const GITHUB_VISIBILITY_LEASE_KEY = "github-repository-visibility";
export type GithubRepositoryVisibility = "public" | "private";

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Giờ phải có dạng HH:MM từ 00:00 đến 23:59.");
const minute = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const windowSchema = z.object({ start: clock, end: clock }).strict().refine(
  value => value.start !== value.end,
  { message: "Giờ bắt đầu và kết thúc phải khác nhau.", path: ["end"] },
);

function segments(window: { start: string; end: string }): Array<[number, number]> {
  const start = minute(window.start), end = minute(window.end);
  return start < end ? [[start, end]] : [[start, 1440], [0, end]];
}

export const githubVisibilityScheduleSchema = z.object({
  enabled: z.boolean(),
  visibility: z.enum(["public", "private"], { error: "Visibility phải là public hoặc private." }),
  windows: z.array(windowSchema).max(MAX_GITHUB_VISIBILITY_WINDOWS, "Lịch visibility có tối đa 8 khung giờ."),
}).strict().superRefine((value, ctx) => {
  if (value.enabled && value.windows.length === 0) {
    ctx.addIssue({ code: "custom", path: ["windows"], message: "Thêm ít nhất một khung giờ trước khi bật lịch visibility." });
  }
  for (let i = 0; i < value.windows.length; i++) {
    for (let j = 0; j < i; j++) {
      if (segments(value.windows[i]).some(a => segments(value.windows[j]).some(b => a[0] < b[1] && b[0] < a[1]))) {
        ctx.addIssue({ code: "custom", path: ["windows", i], message: "Các khung giờ visibility không được chồng lên nhau." });
        return;
      }
    }
  }
});

export type GithubVisibilitySchedule = z.infer<typeof githubVisibilityScheduleSchema>;
export const DEFAULT_GITHUB_VISIBILITY_SCHEDULE: GithubVisibilitySchedule = { enabled: false, visibility: "public", windows: [] };
/** Invalid or legacy settings can never publish repositories by default. */
export const storedGithubVisibilityScheduleSchema = githubVisibilityScheduleSchema
  .catch(() => structuredClone(DEFAULT_GITHUB_VISIBILITY_SCHEDULE))
  .default(() => structuredClone(DEFAULT_GITHUB_VISIBILITY_SCHEDULE));

export function parseGithubVisibilitySchedule(input: unknown):
  { ok: true; value: GithubVisibilitySchedule } | { ok: false; message: string } {
  const parsed = githubVisibilityScheduleSchema.safeParse(input);
  return parsed.success ? { ok: true, value: parsed.data }
    : { ok: false, message: parsed.error.issues[0]?.message ?? "Lịch visibility không hợp lệ." };
}

/** Daily Vietnam time, start inclusive / end exclusive, including midnight windows. */
export function desiredGithubVisibility(schedule: GithubVisibilitySchedule, at: number | Date = Date.now()): GithubRepositoryVisibility | null {
  if (!schedule.enabled) return null;
  const timestamp = at instanceof Date ? at.getTime() : at;
  if (!Number.isFinite(timestamp)) return null;
  const local = new Date(timestamp + 7 * 60 * 60 * 1000);
  const now = local.getUTCHours() * 60 + local.getUTCMinutes();
  const inside = schedule.windows.some(window => segments(window).some(([start, end]) => now >= start && now < end));
  return inside ? schedule.visibility : schedule.visibility === "public" ? "private" : "public";
}

export class GithubVisibilityScheduleBusyError extends Error {
  constructor() {
    super("Lịch visibility đang được áp dụng. Chờ lượt này hoàn tất rồi lưu lại.");
    this.name = "GithubVisibilityScheduleBusyError";
  }
}

export const githubVisibilityStatusSchema = z.object({
  lastRunAt: z.string().datetime().nullable().catch(null).default(null),
  desiredVisibility: z.enum(["public", "private"]).nullable().catch(null).default(null),
  checked: z.number().int().min(0).catch(0).default(0),
  changed: z.number().int().min(0).catch(0).default(0),
  failed: z.number().int().min(0).catch(0).default(0),
  skipped: z.number().int().min(0).catch(0).default(0),
  results: z.array(z.object({
    slug: z.string().max(141),
    ok: z.boolean(),
    changed: z.boolean(),
    note: z.string().max(500),
    checkedAt: z.string().datetime(),
  })).max(500).catch([]).default([]),
}).prefault({}).catch({ lastRunAt: null, desiredVisibility: null, checked: 0, changed: 0, failed: 0, skipped: 0, results: [] });
export type GithubVisibilityStatus = z.infer<typeof githubVisibilityStatusSchema>;
