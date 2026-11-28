import assert from "node:assert/strict";
import { test } from "node:test";
import { appSettingsSchema, type AppSettings } from "../src/lib/services/settings";
import { runGithubVisibilitySchedule, type GithubVisibilityDependencies } from "../src/lib/services/githubVisibilitySchedule";
import { desiredGithubVisibility, githubVisibilityStatusSchema, parseGithubVisibilitySchedule, storedGithubVisibilityScheduleSchema, type GithubVisibilitySchedule } from "../src/lib/validation/githubVisibilitySchedule";
import type { RepoInfo } from "../src/lib/services/companionGithub";

const schedule: GithubVisibilitySchedule = { enabled: true, visibility: "public", windows: [{ start: "09:00", end: "10:00" }] };
type Station = AppSettings["githubStations"][number];
const station = (owner: string, repo: string, extra: Partial<Station> = {}): Station =>
  appSettingsSchema.parse({ githubStations: [{ owner, repo, pat: "fixture-only", workerId: repo, ...extra }] }).githubStations[0];
type RecordEntry = { info: RepoInfo; workflow: boolean; error?: string; rejectVerification?: boolean };
function harness(stations: Station[], policy: GithubVisibilitySchedule = schedule) {
  let now = Date.parse("2026-11-28T02:30:00Z");
  let held = false;
  let reads = 0;
  let globalChecks = 0;
  let state = appSettingsSchema.parse({ githubStations: stations, githubVisibilitySchedule: policy });
  const remote = new Map<string, RecordEntry>();
  for (let i = 0; i < stations.length; i++) {
    const item = stations[i], slug = (item.owner + "/" + item.repo).toLowerCase();
    remote.set(slug, { info: { id: item.githubId ?? i + 100, full_name: slug, default_branch: "main", private: true }, workflow: true });
  }
  const calls: Array<{ method: string; slug: string; visibility?: string }> = [];
  const patches: string[] = [];
  const busySlugs = new Set<string>();
  let afterRead: ((n: number) => void) | undefined;
  let afterGlobalAssert: ((n: number) => void) | undefined;
  const deps: GithubVisibilityDependencies = {
    now: () => now,
    readSettings: async () => { reads++; afterRead?.(reads); return structuredClone(state); },
    updateSettings: async change => { assert.equal(held, true, "Network reconciliation holds the schedule lease through checkpoints"); change(state); },
    acquireRun: async () => {
      if (held) return null;
      held = true;
      return { assertHeld: async () => { assert.equal(held, true); afterGlobalAssert?.(++globalChecks); }, release: async () => { held = false; } };
    },
    acquireStation: async target => {
      if (busySlugs.has((target.owner + "/" + target.repo).toLowerCase())) return null;
      return { assertHeld: async () => {}, release: async () => {} };
    },
    remote: () => ({
      info: async (owner, repo) => {
        const slug = (owner + "/" + repo).toLowerCase();
        calls.push({ method: "GET", slug });
        const entry = remote.get(slug);
        if (!entry) return null;
        if (entry.error) throw new Error(entry.error);
        const info = structuredClone(entry.info);
        if (entry.rejectVerification && patches.includes(slug)) info.private = !info.private;
        return info;
      },
      workflowExists: async target => {
        const slug = (target.owner + "/" + target.repo).toLowerCase();
        calls.push({ method: "WORKFLOW", slug });
        return remote.get(slug)?.workflow ?? false;
      },
      setVisibility: async (target, visibility) => {
        const slug = (target.owner + "/" + target.repo).toLowerCase();
        calls.push({ method: "PATCH", slug, visibility });
        patches.push(slug);
        remote.get(slug)!.info.private = visibility === "private";
        if ("visibility" in remote.get(slug)!.info) Object.assign(remote.get(slug)!.info, { visibility });
      },
    }),
  };
  return {
    deps, calls, patches, remote, busySlugs,
    state: () => state, setState: (value: AppSettings) => { state = value; },
    setNow: (value: number) => { now = value; },
    afterRead: (callback: (n: number) => void) => { afterRead = callback; },
    afterGlobalAssert: (callback: (n: number) => void) => { afterGlobalAssert = callback; },
  };
}

