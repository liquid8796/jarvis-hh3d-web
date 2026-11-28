import { decryptSecret, isEncrypted } from "@/lib/crypto/secretBox";
import { CompanionGithub, type RepoInfo } from "./companionGithub";
import { acquireGithubProvisioningLease, acquireGithubVisibilityLease, mutateGithubState, type GithubSessionLease } from "./companionState";
import { getAppSettings, type AppSettings } from "./settings";
import { desiredGithubVisibility, type GithubRepositoryVisibility, type GithubVisibilityStatus } from "@/lib/validation/githubVisibilitySchedule";

type Station = AppSettings["githubStations"][number];
type VisibilityRemote = {
  info(owner: string, repo: string): Promise<RepoInfo | null>;
  workflowExists(station: Station): Promise<boolean>;
  setVisibility(station: Station, visibility: GithubRepositoryVisibility): Promise<void>;
};
export type GithubVisibilityDependencies = {
  now(): number;
  readSettings(deadlineAt: number): Promise<AppSettings>;
  updateSettings(change: (settings: AppSettings) => void, deadlineAt: number): Promise<void>;
  acquireRun(deadlineAt: number): Promise<GithubSessionLease | null>;
  acquireStation(station: Station, deadlineAt: number): Promise<GithubSessionLease | null>;
  remote(station: Station, deadlineAt: number): VisibilityRemote;
};
export type GithubVisibilityRun = GithubVisibilityStatus & { ok: boolean; message: string; disabled?: boolean; busy?: boolean };
const slugOf = (station: Pick<Station, "owner" | "repo">) => (station.owner + "/" + station.repo).toLowerCase();
const repoPath = (station: Station) => "/repos/" + encodeURIComponent(station.owner) + "/" + encodeURIComponent(station.repo);
class VisibilityError extends Error {}

const production: GithubVisibilityDependencies = {
  now: Date.now,
  readSettings: deadlineAt => getAppSettings({ deadlineAt }),
  updateSettings: (change, deadlineAt) => mutateGithubState(change, { deadlineAt }),
  acquireRun: acquireGithubVisibilityLease,
  acquireStation: (station, deadlineAt) => acquireGithubProvisioningLease(slugOf(station), station.workerId, deadlineAt),
  remote(station, deadlineAt) {
    if (!isEncrypted(station.pat)) throw new VisibilityError("PAT của kho chưa được mã hóa; cập nhật thông tin kho rồi thử lại.");
    let pat: string;
    try { pat = decryptSecret(station.pat); }
    catch { throw new VisibilityError("Không đọc được PAT của kho; cập nhật thông tin kho rồi thử lại."); }
    const client = new CompanionGithub(pat, deadlineAt);
    return {
      info: (owner, repo) => client.info(owner, repo),
      workflowExists: async target => {
        const data = await client.call<{ id?: unknown } | null>("GET",
          repoPath(target) + "/actions/workflows/" + encodeURIComponent(target.workflowFile), undefined, [200, 404]);
        return typeof data?.id === "number" && data.id > 0;
      },
      setVisibility: async (target, visibility) => {
        await client.call("PATCH", repoPath(target), { visibility }, [200]);
      },
    };
  },
};

function safeError(error: unknown): string {
  if (error instanceof VisibilityError) return error.message;
  const message = error instanceof Error ? error.message : "";
  const status = /GitHub HTTP (\d{3})/.exec(message)?.[1];
  if (status === "401" || status === "403") return "GitHub HTTP " + status + ": kiểm tra PAT có quyền đọc kho private và Administration: write.";
  if (status === "404") return "GitHub HTTP 404: kho/workflow không tồn tại hoặc PAT không có quyền truy cập.";
  if (status === "422") return "GitHub HTTP 422: GitHub hoặc chính sách tổ chức không cho phép đổi visibility của kho.";
  if (status === "429") return "GitHub HTTP 429: đã tới giới hạn API, hệ thống sẽ thử lại ở lượt sau.";
  if (status) return "GitHub HTTP " + status + ": chưa đổi được visibility, hệ thống sẽ thử lại ở lượt sau.";
  return "Không thể hoàn tất hoặc xác minh visibility của kho; hệ thống sẽ thử lại ở lượt sau.";
}

