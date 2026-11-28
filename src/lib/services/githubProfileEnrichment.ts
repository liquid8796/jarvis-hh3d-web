import { z } from "zod";
import { createOllamaChatClient } from "./ollamaChat";
import { createReflectionChatClient } from "./reflectionChat";
import { getAppSettings, type AppSettings } from "./settings";

/** Curated cities across every inhabited continent; the profile never publishes the account owner's real location. */
export const GITHUB_PROFILE_LOCATIONS = [
  "Tokyo, Japan", "Osaka, Japan", "Seoul, South Korea", "Taipei, Taiwan", "Singapore, Singapore",
  "Bangkok, Thailand", "Kuala Lumpur, Malaysia", "Jakarta, Indonesia", "Manila, Philippines", "Hanoi, Vietnam",
  "Mumbai, India", "Bengaluru, India", "Kathmandu, Nepal", "Dubai, UAE", "Istanbul, Türkiye",
  "Riyadh, Saudi Arabia", "Tbilisi, Georgia", "Almaty, Kazakhstan", "Tel Aviv, Israel", "Cairo, Egypt",
  "Nairobi, Kenya", "Cape Town, South Africa", "Lagos, Nigeria", "Accra, Ghana", "Casablanca, Morocco",
  "London, UK", "Dublin, Ireland", "Amsterdam, Netherlands", "Brussels, Belgium", "Paris, France",
  "Berlin, Germany", "Munich, Germany", "Zurich, Switzerland", "Vienna, Austria", "Prague, Czechia",
  "Warsaw, Poland", "Stockholm, Sweden", "Copenhagen, Denmark", "Helsinki, Finland", "Oslo, Norway",
  "Lisbon, Portugal", "Madrid, Spain", "Barcelona, Spain", "Rome, Italy", "Athens, Greece",
  "New York, USA", "Seattle, USA", "San Francisco, USA", "Austin, USA", "Toronto, Canada",
  "Vancouver, Canada", "Montreal, Canada", "Mexico City, Mexico", "Guadalajara, Mexico", "San José, Costa Rica",
  "Bogotá, Colombia", "Lima, Peru", "Santiago, Chile", "Buenos Aires, Argentina", "São Paulo, Brazil",
  "Rio de Janeiro, Brazil", "Melbourne, Australia", "Sydney, Australia", "Auckland, New Zealand",
] as const;

const profileDraftSchema = z.object({
  name: z.string().trim().min(1).max(80),
  bio: z.string().trim().min(1).max(160),
  company: z.enum(["", "Independent"]),
  location: z.literal(""),
  blog: z.literal(""),
});

const profileSchema = profileDraftSchema.extend({
  location: z.enum(GITHUB_PROFILE_LOCATIONS),
});

function randomProfileLocation(random: () => number): (typeof GITHUB_PROFILE_LOCATIONS)[number] {
  const sample = random();
  const normalized = Number.isFinite(sample) ? Math.min(0.999999999, Math.max(0, sample)) : 0;
  return GITHUB_PROFILE_LOCATIONS[Math.floor(normalized * GITHUB_PROFILE_LOCATIONS.length)];
}

function oneJsonObject(raw: string): unknown {
  const text = raw.trim().replace(/^\`\`\`(?:json)?\s*/i, "").replace(/\s*\`\`\`$/i, "");
  try { return JSON.parse(text); } catch { /* fall through */ }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("profile JSON missing");
  return JSON.parse(text.slice(start, end + 1));
}

async function githubPatchProfile(
  pat: string,
  profile: z.infer<typeof profileSchema>,
  deadlineAt: number,
  fetcher: typeof globalThis.fetch,
): Promise<void> {
  const remaining = deadlineAt - Date.now();
  if (remaining < 1000) throw new Error("profile deadline expired");
  const response = await fetcher("https://api.github.com/user", {
    method: "PATCH",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(Math.min(20_000, remaining)),
    headers: {
      Authorization: `Bearer ${pat}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "jarvis-profile-enricher",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(profile),
  });
  await response.body?.cancel();
  if (response.status !== 200) throw new Error(`profile update HTTP ${response.status}`);
}

