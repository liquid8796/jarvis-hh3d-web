import assert from "node:assert/strict";
import { githubPrimaryStationFingerprint } from "../src/lib/validation/githubPrimaryDeletion";
import { DEFAULT_DAILY_PUSHES } from "../src/lib/validation/githubStations";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { provisionGithubStation, type GithubProvisionDependencies, type GithubProvisionContext } from "../src/lib/services/githubProvisioning";
import type { AppSettings } from "../src/lib/services/settings";
import type { GithubStationFormDependencies, GithubStationFormResult } from "../src/lib/services/githubStationForms";

// Execute the real exported Next actions and form boundary, replacing only external effects.
const root = process.cwd();
const mocks: Record<string, string> = {
  "next/cache": "export const revalidatePath = path => globalThis.__stationFixture.events.push('invalidate:' + path);",
  "@/lib/auth/guards": "export const requireAdmin = async () => { globalThis.__stationFixture.events.push('auth'); return {}; };",
  "@/lib/auth/permissions": "export const hasPermission = (_user, permission) => { if(permission !== 'github_station.manage') throw Error('wrong permission'); globalThis.__stationFixture.events.push('permission'); return globalThis.__stationFixture.allowed; };",
  "@/lib/crypto/secretBox": "export const encryptSecret = pat => globalThis.__stationFixture.deps.encrypt(pat); export const isEncrypted = pat => globalThis.__stationFixture.deps.isEncrypted(pat); export const decryptSecret = value => value === \"encrypted:old\" ? \"offline-fixture-pat-never-log\" : \"decoded\";",
  "@/lib/services/githubManualDispatch": "export const dispatchGithubWorkflowManually = async () => { globalThis.__stationFixture.events.push('ci-dispatch'); return {ok:true,message:'CI fixture'}; }; export const setGithubWorkflowEnabledManually = async (_station,_pat,enabled) => { globalThis.__stationFixture.events.push(enabled?'ci-enable':'ci-disable'); return {ok:true,message:'CI fixture'}; };",
  "@/lib/services/settings": "export const getAppSettings = () => globalThis.__stationFixture.deps.getSettings();",
  "@/lib/services/companionState": "export const mutateGithubState = change => globalThis.__stationFixture.deps.mutate(change); export const acquireGithubAutoscaleLease = async () => { globalThis.__stationFixture.events.push('autoscale-lease'); return { release: async () => {} }; };",
  "@/lib/services/githubProvisioning": "export const provisionGithubStation = input => globalThis.__stationFixture.deps.provision(input); export const productionGithubProvisionDependencies = { whoami: (pat,budget) => globalThis.__stationFixture.deps.whoami(pat,budget) };",
  "@/lib/services/githubPrimaryDeletion": "export const deletePrimaryGithubStation = (slug,expectedStation) => globalThis.__stationFixture.deps.deletePrimary(slug,expectedStation);",
  "@/lib/services/githubStations": "export const pingStationBySlug = slug => globalThis.__stationFixture.deps.ping(slug); export const runCompanionNurture = async options => { globalThis.__stationFixture.events.push('nurture-purpose:' + options.purpose); return {checked:1,pushed:1,completed:1,failed:0,skipped:0,results:[]}; }; export const runKeepalive = async options => { globalThis.__stationFixture.events.push('keepalive-purpose:' + options.purpose); return {checked:1,committed:0,failed:0,skipped:0,results:[]}; };",
  "@/lib/services/minerRepositorySync": "export const syncMinerRepository = slug => globalThis.__stationFixture.deps.publishMiner(slug);",
};
const bundle = await build({ entryPoints: [resolve(root, "src/app/actions/githubStations.ts")], bundle: true, write: false, platform: "node", format: "cjs", plugins: [{
  name: "offline-action-effects",
  setup(builder) {
    builder.onResolve({ filter: /^(?:@\/|next\/)/ }, ({ path }) => path in mocks
      ? { path, namespace: "mock" }
      : { path: resolve(root, "src", path.slice(2)) + ".ts" });
    builder.onLoad({ filter: /.*/, namespace: "mock" }, ({ path }) => ({ contents: mocks[path], loader: "js" }));
  },
}] });
type ActionResult = GithubStationFormResult & { deleted?: number; matched?: number; selectedSlug?: string; detached?: boolean };
type Action = (previous: GithubStationFormResult | null, form: FormData) => Promise<ActionResult>;
const module = { exports: {} as Record<"provisionGithubStationAction" | "updateGithubStationAction" | "saveGithubStationAction" | "deleteGithubStationAction" | "runGithubStationWorkflowAction" | "toggleGithubStationWorkflowAction" | "syncMinerRepositoryAction" | "runKeepaliveAction", Action> };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), module, module.exports);
const actions = module.exports;
const pat = "offline-fixture-pat-never-log";
const walletBytes = Buffer.concat([Buffer.from([1, 5, 0]), Buffer.alloc(32)]);
const wallet = "Q" + walletBytes.toString("hex") + createHash("sha256").update(walletBytes).digest().subarray(-4).toString("hex");
function form(values: Record<string, string | undefined>) { const data = new FormData(); for (const [key, value] of Object.entries(values)) if (value !== undefined) data.set(key, value); return data; }
function station(provisionedBy?: "jarvis", primaryDeferred = false): AppSettings["githubStations"][number] {
  return { owner: "FixtureOwner", repo: "existing-repo", workflowFile: "linh-su.yml", purpose: "worker", workerId: "existing-repo", pat: "encrypted:old",
    provisionedBy, primaryDeferred, primaryVisibility: "public", githubId: provisionedBy && !primaryDeferred ? 42 : undefined, initialCommitSha: provisionedBy && !primaryDeferred ? "initial-sha" : undefined,
    enabled: true, dailyPushes: 7, lastPingAt: null, lastCommitAt: "2026-09-01T00:00:00Z", lastPingOk: null, lastPingNote: "old", workflowState: "active",
    companionRepos: [{ repo: "software-one", lastNurtureDay: "2026-09-11", pushesToday: 2, lastPushAt: null, lastPushOk: true, lastPushNote: "saved", managedBy: "ollama", topic: "kept" }],
    companionCountOverride: 3, allowCompanionFork: true, allowCompanionDelete: false, nurtureNextAt: "2026-09-12T00:00:00Z", nurtureLastNote: "runtime", nurturePending: undefined,
  };
}
function fixture(provisionedBy?: "jarvis", primaryDeferred = false) {
  const events: string[] = [];
  const f = {
    allowed: true, events, settings: { githubStations: [station(provisionedBy, primaryDeferred)] } as AppSettings,
    beforeMutation: () => {}, normalized: undefined as GithubProvisionContext | undefined, submitted: undefined as Parameters<GithubStationFormDependencies["provision"]>[0] | undefined,
    probeStatus: 404, warning: false,
    deps: {} as GithubStationFormDependencies,
  };
  const lifecycle: GithubProvisionDependencies = {
    generateRepoName: async () => { events.push("llm-name"); return "random-project"; },
    generateWorkerId: async () => { events.push("worker-id"); return "worker-identity"; },
    listKhoiloiNames: async () => { events.push("khoiloi-names"); return ["sect-worker"]; },
    whoami: async () => { events.push("whoami-create"); return { login: "FixtureOwner", scopes: "repo,workflow,delete_repo" }; },
    checkScopes: async () => {}, localPreflight: async (ctx) => { f.normalized = ctx; return { directory: "offline", encryptedPat: "encrypted:new", workerToken: "fixture-worker-token" }; },
    checkSettings: async () => {}, checkWorker: async () => {}, probe: async () => ({ status: f.probeStatus }),
    acquireLease: async () => ({ assertHeld: async () => {}, release: async () => {} }),
    stage: async () => ({ initialCommitSha: "test-sha" }), create: async () => { events.push("create"); return { status: 201, githubId: 123 }; },
    push: async () => {}, setSecret: async () => {}, register: async () => { events.push("register"); },
    registerDeferred: async () => { events.push("register-deferred"); },
    cleanupSnapshot: async () => ({ githubId: 123, head: "test-sha", referenced: false }), deleteRepo: async () => { events.push("delete"); },
    dispatch: async () => { if (f.warning) throw Error(pat + " child stderr"); }, ping: async () => {}, nurture: async () => {}, dispose: async () => {},
  };
  f.deps = {
    requireManage: async () => {},
    provision: async (input) => { events.push("provision"); f.submitted = input; return provisionGithubStation(input, lifecycle); },
    getSettings: async () => { events.push("read"); return structuredClone(f.settings); },
    mutate: async (change) => { events.push("mutate"); f.beforeMutation(); const draft = structuredClone(f.settings); change(draft); f.settings = draft; },
    whoami: async (_pat, budget) => { events.push("whoami-update"); assert.ok(budget.deadlineAt > budget.now()); return { login: "fixtureowner" }; },
    encrypt: () => { events.push("encrypt"); return "encrypted:new"; }, isEncrypted: (value) => value.startsWith("encrypted:"),
    ping: async () => { events.push("ping"); return { ok: true }; }, invalidate: () => {},
    publishMiner: async slug => { events.push("publish-miner:" + slug); return { ok: true, message: "Đã đồng bộ" }; },
  };
  (f.deps as GithubStationFormDependencies & { deletePrimary: (slug: string, expectedStation: string) => Promise<ActionResult> }).deletePrimary = async (slug, expectedStation) => {
    events.push(`delete-primary:${slug}:${expectedStation}`);
    return { ok: true, message: "Đã xóa kho đang chọn.", deleted: 1, matched: 1, selectedSlug: slug };
  };
  (globalThis as typeof globalThis & { __stationFixture?: typeof f }).__stationFixture = f;
  return f;
}

