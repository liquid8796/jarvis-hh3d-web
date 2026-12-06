import assert from "node:assert/strict";
import {
  provisionGithubStation,
  productionGithubProvisionDependencies,
  GithubProvisionCollisionError,
  GithubProvisionSafeError,
  type GithubProvisionContext,
  type GithubProvisionFailureRecord,
  type GithubProvisioningDependencies,
} from "../src/lib/services/githubProvisioning";
import { parseGithubSettingsForMutation } from "../src/lib/services/settings";
import { publicIdentityForWorker } from "./githubPublicIdentity.mjs";

assert.throws(() => parseGithubSettingsForMutation({ githubStations: [{ owner: "Owner", repo: "existing", pat: "encrypted", companionRepos: [{ repo: "owned-repo" }, null] }] }));
assert.throws(() => parseGithubSettingsForMutation({ githubStations: [{ owner: "Owner", repo: "existing", pat: "encrypted", workerId: 123 }] }));
assert.equal(parseGithubSettingsForMutation({}).githubStations.length, 0);

const input = { pat: "test-pat-never-echo", repo: "small-project", workflowFile: "custom.yaml", dailyPushes: 4 };
function fixture(failure = "") {
  const events: string[] = [];
  let registered = false, created = false, deleted = false, leased = false, probes = 0;
  const fail = (stage: string) => { if (failure === stage) throw new Error(`${input.pat} raw worker-secret stderr`); };
  const deps: GithubProvisioningDependencies = {
    generateRepoName: async () => { events.push("llm-name"); fail("llm-name"); return "generated-project"; },
    generateWorkerId: async () => { events.push("worker-id"); fail("worker-id"); return "worker-identity"; },
    listKhoiloiNames: async () => { events.push("khoiloi-names"); fail("khoiloi-names"); return ["sect-worker"]; },
    whoami: async () => { events.push("whoami"); fail("whoami"); return { login: "Owner", scopes: "repo, workflow, delete_repo" }; },
    checkScopes: async () => { events.push("scope"); fail("scope"); },
    localPreflight: async () => { events.push("local-preflight"); fail("local-preflight"); return { directory: "fake", encryptedPat: "encrypted", workerToken: "worker-secret" }; },
    checkSettings: async (_ctx, locked) => { if (!locked) events.push("settings-check"); fail(locked ? "locked-settings" : "settings-check"); if (registered) throw Error("collision"); },
    checkWorker: async (_ctx, locked) => { if (!locked) events.push("worker-check"); fail(locked ? "locked-worker" : "worker-check"); },
    probe: async () => { probes++; const status = failure === "existing" ? 200 : failure === "unknown" ? 403 : failure === "locked-existing" && probes > 1 ? 200 : 404; events.push(`repo-${status}`); return { status }; },
    acquireLease: async () => { events.push("lease"); if (leased) return null; leased = true; return { assertHeld: async () => { fail("lost-lease"); }, release: async () => { leased = false; } }; },
    stage: async () => { events.push("stage"); fail("stage"); return { initialCommitSha: "first-sha" }; },
    create: async () => { events.push("create"); if (failure === "ambiguous-create") throw Error("network secret"); if (failure === "create-422") return { status: 422 }; if (failure === "create-500") return { status: 500 }; if (failure === "create-no-id") return { status: 201 }; created = true; return { status: 201, githubId: 123 }; },
    push: async () => { events.push("push"); fail("push"); },
    setSecret: async () => { events.push("secret"); fail("secret"); },
    register: async () => { events.push("register"); fail("register"); registered = true; if (failure === "ambiguous-register") throw Error("commit acknowledgement lost"); },
    cleanupSnapshot: async () => ({ referenced: registered || failure === "cleanup-reference", githubId: failure === "cleanup-id" ? 456 : 123, head: failure === "cleanup-head" ? "foreign-sha" : "first-sha" }),
    deleteRepo: async () => { events.push("delete"); fail("delete"); deleted = true; created = false; },
    dispatch: async () => { events.push("dispatch"); fail("dispatch"); },
    ping: async () => { events.push("ping"); fail("ping"); },
    nurture: async () => { events.push("nurture"); fail("nurture"); },
    dispose: async () => { fail("dispose"); },
  };
  return { deps, events, state: () => ({ registered, created, deleted, leased }) };
}