test("legacy and malformed stored policies default to disabled; timestamps cannot crash admin rendering", () => {
  for (const value of [undefined, null, {}, { enabled: true }, { ...schedule, windows: [{ start: "bad", end: "10:00" }] }]) {
    assert.deepEqual(storedGithubVisibilityScheduleSchema.parse(value), { enabled: false, visibility: "public", windows: [] });
  }
  assert.equal(githubVisibilityStatusSchema.parse({ lastRunAt: "garbage" }).lastRunAt, null);
  assert.deepEqual(githubVisibilityStatusSchema.parse({ results: [{ slug: "a/b", ok: true, changed: false, note: "", checkedAt: "bad" }] }).results, []);
});

test("strict validation covers bad clocks, equal bounds, empty enabled policy, overlap and maximum", () => {
  for (const value of [
    { ...schedule, visibility: "internal" },
    { ...schedule, unexpected: true },
    { ...schedule, windows: [] },
    { ...schedule, windows: [{ start: "9:00", end: "10:00" }] },
    { ...schedule, windows: [{ start: "24:00", end: "10:00" }] },
    { ...schedule, windows: [{ start: "09:00", end: "09:00" }] },
    { ...schedule, windows: [{ start: "23:00", end: "02:00" }, { start: "01:59", end: "03:00" }] },
    { ...schedule, windows: Array.from({ length: 9 }, (_, i) => ({ start: "0" + i + ":00", end: "0" + i + ":30" })) },
  ]) assert.equal(parseGithubVisibilitySchedule(value).ok, false);
  assert.equal(parseGithubVisibilitySchedule({ ...schedule, windows: [{ start: "23:00", end: "02:00" }, { start: "02:00", end: "03:00" }] }).ok, true);
  assert.equal(parseGithubVisibilitySchedule({ enabled: false, visibility: "private", windows: [] }).ok, true);
});

test("daily Vietnam time is start-inclusive/end-exclusive with overnight windows and inverse outside", () => {
  assert.equal(desiredGithubVisibility(schedule, new Date("2026-11-28T01:59:59Z")), "private");
  assert.equal(desiredGithubVisibility(schedule, new Date("2026-11-28T02:00:00Z")), "public");
  assert.equal(desiredGithubVisibility(schedule, new Date("2026-11-28T03:00:00Z")), "private");
  const overnight: GithubVisibilitySchedule = { ...schedule, windows: [{ start: "23:00", end: "02:00" }] };
  assert.equal(desiredGithubVisibility(overnight, new Date("2026-11-28T16:00:00Z")), "public");
  assert.equal(desiredGithubVisibility(overnight, new Date("2026-11-28T18:59:59Z")), "public");
  assert.equal(desiredGithubVisibility(overnight, new Date("2026-11-28T19:00:00Z")), "private");
  assert.equal(desiredGithubVisibility({ ...schedule, visibility: "private" }, Date.parse("2026-11-28T02:30:00Z")), "private");
  assert.equal(desiredGithubVisibility({ ...schedule, visibility: "private" }, Date.parse("2026-11-28T04:00:00Z")), "public");
  assert.equal(desiredGithubVisibility({ ...schedule, enabled: false }), null);
  assert.equal(desiredGithubVisibility(schedule, NaN), null);
});

test("scope includes paused nurture and adViewer primary repos, never deferred primaries or companions", async () => {
  const h = harness([
    station("alice", "worker", { enabled: false, companionRepos: [{ repo: "source" } as Station["companionRepos"][number]] }),
    station("bob", "ads", { purpose: "adViewer" }),
    station("carol", "pending", { primaryDeferred: true }),
  ]);
  h.remote.get("bob/ads")!.info.private = false;
  const result = await runGithubVisibilitySchedule(h.deps);
  assert.equal(result.ok, true);
  assert.equal(result.checked, 2);
  assert.equal(result.changed, 1);
  assert.equal(result.skipped, 1);
  assert.deepEqual(h.patches, ["alice/worker"]);
  assert.equal(h.calls.some(call => /source|pending/.test(call.slug)), false);
  assert.equal(h.state().githubStations[0].primaryVisibility, "public");
  assert.equal(h.state().githubVisibilityStatus.checked, 2);
  const repeat = await runGithubVisibilitySchedule(h.deps);
  assert.equal(repeat.changed, 0);
  assert.deepEqual(h.patches, ["alice/worker"]);
});

