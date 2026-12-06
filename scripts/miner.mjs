import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMinerCli } from "./qrlMinerRuntime.mjs";
import { minerSettingsEnvironment } from "./minerSettings.mjs";

const runtimeRoot = path.dirname(fileURLToPath(import.meta.url));
const root = process.env.QRL_CONFIG_DIR ? path.resolve(process.env.QRL_CONFIG_DIR) : runtimeRoot;
try {
  const envFile = path.join(root, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const projectFile = path.join(root, "project.json");
  const project = existsSync(projectFile) ? JSON.parse(readFileSync(projectFile, "utf8")) : {};
  const settingsFile = path.join(root, "settings.json");
  const settings = existsSync(settingsFile) ? JSON.parse(readFileSync(settingsFile, "utf8")) : undefined;
  const runtimePackage = path.join(runtimeRoot, "package.json");
  const version = existsSync(runtimePackage) ? JSON.parse(readFileSync(runtimePackage, "utf8")).version : project.version;
  process.exitCode = await runMinerCli({
    version,
    env: minerSettingsEnvironment(settings, process.env),
    workerId: project.workerId,
    directory: path.join(root, ".qrl-miner-state"),
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : "QRL miner failed.");
  process.exitCode = 1;
}
