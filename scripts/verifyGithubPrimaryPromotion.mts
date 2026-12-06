import { buildWorkflowOnlyPayload, filesystemPayloadSource } from "./khoiloiPayload.mjs";
import assert from "node:assert/strict";
import { parseGithubRepositoryVisibility, planGithubPromotionHistory, promoteGithubCompanionToPrimary, type GithubPrimaryPromotionDependencies, type GithubPrimaryPromotionRemote } from "../src/lib/services/githubPrimaryPromotion";
import { appSettingsSchema, type AppSettings } from "../src/lib/services/settings";

const owner = "sample-owner";
const oldRepo = "primary-repo";
const nextRepo = "weather-workbench";

function makeSettings(deferred = false): AppSettings {
  return appSettingsSchema.parse({
    githubStations: [{
      owner, repo: oldRepo, workflowFile: "linh-su.yml", workerId: "worker-sample", pat: "fixture",
      provisionedBy: "jarvis", primaryDeferred: deferred, githubId: deferred ? undefined : 101,
      enabled: true, dailyPushes: 5,
      primarySource: deferred ? undefined : {
        managedBy: "ollama", language: "TypeScript", sourcePaths: ["src/old-primary.ts"],
        lastNurtureDay: "2026-09-23", pushesToday: 2, lastPushAt: "2026-09-23T10:00:00.000Z",
        lastPushOk: true, lastPushNote: "Old primary project was maintained.", nextDecisionAt: "2026-09-25T00:00:00.000Z",
      },
      companionRepos: [
        { repo: nextRepo, githubId: 202, actionsDisabled: true, managedBy: "ollama", language: "Python", sourcePaths: ["src/weather.py"], topic: "Weather project", lastNurtureDay: "2026-09-24", pushesToday: 1, lastPushAt: "2026-09-24T03:00:00.000Z", lastPushOk: true, lastPushNote: "Project source updated." },
        { repo: "keep-repo", githubId: 303, lastNurtureDay: null, pushesToday: 0, lastPushAt: null, lastPushOk: null, lastPushNote: "" },
      ],
      lastPingAt: null, lastCommitAt: null, lastPingOk: null, lastPingNote: "", workflowState: "",
    }],
  });
}

function harness(options: { deferred?: boolean; targetId?: number; failMutation?: boolean; targetActions?: boolean; initialPrivate?: boolean } = {}) {
  let state = makeSettings(!!options.deferred);
  const events: string[] = [];
  const enabled = new Map([[oldRepo, true], [nextRepo, !!options.targetActions]]);
  let targetPrivate = options.initialPrivate ?? false;
  const remote: GithubPrimaryPromotionRemote = {
    async info(_o, repo) {
      events.push("info:" + repo);
      if (repo === nextRepo) return { id: options.targetId ?? 202, full_name: owner + "/" + nextRepo, default_branch: "main", private: targetPrivate };
      if (repo === oldRepo && !options.deferred) return { id: 101, full_name: owner + "/" + oldRepo, default_branch: "main", private: false };
      return null;
    },
    async actionsEnabled(_o, repo) { events.push("state:" + repo); return enabled.get(repo) ?? false; },
    async disableActions(_o, repo) { events.push("off:" + repo); enabled.set(repo, false); },
    async enableActions(_o, repo) { events.push("on:" + repo); enabled.set(repo, true); },
    async setVisibility(_o, repo, visibility) {
      events.push("visibility:" + repo + ":" + visibility);
      targetPrivate = visibility === "private";
    },
    async installPayload(_o, repo, files) { events.push("install:" + repo + ":" + files.size); return { sha: "f".repeat(40) }; },
    async setWorkerSecret(_o, repo) { events.push("secret:" + repo); },
    async dispatch(_o, repo) { events.push("dispatch:" + repo); },
  };
  const deps: GithubPrimaryPromotionDependencies = {
    now: () => Date.parse("2026-09-24T04:30:00.000Z"),
    read: async () => state,
    mutate: async (change) => {
      events.push("mutate");
      if (options.failMutation) throw new Error("fixture");
      const next = structuredClone(state); change(next); state = appSettingsSchema.parse(next);
    },
    acquireLease: async () => ({ assertHeld: async () => { events.push("held"); }, release: async () => { events.push("release"); } }),
    openPat: value => value,
    preparePayload: async () => ({ files: new Map([[".github/workflows/linh-su.yml", Buffer.from("x")]]), workerToken: "fixture", dispose: async () => { events.push("dispose"); } }),
    remote: () => remote,
  };
  return { deps, events, enabled, get state() { return state; }, get targetPrivate() { return targetPrivate; } };
}

assert.equal(parseGithubRepositoryVisibility("keep"), "keep");
assert.equal(parseGithubRepositoryVisibility("public"), "public");
assert.equal(parseGithubRepositoryVisibility("private"), "private");
assert.equal(parseGithubRepositoryVisibility("secret"), null);
assert.deepEqual(planGithubPromotionHistory("default-sha", "main-sha"), {
  baseHead: "main-sha",
  parents: ["main-sha", "default-sha"],
});
assert.deepEqual(planGithubPromotionHistory("same-sha", "same-sha"), {
  baseHead: "same-sha",
  parents: ["same-sha"],
});
assert.deepEqual(planGithubPromotionHistory("default-only", null), {
  baseHead: "default-only",
  parents: ["default-only"],
});