const happy = fixture();
for (const kind of ["station", "worker"] as const) {
  const conflict = fixture();
  conflict.deps.checkSettings = async () => { throw new GithubProvisionCollisionError(kind); };
  const result = await provisionGithubStation(input, conflict.deps);
  assert.equal(result.ok, false);
  assert.match(result.message, kind === "station" ? /đã có trong sổ/ : /đang được một khôi lỗi sử dụng/);
  assert.equal(conflict.events.includes("create"), false);
  assert.equal(result.slug, "Owner/small-project");
}
assert.deepEqual(await provisionGithubStation(input, happy.deps), {
  ok: true, stage: "complete", slug: "Owner/small-project", message: "Đã tạo và đăng ký kho GitHub.", warnings: [],
});
assert.deepEqual(happy.events, ["whoami", "scope", "khoiloi-names", "worker-id", "local-preflight", "settings-check", "worker-check", "repo-404", "lease", "repo-404", "stage", "create", "push", "secret", "register", "dispatch", "ping", "nurture"]);
assert.deepEqual(happy.state(), { registered: true, created: true, deleted: false, leased: false });
assert.ok(!happy.events.includes("llm-name"), "explicit repo never calls the model");

{
  const deferred = fixture();
  deferred.deps.registerDeferred = async () => {
    deferred.events.push("register-deferred");
  };
  deferred.deps.enrichProfile = async () => {
    deferred.events.push("profile");
    return [];
  };
  const result = await provisionGithubStation({ ...input, deferPrimary: true }, deferred.deps);
  assert.equal(result.ok, true);
  assert.match(result.message, /repo phụ/);
  assert.ok(deferred.events.includes("register-deferred"));
  assert.ok(deferred.events.includes("profile"));
  assert.ok(deferred.events.includes("nurture"));
  for (const forbidden of ["stage", "create", "push", "secret", "dispatch", "ping"]) {
    assert.equal(deferred.events.includes(forbidden), false, `deferred mode must skip ${forbidden}`);
  }
}