for (const name of ["provisionGithubStationAction", "updateGithubStationAction", "saveGithubStationAction"] as const) {
  const f = fixture(); f.allowed = false;
  assert.equal((await actions[name](null, form({ pat, slug: "FixtureOwner/existing-repo" }))).ok, false);
  assert.deepEqual(f.events, ["auth", "permission"], `${name} must authorize before any external call`);
}
{
  const f = fixture(); f.allowed = false;
  await assert.rejects(() => actions.syncMinerRepositoryAction(null, form({ slug: "FixtureOwner/existing-repo" })));
  assert.deepEqual(f.events, ["auth", "permission"]);
}
{
  const f = fixture(); f.allowed = false;
  await assert.rejects(() => actions.deleteGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo" })));
  assert.deepEqual(f.events, ["auth", "permission"], "delete must authorize before calling the selected deletion service");
}
{
  const f = fixture();
  const selected = githubPrimaryStationFingerprint(f.settings.githubStations[0]);
  const result = await actions.deleteGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo", expectedStation: selected }));
  assert.deepEqual(result, { ok: true, message: "Đã xóa kho đang chọn.", deleted: 1, matched: 1, selectedSlug:"FixtureOwner/existing-repo" });
  assert.deepEqual(f.events, [
    "auth", "permission", "delete-primary:FixtureOwner/existing-repo:" + selected,
    "invalidate:/admin", "invalidate:/admin/github/[owner]/[repo]",
  ]);
}
{
  const f = fixture();
  const result = await actions.provisionGithubStationAction(null, form({ pat, repo: "", workflowFile: "", dailyPushes: "", owner: "forged-owner", workerId: "forged-worker", companionRepos: "forged-companion" }));
  assert.equal(result.ok, true);
  assert.equal(result.slug, "FixtureOwner/random-project");
  assert.deepEqual(f.submitted, { pat, repo: "", workflowFile: "", dailyPushes: "", visibility: "", deferPrimary: false, purpose: "worker" });
  assert.equal(f.normalized?.dailyPushes, 5); assert.equal(f.normalized?.workflowFile, "linh-su.yml"); assert.equal(f.normalized?.workerId, "worker-identity");
  assert.equal(f.events.filter(event => event === "llm-name").length, 1);
  assert.deepEqual(f.events.slice(0, 7), ["auth", "permission", "provision", "whoami-create", "khoiloi-names", "llm-name", "worker-id"]);
}
{
  const f = fixture();
  const result = await actions.provisionGithubStationAction(null, form({
    pat,
    repo: "future-primary",
    dailyPushes: "3",
    deferPrimary: "on",
  }));
  assert.equal(result.ok, true);
  assert.match(result.message, /repo phụ/);
  assert.equal(f.submitted?.deferPrimary, true);
  assert.ok(f.events.includes("register-deferred"));
  assert.ok(!f.events.includes("create") && !f.events.includes("register"));
}
{
  const f = fixture(); f.probeStatus = 200;
  const result = await actions.provisionGithubStationAction(null, form({ pat, repo: "already-exists", workflowFile: "custom.yaml", dailyPushes: "0" }));
  assert.equal(result.ok, false); assert.match(result.message, /đã tồn tại/); assert.equal(result.slug, "FixtureOwner/already-exists");
  assert.ok(!f.events.includes("create") && !f.events.includes("register"));
}
{
  const f = fixture(); f.warning = true;
  const result = await actions.provisionGithubStationAction(null, form({ pat, repo: "new-project" }));
  assert.equal(result.ok, true); assert.ok(result.warnings?.length); assert.equal(result.slug, "FixtureOwner/new-project");
  assert.ok(!f.events.includes("llm-name"), "explicit form name bypasses Ollama");
  assert.ok(!JSON.stringify(result).includes(pat) && !JSON.stringify(result).includes("child stderr"));
}
{
  const f = fixture();
  const result = await actions.provisionGithubStationAction(null, form({ pat, repo: "sect-worker" }));
  assert.equal(result.ok, false);
  assert.match(result.message, /trùng tên khôi lỗi/);
  assert.ok(!f.events.includes("create") && !f.events.includes("local-preflight"));
}
{
  const f = fixture(); f.deps.provision = async () => { throw Error(pat + " raw child stderr"); };
  const result = await actions.provisionGithubStationAction(null, form({ pat }));
  assert.equal(result.ok, false); assert.equal(result.stage, "attention"); assert.ok(!JSON.stringify(result).includes(pat)); assert.ok(!JSON.stringify(result).includes("stderr"));
}
{
  const f = fixture();
  f.deps.provision = async () => ({
    ok: false,
    stage: "preflight",
    message: `Classic PAT ${pat} còn thiếu scope: delete_repo.`,
    warnings: [`Không được lộ ${pat}.`],
    failureCode: "github_scopes_missing",
    diagnosticId: "0123456789abcdef",
  });
  const result = await actions.provisionGithubStationAction(null, form({ pat }));
  assert.equal(result.failureCode, "github_scopes_missing");
  assert.equal(result.diagnosticId, "0123456789abcdef");
  assert.match(result.message, /\[PAT đã ẩn\].*delete_repo/);
  assert.ok(!JSON.stringify(result).includes(pat));
}
for (const values of [{ pat: "" }, { pat: "has whitespace" }, { pat, dailyPushes: "25" }, { pat, workflowFile: "../bad.yml" }]) {
  const f = fixture();
  assert.equal((await actions.provisionGithubStationAction(null, form(values))).ok, false);
  assert.ok(!f.events.includes("whoami-create") && !f.events.includes("create"));
}
{
  const f = fixture("jarvis", true);
  f.settings.githubStations[0].workerId = "reserved-worker";
  const result = await actions.updateGithubStationAction(null, form({
    slug: "FixtureOwner/existing-repo",
    deferPrimaryPresent: "1",
    dailyPushes: "4",
  }));
  assert.equal(result.ok, true);
  assert.equal(f.submitted?.activateDeferredSlug, "FixtureOwner/existing-repo");
  assert.equal(f.submitted?.workerId, "reserved-worker");
  assert.equal(f.submitted?.pat, pat);
  assert.ok(f.events.includes("provision") && f.events.includes("create") && f.events.includes("register"));
  assert.ok(!f.events.includes("mutate"));
}
{
  const f = fixture("jarvis", true);
  f.settings.githubStations[0].workerId = "reserved-worker";
  const result = await actions.updateGithubStationAction(null, form({
    slug: "FixtureOwner/existing-repo",
    deferPrimaryPresent: "1",
    deferPrimary: "on",
    dailyPushes: "6",
  }));
  assert.equal(result.ok, true);
  assert.equal(f.settings.githubStations[0].primaryDeferred, true);
  assert.equal(f.settings.githubStations[0].dailyPushes, 6);
  assert.ok(f.events.includes("mutate"));
  assert.ok(!f.events.includes("provision"));
}
{
  const f = fixture("jarvis");
  f.beforeMutation = () => {
    const row = f.settings.githubStations[0]; row.lastPingNote = "fresh runtime"; row.companionRepos[0].pushesToday = 4;
    row.dailyPushes = 9; row.enabled = false; row.nurtureLastNote = "fresh nurture";
  };
  const result = await actions.updateGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo", owner: "forged", repo: "forged", companionRepos: "forged", pat }));
  assert.equal(result.ok, true);
  const row = f.settings.githubStations[0];
  assert.equal(row.owner, "FixtureOwner"); assert.equal(row.repo, "existing-repo"); assert.equal(row.pat, "encrypted:new");
  assert.equal(row.dailyPushes, 9); assert.equal(row.enabled, false); assert.equal(row.lastPingNote, "fresh runtime"); assert.equal(row.companionRepos[0].pushesToday, 4);
  assert.equal(row.companionRepos[0].repo, "software-one"); assert.equal(row.provisionedBy, "jarvis"); assert.equal(row.githubId, 42); assert.equal(row.initialCommitSha, "initial-sha"); assert.equal(row.nurtureLastNote, "fresh nurture");
  assert.ok(f.events.indexOf("whoami-update") < f.events.indexOf("encrypt")); assert.ok(!f.events.includes("provision"));
}
for (const change of [{ workerId: "forged-worker" }, { workflowFile: "different.yaml" }]) {
  const f = fixture("jarvis");
  assert.equal((await actions.updateGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo", ...change }))).ok, false);
  assert.ok(!f.events.includes("mutate") && !f.events.includes("provision"));
}
{
  const f = fixture(); f.deps.whoami = async () => ({ login: "DifferentOwner" });
  const result = await actions.updateGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo", pat }));
  assert.equal(result.ok, false); assert.match(result.message, /không thuộc/); assert.ok(!f.events.includes("encrypt") && !f.events.includes("mutate"));
}
{
  const f = fixture(); f.deps.whoami = async () => { throw Error(pat + " raw HTTP output"); };
  const result = await actions.updateGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo", pat }));
  assert.equal(result.ok, false); assert.ok(!JSON.stringify(result).includes(pat)); assert.ok(!f.events.includes("mutate"));
}
{
  const f = fixture();
  const result = await actions.updateGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo", workflowFile: "corrected.yaml", workerId: "correct-worker", dailyPushes: "0", enabledPresent: "1" }));
  assert.equal(result.ok, true); assert.equal(f.settings.githubStations[0].workflowFile, "corrected.yaml"); assert.equal(f.settings.githubStations[0].workerId, "correct-worker");
  assert.equal(f.settings.githubStations[0].dailyPushes, 0); assert.equal(f.settings.githubStations[0].enabled, false); assert.equal(f.settings.githubStations[0].pat, "encrypted:old");
  assert.ok(!f.events.includes("whoami-update") && !f.events.includes("provision"));
}
{
  const f = fixture(); f.beforeMutation = () => { f.settings.githubStations = []; };
  assert.equal((await actions.updateGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo" }))).ok, false);
  assert.equal(f.settings.githubStations.length, 0); assert.ok(!f.events.includes("ping"));
}
{
  const f = fixture();
  assert.equal((await actions.saveGithubStationAction(null, form({ owner: "FixtureOwner", repo: "existing-repo", dailyPushes: "12" }))).ok, true);
  assert.equal(f.settings.githubStations[0].dailyPushes, 12);
  assert.equal((await actions.saveGithubStationAction(null, form({ owner: "FixtureOwner", repo: "not-registered", pat }))).ok, false);
  assert.equal(f.settings.githubStations.length, 1); assert.ok(!f.events.includes("provision"));
}
delete (globalThis as typeof globalThis & { __stationFixture?: unknown }).__stationFixture;
console.log("PASS: real guarded actions, selected primary deletion passthrough, four-field provisioning/defaults, owner inference, existing refusal, safe errors/warnings, immutable managed edits, legacy updates, fresh metadata and PAT owner validation (offline).");

{
  const f = fixture();
  const result = await actions.provisionGithubStationAction(null, form({ pat, repo: "qrl-miner-source", purpose: "miner", visibility: "private" }));
  assert.equal(result.ok, true);
  assert.equal(f.normalized?.purpose, "miner");
  assert.equal(f.normalized?.workflowFile, "qrl-miner.yml");
  assert.equal(f.normalized?.dailyPushes, DEFAULT_DAILY_PUSHES);
  assert.equal(f.normalized?.visibility, "private");
}
{
  const f = fixture();
  f.settings.githubStations[0].purpose = "miner";
  const autoscaleBefore = f.settings.workerAutoscale;
  const result = await actions.runGithubStationWorkflowAction(null, form({ slug: "FixtureOwner/existing-repo" }));
  assert.equal(result.ok, true);
  assert.ok(f.events.includes("ci-dispatch"));
  assert.equal(f.events.includes("autoscale-lease"), false);
  assert.equal(f.settings.workerAutoscale, autoscaleBefore);
  const disabled = await actions.toggleGithubStationWorkflowAction(null, form({ slug: "FixtureOwner/existing-repo", operation: "disable" }));
  assert.equal(disabled.ok, true);
  assert.equal(f.settings.githubStations[0].workflowState, "disabled_manually");
}
console.log("PASS: Miner form classification and runtime actions do not enroll miners in HH3D autoscaling.");

{
  const f = fixture();
  const result = await actions.provisionGithubStationAction(null, form({ pat, purpose: "miner", minerWallet: wallet, minerPool: "sg.qrl.herominers.com:1166", minerThreads: "2" }));
  assert.equal(result.ok, true);
  assert.deepEqual(f.normalized?.minerConfig, { wallet, pool: "sg.qrl.herominers.com:1166", threads: 2 });
}
for (const bad of [{ minerWallet: wallet.slice(0, -1) + "f" }, { minerPool: "bad:0" }, { minerThreads: "1.5" }]) {
  const f = fixture();
  assert.equal((await actions.provisionGithubStationAction(null, form({ pat, purpose: "miner", ...bad }))).ok, false);
  assert.deepEqual(f.events, ["auth", "permission"]);
}
{
  const f = fixture("jarvis");
  f.settings.githubStations[0].purpose = "miner";
  const result = await actions.updateGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo", minerWallet: wallet, minerPool: "de.qrl.herominers.com:1166", minerThreads: "2" }));
  assert.equal(result.ok, true);
  assert.deepEqual(f.settings.githubStations[0].minerConfig, { wallet, pool: "de.qrl.herominers.com:1166", threads: 2 });
  assert.ok(f.events.includes("publish-miner:FixtureOwner/existing-repo"));
  assert.ok(f.events.indexOf("mutate") < f.events.indexOf("publish-miner:FixtureOwner/existing-repo"));
  assert.ok(!f.events.includes("ping"));
  const saved = structuredClone(f.settings.githubStations[0].minerConfig);
  f.events.length = 0;
  assert.equal((await actions.updateGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo" }))).ok, true);
  assert.deepEqual(f.settings.githubStations[0].minerConfig, saved, "older clients retain saved Miner configuration");
  assert.ok(!f.events.some(event => event.startsWith("publish-miner:")));
  f.deps.publishMiner = async () => ({ ok: false, message: "GitHub HTTP 503" });
  const pending = await actions.updateGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo", minerThreads: "auto" }));
  assert.equal(pending.ok, true);
  assert.match(pending.message, /chờ đồng bộ/);
  assert.deepEqual(pending.warnings, ["GitHub HTTP 503"]);
  assert.equal(f.settings.githubStations[0].minerConfig?.threads, "auto");
  f.events.length = 0;
  const invalid = await actions.updateGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo", minerThreads: "0" }));
  assert.equal(invalid.ok, false);
  assert.ok(!f.events.includes("mutate"));
}
{
  const f = fixture("jarvis");
  f.settings.githubStations[0].purpose = "miner";
  const result = await actions.syncMinerRepositoryAction(null, form({ slug: "FixtureOwner/existing-repo" }));
  assert.equal(result.ok, true);
  assert.equal(result.slug, "FixtureOwner/existing-repo");
  assert.ok(f.events.includes("publish-miner:FixtureOwner/existing-repo"));
}
delete (globalThis as typeof globalThis & { __stationFixture?: unknown }).__stationFixture;
console.log("PASS: Miner form checksum validation, persisted config, legacy compatibility and explicit publish/retry boundary.");
for (const purpose of ["worker", "miner"]) {
  const f = fixture();
  const result = await actions.runKeepaliveAction(null, form({ purpose }));
  assert.equal(result.ok, true);
  assert.ok(f.events.includes("keepalive-purpose:" + purpose));
  assert.ok(f.events.includes("nurture-purpose:" + purpose));
  assert.ok(!f.events.includes("nurture-purpose:" + (purpose === "miner" ? "worker" : "miner")));
}
for (const dailyPushes of ["0", "3", "24"]) {
  const f = fixture();
  assert.equal((await actions.provisionGithubStationAction(null, form({ pat, purpose: "miner", dailyPushes }))).ok, true);
  assert.equal(f.normalized?.dailyPushes, Number(dailyPushes));
}
for (const dailyPushes of ["-1", "25", "1.5"]) {
  fixture();
  assert.equal((await actions.provisionGithubStationAction(null, form({ pat, purpose: "miner", dailyPushes }))).ok, false);
}
for (const dailyPushes of ["0", "4"]) {
  const f = fixture("jarvis");
  f.settings.githubStations[0].purpose = "miner";
  assert.equal((await actions.updateGithubStationAction(null, form({ slug: "FixtureOwner/existing-repo", dailyPushes }))).ok, true);
  assert.equal(f.settings.githubStations[0].dailyPushes, Number(dailyPushes));
}
console.log("PASS: Miner companion quota creation/edit/pause/bounds and kind-scoped manual nurture actions.");
