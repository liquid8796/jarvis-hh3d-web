import { NextResponse, after } from "next/server";
// Cùng nguồn số bản mà dashboard đang dùng (services/dashboard.ts) — hai nguồn là hai sự thật.
import pkg from "../../../../package.json";

/**
 * Bản của TRẠM ĐANG PHỤC VỤ, gửi kèm mọi hồi đáp `claim`.
 *
 * Vì sao đi cùng `claim` chứ không dựng một op riêng: claim là op dày nhịp nhất, và là op DUY
 * NHẤT một khôi lỗi NHÀN RỖI vẫn gọi đều — đúng lý do `recordWorkerSeen` được đặt ở đó. Một op
 * 「hỏi bản」riêng là thêm một nhịp mạng cho mọi khôi lỗi, mỗi 5 giây, để chở một chuỗi 6 ký tự.
 *
 * Gửi cho MỌI khôi lỗi chứ không riêng máy nhà: tông môn cũng có lúc lệch bản, và một trường
 * chỉ-đôi-khi-có là thứ không ai kiểm được.
 */
const WEB_VERSION = pkg.version.trim() || null;
import { fishingAccessForUser, isAdminUser } from "@/lib/auth/permissions";
import { enforceFishingAccessPolicy } from "@/lib/quest-engine/fishingAccess.mjs";
import { z } from "zod";
import { authorizeWorker, type WorkerScope } from "@/lib/auth/worker";
import {
  addEvent,
  claimNextJob,
  completeWorkerCycle,
  dailyQuotaPlan,
  heartbeat,
  jobBelongsTo,
  sweepExpiredJobEventsIfDue,
} from "@/lib/services/jobs";
import { recordWorkerSeen } from "@/lib/services/workers";
import { recordDetectedPillBagCapsForJob } from "@/lib/services/accounts";
import { pillBagCapsSchema } from "@/lib/validation/pillBagCaps";
import {
  configSchema,
  enforceMazeCapPolicy,
  enforceUnavailableQuestPolicy,
  recordDetectedAccountTierForJob,
  seedLuyenDanThuong,
  storedConfigSchema,
} from "@/lib/services/configs";
import { getAppSettings } from "@/lib/services/settings";
import { getQuestScheduleRules, questScheduleRevision, requestLegacyQuestScheduleRequeue } from "@/lib/services/questScheduleRollout";
import { isDrainingWorkerId } from "@/lib/validation/workerAutoscale";
import { findById } from "@/lib/services/users";
import { decryptSecret, isEncrypted } from "@/lib/crypto/secretBox";
import { solveKhoangMachCaptcha, MAX_IMAGE_DATA_URL_LENGTH } from "@/lib/services/khoangMachCaptcha";

/**
 * Giao thức khôi lỗi — MỘT endpoint, phân nhánh theo `op`.
 *
 * Gộp vào một route là có chủ ý: các thao tác dùng chung đúng một
 * cách xác thực, chung một hình thù request/response, và chúng luôn thay đổi cùng nhau
 * (thêm một trường vào heartbeat là đụng cả worker lẫn server). Một file giữ giao thức nằm
 * gọn trong một màn hình, và worker chỉ cần biết một URL.
 *
 * Xác thực trả về SCOPE chứ không phải có/không: khôi lỗi tông môn (WORKER_TOKEN) đụng
 * được mọi job, khôi lỗi riêng (linh phù) chỉ đụng được job của chủ mình. Claim đã lọc
 * trong SQL; các op còn lại đi qua `jobBelongsTo` — hai lớp, lớp nào thủng vẫn còn lớp kia.
 *
 * Các thao tác dựng nên vòng đời một lượt chạy:
 *   claim     — xin việc; trả về job kèm config snapshot, hoặc null nếu hàng chờ trống.
 *   heartbeat — "tôi còn sống", kèm tiến độ vòng này; trả về status HIỆN TẠI để worker biết
 *               người dùng đã bấm thu đàn.
 *   accountTier — hạng vừa chứng minh trên hub, để giao diện khóa tab đối nghịch.
 *   pillBagCaps — sức chứa từng phẩm vừa đọc từ túi đan của tài khoản đang chạy.
 *   event     — một dòng nhật ký cho người dùng đọc.
 *   complete  — kết thúc một VÒNG; server tái xếp job, trừ khi người dùng đã Thu Đàn.
 */

