import { KHOANG_MACH_TEMPLATE_DATA, solveKhoangMachCaptchaInPage } from "./khoangMachCaptchaSolver.mjs";

const imageSelector = "#kmxm .kmxm-pic.is-play > img";
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

async function isLayerVisible(page) {
  return page.evaluate(() => {
    const layer = document.querySelector("#kmxm");
    return !!layer && layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  });
}

async function currentChallengeState(page) {
  return page.evaluate(() => {
    const layer = document.querySelector("#kmxm");
    const visible = !!layer && layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    if (!visible) return { visible: false, source: "", playable: false, veilSeconds: 0, hintReady: true, markers: 0 };
    const pic = layer.querySelector(".kmxm-pic");
    const playable = !!pic && pic.classList.contains("is-play");
    const img = pic?.querySelector("img");
    const source = img?.currentSrc || img?.src || "";
    const hint = layer.querySelector(".kmxm-hint.is-on");
    const hintReady = !hint || (hint.complete && hint.naturalWidth > 0);
    const veilText = layer.querySelector(".kmxm-veil b")?.textContent?.trim() || "";
    const veilSeconds = /^\d+$/.test(veilText) ? parseInt(veilText, 10) : 0;
    const markers = layer.querySelectorAll(".kmxm-mk").length;
    return {
      visible: true,
      playable: playable && !!img && img.complete && img.naturalWidth > 0 && img.getBoundingClientRect().width > 0,
      source,
      veilSeconds,
      hintReady,
      markers,
    };
  });
}

