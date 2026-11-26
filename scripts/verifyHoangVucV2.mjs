#!/usr/bin/env node
// Real browser, local fixture derived from 26/11 recording. No live game traffic.
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { chromium } from "playwright-core";
import { createQuestEngine } from "../src/lib/quest-engine/engine.mjs";
import { createSession } from "../src/lib/quest-engine/session.mjs";
import { loadProfile } from "../src/lib/quest-engine/profile.mjs";

const ids=["hoang-vuc","hoang-vuc-thuong"];
const quests=ids.map(id=>loadProfile().quests.find(q=>q.id===id));
assert.deepEqual(quests[0].steps,quests[1].steps);
assert.equal(quests[0].fallbackCooldownSeconds,450);
assert.equal(quests[1].fallbackCooldownSeconds,900);
let fixture;
const pips=n=>Array.from({length:5},(_,i)=>'<i class="'+(i<n?'is-on':'')+'"></i>').join('');
function initPage(){
 const seal=document.querySelector(".hv2-seal");
 const card=document.querySelector(".hv2-result");
 card.addEventListener("click",e=>{if(e.target.closest("[data-act=result-close]")){card.classList.remove("is-on");window.__closed=(window.__closed||0)+1}});
 if(document.querySelector(".hv2-loading"))setTimeout(()=>document.querySelector(".hv2-loading").remove(),150);
 seal.addEventListener("click",async()=>{
   const response=await fetch("/wp-content/themes/halimmovies-child/hh3d-ajax.php",{method:"POST",body:new URLSearchParams({action:"3bcf73de",boss_id:"fixture"})});
   const x=await response.json();
   if(!x.success)return;
   if(!x.data.noCount)seal.querySelectorAll(".hv2-seal__pips > i").forEach((i,n)=>i.classList.toggle("is-on",n<x.data.remaining_attacks));
   if(!x.data.noCooldown){seal.dataset.state=x.data.remaining_attacks===0?"empty":"cooldown";seal.querySelector(".hv2-seal__label").textContent=x.data.remaining_attacks===0?"Hết Lượt":"Hồi Chiêu";seal.querySelector(".hv2-seal__sub").textContent=x.data.remaining_attacks===0?"Còn 0 lượt":x.data.cooldown}
   if(!x.data.noResult){card.innerHTML='<button class="hv2-result__x" data-act="result-close" aria-label="Đóng">×</button><div class="hv2-result__dmg"><small>Tổng sát thương</small><b>479</b></div><div class="hv2-result__loot">x12 Tinh Huyết</div>';card.classList.add("is-on")}
 });
}
function html(f) {
 const state=f.state??"ready", label=f.label??(state==="cooldown"?"Hồi Chiêu":state==="empty"?"Hết Lượt":"Xuất Chiêu"), sub=f.sub??(state==="cooldown"?"14:54":"Còn "+f.remaining+" lượt");
 const stale=f.stale?'<button class="hv2-result__x" data-act="result-close" aria-label="Đóng">×</button><div class="hv2-result__dmg"><b>999</b></div>':'';
 return '<!doctype html><meta charset="utf-8"><html lang="vi"><body><div id="hv2"><section class="hv2-arena"><div class="hv2-hud"><button class="hv2-seal" data-act="seal" data-state="'+state+'" '+(f.disabled?'disabled':'')+'><span class="hv2-seal__pips">'+(f.badPips?'':pips(f.remaining))+'</span><b class="hv2-seal__label">'+label+'</b><small class="hv2-seal__sub">'+sub+'</small></button></div><div class="hv2-result'+(f.stale?' is-on':'')+'">'+stale+'</div>'+(f.loading?'<div class="hv2-loading">Đang triệu hồi…</div>':'')+'</section></div><style>.hv2-result:not(.is-on){display:none}.hv2-result{padding:10px}.hv2-seal__pips i{display:inline-block;width:5px;height:5px}</style><script>('+initPage.toString()+')();</script></body></html>';
}
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,"http://localhost");
 if(u.pathname.endsWith("hh3d-ajax.php")){
   let body=""; for await(const chunk of req)body+=chunk;
   assert.equal(new URLSearchParams(body).get("action"),"3bcf73de");
   fixture.hits++;
   await new Promise(r=>setTimeout(r,120));
   res.setHeader("content-type","application/json");
   return res.end(JSON.stringify(fixture.reject?{success:false,data:{status:"failed"}}:{success:true,data:{status:"completed",remaining_attacks:Math.max(0,fixture.remaining-1),damage:479,drop_result:{item_type:"tinh_huyet",quantity:12},cooldown:fixture.cooldown??"14:54",noCount:fixture.noCount,noCooldown:fixture.noCooldown,noResult:fixture.noResult}}));
 }
 res.setHeader("content-type","text/html; charset=utf-8");
 res.end(html(fixture));
});
server.listen(0,"127.0.0.1");await once(server,"listening");
const baseUrl="http://127.0.0.1:"+server.address().port;
let browser;
function shorten(steps){for(const s of steps){if(s.action==="repeat"&&s.until?.selector==="body.jvz-hv2-accepted"){s.maxIterations=10;s.maxSeconds=8}if(s.action==="waitMilliseconds")s.timeoutMs=80;else if(s.action==="waitForCondition")s.timeoutMs=Math.min(s.timeoutMs,1200);if(s.steps)shorten(s.steps)}}
async function run(name,id,config,want){
 fixture={...config,hits:0};
 const page=await browser.newPage();
 await page.route("**/*",r=>r.request().url().startsWith(baseUrl+"/")?r.continue():r.abort());
 const logs=[];
 const log={info:(_s,m)=>logs.push(m),warning:(_s,m)=>logs.push(m),debug:()=>{}};
 const session=createSession(page,{baseUrl,minActionDelayMs:0,maxActionDelayMs:1,log:{info:()=>{},warning:()=>{},debug:()=>{}}});
 const quest=structuredClone(quests.find(q=>q.id===id));quest.enabled=true;shorten(quest.steps);
 try{
   const out=await createQuestEngine({log}).run(session,{dailyQuestPath:"/"},quest);
   assert.equal(fixture.hits,want.hits,name+" exact click count");
   assert.equal(out.outcome,want.outcome,name+" "+JSON.stringify(out));
   if(want.cooldown!==undefined)assert.equal(out.cooldownSeconds,want.cooldown,name+" real timer");
   assert.equal(out.dailyCapReached===true,!!want.cap,name+" daily cap");
   if(want.loot)assert(logs.some(m=>m.includes("479")&&m.includes("x12 Tinh Huyết")),name+" reward log");
   if(want.close!==undefined)assert.equal(await page.evaluate(()=>window.__closed||0),want.close,name+" close result");
   console.log("PASS",name,JSON.stringify({hits:fixture.hits,outcome:out.outcome,cooldown:out.cooldownSeconds,cap:out.dailyCapReached}));
 }finally{await page.close()}
}
try{
 browser=await chromium.launch({headless:true,...(process.env.JARVIS_SMOKE_BROWSER_PATH?{executablePath:process.env.JARVIS_SMOKE_BROWSER_PATH}:{})});
 for(const id of ids){
   const cd=id==="hoang-vuc"?"07:19":"14:54";
   await run(id+" recorded direct attack",id,{remaining:5,cooldown:cd,loading:true},{hits:1,outcome:"completed",cooldown:id==="hoang-vuc"?439:894,loot:true,close:1});
   await run(id+" existing cooldown",id,{remaining:4,state:"cooldown",sub:cd},{hits:0,outcome:"onCooldown",cooldown:id==="hoang-vuc"?439:894});
   await run(id+" final attack",id,{remaining:1},{hits:1,outcome:"alreadyDone",cap:true,loot:true,close:1});
   await run(id+" already exhausted",id,{remaining:0,state:"empty"},{hits:0,outcome:"alreadyDone",cap:true});
 }
 await run("server rejection no reattack",ids[0],{remaining:5,reject:true},{hits:1,outcome:"failed"});
 await run("cooldown/result with unchanged pips cannot prove attack",ids[1],{remaining:5,noCount:true},{hits:1,outcome:"failed"});
 await run("count drop without cooldown or result",ids[1],{remaining:5,noCooldown:true,noResult:true},{hits:1,outcome:"failed"});
 await run("inconsistent remaining text",ids[1],{remaining:5,sub:"Còn 4 lượt"},{hits:0,outcome:"failed"});
 await run("disabled seal",ids[1],{remaining:5,disabled:true},{hits:0,outcome:"failed"});
 await run("malformed pips not daily cap",ids[1],{remaining:0,state:"empty",badPips:true},{hits:0,outcome:"failed"});
 await run("stale result closed before attack",ids[1],{remaining:5,stale:true},{hits:1,outcome:"completed",cooldown:894,loot:true,close:2});
 console.log("PASS 15 Hoang Vuc v2 scenarios");
}finally{if(browser)await browser.close();server.close();await once(server,"close")}
