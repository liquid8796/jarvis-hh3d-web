#!/usr/bin/env node
/** Offline state-machine checks for selected-primary deletion. No real DB, PAT, or network. */
import assert from "node:assert/strict";
import { appSettingsSchema, type AppSettings } from "../src/lib/services/settings";
import {
  deletePrimaryGithubStation,
  type GithubPrimaryDeletionDependencies,
} from "../src/lib/services/githubPrimaryDeletion";
import { githubPrimaryStationFingerprint } from "../src/lib/validation/githubPrimaryDeletion";

type Station = AppSettings["githubStations"][number];
type RouteCall = { method: string; path: string; auth: string };

const station = (owner: string, repo: string, id: number, pat: string, companions: string[] = []): Station =>
  appSettingsSchema.parse({ githubStations: [{
    owner, repo, workerId: repo, githubId: id, provisionedBy: "jarvis", pat,
    companionRepos: companions.map((name) => ({ repo: name, managedBy: "ollama" })),
  }] }).githubStations[0];

function fixture(options: {
  stations?: Station[];
  identity?: Record<string, { status: number; login?: string; message?: string; scopes?: string }>;
  accountStatus?: number;
  accountMessage?: string;
  visibleByPat?: Record<string, string[]>;
  repoStatus?: Record<string, number>;
  deleteStatus?: Record<string, Record<string, number>>;
  keepAfterDelete?: string[];
  busy?: boolean;
  requestError?: (call: RouteCall) => boolean;
  beforeMutate?: (state: AppSettings, mutation: number) => void;
} = {}) {
  let state = appSettingsSchema.parse({ githubStations: options.stations ?? [
    station("Owner", "main-one", 101, "pat-a", ["companion-a", "companion-b"]),
    station("owner", "main-two", 102, "pat-b", ["companion-c"]),
    station("Other", "foreign", 201, "pat-other", ["foreign-companion"]),
  ] });
  const calls: RouteCall[] = [];
  const leases: Array<{slug: string; workerId: string}[]> = [];
  let mutations = 0;
  const deleted = new Set<string>();
  const repos = new Map<string, { id: number; full_name: string; private: boolean }>();
  for (const item of state.githubStations) repos.set(`${item.owner}/${item.repo}`.toLowerCase(), {
    id: item.githubId ?? 1, full_name: `${item.owner}/${item.repo}`, private: false,
  });
  const identity = options.identity ?? {
    "pat-a": { status: 200, login: "Owner", scopes: "repo, workflow, delete_repo" },
    "pat-b": { status: 200, login: "Owner", scopes: "repo, workflow, delete_repo" },
    "pat-other": { status: 200, login: "Other", scopes: "repo, workflow, delete_repo" },
  };
  const visible = (pat: string, slug: string) => options.visibleByPat?.[pat]?.some((entry) => entry.toLowerCase() === slug) ?? true;
  const dependencies: GithubPrimaryDeletionDependencies = {
    deadlineAt: Date.now() + 60_000,
    read: async () => structuredClone(state),
    mutate: async (change) => {
      const next = structuredClone(state);
      options.beforeMutate?.(next, ++mutations);
      change(next);
      state = appSettingsSchema.parse(next);
    },
    acquireLease: async (_owner, targets) => { leases.push([...targets]); return options.busy ? null : ({ assertHeld: async () => {}, release: async () => {} }); },
    openPat: (value) => value,
    request: async (url, init) => {
      const parsed = new URL(url);
      const auth = new Headers(init.headers).get("authorization")?.replace(/^Bearer /, "") ?? "";
      const call = { method: String(init.method), path: parsed.pathname, auth };
      calls.push(call);
      if (options.requestError?.(call)) throw new Error("secret transport failure");
      if (parsed.pathname === "/user") {
        const reply = identity[auth] ?? { status: 401 };
        return new Response(JSON.stringify({ ...(reply.login ? { login: reply.login } : {}), ...(reply.message ? { message: reply.message } : {}) }), {
          status: reply.status, headers: reply.scopes ? { "x-oauth-scopes": reply.scopes } : undefined,
        });
      }
      if (parsed.pathname.toLowerCase() === "/users/owner") {
        return new Response(JSON.stringify(options.accountMessage ? { message: options.accountMessage } : { login: "Owner" }), { status: options.accountStatus ?? 200 });
      }
      const match = /^\/repos\/([^/]+)\/([^/]+)$/.exec(parsed.pathname);
      assert.ok(match, `unexpected GitHub path ${parsed.pathname}`);
      const slug = `${decodeURIComponent(match[1])}/${decodeURIComponent(match[2])}`.toLowerCase();
      const configured = options.repoStatus?.[slug];
      const existing = repos.get(slug);
      if (call.method === "GET") {
        if (deleted.has(slug) || configured === 451) return new Response("", { status: configured ?? 404 });
        if (!existing || configured === 404 || (auth && !visible(auth, slug))) return new Response("", { status: 404 });
        if (configured && configured !== 200) return new Response(JSON.stringify({ message: "provider detail" }), { status: configured });
        return new Response(JSON.stringify(existing), { status: 200 });
      }
      assert.equal(call.method, "DELETE");
      const status = options.deleteStatus?.[slug]?.[auth] ?? 204;
      if (status === 204 && !options.keepAfterDelete?.includes(slug)) deleted.add(slug);
      return new Response(status === 204 ? null : JSON.stringify({ message: "provider detail" }), { status });
    },
  };
  return { dependencies, calls, leases, deleted, state: () => structuredClone(state), repos };
}

