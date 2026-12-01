#!/usr/bin/env node
// Tier bar is reconstructed from recording khoang-mach-20261201-220818/dom/01-load.html.
// Exercise the actual engine and native Chromium clicks against an offline fixture.
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { createQuestEngine } from "../src/lib/quest-engine/engine.mjs";
import { createSession } from "../src/lib/quest-engine/session.mjs";
const profile=JSON.parse(readFileSync(new URL("../src/lib/quest-engine/profile.json",import.meta.url),"utf8"));
const twins=profile.quests.filter(q=>["khoang-mach","khoang-mach-thuong"].includes(q.id));
assert.equal(twins.length,2);
assert.deepEqual(twins[0].steps,twins[1].steps);
const keys=["gold","silver","copper"];
const labels=["Thượng","Trung","Hạ (Tân Thủ)"];
const cls={gold:"class-khoang-vang",silver:"class-khoang-bac",copper:"class-khoang-dong"};
const exe=[process.env.JARVIS_SMOKE_BROWSER_PATH,chromium.executablePath(),"C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(x=>x&&existsSync(x));
assert.ok(exe,"Local Chromium missing");
const browser=await chromium.launch({executablePath:exe,headless:true});
try {
 const page=await browser.newPage();
 await page.route("**/*",r=>r.abort());
 const logs=[];
 const log={info:(_s,m)=>logs.push(m),warning:(_s,m)=>logs.push(m),debug:(_s,m)=>logs.push(m??_s)};
 const session=createSession(page,{baseUrl:"http://127.0.0.1",log,minActionDelayMs:0,maxActionDelayMs:1});
 const engine=createQuestEngine({log});
 const cases=[
  {name:"first native click has no effect; second switches",want:2,active:"gold",ignore:1,clicks:2},
  {name:"already selected, no repeat click",want:2,active:"silver",clicks:0},
  {name:"button order changes",want:2,active:"gold",order:["silver","gold","copper"],clicks:1},
  {name:"aria selection arrives before grid; wait for correct grid",want:2,active:"gold",delay:250,clicks:1},
  {name:"select gold",want:1,active:"silver",clicks:1},
  {name:"select copper",want:3,active:"gold",clicks:1},
  {name:"legacy index without semantic attributes",want:2,active:"gold",legacy:true,clicks:1},
  {name:"server never loads requested grid",want:2,active:"gold",badGrid:true,failed:true,clicks:3},
 ];
 for(const [i,f] of cases.entries()){
  const order=f.order??keys;
  const buttons=order.map(k=>'<button type="button" class="mine-type-button '+(f.legacy?"":"kmn-tier kmn-tier--"+k+" ")+(k===f.active?"active":"")+'"'+(f.legacy?'':' data-mine-type="'+k+'" aria-pressed="'+(k===f.active)+'"')+'><span>'+labels[keys.indexOf(k)]+'</span></button>').join("");
  const markup='<div id="'+(f.legacy?"legacy":"kmn")+'"><div class="mine-buttons kmn-tiers">'+buttons+'</div><div id="mine-list" class="mines kmn-grid"><div class="mine '+cls[f.active]+'">Initial mine</div></div><div id="shop-container" style="display:none"></div></div>';
  await page.setContent(markup);
  await page.evaluate(({f,keys,cls})=>{
   window.tierClicks=[];
   const buttons=[...document.querySelectorAll(".mine-buttons > button")];
   const actual=b=>b.dataset.mineType||keys[buttons.indexOf(b)];
   for(const b of buttons)b.onclick=e=>{
    if(!e.isTrusted)throw Error("untrusted input");
    const k=actual(b);window.tierClicks.push(k);
    if(window.tierClicks.length<=(f.ignore||0))return;
    for(const x of buttons){x.classList.toggle("active",x===b);if(!f.legacy)x.setAttribute("aria-pressed",String(x===b));}
    if(f.badGrid)return;
    setTimeout(()=>{document.querySelector("#mine-list").innerHTML='<div class="mine '+cls[k]+'">Requested mine</div>';},f.delay||30);
   };
  },{f,keys,cls});
  const q=structuredClone(twins[i%2]);
  q.enabled=true;
  q.options.find(o=>o.key==="mineType").selectedValue=String(f.want);
  const end=q.steps.findIndex(s=>s.script?.includes("const nameOf ="));
  assert.ok(end>5);
  // Run the actual entry block, excluding navigation/cap check and all mutating mine actions.
  q.steps=q.steps.slice(5,end);
  const walk=steps=>{for(const s of steps){if(s.action==="waitForCondition")s.timeoutMs=Math.min(s.timeoutMs,900);if(s.action==="waitForSelector")s.timeoutMs=Math.min(s.timeoutMs,1000);if(s.action==="waitMilliseconds")s.timeoutMs=Math.min(s.timeoutMs,100);if(s.steps)walk(s.steps);}};
  walk(q.steps);
  logs.length=0;
  const result=await engine.run(session,{dailyQuestPath:"/"},q);
  const clicks=await page.evaluate(()=>window.tierClicks);
  assert.equal(result.outcome,f.failed?"failed":"completed",f.name+": "+JSON.stringify({result,clicks,logs:logs.slice(-10)}));
  assert.equal(clicks.length,f.clicks,f.name+" click count");
  assert.ok(clicks.every(k=>k===keys[f.want-1]),f.name+" clicked wrong tier");
  if(!f.failed){
   assert.equal(await page.locator("#mine-list .mine."+cls[keys[f.want-1]]).count(),1,f.name+" wrong grid");
  }
  console.log("PASS:",f.name);
 }
 console.log("PASS: all eight tier-selection regressions, no live requests");
} finally {await browser.close();}
