/**
 * GÓI KHÔI LỖI GITHUB — một nguồn sự thật cho «kho khôi lỗi gồm những tệp nào, nội dung ra sao».
 *
 * VÌ SAO TÁCH RA: có HAI lượt đặt tệp vào một kho khôi lỗi — lượt DỰNG
 * (`newGithubKhoiloi.mjs`) và lượt PHÁT HÀNH (`deployGithubKhoiloi.mts`) — và chúng phải đồng ý
 * với nhau tới từng byte. Lệch nhau thì một kho vừa được phát hành sẽ KHÁC một kho vừa dựng, mà
 * cả hai đều báo xanh; sai lệch ấy chỉ lộ ra ở lượt chạy thật, trên máy người khác, trong nhật ký
 * của một tài khoản khác. Cùng lẽ với `githubKhoiloi.mts` (bằng chứng xoá kho) và
 * `deployTargets.mts` (sổ trạm): phần dễ sai nhất là phần thuần, nên nó sống riêng.
 *
 * PHẢI LÀ `.mjs`: `newGithubKhoiloi.mjs` chạy bằng `node` trần (nó là đầu dưới của một tệp .bat
 * bấm đúp), nên nó không nhập nổi TypeScript. Bên phát hành chạy bằng `tsx` nên nhập được cả hai
 * chiều.
 *
 * ── HAI NGUỒN BYTES, CÙNG MỘT GÓI ─────────────────────────────────────────────────────────────
 *
 * CLI/phát hành lấy bytes từ blob `HEAD`, không lấy từ cây làm việc. Web tạo kho lấy bytes từ
 * cây release bất biến đã đóng gói, nơi không có `.git`; adapter ấy chỉ đọc allowlist và từ chối
 * symlink/path escape. Phần HEAD sửa một sai lệch có thật của bản cũ (`cpSync` cây làm việc):
 *
 *   • **Kết thúc dòng.** Máy Windows này có `core.autocrlf` bật, nên cây làm việc mang CRLF trong
 *     khi blob git mang LF. Lượt dựng cũ chép CRLF vào thư mục tạm rồi `git add` chuyển ngược về
 *     LF — vô hại, vì git dọn hộ. Nhưng lượt phát hành đẩy bytes THẲNG qua API GitHub, không có
 *     `git add` nào ở giữa: chép từ cây làm việc là đẩy CRLF lên, và thế thì MỌI tệp đều «đã đổi»
 *     ở lượt phát hành đầu tiên, rồi lật qua lật lại mãi mãi giữa hai lối. Đọc blob thì hai lối
 *     nói cùng một thứ tiếng.
 *   • **Việc dở của phiên khác.** Kho này thường có vài phiên cùng làm; cây làm việc có thể đang
 *     mang một nửa tính năng chưa xong. Phát hành thứ ấy lên kho CÔNG KHAI của người khác là
 *     chuyện không rút lại được. `deployAllStations.mts` đã chọn đúng lối này từ trước (điều 1
 *     của nó: phát hành từ bản `git archive`, không phải từ cây làm việc).
 *
 * Cái giá: sửa xong phải commit rồi mới dựng/phát hành được. `uncommittedPayloadPaths` có mặt để
 * chuyện ấy hiện ra thành một lời cảnh báo đọc được, chứ không thành một lượt phát hành lặng lẽ
 * thiếu bản vá người ta vừa gõ.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PACKAGE_NAME } from "./khoiloiNaming.mjs";
import { buildMinerPayload, isMinerPurpose, MINER_SOURCE_FILES } from "./minerPayload.mjs";
import { renderMinerCheckWorkflow } from "../src/lib/validation/minerContract.mjs";
import {
  PUBLIC_JOB_NAME_PLACEHOLDER,
  PUBLIC_WORKFLOW_NAME_PLACEHOLDER,
  publicIdentityForWorker,
} from "./githubPublicIdentity.mjs";

/** @typedef {{ read: (relPath: string) => Buffer, list: (prefix: string) => string[] }} PayloadSource */

