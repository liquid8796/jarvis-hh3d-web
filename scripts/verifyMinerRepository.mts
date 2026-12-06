import assert from "node:assert/strict";
import { DEFAULT_DAILY_PUSHES } from "../src/lib/validation/githubStations";
import { createHash } from "node:crypto";
import {
  buildWorkflowOnlyPayload, filesystemPayloadSource, gitBlobSha, renderWorkflow,
} from "./khoiloiPayload.mjs";
import { MINER_PROJECT_PATH } from "./minerPayload.mjs";
import { renderMinerWorkflow, matchesMinerWorkflow } from "../src/lib/validation/minerContract.mjs";
import { normalizeGithubProvisionInput } from "../src/lib/validation/githubProvisioning";
import { deployMinerRepository, type MinerRepositoryTransport } from "./deployMinerRepository";
import { dispatchGithubWorkflowManually, setGithubWorkflowEnabledManually } from "../src/lib/services/githubManualDispatch";
import { productionGithubProvisionDependencies } from "../src/lib/services/githubProvisioning";
import { syncMinerRepository, type MinerRepositorySyncDependencies } from "../src/lib/services/minerRepositorySync";
import type { AppSettings } from "../src/lib/services/settings";

const bytes = Buffer.concat([Buffer.from([1, 5, 0]), Buffer.alloc(32)]);
const wallet = "Q" + bytes.toString("hex") + createHash("sha256").update(bytes).digest().subarray(-4).toString("hex");
const minerConfig = { wallet, pool: "de.qrl.herominers.com:1166", threads: 2 };
const station = { owner: "fixture-owner", repo: "qrl-fixture", workerId: "fixture-miner", workflowFile: "qrl-miner.yml", minerConfig };
const source = filesystemPayloadSource(process.cwd());
const files = buildWorkflowOnlyPayload({ source, ...station, purpose: "miner" }) as Map<string, Buffer>;
const workflowPath = ".github/workflows/" + station.workflowFile;
assert.deepEqual(JSON.parse(files.get("qrl-miner/settings.json")!.toString()), minerConfig);
assert.throws(() => buildWorkflowOnlyPayload({ source, ...station, purpose: "miner", workflowFile: "../../outside.yml" }));
assert.ok(files.has(MINER_PROJECT_PATH) && files.has("qrl-miner/miner.mjs") && files.has("qrl-miner/qrlMinerSupervisor.mjs"));
assert.ok([...files.keys()].every(name => name.startsWith("qrl-miner/") || name === workflowPath));
const workflow = files.get(workflowPath)!.toString("utf8");
assert.equal(matchesMinerWorkflow(workflow), true);
assert.equal(renderWorkflow({ template: "", ...station, purpose: "miner" }), renderMinerWorkflow());
assert.ok(!workflow.includes("WORKER_TOKEN") && !workflow.includes("node --test") && !workflow.includes("node --check"));
for (const required of ['cron: "0 */4 * * *"', "actions: write", "cancel-in-progress: false", "QRL_MAX_LIFETIME_MS", "QRL_SELF_UPDATE", "/dispatches", "runtime.tgz"]) assert.ok(workflow.includes(required), required);
const normalized = normalizeGithubProvisionInput({ pat: "fixture-pat", purpose: "adViewer" });
assert.equal(normalized.purpose, "miner");
assert.equal(normalized.dailyPushes, DEFAULT_DAILY_PUSHES);
assert.equal(normalized.workflowFile, station.workflowFile);
const generatedName = await productionGithubProvisionDependencies.generateRepoName(
  "fixture-owner", { now: Date.now, deadlineAt: Date.now() + 10_000 }, [], "miner",
);
assert.match(generatedName, /^qrl-miner-[a-f0-9]{10}$/);

