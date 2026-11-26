#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { tickWithBagInput } from "./fishingBagInputFixture.mjs";

const source = readFileSync(new URL("../src/lib/quest-engine/fishingTick.js", import.meta.url), "utf8")
  .replace("{{sellBelow}}", "4").replace("{{castLimit}}", "1");
let browser;
try {
  browser = await chromium.launch({ headless: true, channel: "chromium" });
} catch (error) {
  if (!/Executable doesn't exist/i.test(String(error))) throw error;
  // Developer PCs can have Chrome while Playwright's Chromium cache is empty.
  browser = await chromium.launch({ headless: true, channel: "chrome" });
}
try {
  const page = await browser.newPage();
  await page.setContent(`<div class="view fish-room">
      <div class="room-top"><button aria-label="Rời phòng" id="leave">Rời phòng</button></div>
      <button class="fish-quick-bag"><i class="fish-badge">2/30</i></button>
      <button class="fish-main st-idle">Ném câu</button>
    </div><div class="sheet"><div class="sheet-head"><button aria-label="Đóng">Đóng</button></div>
      <div class="fish-bag">
        <div class="fish-bag-auto"><button class="notif-toggle on" aria-checked="true">Tự bán</button></div>
        <div class="fish-bag-grid">
          <button class="fish-bag-item fish-card on" id="rare">Cá tiên +20</button>
          <button class="fish-bag-item fish-card" id="weak">Cá thường +4</button>
        </div>
        <div class="fish-bag-bar"><button class="btn small jade">Bán 1 con</button></div>
      </div>
    </div>`);
  await page.evaluate(() => {
    window.clicks = { sold: 0, cast: 0, left: 0 };
    const byId = (id) => document.getElementById(id);
    for (const id of ["rare", "weak"])
      byId(id).addEventListener("click", () => byId(id).classList.toggle("on"));
    document.querySelector(".fish-bag-bar button").addEventListener("click", () => {
      window.clicks.sold++;
      document.getElementById("weak").remove();
    });
    document.querySelector(".sheet-head button").addEventListener("click", () => {
      document.querySelector(".sheet").remove();
    });
    // The real game toggle updates its local state synchronously.
    const auto = document.querySelector(".notif-toggle");
    auto.addEventListener("click", () => {
      auto.classList.toggle("on");
      auto.setAttribute("aria-checked", String(auto.classList.contains("on")));
    });
    // Game filters isTrusted=false and listens to pointerdown / pointerup,
    // not DOM click. Mimic that contract in the fixture.
    const main = document.querySelector(".fish-main");
    let pressedAt = null;
    main.addEventListener("pointerdown", (event) => {
      if (event.isTrusted) pressedAt = performance.now();
    });
    main.addEventListener("pointerup", (event) => {
      if (!event.isTrusted || pressedAt === null) return;
      window.clicks.cast++;
      pressedAt = null;
      main.classList.replace("st-idle", "st-wait");
      main.textContent = "Chờ cá";
    });
    byId("leave").addEventListener("click", () => (window.clicks.left++));
  });
  const tick = () => tickWithBagInput(page, source);
  // The real game builds the hub behind a Tiên Giới preload gate. This used
  // to let JS open the room without Vào Ngay, leaving trusted reel input
  // intercepted for 150 seconds. Explicitly exercise the obstructed state.
  await page.evaluate(() => {
    const blocker = document.createElement("div");
    blocker.className = "bt-wrap";
    blocker.style.cssText = "position:fixed;inset:0;background:#fff;z-index:9999";
    blocker.innerHTML = '<div class="pl-gate"><button class="pl-go">Vào Ngay</button></div>';
    blocker.querySelector(".pl-go").addEventListener("click", () => blocker.remove());
    document.body.append(blocker);
  });
  const gated = await tick();
  assert.match(gated, /Vào Ngay/, "must require the official game entry");
  assert.equal(await page.locator(".pl-go.jvz-fish-enter").count(), 1);
  assert.equal(await page.locator(".fish-main.jvz-fish-press").count(), 0,
    "no hidden cast behind the splash");
  assert.equal(await page.locator("#rare.on").count(), 1,
    "do not manipulate fish inventory while gate covers the game");
  await page.locator(".pl-go.jvz-fish-enter").click();
  assert.equal(await page.locator(".bt-wrap").count(), 0,
    "trusted click on Vào Ngay dismisses the game gate");
  await tick(); // native immediate auto-sale must not bypass the batch interval
  assert.equal(await page.locator(".notif-toggle[aria-checked=false]").count(), 1);
  await tick();
  assert.equal(await page.locator("#rare.on").count(), 0, "rare fish selection is cleared before selling");
  await tick();
  assert.ok(await page.locator("#weak.on").count(), "weak fish selected");
  assert.equal(await page.locator("#rare.on").count(), 0, "rare fish protected");
  await tick();
  assert.equal(await page.evaluate(() => window.clicks.sold), 1, "sell only selected weak fish");
  await tick(); // close bag
  await tick(); // controller flags request, does not itself click
  assert.equal(await page.evaluate(() => window.__jvzFish.casts), 0,
    "do not count a click as a successful cast before state changes");
  assert.equal(await page.locator(".fish-main.jvz-fish-press").count(), 1,
    "tick requests a trusted Playwright press");
  await page.evaluate(() => document.querySelector(".fish-main").click());
  assert.equal(await page.evaluate(() => window.clicks.cast), 0,
    "synthetic DOM click must be rejected, as on Cốc Cốc");
  await page.locator(".fish-main.jvz-fish-press").click({ delay: 280 });
  assert.equal(await page.evaluate(() => window.clicks.cast), 1,
    "trusted Playwright press casts successfully");
  // The real session driver now confirms the browser's state transition before
  // marking the cast. An intentionally standalone DOM fixture must model that
  // callback rather than assuming the earlier unverified intent counts.
  await page.evaluate(() => {
    window.__jvzFish.pendingCast = true;
    window.__jvzFish.lastCast = Date.now();
  });
  assert.equal(await tick(), "!Đã ném câu lần 1/1.");
  assert.equal(await page.evaluate(() => window.__jvzFish.casts), 1,
    "count a real cast after game enters wait state");
  await page.evaluate(() => {
    const main = document.querySelector(".fish-main");
    main.classList.replace("st-wait", "st-reel");
    main.textContent = "GIỮ";
  });
  const reelRead = await tick();
  assert.match(reelRead, /servo/, "state reader delegates reeling to adaptive driver");
  assert.equal(await page.locator(".fish-main.jvz-fish-press").count(), 0,
    "do NOT emit blind 280ms click pulses while reeling");
  await page.evaluate(() => {
    const main = document.querySelector(".fish-main");
    main.classList.replace("st-reel", "st-idle");
    main.textContent = "Ném câu";
  });
  await tick();
  assert.equal(await page.evaluate(() => window.clicks.left), 1, "exit after configured cast limit");
  assert.equal(await page.locator("body.jvz-fish-finished").count(), 1);

  const disabledSource = readFileSync(new URL("../src/lib/quest-engine/fishingTick.js", import.meta.url), "utf8")
    .replace("{{sellBelow}}", "0").replace("{{castLimit}}", "0");
  await page.setContent(`<div class="view fish-room"><button class="fish-main st-idle">Ném câu</button></div>
    <div class="sheet"><div class="sheet-head"><button aria-label="Đóng">Đóng</button></div>
      <div class="fish-bag">
        <div class="fish-bag-auto"><button class="notif-toggle on" aria-checked="true">Tự bán cá ★1–2</button></div>
        <div class="fish-bag-grid"><button class="fish-bag-item fish-card" id="fish-low">Cá +1</button></div>
      </div>
    </div>`);
  await page.evaluate(() => {
    window.__jvzFish = undefined;
    document.querySelector(".notif-toggle").addEventListener("click", (event) => {
      const button = event.currentTarget;
      button.classList.toggle("on");
      button.setAttribute("aria-checked", button.classList.contains("on") ? "true" : "false");
    });
  });
  await tickWithBagInput(page, disabledSource);
  assert.equal(await page.locator(".notif-toggle[aria-checked=false]").count(), 1,
    "sellBelow=0 must disable built-in automatic fish sales");
  // The launcher sheet remains mounted behind the list of fishing rooms.
  // A querySelector(".sheet") would wrongly re-open the launcher forever.
  await page.setContent('<div class="view hub"></div>' +
    '<div class="sheet"><button id="launcher">Câu Cá Tiên Giới</button></div>' +
    '<div class="sheet"><div class="room-item">1/12 người · đang chơi<button id="join">Vào</button></div></div>');
  await page.evaluate(() => {
    window.testRoom = { launch: 0, join: 0 };
    document.querySelector("#launcher").addEventListener("click", () => window.testRoom.launch++);
    document.querySelector("#join").addEventListener("click", () => window.testRoom.join++);
    window.__jvzFish = undefined;
  });
  await page.evaluate("(" + source + ")()");
  await page.locator(".room-item button.jvz-fish-join").click();
  assert.deepEqual(await page.evaluate(() => window.testRoom), { launch: 0, join: 1 },
    "join the actual fishing room despite nested launcher overlay");

  // Live launcher defaults to recruitment when advertisements exist. The games
  // panel remains mounted but hidden until its explicit tab is selected.
  await page.setContent('<style>.hidden{display:none}</style><div class="view hub"><button class="launcher-btn">Trò chơi</button></div>' +
    '<div class="sheet"><button class="rc-tab" data-t="recruit" aria-selected="true">Chiêu mộ</button>' +
    '<button class="rc-tab" data-t="games" aria-selected="false">Trò chơi</button>' +
    '<div class="games hidden"><button class="launcher-item" data-game="fish">Câu Cá</button></div></div>');
  await page.evaluate(() => {
    window.__jvzFish = undefined;
    window.launchTest = {games:0,fish:0};
    document.querySelector('[data-t="games"]').addEventListener('click', event => {
      window.launchTest.games++;
      event.currentTarget.setAttribute('aria-selected','true');
      document.querySelector('.games').classList.remove('hidden');
    });
    document.querySelector('[data-game="fish"]').addEventListener('click',()=>window.launchTest.fish++);
  });
  await tick(); await tick();
  assert.deepEqual(await page.evaluate(()=>window.launchTest),{games:1,fish:1},
    'select the Games tab before the hidden fishing entry');

  // An unlimited user must NEVER enter the finished/error state for temporary
  // connectivity/basket failures. Otherwise the worker closes and sleeps 5 min.
  await page.setContent('<div class="view fish-room"><button class="fish-main st-wait">Chờ cá</button></div>');
  await page.evaluate(() => {
    window.__jvzFish = {
      casts: 7, ticks: 0, bagChecked: true, lastBagCast: 7,
      entering: 0, lastPress: 0, pendingSale: false,
      pendingCast: false, lastCast: Date.now() - 151000,
    };
  });
  const unlimitedSource = readFileSync(new URL("../src/lib/quest-engine/fishingTick.js", import.meta.url), "utf8")
    .replace("{{sellBelow}}", "4").replace("{{castLimit}}", "0");
  const interrupted = await page.evaluate("(" + unlimitedSource + ")()");
  assert.match(interrupted, /Sẽ thử lại sau 30 giây/);
  assert.equal(await page.locator("body.jvz-fish-finished, body.jvz-fish-error").count(), 0,
    "unlimited castLimit may not close the job on a temporary error");
  const retryAt = await page.evaluate(() => window.__jvzFish.retryAfter);
  assert.ok(retryAt > Date.now(), "unlimited mode backs off instead of busy-looping");

  await page.evaluate(() => {
    window.__jvzFish.castFailure = "g:act/cast sent-but-idle";
    window.__jvzFish.retryAfter = 0;
  });
  const failedCast = await page.evaluate("(" + unlimitedSource + ")()");
  assert.match(failedCast, /Chưa ném được câu.*5 giây/);
  assert.doesNotMatch(failedCast, /g:act|pointerup|idle/,
    "failed casts explain the retry without exposing transport diagnostics");

  console.log("PASS fishing browser fixture: trusted pointer input, protected sale, nested room, exit cap");
} finally {
  await browser.close();
}