async function refreshChallengeImage(page, previousSource, timeoutMs) {
  const refreshBtn = page.locator("#kmxm .kmxm-nw");
  if (!await refreshBtn.count() || !await refreshBtn.isVisible() || !await refreshBtn.isEnabled()) return false;
  try {
    await refreshBtn.click({ delay: randInt(45, 95), timeout: Math.min(2000, timeoutMs) });
    await page.waitForFunction(prev => {
      const layer = document.querySelector("#kmxm");
      if (!layer || !layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return true;
      const img = layer.querySelector(".kmxm-pic.is-play > img");
      const src = img?.currentSrc || img?.src || "";
      return !!img && img.complete && img.naturalWidth > 0 && img.getBoundingClientRect().width > 0 && src && src !== prev;
    }, previousSource, { timeout: Math.min(5000, timeoutMs) });
    return true;
  } catch {
    return false;
  }
}

/**
 * Autonomous local solver loop for the Khoang Mach #kmxm dialog.
 * No LLM provider calls and no manual human wait: solves locally via CV, supports both
 * pair-matching and ordered hint-image challenges, handles opacity transitions, multi-round
 * (`need > 1`) challenges, lock countdowns, and human-paced pointerdown->pointerup timings
 * required by HH3D's km_xm_tap server telemetry check.
 */
export async function tryVerifyMineEntry(page, shouldStop = () => false, options = {}) {
  if (!page || shouldStop()) return "unavailable";
  const maxAttempts = Math.max(1, Number(options.maxAttempts ?? 6));
  const timeoutMs = Math.max(500, Number(options.timeoutMs ?? 45_000));
  const humanDelay = options.humanDelay !== false;
  const onDiagnostic = typeof options.onDiagnostic === "function" ? options.onDiagnostic : null;
  const deadline = Date.now() + timeoutMs;
  let lastStatus = "unavailable";

  const waitBounded = async (ms) => {
    if (!humanDelay || ms <= 0) return;
    const clamped = Math.min(ms, Math.max(0, deadline - Date.now()));
    if (clamped > 0) await sleep(clamped);
  };

  try {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (shouldStop()) return "stopped";
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;

      const preState = await currentChallengeState(page);
      if (!preState.visible) return attempt === 0 ? "hidden" : "verified";

      // If HH3D shows a lock countdown (.kmxm-veil b = e.g. 15s), wait it out within budget.
      const readyWaitBudget = preState.veilSeconds > 0
        ? Math.min(remaining, (preState.veilSeconds + 6) * 1000)
        : Math.min(remaining, 7000);

      try {
        await page.waitForFunction(() => {
          const layer = document.querySelector("#kmxm");
          if (!layer || !layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return true;
          const img = layer.querySelector(".kmxm-pic.is-play > img");
          if (!img || !img.complete || img.naturalWidth <= 0 || img.getBoundingClientRect().width <= 0) return false;
          const hint = layer.querySelector(".kmxm-hint.is-on");
          if (hint && (!hint.complete || hint.naturalWidth <= 0)) return false;
          return true;
        }, null, { timeout: Math.max(300, readyWaitBudget) });
      } catch {
        onDiagnostic?.(`captcha: timeout waiting for playable image (attempt ${attempt + 1}/${maxAttempts}, veil=${preState.veilSeconds}s)`);
        return lastStatus;
      }

      if (shouldStop()) return "stopped";
      const playableAt = Date.now();
      const state = await currentChallengeState(page);
      if (!state.visible) return attempt === 0 ? "hidden" : "verified";
      const imageSource = state.source;
      if (!imageSource) return "unavailable";

      if (state.markers > 0) {
        if (attempt + 1 < maxAttempts && deadline - Date.now() > 2500) {
          const refreshed = await refreshChallengeImage(page, imageSource, deadline - Date.now());
          if (refreshed) continue;
        }
        return "unavailable";
      }

      const result = await page.evaluate(solveKhoangMachCaptchaInPage, KHOANG_MACH_TEMPLATE_DATA);
      if (shouldStop()) return "stopped";
      if (result?.status !== "match") {
        lastStatus = result?.status || "unavailable";
        onDiagnostic?.(`captcha: solver status=${lastStatus} reason=${result?.reason ?? "unknown"} (attempt ${attempt + 1}/${maxAttempts})`);
        if (lastStatus === "uncertain" && attempt + 1 < maxAttempts && deadline - Date.now() > 2500) {
          const refreshed = await refreshChallengeImage(page, imageSource, deadline - Date.now());
          if (refreshed) continue;
        }
        return lastStatus;
      }

      const expectedTaps = result.points?.length ?? 0;
      if (expectedTaps < 2 || expectedTaps > 5 || !result.points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1)) {
        return "uncertain";
      }

      // Let the 200ms opacity transition settle and ensure realistic human reaction time before tap 1.
      if (humanDelay) {
        const minFirstTapMs = randInt(800, 1250);
        const alreadyElapsed = Date.now() - playableAt;
        if (alreadyElapsed < minFirstTapMs) await waitBounded(minFirstTapMs - alreadyElapsed);
      }

      const fresh = async count => page.evaluate(({ source, count }) => {
        const layer = document.querySelector("#kmxm");
        if (!layer || !layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
        const image = layer.querySelector(".kmxm-pic.is-play > img");
        return !!image && image.complete && image.naturalWidth > 0
          && (image.currentSrc || image.src) === source
          && layer.querySelectorAll(".kmxm-mk").length === count;
      }, { source: imageSource, count });

      let changedMidClick = false;
      for (let i = 0; i < expectedTaps; i++) {
        if (shouldStop()) return "stopped";
        if (i > 0) await waitBounded(randInt(320, 620));
        if (!await fresh(i)) { changedMidClick = true; break; }
        const image = page.locator(imageSelector);
        const box = await image.boundingBox();
        const picture = page.locator("#kmxm .kmxm-pic.is-play");
        const pictureBox = await picture.boundingBox();
        if (!box || !pictureBox || !await fresh(i)) { changedMidClick = true; break; }
        const jx = humanDelay ? (Math.random() - 0.5) * 0.012 : 0;
        const jy = humanDelay ? (Math.random() - 0.5) * 0.012 : 0;
        const px = Math.min(0.96, Math.max(0.04, result.points[i].x + jx));
        const py = Math.min(0.96, Math.max(0.04, result.points[i].y + jy));
        // HH3D records pointerdown -> pointerup hold duration in t[i][4] and rejects instant 0-1ms clicks.
        const holdDelay = humanDelay ? randInt(68, 132) : 10;
        await picture.click({
          position: {
            x: box.x - pictureBox.x + box.width * px,
            y: box.y - pictureBox.y + box.height * py,
          },
          delay: holdDelay,
          timeout: 2000,
        });
      }
      if (changedMidClick) {
        lastStatus = "changed";
        if (maxAttempts === 1 || attempt + 1 >= maxAttempts) return "changed";
        continue;
      }
      if (shouldStop()) return "stopped";
      if (!await fresh(expectedTaps)) {
        lastStatus = "changed";
        if (maxAttempts === 1 || attempt + 1 >= maxAttempts) return "changed";
        continue;
      }

      await page.waitForFunction(({ source, expectedTaps }) => {
        const layer = document.querySelector("#kmxm");
        if (!layer || !layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return true;
        const image = layer.querySelector(".kmxm-pic.is-play > img");
        const changed = !image || (image.currentSrc || image.src) !== source || layer.querySelectorAll(".kmxm-mk").length !== expectedTaps;
        return changed || !layer.querySelector(".kmxm-ok")?.disabled;
      }, { source: imageSource, expectedTaps }, { timeout: Math.min(2500, Math.max(500, deadline - Date.now())) });

      if (!await isLayerVisible(page)) return "verified";
      const confirm = page.locator("#kmxm .kmxm-ok");
      if (!await confirm.isEnabled() || !await confirm.isVisible()) return "unavailable";
      await waitBounded(randInt(260, 480));
      if (shouldStop()) return "stopped";
      if (!await fresh(expectedTaps)) {
        lastStatus = "changed";
        if (maxAttempts === 1 || attempt + 1 >= maxAttempts) return "changed";
        continue;
      }
      await confirm.click({ delay: humanDelay ? randInt(55, 110) : 10, timeout: 2000 });
      lastStatus = "submitted";

      const waitOutcomeMs = Math.min(5000, Math.max(300, deadline - Date.now()));
      try {
        await page.waitForFunction(prev => {
          const layer = document.querySelector("#kmxm");
          if (!layer || !layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return true;
          const veilNum = layer.querySelector(".kmxm-veil b")?.textContent?.trim() || "";
          if (/^\d+$/.test(veilNum)) return true;
          const img = layer.querySelector(".kmxm-pic.is-play > img");
          const src = img?.currentSrc || img?.src || "";
          return !!img && img.complete && img.naturalWidth > 0 && src && src !== prev;
        }, imageSource, { timeout: waitOutcomeMs });
      } catch {
        return await isLayerVisible(page) ? "submitted" : "verified";
      }

      const after = await currentChallengeState(page);
      if (!after.visible) return "verified";
      if (after.veilSeconds > 0) {
        onDiagnostic?.(`captcha: server requested wait=${after.veilSeconds}s (attempt ${attempt + 1}/${maxAttempts})`);
        continue;
      }
      if (!after.source || after.source === imageSource) return "submitted";
      onDiagnostic?.(`captcha: server served next challenge image (attempt ${attempt + 1}/${maxAttempts})`);
    }

    return await isLayerVisible(page) ? lastStatus : "verified";
  } catch (err) {
    onDiagnostic?.(`captcha: exception ${err?.message ?? err}`);
    return lastStatus;
  }
}
