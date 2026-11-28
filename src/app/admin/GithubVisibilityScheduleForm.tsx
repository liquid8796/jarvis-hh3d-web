"use client";

import { startTransition, useActionState, useState } from "react";
import { saveGithubVisibilityScheduleAction } from "@/app/actions/githubVisibilitySchedule";
import { TimeOfDayInput } from "@/components/TimeOfDayInput";
import {
  MAX_GITHUB_VISIBILITY_WINDOWS,
  type GithubVisibilitySchedule,
  type GithubVisibilityStatus,
} from "@/lib/validation/githubVisibilitySchedule";

export function GithubVisibilityScheduleForm({ initialSchedule, initialStatus }: {
  initialSchedule: GithubVisibilitySchedule;
  initialStatus?: GithubVisibilityStatus;
}) {
  const [schedule, setSchedule] = useState(initialSchedule);
  const [editedSinceSubmit, setEditedSinceSubmit] = useState(false);
  const [result, action, pending] = useActionState(saveGithubVisibilityScheduleAction, null);
  const outsideVisibility = schedule.visibility === "public" ? "Private" : "Public";

  function updateSchedule(changes: Partial<GithubVisibilitySchedule>) {
    setEditedSinceSubmit(true);
    setSchedule((current) => ({ ...current, ...changes }));
  }

  function updateWindow(index: number, changes: Partial<GithubVisibilitySchedule["windows"][number]>) {
    setEditedSinceSubmit(true);
    setSchedule((current) => ({
      ...current,
      windows: current.windows.map((window, itemIndex) => itemIndex === index ? { ...window, ...changes } : window),
    }));
  }

  return (
    <form
      aria-labelledby="github-visibility-schedule-title"
      action={action}
      onSubmit={(event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        setEditedSinceSubmit(false);
        startTransition(() => action(values));
      }}
      className="card card-hairline max-w-3xl p-4 sm:p-6"
    >
      <h2 id="github-visibility-schedule-title" className="h-display text-lg font-semibold text-gilded">
        Lịch Repository Visibility
      </h2>
      <p className="mt-2 text-sm text-[var(--color-mist)]">
        Tự động chuyển Public / Private cho tất cả repo workflow đã đăng ký trong các Kho GitHub.
        Lịch lặp lại hằng ngày theo giờ Việt Nam (UTC+7).
      </p>
      <p className="mt-1 text-sm text-[var(--color-mist)]">
        Áp dụng từ giờ bắt đầu đến trước giờ kết thúc; giờ kết thúc sớm hơn giờ bắt đầu là khung giờ
        qua đêm. Hệ thống kiểm tra mỗi phút. Tắt lịch sẽ giữ nguyên visibility hiện tại của các repo.
      </p>

      <input type="hidden" name="githubVisibilitySchedule" value={JSON.stringify(schedule)} />
      <fieldset disabled={pending} className="mt-5 min-w-0 space-y-4">
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-[var(--color-parchment)]">
          <input
            type="checkbox"
            checked={schedule.enabled}
            onChange={(event) => updateSchedule({ enabled: event.target.checked })}
            className="h-4 w-4 accent-[var(--color-gold-400)]"
          />
          Áp dụng lịch visibility
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0 text-sm text-[var(--color-parchment)]">
            Trong khung giờ
            <select
              value={schedule.visibility}
              onChange={(event) => updateSchedule({ visibility: event.target.value as GithubVisibilitySchedule["visibility"] })}
              className="input mt-1 w-full"
            >
              <option value="public">Public — công khai</option>
              <option value="private">Private — riêng tư</option>
            </select>
          </label>
          <div className="min-w-0 text-sm text-[var(--color-parchment)]">
            <p>Ngoài khung giờ</p>
            <p className="mt-1 flex min-h-11 items-center rounded-lg border border-white/15 px-3" aria-live="polite">
              {outsideVisibility} — {outsideVisibility === "Public" ? "công khai" : "riêng tư"}
            </p>
          </div>
        </div>

        <fieldset className="min-w-0 rounded-lg border border-white/15 p-3 sm:p-4">
          <legend className="px-1 text-sm font-semibold text-[var(--color-parchment)]">
            Khung giờ áp dụng
          </legend>
          {schedule.windows.length === 0 && (
            <p className="text-sm text-[var(--color-mist)]">Thêm ít nhất một khung giờ trước khi bật lịch.</p>
          )}
          <div className="space-y-3">
            {schedule.windows.map((window, index) => (
              <div key={index} className="flex flex-wrap items-end gap-2">
                <TimeOfDayInput
                  className="min-w-0 flex-1"
                  label={`Bắt đầu ${index + 1}`}
                  value={window.start}
                  onChange={(start) => updateWindow(index, { start })}
                />
                <TimeOfDayInput
                  className="min-w-0 flex-1"
                  label={`Kết thúc ${index + 1}`}
                  value={window.end}
                  onChange={(end) => updateWindow(index, { end })}
                />
                <button
                  type="button"
                  aria-label={`Xóa khung giờ visibility ${index + 1}`}
                  className="btn btn-ghost min-h-11 text-xs"
                  style={{ paddingInline: "0.625rem" }}
                  onClick={() => updateSchedule({ windows: schedule.windows.filter((_, itemIndex) => itemIndex !== index) })}
                >
                  Xóa
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-ghost mt-3 text-sm"
            disabled={schedule.windows.length >= MAX_GITHUB_VISIBILITY_WINDOWS}
            onClick={() => updateSchedule({ windows: [...schedule.windows, { start: "08:00", end: "09:00" }] })}
          >
            Thêm khung giờ visibility
          </button>
        </fieldset>

        <button type="submit" className="btn btn-gold" disabled={pending}>
          {pending ? "Đang lưu…" : "Lưu lịch visibility"}
        </button>
      </fieldset>
      {!pending && editedSinceSubmit && <p className="mt-3 text-sm text-[var(--color-mist)]">Có thay đổi chưa lưu.</p>}
      {!pending && !editedSinceSubmit && result && (
        <p role="status" className={`mt-3 text-sm ${result.ok ? "text-[var(--color-jade-300)]" : "text-[#f2a0a0]"}`}>
          {result.message}
        </p>
      )}

      <section aria-labelledby="github-visibility-status-title" className="mt-5 border-t border-white/15 pt-4">
        <h3 id="github-visibility-status-title" className="text-sm font-semibold text-[var(--color-parchment)]">
          Lần kiểm tra gần nhất
        </h3>
        {initialStatus?.lastRunAt && Number.isFinite(Date.parse(initialStatus.lastRunAt)) ? (
          <>
            <p className="mt-1 text-sm text-[var(--color-mist)]">
              {new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" })
                .format(new Date(initialStatus.lastRunAt))} (UTC+7)
              {initialStatus.desiredVisibility && ` · Theo lịch: ${initialStatus.desiredVisibility === "public" ? "Public" : "Private"}`}
            </p>
            <p className="mt-2 text-sm text-[var(--color-parchment)]">
              Đã kiểm tra: {initialStatus.checked} · Đã đổi: {initialStatus.changed} · Lỗi: {initialStatus.failed} · Bỏ qua: {initialStatus.skipped}
            </p>
            {initialStatus.results.length > 0 && (
              <details className="mt-3 text-sm">
                <summary className="min-h-11 cursor-pointer py-3 text-[var(--color-gold-300)]">Chi tiết từng repository</summary>
                <ul className="divide-y divide-white/10">
                  {initialStatus.results.map((item, index) => (
                    <li key={`${item.slug}-${index}`} className="py-3">
                      <p className="break-all font-medium text-[var(--color-parchment)]">{item.slug}</p>
                      <p className={`mt-1 break-words ${item.ok ? "text-[var(--color-mist)]" : "text-[#f2a0a0]"}`}>
                        {item.note}
                      </p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        ) : (
          <p className="mt-1 text-sm text-[var(--color-mist)]">
            Chưa có kết quả kiểm tra. Kết quả sẽ xuất hiện sau khi bật và lưu lịch.
          </p>
        )}
      </section>
    </form>
  );
}
