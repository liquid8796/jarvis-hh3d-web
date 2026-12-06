/**
 * Lớp mỏng giữa bộ thông dịch và một `Page` của Playwright.
 *
 * Port từ `PlaywrightBrowserSession.cs`, chỉ giữ đúng những thao tác engine gọi tới. Mọi
 * phương thức đều NUỐT lỗi và trả về false/null thay vì ném: một selector sai phải xuống
 * cấp thành "bước này hỏng", không bao giờ thành sập cả lượt chạy.
 */

import { parseCooldownSeconds } from "./cooldown.mjs";
import { chooseFishingHold, createFishingTelemetry } from "./fishingServo.mjs";
import { prepareFishingSpot } from "./fishingSpot.mjs";
import { createFishingSaleJournal } from "./fishingJournal.mjs";
import { readFishingCatchBag } from "./fishingCatchDetails.mjs";
import { FISHING_HOOK_SELECTOR, diagnoseFishingHookFailure } from "./fishingClickDiagnostics.mjs";
import { FISHING_ENTRY_WARNING, captureLocalFishingEntry } from "./fishingEntryDiagnostics.mjs";

/**
 * Bỏ dấu, hạ chữ thường, chỉ giữ chữ và số, cách nhau đúng một khoảng trắng.
 *
 * Đây là dạng so sánh của đáp án trắc nghiệm. `đ` phải xử lý bằng tay vì nó không phân rã
 * dưới NFD như "ế" — quên nó thì "đúng" và "dung" không còn là một.
 */
