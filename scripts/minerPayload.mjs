import { DEFAULT_QRL_POOL, XMRIG_VERSION, validQrlWallet } from "./qrlMinerContract.mjs";
import { normalizeMinerSettings } from "./minerSettings.mjs";
import { MINER_WORKFLOW_FILE, renderMinerCheckWorkflow } from "../src/lib/validation/minerContract.mjs";
export { isMinerPurpose } from "../src/lib/validation/minerContract.mjs";

export const MINER_PREFIX = "qrl-miner/";
export const MINER_PROJECT_PATH = MINER_PREFIX + "project.json";
export const MINER_SOURCE_FILES = Object.freeze(["scripts/miner.mjs", "scripts/minerSettings.mjs", "scripts/qrlMinerContract.mjs", "scripts/qrlMinerRuntime.mjs", "scripts/qrlMinerRuntime.test.mjs"]);

export function buildMinerPayload({ source, workerId, workflowFile = MINER_WORKFLOW_FILE, minerConfig = {} }) {
  const settings = normalizeMinerSettings(minerConfig);
  if (settings.wallet && !validQrlWallet(settings.wallet)) throw new Error("Invalid QRL payout address checksum.");
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.ya?ml$/.test(workflowFile)) throw new Error("Miner CI must use a safe workflow filename.");
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(workerId || "")) throw new Error("A miner repository needs a valid unique worker id.");
  const { version } = JSON.parse(source.read("package.json").toString("utf8"));
  if (typeof version !== "string" || !version.trim()) throw new Error("Missing miner release version.");
  const pkg = {
    name: "qrl-miner-runtime", private: true, version, type: "module",
    description: "Standalone QRL RandomX miner for your own permitted machine or VPS.",
    engines: { node: ">=22" },
    scripts: { start: "node miner.mjs", miner: "node miner.mjs", config: "node miner.mjs --print-config" },
  };
  const serialize = value => Buffer.from(JSON.stringify(value, null, 2) + "\n", "utf8");
  const files = new Map([
    [".github/workflows/" + workflowFile, Buffer.from(renderMinerCheckWorkflow(), "utf8")],
    [MINER_PROJECT_PATH, serialize({ managedBy: "jarvis-qrl-miner", purpose: "miner", workerId, version, xmrigVersion: XMRIG_VERSION })],
    [MINER_PREFIX + "settings.json", serialize(settings)],
    [MINER_PREFIX + "package.json", serialize(pkg)],
    [MINER_PREFIX + "package-lock.json", serialize({ name: pkg.name, version, lockfileVersion: 3, requires: true, packages: { "": { name: pkg.name, version, engines: pkg.engines } } })],
    [MINER_PREFIX + ".gitignore", Buffer.from(".env\n.qrl-miner-state/\nnode_modules/\n*.log\n", "utf8")],
    [MINER_PREFIX + ".env.example", Buffer.from([
      "# Optional overrides of settings.json saved by the admin form. Blank values keep saved settings.",
      "# Only use a public payout address; never enter a private key or wallet seed.",
      "QRL_WALLET=",
      "QRL_POOL=",
      "QRL_THREADS=",
      "QRL_TLS=true",
      "QRL_MODE=pool",
      "# Optional: QRL_WORKER overrides the repository worker id.",
      "# Optional: QRL_XMRIG_PATH uses an existing official XMRig executable.",
      "",
    ].join("\n"), "utf8")],
    [MINER_PREFIX + "README.md", Buffer.from([
      "# QRL miner",
      "",
      "This repository contains a standalone QRL RandomX miner. Run it directly on a machine/VPS whose provider permits mining.",
      "GitHub stores the source; GitHub Actions does not run this miner.",
      "The QRL source checks workflow only parses and tests source code; it never downloads or starts XMRig.",
      "",
      "## Run",
      "",
      "Use Node.js 22 or newer. Automatic XMRig installation supports Linux x64 and requires tar.",
      "The runtime downloads the official XMRig " + XMRIG_VERSION + " archive and verifies its pinned SHA-256 before extraction.",
      "",
      "    cd qrl-miner",
      "    cp .env.example .env",
      "",
      "settings.json contains the wallet, pool and CPU defaults saved in the admin form. These values are public if the repository is public.",
      "An optional .env overrides nonempty values. If no wallet was saved, set QRL_WALLET locally before mining. Never use a private key or seed.",
      "",
      "The launcher uses Node.js built-ins and needs no npm dependencies.",
      "",
      "    node miner.mjs --print-config",
      "    node miner.mjs",
      "",
      "The default pool is " + DEFAULT_QRL_POOL + " with TLS enabled and pool mining selected. Saved form values are used unless a nonempty local environment value overrides them.",
      "QRL_THREADS=auto respects the current CPU allocation, including Docker cgroup quotas.",
      "You can explicitly choose a thread count up to that allocation. Fast RandomX needs approximately 2.3 GiB RAM.",
      "NUMA duplication, MSR reads/writes and GPU mining are disabled. The official XMRig developer donation is 1%. Pool fees are separate.",
      "",
      "## Operation",
      "",
      "The process runs in the foreground and forwards SIGINT/SIGTERM to XMRig. Use your machine's normal service manager for a persistent deployment.",
      "Statistics are restricted to http://127.0.0.1:18088/2/summary on the mining machine.",
      "Generated configuration and downloaded binaries stay in .qrl-miner-state and are ignored by Git.",
      "QRL_MODE=solo selects SOLO explicitly when the pool supports it; the default remains pool.",
      "",
      "## Updates",
      "",
      "Pull the repository's new revision and restart the miner on your machine. Updating this repository never dispatches a mining job on GitHub Actions.",
      "Other project files in the repository are preserved; Jarvis owns only the files in qrl-miner.",
      "",
    ].join("\n"), "utf8")],
  ]);
  for (const rel of MINER_SOURCE_FILES) files.set(MINER_PREFIX + rel.slice("scripts/".length), source.read(rel));
  return files;
}