test("disabled and busy global schedules perform no GitHub operations", async () => {
  const disabled = harness([station("a", "one")], { ...schedule, enabled: false });
  const result = await runGithubVisibilitySchedule(disabled.deps);
  assert.equal(result.disabled, true);
  assert.deepEqual(disabled.calls, []);
  assert.equal(disabled.state().githubVisibilityStatus.lastRunAt, null);
  const busy = harness([station("a", "one")]);
  const busyResult = await runGithubVisibilitySchedule({ ...busy.deps, acquireRun: async () => null });
  assert.equal(busyResult.busy, true);
  assert.deepEqual(busy.calls, []);
});

test("repository failure is isolated and no credentials leak to the result", async () => {
  const h = harness([station("a", "bad"), station("b", "good")]);
  h.remote.get("a/bad")!.error = "GitHub HTTP 403 token=ghp_do_not_log_this";
  const result = await runGithubVisibilitySchedule(h.deps);
  assert.equal(result.ok, false);
  assert.equal(result.failed, 1);
  assert.equal(result.changed, 1);
  assert.match(result.results[0].note, /Administration/);
  assert.equal(JSON.stringify(result).includes("ghp_"), false);
  assert.deepEqual(h.patches, ["b/good"]);
});

test("missing workflow, mismatched identity and duplicate registrations never patch", async () => {
  const h = harness([station("a", "missing"), station("a", "wrong", { githubId: 99 }), station("a", "name")]);
  h.remote.get("a/missing")!.workflow = false;
  h.remote.get("a/wrong")!.info.id = 1000;
  h.remote.get("a/name")!.info.full_name = "another/name";
  const result = await runGithubVisibilitySchedule(h.deps);
  assert.equal(result.failed, 3);
  assert.deepEqual(h.patches, []);
  const duplicate = harness([station("a", "same"), station("A", "SAME")]);
  const duplicateResult = await runGithubVisibilitySchedule(duplicate.deps);
  assert.equal(duplicateResult.failed, 1);
  assert.deepEqual(duplicate.calls, []);
});

test("failed post-PATCH verification is not reported as success; a later tick recovers", async () => {
  const h = harness([station("a", "one")]);
  h.remote.get("a/one")!.rejectVerification = true;
  const first = await runGithubVisibilitySchedule(h.deps);
  assert.equal(first.failed, 1);
  assert.equal(first.changed, 0);
  h.remote.get("a/one")!.rejectVerification = false;
  const next = await runGithubVisibilitySchedule(h.deps);
  assert.equal(next.ok, true);
  assert.equal(next.changed, 0);
  assert.equal(h.state().githubStations[0].primaryVisibility, "public");
});

test("fresh disable or target identity change during reads stops the pending mutation", async () => {
  const disabled = harness([station("a", "one")]);
  disabled.afterRead(n => { if (n === 3) disabled.state().githubVisibilitySchedule.enabled = false; });
  await runGithubVisibilitySchedule(disabled.deps);
  assert.deepEqual(disabled.patches, []);
  const changed = harness([station("a", "one")]);
  changed.afterRead(n => { if (n === 3) changed.state().githubStations[0].githubId = 777; });
  const result = await runGithubVisibilitySchedule(changed.deps);
  assert.equal(result.failed, 1);
  assert.deepEqual(changed.patches, []);
});

test("boundary crossed while checking the lease recomputes desired visibility before PATCH", async () => {
  const h = harness([station("a", "one")]);
  h.remote.get("a/one")!.info.private = false;
  h.setNow(Date.parse("2026-11-28T02:59:59Z"));
  h.afterGlobalAssert(n => { if (n === 2) h.setNow(Date.parse("2026-11-28T03:00:00Z")); });
  const result = await runGithubVisibilitySchedule(h.deps);
  assert.equal(result.desiredVisibility, "private");
  assert.deepEqual(h.calls.filter(call => call.method === "PATCH"), [{ method: "PATCH", slug: "a/one", visibility: "private" }]);
});

