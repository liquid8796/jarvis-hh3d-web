import { createHash } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { availableParallelism, cpus } from "node:os";
import { chmod, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";

export const XMRIG_VERSION = "6.27.0";
export const XMRIG_LINUX_X64_SHA256 = "1357440946eff0ee02042473c2da96b0543f88ba4e45d9abde62ec7eb428ccdb";
export const DEFAULT_QRL_POOL = "de.qrl.herominers.com:1166";
const MAX_ARCHIVE_BYTES = 64 * 1024 * 1024;

function optionalFile(filename) {
  try { return readFileSync(filename, "utf8"); } catch { return ""; }
}

/** Respect a container quota even when the host exposes many more CPUs. */
export function minerCpuLimit(options = {}) {
  const visible = Math.max(1, options.visible ?? (availableParallelism?.() || cpus().length));
  const read = options.readFile ?? optionalFile;
  const limits = [visible];
  const [quota, period] = String(read("/sys/fs/cgroup/cpu.max")).trim().split(/\s+/);
  if (quota !== "max" && Number(quota) > 0 && Number(period) > 0) limits.push(Math.max(1, Math.floor(Number(quota) / Number(period))));
  for (const prefix of ["/sys/fs/cgroup/cpu", "/sys/fs/cgroup/cpu,cpuacct"]) {
    const q = Number(read(prefix + "/cpu.cfs_quota_us"));
    const p = Number(read(prefix + "/cpu.cfs_period_us"));
    if (q > 0 && p > 0) limits.push(Math.max(1, Math.floor(q / p)));
  }
  return Math.min(...limits);
}

export function validQrlWallet(value) {
  if (!/^Q[0-9a-fA-F]{78}$/.test(value)) return false;
  const bytes = Buffer.from(value.slice(1), "hex");
  return createHash("sha256").update(bytes.subarray(0, 35)).digest().subarray(-4).equals(bytes.subarray(35));
}

function booleanValue(value, fallback, name) {
  if (value === undefined || value === "") return fallback;
  if (value === "1" || value === "true") return true;
  if (value === "0" || value === "false") return false;
  throw new Error(name + " must be true or false.");
}

export function readMinerConfig(env = process.env, options = {}) {
  const wallet = String(env.QRL_WALLET || "").trim();
  if (!validQrlWallet(wallet)) throw new Error("QRL_WALLET must be a valid QRL address, including its checksum.");
  const pool = String(env.QRL_POOL || DEFAULT_QRL_POOL).trim();
  if (!/^(?:[A-Za-z0-9][A-Za-z0-9.-]*|\[[0-9a-fA-F:]+\]):[0-9]{1,5}$/.test(pool)) throw new Error("QRL_POOL must be host:port without credentials or a URL path.");
  const port = Number(pool.slice(pool.lastIndexOf(":") + 1));
  if (port < 1 || port > 65535) throw new Error("QRL_POOL port must be between 1 and 65535.");
  const worker = String(env.QRL_WORKER || options.workerId || "qrl-miner").trim();
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(worker)) throw new Error("QRL_WORKER must contain 1-64 letters, digits, dots, underscores or hyphens.");
  const cpuLimit = options.cpuLimit ?? minerCpuLimit(options);
  const rawThreads = String(env.QRL_THREADS || "auto").trim();
  const threads = rawThreads === "auto" ? cpuLimit : Number(rawThreads);
  if (!Number.isSafeInteger(threads) || threads < 1 || threads > cpuLimit) throw new Error("QRL_THREADS must be auto or an integer from 1 to the CPU allocation (" + cpuLimit + ").");
  const mode = String(env.QRL_MODE || "pool").trim();
  if (mode !== "pool" && mode !== "solo") throw new Error("QRL_MODE must be pool or solo.");
  return { wallet, pool, worker, threads, mode, tls: booleanValue(env.QRL_TLS, true, "QRL_TLS") };
}

export function buildXmrigConfig(config) {
  return {
    autosave: false, background: false, colors: false, title: false,
    "donate-level": 1, "print-time": 30, "health-print-time": 60,
    retries: 5, "retry-pause": 5,
    api: { "worker-id": config.worker },
    randomx: { init: config.threads, mode: "fast", numa: false, rdmsr: false, wrmsr: false, "1gb-pages": false },
    cpu: { enabled: true, "huge-pages": true, yield: true, rx: Array(config.threads).fill(-1) },
    opencl: false, cuda: false,
    http: { enabled: true, host: "127.0.0.1", port: 18088, restricted: true, "access-token": null },
    pools: [{
      algo: "rx/0", url: config.pool,
      user: (config.mode === "solo" ? "solo:" : "") + config.wallet + "." + config.worker,
      pass: "x", "rig-id": config.worker, keepalive: true, tls: config.tls, sni: config.tls,
    }],
  };
}

