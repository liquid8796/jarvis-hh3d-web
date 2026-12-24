import assert from "node:assert/strict";
import { MAX_IMAGE_DATA_URL_LENGTH, SYSTEM_PROMPT, resultFromReply } from "../src/lib/services/khoangMachCaptcha";

assert.match(SYSTEM_PROMPT, /zero-based row-major cell indexes/i);
assert.ok(MAX_IMAGE_DATA_URL_LENGTH <= 2_000_000);
assert.deepEqual(resultFromReply('{"pair":[0,8]}'), {
  status: "match",
  points: [{ x: 1 / 6, y: 1 / 6 }, { x: 5 / 6, y: 5 / 6 }],
});
assert.equal(resultFromReply('{"pair":[4,8]}').status, "uncertain");
assert.equal(resultFromReply('{"pair":[0,0]}').status, "uncertain");
assert.equal(resultFromReply('{"status":"uncertain"}').status, "uncertain");
assert.equal(resultFromReply("```json\n{\"pair\":[3,7]}\n```\n").status, "match");
console.log("PASS: provider captcha prompt, strict pair validation and normalized cell points");
