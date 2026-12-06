import { createHash } from "node:crypto";
import { DEFAULT_MINER_POOL } from "./minerSettings.mjs";

// Shared metadata/validation without loading the standalone native-process launcher.
export const XMRIG_VERSION = "6.27.0";
export const XMRIG_LINUX_X64_SHA256 = "1357440946eff0ee02042473c2da96b0543f88ba4e45d9abde62ec7eb428ccdb";
export const DEFAULT_QRL_POOL = DEFAULT_MINER_POOL;

export function validQrlWallet(value) {
  if (!/^Q[0-9a-fA-F]{78}$/.test(value)) return false;
  const bytes = Buffer.from(value.slice(1), "hex");
  return createHash("sha256").update(bytes.subarray(0, 35)).digest().subarray(-4).equals(bytes.subarray(35));
}
