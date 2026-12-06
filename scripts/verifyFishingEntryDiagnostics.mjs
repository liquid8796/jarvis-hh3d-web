import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile, lstat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";
import { createSession } from "../src/lib/quest-engine/session.mjs";
import { createFishingEntryDiagnostic, FISHING_ENTRY_MARKER } from "../src/lib/quest-engine/fishingEntryDiagnostics.mjs";

const warning = "!Chưa tìm thấy Câu Cá trong Tiên Giới sau 15 giây. Sẽ thử lại sau 30 giây.";
const fakePage = {
  on() {},
  evaluate: async () => warning,
};
let requests = 0;
const session = createSession(fakePage, {
  baseUrl: "https://example.invalid",
  log: { debug() {}, info() {}, warning() {} },
  fishingEntryDiagnostic: page => {
    assert.equal(page, fakePage);
    requests++;
  },
});
assert.equal(await session.evaluate('() => ""'), warning);
assert.equal(requests, 0, "non-fishing evaluations never request a capture");
session.beginFishingTelemetry();
assert.equal(await session.evaluate('() => ""'), warning, "the existing journal message is unchanged");
assert.equal(requests, 1, "request a local observation only when fishing gives its entry-timeout result");

const temp = await mkdtemp(path.join(os.tmpdir(), "fish-entry-diag-test-"));
const marker = path.join(temp, FISHING_ENTRY_MARKER);
const lines = [];
const capture = createFishingEntryDiagnostic({ directory: temp, write: line => lines.push(line) });
let browser;
try {
  await capture({ evaluate() { assert.fail("do not touch the browser by default"); } });
  assert.deepEqual(lines, []);
  try { browser = await chromium.launch({ channel: "chromium" }); }
  catch (error) {
    if (!/Executable doesn't exist/i.test(String(error))) throw error;
    browser = await chromium.launch({ channel: "chrome" });
  }
  const page = await browser.newPage();
  await page.route("https://example.invalid/**", route => route.fulfill({
    contentType: "text/html",
    body: `<main id="app">
      <div class="view hub"><button class="launcher-btn">Private Character Name</button></div>
      <div class="sheet" style="visibility:hidden" aria-label="Sensitive Room">secret account U123</div>
      <div class="sheet" style="display:none">not a geometry sheet</div>
    </main>`,
  }));
  await page.goto("https://example.invalid/game/?token=sensitive-query");
  await writeFile(marker, "marker content must never be read");
  await Promise.all([capture(page), capture(page)]);
  await capture(page);
  assert.equal(lines.length, 1, "one marker should produce exactly one capture");
  await assert.rejects(lstat(marker), { code: "ENOENT" });
  const record = JSON.parse(lines[0].replace(/^\[fish-entry-diag\] /, ""));
  assert.deepEqual(
    [record.status, record.gamePath, record.app, record.hub, record.fishRoom, record.sheetKind,
      record.sheetBoxes, record.sheetsVisible, record.launcherHit],
    ["observed", true, true, true, false, "other", 1, 0, "launcher"],
    "record distinguishes a hidden sheet geometry blocker from a missing launcher",
  );
  assert.doesNotMatch(lines[0], /example|token|sensitive|private|character|room name|u123|marker content/i);
  const malformed = { evaluate: async () => ({
    sheetBoxes: 10000, launcherHit: "secret", gamePath: "https://example.invalid", payload: "token",
  }) };
  await writeFile(marker, "");
  await capture(malformed);
  const shaped = JSON.parse(lines.at(-1).replace(/^\[fish-entry-diag\] /, ""));
  assert.equal(shaped.sheetBoxes, 9);
  assert.equal(shaped.launcherHit, "other");
  assert.equal(shaped.gamePath, false);
  assert.equal(Object.hasOwn(shaped, "payload"), false);
  await writeFile(marker, "");
  const shortCapture = createFishingEntryDiagnostic({ directory: temp, timeoutMs: 20, write: line => lines.push(line) });
  await shortCapture({ evaluate: async () => await new Promise(() => {}) });
  assert.equal(lines.at(-1), '[fish-entry-diag] {"status":"timeout"}');
  console.log("PASS fishing entry diagnostic: opt-in, one-shot, hidden-sheet evidence, fixed schema, and deadline");
} finally {
  await browser?.close();
  await rm(temp, { recursive: true, force: true });
}
