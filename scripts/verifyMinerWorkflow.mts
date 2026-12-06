import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { renderMinerWorkflow } from "../src/lib/validation/minerContract.mjs";
import { startMinerWorkflowIfIdle, type MinerRepositoryTransport } from "./deployMinerRepository";

const root = path.join(import.meta.dirname, "..");
const workflow = renderMinerWorkflow();
const match = /node --input-type=module <<'NODE'\n([\s\S]+?)\n\s+NODE/.exec(workflow);
assert.ok(match, "operational workflow must contain its real dispatch script");
const script = match[1].split("\n").map(line => line.replace(/^          /, "")).join("\n");
function chain(exit: string, elapsed: number, state = "active", status = 204) {
  const mock = 'globalThis.fetch = async (url, init) => { console.log(JSON.stringify({url,method:init?.method||"GET",body:init?.body})); return init?.method === "POST" ? new Response(null,{status:' + status + '}) : Response.json({state:' + JSON.stringify(state) + '}); };';
  const output = execFileSync(process.execPath, ["--input-type=module", "-e", mock + script], {
    encoding: "utf8", stdio: ["pipe", "pipe", "pipe"],
    env: { ...process.env, QRL_EXIT: exit, QRL_STARTED_AT: String(Date.now()/1000 - elapsed),
      GH_TOKEN: "fixture", GITHUB_API_URL: "https://fixture.invalid", GITHUB_REPOSITORY: "owner/repo",
      GITHUB_WORKFLOW_REF: "owner/repo/.github/workflows/custom.yaml@refs/heads/feature/miner", GITHUB_REF_NAME: "feature/miner" },
  });
  return output.split("\n").filter(line => line.startsWith("{")).map(line => JSON.parse(line));
}
assert.deepEqual(chain("1", 10), []);
for (const [exit, elapsed] of [["0", 9000], ["90", 10]] as const) {
  const calls = chain(exit, elapsed);
  assert.equal(calls.length, 2);
  assert.ok(calls[1].url.endsWith("/custom.yaml/dispatches"));
  assert.deepEqual(JSON.parse(calls[1].body), { ref: "feature/miner" });
}
assert.equal(chain("90", 10, "disabled_manually").length, 1);
assert.throws(() => chain("90", 10, "active", 403));

for (const mode of ["idle", "queued", "disabled"] as const) {
  const calls: string[] = [];
  const request: MinerRepositoryTransport = async (method, endpoint, expected, body) => {
    calls.push(method + " " + endpoint);
    if (method === "POST") { assert.deepEqual(body, { ref: "feature/miner" }); assert.deepEqual(expected, [204]); return {}; }
    return endpoint.includes("/runs?") ? { workflow_runs: mode === "queued" ? [{ status: "queued" }] : [] }
      : { state: mode === "disabled" ? "disabled_manually" : "active" };
  };
  await startMinerWorkflowIfIdle({ station: { owner: "owner", repo: "repo", workflowFile: "custom.yaml" }, branch: "feature/miner", request });
  assert.equal(calls.some(call => call.startsWith("POST")), mode === "idle");
}
execFileSync(process.execPath, [path.join(root, "scripts/buildMinerBundle.mjs")], { cwd: root, stdio: "pipe" });
const directory = mkdtempSync(path.join(realpathSync(tmpdir()), "miner-bundle-test-"));
try {
  copyFileSync(path.join(root, "public/qrl-miner/runtime.tgz"), path.join(directory, "runtime.tgz"));
  execFileSync("tar", ["-xzf", "runtime.tgz"], { cwd: directory });
  assert.equal(readdirSync(directory).some(file => file.endsWith(".test.mjs")), false);
  assert.equal(JSON.parse(readFileSync(path.join(directory, "package.json"), "utf8")).version,
    JSON.parse(readFileSync(path.join(root, "public/qrl-miner/version.json"), "utf8")).version);
  const bytes = Buffer.concat([Buffer.from([1, 5, 0]), Buffer.alloc(32)]);
  const wallet = "Q" + bytes.toString("hex") + createHash("sha256").update(bytes).digest().subarray(-4).toString("hex");
  const config = JSON.parse(execFileSync(process.execPath, ["miner.mjs", "--print-config"], {
    cwd: directory, encoding: "utf8",
    env: { ...process.env, QRL_CONFIG_DIR: directory, QRL_WALLET: wallet, QRL_THREADS: "1", QRL_POOL: "de.qrl.herominers.com:1166" },
  }));
  assert.equal(config.pools[0].user, wallet + ".qrl-miner");
} finally {
  const resolved = realpathSync(directory);
  assert.equal(path.dirname(resolved), realpathSync(tmpdir()));
  assert.ok(path.basename(resolved).startsWith("miner-bundle-test-"));
  rmSync(resolved, { recursive: true, force: true });
}
console.log("PASS: real workflow chaining, early-failure guard, disable/failure handling, custom branch/file, idle activation and extracted runtime bundle; no network/mining.");
