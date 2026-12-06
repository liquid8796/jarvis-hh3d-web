import { buildMinerPayload, MINER_PREFIX, MINER_PROJECT_PATH } from "./minerPayload.mjs";
import { gitBlobSha } from "./khoiloiPayload.mjs";

export type MinerRepositoryTransport = (
  method: "GET" | "POST" | "PUT" | "PATCH", endpoint: string,
  expected: readonly number[], body?: Record<string, unknown>,
) => Promise<unknown>;
type Reply = Record<string, any>;
const DESCRIPTION = "Standalone QRL miner source with configuration-only CI checks.";

/** Publish source and bounded software checks; never dispatch or run a miner. */
export async function deployMinerRepository(input: {
  station: { owner: string; repo: string; workerId: string; workflowFile: string; minerConfig?: unknown };
  branch: string; source: { read: (name: string) => Buffer }; request: MinerRepositoryTransport;
  dryRun?: boolean; aboutOnly?: boolean; beforeDescription?: string | null;
}): Promise<{ state: "đã đẩy" | "đã cập nhật" | "đã đúng bản" | "kế hoạch"; detail: string }> {
  const { station, request, source, branch } = input;
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(branch) || branch.includes("..")) throw new Error("Invalid miner repository branch.");
  const base = "/repos/" + encodeURIComponent(station.owner) + "/" + encodeURIComponent(station.repo);
  const files = buildMinerPayload({ source, workerId: station.workerId, workflowFile: station.workflowFile, minerConfig: station.minerConfig ?? {} }) as Map<string, Buffer>;
  const workflow = ".github/workflows/" + station.workflowFile;
  if ([...files.keys()].some(name => !name.startsWith(MINER_PREFIX) && name !== workflow)) throw new Error("Miner payload escaped its managed paths.");
  const descriptionChanged = input.beforeDescription !== DESCRIPTION;
  async function updateDescription() {
    if (!descriptionChanged) return;
    await request("PATCH", base, [200], { description: DESCRIPTION });
    const checked = await request("GET", base, [200]) as Reply;
    if (checked.description !== DESCRIPTION) throw new Error("Miner description was not verified.");
  }
  if (input.aboutOnly) {
    if (input.dryRun) return { state: "kế hoạch", detail: "Đối chiếu About kho mã QRL." };
    await updateDescription();
    return { state: descriptionChanged ? "đã cập nhật" : "đã đúng bản", detail: "About QRL đã xác minh." };
  }
  const refPath = base + "/git/ref/heads/" + branch;
  const ref = await request("GET", refPath, [200]) as Reply;
  const head = ref.object?.sha;
  if (typeof head !== "string" || !/^[a-f0-9]{40}$/.test(head)) throw new Error("Cannot identify miner repository head.");
  const commit = await request("GET", base + "/git/commits/" + head, [200]) as Reply;
  const treeSha = commit.tree?.sha;
  if (typeof treeSha !== "string") throw new Error("Missing miner base tree.");
  const tree = await request("GET", base + "/git/trees/" + treeSha + "?recursive=1", [200]) as Reply;
  if (tree.truncated || !Array.isArray(tree.tree)) throw new Error("Incomplete miner tree; no files changed.");
  const remote = new Map<string, string>();
  for (const row of tree.tree) if (row.type === "blob" && typeof row.path === "string" && typeof row.sha === "string") remote.set(row.path, row.sha);
  if ([...remote.keys()].some(name => name.startsWith(MINER_PREFIX))) {
    const markerSha = remote.get(MINER_PROJECT_PATH);
    if (!markerSha) throw new Error("Unmanaged qrl-miner directory; refusing to overwrite it.");
    const blob = await request("GET", base + "/git/blobs/" + markerSha, [200]) as Reply;
    if (blob.encoding !== "base64" || typeof blob.content !== "string") throw new Error("Invalid QRL manifest.");
    let marker: Reply;
    try { marker = JSON.parse(Buffer.from(blob.content, "base64").toString("utf8")) as Reply; }
    catch { throw new Error("Invalid QRL project manifest."); }
    if (marker.managedBy !== "jarvis-qrl-miner" || marker.purpose !== "miner" || marker.workerId !== station.workerId) throw new Error("QRL manifest identity mismatch; no files changed.");
  }
  const changed = [...files].filter(([name, data]) => remote.get(name) !== gitBlobSha(data));
  if (input.dryRun) return { state: "kế hoạch", detail: "Mã QRL/CI: " + changed.length + " tệp đổi; giữ mọi tệp khác." };
  if (changed.length === 0) {
    await updateDescription();
    return { state: descriptionChanged ? "đã cập nhật" : "đã đúng bản", detail: "Mã QRL/CI đã khớp; không điều khiển tiến trình đào." };
  }
  const entries = [];
  for (const [name, data] of changed) {
    const blob = await request("POST", base + "/git/blobs", [201], { content: data.toString("base64"), encoding: "base64" }) as Reply;
    if (blob.sha !== gitBlobSha(data)) throw new Error("QRL blob verification failed.");
    entries.push({ path: name, mode: "100644", type: "blob", sha: blob.sha });
  }
  const nextTree = await request("POST", base + "/git/trees", [201], { base_tree: treeSha, tree: entries }) as Reply;
  if (typeof nextTree.sha !== "string") throw new Error("Cannot create QRL source tree.");
  const next = await request("POST", base + "/git/commits", [201], {
    message: "feat(miner): update standalone QRL source", tree: nextTree.sha, parents: [head],
  }) as Reply;
  if (typeof next.sha !== "string") throw new Error("Cannot create QRL source commit.");
  await request("PATCH", base + "/git/refs/heads/" + branch, [200], { sha: next.sha, force: false });
  const verified = await request("GET", refPath, [200]) as Reply;
  if (verified.object?.sha !== next.sha) throw new Error("QRL source update not verified; check before retrying.");
  await updateDescription();
  return { state: "đã đẩy", detail: changed.length + " tệp mã QRL/CI đã cập nhật và xác minh." };
}