function observedVisibility(info: RepoInfo): GithubRepositoryVisibility | "internal" {
  const value = (info as RepoInfo & { visibility?: unknown }).visibility;
  if (value === undefined) return info.private ? "private" : "public";
  if (value !== "public" && value !== "private" && value !== "internal") {
    throw new VisibilityError("GitHub trả visibility không hợp lệ; giữ nguyên trạng thái kho.");
  }
  return value;
}
function assertIdentity(station: Station, info: RepoInfo | null): asserts info is RepoInfo {
  if (!info) throw new VisibilityError("Không tìm thấy kho hoặc PAT không có quyền truy cập kho private.");
  if (!Number.isSafeInteger(info.id) || info.id <= 0 || typeof info.full_name !== "string"
      || info.full_name.toLowerCase() !== slugOf(station) || typeof info.private !== "boolean"
      || (station.githubId !== undefined && station.githubId !== info.id)) {
    throw new VisibilityError("Định danh kho GitHub không khớp sổ đăng ký; kiểm tra kho trước khi đổi visibility.");
  }
}

function sameTarget(left: Station, right: Station): boolean {
  return slugOf(left) === slugOf(right) && left.githubId === right.githubId
    && left.workerId === right.workerId && left.pat === right.pat
    && left.workflowFile === right.workflowFile && !right.primaryDeferred;
}