test("provisioning lease contention skips only that repo and keeps other targets progressing", async () => {
  const h = harness([station("a", "busy"), station("b", "free")]);
  h.busySlugs.add("a/busy");
  const result = await runGithubVisibilitySchedule(h.deps);
  assert.equal(result.skipped, 1);
  assert.equal(result.checked, 1);
  assert.deepEqual(h.patches, ["b/free"]);
});

test("time-budget exhaustion continues after last attempted repo next tick", async () => {
  const h = harness([station("a", "first"), station("b", "second")]);
  const start = Date.parse("2026-11-28T02:30:00Z");
  h.afterGlobalAssert(n => { if (n === 2) h.setNow(start + 46_500); });
  const first = await runGithubVisibilitySchedule(h.deps);
  assert.equal(first.checked, 1);
  assert.equal(first.skipped, 1);
  h.setNow(start + 60_000);
  const next = await runGithubVisibilitySchedule(h.deps);
  assert.equal(next.results[0].slug, "b/second");
  assert.equal(next.ok, true);
});

test("internal GitHub visibility is converted to exact private, rather than treated as already private", async () => {
  const h = harness([station("org", "internal")], { ...schedule, visibility: "private" });
  Object.assign(h.remote.get("org/internal")!.info, { visibility: "internal", private: true });
  const result = await runGithubVisibilitySchedule(h.deps);
  assert.equal(result.ok, true);
  assert.equal(result.changed, 1);
  assert.deepEqual(h.calls.filter(call => call.method === "PATCH"), [{ method: "PATCH", slug: "org/internal", visibility: "private" }]);
});

// Real settings functions and Drizzle SQL compilation, with only the PostgreSQL transport replaced.
const { build } = await import("esbuild");
const { createRequire } = await import("node:module");
const settingsBundle = await build({
  entryPoints: ["src/lib/services/settings.ts"], bundle: true, write: false,
  platform: "node", format: "cjs", packages: "external",
  plugins: [{
    name: "visibility-offline-postgres",
    setup(builder) {
      builder.onResolve({ filter: /^@\/lib\/db\/client$/ }, () => ({ path: "client", namespace: "fixture" }));
      builder.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
        contents: [
          'import { drizzle } from "drizzle-orm/node-postgres";',
          'import * as schema from "@/lib/db/schema";',
          'export { schema };',
          'export const db = () => drizzle(globalThis.__visibilitySettingsPg, { schema });',
        ].join("\n"), resolveDir: process.cwd(),
      }));
    },
  }],
});
const bundled = { exports: {} as typeof import("../src/lib/services/settings") };
new Function("require", "module", "exports", settingsBundle.outputFiles[0].text)(createRequire(import.meta.url), bundled, bundled.exports);
const { getAppSettings, saveAppSettings, saveGithubVisibilitySchedule } = bundled.exports;

function settingsDatabase(initial?: Record<string, unknown>, leaseAvailable = true) {
  let document = structuredClone(initial);
  let previous: Record<string, unknown> | undefined;
  let transaction = false;
  let held = false;
  const statements: string[] = [];
  Object.assign(globalThis, { __visibilitySettingsPg: {
    async query({ text, rowMode }: { text: string; rowMode?: "array" }, params: readonly unknown[] = []) {
      const sql = text.trim().replace(/\s+/g, " ");
      statements.push(sql);
      if (sql === "begin") { assert.equal(transaction, false); transaction = true; previous = structuredClone(document); }
      else if (sql === "commit" || sql === "rollback") {
        assert.equal(transaction, true);
        if (sql === "rollback") document = previous;
        transaction = false; held = false;
      } else if (sql.startsWith("select pg_try_advisory_xact_lock")) {
        assert.equal(transaction, true);
        assert.deepEqual(params, ["github-repository-visibility"]);
        held = leaseAvailable;
        return { rows: [{ locked: leaseAvailable }] };
      } else if (sql.startsWith('select "value" from "app_settings"')) {
        assert.equal(rowMode, "array");
        return { rows: document ? [[structuredClone(document)]] : [] };
      } else if (sql.startsWith('select "id", "value", "updated_at" from "app_settings"')) {
        assert.equal(transaction, true);
        assert.match(sql, /for update$/);
        return { rows: document ? [["global", structuredClone(document), "2026-11-28T00:00:00Z"]] : [] };
      } else if (sql.startsWith('insert into "app_settings"')) {
        assert.equal(transaction, true);
        const inserted = JSON.parse(params[1] as string) as Record<string, unknown>;
        if (sql.includes(" on conflict do nothing")) document ??= inserted;
        else {
          assert.equal(held, true, "Schedule writes hold the same advisory key as the runner");
          assert.match(sql, /jsonb_set\("app_settings"\."value", '\{githubVisibilitySchedule\}', \$4::jsonb, true\)/);
          const policy = JSON.parse(params[3] as string) as GithubVisibilitySchedule;
          assert.deepEqual(inserted.githubVisibilitySchedule, policy);
          document = document ? { ...document, githubVisibilitySchedule: policy } : inserted;
        }
      } else if (sql.startsWith('update "app_settings"')) {
        assert.equal(transaction, true);
        document = JSON.parse(params[0] as string) as Record<string, unknown>;
      } else assert.fail("Unexpected SQL: " + sql);
      return { rows: [] };
    },
  } });
  return { statements, value: () => document };
}

