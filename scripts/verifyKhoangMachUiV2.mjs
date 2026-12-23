import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {chromium} from "playwright-core";
import {createQuestEngine} from "../src/lib/quest-engine/engine.mjs";
import {profileForConfig} from "../src/lib/quest-engine/profile.mjs";
import {createSession} from "../src/lib/quest-engine/session.mjs";
const p=JSON.parse(readFileSync(new URL("../src/lib/quest-engine/profile.json",import.meta.url),"utf8"));
const qs=p.quests.filter(q=>["khoang-mach","khoang-mach-thuong"].includes(q.id));
assert.equal(qs.length,2);
assert.deepEqual(qs[0].steps,qs[1].steps);
const walk=ss=>ss.flatMap(s=>[s,...walk(s.steps||[])]);
const all=walk(qs[0].steps);
const script=token=>{const s=all.find(x=>x.script?.includes(token));assert.ok(s,token);return s.script;};
const pick=script("const nameOf =");
const scan=script("const receipt =");
const confirm=script("const panel = document.querySelector('#hh3d-confirm-layer");
const tail=qs[0].steps.findLast(s=>s.script?.includes("tail: giữ nhịp ghé lại ")).script; assert.notEqual(tail,scan);
const executablePath=[process.env.JARVIS_SMOKE_BROWSER_PATH,chromium.executablePath(),"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(x=>x&&existsSync(x));
assert.ok(executablePath,"Local Chromium missing");
const browser=await chromium.launch({executablePath,headless:true});
try{
const page=await browser.newPage();
await page.route("**/*",r=>r.abort());
const run=async (source,options={})=>page.evaluate("("+source.replace(/\{\{(\w+)\}\}/g,(_,k)=>String(options[k]??"0"))+")()");
const opts={mineName:"Thông Thiên Kiếm Phái",minBonus:"0"};
const dom=(root,button,age)=>'<div id="'+root+'"><div id="mine-list"><div class="mine"><div class="mine-name">Thông Thiên Kiếm Phái</div><div class="mine-image"><img alt="mine"></div><button class="leave-mine">Rời</button></div></div><div id="user-modal"><div id="user-list"><div class="user-row">Khai thác: '+age+button+'</div></div><button id="next-btn" disabled>Next</button><span id="tuvi-bonus-percentage">74%</span></div></div>';
await page.setContent(dom("kmn",'<button class="chua-dat" disabled>Chưa đạt</button>',"2 giây"));
await run(pick,opts);
assert.equal(await page.locator(".mine-image.jvz-km-open").count(),1);
assert.equal(await page.locator("#user-modal").isVisible(),true);
const openStep=qs[0].steps.find(s=>s.action==="click"&&s.selector===".jvz-km-open");
assert.deepEqual(openStep.when,{kind:"hidden",selector:"#user-modal"});
await run(scan,opts);
assert.equal(await page.locator("#jvz-km-eta").textContent(),"3 phút");
assert.equal(await page.locator(".jvz-km-claim").count(),0);
await page.setContent(dom("kmn",'<button class="claim-reward">Nhận Thưởng</button>',"3 phút"));
await run(scan,opts);
assert.equal(await page.locator(".jvz-km-claim").count(),1);
await page.locator(".claim-reward").evaluate(b=>{b.textContent="Đã nhận (59s)";b.disabled=true});
await run(tail);
assert.equal(await page.locator("#jvz-km-eta").textContent(),"59 giây");
await run(scan,opts);
assert.equal(await page.locator(".jvz-km-claim").count(),0);
await page.setContent(dom("wrapper",'<button class="chua-dat" disabled>Chưa đạt</button>',"12 phút"));
await run(scan,opts);
assert.equal(await page.locator("#jvz-km-eta").textContent(),"18 phút");
await run(pick,opts);
assert.equal(await page.locator(".mine-image img.jvz-km-open").count(),1);
await page.setContent('<div id="hh3d-confirm-layer"><div class="hh3d-confirm__panel">Mua Linh Quang Phù?<button class="hh3d-confirm__btn--confirm">Mua Ngay</button></div></div>');
await page.evaluate(()=>document.body.classList.add("jvz-km-buy-now"));
await run(confirm);
assert.equal(await page.locator("body.jvz-km-buy-confirm").count(),1);
await page.locator(".hh3d-confirm__panel").evaluate(e=>e.firstChild.textContent="Mua vật phẩm khác?");
await run(confirm);
assert.equal(await page.locator("body.jvz-km-buy-confirm").count(),0);
await page.setContent(dom("kmn",'<button class="claim-reward">Nhận Thưởng</button>',"3 phút"));
await run(pick,opts);
await page.locator("#mine-list").evaluate(e=>e.innerHTML=e.innerHTML.replaceAll(" jvz-km-open",""));
assert.equal(await page.locator(".jvz-km-open").count(),0);
await run(pick,opts);
assert.equal(await page.locator(".mine-image.jvz-km-open").count(),1);
console.log("PASS: shared VIP/ordinary steps, auto-open guard, new/legacy DOM, readiness and receipt timing, item confirmation, grid rerender.");

// 22/12: the roster is outside #kmn. A rendered "is-me" row can move after takeover.
const hostWon = script("host-won:");
for (const [tier, seconds] of [["gold", 58], ["silver", 118], ["copper", 238]]) {
  await page.setContent(`<div id="kmn"><button class="mine-type-button active" data-mine-type="${tier}" aria-pressed="true">Tier</button></div>
    <div id="user-modal"><div id="user-list" class="kmn-users">
      <div class="user-row"><button class="claim-reward">Nhận Thưởng</button></div>
      <div class="user-row is-me"><p class="kmn-khai">Khai thác: <b>2 giây</b></p><button class="chua-dat" disabled>Chưa đạt</button></div>
    </div><b id="tuvi-bonus-percentage">20%</b></div>`);
  await run(scan, opts);
  assert.equal(await page.locator("#jvz-km-eta").textContent(), seconds + " giây", tier);
  assert.equal(await page.locator(".jvz-km-claim").count(), 0);
}
await page.evaluate(() => document.body.classList.add("jvz-km-host-go", "jvz-km-won", "jvz-km-buy-go"));
const allowed = async () => {
  await run(hostWon);
  return page.locator("body.jvz-km-buy-now").count();
};
assert.equal(await allowed(), 0, "ownership still pending");
await page.locator(".is-me").evaluate(e => e.classList.add("is-owner"));
assert.equal(await allowed(), 0, "owner bonus must exceed 20%");
await page.locator("#tuvi-bonus-percentage").evaluate(e => { e.textContent = "47%"; });
assert.equal(await allowed(), 1);
await page.locator("#user-list").evaluate(e => e.remove());
assert.equal(await allowed(), 0, "roster missing mid-render");

// Empty names must survive real option expansion: falling back to the first choice
// would move the account away from its current mine and auto-claim pending rewards.
const currentOnly = { enabled: true, mineType: "2", mineName: "" };
const profile = profileForConfig({ quests: { khoangMach: currentOnly, khoangMachThuong: currentOnly } });
const quiet = { info() {}, warning() {}, debug() {} };
for (const twin of qs) {
  await page.setContent(`<div id="kmn"><div id="mine-list">
    <div class="mine"><div class="mine-name">Thông Thiên Kiếm Phái</div><button class="enter-mine">Vào Ngay</button></div>
    <div class="mine is-current"><div class="mine-name">Bất Diệt Sơn</div><div class="mine-image">Xem người</div><button class="leave-mine">Rời Khỏi</button></div>
  </div></div>`);
  const q = profile.quests.find(q => q.id === twin.id);
  const session = createSession(page, { baseUrl: "http://127.0.0.1", log: quiet });
  const selected = await createQuestEngine({ log: quiet }).run(session, profile, {
    ...q, steps: q.steps.filter(s => s.script === pick && !s.when).slice(0, 1),
  });
  assert.equal(selected.outcome, "completed");
  assert.equal(await page.locator(".is-current .jvz-km-open").count(), 1, twin.id);
  assert.equal(await page.locator(".jvz-km-enter").count(), 0, twin.id);
}

// Walk the actual engine from an empty initial grid through two recorded outcomes.
// All traffic is intercepted. No session data or recorded user identifiers are needed.
for (const [index, twin] of qs.entries()) {
  const ui = await browser.newPage();
  const logs = [];
  const log = { info: (_, m) => logs.push(m), warning: (_, m) => logs.push(m), debug: (_, m) => logs.push(m) };
  const baseUrl = "http://127.0.0.1";
  const session = createSession(ui, { baseUrl, log, minActionDelayMs: 0, maxActionDelayMs: 1 });
  await ui.route("**/*", route => {
    if (route.request().url() === baseUrl + "/khoang-mach/?nv_embed=1") {
      return route.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html>
        <div id="kmn">
          <div class="mine-buttons"><button class="mine-type-button" data-mine-type="silver" aria-pressed="false">Trung</button></div>
          <div id="mine-list"></div>
          <div class="stats-container"><div class="stat-tuvi">Tu Vi: 0/600</div><div class="stat-tinhthach">Tinh Thạch: 0/200</div></div>
          <button id="shopButton" aria-expanded="false">TIỆM</button>
          <div id="shop-container" hidden>
            <div class="shop-item"><h3 class="shop-item-title">Khác</h3>Mô tả có Linh Quang Phù<button class="shop-item-button">Mua Ngay</button></div>
            <div class="shop-item"><h3 class="shop-item-title">Linh Quang Phù</h3><button class="shop-item-button">Mua Ngay</button></div>
          </div>
        </div>
        <div id="user-modal" hidden><div id="user-list" class="kmn-users"></div>
          <button id="next-btn" disabled>Tiến</button><b id="tuvi-bonus-percentage">92%</b><button id="close-btn">Đóng</button>
        </div>` });
    }
    if (route.request().url() === baseUrl + "/takeover") {
      return route.fulfill({ json: { success: true, data: { message: "Đã đoạt thành công quyền chủ mỏ." } } });
    }
    return route.abort();
  });
  await ui.addInitScript(() => document.addEventListener("DOMContentLoaded", () => {
    const el = s => document.querySelector(s);
    const list = el("#user-list"), modal = el("#user-modal"), bonus = el("#tuvi-bonus-percentage");
    const events = window.actions = [];
    let entered = false, owner = false;
    const paintGrid = () => {
      el("#mine-list").innerHTML = '<div class="mine class-khoang-bac' + (entered ? ' is-current' : '') + '"><div class="mine-image" role="button">Xem người trong mỏ</div><div class="mine-name">Thông Thiên Kiếm Phái</div>' +
        (entered ? '<button class="leave-mine">Rời Khỏi</button>' : '<button class="enter-mine">Vào Ngay</button>') + '</div>';
    };
    const roster = () => {
      modal.hidden = false;
      const member = '<div class="user-row is-me' + (owner ? ' is-owner' : '') + '"><p class="kmn-khai">Khai thác: <b>2 phút</b></p><div class="kmn-row__act"><button class="claim-reward"><span>Nhận Thưởng</span></button></div></div>';
      list.innerHTML = owner ? member : '<div class="user-row is-owner"><button class="doat-mo-btn">Đoạt Mỏ</button></div>' + member;
    };
    const ask = (question, label, yes) => {
      const layer = document.createElement("div");
      layer.id = "hh3d-confirm-layer";
      layer.innerHTML = '<div class="hh3d-confirm__panel">' + question + '<button class="hh3d-confirm__btn--confirm">' + label + '</button></div>';
      document.body.append(layer);
      layer.querySelector("button").onclick = () => { layer.remove(); yes(); };
    };
    document.addEventListener("click", e => {
      if (!e.isTrusted) { events.push("untrusted"); return; }
      const target = e.target.closest("button,.mine-image");
      if (!target) return;
      if (target.matches(".mine-type-button")) {
        events.push("tier"); target.setAttribute("aria-pressed", "true"); paintGrid();
      } else if (target.matches(".enter-mine")) {
        ask("Vào mỏ Thông Thiên Kiếm Phái?", "Vào Mỏ", () => { events.push("enter"); entered = true; paintGrid(); roster(); });
      } else if (target.matches("#close-btn")) {
        modal.hidden = true; paintGrid();
      } else if (target.matches(".mine-image")) {
        events.push("reopen"); roster();
      } else if (target.matches(".doat-mo-btn")) {
        ask("Đoạt quyền chủ mỏ?", "Đoạt Mỏ", async () => {
          events.push("takeover"); await fetch("/takeover"); owner = true; bonus.textContent = "47%"; roster();
        });
      } else if (target.matches("#shopButton")) {
        events.push("shop"); target.setAttribute("aria-expanded", "true"); el("#shop-container").hidden = false;
      } else if (target.matches(".shop-item-button")) {
        const title = target.parentNode.querySelector("h3").textContent;
        ask("Mua " + title + "?", "Mua Ngay", () => {
          events.push(title); bonus.textContent = "97%"; paintGrid();
          document.body.append("Đạo hữu đã mua thành công Linh Quang Phù!");
        });
      } else if (target.matches(".claim-reward")) {
        events.push("claim"); target.disabled = true; setTimeout(() => { target.textContent = "Đã nhận (60s)"; }, 35);
      }
    });
  }));
  const q = structuredClone(twin);
  q.enabled = true;
  for (const o of q.options) {
    if (o.key === "hostMode") o.selectedValue = o.choices.find(c => c.value.includes("«") === (index === 1)).value;
    if (o.key === "buyPhu") o.selectedValue = o.choices.find(c => !c.value.includes("«")).value;
    if (o.key === "hostMinBonus") o.selectedValue = "90";
    if (o.key === "minBonus") o.selectedValue = index === 0 ? "95" : "90";
  }
  for (const step of walk(q.steps)) step.timeoutMs = Math.min(step.timeoutMs ?? 15000, step.action === "waitMilliseconds" ? 40 : 1500);
  const result = await createQuestEngine({ log }).run(session, p, q);
  assert.equal(result.outcome, "completed", JSON.stringify({ result, logs: logs.slice(-14) }));
  assert.equal(result.cooldownSeconds, 60);
  assert.deepEqual(await ui.evaluate(() => window.actions), index === 0
    ? ["tier", "enter", "reopen", "takeover", "shop", "Linh Quang Phù", "reopen", "claim"]
    : ["tier", "enter", "claim"]);
  assert.equal(result.dailyMarks?.length ?? 0, index === 0 ? 1 : 0);
  await ui.close();
}
console.log("PASS: December tier timers, self and owner guards, VIP takeover with open shop, ordinary claim and receipt.");

// 23/12, DOM 03–08. The site can ask for verification and resume the original
// join later. Simulate only the dialog lifecycle, never live verification data.
for (const [twin, mode] of [
  [qs[0], "verified"], [qs[1], "verified"], [qs[1], "pending"],
  [qs[0], "dismissed"], [qs[1], "rejected"], [qs[0], "wrong-mine"],
  [qs[0], "reappeared"], [qs[1], "invisible-roster"],
  [qs[0], "stale"], [qs[1], "stale"], [qs[0], "stale-id"], [qs[1], "stale-name"],
  [qs[1], "roster-catches-up"],
]) {
  const ui = await browser.newPage();
  await ui.route("**/*", route => route.abort());
  await ui.setContent(`<div id="kmn"><div id="mine-list">
    <div class="mine class-khoang-bac is-current" data-mine-id="33">
      <div class="mine-name">Bất Diệt Sơn</div><button class="leave-mine">Rời Khỏi</button>
    </div>
    <div class="mine class-khoang-bac" data-mine-id="60">
      <div class="mine-name">Thông Thiên Kiếm Phái</div>
      <button type="button" class="enter-mine" data-mine-id="60">Vào Ngay</button>
    </div>
  </div></div>
  <div id="user-modal" style="display:none"><b id="kmn-um-name">Khoáng mạch</b>
    <div id="kmn-um-sub"></div><div id="user-list" class="kmn-users"></div>
  </div>`);
  await ui.evaluate(mode => {
    const el = s => document.querySelector(s);
    const events = window.actions = [];
    const grid = el("#mine-list");
    const join = () => {
      events.push("joined");
      grid.innerHTML = '<div class="mine class-khoang-bac is-current" data-mine-id="60"><div class="mine-name">Thông Thiên Kiếm Phái</div><button class="leave-mine">Rời Khỏi</button></div>';
      setTimeout(() => {
        const stale = ["stale", "stale-id", "stale-name", "roster-catches-up"].includes(mode);
        el("#kmn-um-name").textContent = stale && mode !== "stale-id" ? "Bất Diệt Sơn" : "Thông Thiên Kiếm Phái";
        el("#kmn-um-sub").innerHTML = '<span class="kmn-um-here">Đang ở</span>';
        const id = stale && mode !== "stale-name" ? "33" : "60";
        el("#user-list").innerHTML = '<div class="user-row is-owner"><button class="doat-mo-btn" data-mine-id="' + id + '">Đoạt Mỏ</button></div>' +
          '<div class="user-row is-me">Khai thác: 6 phút<button class="claim-reward" data-mine-id="' + id + '">Nhận Thưởng</button></div>';
        el("#user-modal").style.display = "block";
        if (mode === "roster-catches-up") setTimeout(() => {
          el("#kmn-um-name").textContent = "Thông Thiên Kiếm Phái";
          document.querySelectorAll("#user-list [data-mine-id]").forEach(b => b.dataset.mineId = "60");
        }, 180);
      }, 50);
    };
    document.addEventListener("click", e => {
      if (!e.isTrusted) return events.push("untrusted");
      if (e.target.matches(".enter-mine")) {
        events.push("enter");
        document.body.insertAdjacentHTML("beforeend", `<div id="hh3d-confirm-layer" role="alertdialog">
          <div class="hh3d-confirm__backdrop"></div><div class="hh3d-confirm__panel" style="opacity:0">
          <h2 class="hh3d-confirm__title">Vào mỏ Thông Thiên Kiếm Phái?</h2>
          <p>Nếu còn thưởng ở mỏ khác, sẽ tự động nhận trước khi di chuyển.</p>
          <div class="hh3d-confirm__actions"><button class="hh3d-confirm__btn--cancel">Không</button>
          <button type="button" class="hh3d-confirm__btn hh3d-confirm__btn--confirm" aria-disabled="true" style="opacity:0">Vào Mỏ</button></div>
          </div></div>`);
        setTimeout(() => {
          el(".hh3d-confirm__panel").style.opacity = "1";
          el(".hh3d-confirm__btn--confirm").style.opacity = "1";
          el(".hh3d-confirm__btn--confirm").setAttribute("aria-disabled", "false");
          events.push("ready");
        }, 95);
      } else if (e.target.matches(".hh3d-confirm__btn--confirm")) {
        events.push("confirmed");
        el("#hh3d-confirm-layer").remove();
        el(".enter-mine").disabled = true;
        if (mode === "rejected") return;
        setTimeout(() => {
          document.body.insertAdjacentHTML("beforeend", '<div id="kmxm" class="kmn-layer" role="dialog" aria-modal="true" aria-labelledby="kmxm-t"><h3 id="kmxm-t">Vui lòng xác minh</h3></div>');
          events.push("verification");
          if (mode === "pending") return;
          setTimeout(() => {
            el("#kmxm").style.display = "none";
            events.push("hidden");
            if (["verified", "stale", "stale-id", "stale-name", "roster-catches-up"].includes(mode)) setTimeout(join, 120);
            if (mode === "reappeared") setTimeout(() => { el("#kmxm").style.display = "block"; }, 120);
            if (mode === "invisible-roster") {
              el("#kmn-um-name").textContent = "Thông Thiên Kiếm Phái";
              el("#kmn-um-sub").innerHTML = '<span class="kmn-um-here">Đang ở</span>';
              el("#user-list").innerHTML = '<div class="user-row is-me">Khai thác: 6 phút</div>';
              el("#user-modal").style.cssText = "display:block;opacity:0";
            }
            if (mode === "wrong-mine") {
              grid.innerHTML = '<div class="mine is-current" data-mine-id="88"><div class="mine-name">Thiên</div><button class="leave-mine">Rời Khỏi</button></div>';
            }
          }, 125);
        }, 35);
      } else events.push("unexpected click");
    });
  }, mode);
  const q = structuredClone(twin);
  q.enabled = true;
  const start = q.steps.findIndex(s => s.script === pick);
  const end = q.steps.findIndex(s => s.selector === "body.jvz-km-self-seen");
  q.steps = q.steps.slice(start, end + 1);
  for (const step of q.steps) step.timeoutMs = step.action === "waitMilliseconds" ? 20 : 750;
  const session = createSession(ui, { baseUrl: "http://127.0.0.1", log: quiet, minActionDelayMs: 0, maxActionDelayMs: 1 });
  const outcome = await createQuestEngine({ log: quiet }).run(session, p, q);
  const actions = await ui.evaluate(() => window.actions);
  const expected = ["enter", "ready", "confirmed"];
  if (mode !== "rejected") expected.push("verification");
  if (mode !== "pending" && mode !== "rejected") expected.push("hidden");
  if (["verified", "stale", "stale-id", "stale-name", "roster-catches-up"].includes(mode)) expected.push("joined");
  assert.deepEqual(actions, expected, twin.id + " " + mode);
  if (mode === "verified" || mode === "roster-catches-up") {
    assert.equal(outcome.outcome, "completed", JSON.stringify(outcome));
    assert.equal(await ui.locator("#user-list .is-me").isVisible(), true);
    assert.equal(await ui.locator(".jvz-km-claim").getAttribute("data-mine-id"), "60");
    // The title can remain while a later roster update swaps just the actionable IDs.
    await ui.locator("#user-list [data-mine-id]").evaluateAll(rows => rows.forEach(b => b.dataset.mineId = "33"));
    const guarded = q.steps.find(s => s.until?.selector === "body.jvz-km-self-seen").steps[0];
    for (const step of [guarded, all.find(s => s.script?.includes("const doat ="))]) {
      await session.evaluate(step.script.replaceAll("{{minBonus}}", "0"));
    }
    assert.equal(await ui.locator(".jvz-km-claim,.jvz-km-doat").count(), 0);
  } else if (mode.startsWith("stale")) {
    assert.equal(outcome.outcome, "onCooldown", JSON.stringify(outcome));
    assert.equal(outcome.cooldownSeconds, 60);
    assert.equal(await ui.locator(".jvz-km-claim,.jvz-km-doat").count(), 0);
  } else if (mode === "pending" || mode === "reappeared") {
    assert.equal(outcome.outcome, "onCooldown");
    assert.equal(outcome.cooldownSeconds, 300);
    assert.match(outcome.message, /xác minh/);
  } else assert.equal(outcome.outcome, "failed", mode);
  assert.notEqual(outcome.dailyCapReached, true);
  assert.equal(outcome.dailyMarks, undefined);
  await ui.close();
}
console.log("PASS: delayed Vào Mỏ, verification and automatic join, deferral, rejection and stale/hidden rosters for both tiers.");
}finally{await browser.close();}