/**
 * Bản của gói khôi lỗi, do chính nó khai. DỮ LIỆU KHÔNG TIN ĐƯỢC: một linh phù cá nhân có thể
 * bơm chuỗi bất kỳ vào đây, mà con số này đi thẳng lên màn hình mục Khôi Lỗi. Nên siết ngay tại
 * biên — chỉ chữ số, dấu chấm, gạch ngang và chữ cái (đủ cho semver kiểu 0.71.0 hay 1.2.3-rc1),
 * tối đa 32 ký tự. Khôi lỗi đời cũ không gửi gì, và VẮNG MẶT chính là dấu hiệu cần hiện lên.
 */
const workerVersionSchema = z.string().trim().min(1).max(32).regex(/^[A-Za-z0-9.+-]+$/);

/**
 * Luật nhà thứ hai của ghế chung (lệnh tông chủ 22/08/2026): mỗi khôi lỗi TÔNG MÔN chỉ được
 * đánh MỘT trận cho mỗi tên trong danh sách này tại một thời điểm, KHÔNG phân biệt tài khoản
 * — hôm nay là Mê Cung, trận 35 phút giữ một phòng 5 người. Gửi kèm job ở `claim` dưới dạng
 * danh sách TÊN nhiệm vụ (trùng `quest.name` trong hồ sơ) để chính sách nằm trọn ở server:
 * các kho đông lạnh đọc danh sách mới ngay lượt claim kế, không cần nhận gói mới. Cách thực
 * thi (làn độc quyền theo tên, kẻ đợi không chặn ghế người khác) ở `quest-engine/questGate.mjs`.
 */
const OPERATOR_SOLO_QUEST_NAMES = ["Mê Cung"];