test("schedule save writes only its branch, preserving quest policy, receipts and unknown siblings", async () => {
  const original = { chat: { retentionDays: 21 }, questSchedules: [{ questKey: "cauCa", enabled: true, windows: [{ start: "09:00", end: "10:00" }] }], futureField: { keep: true }, githubVisibilityStatus: { lastRunAt: "2026-11-27T12:00:00.000Z" } };
  const db = settingsDatabase(original);
  await saveGithubVisibilitySchedule(schedule);
  assert.deepEqual(db.value(), { ...original, githubVisibilitySchedule: schedule });
  settingsDatabase();
  await saveGithubVisibilitySchedule(schedule);
  assert.deepEqual((await getAppSettings()).githubVisibilitySchedule, schedule);
});

test("stale unrelated forms preserve latest schedule and runtime receipt", async () => {
  const db = settingsDatabase({ chat: { retentionDays: 7 } });
  const stale = await getAppSettings();
  await saveGithubVisibilitySchedule(schedule);
  const status = githubVisibilityStatusSchema.parse({ lastRunAt: "2026-11-28T02:30:00.000Z", desiredVisibility: "public", checked: 8, changed: 4, failed: 1 });
  db.value()!.githubVisibilityStatus = status;
  stale.chat.retentionDays = 18;
  await saveAppSettings(stale);
  assert.deepEqual((await getAppSettings()).githubVisibilitySchedule, schedule);
  assert.deepEqual((await getAppSettings()).githubVisibilityStatus, status);
  assert.equal((await getAppSettings()).chat.retentionDays, 18);
  await saveAppSettings({ ...stale });
  assert.deepEqual((await getAppSettings()).githubVisibilitySchedule, schedule);
  assert.deepEqual((await getAppSettings()).githubVisibilityStatus, status);
});

test("generic settings writers cannot activate a new visibility policy or forge receipts", async () => {
  settingsDatabase();
  const defaults = appSettingsSchema.parse({});
  defaults.githubVisibilitySchedule = schedule;
  defaults.githubVisibilityStatus = githubVisibilityStatusSchema.parse({ checked: 999 });
  await saveAppSettings(defaults);
  const actual = await getAppSettings();
  assert.equal(actual.githubVisibilitySchedule.enabled, false);
  assert.equal(actual.githubVisibilityStatus.checked, 0);
});

test("a running reconciliation makes configuration saves fail clearly without writing", async () => {
  const db = settingsDatabase({ githubVisibilitySchedule: schedule }, false);
  await assert.rejects(saveGithubVisibilitySchedule({ ...schedule, enabled: false }), { name: "GithubVisibilityScheduleBusyError" });
  assert.deepEqual(db.value(), { githubVisibilitySchedule: schedule });
  assert.equal(db.statements.some(sql => /^(insert|update)/.test(sql)), false);
  assert.equal(db.statements.at(-1), "rollback");
});

test("invalid save never enters the database", async () => {
  const db = settingsDatabase();
  await assert.rejects(saveGithubVisibilitySchedule({ ...schedule, windows: [] }), { name: "ZodError" });
  assert.deepEqual(db.statements, []);
});
