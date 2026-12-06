import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, realpath, rm } from "node:fs/promises";
import { dirname, basename, join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { DEFAULT_MINER_POOL, minerSettingsEnvironment, normalizeMinerSettings } from "./minerSettings.mjs";
import {
  assertStandaloneMining, buildXmrigConfig, ensureXmrig, minerCpuLimit,
  readMinerConfig, runMinerCli, validQrlWallet, verifyXmrigArchive,
} from "./qrlMinerRuntime.mjs";

// Public test data only; never an operator's wallet, private key or seed.
const bytes = Buffer.concat([Buffer.from([1, 5, 0]), Buffer.alloc(32)]);
const wallet = "Q" + bytes.toString("hex") + createHash("sha256").update(bytes).digest().subarray(-4).toString("hex");
const environment = { QRL_WALLET: wallet };

test("saved form settings feed the runtime and nonempty environment values override them", () => {
  assert.deepEqual(normalizeMinerSettings(), { wallet: "", pool: DEFAULT_MINER_POOL, threads: "auto" });
  const saved = normalizeMinerSettings({ wallet: " " + wallet + " ", pool: "sg.qrl.herominers.com:1166", threads: "2" });
  assert.equal(saved.threads, 2);
  const env = minerSettingsEnvironment(saved, { QRL_POOL: "", QRL_THREADS: "  ", OTHER: "preserved" });
  const config = buildXmrigConfig(readMinerConfig(env, { cpuLimit: 4, workerId: "fixture" }));
  assert.equal(config.pools[0].url, saved.pool);
  assert.equal(config.pools[0].user, wallet + ".fixture");
  assert.equal(config.cpu.rx.length, 2);
  const overrides = minerSettingsEnvironment(saved, { QRL_POOL: DEFAULT_MINER_POOL, QRL_THREADS: "1" });
  assert.equal(overrides.QRL_POOL, DEFAULT_MINER_POOL);
  assert.equal(readMinerConfig(overrides, { cpuLimit: 4 }).threads, 1);
  assert.equal(env.OTHER, "preserved");
  for (const invalid of [{ threads: "0" }, { threads: 257 }, { threads: 1.5 }, { pool: "pool:0" }, { pool: "user:secret@pool:1166" }, { wallet: "seed phrase" }]) {
    assert.throws(() => normalizeMinerSettings(invalid));
  }
});

test("wallet checksum, worker identity and pool address are validated", () => {
  assert.equal(validQrlWallet(wallet), true);
  assert.equal(validQrlWallet(wallet.slice(0, -1) + (wallet.endsWith("0") ? "1" : "0")), false);
  assert.throws(() => readMinerConfig({ QRL_WALLET: "seed phrase" }), /QRL_WALLET/);
  assert.throws(() => readMinerConfig({ ...environment, QRL_POOL: "user:secret@example.org:443" }), /QRL_POOL/);
  assert.throws(() => readMinerConfig({ ...environment, QRL_POOL: "pool.example:99999" }), /port/);
  assert.throws(() => readMinerConfig({ ...environment, QRL_WORKER: "worker; command" }), /QRL_WORKER/);
});

test("80 visible CPUs with a two-CPU cgroup use exactly two workers", () => {
  const limit = minerCpuLimit({ visible: 80, readFile: name => name.endsWith("/cpu.max") ? "200000 100000" : "" });
  assert.equal(limit, 2);
  const config = readMinerConfig(environment, { cpuLimit: limit, workerId: "fixture-miner" });
  const rendered = buildXmrigConfig(config);
  assert.deepEqual(rendered.cpu.rx, [-1, -1]);
  assert.equal(rendered.randomx.init, 2);
  assert.equal(rendered.randomx.numa, false);
  assert.equal(rendered.randomx.wrmsr, false);
  assert.equal(rendered.pools[0].algo, "rx/0");
  assert.equal(rendered.pools[0].tls, true);
  assert.equal(rendered.pools[0].user, wallet + ".fixture-miner");
  assert.equal(rendered.http.host, "127.0.0.1");
  assert.throws(() => readMinerConfig({ ...environment, QRL_THREADS: "3" }, { cpuLimit: limit }), /CPU allocation/);
});

test("v1 quota and an explicit smaller thread count are respected", () => {
  const files = { "/sys/fs/cgroup/cpu/cpu.cfs_quota_us": "300000", "/sys/fs/cgroup/cpu/cpu.cfs_period_us": "100000" };
  assert.equal(minerCpuLimit({ visible: 16, readFile: name => files[name] || "" }), 3);
  const settings = readMinerConfig({ ...environment, QRL_THREADS: "1", QRL_TLS: "false", QRL_MODE: "solo" }, { cpuLimit: 2 });
  const rendered = buildXmrigConfig(settings);
  assert.equal(rendered.cpu.rx.length, 1);
  assert.equal(rendered.pools[0].tls, false);
  assert.ok(rendered.pools[0].user.startsWith("solo:"));
});

test("GitHub Actions may validate configuration but cannot start mining", async () => {
  const env = { ...environment, GITHUB_ACTIONS: "true" };
  assert.throws(() => assertStandaloneMining(env), /outside GitHub Actions/);
  let spawned = false;
  await assert.rejects(runMinerCli({ env, cpuLimit: 2, args: [], spawn() { spawned = true; throw new Error("Must not spawn"); } }), /outside GitHub Actions/);
  assert.equal(spawned, false);
  const before = console.log;
  const output = [];
  try {
    console.log = value => output.push(value);
    assert.equal(await runMinerCli({ env, cpuLimit: 2, args: ["--print-config"] }), 0);
  } finally { console.log = before; }
  assert.equal(JSON.parse(output[0]).pools[0].algo, "rx/0");
});

test("unverified downloads are never extracted or executed", async () => {
  assert.throws(() => verifyXmrigArchive(Buffer.from("not an official archive")), /SHA-256/);
  const directory = await mkdtemp(join(tmpdir(), "qrl-miner-test-"));
  try {
    await assert.rejects(ensureXmrig(directory, {
      platform: "linux", arch: "x64",
      fetch: async () => new Response("unverified archive", { status: 200 }),
    }), /SHA-256/);
  } finally {
    const resolved = await realpath(directory);
    const expectedParent = await realpath(tmpdir());
    if (dirname(resolved) !== expectedParent || !basename(resolved).startsWith("qrl-miner-test-")) throw new Error("Unexpected test cleanup path.");
    await rm(resolved, { recursive: true, force: true });
  }
});
