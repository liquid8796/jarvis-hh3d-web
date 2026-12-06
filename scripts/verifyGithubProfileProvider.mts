import assert from "node:assert/strict";
import { encryptSecret } from "../src/lib/crypto/secretBox";
import { enrichNewGithubProfile, GITHUB_PROFILE_LOCATIONS } from "../src/lib/services/githubProfileEnrichment";
import type { AppSettings } from "../src/lib/services/settings";
import { parseGithubSettingsForMutation } from "../src/lib/services/settings";

process.env.ENCRYPTION_KEY = "4".repeat(64);
type Settings = Pick<AppSettings, "githubNurture" | "githubStations">;
const key = (id: string) => ({
  id, label: "Test", secret: encryptSecret("test-only-" + id),
  disabled: false, cooldownUntil: null, lastUsedAt: null, lastError: "",
});
function settings(provider: "reflection" | "ollama", reflectionKeys = true): Settings {
  return {
    githubStations: [],
    githubNurture: {
      provider, defaultCompanionCount: 1, contextWindow: 32768,
      model: "sample:cloud", reflectionModel: "Beam-1.0-501B-A23B",
      apiKeys: [key("ollama")], reflectionApiKeys: reflectionKeys ? [key("reflection")] : [],
    },
  };
}
const bio = {
  name: "Example Builder",
  bio: "Developing small utilities for everyday software tasks.",
  company: "Independent",
  location: "",
  blog: "",
};
const success = () => new Response(JSON.stringify({
  choices: [{ message: { content: JSON.stringify(bio) }, finish_reason: "stop" }],
}), { status: 200 });
const opt = { pat: "dummy", login: "fixture-user", deadlineAt: Date.now() + 90_000 };
let calls: string[] = [];
let modelBody: Record<string, unknown> = {};
let patchedProfile: Record<string, unknown> = {};
const fakeFetch: typeof fetch = async (url, init) => {
  calls.push(String(url));
  if (String(url).includes("reflection.ai")) {
    modelBody = JSON.parse(String(init?.body));
    return success();
  }
  if (String(url) === "https://api.github.com/user") {
    assert.equal(init?.method, "PATCH");
    patchedProfile = JSON.parse(String(init?.body));
    return new Response("{}", { status: 200 });
  }
  throw new Error("Unexpected provider endpoint");
};
const warnings = await enrichNewGithubProfile(opt, {
  readSettings: async () => settings("reflection"), fetch: fakeFetch, random: () => 0.5,
});
assert.deepEqual(calls, [
  "https://api.reflection.ai/openai/v1/chat/completions", "https://api.github.com/user",
]);
assert.equal(modelBody.model, "Beam-1.0-501B-A23B");
assert.deepEqual(modelBody.response_format, { type: "json_object" });
assert.deepEqual(patchedProfile, {
  ...bio,
  location: GITHUB_PROFILE_LOCATIONS[Math.floor(0.5 * GITHUB_PROFILE_LOCATIONS.length)],
});
assert.ok(GITHUB_PROFILE_LOCATIONS.length >= 50);
assert.ok(GITHUB_PROFILE_LOCATIONS.every((city) => city.includes(", ")));
assert.equal(warnings.length, 1);
assert.match(warnings[0], /Avatar GitHub/);

calls = [];
const unavailable = await enrichNewGithubProfile(opt, {
  readSettings: async () => settings("reflection", false),
  fetch: async (url) => { calls.push(String(url)); throw Error("No requests expected"); },
});
assert.deepEqual(calls, [], "No silent fallback to configured Ollama keys");
assert.match(unavailable[0], /Reflection/);
assert.doesNotMatch(unavailable[0], /Ollama/);
console.log("PASS: profile enrichment selects Reflection, assigns a randomized worldwide city, and never falls back to Ollama.");
const registeredMiner = { owner: opt.login, repo: "miner-project", purpose: "miner", pat: "fixture-pat", workerId: "fixture-miner" };
for (const scenario of ["first-miner", "other-owner", "same-owner-worker"] as const) {
  const stations = [registeredMiner];
  if (scenario !== "first-miner") stations.push({
    owner: scenario === "same-owner-worker" ? opt.login.toUpperCase() : "another-owner",
    repo: "worker-project", purpose: "worker", pat: "fixture-pat", workerId: "fixture-worker",
  });
  const saved = parseGithubSettingsForMutation({ ...settings("reflection"), githubStations: stations });
  calls = [];
  const result = await enrichNewGithubProfile(opt, { readSettings: async () => saved, fetch: fakeFetch, random: () => 0.5 });
  if (scenario === "same-owner-worker") {
    assert.deepEqual(calls, [], "A second registered station on the same account must not invoke AI or overwrite its profile, across Worker/Miner kinds.");
    assert.deepEqual(result, []);
  } else {
    assert.deepEqual(calls, ["https://api.reflection.ai/openai/v1/chat/completions", "https://api.github.com/user"]);
    assert.equal(result.length, 1, "A first Miner uses the shared profile updater; only the existing avatar warning remains.");
    assert.equal(patchedProfile.name, bio.name);
    assert.equal(patchedProfile.bio, bio.bio);
  }
}
const savedMiner = parseGithubSettingsForMutation({ ...settings("reflection"), githubStations: [registeredMiner] });
calls = [];
const rejectedProfile = await enrichNewGithubProfile(opt, {
  readSettings: async () => savedMiner,
  fetch: async (url, init) => {
    calls.push(String(url));
    if (String(url).includes("reflection.ai")) return success();
    assert.equal(String(url), "https://api.github.com/user");
    assert.equal(init?.method, "PATCH");
    return new Response("{}", { status: 403 });
  },
});
assert.equal(calls.length, 2);
assert.ok(rejectedProfile.some(message => message.includes("GitHub chưa xác nhận")));
assert.ok(!JSON.stringify(rejectedProfile).includes(opt.pat));
console.log("PASS: first-Miner profile update, cross-kind account overwrite protection, other-owner isolation and non-fatal GitHub profile rejection.");