/**
 * Những gì được chép NGUYÊN từ kho gốc sang kho khôi lỗi, giữ nguyên bố cục thư mục.
 *
 * Giữ nguyên bố cục là cố ý: `worker.mjs` import `../src/lib/quest-engine/…`, nên chép nguyên
 * hình dạng thì không phải viết lại một đường dẫn nào.
 *
 * DANH SÁCH NÀY TỪNG SAI, và kiểu sai của nó là lý do có `assertImportsResolve`: bản đầu chỉ có
 * `worker.mjs` + `quest-engine` vì hồi ấy worker.mjs chỉ cần ngần ấy. Rồi commit「khôi lỗi đi
 * theo trạm」thêm một import thứ ba — `src/lib/worker/controlFollow.mjs` — mà không ai nghĩ tới
 * việc script phát hành phải chép thêm. Kho sinh ra chết ngay giây đầu bằng `ERR_MODULE_NOT_FOUND`.
 *
 * Chỉ chép các module `.mjs` worker import trực tiếp, không cả thư mục `src/lib/worker/`: bên ấy
 * còn `version.ts`, thứ Node không chạy được và worker.mjs cũng không cần (nó tự đọc bản qua
 * `readOwnVersion`).
 */
export const COPIED_PATHS = Object.freeze([
  "scripts/worker.mjs",
  "src/lib/quest-engine",
  "src/lib/worker/controlFollow.mjs",
  "src/lib/worker/dnsCache.mjs",
  "src/lib/worker/selfUpdate.mjs",
]);

/**
 * Những THƯ MỤC mà gói này làm chủ hoàn toàn.
 *
 * Chỉ lượt PHÁT HÀNH đọc tới, và nó đọc để trả lời đúng một câu: «tệp nào trong kho phải bị XOÁ».
 * Một tệp nằm dưới các tiền tố này mà không có trong gói nghĩa là kho gốc đã bỏ nó đi (một module
 * quest-engine bị gộp, chẳng hạn) — bỏ lại thì kho khôi lỗi mang một tệp không ai còn sửa nữa.
 *
 * Ranh giới này hẹp CÓ CHỦ Ý. `.github/heartbeat.txt` là của vòng nuôi kho (`githubStations.ts`),
 * không phải của gói này; xoá nó là phá đúng thứ giữ cho lịch `schedule` khỏi bị GitHub tắt. Mọi
 * thứ ngoài hai tiền tố dưới đây và ngoài `FIXED_FILES` đều KHÔNG bị đụng tới.
 */
export const OWNED_PREFIXES = Object.freeze(["scripts/", "src/"]);

/** Bản mẫu workflow trong kho gốc — NGOÀI `.github/workflows/`, xem `deploy/github-actions.md` §4. */
export const WORKFLOW_TEMPLATE_PATH = "deploy/github/linh-su.yml";
const PUBLIC_IDENTITY_SOURCE_PATH = "scripts/githubPublicIdentity.mjs";

/**
 * Chỗ workflow nằm trong kho khôi lỗi.
 *
 * Song sinh với `DEFAULT_WORKFLOW_FILE` bên `src/lib/validation/githubStations.ts` — sổ Kho GitHub
 * dùng hằng số bên ấy để hỏi trạng thái lịch. Không nhập được (bên ấy là TypeScript), nên bên phát
 * hành đối chiếu hai giá trị lúc chạy; xem `assertWorkflowPathAgrees`.
 */
export const workflowTargetPath = (workflowFile = "linh-su.yml") =>
  `.github/workflows/${workflowFile}`;

export const WORKFLOW_TARGET_PATH = workflowTargetPath();

/** Tệp SINH RA (không chép từ kho gốc) — cũng là ranh giới xoá cho lượt phát hành. */
export const FIXED_FILES = Object.freeze([
  WORKFLOW_TARGET_PATH,
  "package.json",
  "package-lock.json",
  "README.md",
  ".gitignore",
]);

/** Trần thời gian cho một lời gọi `git`. Chúng đều là phép đọc cục bộ — chậm hơn thế là có chuyện. */
const GIT_TIMEOUT_MS = 30_000;

/** Giải cây phụ thuộc mất vài giây; ba phút là rộng rãi cho một máy đang tải mạng. */
const NPM_TIMEOUT_MS = 180_000;

