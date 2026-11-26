import assert from "node:assert/strict";
import { loadProfile } from "../src/lib/quest-engine/profile.mjs";
import { createSession } from "../src/lib/quest-engine/session.mjs";

const marker = ".jvz-fish-bag-input";
const profiles = loadProfile().quests.filter(q => q.id === "cau-ca" || q.id === "cau-ca-thuong");
assert.equal(profiles.length, 2);
const clicks = profiles.map(q => {
  const body = q.steps.find(s => s.action === "repeat").steps;
  const steps = body.filter(s => s.action === "click" && s.selector === marker);
  assert.equal(steps.length, 1, q.id);
  assert.equal(steps[0].when?.selector, marker);
  assert.notEqual(steps[0].forceClick, true);
  return steps[0];
});
assert.deepEqual(clicks[0], clicks[1]);

// Refuse synthetic bag actions in the browser fixture. The controller is
// allowed to inspect the DOM, but must not deliver a click itself.
export async function tickWithBagInput(page, source) {
  await page.evaluate(() => {
    if (document.__fixtureBagGuard) return;
    document.__fixtureBagGuard = true;
    window.__fixtureSyntheticBagClicks = 0;
    document.addEventListener("click", event => {
      if (event.target.closest(".fish-bag, .fish-bag-pend, .sheet-head") && !event.isTrusted) {
        window.__fixtureSyntheticBagClicks++;
        event.stopImmediatePropagation();
        event.preventDefault();
      }
    }, true);
  });
  const result = await page.evaluate("(" + source + ")()");
  assert.equal(await page.evaluate(() => window.__fixtureSyntheticBagClicks), 0, "no synthetic bag click");
  const count = await page.locator(marker).count();
  assert.ok(count <= 1, "one bag action per tick");
  if (count) {
    const session = createSession(page, {baseUrl: "http://127.0.0.1", log: {debug(){}, info(){}, warning(){}}, minActionDelayMs:0,maxActionDelayMs:1});
    assert.equal(await session.click(marker, clicks[0].timeoutMs), true, "guarded browser click");
  }
  return result;
}
