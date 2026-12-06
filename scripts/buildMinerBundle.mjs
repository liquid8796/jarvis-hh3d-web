import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
const directory = mkdtempSync(path.join(tmpdir(), "qrl-runtime-"));
try {
  const files = ["miner.mjs", "minerSettings.mjs", "qrlMinerContract.mjs", "qrlMinerRuntime.mjs", "qrlMinerSupervisor.mjs"];
  for (const name of files) cpSync(path.join(root, "scripts", name), path.join(directory, name));
  const { version } = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  writeFileSync(path.join(directory, "package.json"), JSON.stringify({ name: "jarvis-qrl-runtime", type: "module", private: true, version }) + "\n");
  execFileSync("tar", ["-czf", "runtime.tgz", ...files, "package.json"], { cwd: directory });
  const output = path.join(root, "public", "qrl-miner");
  mkdirSync(output, { recursive: true });
  cpSync(path.join(directory, "runtime.tgz"), path.join(output, "runtime.tgz"));
  writeFileSync(path.join(output, "version.json"), JSON.stringify({ version }) + "\n");
  console.log("Miner runtime bundle v" + version + " built.");
} finally {
  const resolved = realpathSync(directory);
  if (path.dirname(resolved) !== realpathSync(tmpdir()) || !path.basename(resolved).startsWith("qrl-runtime-")) throw new Error("Unexpected miner staging directory.");
  rmSync(resolved, { recursive: true, force: true });
}