function git(repoRoot, args, encoding = "utf8") {
  return execFileSync("git", args, {
    cwd: repoRoot,
    timeout: GIT_TIMEOUT_MS,
    encoding,
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/**
 * Bytes của một tệp ĐÃ COMMIT, đúng như git giữ nó.
 *
 * `encoding: "buffer"` chứ không phải chuỗi: `profile.json` mang CRLF trong blob (nó do
 * System.Text.Json xuất ra) trong khi mọi tệp .mjs mang LF. Đọc thành chuỗi rồi ghi lại là mời
 * một phép chuẩn hoá không ai gọi đến chen vào giữa.
 */
/** @returns {Buffer} */
export function readCommittedFile(repoRoot, relPath) {
  try {
    return /** @type {Buffer} */ (git(repoRoot, ["show", `HEAD:${relPath}`], "buffer"));
  } catch (err) {
    throw new Error(
      `Không đọc được \`${relPath}\` từ HEAD — tệp chưa commit, vừa bị đổi tên, hoặc đã bị xoá.\n` +
        `  (${err instanceof Error ? err.message.split("\n")[0] : "lỗi lạ"})`,
    );
  }
}

/** Mọi tệp đã commit dưới một đường dẫn (tệp thì trả về chính nó, thư mục thì trả cả cây). */
function committedPathsUnder(repoRoot, prefix) {
  const out = git(repoRoot, ["ls-tree", "-r", "--name-only", "HEAD", "--", prefix]);
  return out.split("\n").map((line) => line.trim()).filter((line) => line.length > 0);
}

/**
 * Nguồn payload đã commit dành cho CLI/phát hành. Giữ nguyên phép đọc `git show HEAD` cũ,
 * nhưng gom `read`/`list` thành cùng giao diện với bản phát hành bất biến của web.
 */
/** @returns {Readonly<PayloadSource>} */
export function gitHeadPayloadSource(repoRoot) {
  return Object.freeze({
    read: (relPath) => readCommittedFile(repoRoot, relPath),
    list: (prefix) => committedPathsUnder(repoRoot, prefix),
  });
}

const FILESYSTEM_SOURCE_INPUTS = Object.freeze([
  ...COPIED_PATHS,
  ...MINER_SOURCE_FILES,
  WORKFLOW_TEMPLATE_PATH,
  "package.json",
]);

const normalizePayloadPath = (relPath) => {
  if (typeof relPath !== "string" || relPath.length === 0 || relPath.includes("\\")) {
    throw new Error("Đường dẫn payload nằm ngoài phạm vi cho phép.");
  }
  const normalized = path.posix.normalize(relPath);
  if (
    normalized === "." ||
    normalized === ".." ||
    normalized.startsWith("../") ||
    path.posix.isAbsolute(normalized)
  ) {
    throw new Error(`Đường dẫn payload \`${relPath}\` escape khỏi thư mục phát hành.`);
  }
  return normalized;
};

const allowedFilesystemInput = (relPath) =>
  FILESYSTEM_SOURCE_INPUTS.some(
    (input) => relPath === input || relPath.startsWith(`${input}/`),
  );

/**
 * Nguồn payload từ cây tệp của một release đã đóng gói, nơi không có thư mục `.git`.
 * Chỉ các đầu vào đã liệt kê của gói được đọc; mọi liên kết tượng trưng và đường thoát gốc
 * đều bị từ chối trước khi đọc một byte.
 */
/** @returns {Readonly<PayloadSource>} */
export function filesystemPayloadSource(repoRoot) {
  const root = realpathSync(repoRoot);

  const resolveAllowed = (relPath) => {
    const normalized = normalizePayloadPath(relPath);
    if (!allowedFilesystemInput(normalized)) {
      throw new Error(`\`${normalized}\` không nằm trong phạm vi payload cho phép.`);
    }

    let current = root;
    for (const segment of normalized.split("/")) {
      current = path.join(current, segment);
      const stat = lstatSync(current);
      if (stat.isSymbolicLink()) {
        throw new Error(`Payload không cho phép symbolic link: \`${normalized}\`.`);
      }
    }

    const resolved = realpathSync(current);
    const relative = path.relative(root, resolved);
    if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
      throw new Error(`Đường dẫn payload \`${normalized}\` escape khỏi thư mục phát hành.`);
    }
    return { normalized, resolved };
  };

  const listFiles = (relPath) => {
    const { normalized, resolved } = resolveAllowed(relPath);
    const stat = lstatSync(resolved);
    if (stat.isFile()) return [normalized];
    if (!stat.isDirectory()) throw new Error(`Payload chỉ đọc tệp hoặc thư mục: \`${normalized}\`.`);

    const files = [];
    const visit = (directory, prefix) => {
      const entries = readdirSync(directory, { withFileTypes: true })
        .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
      for (const entry of entries) {
        const childRel = `${prefix}/${entry.name}`;
        if (entry.isSymbolicLink()) {
          throw new Error(`Payload không cho phép symbolic link: \`${childRel}\`.`);
        }
        const child = path.join(directory, entry.name);
        if (entry.isDirectory()) visit(child, childRel);
        else if (entry.isFile()) files.push(childRel);
        else throw new Error(`Payload chỉ đọc tệp thường: \`${childRel}\`.`);
      }
    };
    visit(resolved, normalized);
    return files.sort();
  };

  return Object.freeze({
    read(relPath) {
      const { normalized, resolved } = resolveAllowed(relPath);
      if (!lstatSync(resolved).isFile()) {
        throw new Error(`Payload cần một tệp thường tại \`${normalized}\`.`);
      }
      return readFileSync(resolved);
    },
    list(prefix) {
      return listFiles(prefix);
    },
  });
}

/**
 * Tệp nào trong phạm vi gói đang có thay đổi CHƯA COMMIT.
 *
 * Không phải một hàng rào — là một lời cảnh báo. Người vận hành có quyền phát hành đúng HEAD
 * trong lúc cây làm việc còn dở; thứ họ không được phép là KHÔNG BIẾT điều đó.
 */
export function uncommittedPayloadPaths(repoRoot) {
  const out = git(repoRoot, [
    "status", "--porcelain", "--", ...COPIED_PATHS, ...MINER_SOURCE_FILES, "src/lib/validation/minerContract.mjs", WORKFLOW_TEMPLATE_PATH,
    PUBLIC_IDENTITY_SOURCE_PATH,
  ]);
  return out
    .split("\n")
    .map((line) => line.slice(3).trim())
    .filter((line) => line.length > 0);
}

/**
 * Workflow của kho khôi lỗi = bản mẫu của kho gốc, thay ĐÚNG hai dòng.
 *
 * Chép tay một bản thứ hai là hẹn ngày hai bản trôi khỏi nhau — mà bộ số 290/50/350/360
 * (`deploy/github-actions.md` §3) thì không được phép lệch. Hai phép khẳng định bên dưới là vì
 * phép thay bằng biểu thức chính quy hỏng LẶNG LẼ khi hình dạng bản mẫu đổi: nó chỉ đơn giản là
 * không thay gì cả, và kho phát ra mang `WORKER_ID` của bản mẫu — tức trùng id với một kho khác.
 */
export const WORKER_PUBLIC_URL = "https://auto-hh3d.online";

/** Migrate only endpoint declarations; preserve all other workflow bytes and reject unknown layouts. */
export function canonicalWorkflowEndpoints(template) {
  let workflow = template;
  for (const key of ["WEB_URL", "WORKER_FALLBACK_URL"]) {
    const line = new RegExp(`^([ \\t]*${key}:)[ \\t]*([^\\r\\n]+)`, "gm");
    const matches = [...workflow.matchAll(line)];
    if (matches.length !== 2) throw new Error(`Workflow must declare exactly two ${key} endpoints.`);
    const supported = new RegExp(`^\\$\\{\\{\\s*vars\\.${key}\\s*\\|\\|\\s*'https?://[^'\\r\\n]+'\\s*\\}\\}$`);
    for (const match of matches) {
      const value = match[2].trim();
      if (!supported.test(value) && !/^["']?https?:\/\/[^\s"'{}]+["']?$/.test(value)) {
        throw new Error(`Unexpected ${key} declaration; refusing to overwrite it.`);
      }
    }
    workflow = workflow.replace(line, (_, prefix) => `${prefix} "${WORKER_PUBLIC_URL}"`);
  }
  return workflow;
}

export function renderWorkflow({ template, workerId, webUrl: _webUrl = WORKER_PUBLIC_URL, workflowFile = "linh-su.yml", purpose: _purpose = "worker" }) {
  if (isMinerPurpose(_purpose)) return renderMinerCheckWorkflow();
  const renderedWebUrl = WORKER_PUBLIC_URL;
  const templateDispatchTarget = "/actions/workflows/linh-su.yml/dispatches";
  const dynamicDispatchTarget = "/actions/workflows/$wf_file/dispatches";
  const renderedDispatchTarget = `/actions/workflows/${workflowFile}/dispatches`;
  const publicIdentity = publicIdentityForWorker(workerId);
  const legacyDispatch = template.includes(templateDispatchTarget);
  const dynamicDispatch = template.includes(dynamicDispatchTarget);
  if (legacyDispatch === dynamicDispatch) {
    throw new Error("Workflow template must contain exactly one supported self-dispatch target.");
  }
  for (const placeholder of [PUBLIC_WORKFLOW_NAME_PLACEHOLDER, PUBLIC_JOB_NAME_PLACEHOLDER]) {
    if (template.split(placeholder).length !== 2) {
      throw new Error(`Workflow template must contain exactly one ${placeholder} placeholder.`);
    }
  }
  const workflow = canonicalWorkflowEndpoints(template)
    .replace(/^(\s*WORKER_ID:\s*).*$/m, `$1${workerId}`)
    .replaceAll(templateDispatchTarget, renderedDispatchTarget)
    .replace(PUBLIC_WORKFLOW_NAME_PLACEHOLDER, publicIdentity.workflowName)
    .replace(PUBLIC_JOB_NAME_PLACEHOLDER, publicIdentity.jobName);

  if (!workflow.includes(`WORKER_ID: ${workerId}`)) {
    throw new Error(
      "Không thay được WORKER_ID trong workflow — hình dạng bản mẫu đã đổi. Sửa phép thay ở " +
        "`renderWorkflow`, đừng phát ra một kho mang id trùng máy khác.",
    );
  }
  const renderedPrimaryEndpoint = `WEB_URL: "${renderedWebUrl}"`;
  const primaryEndpointDeclarations = workflow
    .split(/\r?\n/)
    .filter((line) => line.trim() === renderedPrimaryEndpoint);
  if (primaryEndpointDeclarations.length !== 2) {
    throw new Error(
      `Workflow phải có đúng hai WEB_URL đã render thành ${renderedWebUrl}: một cho lượt tải runtime ` +
        "và một cho tiến trình khôi lỗi.",
    );
  }
  if (legacyDispatch
    ? (!workflow.includes(renderedDispatchTarget) || (workflowFile !== "linh-su.yml" && workflow.includes(templateDispatchTarget)))
    : (!workflow.includes(dynamicDispatchTarget) || workflow.includes(templateDispatchTarget))) {
    throw new Error("Workflow self-dispatch target does not match the configured workflow filename.");
  }
  if (
    workflow.includes(PUBLIC_WORKFLOW_NAME_PLACEHOLDER) ||
    workflow.includes(PUBLIC_JOB_NAME_PLACEHOLDER) ||
    !workflow.includes(`name: "${publicIdentity.workflowName}"`) ||
    !workflow.includes(`name: "${publicIdentity.jobName}"`)
  ) {
    throw new Error("Workflow public display identity was not rendered exactly once.");
  }
  return workflow;
}

/**
 * The public overview is stable for one private identity and does not expose that identity.
 * @param {{ workerId: string, webUrl?: string }} input
 */
export function renderReadme({ workerId, webUrl: _webUrl }) {
  return publicIdentityForWorker(workerId).readme;
}

/**
 * Build the only payload that belongs inside a GitHub project repository: its worker workflow.
 * The workflow downloads the immutable runtime bundle on each run, so project source, package
 * manifests, README, and every non-workflow file stay owned by that repository and by nurture.
 */
export function buildWorkflowOnlyPayload({
  source,
  workerId,
  webUrl = WORKER_PUBLIC_URL,
  workflowFile = "linh-su.yml",
  purpose = "worker",
  minerConfig = {},
}) {
  if (isMinerPurpose(purpose)) return buildMinerPayload({ source, workerId, workflowFile, minerConfig });
  const templatePath = WORKFLOW_TEMPLATE_PATH;
  const template = source.read(templatePath).toString("utf8");
  return new Map([
    [
      workflowTargetPath(workflowFile),
      Buffer.from(renderWorkflow({ template, workerId, webUrl, workflowFile, purpose }), "utf8"),
    ],
  ]);
}

/**
 * `version` ĐÓNG DẤU SỐ BẢN CỦA KHO GỐC, không phải một hằng số.
 *
 * Trước 15/08/2026 chỗ này ghi cứng `"1.0.0"`, và cái giá của nó lộ ra ở đúng nơi người ta đi
 * tìm sự thật: `readOwnVersion` của worker đọc chính tệp này rồi khai vào sổ điểm danh, nên mọi
 * khôi lỗi trọ — dựng ở bảy thời điểm khác nhau, mang bảy đời mã khác nhau — đều hiện `1.0.0`
 * trên bảng Khôi Lỗi. Nhìn thì đều tăm tắp; thực thì không ai biết máy nào đang chạy mã nào, và
 * cột「lệch bản」của dashboard mất sạch ý nghĩa với riêng nhóm máy này.
 *
 * Nay mỗi lượt `github:deploy` đẩy kèm một `package.json` mang số bản của kho gốc lúc ấy — tức
 * số bản trong sổ điểm danh trở thành câu trả lời thật cho「máy này đang chạy bản nào」.
 */
export function renderPackageJson({ playwrightVersion, version }) {
  if (typeof version !== "string" || version.trim().length === 0) {
    throw new Error("Thiếu số bản cho gói khôi lỗi — xem `webVersionOf`.");
  }
  return (
    JSON.stringify(
      {
        // Một chuỗi trung tính, dùng chung cho mọi kho vì lockfile dùng chung — xem PACKAGE_NAME.
        name: PACKAGE_NAME,
        private: true,
        version: version.trim(),
        type: "module",
        description: "Tiến trình nền của tông môn — chạy theo lịch.",
        scripts: { worker: "node scripts/worker.mjs" },
        dependencies: { "playwright-core": playwrightVersion },
      },
      null,
      2,
    ) + "\n"
  );
}

/** Số bản của kho gốc — thứ được đóng dấu vào gói và khai lên sổ điểm danh. */
export function webVersionOf(repoRoot) {
  const version = JSON.parse(readFileSync(path.join(repoRoot, "package.json"), "utf8")).version;
  if (typeof version !== "string" || version.trim().length === 0) {
    throw new Error("package.json của kho gốc không khai `version` — không đóng dấu gói được.");
  }
  return version.trim();
}

/**
 * `package.json` của gói, dựng từ ĐÚNG một chỗ đọc.
 *
 * Tồn tại vì lượt phát hành sinh lockfile TỪ chuỗi này rồi mới gọi `buildKhoiloiPayload` (nơi
 * chuỗi ấy được dựng lại lần thứ hai). Hai chỗ tự ghép tham số là hai chỗ sẽ trôi khỏi nhau, mà
 * kiểu trôi ở đây câm và chí mạng: `npm ci` từ chối chạy khi lockfile không khớp `package.json`,
 * và nó từ chối trên RUNNER — tức mọi khôi lỗi chết cùng lúc, ở một chỗ không ai đang nhìn.
 */
export function renderPackageJsonFor(repoRoot) {
  return renderPackageJson({
    playwrightVersion: playwrightVersionOf(repoRoot),
    version: webVersionOf(repoRoot),
  });
}

/** Dựng package.json từ cùng nguồn bytes mà payload đã chọn. */
export function renderPackageJsonForSource(source) {
  const sourcePackage = JSON.parse(source.read("package.json").toString("utf8"));
  const sourcePlaywrightVersion = sourcePackage.dependencies?.["playwright-core"];
  if (typeof sourcePlaywrightVersion !== "string" || sourcePlaywrightVersion.length === 0) {
    throw new Error("package.json của nguồn payload không khai `playwright-core` — không dựng gói được.");
  }
  return renderPackageJson({
    playwrightVersion: sourcePlaywrightVersion,
    version: sourcePackage.version,
  });
}

/** Bản `playwright-core` mà kho gốc đang ghim — kho khôi lỗi phải cài đúng bản ấy. */
export function playwrightVersionOf(repoRoot) {
  const version = JSON.parse(readFileSync(path.join(repoRoot, "package.json"), "utf8"))
    .dependencies?.["playwright-core"];
  if (typeof version !== "string" || version.length === 0) {
    throw new Error("package.json của kho gốc không khai `playwright-core` — không dựng gói được.");
  }
  return version;
}

/**
 * SINH `package-lock.json`. Thiếu nó thì kho phát ra chết ở bước THỨ HAI, trước khi worker kịp
 * chạy một dòng — và chết hai lần khác nhau, nên bỏ một chỗ là vẫn hỏng ở chỗ kia:
 *
 *   • `actions/setup-node@v4` với `cache: npm` → „Dependencies lock file is not found"
 *   • `npm ci` → từ chối chạy khi không có lockfile, theo thiết kế của chính nó.
 *
 * Đo 13/08/2026 trên kho `…-100055-69a9`: lượt chạy đầu đỏ ở đúng dòng ấy sau 6 giây, dù kho,
 * secret và dòng sổ đều đã xong xuôi.
 *
 * `--package-lock-only` chỉ GIẢI cây phụ thuộc rồi ghi lockfile, không tải `node_modules`.
 *
 * `shell: true` bắt buộc: trên Windows `npm` là một tệp `.cmd`, mà từ Node 20 (CVE-2024-27980)
 * `spawn` từ chối chạy .cmd nếu không qua shell. An toàn ở đây vì mọi đối số là chuỗi cố định
 * không khoảng trắng; thứ duy nhất đổi giữa các lượt — `cwd` — đi bằng tuỳ chọn của spawn.
 */
export function generateLockfile(packageJson) {
  const dir = mkdtempSync(path.join(tmpdir(), "khoiloi-lock-"));
  try {
    writeFileSync(path.join(dir, "package.json"), packageJson);
    execFileSync("npm", ["install", "--package-lock-only", "--no-audit", "--no-fund"], {
      cwd: dir,
      timeout: NPM_TIMEOUT_MS,
      encoding: "utf8",
      shell: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    return readFileSync(path.join(dir, "package-lock.json"));
  } catch (err) {
    throw new Error(
      "npm không sinh ra package-lock.json — kho phát ra sẽ chết ở bước setup-node. Dừng ở đây,\n" +
        `  trên máy này, thay vì bỏ lại một kho không dựng nổi. (${err instanceof Error ? err.message.split("\n")[0] : "lỗi lạ"})`,
    );
  } finally {
    try {
      const resolved = realpathSync(dir);
      if (path.dirname(resolved) !== realpathSync(tmpdir()) || !path.basename(resolved).startsWith("khoiloi-lock-")) {
        throw new Error("Unowned lockfile staging directory.");
      }
      rmSync(resolved, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // Bỏ quên một thư mục tạm vài chục KB là chuyện vặt; đánh sập lượt chạy vì nó thì không.
    }
  }
}

/**
 * Mọi đường `import` tương đối trong gói có trỏ vào một tệp CÓ THẬT trong chính gói ấy không.
 *
 * Hỏi CÂU HỎI TỔNG QUÁT chứ không đi kèm một cái tên tệp, nên nó sẽ bắt được lần sau — khi ai đó
 * thêm một import thứ tư vào `worker.mjs` mà quên `COPIED_PATHS`. Chạy trên chính bản đồ tệp
 * (không phải trên đĩa) nên cả lượt dựng lẫn lượt phát hành đều đi qua nó.
 */
export function assertImportsResolve(files) {
  const missing = [];
  for (const [relPath, bytes] of files) {
    if (!/\.(mjs|js)$/.test(relPath)) continue;
    const source = bytes.toString("utf8");
    const dir = path.posix.dirname(relPath);
    /**
     * Ba hình dạng, và hình dạng thứ ba là lỗ hổng của bản cũ (bắt được 14/08/2026 bởi chính
     * `verify:github-deploy`):
     *
     *   from "./x.mjs"      — import có tên, và cả `export … from`
     *   import("./x.mjs")   — nhánh động; nó ném y như nhánh tĩnh
     *   import "./x.mjs"    — import CHỈ ĐỂ CHẠY, không lấy tên nào
     *
     * Cái thứ ba không hiếm chút nào (một module chỉ gắn side effect), và bản cũ không thấy nó —
     * tức đúng loại tệp thiếu mà phép kiểm này sinh ra để bắt thì nó lại để lọt.
     *
     * Thứ tự trong nhóm chọn CÓ Ý NGHĨA: `import\s*\(` phải đứng trước `import\s*` để `import(`
     * không bị nhánh cuối nuốt trước.
     */
    for (const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)["'](\.[^"']*)["']/g)) {
      const target = path.posix.normalize(path.posix.join(dir, match[1]));
      if (!files.has(target)) missing.push(`  ${relPath} → ${match[1]}`);
    }
  }
  if (missing.length > 0) {
    throw new Error(
      "Gói khôi lỗi THIẾU TỆP — kho sẽ chết bằng ERR_MODULE_NOT_FOUND ngay lượt chạy đầu:\n" +
        `${missing.join("\n")}\n` +
        "Thêm tệp còn thiếu vào `COPIED_PATHS` của khoiloiPayload.mjs.",
    );
  }
}

/**
 * Vẽ hai tệp mang danh tính riêng của một trạm lên gói nền, không đổi gói nền và không đụng
 * những workflow khác do kho tự quản.
 */
export function stationKhoiloiPayload({
  basePayload,
  template,
  workerId,
  webUrl,
  workflowFile = "linh-su.yml",
}) {
  const files = new Map(basePayload);
  files.delete(WORKFLOW_TARGET_PATH);
  files.set(
    workflowTargetPath(workflowFile),
    Buffer.from(renderWorkflow({ template, workerId, webUrl, workflowFile }), "utf8"),
  );
  files.set("README.md", Buffer.from(renderReadme({ workerId, webUrl }), "utf8"));
  return files;
}

/**
 * Dựng trọn gói của MỘT kho khôi lỗi: `Map<đường dẫn, Buffer>`, đường dẫn kiểu POSIX.
 *
 * `lockfile` truyền vào được để lượt phát hành giải cây phụ thuộc ĐÚNG MỘT LẦN rồi dùng lại cho
 * mọi kho — nó giống nhau ở mọi kho (chỉ phụ thuộc bản `playwright-core`), mà mỗi lượt gọi npm là
 * vài giây.
 */
export function buildKhoiloiPayload({
  repoRoot,
  source = gitHeadPayloadSource(repoRoot),
  workerId,
  webUrl,
  workflowFile = "linh-su.yml",
  lockfile,
}) {
  const files = new Map();

  for (const prefix of COPIED_PATHS) {
    const paths = source.list(prefix);
    if (paths.length === 0) {
      throw new Error(
        `\`${prefix}\` không có tệp nào trong nguồn payload — danh sách COPIED_PATHS đã lạc hậu ` +
          "so với kho gốc (tệp vừa bị dời hay đổi tên?).",
      );
    }
    for (const relPath of paths) files.set(relPath, source.read(relPath));
  }

  const packageJson = renderPackageJsonForSource(source);
  const template = source.read(WORKFLOW_TEMPLATE_PATH).toString("utf8");

  files.set(
    workflowTargetPath(workflowFile),
    Buffer.from(renderWorkflow({ template, workerId, webUrl, workflowFile }), "utf8"),
  );
  files.set("package.json", Buffer.from(packageJson, "utf8"));

  /**
   * LOCKFILE PHẢI KHAI CÙNG SỐ BẢN với `package.json`, và đây là chỗ duy nhất kiểm được.
   *
   * `npm ci` đối chiếu hai tệp rồi TỪ CHỐI CHẠY khi chúng lệch — mà nó từ chối trên runner của
   * GitHub, tức mọi khôi lỗi trọ chết cùng một lúc ở một chỗ không ai đang nhìn. Từ khi số bản
   * thôi là hằng số (15/08/2026), cửa lệch ấy mở ra thật: lượt phát hành sinh lockfile TRƯỚC rồi
   * mới dựng gói, nên chỉ cần hai chỗ ấy đọc số bản khác nhau một nhịp là hỏng.
   *
   * Đọc `packages[""]` (lockfile v2/v3) và lùi về `version` ở gốc cho bản cũ. Không đọc được số
   * bản thì IM LẶNG cho qua — đây là lưới bắt lệch, không phải phép soát định dạng lockfile.
   */
  const lock = lockfile ?? generateLockfile(packageJson);
  const stamped = JSON.parse(packageJson).version;
  let lockVersion;
  try {
    const parsed = JSON.parse(lock.toString("utf8"));
    lockVersion = parsed.packages?.[""]?.version ?? parsed.version;
  } catch {
    lockVersion = undefined;
  }
  if (typeof lockVersion === "string" && lockVersion !== stamped) {
    throw new Error(
      `Lockfile khai bản ${lockVersion} còn package.json khai ${stamped} — \`npm ci\` sẽ từ chối ` +
        "chạy trên runner. Sinh lại lockfile từ đúng chuỗi package.json của lượt này " +
        "(`renderPackageJsonFor`).",
    );
  }
  files.set("package-lock.json", lock);
  files.set("README.md", Buffer.from(renderReadme({ workerId, webUrl }), "utf8"));
  files.set(".gitignore", Buffer.from("node_modules/\n.env\n", "utf8"));

  assertImportsResolve(files);
  return files;
}

/**
 * Băm một tệp ĐÚNG THEO LỐI CỦA GIT: `sha1("blob <số byte>\0" + nội dung)`.
 *
 * Nhờ nó mà lượt phát hành biết tệp nào đã đổi mà KHÔNG phải tải nội dung cũ về: cây của kho
 * (`GET /git/trees?recursive=1`) đã kèm sẵn sha của từng blob, so tại chỗ là xong. Tám kho × 20
 * tệp thành 8 lời gọi thay vì 160.
 */
export function gitBlobSha(bytes) {
  return createHash("sha1")
    .update(`blob ${bytes.length}\0`, "utf8")
    .update(bytes)
    .digest("hex");
}
