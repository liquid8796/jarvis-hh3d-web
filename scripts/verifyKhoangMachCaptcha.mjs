import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { tryVerifyMineEntry } from "../src/lib/quest-engine/khoangMachVerification.mjs";
import { createQuestEngine } from "../src/lib/quest-engine/engine.mjs";
import { createSession } from "../src/lib/quest-engine/session.mjs";

const executablePath = [process.env.JARVIS_SMOKE_BROWSER_PATH, chromium.executablePath(), "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(p => p && existsSync(p));
assert.ok(executablePath, "Local Chromium missing");
const browser = await chromium.launch({ executablePath, headless: true });
try {
  const page = await browser.newPage();
  await page.route("**/*", route => route.abort());
  const fixture = async (data, expected = [], mode = "success") => {
    await page.setContent(`<div id="kmxm"><p class="kmxm-sub">Chọn 2 ký tự giống nhau</p><div class="kmxm-pic is-play" style="width:360px;border:3px solid transparent;padding:5px"><img style="width:360px;display:block;pointer-events:none"/><div class="kmxm-mks"></div></div><button class="kmxm-ok" disabled>Xác nhận</button></div>`);
    await page.evaluate(async ({ data, expected, mode }) => {
      const img = document.querySelector("img");
      img.src = data; await img.decode();
      window.clicks = []; window.submissions = 0;
      document.querySelector(".kmxm-pic").onclick = event => {
        if (!event.isTrusted) throw new Error("Untrusted input");
        const box = img.getBoundingClientRect();
        window.clicks.push({ x: (event.clientX - box.x) / box.width, y: (event.clientY - box.y) / box.height });
        if (mode === "changed") { img.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='720' height='690'/>"; return; }
        const marker = document.createElement("span"); marker.className = "kmxm-mk"; document.querySelector(".kmxm-mks").append(marker);
        setTimeout(() => { document.querySelector("button").disabled = window.clicks.length !== 2; }, 200);
      };
      document.querySelector("button").onclick = event => {
        if (!event.isTrusted) throw new Error("Untrusted confirmation");
        window.submissions++;
        const remaining = [...expected];
        for (const point of window.clicks) {
          const i = remaining.findIndex(e => Math.hypot(e.x - point.x, e.y - point.y) < 0.1);
          if (i >= 0) remaining.splice(i, 1);
        }
        if (remaining.length === 0 && mode === "success") document.querySelector("#kmxm").style.display = "none";
      };
    }, { data, expected, mode });
  };
  const synth = async (characters, variant = 0) => page.evaluate(({ characters, variant }) => {
    const canvas = document.createElement("canvas"); canvas.width = 720; canvas.height = 690;
    const c = canvas.getContext("2d");
    c.fillStyle = "#182326"; c.fillRect(0, 0, 720, 690);
    // Soft colored background and contrasting independently rotated glyphs.
    for (let i = 0; i < 18; i++) {
      const gradient = c.createRadialGradient(i * 83 % 720, i * 137 % 690, 0, i * 83 % 720, i * 137 % 690, 65);
      gradient.addColorStop(0, `hsla(${i * 43},25%,45%,.3)`); gradient.addColorStop(1, "transparent"); c.fillStyle = gradient; c.fillRect(0, 0, 720, 690);
    }
    const points = [], cells = [0, 1, 2, 3, 5, 6, 7, 8];
    characters.forEach((char, i) => {
      const cell = cells[i], x = cell % 3 * 240 + 120, y = Math.floor(cell / 3) * 230 + 115;
      points.push({ x: x / 720, y: y / 690 });
      c.save(); c.translate(x, y); c.rotate(((i * 11 + variant * 7) % 39 - 19) * Math.PI / 180);
      c.font = `bold ${112 + i % 3 * 7}px ${i % 2 ? "Georgia" : "Arial"}`; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillStyle = `hsl(${(i * 47 + variant * 61) % 360},80%,65%)`; c.fillText(char, 0, 0); c.restore();
    });
    return { data: canvas.toDataURL(), points };
  }, { characters, variant });

  const cases = ["AERTMXQE", "7BTHK9KT", "C8DFW8YJ", "ZPN4R6P2"];
  let matches = 0;
  let capturedPayload = null;
  for (const [variant, letters] of cases.entries()) {
    const { data, points } = await synth([...letters], variant);
    const duplicate = [...letters].find((c, i) => letters.indexOf(c) !== i);
    const expected = [...letters].flatMap((c, i) => c === duplicate ? [points[i]] : []);
    // The second case intentionally has TWO duplicate pairs: it must abstain.
    await fixture(data, expected);
    const provider = async payload => {
      capturedPayload = payload;
      return variant === 1
      ? { status: "uncertain", points: [] }
      : { status: "match", points: expected };
    };
    const result = await tryVerifyMineEntry(page, provider);
    if (variant === 1) assert.equal(result, "uncertain", "Provider uncertainty must not submit");
    else {
      matches++;
      assert.equal(result, "submitted");
      assert.equal(await page.locator("#kmxm").isVisible(), false, `Wrong pair for ${letters}`);
      assert.equal(await page.evaluate(() => window.submissions), 1);
    }
  }
  assert.ok(matches >= 2, "Expected at least two provider matches");
  assert.match(capturedPayload?.ascii ?? "", /cell 0\n/);
  const blank = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 720; c.height = 690; return c.toDataURL(); });
  await fixture(blank);
  assert.equal(await tryVerifyMineEntry(page, async () => ({ status: "uncertain", points: [] })), "uncertain");
  assert.deepEqual(await page.evaluate(() => [window.clicks.length, window.submissions]), [0, 0]);

  const recordingIndex = process.argv.indexOf("--recording");
  if (recordingIndex >= 0) {
    const recording = process.argv[recordingIndex + 1];
    const html = readFileSync(join(recording, "dom", "06-click.html"), "utf8");
    const dialog = html.slice(html.indexOf('id="kmxm"'));
    const data = dialog.match(/src="(data:image\/[^"\s]+)"/)?.[1];
    const points = [...dialog.matchAll(/class="kmxm-mk" style="left:([\d.]+)%;top:([\d.]+)%"/g)].map(m => ({ x: +m[1] / 100, y: +m[2] / 100 }));
    assert.ok(data && points.length === 2, "Recorded challenge image and two manual markers required");
    for (const width of [720, 512]) {
      const resized = await page.evaluate(async ({ data, width }) => {
        const img = new Image(); img.src = data; await img.decode();
        const c = document.createElement("canvas"); c.width = width; c.height = Math.round(img.height * width / img.width);
        const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL();
      }, { data, width });
      await fixture(resized, points);
      assert.equal(await tryVerifyMineEntry(page, async () => ({ status: "match", points })), "submitted", `Recorded image ${width}`);
      assert.equal(await page.locator("#kmxm").isVisible(), false, "Native clicks must match recorded manual points");
    }
    const profile = JSON.parse(readFileSync(new URL("../src/lib/quest-engine/profile.json", import.meta.url), "utf8"));
    const log = { info() {}, warning() {}, debug() {} };
    for (const quest of profile.quests.filter(q => ["khoang-mach", "khoang-mach-thuong"].includes(q.id))) {
      await fixture(data, points);
      await page.evaluate(() => document.body.classList.add("jvz-km-move"));
      const step = quest.steps.find(s => s.action === "verifyMineEntry");
      assert.ok(step, "Both profiles must invoke native verification");
      const session = createSession(page, { baseUrl: "http://127.0.0.1", log, minActionDelayMs: 0, maxActionDelayMs: 1 });
      const result = await createQuestEngine({ log, solveKhoangMachCaptcha: async () => ({ status: "match", points }) }).run(session, profile, { ...quest, steps: [{ ...step, timeoutMs: 3000 }] });
      assert.equal(result.outcome, "completed");
      assert.equal(await page.locator("#kmxm").isVisible(), false);
      assert.equal(await page.evaluate(() => window.submissions), 1, "One native submit through each actual profile");
    }
    await fixture(data, points, "changed");
    assert.equal(await tryVerifyMineEntry(page, async () => ({ status: "match", points })), "changed");
    assert.deepEqual(await page.evaluate(() => [window.clicks.length, window.submissions]), [1, 0]);
    await fixture(data, points);
    await page.locator(".kmxm-mks").evaluate(e => e.innerHTML = '<span class="kmxm-mk"></span>');
    assert.equal(await tryVerifyMineEntry(page, async () => ({ status: "match", points })), "unavailable", "Do not disturb a manual selection");
    console.log("PASS: recorded image at native/resized dimensions, trusted input, image refresh and manual-selection guards");
  }
  console.log(`PASS: ${matches} synthetic pairs, ambiguous pairs and blank-image fallback (all requests blocked)`);
} finally { await browser.close(); }
