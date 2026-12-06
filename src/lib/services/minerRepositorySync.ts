import { filesystemPayloadSource } from "../../../scripts/khoiloiPayload.mjs";
import { deployMinerRepository, type MinerRepositoryTransport } from "../../../scripts/deployMinerRepository";
import { normalizeMinerSettings } from "../../../scripts/minerSettings.mjs";
import { decryptSecret, isEncrypted } from "../crypto/secretBox";
import { acquireGithubProvisioningLease, mutateGithubState, type GithubSessionLease } from "./companionState";
import { readFreshGithubSettings } from "./githubProvisioning";
import { validatedMinerSettings } from "./minerValidation";
import type { AppSettings } from "./settings";
import { stationSlug } from "../validation/githubStations";

type Station = AppSettings["githubStations"][number];
export type MinerRepositorySyncDependencies = {
  read: (deadlineAt: number) => Promise<AppSettings>;
  mutate: (change: (settings: AppSettings) => void) => Promise<void>;
  acquire: (slug: string, workerId: string, deadlineAt: number) => Promise<Pick<GithubSessionLease, "assertHeld" | "release"> | null>;
  openPat: (stored: string) => string;
  source: () => ReturnType<typeof filesystemPayloadSource>;
  request: (pat: string, deadlineAt: number) => MinerRepositoryTransport;
};
const configKey = (station: Station) => JSON.stringify(normalizeMinerSettings(station.minerConfig));
const sameIdentity = (a: Station, b: Station) => stationSlug(a) === stationSlug(b) && a.workerId === b.workerId && a.githubId === b.githubId && a.purpose === "miner";

export const productionMinerRepositorySync: MinerRepositorySyncDependencies = {
  read: readFreshGithubSettings,
  mutate: mutateGithubState,
  acquire: acquireGithubProvisioningLease,
  openPat: stored => {
    if (!isEncrypted(stored)) throw new Error("PAT chưa được mã hóa hợp lệ.");
    return decryptSecret(stored);
  },
  source: () => filesystemPayloadSource(process.cwd()),
  request: (pat, deadlineAt) => async (method, endpoint, expected, body) => {
    const remaining = deadlineAt - Date.now();
    if (remaining <= 0) throw new Error("Đã hết thời gian đồng bộ repo; hãy thử lại.");
    const response = await fetch("https://api.github.com" + endpoint, {
      method, cache: "no-store", signal: AbortSignal.timeout(Math.min(10_000, remaining)),
      headers: {
        authorization: "Bearer " + pat, accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28", "user-agent": "jarvis-miner-settings-sync",
        ...(body ? { "content-type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!expected.includes(response.status)) throw new Error("GitHub HTTP " + response.status + "; cấu hình đang chờ đồng bộ.");
    if (response.status === 204) return {};
    return await response.json();
  },
};

/** Read fresh settings under the same owner/repository lease used by deletion and promotion. */
export async function syncMinerRepository(slug: string, deps = productionMinerRepositorySync): Promise<{ ok: boolean; message: string }> {
  const deadlineAt = Date.now() + 50_000;
  let lease: Awaited<ReturnType<MinerRepositorySyncDependencies["acquire"]>> = null;
  let target: Station | undefined;
  let desired: string | undefined;
  async function record(ok: boolean, note: string) {
    if (!target || !desired) return;
    const snapshot = target, expected = desired;
    await deps.mutate(settings => {
      const current = settings.githubStations.find(row => stationSlug(row) === slug);
      if (!current || !sameIdentity(current, snapshot) || configKey(current) !== expected) throw new Error("Cấu hình vừa thay đổi; dùng Đồng bộ repo để cập nhật bản mới nhất.");
      current.lastPingAt = new Date().toISOString();
      current.lastPingOk = ok;
      current.lastPingNote = note.slice(0, 500);
    });
  }
  try {
    const first = (await deps.read(deadlineAt)).githubStations.find(row => stationSlug(row) === slug);
    if (!first || first.purpose !== "miner" || first.primaryDeferred) return { ok: false, message: "Kho Miner chưa có repo chính để đồng bộ." };
    lease = await deps.acquire(slug, first.workerId, deadlineAt);
    if (!lease) return { ok: false, message: "Kho đang được xử lý; cấu hình đã lưu, dùng Đồng bộ repo để thử lại." };
    target = (await deps.read(deadlineAt)).githubStations.find(row => stationSlug(row) === slug);
    if (!target || !sameIdentity(target, first) || target.primaryDeferred) throw new Error("Định danh kho đã thay đổi; tải lại trang.");
    const config = validatedMinerSettings(target.minerConfig);
    desired = JSON.stringify(config);
    const transport = deps.request(deps.openPat(target.pat), deadlineAt);
    const request: MinerRepositoryTransport = async (method, endpoint, expected, body) => {
      if (method !== "GET") await lease!.assertHeld({ deadlineAt });
      return transport(method, endpoint, expected, body);
    };
    const base = "/repos/" + encodeURIComponent(target.owner) + "/" + encodeURIComponent(target.repo);
    const info = await request("GET", base, [200]) as { id?: number; full_name?: string; default_branch?: string; description?: string | null };
    if (info.full_name?.toLowerCase() !== slug.toLowerCase() || !info.default_branch
      || (target.githubId && info.id !== target.githubId)) throw new Error("Repo GitHub không khớp định danh đã đăng ký; chưa ghi gì.");
    await deployMinerRepository({
      station: { ...target, minerConfig: config }, branch: info.default_branch,
      source: deps.source(), request, beforeDescription: info.description,
    });
    await lease.assertHeld({ deadlineAt });
    const message = "Đã đồng bộ ví QRL, pool và CPU vào repo. Miner đang chạy sẽ nhận revision mới ở lượt kiểm tra tiếp theo; workflow mới dùng cấu hình đã lưu.";
    await record(true, message);
    return { ok: true, message };
  } catch (error) {
    const controlled = error instanceof Error && /^(?:GitHub HTTP|Cấu hình|Địa chỉ ví|PAT |Repo GitHub|Định danh|Đã hết)/.test(error.message);
    const message = controlled ? error.message : "Chưa xác nhận được đồng bộ repo. Cấu hình đã lưu; dùng Đồng bộ repo để thử lại.";
    try { await record(false, message); } catch { /* Keep newer configuration and metadata intact. */ }
    return { ok: false, message };
  } finally {
    if (lease) await lease.release().catch(() => {});
  }
}
