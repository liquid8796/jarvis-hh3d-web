import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { translateJobLogText } from "../src/lib/quest-engine/jobLogText.mjs";

const debugLine = translateJobLogText(
  "Quest:Luyện Đan Đường: Bỏ qua click trên '#dlgModalDecompose' — chưa hội đủ điều kiện: #dlgBagPillStats[data-jvz-cap-over='1'] visible",
);
assert.equal(
  debugLine,
  "Quest:Alchemy Hall: Skipped click on '#dlgModalDecompose' — condition not met: #dlgBagPillStats[data-jvz-cap-over='1'] visible",
);
assert.doesNotMatch(debugLine, /[À-ỹĐđ]/);
assert.match(debugLine, /#dlgModalDecompose/);
assert.match(debugLine, /#dlgBagPillStats\[data-jvz-cap-over='1'\]/);

assert.equal(translateJobLogText("repeat: xong 3 vòng."), "repeat: completed 3 iterations.");
assert.equal(translateJobLogText("→ nhận job 123"), "→ claimed job 123");
assert.equal(
  translateJobLogText("Đã thu đàn giữa chừng — xong 2/8."),
  "Worker stopped mid-cycle — completed 2/8.",
);
assert.equal(
  translateJobLogText("Câu Cá: Cá thoát mất."),
  "Fishing: The fish escaped.",
);
assert.equal(
  translateJobLogText("Đã nhận kết quả rương Boss 5: Huyền Tinh 4/5."),
  "Received the Boss 5 chest result: Mystic Crystal 4/5.",
);
assert.equal(
  translateJobLogText("!Đã lĩnh thưởng Hoang Vực: 2 Linh Thạch"),
  "!Claimed the Wildlands reward: 2 Spirit Stones",
);

// Every static return string in a quest profile script is surfaced as a worker log entry.
// Check these at the source boundary so newly added Vietnamese log messages cannot slip through.
const profile = JSON.parse(readFileSync(new URL("../src/lib/quest-engine/profile.json", import.meta.url), "utf8"));
const untranslated = new Set();
function inspectProfile(value) {
  if (Array.isArray(value)) {
    for (const item of value) inspectProfile(item);
    return;
  }
  if (!value || typeof value !== "object") return;
  if (typeof value.journalOnSuccess === "string") {
    const translated = translateJobLogText(value.journalOnSuccess);
    if (/[À-ỹĐđ]/.test(translated)) untranslated.add(value.journalOnSuccess);
  }
  if (value.action === "stopIf" && typeof value.text === "string") {
    const translated = translateJobLogText(value.text);
    if (/[À-ỹĐđ]/.test(translated)) untranslated.add(value.text);
  }
  if (typeof value.script === "string") {
    const pattern = /return\s+'((?:\\.|[^'\\])*)'|return\s+"((?:\\.|[^"\\])*)"/g;
    for (const match of value.script.matchAll(pattern)) {
      const phrase = (match[1] ?? match[2]).replace(/\\'/g, "'").replace(/\\"/g, '"');
      if (!/[À-ỹĐđ]/.test(phrase)) continue;
      const translated = translateJobLogText(phrase);
      if (/[À-ỹĐđ]/.test(translated)) untranslated.add(phrase);
    }
  }
  for (const child of Object.values(value)) inspectProfile(child);
}
inspectProfile(profile);
assert.deepEqual([...untranslated], [], `Untranslated quest-profile log phrases:\n${[...untranslated].join("\n")}`);

// Exercise the worker's actual event-reporting function without starting a worker or
// contacting the API. The dashboard receives the original text, not console English.
const workerSource = readFileSync(new URL("./worker.mjs", import.meta.url), "utf8");
const reporter = /const say = ([\s\S]*?);\r?\n\r?\nconst sleep =/.exec(workerSource);
assert.ok(reporter, "worker event reporter must remain independently testable");
const events = [];
const say = new Function("call", "translateJobLogText", `return (${reporter[1]});`)(
  async (op, body) => { events.push({ op, ...body }); },
  translateJobLogText,
);
const vietnamese = "Sẽ hành sự: Phúc Lợi Đường · Hỷ Sự Đường.";
await say("test-job", vietnamese);
await say("test-job", "Luyện Đan Đường: đã giữ đủ số đan của phẩm đang chọn — thôi khai lô mới", "warn");
assert.deepEqual(events, [
  { op: "event", jobId: "test-job", level: "info", message: vietnamese },
  { op: "event", jobId: "test-job", level: "warning", message: "Luyện Đan Đường: đã giữ đủ số đan của phẩm đang chọn — thôi khai lô mới" },
]);
const cycleSource = readFileSync(new URL("../src/lib/quest-engine/runCycle.mjs", import.meta.url), "utf8");
assert.ok(cycleSource.includes('console.log(`  [debug] ${translateJobLogText(entry)}`)'));
console.log("OK: English console logs and original Vietnamese web journal are isolated; selectors stay unchanged.");