{
  const h = harness();
  const result = await promoteGithubCompanionToPrimary(owner + "/" + oldRepo, nextRepo, h.deps);
  assert.equal(result.ok, true);
  assert.equal(result.newSlug, owner + "/" + nextRepo);
  const station = h.state.githubStations[0]!;
  assert.equal(station.repo, nextRepo);
  assert.equal(station.githubId, 202);
  assert.equal(station.initialCommitSha, "f".repeat(40));
  assert.equal(station.primarySource?.managedBy, "ollama");
  assert.equal(station.primarySource?.language, "Python");
  assert.deepEqual(station.primarySource?.sourcePaths, ["src/weather.py"]);
  assert.equal(station.primarySource?.nextDecisionAt, null);
  assert.match(station.primarySource?.lastPushNote ?? "", /source dự án cũ được giữ nguyên/);
  assert.deepEqual(station.companionRepos.map(item => item.repo).sort(), ["keep-repo", oldRepo].sort());
  const oldPrimary = station.companionRepos.find(item => item.repo === oldRepo);
  assert.equal(oldPrimary?.actionsDisabled, true);
  assert.equal(oldPrimary?.language, "TypeScript");
  assert.deepEqual(oldPrimary?.sourcePaths, ["src/old-primary.ts"]);
  assert.equal(h.events.includes("install:" + nextRepo + ":1"), true, "promotion overlays exactly one workflow file");
  assert.equal(h.enabled.get(oldRepo), false);
  assert.equal(h.enabled.get(nextRepo), true);
  assert.ok(h.events.indexOf("off:" + oldRepo) < h.events.indexOf("on:" + nextRepo));
  assert.ok(h.events.indexOf("on:" + nextRepo) < h.events.indexOf("mutate"));
}

{
  const h = harness({ deferred: true });
  const result = await promoteGithubCompanionToPrimary(owner + "/" + oldRepo, nextRepo, h.deps);
  assert.equal(result.ok, true);
  assert.deepEqual(h.state.githubStations[0]!.companionRepos.map(item => item.repo), ["keep-repo"]);
  assert.equal(h.events.includes("info:" + oldRepo), false);
  assert.equal(h.events.includes("off:" + oldRepo), false);
}

{
  const h = harness({ targetId: 999 });
  const result = await promoteGithubCompanionToPrimary(owner + "/" + oldRepo, nextRepo, h.deps);
  assert.equal(result.ok, false);
  assert.equal(h.events.some(event => event.startsWith("install:")), false);
}

{
  const h = harness({ failMutation: true });
  const result = await promoteGithubCompanionToPrimary(owner + "/" + oldRepo, nextRepo, h.deps);
  assert.equal(result.ok, false);
  assert.equal(h.state.githubStations[0]!.repo, oldRepo);
  assert.equal(h.enabled.get(nextRepo), false);
  assert.equal(h.enabled.get(oldRepo), true);
}

{
  const h = harness({ targetActions: true });
  const result = await promoteGithubCompanionToPrimary(owner + "/" + oldRepo, nextRepo, h.deps);
  assert.equal(result.ok, true);
  assert.ok(h.events.indexOf("off:" + nextRepo) < h.events.indexOf("install:" + nextRepo + ":1"));
}

{
  const h = harness({ initialPrivate: false });
  const result = await promoteGithubCompanionToPrimary(owner + "/" + oldRepo, nextRepo, { visibility: "private" }, h.deps);
  assert.equal(result.ok, true);
  assert.equal(result.visibility, "private");
  assert.equal(h.targetPrivate, true);
  assert.equal(h.state.githubStations[0]!.primaryVisibility, "private");
  assert.ok(h.events.includes("visibility:" + nextRepo + ":private"));
}

{
  const h = harness({ initialPrivate: false, failMutation: true });
  const result = await promoteGithubCompanionToPrimary(owner + "/" + oldRepo, nextRepo, { visibility: "private" }, h.deps);
  assert.equal(result.ok, false);
  assert.equal(h.targetPrivate, false, "registry failure restores the target's original public visibility");
  assert.ok(h.events.indexOf("visibility:" + nextRepo + ":private") < h.events.lastIndexOf("visibility:" + nextRepo + ":public"));
}

{
  const h = harness({ initialPrivate: true });
  const result = await promoteGithubCompanionToPrimary(owner + "/" + oldRepo, nextRepo, { visibility: "keep" }, h.deps);
  assert.equal(result.ok, true);
  assert.equal(result.visibility, "private");
  assert.equal(h.state.githubStations[0]!.primaryVisibility, "private");
  assert.equal(h.events.some(event => event.startsWith("visibility:")), false, "keep leaves GitHub visibility untouched");
}

{
  const h = harness();
  h.state.githubStations[0]!.purpose = "miner";
  h.deps.preparePayload = async (st) => {
    assert.equal(st.purpose, "miner");
    return {
      files: buildWorkflowOnlyPayload({ source: filesystemPayloadSource(process.cwd()), workerId: st.workerId, workflowFile: st.workflowFile, purpose: "miner" }),
      workerToken: "",
      dispose: async () => { h.events.push("dispose"); },
    };
  };
  const result = await promoteGithubCompanionToPrimary(owner + "/" + oldRepo, nextRepo, h.deps);
  assert.equal(result.ok, true);
  assert.equal(h.events.some(e => e.startsWith("secret:")), false, "miner without worker token skips secret");
  assert.equal(h.state.githubStations[0]!.purpose, "miner", "promoted station preserves purpose miner");
}

console.log("PASS: GitHub companion promotion swaps roles, handles deferred primary, checks identity, and restores the old primary on registry failure.");
