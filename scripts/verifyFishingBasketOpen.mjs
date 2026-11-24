/** Loopback fixture for the official pre-cast basket opener. Never uses a live account. */
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { loadProfile } from "../src/lib/quest-engine/profile.mjs";
import { createSession } from "../src/lib/quest-engine/session.mjs";

const profile = loadProfile();
const opener = ".fish-room button.fish-quick-bag.jvz-fish-open-bag";
let browser;
try {
  browser = await chromium.launch({ channel: "chromium" });
} catch (error) {
  if (!/Executable doesn't exist/i.test(String(error))) throw error;
  browser = await chromium.launch({ channel: "chrome" });
}
try {
  for (const id of ["cau-ca", "cau-ca-thuong"]) {
    const page = await browser.newPage();
    const session = createSession(page, {
      baseUrl: "http://localhost",
      log: { debug() {}, info() {}, warning() {} },
    });
    const steps = profile.quests.find(q => q.id === id).steps.find(s => s.action === "repeat").steps;
    const tick = steps.find(s => s.action === "evaluateJavaScript").script
      .replace("{{castLimit}}", "1").replace("{{sellBelow}}", "0").replace("{{releaseBelow}}", "0");
    const openStep = steps.find(s => s.action === "click" && s.selector === opener);
    const fixture = async (noAck = false) => {
      await page.setContent(`
        <button id="decoy" class="fish-quick-bag">Giỏ cá</button>
        <div class="view room fish-room">
          <button class="fish-main st-idle">Ném câu</button>
          <div class="fish-quick-row">
            <button class="hud-tag fish-quick fish-quick-bag" aria-label="Giỏ cá"><span class="fish-badge">0/30</span></button>
          </div>
        </div>`);
      await page.evaluate(noAck => {
        delete window.__jvzFish;
        let now = 100000;
        Date.now = () => now;
        window.advance = ms => { now += ms; };
        window.events = [];
        window.showBasket = () => {
          document.body.insertAdjacentHTML("beforeend", `
            <div class="sheet" role="dialog" aria-label="Giỏ cá">
              <div class="sheet-head"><button aria-label="Đóng">Đóng</button></div>
              <div class="fish-bag">
                <div class="fish-bag-head">Giỏ cá</div><p class="fish-bag-empty">Giỏ trống</p>
                <div class="fish-bag-auto"><button class="sw notif-toggle on" aria-checked="true">Tự bán cá</button></div>
              </div>
            </div>`);
          const sheet = document.querySelector(".sheet");
          sheet.querySelector(".notif-toggle").onclick = event => {
            window.events.push("native auto-sale disabled");
            event.currentTarget.classList.remove("on");
            event.currentTarget.setAttribute("aria-checked", "false");
          };
          sheet.querySelector('[aria-label="Đóng"]').onclick = () => sheet.remove();
        };
        document.querySelector("#decoy").onclick = () => window.events.push("decoy clicked");
        document.querySelector(".fish-room button.fish-quick-bag").onclick = event => {
          if (event.isTrusted) window.events.push("pressed opener");
          else window.events.push("synthetic ignored");
          if (!noAck && window.events.filter(e => e === "pressed opener").length > 1)
            throw new Error("duplicate basket click before acknowledgement");
        };
      }, noAck);
    };
    const run = async () => {
      const result = await page.evaluate("(" + tick + ")()");
      if (openStep && await page.locator(openStep.selector).count())
        assert.equal(await session.click(openStep.selector, openStep.timeoutMs, false), true);
      return result;
    };
    const events = () => page.evaluate(() => window.events);
    await fixture();
    await run();
    assert.deepEqual(await events(), ["pressed opener"], id + ": one scoped trusted opener");
    await page.evaluate(() => window.advance(2000));
    await run();
    assert.equal(await page.locator(".jvz-fish-press").count(), 0, "never cast while the basket is unacknowledged");
    assert.deepEqual(await events(), ["pressed opener"], "no old 1.5s toggle while the new dialog mounts");
    await page.evaluate(() => window.showBasket());
    await run();
    assert.deepEqual(await events(), ["pressed opener", "native auto-sale disabled"]);
    await run();
    assert.equal(await page.getByRole("dialog", { name: "Giỏ cá" }).count(), 0);
    await run();
    assert.equal(await page.locator(".fish-main.jvz-fish-press").count(), 1, "cast can arm only after basket checks");

    await fixture(true);
    await run();
    await page.evaluate(() => window.advance(13_000));
    assert.match(await run(), /Trò chơi chưa mở được giỏ cá/);
    assert.equal(await page.locator("body.jvz-fish-error").count(), 1);
    assert.equal(await page.locator(".jvz-fish-press, .jvz-fish-open-bag").count(), 0, "bounded timeout, no cast or stale opener");
    await page.close();
  }
  console.log("PASS both fishing profiles: trusted basket opener, pending ACK, auto-sale protection and bounded timeout");
} finally {
  await browser.close();
}