const bodySchema = z.discriminatedUnion("op", [
  // `runner` cũ của worker đời trước vẫn được CHẤP NHẬN nhưng bị bỏ qua — một khôi lỗi chưa
  // cập nhật không nên vỡ chỉ vì server đi trước nó một bản.
  z.object({
    op: z.literal("claim"),
    workerId: z.string().min(1).max(64),
    runner: z.string().optional(),
    version: workerVersionSchema.optional(),
    questSchedulesVersion: z.number().int().positive().optional(),
    /**
     * Trần ghế (`WORKER_MAX_JOBS`) của chính tiến trình đang hỏi việc — thứ bộ cân tải cần để
     * biết khôi lỗi nào còn chỗ mà chia việc tới.
     *
     * Optional vì khôi lỗi đời cũ không gửi, và với chúng máy chủ dùng trần chuẩn 2. Đó là
     * hướng đoán AN TOÀN: đoán thiếu chỉ mất một chút thông lượng của một máy, còn đoán thừa
     * là phát việc vào một tiến trình không còn chỗ nhận.
     *
     * Khoảng [1,8] khớp với khoảng `worker.mjs` tự kẹp; `clampMaxJobs` kẹp lần nữa ở tầng
     * service, vì linh phù cá nhân là token do người dùng cầm.
     */
    maxJobs: z.number().int().min(1).max(8).optional(),
  }),
  z.object({
    op: z.literal("heartbeat"),
    jobId: z.string().uuid(),
    /**
     * Vòng này đang chạy nhiệm vụ nào — thứ Hàng Đợi Công Việc hiển thị. Khôi lỗi đời cũ
     * không gửi, và VẮNG MẶT phải khác RỖNG: vắng là "tôi không biết" (giữ nguyên cột), rỗng
     * là "đang giữa hai nhiệm vụ" (ghi đè). Zod `.optional()` giữ đúng ranh giới ấy.
     *
     * Trần ở đây không phải cho khôi lỗi của chúng ta — nó gửi tên nhiệm vụ lấy từ hồ sơ, dài
     * nhất khoảng ba chục ký tự. Nó dành cho một linh phù cá nhân bị dùng để bơm rác: đây là
     * dữ liệu do người dùng điều khiển đi thẳng lên màn hình của CẢ TÔNG MÔN, nên độ dài và
     * số lượng phải có trần trước khi chạm database. (React tự escape nên không có đường
     * chèn mã; cái cần chặn là một dòng hàng đợi dài một cây số.)
     */
    progress: z
      .object({
        running: z.array(z.string().trim().min(1).max(120)).max(32),
        done: z.number().int().min(0).max(999),
        total: z.number().int().min(0).max(999),
      })
      .optional(),
    /**
     * Khai bản ở CẢ hai op có chủ ý: `claim` là op duy nhất một khôi lỗi NHÀN RỖI vẫn gọi đều,
     * còn khi nó đã đầy ghế thì nó ngừng claim và chỉ còn nhịp tim. Thiếu một trong hai thì có
     * một trạng thái sống mà số bản không bao giờ được cập nhật.
     */
    version: workerVersionSchema.optional(),
    questSchedulesVersion: z.number().int().positive().optional(),
  }),
  z.object({
    op: z.literal("accountTier"),
    jobId: z.string().uuid(),
    tier: z.enum(["vip", "free"]),
  }),
  z.object({
    op: z.literal("pillBagCaps"),
    jobId: z.string().uuid(),
    caps: pillBagCapsSchema,
  }),
  z.object({
    op: z.literal("captchaSolve"),
    jobId: z.string().uuid(),
    imageDataUrl: z.string().max(MAX_IMAGE_DATA_URL_LENGTH).regex(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/),
    ascii: z.string().max(12_000).regex(/^[a-z0-9.#?\n ]+$/i).optional(),
  }),
  z.object({
    op: z.literal("event"),
    jobId: z.string().uuid(),
    // "warn" là cách engine gọi mức cảnh báo (OUTCOME_TEXT, các say(..., "warn") trong
    // runCycle) — khôi lỗi ĐÃ CÀI ngoài kia vẫn gửi nguyên chữ đó. Từ chối nó là âm thầm vứt
    // mọi dòng cảnh báo của họ; nhận rồi dịch về "warning" ở dưới thì không ai phải cài lại.
    level: z.enum(["info", "success", "warning", "error", "warn"]).default("info"),
    message: z.string().min(1).max(2000),
  }),
  z.object({
    op: z.literal("complete"),
    jobId: z.string().uuid(),
    outcome: z.enum(["done", "failed", "stopped"]),
    message: z.string().min(1).max(2000),
    // Worker mới đọc cooldown thật của cả vòng; worker cũ không gửi trường này và server
    // dùng nhịp an toàn mặc định, nên deploy web là đủ để bản đang cài cũng tự lặp.
    nextDelaySeconds: z.number().int().min(30).max(24 * 3600).optional(),
    questScheduleWakeAtMs: z.number().int().positive().optional(),
    questSchedulePolicyRevision: z.string().regex(/^[a-f0-9]{64}$/).optional(),
    /**
     * Nhiệm vụ ngày vừa chứng minh là hết lượt trong vòng này, và NGÀY mà lời khai ấy thuộc
     * về (nguyên văn cái server phát ở `claim`). Cả hai đều optional: khôi lỗi đời cũ không
     * gửi, và với chúng tính năng chỉ đơn giản là không có — không có gì vỡ.
     *
     * Trần ở đây gác cùng một cửa với `progress`: linh phù cá nhân là dữ liệu do người dùng
     * điều khiển. ID nhiệm vụ dài nhất trong hồ sơ là 26 ký tự và cả hồ sơ có 22 nhiệm vụ,
     * nên 64 × 64 đã rộng gấp nhiều lần thực tế mà vẫn chặn được một lượt bơm rác vào jsonb.
     * Giá trị lạ lọt qua đây cũng vô hại: engine lọc lại theo `DAILY_QUOTA_QUEST_IDS` trước
     * khi bỏ qua bất cứ nhiệm vụ nào.
     */
    dailyCapQuestIds: z.array(z.string().trim().min(1).max(64)).max(64).optional(),
    dailyDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  }),
]);

async function readQuestSchedulePolicy(workerKind: WorkerScope["kind"], ownerIsAdmin: boolean) {
  const rules = workerKind === "operator" && !ownerIsAdmin ? await getQuestScheduleRules() : [];
  return { questSchedulePolicy: { rules, serverTimeMs: Date.now(), revision: questScheduleRevision(rules) } };
}

export async function POST(request: Request) {
  const scope = await authorizeWorker(request);
  if (!scope) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // Quét nhật ký quá hạn đi nhờ ĐÚNG cánh cửa này — xem `sweepExpiredJobEventsIfDue` cho lý lẽ
  // chọn chỗ. Đặt sau phép xác thực để một lượt gõ cửa lạ không sai khiến được database, và trong
  // `after()` để nó chạy SAU khi hồi đáp đã bay đi: khôi lỗi hỏi việc mỗi 5 giây, không nhịp nào
  // trong số đó được phép chờ một câu xoá hàng loạt. Cửa nhịp bên trong tự lo phần "đã tới lượt
  // chưa", nên ở đây chỉ là một phép gọi rẻ.
  //
  // Nuốt lỗi có chủ ý: đây là việc vệ sinh chạy nhờ, và cron vẫn là lưới sau. Một lượt quét hỏng
  // không đáng biến giao thức khôi lỗi thành một dòng đỏ trong log của mỗi 5 giây.
  after(() => sweepExpiredJobEventsIfDue().catch(() => {}));

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "invalid body" },
      { status: 400 },
    );
  }

  const body = parsed.data;

  switch (body.op) {
    case "claim": {
      // Điểm danh ở claim — op dày nhịp nhất, và là op duy nhất một khôi lỗi NHÀN RỖI vẫn
      // gọi đều — nên "đang trực" nghĩa là tiến trình còn sống, không phải nó đang bận.
      await recordWorkerSeen(body.workerId, scope, body.version ?? null, body.maxJobs ?? null);
      // Scale In is cooperative: stop assigning new work before asking this
      // process to finish its in-flight cycles and exit. Personal workers are
      // never affected. Keep recording heartbeat until the process leaves.
      const settings = await getAppSettings();
      const supportsQuestSchedules = body.questSchedulesVersion === 1;
      if (scope.kind === "operator"
          && isDrainingWorkerId(settings.workerAutoscale.drainingWorkerIds, body.workerId)) {
        return NextResponse.json({ job: null, drain: true, webVersion: WEB_VERSION });
      }

      // Bế quan trùng tu: đóng ĐÚNG MỘT cánh cửa, và cánh cửa ấy nằm TRONG `claimNextJob`
      // (từ 18/08/2026 — trước đó nó là một cú chặn thẳng thừng ngay tại đây). Bốn op còn lại
      // (heartbeat, event, accountTier, complete) mở nguyên, nên vòng đang chạy dở về đích đàng
      // hoàng, kể xong câu chuyện của nó, rồi completeWorkerCycle tái xếp job vào hàng — nơi
      // claim sẽ không phát ra nữa. Đó chính là "cho job dang dở hoàn thành rồi mới dừng":
      // không cần dừng ai cả, chỉ cần thôi phát việc mới. Trùng tu xong, mọi đàn tự chạy tiếp,
      // không ai phải bấm lại Khai Đàn. Điểm danh vẫn ghi ở trên — khôi lỗi đang trực chứ không
      // chết, sổ trực mà báo "vắng" trong lúc trùng tu là dashboard tự bịa thêm một sự cố.
      //
      // VÌ SAO DỜI XUỐNG: cú chặn ở đây không phân biệt được đàn của ai, mà từ 18/08 đàn của bậc
      // trị sự vẫn phải chạy trong lúc bế quan (họ cần một vòng THẬT để nghiệm bản vừa vá). Phép
      // phân biệt ấy phải nằm trong câu truy vấn phát việc, cạnh `DISPATCH_CANDIDATES` — xem khối
      // bình chú ở `claimNextJob`. Giữ lại một cú chặn ở đây nữa là dựng hai cửa cho một luật.
      const job = await claimNextJob(body.workerId, scope, { settings, supportsQuestSchedules });
      if (!job) {
        return NextResponse.json({ job: null, webVersion: WEB_VERSION });
      }

      // ĐÂY là điểm duy nhất cookie rời khỏi phong bì. Nó xảy ra sau khi khôi lỗi đã chứng
      // minh danh tính (token tông môn hoặc linh phù của đúng chủ job), và đi tiếp trên
      // HTTPS tới một máy sắp dùng chính cookie đó để đăng nhập — không sớm hơn một dòng nào.
      //
      // seedLuyenDanThuong TRƯỚC parse, bắt buộc: snapshot này không đi qua readStored —
      // claimNextJob và completeWorkerCycle chép THÔ user_configs.config bằng SQL. Document
      // cũ chưa tách Luyện Đan mà parse trần thì Zod điền default enabled=false cho bản
      // thường — mọi tài khoản thường đang luyện đan tắt ngầm ngay sau deploy.
      const snapshot = storedConfigSchema.safeParse(seedLuyenDanThuong(job.configSnapshot));
      const storedConfig = snapshot.success ? snapshot.data : storedConfigSchema.parse({});
      const cookie =
        storedConfig.gameCookie.length > 0 && isEncrypted(storedConfig.gameCookie)
          ? decryptSecret(storedConfig.gameCookie)
          : storedConfig.gameCookie;
      const parsedConfig = configSchema.parse({ ...storedConfig, gameCookie: cookie });

      /**
       * TÊN MIỀN GAME của tông môn, ghép vào ĐÂY — chỗ duy nhất mọi vòng chạy đều đi qua.
       *
       * Trước bản này nó không tới được khôi lỗi bằng đường nào cả: `user_configs.config`
       * giữ `gameBaseUrl` RIÊNG của từng người (mặc định rỗng, và cả 29 người đều rỗng),
       * `claimNextJob` chép thô đúng document ấy, còn workflow của khôi lỗi tông môn thì
       * không đặt `GAME_BASE_URL`. Nên `runCycle` rơi xuống nấc cuối — hằng số trong mã.
       *
       * Cái giá đã trả, đo 20/08/2026: hằng số ấy còn là `hoathinh3d.one`, một tên miền ĐÃ
       * DỜI — nó trả 301 sang `hoathinh3d.so`. Cookie gắn chặt theo tên miền nên KHÔNG đi
       * theo cú nhảy, và trang mới nhìn khôi lỗi như khách lạ: Cloudflare dựng màn kiểm tra,
       * hub không bao giờ dựng bảng nhiệm vụ, mọi nhiệm vụ chết ở một selector vô tội. Tông
       * chủ ĐÃ đặt đúng tên miền `.so` trong trang Tông Môn từ trước, và lời báo thành công
       * của form ấy hứa「khôi lỗi dùng ngay từ vòng kế」— lời hứa suông suốt từ đó tới nay.
       *
       * Chỉ điền khi người dùng để TRỐNG: ai tự gõ tên miền riêng thì đó là phủ quyết của
       * họ, y như thứ tự nguồn `runCycle` vẫn tôn trọng (người gọi > server > env > hằng số).
       */
      const config =
        parsedConfig.gameBaseUrl.trim().length > 0
          ? parsedConfig
          : { ...parsedConfig, gameBaseUrl: settings.game.baseUrl };

      // Luật nhà của khôi lỗi tông môn, áp ở ĐÂY chứ không chỉ lúc lưu ngọc giản.
      //
      // Lúc lưu chỉ chạm được những người còn bấm nút; document đã nằm sẵn trong database
      // với `capCheck: false` từ trước luật này thì không đường ghi nào với tới, và chủ nó
      // sẽ cứ thế đánh hết lượt Mê Cung trên máy chung cho tới ngày họ tình cờ mở trang cấu
      // hình. Cửa phát việc là chỗ duy nhất mọi vòng chạy đều đi qua.
      //
      // Gác theo SCOPE vì luật nói về CÁI MÁY, không phải về con người: khôi lỗi riêng chạy
      // trên máy của chính đạo hữu, họ tiêu tài nguyên của mình và không ai phải xếp hàng
      // sau lưng. Chỉ ghế chung mới có luật chung.
      //
      // Một phép đọc thêm cho mỗi lần PHÁT ĐƯỢC việc (không phải mỗi nhịp hỏi việc), tra
      // theo khoá chính. Không tìm thấy chủ thì coi như người thường — luật siết, không nới.
      const owner = await findById(job.userId);
      const ownerIsAdmin = owner !== null && isAdminUser(owner);
      let guarded = config;
      if (scope.kind === "operator") {
        guarded = enforceMazeCapPolicy(config, {
          isAdmin: ownerIsAdmin,
          // Luật theo MÁY đang nhận việc. Dù snapshot còn ghi `mine` từ một cấu hình cũ,
          // một operator đã claim được việc thì đây vẫn là ghế chung và phải giữ cap.
          workerPref: "sect",
        });
      }

      // Nhiệm vụ chưa hiệu chỉnh thì tắt cho MỌI scope, không riêng ghế chung: luật này không
      // nói về tài nguyên mà về việc engine đi bấm theo nhãn ĐOÁN — chạy trên máy nhà đạo hữu
      // cũng sai y như vậy. Áp ở đây thì một cấu hình đã bật từ trước, nằm im trong database,
      // cũng không lọt được ra vòng chạy nào.
      guarded = enforceUnavailableQuestPolicy(guarded);
      // Both personal and sect workers enforce the owner's *current* role and VIP tag.
      // Never trust a saved config or a job snapshot claiming Câu Cá is enabled.
      const fishingAccess = fishingAccessForUser(owner);
      guarded = enforceFishingAccessPolicy(guarded, fishingAccess.allowed);

      // Tên miền game ghép vào ĐÂY, cùng chỗ và cùng lý do với cookie: nó là sự thật của
      // TOÀN HỆ THỐNG tại thời điểm phát việc, không phải thứ đông lạnh trong snapshot của
      // job (job có thể đã nằm trong hàng chờ từ trước khi trưởng môn đổi tên miền). Ghép ở
      // cửa phát việc nghĩa là mọi khôi lỗi, ở mọi máy, dùng tên miền mới ngay từ vòng kế —
      // không cài lại, không sửa env, không deploy.
      return NextResponse.json({
        webVersion: WEB_VERSION,
        ...(supportsQuestSchedules ? await readQuestSchedulePolicy(scope.kind, ownerIsAdmin) : {}),
        job: {
          id: job.id,
          userId: job.userId,
          fishingAccess,
          config: { ...guarded, gameCookie: cookie, gameBaseUrl: settings.game.baseUrl },
          // Sổ đủ lượt hôm nay của chính đàn này. Sổ mang ngày cũ ra khỏi đây thành sổ trắng,
          // nên khôi lỗi không cần biết gì về múi giờ — nó chỉ đọc danh sách và trả lại `day`
          // nguyên văn ở `complete`.
          dailyDone: dailyQuotaPlan(job.dailyDone),
          // Gác theo SCOPE, cùng lẽ với enforceMazeCapPolicy ở trên: luật nói về CÁI MÁY chung,
          // khôi lỗi riêng chạy trên máy của chính đạo hữu thì không ai phải xếp hàng sau lưng.
          // Khôi lỗi đời cũ không biết trường này và bỏ qua — an toàn theo hướng giữ nếp cũ.
          ...(scope.kind === "operator" ? { soloQuestNames: OPERATOR_SOLO_QUEST_NAMES } : {}),
        },
      });
    }

    case "heartbeat": {
      if (!(await jobBelongsTo(body.jobId, scope))) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }

      const beat = await heartbeat(body.jobId, body.progress);
      if (!beat) {
        return NextResponse.json({ error: "unknown job" }, { status: 404 });
      }

      // Nhịp tim CŨNG là điểm danh: một khôi lỗi đang bận thì thôi không claim nữa, nên nếu
      // chỉ claim mới ghi sổ thì nó biến mất khỏi sổ đúng lúc làm việc chăm chỉ nhất.
      const workerKind = beat.questScheduleWorkerKind ?? scope.kind;
      if (beat.workerId && workerKind === scope.kind) {
        await recordWorkerSeen(beat.workerId, scope, body.version ?? null);
      }

      const owner = await findById(beat.userId);
      const ownerIsAdmin = owner !== null && isAdminUser(owner);
      const supportsQuestSchedules = body.questSchedulesVersion === 1;
      // Older operator workers can only stop a whole cycle. Requeue it at the
      // next safe point if the owner's admin exemption ends during the lease.
      const legacyRequeue = !supportsQuestSchedules && scope.kind === "operator" && workerKind === "operator"
        && beat.status === "running" && (beat.questScheduleLegacyRequeue
          || (!ownerIsAdmin && await requestLegacyQuestScheduleRequeue(body.jobId)));
      return NextResponse.json({
        status: legacyRequeue ? "stopping" : beat.status,
        fishingAccess: fishingAccessForUser(owner),
        ...(supportsQuestSchedules ? await readQuestSchedulePolicy(workerKind, ownerIsAdmin) : {}),
      });
    }

    case "accountTier": {
      if (!(await jobBelongsTo(body.jobId, scope))) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }

      await recordDetectedAccountTierForJob(body.jobId, body.tier);
      return NextResponse.json({ ok: true });
    }

    case "pillBagCaps": {
      if (!(await jobBelongsTo(body.jobId, scope))) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }

      await recordDetectedPillBagCapsForJob(body.jobId, body.caps);
      return NextResponse.json({ ok: true });
    }

    case "captchaSolve": {
      if (!(await jobBelongsTo(body.jobId, scope))) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }

      // Provider keys remain in the server settings envelope. The worker receives only the
      // bounded image and the validated pair, never a key or raw provider response.
      const settings = await getAppSettings();
      const result = await solveKhoangMachCaptcha(body.imageDataUrl, settings, Date.now, body.ascii);
      return NextResponse.json({
        status: result.status,
        points: result.points,
      });
    }

    case "event": {
      if (!(await jobBelongsTo(body.jobId, scope))) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }

      await addEvent(body.jobId, body.level === "warn" ? "warning" : body.level, body.message);
      return NextResponse.json({ ok: true });
    }

    case "complete": {
      if (!(await jobBelongsTo(body.jobId, scope))) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }

      const transition = await completeWorkerCycle(
        body.jobId,
        body.outcome,
        body.message,
        body.nextDelaySeconds,
        // Thiếu MỘT trong hai thì lời khai không dùng được: danh sách mà không có ngày thì
        // không biết nó thuộc về hôm nào, còn ngày mà không có danh sách thì chẳng có gì để
        // ghi. Cả hai ca ấy đều là khôi lỗi đời cũ, và với chúng sổ đứng yên.
        body.dailyDay && body.dailyCapQuestIds?.length
          ? { day: body.dailyDay, questIds: body.dailyCapQuestIds }
          : undefined,
        body.questScheduleWakeAtMs === undefined ? undefined : {
          atMs: body.questScheduleWakeAtMs,
          policyRevision: body.questSchedulePolicyRevision,
        },
        scope,
      );
      if (!transition) {
        return NextResponse.json({ error: "job is no longer active" }, { status: 409 });
      }
      return NextResponse.json({ ok: true, ...transition });
    }
  }
}