export function assertStandaloneMining(env = process.env) {
  if (env.GITHUB_ACTIONS === "true") throw new Error("Run the QRL miner directly on your own permitted machine/VPS, outside GitHub Actions. Actions may build or test this source but must not run mining.");
}

export function verifyXmrigArchive(bytes) {
  if (bytes.length === 0 || bytes.length > MAX_ARCHIVE_BYTES) throw new Error("Unexpected XMRig archive size.");
  if (createHash("sha256").update(bytes).digest("hex") !== XMRIG_LINUX_X64_SHA256) throw new Error("XMRig SHA-256 verification failed; the archive will not be executed.");
}

export async function ensureXmrig(directory, options = {}) {
  if (options.explicitPath) return path.resolve(options.explicitPath);
  if ((options.platform ?? process.platform) !== "linux" || (options.arch ?? process.arch) !== "x64") {
    throw new Error("Automatic installation supports Linux x64. Set QRL_XMRIG_PATH to an official XMRig binary for another platform.");
  }
  const archive = path.join(directory, "xmrig-" + XMRIG_VERSION + "-linux-static-x64.tar.gz");
  const extracted = path.join(directory, "xmrig-" + XMRIG_VERSION);
  const binary = path.join(extracted, "xmrig");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  let bytes;
  try { bytes = await readFile(archive); } catch {
    const url = "https://github.com/xmrig/xmrig/releases/download/v" + XMRIG_VERSION + "/xmrig-" + XMRIG_VERSION + "-linux-static-x64.tar.gz";
    const response = await (options.fetch ?? fetch)(url, { signal: AbortSignal.timeout(120_000) });
    if (!response.ok || Number(response.headers.get("content-length") || 0) > MAX_ARCHIVE_BYTES) throw new Error("Could not download the official XMRig archive.");
    const chunks = [];
    let total = 0;
    for await (const chunk of response.body) {
      total += chunk.length;
      if (total > MAX_ARCHIVE_BYTES) throw new Error("XMRig download exceeded its size limit.");
      chunks.push(chunk);
    }
    bytes = Buffer.concat(chunks);
  }
  verifyXmrigArchive(bytes);
  // Re-extract the verified archive on every start, rather than trusting a modified cached executable.
  const pending = archive + "." + process.pid + ".pending";
  try {
    await writeFile(pending, bytes, { mode: 0o600 });
    await rename(pending, archive);
  } finally { await rm(pending, { force: true }); }
  await mkdir(extracted, { recursive: true, mode: 0o700 });
  execFileSync("tar", ["-xzf", archive, "--strip-components=1", "--no-same-owner", "--no-same-permissions", "-C", extracted], { stdio: "pipe" });
  await chmod(binary, 0o755);
  return binary;
}

export async function runMinerCli(options = {}) {
  const args = options.args ?? process.argv.slice(2);
  const env = options.env ?? process.env;
  if (args.includes("--help")) {
    console.log("QRL miner: QRL_WALLET=<address> npm run miner\nOptional: QRL_POOL, QRL_WORKER, QRL_THREADS=auto, QRL_TLS=true, QRL_MODE=pool, QRL_XMRIG_PATH.\n--print-config validates and prints configuration without downloading or starting XMRig.");
    return 0;
  }
  if (args.some(arg => arg !== "--print-config")) throw new Error("Unknown miner argument. Use --help or --print-config.");
  const config = readMinerConfig(env, options);
  const rendered = buildXmrigConfig(config);
  if (args.includes("--print-config")) { console.log(JSON.stringify(rendered, null, 2)); return 0; }
  assertStandaloneMining(env);
  const state = path.resolve(options.directory ?? ".qrl-miner-state");
  await mkdir(state, { recursive: true, mode: 0o700 });
  const configPath = path.join(state, "config.json");
  await writeFile(configPath, JSON.stringify(rendered, null, 2) + "\n", { mode: 0o600 });
  const executable = await ensureXmrig(path.join(state, "runtime"), { explicitPath: env.QRL_XMRIG_PATH });
  console.log("Starting QRL " + config.mode + " mining on " + config.pool + " with " + config.threads + " CPU threads; worker " + config.worker + ".");
  const child = (options.spawn ?? spawn)(executable, ["--config", configPath], {
    stdio: "inherit", shell: false,
    env: { PATH: env.PATH, HOME: env.HOME, USER: env.USER, LANG: env.LANG || "C.UTF-8", ...(env.SystemRoot ? { SystemRoot: env.SystemRoot } : {}) },
  });
  const handlers = ["SIGINT", "SIGTERM"].map(signal => {
    const handler = () => child.kill(signal);
    process.on(signal, handler);
    return [signal, handler];
  });
  try {
    return await new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("exit", (code, signal) => resolve(code ?? (signal === "SIGINT" ? 130 : signal === "SIGTERM" ? 143 : 1)));
    });
  } finally {
    for (const [signal, handler] of handlers) process.off(signal, handler);
  }
}
