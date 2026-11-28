"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Khung tab của trang Tông Môn. Nội dung từng tab là server-render sẵn và truyền vào làm
 * slot — client giữ tab đang mở và phản chiếu nó lên URL, nên thêm khu cấu hình mới về sau là
 * thêm một mục vào mảng này + một slot, không đụng dữ liệu hay quyền.
 *
 * Tab ĐỔI HIỂN THỊ chứ không unmount (cùng bài học với form nhiệm vụ): bảng môn đồ giữ
 * nguyên scroll và ô tìm kiếm đang gõ dở khi tông chủ liếc sang tab khác rồi quay lại.
 */
export function AdminTabs({
  tabs,
  initialKey,
}: {
  tabs: Array<{ key: string; label: string; pane: ReactNode }>;
  initialKey?: string;
}) {
  const firstKey = tabs[0]?.key ?? "";
  // Keep saved links to the former Quest tab useful after its rename.
  const requestedKey = initialKey === "quest" && tabs.some((tab) => tab.key === "scheduler")
    ? "scheduler"
    : initialKey;
  const [active, setActive] = useState(() =>
    tabs.some((tab) => tab.key === requestedKey) ? (requestedKey ?? firstKey) : firstKey,
  );
  const activeKey = tabs.some((tab) => tab.key === active) ? active : firstKey;

  const activeTab = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const options = { block: "nearest", inline: "nearest", container: "nearest" } as const;
    activeTab.current?.scrollIntoView(options);
  }, [activeKey]);

  function openTab(key: string) {
    setActive(key);

    // Ghi lựa chọn vào chính URL để một lượt refresh hoặc server render sau thao tác ghi vẫn
    // trở về đúng khu đang làm việc. Giữ nguyên q/status và hash; tab đầu không cần tham số.
    const url = new URL(window.location.href);
    if (key === firstKey) url.searchParams.delete("tab");
    else url.searchParams.set("tab", key);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }

  return (
    <>
      {/* Thanh tab đứng THẲNG trên ảnh nền (`data-backdrop="admin"`), không nằm trong thẻ nào
          — cùng cảnh với `.btn-ghost`. Bản cũ chỉ có viền, không nền, nên chữ tab rơi đúng vào
          mặt trăng sáng của tấm backdrop là tắt: chữ sương trên nền trắng chỉ đạt 2.80:1, và
          cả tab đang mở (vàng trên `ink-600/70`) cũng chỉ 3.90:1 — cả hai dưới chuẩn AA.
          Mượn luôn `.card` thay vì tự pha một màu nền mới: độ đục 0.93/0.96 của nó là con số
          đã ĐO (xem ghi chú tại `.card`), và tab thì được hưởng ké mỗi lần thẻ chỉnh lại.
          Trên nền ấy: chữ sương 4.96:1, chữ vàng của tab đang mở 7.93:1. */}
      <div
        role="group"
        aria-label="Các mục quản trị"
        className="card mb-6 flex max-w-full snap-x snap-mandatory gap-1 overflow-x-auto overscroll-x-contain p-1 [scrollbar-width:thin]"
      >
        {tabs.map((t) => (
          <button
            key={t.key}
            ref={activeKey === t.key ? activeTab : undefined}
            type="button"
            onClick={() => openTab(t.key)}
            aria-pressed={activeKey === t.key}
            /* Viền trong suốt ở MỌI tab, tab đang mở chỉ đổi màu viền — cùng bài học với
               `.queue-tabs`: thêm viền cho riêng tab đang mở là cả hàng cao thêm 2px mỗi lần
               bấm. Và viền vàng là thứ mang HÌNH của tab đang mở: nền thanh nay đã tối, nên
               mảng nền tím một mình chỉ hơn thanh 1.25:1 — nhìn ra chữ vàng chứ không nhìn ra
               cái nút. Vàng 0.6 đưa đường viền ấy lên 3.90:1, qua chuẩn 3:1 cho nét giao diện. */
            className={`min-h-11 shrink-0 snap-start whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-semibold transition-colors md:flex-1 md:px-4 ${
              activeKey === t.key
                ? "border-[var(--color-gold-400)]/60 bg-[var(--color-spirit-500)]/25 text-[var(--color-gold-300)]"
                : "border-transparent text-[var(--color-mist)] hover:bg-[var(--color-ink-600)]/50 hover:text-[var(--color-parchment)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tabs.map((t) => (
        <div key={t.key} hidden={activeKey !== t.key}>
          {t.pane}
        </div>
      ))}
    </>
  );
}
