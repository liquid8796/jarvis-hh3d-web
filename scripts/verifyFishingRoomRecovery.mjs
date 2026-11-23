import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const tickSource = readFileSync(new URL("../src/lib/quest-engine/fishingTick.js", import.meta.url), "utf8")
  .replace("{{castLimit}}", "1");
let browser;
try {
  browser = await chromium.launch({ channel: "chromium" });
} catch (error) {
  if (!/Executable doesn't exist/i.test(String(error))) throw error;
  browser = await chromium.launch({ channel: "chrome" });
}
try {
  const page = await browser.newPage();
  await page.setContent(`
    <div class="sheet" aria-label="Trò chơi">
      <div class="room-item"><small>1/8 người</small><button id="other">Vào</button></div>
    </div>
    <div class="sheet child" aria-label="Câu Cá Tiên Giới">
      <div class="room-item"><div class="meta"><b>Phòng A</b><small>3/10 người</small></div><button id="a">Vào</button></div>
      <div class="room-item"><div class="meta"><b>Phòng B</b><small>5/10 người</small></div><button id="b">Vào</button></div>
    </div>`);
  await page.evaluate(() => {
    let fakeNow = 100000;
    Date.now = () => fakeNow;
    window.advance = (ms) => { fakeNow += ms; };
    window.actions = [];
    for (const id of ["a", "b", "other"]) {
      document.getElementById(id).onclick = () => {
        window.actions.push(id);
        document.body.insertAdjacentHTML("beforeend", '<div class="view room fish-room"><div class="room-top"><button aria-label="Rời phòng">Rời phòng</button></div><button class="fish-main st-load" aria-label="Đang tải hồ, chờ một chút">Đang tải hồ…</button></div>');
        document.querySelector(".room-top button").onclick = () => {
          window.actions.push("leave");
          document.querySelector(".fish-room").remove();
        };
      };
    }
  });
  const tick = () => page.evaluate("(" + tickSource + ")()");
  const actions = () => page.evaluate(() => window.actions);
  await tick();
  assert.deepEqual(await actions(), ["a"], "scope Vào to the fishing sheet");
  await tick();
  assert.equal(await page.locator(".jvz-fish-press").count(), 0);
  await page.evaluate(() => window.advance(21_000));
  await tick();
  await tick();
  assert.deepEqual(await actions(), ["a", "leave", "b"], "retry through a different visible fishing room");
  assert.equal(await page.evaluate(() => window.__jvzFish.casts), 0, "loading is not an accepted cast");
} finally {
  await browser.close();
}
