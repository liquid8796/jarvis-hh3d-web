import pkg from "../../../package.json";
import { SiteHeader } from "@/components/SiteHeader";
import { requireAdmin } from "@/lib/auth/guards";
import { hasPermission } from "@/lib/auth/permissions";
import { countJobsForDrain, jobEventRetentionStats } from "@/lib/services/jobs";
import { BACKDROP_PREFIX, humanBytes, listObjectsUnder } from "@/lib/services/media";
import { DEFAULT_RELEASE_NOTES, mergeReleaseNotes } from "@/lib/changelog";
import { getAppSettings } from "@/lib/services/settings";
import { githubStationsForAdmin } from "@/app/actions/githubStations";
import { githubNurtureForAdmin } from "@/app/actions/githubNurture";
import { mirrorsForAdmin } from "@/app/actions/mirrors";
import { switchStateForAdmin } from "@/app/actions/mirrorSwitch";
import { countPending, listUsers } from "@/lib/services/users";
import type { BackdropChoice } from "@/lib/validation/backdrops";
import { AdminTabs } from "./AdminTabs";
import { BackdropManager } from "./BackdropManager";
import { ChangelogPanel } from "./ChangelogPanel";
import { ChatPurgePanel } from "./ChatPurgePanel";
import { ChatSettingsForm } from "./ChatSettingsForm";
import { TagFrameManager } from "./TagFrameManager";
import { DailyResetForm } from "./DailyResetForm";
import { GameDomainForm } from "./GameDomainForm";
import { GithubAdminWorkspace } from "./GithubAdminWorkspace";
import { WorkerAutoscalePanel } from "./WorkerAutoscalePanel";
import { JobEventRetentionForm } from "./JobEventRetentionForm";
import { MaintenanceForm } from "./MaintenanceForm";
import { MirrorPanel } from "./MirrorPanel";
import { MembershipSettingsForm } from "./MembershipSettingsForm";
import { UserTable } from "./UserTable";
import { BroadcastPanel } from "./BroadcastPanel";
import { CreateUserPanel } from "./CreateUserPanel";
import { QuestScheduleForm } from "./QuestScheduleForm";
import { GithubVisibilityScheduleForm } from "./GithubVisibilityScheduleForm";

export const metadata = { title: "Tông Môn" };
export const maxDuration = 300;

/**
 * Tông Môn — sổ bộ môn đồ.
 *
 * Tìm kiếm và lọc đi qua URL (`?q=…&status=…`) chứ không nằm trong state của client: một
 * bộ lọc là thứ đáng được chia sẻ, đánh dấu và tải lại mà vẫn nguyên vẹn. Đổi lại, mọi
 * thao tác ghi đều `revalidatePath("/admin")`, nên bảng luôn vẽ từ dữ liệu vừa đổi.
 */
