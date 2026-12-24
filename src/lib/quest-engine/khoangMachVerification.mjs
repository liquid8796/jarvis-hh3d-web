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
    const captchaPayload = await page.evaluate(() => {
      const image = document.querySelector("#kmxm .kmxm-pic.is-play > img");
      if (!image || !image.complete || !image.naturalWidth) return null;
      const source = image.currentSrc || image.src;
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      if (!context) return { imageDataUrl: source, ascii: null };
      try {
        context.drawImage(image, 0, 0);
      } catch { return { imageDataUrl: source, ascii: null }; }

      const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
      const hsv = (r, g, b) => {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
        let hue = delta ? max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4 : 0;
        return [((hue * 60) + 360) % 360, max ? delta / max : 0, max];
      };
      const cells = [0, 1, 2, 3, 5, 6, 7, 8];
      const ascii = [];
      let complete = true;
      for (const cell of cells) {
        const col = cell % 3, row = Math.floor(cell / 3);
        const x0 = Math.floor(col * width / 3) + 6, y0 = Math.floor(row * height / 3) + 6;
        const x1 = Math.floor((col + 1) * width / 3) - 6, y1 = Math.floor((row + 1) * height / 3) - 6;
        const bins = new Float64Array(36), pixels = [];
        for (let y = y0 + 5; y < y1 - 5; y++) for (let x = x0 + 5; x < x1 - 5; x++) {
          const i = (y * width + x) * 4, [hue, saturation, value] = hsv(data[i], data[i + 1], data[i + 2]);
          if (saturation < .3 || value < .42) continue;
          let contrast = 0;
          for (const [dx, dy] of [[-5, 0], [5, 0], [0, -5], [0, 5]]) {
            const j = ((y + dy) * width + x + dx) * 4;
            contrast += Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]);
          }
          contrast /= 12;
          bins[Math.floor(hue / 10)] += Math.max(0, contrast - 8) * saturation;
          pixels.push([x, y, hue, saturation, value]);
        }
        let hue = 0, best = 0;
        for (let i = 0; i < 36; i++) {
          const score = bins[(i + 35) % 36] + bins[i] + bins[(i + 1) % 36];
          if (score > best) { best = score; hue = i * 10 + 5; }
        }
        const mask = new Uint8Array(width * height);
        for (const [x, y, h, saturation, value] of pixels) {
          const distance = Math.abs(h - hue);
          if (Math.min(distance, 360 - distance) < 27 && saturation > .32 && value > .48) mask[y * width + x] = 1;
        }
        const components = [];
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          const at = y * width + x;
          if (!mask[at]) continue;
          mask[at] = 0;
          const points = [[x, y]];
          for (let k = 0; k < points.length; k++) {
            const [px, py] = points[k];
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              const nx = px + dx, ny = py + dy, j = ny * width + nx;
              if (nx >= x0 && nx < x1 && ny >= y0 && ny < y1 && mask[j]) { mask[j] = 0; points.push([nx, ny]); }
            }
          }
          if (points.length > 100) components.push(points);
        }
        components.sort((a, b) => b.length - a.length);
        const points = components[0];
        if (!points) { complete = false; ascii.push(`cell ${cell}: ?`); continue; }
        const shapeMask = new Uint8Array(width * height);
        for (const [px, py] of points) shapeMask[py * width + px] = 1;
        const minX = Math.min(...points.map(p => p[0])), maxX = Math.max(...points.map(p => p[0]));
        const minY = Math.min(...points.map(p => p[1])), maxY = Math.max(...points.map(p => p[1]));
        const padX = Math.max(2, Math.round((maxX - minX + 1) * .08));
        const padY = Math.max(2, Math.round((maxY - minY + 1) * .08));
        const left = Math.max(x0, minX - padX), right = Math.min(x1 - 1, maxX + padX);
        const top = Math.max(y0, minY - padY), bottom = Math.min(y1 - 1, maxY + padY);
        const rows = [];
        for (let oy = 0; oy < 16; oy++) {
          let line = "";
          for (let ox = 0; ox < 16; ox++) {
            const sx = Math.floor(left + (ox + .5) * (right - left + 1) / 16);
            const sy = Math.floor(top + (oy + .5) * (bottom - top + 1) / 16);
            line += shapeMask[sy * width + sx] ? "#" : ".";
          }
          rows.push(line);
        }
        ascii.push(`cell ${cell}\n${rows.join("\n")}`);
      }
      return {
        imageDataUrl: /^data:image\/(?:png|jpeg|webp);base64,/i.test(source) ? source : canvas.toDataURL("image/webp", .92),
        ascii: complete ? ascii.join("\n\n") : null,
      };
    });
    if (!captchaPayload?.imageDataUrl || typeof solveCaptcha !== "function") return "unavailable";
    const result = await solveCaptcha(captchaPayload);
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