const selectedOf = (f: ReturnType<typeof fixture>, slug: string) =>
  f.state().githubStations.find(row => (row.owner + "/" + row.repo).toLowerCase() === slug.toLowerCase())!;
const remove = (f: ReturnType<typeof fixture>, slug = "Owner/main-one", expected?: string) =>
  deletePrimaryGithubStation(slug, expected ?? (selectedOf(f, slug) ? githubPrimaryStationFingerprint(selectedOf(f, slug)) : "missing"), f.dependencies);
const siblings = (f: ReturnType<typeof fixture>, slug = "Owner/main-one") =>
  f.state().githubStations.filter(row => (row.owner + "/" + row.repo).toLowerCase() !== slug.toLowerCase());
let passed = 0;
async function check(name: string, run: () => Promise<void>) {
  await run(); console.log("ok " + ++passed + " - " + name);
}
await check("live deletion only deletes the selected repo and preserves sibling rows byte-for-byte", async () => {
  const f = fixture(), before = siblings(f);
  const result = await remove(f, "OWNER/main-one");
  assert.equal(result.ok, true); assert.equal(result.matched, 1); assert.equal(result.deleted, 1);
  assert.deepEqual(f.state().githubStations, before);
  assert.deepEqual([...f.deleted], ["owner/main-one"]);
  assert.deepEqual(f.leases[0], [{ slug: "Owner/main-one", workerId: "main-one" }]);
  for (const name of ["main-two", "companion-a", "companion-b", "companion-c", "foreign"]) {
    assert.ok(!f.calls.some(call => call.path.toLowerCase().includes(name)));
  }
  assert.match(result.message, /2 repo phụ không nhận yêu cầu xóa/);
});
await check("deferred Miner removal preserves Worker hashmanifest and does not open PATs or call GitHub", async () => {
  const worker = station("Owner", "hashmanifest", 101, "pat-a", ["worker-companion"]);
  const miner = station("owner", "future-miner", 102, "revoked", ["miner-companion"]);
  miner.purpose = "miner"; miner.primaryDeferred = true; delete miner.githubId;
  const other = station("owner", "other-miner", 103, "pat-b"); other.purpose = "miner";
  const f = fixture({ stations: [worker, miner, other], requestError: () => true });
  const before = siblings(f, "Owner/future-miner"); let opened = 0;
  f.dependencies.openPat = () => { opened++; throw Error("No credential access allowed"); };
  const result = await remove(f, "Owner/future-miner");
  assert.equal(result.ok, true); assert.equal(result.localOnly, true);
  assert.equal(result.matched, 0); assert.equal(result.deleted, 0); assert.equal(result.alreadyAbsent, 0);
  assert.equal(opened, 0); assert.equal(f.calls.length, 0); assert.equal(f.deleted.size, 0);
  assert.deepEqual(f.state().githubStations, before);
  assert.deepEqual(f.leases[0], [{ slug: "owner/future-miner", workerId: "future-miner" }]);
});
await check("selecting a live Worker does not remove a deferred Miner on the same account", async () => {
  const worker = station("Owner", "main-one", 101, "pat-a");
  const miner = station("owner", "future-miner", 102, "pat-b"); miner.purpose = "miner"; miner.primaryDeferred = true; delete miner.githubId;
  const f = fixture({ stations: [worker, miner] });
  assert.equal((await remove(f)).ok, true);
  assert.deepEqual(f.state().githubStations, [miner]);
  assert.ok(!f.calls.some(call => call.path.includes("future-miner")));
});
await check("selected confirmation is one-line and survives native multipart round-trip", async () => {
  const f = fixture();
  const expected = githubPrimaryStationFingerprint(selectedOf(f, "Owner/main-one"));
  assert.ok(!expected.includes("main-two") && !/[\r\n]/.test(expected));
  const form = new FormData(); form.set("expectedStation", expected);
  const submitted = String((await new Request("https://fixture.invalid/delete", { method: "POST", body: form }).formData()).get("expectedStation"));
  assert.equal(submitted, expected);
  assert.equal((await remove(f, "Owner/main-one", submitted)).ok, true);
  assert.deepEqual([...f.deleted], ["owner/main-one"]);
});
await check("missing, wrong-row, changed-ID and old owner-group confirmations fail before lease or request", async () => {
  const f = fixture();
  const confirmations = ["", "owner/main-one#101", "owner/main-one#101\r\nowner/main-two#102",
    githubPrimaryStationFingerprint(selectedOf(f, "Owner/main-two")),
    githubPrimaryStationFingerprint({ ...selectedOf(f, "Owner/main-one"), githubId: 999 })];
  for (const expected of confirmations) {
    const test = fixture();
    assert.equal((await remove(test, "Owner/main-one", expected)).ok, false);
    assert.equal(test.calls.length, 0); assert.equal(test.leases.length, 0); assert.equal(test.deleted.size, 0);
    assert.equal(test.state().githubStations.length, 3);
  }
});
await check("busy locks and a selected row changing identity retain the registry", async () => {
  const busy = fixture({ busy: true });
  assert.equal((await remove(busy)).ok, false); assert.equal(busy.calls.length, 0);
  const f = fixture();
  const acquire = f.dependencies.acquireLease;
  f.dependencies.acquireLease = async (...args) => {
    const changed = f.state(); changed.githubStations[0].workerId = "replacement-worker";
    f.dependencies.read = async () => changed;
    return acquire(...args);
  };
  assert.equal((await remove(f)).ok, false); assert.equal(f.calls.length, 0);
  assert.equal(f.state().githubStations.length, 3);
});
await check("deferred activation during removal is rejected without a remote request", async () => {
  const miner = station("Owner", "future-miner", 102, "pat-a"); miner.purpose = "miner"; miner.primaryDeferred = true; delete miner.githubId;
  const f = fixture({ stations: [miner], beforeMutate: state => { state.githubStations[0].primaryDeferred = false; state.githubStations[0].githubId = 999; } });
  assert.equal((await remove(f, "Owner/future-miner")).ok, false);
  assert.equal(f.calls.length, 0); assert.equal(f.state().githubStations.length, 1);
});
await check("unrelated sibling changes survive and do not invalidate the selected confirmation", async () => {
  const f = fixture({ beforeMutate: (state, mutation) => {
    state.githubStations[1].lastPingNote = "fresh sibling update";
    if (mutation === 1) state.githubStations.push(station("owner", "added-later", 103, "pat-b"));
  } });
  assert.equal((await remove(f)).ok, true);
  assert.deepEqual(f.state().githubStations.map(row => row.repo), ["main-two", "foreign", "added-later"]);
  assert.equal(f.state().githubStations[0].lastPingNote, "fresh sibling update");
  assert.ok(!f.calls.some(call => /main-two|added-later/.test(call.path)));
});
await check("missing, duplicate selected names and selected-primary companion collisions stop before GitHub", async () => {
  for (const rows of [
    [station("Owner", "other", 1, "pat-a")],
    [station("Owner", "main-one", 1, "pat-a"), station("owner", "MAIN-ONE", 2, "pat-b")],
    [station("Owner", "main-one", 1, "pat-a"), station("owner", "other", 2, "pat-b", ["main-one"])],
  ]) {
    const f = fixture({ stations: rows });
    assert.equal((await remove(f)).ok, false); assert.equal(f.calls.length, 0);
    assert.equal(f.state().githubStations.length, rows.length);
  }
});
await check("ID or full-name mismatch on the selected remote prevents deletion", async () => {
  for (const field of ["id", "full_name"]) {
    const f = fixture(), repo = f.repos.get("owner/main-one")!;
    if (field === "id") repo.id = 999; else repo.full_name = "Owner/replacement";
    assert.equal((await remove(f)).ok, false);
    assert.ok(!f.calls.some(call => call.method === "DELETE"));
  }
  const legacy = station("Owner", "legacy", 101, "pat-a"); delete legacy.githubId; legacy.primaryDeleteVerifiedGithubId = 101;
  const f = fixture({ stations: [legacy] }); f.repos.get("owner/legacy")!.id = 999;
  assert.equal((await remove(f, "Owner/legacy")).ok, false);
  assert.ok(!f.calls.some(call => call.method === "DELETE"));
});
await check("an unrelated sibling remote mismatch is never probed", async () => {
  const f = fixture(); f.repos.get("owner/main-two")!.id = 999;
  assert.equal((await remove(f)).ok, true);
  assert.ok(!f.calls.some(call => call.path.includes("main-two")));
  assert.equal(f.state().githubStations[0].repo, "main-two");
});
await check("same-owner PAT fallback only authenticates the selected target", async () => {
  const f = fixture({ deleteStatus: { "owner/main-one": { "pat-a": 403, "pat-b": 204 } } });
  assert.equal((await remove(f)).ok, true);
  assert.deepEqual(f.calls.filter(call => call.method === "DELETE").map(call => [call.path.toLowerCase(), call.auth]),
    [["/repos/owner/main-one", "pat-a"], ["/repos/owner/main-one", "pat-b"]]);
  const restricted = fixture({ visibleByPat: { "pat-a": ["owner/main-two"], "pat-b": ["owner/main-one"] } });
  assert.equal((await remove(restricted)).ok, true);
  assert.ok(!restricted.calls.some(call => call.path.includes("main-two")));
});
await check("disabled accounts detach only the selected row", async () => {
  for (const setup of [
    { identity: { "pat-a": { status: 403, message: "Your account has been suspended." }, "pat-b": { status: 401 } } },
    { identity: { "pat-a": { status: 451 }, "pat-b": { status: 401 } } },
    { identity: { "pat-a": { status: 401 }, "pat-b": { status: 401 } }, accountStatus: 404 },
  ]) {
    const f = fixture(setup), before = siblings(f);
    const result = await remove(f);
    assert.equal(result.ok, true); assert.equal(result.localOnly, true);
    assert.deepEqual(f.state().githubStations, before);
    assert.ok(!f.calls.some(call => call.method === "DELETE"));
  }
});
await check("a legal block during DELETE removes only the selected registry row", async () => {
  const f = fixture({ deleteStatus: { "owner/main-one": { "pat-a": 451 } } }), before = siblings(f);
  assert.equal((await remove(f)).ok, true);
  assert.deepEqual(f.state().githubStations, before);
  assert.equal(f.calls.filter(call => call.method === "DELETE").length, 1);
});
await check("revoked and ambiguous owner credentials retain the selected row and every sibling", async () => {
  for (const setup of [
    { identity: { "pat-a": { status: 401 }, "pat-b": { status: 401 } }, accountStatus: 200 },
    { identity: { "pat-a": { status: 403, message: "API rate limit exceeded" }, "pat-b": { status: 401 } }, accountStatus: 404 },
    { identity: { "pat-a": { status: 500 }, "pat-b": { status: 401 } }, accountStatus: 404 },
    { identity: { "pat-a": { status: 403, message: "Your account has been suspended." }, "pat-b": { status: 500 } }, accountStatus: 404 },
  ]) {
    const f = fixture(setup), before = f.state().githubStations;
    assert.equal((await remove(f)).ok, false);
    assert.deepEqual(f.state().githubStations, before);
    assert.ok(!f.calls.some(call => call.method === "DELETE"));
  }
});
await check("ambiguous selected-repo reads cannot become absence through a public 404", async () => {
  const f = fixture({ repoStatus: { "owner/main-one": 500 } });
  assert.equal((await remove(f)).ok, false);
  assert.equal(f.state().githubStations.length, 3);
  assert.ok(!f.calls.some(call => call.method === "DELETE"));
});
await check("verified absence can remove one row but opaque restricted access cannot", async () => {
  const f = fixture({ repoStatus: { "owner/main-one": 404 } }), before = siblings(f);
  const result = await remove(f);
  assert.equal(result.ok, true); assert.equal(result.alreadyAbsent, 1); assert.equal(result.deleted, 0);
  assert.deepEqual(f.state().githubStations, before);
  const opaque = fixture({ identity: { "pat-a": { status: 200, login: "Owner" }, "pat-b": { status: 200, login: "Owner" } },
    repoStatus: { "owner/main-one": 404 } });
  assert.equal((await remove(opaque)).ok, false);
  assert.ok(!opaque.calls.some(call => call.method === "DELETE"));
});
await check("DELETE acknowledgment without disappearance does not remove registry data", async () => {
  const f = fixture({ keepAfterDelete: ["owner/main-one"] });
  const result = await remove(f);
  assert.equal(result.ok, false); assert.equal(result.deleted, 0);
  assert.equal(f.state().githubStations.length, 3);
  assert.equal(f.state().githubStations[0].primaryDeleteVerifiedGithubId, undefined);
});
await check("a verified deletion checkpoint supports retry after registry failure without affecting siblings", async () => {
  const f = fixture({ beforeMutate: (_state, mutation) => { if (mutation === 2) throw Error("Simulated registry failure"); } });
  const result = await remove(f);
  assert.equal(result.ok, false); assert.equal(result.deleted, 1);
  assert.equal(f.state().githubStations.length, 3);
  assert.equal(f.state().githubStations[0].primaryDeleteVerifiedGithubId, 101);
  const retry = fixture({ stations: f.state().githubStations,
    identity: { "pat-a": { status: 200, login: "Owner" }, "pat-b": { status: 200, login: "Owner" } },
    repoStatus: { "owner/main-one": 404 } });
  const resumed = await remove(retry);
  assert.equal(resumed.ok, true); assert.equal(resumed.alreadyAbsent, 1);
  assert.deepEqual(retry.state().githubStations, siblings(f));
});
await check("transport errors remain private and preserve all registry rows", async () => {
  const f = fixture({ requestError: call => call.path === "/user" });
  const result = await remove(f);
  assert.equal(result.ok, false); assert.equal(f.state().githubStations.length, 3);
  assert.ok(!JSON.stringify(result).includes("transport failure"));
});
console.log("Verified " + passed + " selected-primary deletion cases; no real DB, PAT or GitHub requests.");