export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; tab?: string; githubPanel?: string; githubPurpose?: string }>;
}) {
  const viewer = await requireAdmin();

  const params = await searchParams;
  const status =
    params.status === "pending" || params.status === "active" || params.status === "disabled"
      ? params.status
      : undefined;

  const [users, noticeRecipients, pending, settings, drain, jobEventStats, backdropStore] = await Promise.all([
    listUsers({ search: params.q, status }),
    // Danh sách cho ô chọn người nhận của tab Thông Báo — KHÔNG mang `params.q`: ô tìm kiếm
    // của bảng môn đồ là chuyện của bảng môn đồ, còn người phát thông báo thì phải thấy trọn
    // tên những ai có thể nhận. Chỉ lấy người ĐANG HOẠT ĐỘNG: người chờ duyệt và người bị
    // đình quyền không vào được trang nào để mà thấy popup.
    listUsers({ status: "active" }),
    countPending(),
    getAppSettings(),
    countJobsForDrain(),
    jobEventRetentionStats(),
    // Lưới ảnh nền đọc THẲNG từ tàng khố, không từ một sổ trong app_settings — xem ghi chú
    // tại BACKDROP_PREFIX. Kho đóng thì thẻ tự nói ra, nên chỗ này không cần ném.
    listObjectsUnder(`${BACKDROP_PREFIX}/`),
  ]);

  // Đổi byte thành chữ Ở ĐÂY vì `humanBytes` sống trong media.ts — một module kéo theo cả SDK
  // của S3, thứ tuyệt đối không được lọt vào bundle của trình duyệt.
  const backdropImages: BackdropChoice[] = backdropStore.storeClosed
    ? []
    : backdropStore.objects.map((object) => ({
        key: object.key,
        url: object.url,
        sizeLabel: humanBytes(object.size),
      }));

  return (
    <>
      <SiteHeader />
      <main data-backdrop="admin" className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6">
        <div className="rise-in mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="h-display text-3xl font-bold text-gilded">Tông Môn</h1>
            <p className="mt-1 text-sm text-[var(--color-mist)]">
              Sổ bộ môn đồ và các cấu hình chung của tông môn.
            </p>
          </div>
          {pending > 0 && (
            <span className="badge badge-pending">
              {pending} đạo hữu đang chờ duyệt
            </span>
          )}
        </div>

        {/* Mỗi khu cấu hình một tab — thêm tính năng sau này là thêm một mục vào mảng. */}
        <AdminTabs
          initialKey={params.tab}
          tabs={[
            {
              key: "monDo",
              label: "Môn Đồ",
              pane: (
                <>
                  {/* Thanh công cụ của tab: công tắc môn quy bên trái, nút thu nhận bên
                      phải, hai thứ NGANG HÀNG. `items-start` chứ không `items-center` —
                      cụm bên trái cao hơn một cái nút (còn dòng trạng thái, và có lúc cả
                      cảnh báo hàng chờ), nên căn giữa sẽ thả cái nút trôi xuống giữa chừng
                      thay vì thẳng hàng với ô tick. */}
                  <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                    <MembershipSettingsForm
                      requireApproval={settings.membership.requireApproval}
                      pendingCount={pending}
                    />
                    <CreateUserPanel viewer={viewer} />
                  </div>
                  {/* Sổ khung được QUẢN ở tab Đàm Đạo, nhưng chip tag trong hộp Sửa nằm đây
                      — nên nhãn khung đi xuống từ trang, một nguồn cho cả hai tab. */}
                  <UserTable
                    viewer={viewer}
                    users={users}
                    query={params.q ?? ""}
                    status={status ?? ""}
                    frameLabels={settings.chat.tagFrames.map((frame) => frame.label)}
                  />
                </>
              ),
            },
            {
              key: "damDao",
              label: "Đàm Đạo",
              // Ba thẻ RỜI nhau: cùng một tab vì cùng nói về sảnh đàm đạo, nhưng không chung
              // form — xem ghi chú trong ChatPurgePanel. Thứ tự theo mức nguy hiểm: chỉnh hạn
              // lưu, rồi quản khung, và thanh tẩy — thứ không có đường lui — đứng cuối.
              pane: (
                <div className="flex flex-col gap-6">
                  <ChatSettingsForm retentionDays={settings.chat.retentionDays} />
                  <TagFrameManager frames={settings.chat.tagFrames} />
                  <ChatPurgePanel canPurge={hasPermission(viewer, "chat.purge")} />
                </div>
              ),
            },
            {
              key: "giaoDien",
              label: "Giao Diện",
              // Tab RIÊNG chứ không nhét vào Đàm Đạo: tấm nền là chuyện của cả tông môn, mọi
              // trang đều đứng trên nó — xếp nó cạnh hạn lưu tin nhắn là xếp nhầm hàng.
              pane: (
                <BackdropManager
                  images={backdropImages}
                  truncated={!backdropStore.storeClosed && backdropStore.truncated}
                  storeClosed={Boolean(backdropStore.storeClosed)}
                  defaultBackdrop={settings.appearance.defaultBackdrop}
                  pageBackdrops={settings.appearance.pageBackdrops}
                />
              ),
            },
            {
              key: "baoTri",
              label: settings.maintenance.active ? "Bảo Trì ●" : "Bảo Trì",
              // Tên miền game là cấu hình vận hành do trưởng môn quản lý.
              pane: (
                <div className="flex max-w-2xl flex-col gap-6">
                  <GameDomainForm baseUrl={settings.game.baseUrl} canStopJobs={hasPermission(viewer, "job.force_stop")} />
                  <DailyResetForm
                    enabled={settings.dailyReset.enabled}
                    lastRunDay={settings.dailyReset.lastRunDay}
                  />
                  <MaintenanceForm maintenance={settings.maintenance} drain={drain} />
                  <JobEventRetentionForm
                    retentionHours={jobEventStats.retentionHours}
                    total={jobEventStats.total}
                    expired={jobEventStats.expired}
                  />
                </div>
              ),
            },
            {
              key: "scheduler",
              label: "Scheduler",
              pane: (
                <div className="flex flex-col gap-6">
                  <QuestScheduleForm initialRules={settings.questSchedules} />
                  {hasPermission(viewer, "github_station.manage") && (
                    <GithubVisibilityScheduleForm
                      initialSchedule={settings.githubVisibilitySchedule}
                      initialStatus={settings.githubVisibilityStatus}
                    />
                  )}
                </div>
              ),
            },
            {
              key: "banTin",
              label: "Bản Tin",
              // KHÔNG gác thêm quyền nào: cửa thật là `requireAdmin()` trong
              // `saveChangelogAction`, y như mọi form cài đặt khác của trang này. Dựng một tab
              // chỉ hiện với một quyền mà action lại không đòi quyền ấy là một lời hứa suông —
              // hai tab bên dưới có hàng rào riêng nên chúng mới phải hỏi `hasPermission`.
              pane: (
                <div className="max-w-2xl">
                  <ChangelogPanel
                    notes={mergeReleaseNotes(DEFAULT_RELEASE_NOTES, settings.changelog.notes, settings.changelog.hidden)}
                    appVersion={pkg.version.trim()}
                  />
                </div>
              ),
            },
            // Tab Thông Báo mọc theo quyền `notice.broadcast` — cùng phép lịch sự với Gương
            // Trạm bên dưới: ai không phát được thì không thấy cái tab, thay vì thấy rồi bị
            // action mắng. Hàng rào thật vẫn ở `broadcastNoticeAction`.
            ...(hasPermission(viewer, "notice.broadcast")
              ? [{
                  key: "thongBao",
                  label: "Thông Báo",
                  pane: (
                    <div className="max-w-2xl">
                      <BroadcastPanel recipients={noticeRecipients} />
                    </div>
                  ),
                }]
              : []),
            // Tab Gương Trạm CHỈ mọc cho người mang site.switch (Gia chủ): với người khác
            // nó không tồn tại chứ không phải "có mà bấm vào bị mắng" — hàng rào thật vẫn
            // là action phía server, đây chỉ là phép lịch sự của giao diện.
            ...(hasPermission(viewer, "site.switch")
              ? [{
                  key: "guongTram",
                  label: "Gương Trạm",
                  pane: <MirrorPanel mirrors={await mirrorsForAdmin()} switchState={await switchStateForAdmin()} />,
                }]
              : []),
            ...(hasPermission(viewer, "github_station.manage")
              ? [{
                  key: "autoscale",
                  label: "Auto Scaling",
                  pane: <WorkerAutoscalePanel initial={settings.workerAutoscale} stations={await githubStationsForAdmin()} />,
                }]
              : []),
            // Kho GitHub đứng SAU Gương Trạm và mọc theo một quyền RIÊNG (`github_station.manage`,
            // cũng chỉ Gia chủ): hai sổ cùng bậc nguy hiểm nhưng cầm hai loại chìa khác nhau —
            // chuỗi kết nối database ≠ chìa push mã. Ngày muốn giao sổ này mà không giao cả hệ
            // trạm dự phòng thì không phải sửa gì ở đây.
            ...(hasPermission(viewer, "github_station.manage")
              ? [{
                  key: "khoGithub",
                  label: "Kho GitHub",
                  pane: (
                    <GithubAdminWorkspace
                      config={await githubNurtureForAdmin()}
                      stations={await githubStationsForAdmin()}
                      initialSection={params.githubPanel}
                      initialPurposeParam={params.githubPurpose}
                    />
                  ),
                }]
              : []),
          ]}
        />
      </main>
    </>
  );
}
