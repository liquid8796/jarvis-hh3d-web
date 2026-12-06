/** Exercise the production payload/process adapters without GitHub or database mutations. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, realpath, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { productionGithubProvisionDependencies as production, resolveGithubProvisioningTemp } from "../src/lib/services/githubProvisioning";

const root = process.cwd();
const release = await mkdtemp(path.join(await realpath(tmpdir()), "gitless-provision-test-"));
let prepared: Awaited<ReturnType<typeof production.localPreflight>> | undefined;
try {
  for (const relative of ["scripts/githubProvisioningPayload.mjs", "scripts/minerSettings.mjs", "scripts/qrlMinerContract.mjs", "scripts/minerPayload.mjs", "scripts/miner.mjs", "scripts/qrlMinerRuntime.mjs", "scripts/qrlMinerSupervisor.mjs", "src/lib/validation/minerContract.mjs", "scripts/githubPublicIdentity.mjs", "scripts/khoiloiPayload.mjs", "scripts/khoiloiNaming.mjs", "scripts/worker.mjs", "src/lib/quest-engine", "src/lib/worker/controlFollow.mjs", "src/lib/worker/selfUpdate.mjs", "deploy/github/linh-su.yml", "package.json"]) {
    await mkdir(path.dirname(path.join(release, relative)), { recursive: true });
    await cp(path.join(root, relative), path.join(release, relative), { recursive: true });
  }
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
  process.env.WORKER_TOKEN = "fixture-worker-token";
  process.env.DATABASE_URL = "postgresql://unused.invalid/fixture";
  process.chdir(release);
  const ctx = { pat: "fixture-pat", repo: "fixture-project", workerId: "fixture-worker", owner: "Fixture", slug: "Fixture/fixture-project", workflowFile: "custom.yaml", dailyPushes: 4, generatedRepo: false, visibility: "public" as const, deferPrimary: false, now: Date.now, deadlineAt: Date.now() + 210_000 };
  prepared = await production.localPreflight(ctx);
  const tempRoot = await realpath(tmpdir());
  for (const rejected of [tempRoot, root, release, path.join(root, "github-provision-Outside"), path.join(tempRoot, "github-provision-x", "nested"), "github-provision-relative"]) await assert.rejects(resolveGithubProvisioningTemp(rejected));
  assert.equal(await resolveGithubProvisioningTemp(prepared.directory), await realpath(prepared.directory));
  const link = path.join(tempRoot, `github-provision-Link${Date.now()}`);
  try { await symlink(release, link, "junction"); await assert.rejects(resolveGithubProvisioningTemp(link)); } finally { await unlink(link); }
  assert.ok(prepared.encryptedPat.startsWith("v1."));
  const proof = await production.stage(ctx, prepared);
  assert.match(proof.initialCommitSha, /^[a-f0-9]{40}$/);
  const workflow = await readFile(path.join(prepared.directory, ".github/workflows/custom.yaml"), "utf8");
  assert.ok(workflow.includes("WORKER_ID: fixture-worker"));
  assert.ok(workflow.includes("/actions/workflows/$wf_file/dispatches"));
  assert.ok(!workflow.includes("/actions/workflows/linh-su.yml/dispatches"));
  assert.ok(!workflow.includes("__PUBLIC_WORKFLOW_NAME__") && !workflow.includes("__PUBLIC_JOB_NAME__"));
  assert.match(workflow, /^jobs:\r?\n  linh-su:\r?\n    name: "[A-Za-z0-9 '&-]+"$/m);
  await assert.rejects(readFile(path.join(prepared.directory, "package.json")), { code: "ENOENT" });
  assert.ok(!workflow.includes(ctx.pat));
  assert.ok(!workflow.includes(process.env.WORKER_TOKEN));
  await production.dispose(prepared);
  prepared = undefined;
  const walletBytes = Buffer.concat([Buffer.from([1, 5, 0]), Buffer.alloc(32)]);
  const wallet = "Q" + walletBytes.toString("hex") + createHash("sha256").update(walletBytes).digest().subarray(-4).toString("hex");
  const minerConfig = { wallet, pool: "de.qrl.herominers.com:1166", threads: 1 };
  const minerContext = { ...ctx, purpose: "miner" as const, minerConfig, workflowFile: "qrl-miner.yml", dailyPushes: 0 };
  prepared = await production.localPreflight(minerContext);
  assert.equal(prepared.workerToken, "");
  const minerManifest = JSON.parse(await readFile(path.join(prepared.directory, "qrl-miner/project.json"), "utf8"));
  assert.equal(minerManifest.workerId, ctx.workerId);
  assert.equal(minerManifest.purpose, "miner");
  assert.deepEqual(JSON.parse(await readFile(path.join(prepared.directory, "qrl-miner/settings.json"), "utf8")), minerConfig);
  const minerCi = await readFile(path.join(prepared.directory, ".github/workflows/qrl-miner.yml"), "utf8");
  assert.match(minerCi, /Run QRL miner/);
  assert.ok(!minerCi.includes("node --test") && !minerCi.includes("node --check"));
  assert.ok(!minerCi.includes("WORKER_TOKEN") && !minerCi.includes("npm run miner"));
  assert.ok((await readFile(path.join(prepared.directory, "qrl-miner/miner.mjs"), "utf8")).includes("runMinerCli"));
  const minerPackage = JSON.parse(await readFile(path.join(prepared.directory, "qrl-miner/package.json"), "utf8"));
  const minerLock = JSON.parse(await readFile(path.join(prepared.directory, "qrl-miner/package-lock.json"), "utf8"));
  assert.equal(minerPackage.version, minerLock.packages[""].version);
  const minerDirectory = path.join(prepared.directory, "qrl-miner");
  const cliEnv = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, NODE_ENV: "test" as const, GITHUB_ACTIONS: "true" };
  assert.ok((await readFile(path.join(minerDirectory, "qrlMinerSupervisor.mjs"), "utf8")).includes("superviseMiner"));
  const rendered = JSON.parse(execFileSync(process.execPath, ["miner.mjs", "--print-config"], { cwd: minerDirectory, env: cliEnv, encoding: "utf8" }));
  assert.equal(rendered.pools[0].url, minerConfig.pool);
  assert.equal(rendered.pools[0].user, wallet + "." + ctx.workerId);
  assert.equal(rendered.cpu.rx.length, 1);
  await writeFile(path.join(minerDirectory, ".env"), "QRL_POOL=sg.qrl.herominers.com:1166\nQRL_WALLET=\nQRL_THREADS=\n");
  const overridden = JSON.parse(execFileSync(process.execPath, ["miner.mjs", "--print-config"], { cwd: minerDirectory, env: cliEnv, encoding: "utf8" }));
  assert.equal(overridden.pools[0].url, "sg.qrl.herominers.com:1166");
  assert.equal(overridden.pools[0].user, rendered.pools[0].user);
  await writeFile(path.join(release, "deploy/github/linh-su.yml"), "name: invalid template\\n");
  await assert.rejects(production.localPreflight(ctx));
  console.log("PASS: gitless production staging, custom self-dispatch, invalid template rejection, secret boundary and guarded cleanup; no GitHub/DB calls.");
} finally {
  process.chdir(root);
  if (prepared) await production.dispose(prepared);
  const resolved = await realpath(release);
  assert.equal(path.dirname(resolved), await realpath(tmpdir()));
  assert.ok(path.basename(resolved).startsWith("gitless-provision-test-"));
  await rm(resolved, { recursive: true, force: true });
}