/** Backend-owned convergence loop: no workflow dispatch, cancellation or worker execution. */
export async function runGithubVisibilitySchedule(overrides: Partial<GithubVisibilityDependencies> = {}): Promise<GithubVisibilityRun> {
  const deps = { ...production, ...overrides };
  const started = deps.now();
  const deadline = started + 50_000;
  const operationDeadline = deadline - 3_000; // leave time for the durable operator receipt
  const result: GithubVisibilityRun = {
    ok: true, message: "", lastRunAt: new Date(started).toISOString(), desiredVisibility: null,
    checked: 0, changed: 0, failed: 0, skipped: 0, results: [],
  };
  let runLease: GithubSessionLease | null = null;
  try {
    runLease = await deps.acquireRun(deadline);
    if (!runLease) return { ...result, busy: true, message: "Một lượt áp dụng lịch visibility khác đang chạy." };
    const initial = await deps.readSettings(operationDeadline);
    result.desiredVisibility = desiredGithubVisibility(initial.githubVisibilitySchedule, deps.now());
    if (result.desiredVisibility === null) return { ...result, disabled: true, message: "Lịch visibility đang tắt; giữ nguyên trạng thái hiện tại của các repo." };

    // enabled controls nurturing, not ownership. Both worker and adViewer repos are included.
    const groups = new Map<string, Station[]>();
    for (const station of initial.githubStations) {
      if (station.primaryDeferred) { result.skipped++; continue; }
      const slug = slugOf(station);
      groups.set(slug, [...(groups.get(slug) ?? []), station]);
    }
    let targets = [...groups.entries()];
    // Resume after the last attempted target so a slow/failing early repo cannot starve the rest.
    const lastSlug = initial.githubVisibilityStatus.results.at(-1)?.slug;
    const lastIndex = targets.findIndex(([slug]) => slug === lastSlug);
    if (lastIndex >= 0) targets = [...targets.slice(lastIndex + 1), ...targets.slice(0, lastIndex + 1)];

    for (let index = 0; index < targets.length; index++) {
      if (deps.now() >= operationDeadline - 1_000) { result.skipped += targets.length - index; break; }
      const [slug, matches] = targets[index];
      const entry = { slug, ok: false, changed: false, note: "", checkedAt: new Date(deps.now()).toISOString() };
      let stationLease: GithubSessionLease | null = null;
      try {
        if (matches.length !== 1) throw new VisibilityError("Kho được đăng ký trùng; xử lý các mục trùng trước khi áp dụng lịch.");
        stationLease = await deps.acquireStation(matches[0], operationDeadline);
        if (!stationLease) { result.skipped++; continue; }
        await runLease.assertHeld({ deadlineAt: operationDeadline });
        await stationLease.assertHeld({ deadlineAt: operationDeadline });
        const fresh = await deps.readSettings(operationDeadline);
        const registered = fresh.githubStations.filter(station => slugOf(station) === slug && !station.primaryDeferred);
        if (registered.length !== 1 || !sameTarget(matches[0], registered[0])) {
          throw new VisibilityError("Thông tin kho vừa thay đổi; hệ thống sẽ kiểm tra lại ở lượt sau.");
        }
        const station = registered[0];
        let desired = desiredGithubVisibility(fresh.githubVisibilitySchedule, deps.now());
        if (desired === null) { result.skipped += targets.length - index; break; }
        const remote = deps.remote(station, operationDeadline);
        const info = await remote.info(station.owner, station.repo);
        assertIdentity(station, info);
        if (!await remote.workflowExists(station)) throw new VisibilityError("Không tìm thấy workflow đã đăng ký; giữ nguyên visibility của kho.");
        // Re-read after network latency and before PATCH; the save path also shares the run lease.
        const latest = await deps.readSettings(operationDeadline);
        const latestMatches = latest.githubStations.filter(item => slugOf(item) === slug && !item.primaryDeferred);
        if (latestMatches.length !== 1 || !sameTarget(station, latestMatches[0])) {
          throw new VisibilityError("Thông tin kho vừa thay đổi; hệ thống sẽ kiểm tra lại ở lượt sau.");
        }
        await runLease.assertHeld({ deadlineAt: operationDeadline });
        await stationLease.assertHeld({ deadlineAt: operationDeadline });
        desired = desiredGithubVisibility(latest.githubVisibilitySchedule, deps.now());
        if (desired === null) { result.skipped += targets.length - index; break; }
        result.desiredVisibility = desired;
        if (observedVisibility(info) !== desired) {
          await remote.setVisibility(station, desired);
          const verified = await remote.info(station.owner, station.repo);
          assertIdentity(station, verified);
          if (verified.id !== info.id || observedVisibility(verified) !== desired) {
            throw new VisibilityError("GitHub chưa xác nhận visibility mong muốn; hệ thống sẽ kiểm tra và thử lại ở lượt sau.");
          }
          entry.changed = true;
        }
        await deps.updateSettings(current => {
          const target = current.githubStations.find(item => slugOf(item) === slug && sameTarget(station, item));
          if (target) target.primaryVisibility = desired!;
        }, operationDeadline);
        entry.ok = true;
        entry.note = entry.changed ? "Đã chuyển repo thành " + desired + " và xác minh trên GitHub."
          : "Repo đã ở trạng thái " + desired + ".";
      } catch (error) {
        entry.note = safeError(error);
      } finally {
        await stationLease?.release().catch(() => {});
      }
      result.results.push(entry);
      result.checked++;
      if (entry.ok) { if (entry.changed) result.changed++; }
      else result.failed++;
    }
    result.ok = result.failed === 0 && result.skipped === initial.githubStations.filter(station => station.primaryDeferred).length;
    result.message = "Đã kiểm tra " + result.checked + " repo; đổi " + result.changed + ", lỗi " + result.failed + ", bỏ qua/chờ lượt sau " + result.skipped + ".";
    await deps.updateSettings(current => {
      current.githubVisibilityStatus = {
        lastRunAt: result.lastRunAt, desiredVisibility: result.desiredVisibility,
        checked: result.checked, changed: result.changed, failed: result.failed, skipped: result.skipped, results: result.results,
      };
    }, deadline);
    return result;
  } catch {
    return { ...result, ok: false, message: "Chưa hoàn tất lượt áp dụng lịch visibility; kiểm tra kết nối backend/database rồi thử lại." };
  } finally {
    await runLease?.release().catch(() => {});
  }
}
