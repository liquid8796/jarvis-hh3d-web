const imageSelector = "#kmxm .kmxm-pic.is-play > img";

/** One provider-assisted visual attempt. The caller owns the bounded manual wait and admission check. */
export async function tryVerifyMineEntry(page, solveCaptcha, shouldStop = () => false) {
  if (!page || shouldStop()) return "unavailable";
  try {
    await page.waitForFunction(() => {
      const img = document.querySelector("#kmxm .kmxm-pic.is-play > img");
      return !document.querySelector("#kmxm")?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) || (img?.complete && img.naturalWidth > 0);
    }, null, { timeout: 5000 });
    if (shouldStop()) return "stopped";
    if (await page.locator("#kmxm .kmxm-mk").count()) return "unavailable";
    const imageSource = await page.evaluate(() => document.querySelector("#kmxm .kmxm-pic.is-play > img")?.currentSrc || document.querySelector("#kmxm .kmxm-pic.is-play > img")?.src || "");
    const imageDataUrl = await page.evaluate(() => {
      const image = document.querySelector("#kmxm .kmxm-pic.is-play > img");
      if (!image || !image.complete || !image.naturalWidth) return null;
      const source = image.currentSrc || image.src;
      if (/^data:image\/(?:png|jpeg|webp);base64,/i.test(source)) return source;
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) return null;
      try {
        context.drawImage(image, 0, 0);
        return canvas.toDataURL("image/webp", 0.92);
      } catch { return null; }
    });
    if (!imageDataUrl || typeof solveCaptcha !== "function") return "unavailable";
    const result = await solveCaptcha(imageDataUrl);
    if (result?.status !== "match") return result?.status || "unavailable";
    if (result.points?.length !== 2 || !result.points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1)) return "uncertain";
    const fresh = async count => page.evaluate(({ source, count }) => {
      const layer = document.querySelector("#kmxm");
      const image = layer?.querySelector(".kmxm-pic.is-play > img");
      return !!image && image.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
        && (image.currentSrc || image.src) === source && layer.querySelectorAll(".kmxm-mk").length === count;
    }, { source: imageSource, count });
    for (let i = 0; i < 2; i++) {
      if (shouldStop()) return "stopped";
      if (!await fresh(i)) return "changed";
      const image = page.locator(imageSelector);
      const box = await image.boundingBox();
      const picture = page.locator("#kmxm .kmxm-pic.is-play");
      const pictureBox = await picture.boundingBox();
      if (!box || !pictureBox || !await fresh(i)) return "changed";
      await picture.click({ position: { x: box.x - pictureBox.x + box.width * result.points[i].x, y: box.y - pictureBox.y + box.height * result.points[i].y }, timeout: 2000 });
    }
    if (shouldStop()) return "stopped";
    if (!await fresh(2)) return "changed";
    await page.waitForFunction(source => {
      const layer = document.querySelector("#kmxm"), image = layer?.querySelector(".kmxm-pic.is-play > img");
      const changed = !image || (image.currentSrc || image.src) !== source || layer.querySelectorAll(".kmxm-mk").length !== 2;
      return changed || !layer.querySelector(".kmxm-ok")?.disabled;
    }, imageSource, { timeout: 2000 });
    const confirm = page.locator("#kmxm .kmxm-ok");
    if (!await confirm.isEnabled() || !await confirm.isVisible()) return "unavailable";
    if (shouldStop() || !await fresh(2)) return "changed";
    await confirm.click({ timeout: 2000 });
    return "submitted";
  } catch { return "unavailable"; }
}