function transport(options: { current?: boolean; unmanaged?: boolean; wrongId?: boolean; truncated?: boolean; legacy?: "managed" | "unrelated" } = {}) {
  const events: Array<{ method: string; endpoint: string; body?: Record<string, unknown> }> = [];
  let head = "a".repeat(40);
  const remote = options.current ? new Map([...files].map(([name, data]) => [name, gitBlobSha(data)])) : new Map<string, string>();
  remote.set("README.md", "f".repeat(40));
  if (options.legacy) remote.set(".github/workflows/qrl-source-checks.yml", "c".repeat(40));
  if (options.unmanaged) remote.set("qrl-miner/operator.txt", "e".repeat(40));
  if (options.wrongId) remote.set(MINER_PROJECT_PATH, "0".repeat(40));
  const request: MinerRepositoryTransport = async (method, endpoint, _expected, body) => {
    events.push({ method, endpoint, body });
    if (method === "GET" && endpoint.includes("/git/ref/heads/")) return { object: { sha: head } };
    if (method === "GET" && endpoint.includes("/git/commits/")) return { tree: { sha: "b".repeat(40) } };
    if (method === "GET" && endpoint.includes("/git/trees/")) return {
      truncated: !!options.truncated, tree: [...remote].map(([name, sha]) => ({ path: name, sha, type: "blob" })),
    };
    if (method === "GET" && endpoint.includes("/git/blobs/")) {
      if (options.legacy && endpoint.endsWith("c".repeat(40))) return { encoding: "base64", content: Buffer.from(options.legacy === "managed" ? "# jarvis-qrl-source-checks-v1\r\nname: old checks\r\n" : "name: user-owned checks\n").toString("base64") };
      const marker = JSON.parse(files.get(MINER_PROJECT_PATH)!.toString("utf8"));
      if (options.wrongId) marker.workerId = "another-operator";
      return { encoding: "base64", content: Buffer.from(JSON.stringify(marker)).toString("base64") };
    }
    if (method === "POST" && endpoint.endsWith("/git/blobs")) return { sha: gitBlobSha(Buffer.from(String(body!.content), "base64")) };
    if (method === "POST" && endpoint.endsWith("/git/trees")) return { sha: "c".repeat(40) };
    if (method === "POST" && endpoint.endsWith("/git/commits")) return { sha: "d".repeat(40) };
    if (method === "PATCH" && endpoint.includes("/git/refs/")) { assert.equal(body!.force, false); head = String(body!.sha); return {}; }
    if (method === "PATCH") return {};
    if (method === "GET") return { description: "QRL miner with scheduled GitHub Actions runtime and automatic updates." };
    throw new Error("Unexpected repository operation.");
  };
  return { events, request };
}
const common = { station, source, branch: "main", beforeDescription: "QRL miner with scheduled GitHub Actions runtime and automatic updates." };
const preview = transport();
await deployMinerRepository({ ...common, request: preview.request, dryRun: true });
assert.ok(preview.events.every(event => event.method === "GET"));
const publish = transport();
assert.equal((await deployMinerRepository({ ...common, request: publish.request })).state, "đã đẩy");
const treeWrite = publish.events.find(event => event.method === "POST" && event.endpoint.endsWith("/git/trees"))!;
assert.equal(treeWrite.body!.base_tree, "b".repeat(40));
assert.ok((treeWrite.body!.tree as Array<{ path: string; sha: string }>).every(entry => files.has(entry.path) && entry.sha));
assert.ok(publish.events.every(event => !event.endpoint.includes("/dispatches") && !event.endpoint.includes("/enable") && !event.endpoint.includes("/cancel")));
const current = transport({ current: true });
assert.equal((await deployMinerRepository({ ...common, request: current.request })).state, "đã đúng bản");
assert.ok(current.events.every(event => event.method === "GET"));
for (const legacy of ["managed", "unrelated"] as const) {
  const remote = transport({ legacy });
  await deployMinerRepository({ ...common, request: remote.request });
  const tree = remote.events.find(event => event.method === "POST" && event.endpoint.endsWith("/git/trees"))!;
  const removed = (tree.body!.tree as Array<{ path: string; sha: string | null }>).some(entry => entry.path === ".github/workflows/qrl-source-checks.yml" && entry.sha === null);
  assert.equal(removed, legacy === "managed");
}
for (const option of [{ unmanaged: true }, { wrongId: true }, { truncated: true }]) {
  const blocked = transport(option);
  await assert.rejects(deployMinerRepository({ ...common, request: blocked.request }));
  assert.ok(blocked.events.every(event => event.method === "GET"));
}