export function foldText(value) {
  return (value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Gộp call log của Playwright thành một dòng đọc được: câu đầu cộng vài dòng trạng thái
 * cuối, nơi phán quyết actionability thật sự nằm.
 *
 * Có mặt vì call log là NHÂN CHỨNG DUY NHẤT gọi được tên thứ chặn một cú click ("<div …>
 * intercepts pointer events", "element is outside of the viewport", "not stable"). Bản
 * desktop từng vứt nó đi và trả về "not available" trống rỗng; mười hai cú #btn-start hỏng
 * liên tiếp trong đêm 01/08 vì thế mà mất luôn lời giải thích.
 */
function squashCallLog(message) {
  const lines = [];
  for (const raw of String(message ?? "").split("\n")) {
    const line = raw.trim().replace(/^[-\s]+/, "");
    if (!line || /^call log/i.test(line)) continue;
    if (!lines.includes(line)) lines.push(line);
  }

  const tail = lines.length > 4 ? lines.slice(-3) : lines.slice(1);
  const summary = [...lines.slice(0, 1), ...tail].join(" | ");
  return summary.length > 300 ? summary.slice(0, 300) + "…" : summary;
}

/** Hai URL trỏ cùng một trang (bỏ qua hash và dấu / cuối). */
function sameUrl(a, b) {
  const strip = (u) => {
    try {
      const url = new URL(u);
      url.hash = "";
      return url.toString().replace(/\/$/, "");
    } catch {
      return String(u ?? "").replace(/\/$/, "");
    }
  };
  return strip(a) === strip(b);
}

/**
 * @param {import('playwright-core').Page} page
 * @param {{ baseUrl: string, log: {info:Function,debug:Function,warning:Function},
 *           minActionDelayMs?: number, maxActionDelayMs?: number, pageTimeoutMs?: number }} options
 */
export function createSession(page, options) {
  const log = options.log;
  const minDelay = Math.max(0, options.minActionDelayMs ?? 700);
  const maxDelay = Math.max(minDelay + 1, options.maxActionDelayMs ?? 1800);
  const pageTimeoutMs = options.pageTimeoutMs ?? 45_000;
  const actionTimeout = (timeoutMs, durationMs = 0) => {
    const state = options.questScheduleState?.();
    if (state?.allowed === false) return null;
    const cutoff = state?.closesAt ?? Infinity;
    if (!Number.isFinite(cutoff)) return timeoutMs;
    const remaining = Math.floor(cutoff - state.nowMs);
    return remaining <= durationMs ? null : Math.min(remaining, timeoutMs > 0 ? timeoutMs : Infinity);
  };
  const guardedClick = async (click, timeoutMs, durationMs = 0) => {
    const deadline = timeoutMs > 0 ? performance.now() + timeoutMs : Infinity;
    let ready = false;
    for (;;) {
      const remaining = Math.ceil(deadline - performance.now());
      if (remaining <= 0) return false;
      const timeout = actionTimeout(remaining, durationMs);
      if (timeout === null) return false;
      if (ready || timeout >= remaining) {
        await click({ timeout: Number.isFinite(timeout) ? timeout : timeoutMs });
        return true;
      }

      // A policy refresh can extend the lease while the element finishes loading.
      // Only retry actionability checks. An actual click can have sent input even if it throws.
      try {
        await click({ timeout, trial: true });
        ready = true;
      } catch (err) {
        if (err?.name !== "TimeoutError") throw err;
      }
    }
  };
  const resetQuestPage = async () => {
    try {
      await page.goto("about:blank", { waitUntil: "commit", timeout: 1500 });
      return true;
    } catch {
      await page.close().catch(() => {});
      return false;
    }
  };
  const releaseInput = async (release) => {
    // Releasing over the game can trigger a cast. Disconnect first.
    if (actionTimeout(1) === null && !await resetQuestPage()) return;
    await release().catch(() => {});
  };
  let fishTelemetryActive = false;
  let fishSocket = null;
  const fishingTelemetry = createFishingTelemetry();
  const fishingSales = createFishingSaleJournal(log);
  let fishBagReceipts = [];
  let fishReceiptGeneration = 0;
  let fishSelfId = null;
  let fishAwaitingCatch = false;
  let fishFight = null;
  const finishFishEvidence = (outcome) => {
    if (!fishFight) return;
    const f = fishFight;
    fishFight = null;
    const entry = f.enteredAt === null ? "chưa vào điều khiển (" + f.skipped + ")" :
      "đã vào điều khiển sau " + (f.enteredAt - f.startedAt) + "ms";
    const overlap = f.samples ? Math.round(f.inside / f.samples * 100) + "%" : "chưa có dữ liệu";
    log.debug(`Câu Cá bám lực: ${outcome}; ${entry}; ${f.samples} mẫu, cá trong thanh ${overlap}, tiến độ tối đa ${Math.round(f.peak * 100)}%.`);
  };
  const onFishFrame = (raw) => {
    const accepted = fishingTelemetry.ingest(raw);
    const text = typeof raw === "string" ? raw : raw?.toString?.() ?? "";
    const receipt = fishingSales.received(text);
    if (receipt) {
      fishBagReceipts.push(receipt);
      if (fishBagReceipts.length > 32) fishBagReceipts.shift();
    }
    if (accepted && fishFight && text.startsWith('42["g:snap",')) {
      const gauge = fishingTelemetry.current();
      if (gauge) {
        fishFight.samples++;
        if (Math.abs(gauge.f - gauge.z) <= gauge.zone / 2) fishFight.inside++;
        fishFight.peak = Math.max(fishFight.peak, gauge.p);
      }
    }
    // Only record server-confirmed catches for this authenticated player.
    // Never log hello payloads, credentials, player IDs or other players' catches.
    if (!text.startsWith('42["hello",') && !text.startsWith('42["g:evt",') &&
        !text.startsWith('42["g:evts",')) return;
    try {
      const [name, payload] = JSON.parse(text.slice(2));
      if (name === "hello") {
        fishBagReceipts = [];
        fishReceiptGeneration++;
        fishSelfId = Number.isSafeInteger(payload?.me?.id) && payload.me.id > 0 ? payload.me.id : null;
        return;
      }
      const events = name === "g:evts" ? payload : [payload];
      if (!Array.isArray(events)) return;
      for (const event of events) {
        if (event?.type === "reel") {
          fishAwaitingCatch = true;
          fishFight = { startedAt: Date.now(), enteredAt: null, samples: 0, inside: 0,
            peak: Number.isFinite(event.p) && event.p >= 0 && event.p <= 1 ? event.p : 0,
            skipped: event.line || event.pull || event.duel ? "chế độ câu đặc biệt" : "chưa tới bước kéo" };
        } else if (event?.type === "escaped") {
          if (fishAwaitingCatch) log.info("Câu Cá: Cá thoát mất.");
          fishAwaitingCatch = false;
          finishFishEvidence("cá thoát");
        }
        else if (event?.type === "catch" && fishAwaitingCatch &&
                 fishSelfId !== null && event.uid === fishSelfId) {
          fishAwaitingCatch = false;
          const detailToken = fishingSales.caught(event);
          if (detailToken !== null) void readFishingCatchBag(page).finally(()=>fishingSales.finishCatch(detailToken));
          finishFishEvidence("bắt được");
        }
      }
    } catch { /* Ignore unrelated/malformed frames; never infer success. */ }
  };
  let sentFishCasts = 0;
  const onFishSentFrame = (frame) => {
    const raw = typeof frame === "string" ? frame : frame?.toString?.() ?? "";
    fishingSales.sent(raw);
    // Socket.IO's 42<ack-id>["g:act",{"a":"cast",...}] outgoing action.
    // Merely attempting Playwright click is NOT evidence the game sent cast.
    if (raw.startsWith("42") && raw.includes('"g:act"') && raw.includes('"a":"cast"'))
      sentFishCasts++;
  };
  const delayFish = (ms) => new Promise(resolve => setTimeout(resolve, ms));
  const readFishCastState = async () => page.evaluate(() => {
    const main = document.querySelector(".fish-room .fish-main");
    if (!main) return "missing";
    if (main.classList.contains("st-wait") || main.classList.contains("st-bite") ||
        main.classList.contains("st-reel")) return "accepted";
    if (main.classList.contains("st-load")) return "loading";
    return main.classList.contains("st-idle") ? "idle" : "unknown";
  });
  const watchFishCast = async (previousSent) => {
    for (let i = 0; i < 6; i++) {
      await delayFish(125);
      const state = await readFishCastState();
      if (state === "accepted") return "accepted";
      if (state === "missing" || state === "loading") return state;
    }
    return sentFishCasts > previousSent ? "sent-but-idle" : "no-packet";
  };
  const castConfirmed = async () => {
    await page.evaluate(() => {
      const state = window.__jvzFish;
      if (!state) return;
      state.pendingCast = true;
      state.lastCast = Date.now();
      state.retryAfter = 0; // never postpone the brief hook window after recovery
      state.castFailure = "";
    }).catch(() => {});
    return true;
  };
  const castFailed = async (reason) => {
    log.debug("fish cast: " + reason);
    await page.evaluate((diagnostic) => {
      const state = window.__jvzFish;
      if (!state) return;
      state.pendingCast = false;
      state.castFailure = diagnostic;
      state.retryAfter = Date.now() + 5_000;
    }, reason).catch(() => {});
    return false;
  };
  // Readiness only: never select another habitat or resample random here.
  const readFishInputReadiness = () => page.evaluate(() => {
    const visible = el => {
      if (!el || !el.getClientRects().length) return false;
      const css = getComputedStyle(el);
      return css.display !== "none" && css.visibility !== "hidden" &&
        Number(css.opacity || "1") > .01;
    };
    const main = document.querySelector(".fish-room .fish-main");
    return !!main?.classList.contains("st-idle") && !main.disabled && visible(main) &&
      !visible(document.querySelector(".fish-room .fish-spec")) &&
      ![...document.querySelectorAll(".sheet, .pl-go, .pl-gate, .bt-wrap")].some(visible);
  });
  /** REA: the game accepts casts on trusted pointerup and also Space keyup.
   * The old page.click could time out on an animated/covered button and the
   * controller still claimed it had cast; use direct trusted input plus proof.
   */
  const trustedFishCast = async (pressMs) => {
    // A Space fallback can cast through the preloader although real reel
    // mouse events remain blocked. Prevent this dangerous false success.
    const gatePresent = await page.evaluate(() => {
      const el = document.querySelector(".pl-go, .pl-gate, .bt-wrap");
      if (!el || !el.getClientRects().length) return false;
      const style = getComputedStyle(el);
      return style.display !== "none" && style.visibility !== "hidden" &&
        Number(style.opacity || "1") > 0.01;
    });
    if (gatePresent) return castFailed("Màn Vào Ngay chưa đóng; không ném câu vào game nằm sau lớp phủ.");
    const spot = await prepareFishingSpot(page, actionTimeout);
    if (!spot.ready) {
      // A late bite/reel transition is not a failed cast. Keep the next tick
      // free to hook/reel instead of installing a five-second cast backoff.
      if (await readFishCastState() === "accepted") return false;
      return castFailed(spot.reason);
    }
    if (spot.changed) log.info(`Câu Cá: Đã chọn điểm ${spot.label}.`);
    else if (spot.reason) log.debug("fish spot: " + spot.reason);
    const main = page.locator(".fish-room .fish-main.st-idle");
    const before = sentFishCasts;
    const bounds = await main.boundingBox({ timeout: 150 }).catch(() => null);
    if (!bounds) {
      if (await readFishCastState() === "accepted") return false;
      return castFailed("Không tìm được nút Ném câu có hộp hiển thị.");
    }
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    const pressDuration = Math.max(90, Math.min(350, pressMs || 150));
    let held = false;
    try {
      await page.mouse.move(x, y);
      if (!await readFishInputReadiness()) {
        if (await readFishCastState() === "accepted") return false;
        return castFailed("Trò chơi không còn sẵn sàng ném; không bấm qua lớp phủ.");
      }
      if (actionTimeout(1, pressDuration) === null) return false;
      await page.mouse.down();
      held = true;
      await delayFish(pressDuration);
    } finally {
      if (held) await releaseInput(() => page.mouse.up());
    }
    let observed = await watchFishCast(before);
    if (observed === "accepted") return castConfirmed();
    if (observed !== "no-packet")
      return castFailed("Đã có g:act/cast nhưng game chưa nhận lượt câu (" + observed + ").");
    // The client's source registers keydown/keyup Space as the SAME trusted
    // fa/_i handlers. It bypasses pointer interception without forging packets.
    const beforeSpace = sentFishCasts;
    const focusTimeout = actionTimeout(1500, 110);
    if (focusTimeout === null) return false;
    await page.locator(".fish-room .fish-main").focus({ timeout: focusTimeout });
    if (!await readFishInputReadiness()) {
      if (await readFishCastState() === "accepted") return castConfirmed();
      return castFailed("Trò chơi không còn sẵn sàng ném; bỏ qua Space.");
    }
    let down = false;
    try {
      if (actionTimeout(1, 110) === null) return false;
      await page.keyboard.down("Space");
      down = true;
      await delayFish(110);
    } finally {
      if (down) await releaseInput(() => page.keyboard.up("Space"));
    }
    observed = await watchFishCast(beforeSpace);
    if (observed === "accepted") return castConfirmed();
    return castFailed(observed === "no-packet"
      ? "Cả pointerup và Space đều không tạo g:act/cast; kiểm tra tải cảnh, trạng thái quan sát và lớp phủ."
      : "Game không rời idle sau cast (" + observed + "); kiểm tra phản hồi server.");
  };

  return {
    beginFishingTelemetry() {
      if (fishTelemetryActive) return;
      fishTelemetryActive = true;
      page.on("websocket", (socket) => {
        if (!socket.url().includes("/socket.io/")) return;
        fishSocket = socket;
        fishingSales.reset();
        fishBagReceipts = [];
        fishReceiptGeneration++;
        fishSelfId = null;
        fishAwaitingCatch = false;
        fishFight = null;
        fishingTelemetry.reset();
        socket.on("framereceived", (frame) => {
          // Playwright events wrap the wire text/binary bytes in { payload }.
          if (fishSocket === socket) onFishFrame(frame.payload); // passive, no forged packets
        });
        socket.on("framesent", (frame) => {
          if (fishSocket === socket) onFishSentFrame(frame.payload);
        });
        socket.on("close", () => {
          if (fishSocket !== socket) return;
          fishSocket = null;
          fishingSales.reset();
          fishBagReceipts = [];
          fishReceiptGeneration++;
          fishSelfId = null;
          fishAwaitingCatch = false;
          fishFight = null;
          fishingTelemetry.reset();
        });
      });
    },

    /** Continuous trusted mouse holding using 66ms authoritative g:snap frames. */
    async fishingReel(shouldStop = () => false) {
      const blockedByGate = await page.evaluate(() => {
        const el = document.querySelector(".pl-gate, .bt-wrap");
        if (!el || !el.getClientRects().length) return false;
        const css = getComputedStyle(el);
        return css.display !== "none" && css.visibility !== "hidden" &&
          Number(css.opacity || "1") > 0.01;
      }).catch(() => false);
      if (blockedByGate) {
        if (fishFight) fishFight.skipped = "màn chào còn phủ";
        log.debug("fish reel: màn Vào Ngay vẫn phủ trên nút giữ/thả; cần đóng splash trước khi kéo.");
        return;
      }
      // This driver runs on every quest tick. Do not let a reel-only locator
      // auto-wait for 30s during idle/wait/bite and prevent the next hook tick.
      const reelReady = await page.evaluate(() =>
        document.querySelector(".fish-room .fish-main.st-reel") !== null
      ).catch(() => false);
      if (!reelReady || shouldStop()) {
        if (fishFight) fishFight.skipped = reelReady ? "đã nhận lệnh dừng" : "nút chưa ở trạng thái kéo";
        return;
      }
      const button = page.locator(".fish-room .fish-main.st-reel");
      let rect;
      // The phase may end between the immediate DOM check and this lookup.
      try { rect = await button.boundingBox({ timeout: 150 }); }
      catch { if (fishFight) fishFight.skipped = "không đọc được vị trí nút"; return; }
      if (!rect) { if (fishFight) fishFight.skipped = "nút không có hộp hiển thị"; return; }
      let holding = false;
      let lastSwitchAt = 0;
      const started = Date.now();
      let gaugeSamples = 0, holds = 0, maxProgress = 0;
      try {
        await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
        while (Date.now() - started < 120_000 && !shouldStop()) {
          const reelActive = await page.evaluate(() =>
            document.querySelector(".fish-room .fish-main.st-reel") !== null);
          if (!reelActive) break;
          if (fishFight && fishFight.enteredAt === null) fishFight.enteredAt = Date.now();
          const now = Date.now();
          const gauge = fishingTelemetry.current(now);
          if (gauge) { gaugeSamples++; maxProgress = Math.max(maxProgress, gauge.p); }
          const desired = gauge ? chooseFishingHold(gauge, {
            velocity: gauge.velocity, last: holding, now,
            lastSwitchedAt: lastSwitchAt,
            lookaheadSeconds: gauge.lookaheadSeconds
          }) : false;
          if (desired !== holding) {
            if (shouldStop() || actionTimeout(1) === null) break;
            if (desired) { await page.mouse.down(); holds++; }
            else await page.mouse.up();
            holding = desired;
            lastSwitchAt = now;
          }
          await new Promise((resolve) => setTimeout(resolve, 65));
        }
      } catch (err) {
        if (fishFight && fishFight.enteredAt === null) fishFight.skipped = "lỗi chuẩn bị thao tác kéo";
        log.debug("fish reel: " + squashCallLog(err instanceof Error ? err.message : String(err)));
      } finally {
        if (holding) await releaseInput(() => page.mouse.up());
        const finalGauge = fishingTelemetry.current(Date.now());
        if (finalGauge) maxProgress = Math.max(maxProgress, finalGauge.p);
        log.debug(`Câu Cá: kết thúc kéo; ${gaugeSamples} mẫu hợp lệ, ${holds} lần giữ, tiến độ tối đa ${Math.round(maxProgress * 100)}%.`);
      }
    },

    page,
    page,
    resetQuestPage,

    /**
     * Nghỉ bao lâu sau mỗi cú bấm trong lượt quét theo nhãn — lấy từ chính nhịp người dùng
     * đã đặt, chặn hai đầu để không bao giờ ngắn tới mức đua với popup, cũng không dài tới
     * mức một bảng nhiệm vụ mất cả phút.
     */
    postClickWaitMs: Math.min(4000, Math.max(800, Math.round((minDelay + maxDelay) / 2))),

    /** Ghép đường dẫn tương đối của quest lên tên miền game. */
    resolveUrl(pathOrUrl) {
      const value = String(pathOrUrl ?? "/");
      if (/^https?:\/\//i.test(value)) return value;
      return new URL(value, options.baseUrl).toString();
    },

    /**
     * Điều hướng — và khi đã đứng sẵn ở đúng URL thì RELOAD CỨNG, không bỏ qua.
     *
     * Site làm hết hạn một trang ngồi không quá lâu: DOM vẫn dựng, trông vẫn bình thường,
     * nhưng click thôi không ăn nữa và chẳng có dấu hiệu nào nói vậy. Giữa hai chu kỳ trình
     * duyệt đậu hàng phút tới hàng giờ, rất thường là đúng trên URL mà lượt sau cần. Nên
     * "đang ở đúng trang rồi" chính xác là trường hợp KHÔNG được phép bỏ qua tải lại.
     */
    async navigate(url) {
      if (actionTimeout(1) === null) return { ok: false, error: "Ngoài khung giờ của Tông Môn." };
      try {
        if (sameUrl(page.url(), url)) {
          await page.reload({ waitUntil: "domcontentloaded", timeout: pageTimeoutMs });
          return { ok: true, url: page.url() };
        }

        // Cố ý KHÔNG chờ mạng rảnh sau đó. Site này không bao giờ rảnh: nó long-poll tin
        // nhắn và giữ một socket mở, nên cái chờ ấy hết hạn nguyên vẹn ở MỌI lần điều
        // hướng. Mọi script quest đều tự mở đầu bằng việc chờ đúng phần tử nó cần.
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: pageTimeoutMs });
        // Trả về nơi THẬT SỰ dừng chân, không phải nơi định đến: site đổi TLD định kỳ và
        // tên miền cũ 301 sang tên miền mới, nên hai giá trị này có ngày khác nhau — và
        // ngày ấy, khoảng cách giữa chúng là toàn bộ lời giải thích.
        return { ok: true, url: page.url() };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
      }
    },

    /**
     * Chạy một hàm (hoặc một chuỗi mã nguồn) trong trang. Trả về undefined khi hỏng — người
     * gọi phân biệt bằng giá trị, không bằng try/catch.
     *
     * Chuỗi được bọc lại trước khi chạy, và đó KHÔNG phải chuyện thẩm mỹ. Mọi script trong
     * hồ sơ quest đều viết dạng `() => {...}`, vì bản .NET của Playwright tự nhận ra một hàm
     * và GỌI nó. Bản JavaScript thì không: `page.evaluate("() => 'x'")` đánh giá biểu thức
     * ra một function rồi cố serialize nó về, và trả `undefined`. Để nguyên thì mọi bước
     * `evaluateJavaScript` im lặng trả về undefined — nghĩa là toàn bộ tường thuật Mê Cung,
     * mọi quyết định trục xuất, mọi lần đọc bảng điểm đều mất tiếng mà không có một dòng lỗi
     * nào. Bọc rồi kiểm `typeof` phục hồi đúng ngữ nghĩa bản desktop, và vẫn để nguyên
     * những script viết dạng biểu thức thuần.
     */
    async evaluate(fnOrSource, arg, guardDelayedActions = false) {
      const dispatchedAt = Date.now();
      const remaining = actionTimeout(Infinity);
      if (remaining === null) return undefined;
      try {
        if (typeof fnOrSource === "string") {
          const queue = fishBagReceipts;
          const receipts = queue.slice();
          const delivery = fishTelemetryActive
            ? `if (window.__jvzFishReceiptGeneration !== ${fishReceiptGeneration}) {
                window.__jvzFishReceiptGeneration = ${fishReceiptGeneration};
                window.__jvzFishReceipts = [];
                if (window.__jvzFish) {
                  delete window.__jvzFish.saleAllowance;
                  window.__jvzFish.bagRequest = null;
                  window.__jvzFish.bagWork = null;
                  window.__jvzFish.bagChecked = false;
                  window.__jvzFish.bagRefreshRequired = true;
                }
              }
              window.__jvzFishReceipts = (window.__jvzFishReceipts || []).concat(${JSON.stringify(receipts)}).slice(-32);`
            : "";
          // Apply the deadline in the renderer as well, including delayed callbacks scheduled by a quest.
          const cutoff = dispatchedAt + remaining;
          const scheduled = Number.isFinite(cutoff) ? `if (Date.now() >= ${cutoff}) return;` : "";
          const timers = guardDelayedActions && Number.isFinite(cutoff)
            ? `const setTimeout = (fn, ms, ...args) => globalThis.setTimeout(() => {
                 if (Date.now() < ${cutoff}) fn(...args);
               }, ms);`
            : "";
          const source = `(() => { ${scheduled} ${timers} ${delivery} const v = (${fnOrSource}); return typeof v === "function" ? v() : v; })()`;
          const result = await page.evaluate(source);
          queue.splice(0, receipts.length);
          if (fishTelemetryActive && typeof result === "string" && result.startsWith(FISHING_ENTRY_WARNING)) {
            // Never delay a quest tick or send this local observation to its journal.
            try {
              void Promise.resolve((options.fishingEntryDiagnostic ?? captureLocalFishingEntry)(page)).catch(() => {});
            } catch { /* Optional diagnostics cannot change the quest result. */ }
          }
          return result;
        }

        return arg === undefined
          ? await page.evaluate(fnOrSource)
          : await page.evaluate(fnOrSource, arg);
      } catch (err) {
        log.debug(`Evaluate hỏng: ${squashCallLog(err instanceof Error ? err.message : String(err))}`);
        return undefined;
      }
    },

    async waitForSelector(selector, timeoutMs) {
      if (!selector || !selector.trim()) return false;
      if (actionTimeout(1) === null) return false;
      try {
        await page.waitForSelector(selector, { timeout: timeoutMs, state: "visible" });
        return true;
      } catch {
        return false;
      }
    },

    /**
     * @param force Bỏ qua chờ actionability của Playwright và bấm vào hộp hiện tại của phần
     * tử. Dành cho control mà site ĐANG ANIMATE: nút BẮT ĐẦU của Mê Cung đập dưới lớp
     * ready-glow, hộp bao của nó không đứng yên nổi hai khung hình liên tiếp, và mọi cú
     * click thường đều chết vì "waiting for element to be visible, enabled and stable" —
     * trên đúng cái nút mà chính quest vừa dò thấy sẵn sàng. Chỉ dùng cho bước nào có guard
     * kiểm lại được những gì bị bỏ qua.
     */
    async click(selector, timeoutMs, force = false, pressMs = 0) {
      if (!selector || !selector.trim()) return false;
      const delay = Math.max(0, Math.min(1000, pressMs));
      try {
        if (selector.includes(".fish-main.st-idle.jvz-fish-press")) {
          if (actionTimeout(1, delay) === null) return false;
          try { return await trustedFishCast(pressMs); }
          catch (err) {
            return castFailed("Lỗi gửi thao tác thật: " +
              squashCallLog(err instanceof Error ? err.message : String(err)));
          }
        }
        return await guardedClick(
          (options) => page.click(selector, { ...options, force, delay }),
          timeoutMs,
          delay,
        );
      } catch (err) {
        if (selector.trim() === FISHING_HOOK_SELECTOR) {
          await diagnoseFishingHookFailure(page, err, log);
          return false;
        }
        log.debug(`Click '${selector}' hỏng — ${squashCallLog(err instanceof Error ? err.message : String(err))}`);
        return false;
      }
    },

    async clickByText(text, timeoutMs) {
      if (!text || !text.trim()) return false;
      try {
        return await guardedClick(
          (options) => page.getByText(text, { exact: false }).first().click(options),
          timeoutMs,
        );
      } catch {
        return false;
      }
    },

    /**
     * Bấm đáp án trắc nghiệm qua ĐƯỜNG NHẬP LIỆU THẬT, không bao giờ bằng `el.click()` trong
     * trang: trang đố dùng `isTrusted` để lọc, nên click tổng hợp bị bỏ qua thẳng thừng —
     * nhật ký 01/08 00:03 là sáu đáp án giải đúng, bấm vào trang, không cú nào được ghi
     * nhận, và cùng một câu hỏi phục vụ lại mãi.
     *
     * `preferredIndex` chỉ là gợi ý: site xáo thứ tự giữa các câu, nên TEXT mới là thứ
     * quyết định. Gợi ý chỉ giúp khỏi phải đọc hết đáp án trên đường thường gặp.
     */
    async clickOptionByText(optionsSelector, expectedText, preferredIndex, timeoutMs) {
      if (!optionsSelector?.trim() || !expectedText?.trim()) return false;

      try {
        const wanted = foldText(expectedText);
        const options = page.locator(optionsSelector);
        const count = await options.count();

        const readOption = async (index) => {
          try {
            const option = options.nth(index);
            const text = option.locator(".vd-opt__text");
            if (await text.count()) return await text.first().innerText({ timeout: 2000 });
            return await option.innerText({ timeout: 2000 });
          } catch {
            return null;
          }
        };

        let target = -1;
        if (preferredIndex >= 0 && preferredIndex < count &&
            foldText(await readOption(preferredIndex)) === wanted) {
          target = preferredIndex;
        }

        for (let i = 0; target < 0 && i < count; i++) {
          if (foldText(await readOption(i)) === wanted) target = i;
        }

        if (target < 0) return false;

        return await guardedClick((clickOptions) => options.nth(target).click(clickOptions), timeoutMs);
      } catch {
        return false;
      }
    },

    async getText(selector) {
      if (!selector || !selector.trim()) return null;
      try {
        return await page.locator(selector).first().innerText({ timeout: 5000 });
      } catch {
        return null;
      }
    },

    /** Nhịp nghỉ giữa hai thao tác, để lượt chạy không có nhịp của một cái máy. */
    async humanDelay() {
      const ms = minDelay + Math.floor(Math.random() * (maxDelay - minDelay));
      await new Promise((r) => setTimeout(r, ms));
    },

    /** Dùng lại parser cooldown cho bước đọc đồng hồ. */
    parseCooldownSeconds,
  };
}
