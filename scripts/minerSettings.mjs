export class MinerSettingsError extends Error {}
/** @typedef {{ wallet: string, pool: string, threads: number | "auto" }} MinerRepoConfig */
export const DEFAULT_MINER_POOL = "de.qrl.herominers.com:1166";
/** @type {Readonly<MinerRepoConfig>} */
export const DEFAULT_MINER_CONFIG = Object.freeze({ wallet: "", pool: DEFAULT_MINER_POOL, threads: "auto" });

/** Syntax-only, shared by the web form, payload generator and standalone launcher.
 * @param {unknown} value
 * @returns {MinerRepoConfig}
 */
export function normalizeMinerSettings(value) {
  if (value === undefined || value === null) return { ...DEFAULT_MINER_CONFIG };
  if (typeof value !== "object" || Array.isArray(value)) throw new MinerSettingsError("Cấu hình Miner không hợp lệ.");
  const raw = /** @type {Record<string, unknown>} */ (value);
  if (raw.wallet !== undefined && typeof raw.wallet !== "string") throw new MinerSettingsError("Ví QRL phải là địa chỉ công khai.");
  const wallet = String(raw.wallet ?? "").trim();
  if (wallet && !/^Q[0-9a-fA-F]{78}$/.test(wallet)) throw new MinerSettingsError("Ví QRL phải gồm Q và 78 ký tự hex; không nhập khóa riêng hoặc seed.");
  if (raw.pool !== undefined && typeof raw.pool !== "string") throw new MinerSettingsError("Pool phải có dạng host:port.");
  const pool = String(raw.pool ?? DEFAULT_MINER_POOL).trim();
  if (pool.length > 300 || !/^(?:[A-Za-z0-9][A-Za-z0-9.-]*|\[[0-9a-fA-F:]+\]):[0-9]{1,5}$/.test(pool)) throw new MinerSettingsError("Pool phải có dạng host:port, không kèm tài khoản hoặc đường dẫn.");
  const port = Number(pool.slice(pool.lastIndexOf(":") + 1));
  if (port < 1 || port > 65535) throw new MinerSettingsError("Cổng pool phải từ 1 đến 65535.");
  const requested = raw.threads ?? "auto";
  if (requested === "auto") return { wallet, pool, threads: "auto" };
  const threads = typeof requested === "number" ? requested
    : typeof requested === "string" && /^[1-9][0-9]*$/.test(requested.trim()) ? Number(requested) : Number.NaN;
  if (!Number.isSafeInteger(threads) || threads < 1 || threads > 256) throw new MinerSettingsError("CPU phải là auto hoặc số luồng nguyên từ 1 đến 256.");
  return { wallet, pool, threads };
}

/** Blank .env values do not erase defaults saved by the admin form.
 * @param {unknown} settings
 * @param {Record<string, string | undefined>} env
 */
export function minerSettingsEnvironment(settings, env = {}) {
  const config = normalizeMinerSettings(settings);
  const merged = { ...env };
  for (const [name, fallback] of Object.entries({ QRL_WALLET: config.wallet, QRL_POOL: config.pool, QRL_THREADS: String(config.threads) })) {
    if (!String(merged[name] ?? "").trim()) merged[name] = fallback;
  }
  return merged;
}