{
  const activation = fixture();
  activation.deps.generateWorkerId = async () => {
    throw new Error("activation must reuse reserved worker ID");
  };
  let received: GithubProvisionContext | undefined;
  const create = activation.deps.create;
  activation.deps.create = async (ctx) => {
    received = ctx;
    return create(ctx);
  };
  const result = await provisionGithubStation({
    ...input,
    workerId: "reserved-worker",
    activateDeferredSlug: "Owner/small-project",
  }, activation.deps);
  assert.equal(result.ok, true);
  assert.equal(received?.workerId, "reserved-worker");
  assert.equal(activation.events.includes("worker-id"), false);
}
for (const chosen of ["Prism", "notes_engine", "garden.v2"]) {
  const f = fixture(); let received: Parameters<GithubProvisioningDependencies["create"]>[0] | undefined;
  f.deps.generateRepoName = async (owner, budget) => {
    f.events.push("llm-name");
    assert.equal(owner, "Owner");
    assert.ok(budget.deadlineAt > budget.now() && budget.deadlineAt - budget.now() <= 45_000);
    return chosen;
  };
  const originalCreate = f.deps.create;
  f.deps.create = async ctx => { received = ctx; return originalCreate(ctx); };
  const result = await provisionGithubStation({ ...input, repo: "  " }, f.deps);
  assert.equal(result.ok, true);
  assert.equal(result.slug, `Owner/${chosen}`);
  assert.equal(received?.repo, chosen);
  assert.equal(received?.workerId, "worker-identity");
  assert.equal(received?.generatedRepo, true);
  assert.deepEqual(f.events.slice(0, 6), ["whoami", "scope", "khoiloi-names", "llm-name", "worker-id", "local-preflight"]);
  assert.equal(f.events.filter(e => e === "llm-name").length, 1);
}
{
  const f = fixture();
  f.deps.listKhoiloiNames = async () => { f.events.push("khoiloi-names"); return ["small-project"]; };
  const result = await provisionGithubStation(input, f.deps);
  assert.equal(result.ok, false);
  assert.match(result.message, /trùng tên khôi lỗi/);
  assert.deepEqual(f.events, ["whoami", "scope", "khoiloi-names"]);
}
{
  const f = fixture();
  f.deps.listKhoiloiNames = async () => { f.events.push("khoiloi-names"); return ["generated-project"]; };
  const result = await provisionGithubStation({ ...input, repo: "" }, f.deps);
  assert.equal(result.ok, false);
  assert.match(result.message, /AI đã cấu hình.*chưa tạo repo/);
  assert.ok(!f.events.includes("worker-id") && !f.events.includes("local-preflight"));
}
{
  const f = fixture();
  f.deps.generateWorkerId = async () => { f.events.push("worker-id"); return "small-project"; };
  const result = await provisionGithubStation(input, f.deps);
  assert.equal(result.ok, false);
  assert.ok(!f.events.includes("local-preflight"));
}
for (const failure of ["whoami", "scope", "llm-name"]) {
  const f = fixture(failure);
  const result = await provisionGithubStation({ ...input, repo: "" }, f.deps);
  assert.equal(result.ok, false);
  assert.ok(!f.events.includes("create") && !f.events.includes("delete") && !f.events.includes("local-preflight"));
  if (failure !== "llm-name") assert.ok(!f.events.includes("llm-name"));
  else assert.match(result.message, /AI đã cấu hình.*chưa tạo repo/);
  assert.ok(!JSON.stringify(result).includes(input.pat));
}
for (const [failure, code, words] of [
  ["whoami", "github_identity_unavailable", /PAT/],
  ["scope", "github_scopes_missing", /quyền|scope/],
  ["khoiloi-names", "registry_unavailable", /sổ GitHub/],
  ["worker-id", "worker_identity_unavailable", /WORKER_ID/],
  ["local-preflight", "payload_unavailable", /provisioning|phát hành/],
  ["stage", "local_stage_failed", /commit ban đầu/],
] as const) {
  const f = fixture(failure);
  const result = await provisionGithubStation(input, f.deps);
  assert.equal(result.failureCode, code, failure);
  assert.match(result.message, words, failure);
  assert.match(result.diagnosticId ?? "", /^[a-f0-9]{16}$/, failure);
}
{
  const f = fixture("local-preflight");
  let recorded: GithubProvisionFailureRecord | undefined;
  f.deps.recordFailure = (record) => { recorded = record; };
  const result = await provisionGithubStation(input, f.deps);
  assert.deepEqual(recorded, {
    diagnosticId: result.diagnosticId,
    stage: "preflight",
    step: "local_preflight",
    code: "payload_unavailable",
  });
  const serialized = JSON.stringify(recorded);
  assert.ok(!serialized.includes(input.pat) && !serialized.includes(input.repo) && !serialized.includes("worker-secret"));
}
for (const [badInput, message] of [
  [{ ...input, pat: "bad token" }, /PAT trống|khoảng trắng/],
  [{ ...input, workflowFile: "../bad.yml" }, /basename.*\.yml/],
  [{ ...input, dailyPushes: 25 }, /0 đến 24/],
] as const) {
  const result = await provisionGithubStation(badInput, fixture().deps);
  assert.equal(result.failureCode, "invalid_input");
  assert.match(result.message, message);
}
{
  const result = await provisionGithubStation({ ...input, repo: "bad name" }, fixture().deps);
  assert.equal(result.failureCode, "invalid_input");
  assert.match(result.message, /Tên kho: 1–100 ký tự/);
}
for (const invalid of ["", ".", "..", "bad/name", "bad name", "a".repeat(101)]) {
  const f = fixture(); f.deps.generateRepoName = async () => invalid;
  const result = await provisionGithubStation({ ...input, repo: "" }, f.deps);
  assert.equal(result.ok, false);
  assert.match(result.message, /AI đã cấu hình/);
  assert.ok(!f.events.includes("create") && !f.events.includes("local-preflight"));
}
{
  const f = fixture("existing");
  const result = await provisionGithubStation({ ...input, repo: "" }, f.deps);
  assert.equal(result.ok, false);
  assert.match(result.message, /đã tồn tại/);
  assert.equal(f.events.filter(e => e === "llm-name").length, 1, "collision stops instead of adding a generated suffix");
  assert.ok(!f.events.includes("create"));
}
for (const failure of ["whoami", "scope", "khoiloi-names", "worker-id", "local-preflight", "settings-check", "worker-check", "existing", "unknown", "locked-existing", "locked-settings", "locked-worker", "lost-lease", "stage", "create-422", "create-500", "create-no-id", "ambiguous-create"]) {
  const f = fixture(failure), result = await provisionGithubStation(input, f.deps);
  assert.equal(result.ok, false, failure);
  assert.equal(f.state().registered, false, failure);
  assert.equal(f.state().deleted, false, failure);
  assert.equal(f.state().leased, false, failure);
  assert.ok(f.events.filter(e => e === "create").length <= 1);
  if (!["create-422", "create-500", "create-no-id", "ambiguous-create"].includes(failure)) assert.ok(!f.events.includes("create"), failure);
  if (failure === "ambiguous-create") {
    assert.equal(result.stage, "attention");
    assert.match(result.message, /Cần kiểm tra kho GitHub thủ công/);
  }
  assert.ok(!JSON.stringify(result).includes(input.pat));
}
for (const failure of ["push", "secret", "register"]) {
  const f = fixture(failure), result = await provisionGithubStation(input, f.deps);
  assert.equal(result.ok, false, failure);
  assert.equal(f.state().deleted, true, failure);
  assert.equal(f.state().registered, false, failure);
  assert.equal(f.state().leased, false, failure);
  assert.ok(!JSON.stringify(result).includes("worker-secret"));
}
for (const failure of ["cleanup-id", "cleanup-head", "cleanup-reference", "delete"]) {
  const f = fixture(failure);
  f.deps.setSecret = async () => { throw Error("secret failure"); };
  const result = await provisionGithubStation(input, f.deps);
  assert.equal(result.stage, "attention", failure);
  assert.match(result.message, /Cần kiểm tra kho GitHub thủ công/, failure);
  assert.equal(f.state().deleted, false, failure);
  assert.equal(f.state().created, true, failure);
}
const ambiguousRegister = fixture("ambiguous-register");
const ambiguousRegisterResult = await provisionGithubStation(input, ambiguousRegister.deps);
assert.equal(ambiguousRegisterResult.stage, "attention");
assert.match(ambiguousRegisterResult.message, /Cần kiểm tra kho GitHub thủ công/);
assert.equal(ambiguousRegister.state().deleted, false);
{
  const f = fixture();
  f.deps.register = async () => { throw new GithubProvisionCollisionError("station"); };
  f.deps.cleanupSnapshot = async () => ({ referenced: true, githubId: 123, head: "first-sha" });
  const result = await provisionGithubStation(input, f.deps);
  assert.equal(result.stage, "attention");
  assert.match(result.message, /Cần kiểm tra kho GitHub thủ công/);
  assert.doesNotMatch(result.message, /Chọn tên kho khác/);
}
for (const failure of ["dispatch", "ping", "nurture", "dispose"]) {
  const f = fixture(failure), result = await provisionGithubStation(input, f.deps);
  assert.equal(result.ok, true, failure);
  assert.equal(result.stage, "complete", failure);
  assert.equal(result.warnings.length, 1, failure);
  assert.equal(f.state().deleted, false, failure);
  assert.ok(f.events.includes("nurture"), failure);
}
const twice = fixture();
const results = await Promise.all([provisionGithubStation(input, twice.deps), provisionGithubStation(input, twice.deps)]);
assert.equal(results.filter(r => r.ok).length, 1);
assert.equal(twice.events.filter(e => e === "create").length, 1);
assert.equal(twice.state().leased, false);
for (const scope of [null, "", "repo, workflow", "repo, workflow, delete_repo", "public_repo, workflow, delete_repo, user"]) {
  await assert.rejects(
    productionGithubProvisionDependencies.checkScopes(scope),
    (error: unknown) => error instanceof GithubProvisionSafeError &&
      error.code === "github_scopes_missing" &&
      /Classic PAT còn thiếu scope/.test(error.safeMessage ?? ""),
  );
}
await productionGithubProvisionDependencies.checkScopes("repo, workflow, delete_repo, user");
await assert.rejects(
  productionGithubProvisionDependencies.checkScopes(null, true),
  (error: unknown) => error instanceof GithubProvisionSafeError &&
    error.code === "github_scopes_missing" &&
    /Fine-grained PAT/.test(error.safeMessage ?? ""),
);
{
  const f = fixture();
  f.deps.whoami = async () => ({ login: "Owner", scopes: null });
  f.deps.checkScopes = productionGithubProvisionDependencies.checkScopes;
  const result = await provisionGithubStation({ ...input, pat: "github_pat_fixture_value" }, f.deps);
  assert.equal(result.ok, false);
  assert.equal(result.stage, "preflight");
  assert.match(result.message, /Fine-grained PAT/);
  assert.ok(!f.events.includes("create"));
}
{
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response(null, { status: 401 });
    await assert.rejects(
      productionGithubProvisionDependencies.whoami(input.pat, { now: Date.now, deadlineAt: Date.now() + 30_000 }),
      (error: unknown) => error instanceof GithubProvisionSafeError &&
        error.code === "github_identity_unavailable" &&
        /HTTP 401/.test(error.safeMessage ?? "") &&
        !(error.safeMessage ?? "").includes(input.pat),
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
}
const owner = fixture();
let receivedOwner = "";
owner.deps.create = async ctx => { receivedOwner = ctx.owner; return { status: 201, githubId: 123 }; };
await provisionGithubStation({ ...input, ownerForDryRun: "SomeoneElse" }, owner.deps);
assert.equal(receivedOwner, "Owner");
const offline = fixture();
assert.equal((await provisionGithubStation({ ...input, dryRun: true }, offline.deps)).ok, false);
assert.deepEqual(offline.events, []);
// Review regression: one shared budget reserves the final 30 seconds for cleanup.
for (const expiresAt of ["stage", "push", "register", "dispatch"]) {
  const f = fixture(); let now = 1_000;
  f.deps.now = () => now;
  const original = f.deps[expiresAt as "stage" | "push" | "register" | "dispatch"];
  f.deps[expiresAt as "stage"] = (async (...args: unknown[]) => { const result = await (original as (...args: unknown[]) => Promise<unknown>)(...args); now = 211_001; return result; }) as typeof f.deps.stage;
  const result = await provisionGithubStation(input, f.deps);
  if (expiresAt === "stage") { assert.equal(result.ok, false); assert.ok(!f.events.includes("create")); }
  if (expiresAt === "push") { assert.equal(result.ok, false); assert.ok(!f.events.includes("secret")); assert.equal(f.state().deleted, true); }
  if (expiresAt === "register" || expiresAt === "dispatch") { assert.equal(result.ok, true); assert.ok(!f.events.includes("nurture")); }
}
const forwarded = fixture(); let clock = 1_000; let nurtureDeadline = 0;
forwarded.deps.now = () => clock;
forwarded.deps.whoami = async (_pat, budget) => { assert.equal(budget.deadlineAt, 211_000); return { login: "Owner", scopes: "repo, workflow, delete_repo" }; };
forwarded.deps.nurture = async ctx => { nurtureDeadline = ctx.deadlineAt; assert.equal(ctx.deadlineAt - ctx.now(), 111_000); };
const dispatch = forwarded.deps.dispatch;
forwarded.deps.dispatch = async ctx => { await dispatch(ctx); clock = 100_000; };
assert.equal((await provisionGithubStation(input, forwarded.deps)).ok, true);
assert.equal(nurtureDeadline, 211_000);
const exhausted = fixture(); exhausted.deps.now = () => 1_000; exhausted.deps.deadlineAt = 30_999;
assert.equal((await provisionGithubStation(input, exhausted.deps)).ok, false);
assert.deepEqual(exhausted.events, []);
const hung = fixture(); hung.deps.deadlineAt = Date.now() + 30_020;
hung.deps.whoami = () => new Promise(() => {});
const beforeHung = Date.now();
assert.equal((await provisionGithubStation(input, hung.deps)).ok, false);
assert.ok(Date.now() - beforeHung < 1_000, "hung adapter must obey the shared timeout");
const hungName = fixture(); hungName.deps.deadlineAt = Date.now() + 30_020;
hungName.deps.generateRepoName = () => new Promise(() => {});
const beforeHungName = Date.now();
const timedOutName = await provisionGithubStation({ ...input, repo: "" }, hungName.deps);
assert.equal(timedOutName.ok, false);
assert.match(timedOutName.message, /AI đã cấu hình/);
assert.ok(Date.now() - beforeHungName < 1_000);
assert.ok(!hungName.events.includes("create") && !hungName.events.includes("local-preflight"));
for (const finalStatus of [404, 200, "error"] as const) {
  const f = fixture("secret"); const probe = f.deps.probe;
  f.deps.probe = async ctx => {
    if (f.state().deleted) { if (finalStatus === "error") throw Error("raw token error"); return { status: finalStatus }; }
    return probe(ctx);
  };
  const result = await provisionGithubStation(input, f.deps);
  assert.equal(result.stage, finalStatus === 404 ? "secret" : "attention");
  assert.equal(f.events.filter(event => event === "delete").length, 1);
}
for (const locked of [false, true]) {
  for (const status of [200, 403, "error"] as const) {
    const f = fixture(); let probes = 0;
    f.deps.probe = async () => { if (locked && probes++ === 0) return { status: 404 }; if (status === "error") throw Error("raw secret"); return { status }; };
    const result = await provisionGithubStation(input, f.deps);
    assert.equal(result.message, status === 200 ? "Kho GitHub đã tồn tại. Không có thay đổi nào được thực hiện." : "Không xác định được kho GitHub có tồn tại hay không. Không có thay đổi nào được thực hiện.");
    assert.ok(!f.events.includes("create"));
  }
}
{
  const originalFetch = globalThis.fetch;
  const context: GithubProvisionContext = {
    pat: input.pat,
    owner: "Owner",
    repo: input.repo,
    slug: `Owner/${input.repo}`,
    workflowFile: input.workflowFile,
    dailyPushes: input.dailyPushes,
    workerId: "worker-identity",
    generatedRepo: false,
    visibility: "private",
    deferPrimary: false,
    now: Date.now,
    deadlineAt: Date.now() + 30_000,
  };
  let requestBody: Record<string, unknown> | undefined;
  try {
    globalThis.fetch = async (_url: RequestInfo | URL, init?: RequestInit) => {
      requestBody = JSON.parse(String(init?.body));
      return new Response(JSON.stringify({ id: 123, full_name: context.slug }), {
        status: 201,
        headers: { "content-type": "application/json" },
      });
    };
    assert.deepEqual(await productionGithubProvisionDependencies.create(context), { status: 201, githubId: 123 });
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(requestBody?.description, publicIdentityForWorker(context.workerId).aboutDescription);
  assert.equal(requestBody?.private, true, "private create selection reaches the GitHub repository API");
  assert.ok(!JSON.stringify(requestBody).includes(context.workerId));
}
console.log("PASS: GitHub provisioning lifecycle, shared deadline/reserved cleanup, verified rollback, distinct repo states, warnings and double submission (no external calls).");

for (const purpose of ["miner", "adViewer"] as const) {
  const miner = fixture();
  let preparedContext: GithubProvisionContext | undefined;
  const prepare = miner.deps.localPreflight;
  miner.deps.localPreflight = async (ctx) => { preparedContext = ctx; return prepare(ctx); };
  miner.deps.enrichProfile = async () => { miner.events.push("profile"); return []; };
  const result = await provisionGithubStation({ ...input, purpose, workflowFile: undefined }, miner.deps);
  assert.equal(result.ok, true);
  assert.equal(preparedContext?.purpose, "miner");
  assert.equal(preparedContext?.workflowFile, "qrl-miner.yml");
  assert.equal(preparedContext?.dailyPushes, input.dailyPushes);
  assert.ok(miner.events.includes("dispatch"));
  assert.equal(miner.events.filter(event => event === "profile").length, 1);
  assert.ok(miner.events.indexOf("profile") > miner.events.indexOf("register"));
  assert.ok(miner.events.includes("nurture"));
  assert.equal(miner.events.includes("secret"), false);
}
assert.equal(parseGithubSettingsForMutation({ githubStations: [{ owner: "Owner", repo: "old-miner", pat: "fixture", purpose: "adViewer" }] }).githubStations[0]?.purpose, "miner");
console.log("PASS: miner creation preserves legacy kind, stages operational runtime and runs companion nurture without copying HH3D secrets.");
for (const purpose of ["worker", "miner", "adViewer"] as const) {
  for (const deferPrimary of [false, true]) {
    for (const outcome of ["success", "warning", "failure"] as const) {
      const f = fixture();
      f.deps.registerDeferred = async () => { f.events.push("register-deferred"); };
      f.deps.enrichProfile = async ctx => {
        f.events.push("profile");
        assert.equal(ctx.owner, "Owner");
        assert.equal(ctx.pat, input.pat);
        assert.equal(ctx.purpose, purpose === "worker" ? "worker" : "miner");
        if (outcome === "failure") throw Error(input.pat + " raw profile provider stderr");
        return outcome === "warning" ? ["Profile fixture warning."] : [];
      };
      const result = await provisionGithubStation({ ...input, purpose, deferPrimary }, f.deps);
      assert.equal(result.ok, true, "Profile failures must not undo successful repository registration.");
      assert.equal(f.events.filter(event => event === "profile").length, 1);
      assert.ok(f.events.indexOf("profile") > f.events.indexOf(deferPrimary ? "register-deferred" : "register"), "Update profiles only after registration succeeds.");
      assert.equal(f.events.includes("delete"), false);
      if (outcome === "warning") assert.ok(result.warnings.includes("Profile fixture warning."));
      if (outcome === "failure") {
        assert.ok(result.warnings.some(message => message.includes("profile GitHub")));
        assert.ok(!JSON.stringify(result).includes(input.pat), "Profile errors must not expose PAT/provider stderr.");
      }
      assert.ok(f.events.includes("nurture"));
      if (purpose !== "worker") assert.ok(!f.events.includes("secret"));
    }
  }
  const activation = fixture();
  activation.deps.enrichProfile = async () => { activation.events.push("profile"); return []; };
  const result = await provisionGithubStation({
    ...input, purpose, workerId: "reserved-worker", activateDeferredSlug: "Owner/small-project",
  }, activation.deps);
  assert.equal(result.ok, true);
  assert.equal(activation.events.includes("profile"), false, "Activating a deferred primary must not rewrite the account profile again.");
  for (const failure of ["push", "register"]) {
    const f = fixture(failure);
    f.deps.enrichProfile = async () => { f.events.push("profile"); return []; };
    assert.equal((await provisionGithubStation({ ...input, purpose }, f.deps)).ok, false);
    assert.equal(f.events.includes("profile"), false, "Failed repository publication/registration must not change the account profile.");
  }
}
console.log("PASS: Worker/Miner/legacy profile parity, deferred registration, activation guard, post-registration ordering and non-fatal sanitized profile warnings.");
for (const minerConfig of [
  { wallet: "Q" + "0".repeat(78), pool: "de.qrl.herominers.com:1166", threads: 2 },
  { wallet: "", pool: "pool:0", threads: "auto" as const },
  { wallet: "", pool: "de.qrl.herominers.com:1166", threads: 257 },
]) {
  const f = fixture();
  const result = await provisionGithubStation({ ...input, purpose: "miner", minerConfig }, f.deps);
  assert.equal(result.ok, false);
  assert.equal(result.failureCode, "invalid_input");
  assert.ok(!f.events.includes("create") && !f.events.includes("whoami"), "Reject invalid payout configuration before external effects.");
}
const savedConfig = { wallet: "", pool: "de.qrl.herominers.com:1166", threads: 2 };
assert.deepEqual(parseGithubSettingsForMutation({ githubStations: [{ owner: "Owner", repo: "miner", pat: "fixture", purpose: "miner", minerConfig: savedConfig }] }).githubStations[0]?.minerConfig, savedConfig);
assert.throws(() => parseGithubSettingsForMutation({ githubStations: [{ owner: "Owner", repo: "miner", pat: "fixture", minerConfig: { threads: 0 } }] }));
