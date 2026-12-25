import { KHOANG_MACH_TEMPLATE_DATA, solveKhoangMachCaptchaInPage } from "./khoangMachCaptchaSolver.mjs";

const imageSelector = "#kmxm .kmxm-pic.is-play > img";

async function isLayerVisible(page) {
  return page.evaluate(() => {
    const layer = document.querySelector("#kmxm");
    return !!layer && layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  });
}

async function currentImageSource(page) {
  return page.evaluate(() => {
    const img = document.querySelector("#kmxm .kmxm-pic.is-play > img");
    return img?.currentSrc || img?.src || "";
  });
}

async function refreshChallengeImage(page, previousSource, timeoutMs) {
  const refreshBtn = page.locator("#kmxm .kmxm-nw");
  if (!await refreshBtn.count() || !await refreshBtn.isVisible() || !await refreshBtn.isEnabled()) return false;
  try {
    await refreshBtn.click({ timeout: Math.min(2000, timeoutMs) });
    await page.waitForFunction(prev => {
      const layer = document.querySelector("#kmxm");
      if (!layer || !layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return true;
      const img = layer.querySelector(".kmxm-pic.is-play > img");
      const src = img?.currentSrc || img?.src || "";
      return !!img && img.complete && img.naturalWidth > 0 && src && src !== prev;
    }, previousSource, { timeout: Math.min(4000, timeoutMs) });
    return true;
  } catch {
    return false;
  }
}

/**
 * Autonomous local solver loop for the Khoang Mach #kmxm dialog.
 * No LLM provider calls and no manual human wait: solves locally via CV, clicks both glyphs
 * and submits with real trusted clicks, retrying automatically on refresh or low confidence.
 */
export async function tryVerifyMineEntry(page, shouldStop = () => false, options = {}) {
  if (!page || shouldStop()) return "unavailable";
  const maxAttempts = Math.max(1, Number(options.maxAttempts ?? 4));
  const timeoutMs = Math.max(500, Number(options.timeoutMs ?? 20_000));
  const deadline = Date.now() + timeoutMs;
  let lastStatus = "unavailable";

  try {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (shouldStop()) return "stopped";
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;

      try {
        await page.waitForFunction(() => {
          const layer = document.querySelector("#kmxm");
          if (!layer || !layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return true;
          const img = layer.querySelector(".kmxm-pic.is-play > img");
          return !!img && img.complete && img.naturalWidth > 0;
        }, null, { timeout: Math.min(5000, remaining) });
      } catch {
        return lastStatus;
      }

      if (shouldStop()) return "stopped";
      if (!await isLayerVisible(page)) return attempt === 0 ? "hidden" : "verified";

      const imageSource = await currentImageSource(page);
      if (!imageSource) return "unavailable";

      if (await page.locator("#kmxm .kmxm-mk").count()) {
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
        if (lastStatus === "uncertain" && attempt + 1 < maxAttempts && deadline - Date.now() > 2500) {
          const refreshed = await refreshChallengeImage(page, imageSource, deadline - Date.now());
          if (refreshed) continue;
        }
        return lastStatus;
      }
      if (result.points?.length !== 2 || !result.points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1)) {
        return "uncertain";
      }

      const fresh = async count => page.evaluate(({ source, count }) => {
        const layer = document.querySelector("#kmxm");
        const image = layer?.querySelector(".kmxm-pic.is-play > img");
        return !!image && image.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
          && (image.currentSrc || image.src) === source && layer.querySelectorAll(".kmxm-mk").length === count;
      }, { source: imageSource, count });

      let changedMidClick = false;
      for (let i = 0; i < 2; i++) {
        if (shouldStop()) return "stopped";
        if (!await fresh(i)) { changedMidClick = true; break; }
        const image = page.locator(imageSelector);
        const box = await image.boundingBox();
        const picture = page.locator("#kmxm .kmxm-pic.is-play");
        const pictureBox = await picture.boundingBox();
        if (!box || !pictureBox || !await fresh(i)) { changedMidClick = true; break; }
        await picture.click({
          position: {
            x: box.x - pictureBox.x + box.width * result.points[i].x,
            y: box.y - pictureBox.y + box.height * result.points[i].y,
          },
          timeout: 2000,
        });
      }
      if (changedMidClick) {
        lastStatus = "changed";
        if (maxAttempts === 1 || attempt + 1 >= maxAttempts) return "changed";
        continue;
      }
      if (shouldStop()) return "stopped";
      if (!await fresh(2)) {
        lastStatus = "changed";
        if (maxAttempts === 1 || attempt + 1 >= maxAttempts) return "changed";
        continue;
      }

      await page.waitForFunction(source => {
        const layer = document.querySelector("#kmxm");
        if (!layer || !layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return true;
        const image = layer.querySelector(".kmxm-pic.is-play > img");
        const changed = !image || (image.currentSrc || image.src) !== source || layer.querySelectorAll(".kmxm-mk").length !== 2;
        return changed || !layer.querySelector(".kmxm-ok")?.disabled;
      }, imageSource, { timeout: Math.min(2500, Math.max(500, deadline - Date.now())) });

      if (!await isLayerVisible(page)) return "verified";
      const confirm = page.locator("#kmxm .kmxm-ok");
      if (!await confirm.isEnabled() || !await confirm.isVisible()) return "unavailable";
      if (shouldStop()) return "stopped";
      if (!await fresh(2)) {
        lastStatus = "changed";
        if (maxAttempts === 1 || attempt + 1 >= maxAttempts) return "changed";
        continue;
      }
      await confirm.click({ timeout: 2000 });
      lastStatus = "submitted";

      const waitOutcomeMs = Math.min(4000, Math.max(300, deadline - Date.now()));
      try {
        await page.waitForFunction(prev => {
          const layer = document.querySelector("#kmxm");
          if (!layer || !layer.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return true;
          const img = layer.querySelector(".kmxm-pic.is-play > img");
          const src = img?.currentSrc || img?.src || "";
          return !!img && img.complete && img.naturalWidth > 0 && src && src !== prev;
        }, imageSource, { timeout: waitOutcomeMs });
      } catch {
        return await isLayerVisible(page) ? "submitted" : "verified";
      }

      if (!await isLayerVisible(page)) return "verified";
      const nextSource = await currentImageSource(page);
      if (!nextSource || nextSource === imageSource) return "submitted";
    }

    return await isLayerVisible(page) ? lastStatus : "verified";
  } catch {
    return lastStatus;
  }
}