/**
 * Làm profile GitHub mới bớt trống bằng một bộ mô tả NHẤT QUÁN do model viết.
 *
 * Company chỉ "Independent"; location được chọn ngẫu nhiên từ danh sách thành phố toàn cầu,
 * không dùng vị trí thật của chủ tài khoản. Website để trống; profile không mạo danh người hay tổ chức có thật.
 *
 * GitHub REST/PAT không có API upload avatar. Vì vậy avatar là warning cố định, không giả thành công.
 */
export type GithubProfileEnrichmentDependencies = {
  readSettings?: (deadlineAt: number) => Promise<Pick<AppSettings, "githubNurture" | "githubStations">>;
  fetch?: typeof globalThis.fetch;
  random?: () => number;
};

export async function enrichNewGithubProfile(options: {
  pat: string;
  login: string;
  deadlineAt: number;
}, deps: GithubProfileEnrichmentDependencies = {}): Promise<string[]> {
  const warnings: string[] = [];
  const fetcher = deps.fetch ?? globalThis.fetch;
  const random = deps.random ?? Math.random;
  let providerLabel = "AI đã cấu hình";
  let patchStarted = false;
  try {
    const settings = await (deps.readSettings ?? ((deadlineAt: number) => getAppSettings({ deadlineAt })))(options.deadlineAt);
    const ownedStations = settings.githubStations.filter(
      (station) => station.owner.toLowerCase() === options.login.toLowerCase(),
    );
    // Profile enrichment is for a NEW GitHub account. Adding another station later must never
    // rewrite an established public profile just because the same PAT owns one more repo.
    if (ownedStations.length > 1) return [];
    const languages = ownedStations
      .flatMap((station) => station.companionRepos.map((repo) => repo.language).filter(Boolean))
      .slice(-8);

    // Use the SAME saved provider as repository naming and companion creation.
    // Never silently fall back to Ollama when Reflection is selected but unavailable.
    const reflection = settings.githubNurture.provider === "reflection";
    providerLabel = reflection ? "Reflection" : "Ollama";
    const createClient = reflection ? createReflectionChatClient : createOllamaChatClient;
    const client = createClient({
      config: settings.githubNurture,
      deadlineAt: options.deadlineAt,
      fetch: fetcher,
      outputTokens: reflection ? 2048 : 320,
      maxResponseBytes: 12_000,
      requestTimeoutMs: reflection ? 45_000 : 25_000,
    });
    const reply = await client.request([
      {
        role: "system",
        content:
          "Create one concise public GitHub profile for a pseudonymous independent software developer. " +
          "Do not impersonate any real person, employer, company, school, or location. " +
          "Return exactly one JSON object with keys name,bio,company,location,blog. " +
          "company must be either Independent or empty; location and blog must be empty strings. " +
          "Make the bio natural and specific to software building, 50-140 characters, no emojis, no unverifiable awards/history.",
      },
      {
        role: "user",
        content: JSON.stringify({
          githubLogin: options.login,
          recentProjectLanguages: languages,
          nonce: Math.floor(Math.random() * 1_000_000),
        }),
      },
    ], { temperature: 0.9, format: providerLabel === "Reflection" ? "json" : undefined });

    const draft = profileDraftSchema.parse(oneJsonObject(reply.content));
    const profile = profileSchema.parse({ ...draft, location: randomProfileLocation(random) });
    patchStarted = true;
    await githubPatchProfile(options.pat, profile, options.deadlineAt, fetcher);
  } catch {
    warnings.push(patchStarted
      ? "Đã đăng ký tài khoản nhưng GitHub chưa xác nhận cập nhật bio/profile; có thể thử lại sau."
      : "Đã đăng ký tài khoản nhưng chưa cập nhật được bio/profile bằng " + providerLabel + "; có thể thử lại sau.");
  }

  warnings.push("Avatar GitHub chưa đổi tự động: API PAT chính thức không hỗ trợ upload avatar, nên hệ thống giữ avatar hiện tại/default.");
  return warnings;
}
