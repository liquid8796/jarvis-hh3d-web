export const MINER_UPDATE_EXIT_CODE = 90;
export const MINER_VERSION_URL = "https://auto-hh3d.online/qrl-miner/version.json";

export function minerLifetime(env) {
  const ms = Number(env.QRL_MAX_LIFETIME_MS || (env.GITHUB_ACTIONS === "true" ? 17_400_000 : 0));
  if (!Number.isSafeInteger(ms) || ms < 0 || ms > 2_147_483_647
    || (env.GITHUB_ACTIONS === "true" && (ms < 60_000 || ms > 20_400_000))) {
    throw new Error("QRL_MAX_LIFETIME_MS must be a bounded positive lifetime on GitHub Actions.");
  }
  return ms;
}

/** Only the supervisor calls GitHub; the native child receives no GitHub credentials. */
export function superviseMiner(child, options) {
  const { env, version, fetcher = fetch, every = setInterval, after = setTimeout,
    clearEvery = clearInterval, clearAfter = clearTimeout } = options;
  const lifetime = minerLifetime(env);
  let requestedCode = null, stopping = false, disposed = false, busy = false, forced;
  const stop = code => {
    if (stopping || disposed) return;
    stopping = true;
    requestedCode = code;
    child.kill("SIGTERM");
    forced = after(() => child.kill("SIGKILL"), 30_000);
    forced?.unref?.();
  };
  const timer = lifetime ? after(() => stop(0), lifetime) : undefined;
  timer?.unref?.();
  const headers = { authorization: "Bearer " + (env.GH_TOKEN || ""), accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" };
  const match = /\/\.github\/workflows\/([^/@]+\.ya?ml)@/.exec(env.GITHUB_WORKFLOW_REF || "");
  const repo = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(env.GITHUB_REPOSITORY || "") ? env.GITHUB_REPOSITORY : null;
  const api = repo ? "https://api.github.com/repos/" + repo : null;
  const get = async (url, auth = false) => {
    const response = await fetcher(url, { headers: auth ? headers : {}, cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error("Miner monitor HTTP " + response.status);
    return response.json();
  };
  const poll = async () => {
    if (busy || stopping || disposed) return;
    busy = true;
    try {
      if (env.GITHUB_ACTIONS === "true" && api && match && env.GH_TOKEN) {
        const state = await get(api + "/actions/workflows/" + encodeURIComponent(match[1]), true);
        if (state.state !== "active") { stop(0); return; }
      }
      if (env.QRL_SELF_UPDATE === "1") {
        const release = await get(MINER_VERSION_URL + "?at=" + Date.now());
        if (!disposed && /^\d+\.\d+\.\d+$/.test(release.version || "") && version && release.version !== version) {
          console.log("New miner runtime available: " + release.version);
          stop(MINER_UPDATE_EXIT_CODE); return;
        }
      }
      if (env.GITHUB_ACTIONS === "true" && api && env.GH_TOKEN && env.GITHUB_REF_NAME && env.GITHUB_SHA) {
        const branch = env.GITHUB_REF_NAME.split("/").map(encodeURIComponent).join("/");
        const ref = await get(api + "/git/ref/heads/" + branch, true);
        if (/^[a-f0-9]{40}$/.test(ref.object?.sha || "") && ref.object.sha !== env.GITHUB_SHA) {
          console.log("Repository revision changed; restarting with current configuration.");
          stop(MINER_UPDATE_EXIT_CODE);
        }
      }
    } catch {
      console.warn("Miner update/state check unavailable; keeping the current runtime until the next check or lifetime limit.");
    } finally { busy = false; }
  };
  const interval = (env.QRL_SELF_UPDATE === "1" || env.GITHUB_ACTIONS === "true") ? every(poll, 60_000) : undefined;
  interval?.unref?.();
  return {
    poll,
    get exitCode() { return requestedCode; },
    dispose() {
      disposed = true;
      if (timer !== undefined) clearAfter(timer);
      if (forced !== undefined) clearAfter(forced);
      if (interval !== undefined) clearEvery(interval);
    },
  };
}