const ciStation = { ...station, purpose: "miner" as const, enabled: true, primaryDeferred: false };
function ciTransport(safe: boolean) {
  const events: Array<{ url: string; method: string }> = [];
  let dispatched = false;
  const fetcher = (async (input, init) => {
    const url = String(input), method = init?.method || "GET";
    events.push({ url, method });
    if (url.includes("/contents/.github/workflows/")) return Response.json({
      encoding: "base64", content: Buffer.from(safe ? workflow : "jobs:\n  mining: unsupported\n").toString("base64"),
    });
    if (method === "PUT") return new Response(null, { status: 204 });
    if (method === "POST") { dispatched = true; return new Response(null, { status: 204 }); }
    if (url.includes("/runs?")) return Response.json({ workflow_runs: dispatched
      ? [{ id: 123, status: "queued", event: "workflow_dispatch", created_at: new Date().toISOString() }] : [] });
    if (url.includes("/actions/workflows/")) return Response.json({ state: "active" });
    return Response.json({ default_branch: "main" });
  }) as typeof fetch;
  return { fetcher, events };
}
const ci = ciTransport(true);
assert.equal((await setGithubWorkflowEnabledManually(ciStation, "fixture-pat", true, ci.fetcher)).ok, true);
assert.equal((await dispatchGithubWorkflowManually(ciStation, "fixture-pat", { fetcher: ci.fetcher, wait: async () => {} })).ok, true);
const unsafeCi = ciTransport(false);
assert.equal((await setGithubWorkflowEnabledManually(ciStation, "fixture-pat", true, unsafeCi.fetcher)).ok, false);
assert.equal((await dispatchGithubWorkflowManually(ciStation, "fixture-pat", { fetcher: unsafeCi.fetcher })).ok, false);
assert.ok(unsafeCi.events.every(event => event.method === "GET"));
console.log("PASS: Miner payload, legacy kind, operational workflow, guarded/idempotent repository deployment and explicit runtime controls; no external calls.");

for (const outcome of ["success", "wrong-id", "busy", "newer-config"] as const) {
  const remote = transport();
  let settings = { githubStations: [{ ...ciStation, githubId: 42, pat: "encrypted:fixture", lastPingNote: "original" }] } as AppSettings;
  let released = false, asserted = 0;
  const deps: MinerRepositorySyncDependencies = {
    read: async () => structuredClone(settings),
    mutate: async change => {
      if (outcome === "newer-config") { settings.githubStations[0].minerConfig!.threads = 1; settings.githubStations[0].lastPingNote = "newer"; }
      const draft = structuredClone(settings); change(draft); settings = draft;
    },
    acquire: async () => outcome === "busy" ? null : { assertHeld: async () => { asserted++; }, release: async () => { released = true; } },
    openPat: () => "fixture-pat", source: () => source,
    request: () => async (method, endpoint, expected, body) => endpoint === "/repos/fixture-owner/qrl-fixture" && method === "GET"
      ? { id: outcome === "wrong-id" ? 43 : 42, full_name: "fixture-owner/qrl-fixture", default_branch: "main", description: common.beforeDescription }
      : remote.request(method, endpoint, expected, body),
  };
  const result = await syncMinerRepository("fixture-owner/qrl-fixture", deps);
  assert.equal(result.ok, outcome === "success");
  if (outcome === "success") { assert.equal(settings.githubStations[0].lastPingOk, true); assert.ok(asserted > 0); }
  if (outcome === "wrong-id" || outcome === "busy") assert.ok(remote.events.every(event => event.method === "GET"));
  if (outcome === "newer-config") { assert.equal(settings.githubStations[0].minerConfig!.threads, 1); assert.equal(settings.githubStations[0].lastPingNote, "newer"); }
  assert.equal(released, outcome !== "busy");
}
console.log("PASS: Miner sync uses fresh config, validates repository identity, respects the lease and preserves newer edits.");
