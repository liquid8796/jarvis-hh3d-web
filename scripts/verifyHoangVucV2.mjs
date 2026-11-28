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
 const claim=document.querySelector(".hv2-modal--claim");
 claim.addEventListener("click",e=>{if(e.target.closest("[data-act=close]"))location.reload()});
 card.addEventListener("click",e=>{if(e.target.closest("[data-act=result-close]")){card.classList.remove("is-on");window.__closed=(window.__closed||0)+1}});
 if(document.querySelector(".hv2-loading"))setTimeout(()=>document.querySelector(".hv2-loading").remove(),150);
 seal.addEventListener("click",async()=>{
   if(seal.dataset.state==="claim"){
     const response=await fetch("/wp-admin/admin-ajax.php",{method:"POST",body:new URLSearchParams({action:"claim_chest",nonce:"fixture"})});
     const x=await response.json();
     if(!x.success)return;
     if(!x.data?.noCredit)claim.querySelector(".hv2-modal__sub").textContent="Đã cộng vào tài khoản";
     claim.classList.add("is-on");
     return;
   }
   const response=await fetch("/wp-content/themes/halimmovies-child/hh3d-ajax.php",{method:"POST",body:new URLSearchParams({action:"3bcf73de",boss_id:"fixture"})});
   const x=await response.json();
   if(!x.success)return;
   if(!x.data.noCount)seal.querySelectorAll(".hv2-seal__pips > i").forEach((i,n)=>i.classList.toggle("is-on",n<x.data.remaining_attacks));
   if(!x.data.noCooldown){seal.dataset.state=x.data.remaining_attacks===0?"empty":"cooldown";seal.querySelector(".hv2-seal__label").textContent=x.data.remaining_attacks===0?"Hết Lượt":"Hồi Chiêu";seal.querySelector(".hv2-seal__sub").textContent=x.data.remaining_attacks===0?"Còn 0 lượt":x.data.cooldown}
   if(!x.data.noResult){card.innerHTML='<button class="hv2-result__x" data-act="result-close" aria-label="Đóng">×</button><div class="hv2-result__dmg"><small>Tổng sát thương</small><b>479</b></div><div class="hv2-result__loot">x12 Tinh Huyết</div>';card.classList.add("is-on")}
 });
}
function html(f) {
 const isClaim=f.claim && !f.newBoss;
 const state=isClaim?"claim":f.state??"ready", label=isClaim?"Nhận Thưởng":f.label??(state==="cooldown"?"Hồi Chiêu":state==="empty"?"Hết Lượt":"Xuất Chiêu"), sub=isClaim?"Kỳ trước":f.sub??(state==="cooldown"?"14:54":"Còn "+f.remaining+" lượt");
 const stale=f.stale?'<button class="hv2-result__x" data-act="result-close" aria-label="Đóng">×</button><div class="hv2-result__dmg"><b>999</b></div>':'';
 return '<!doctype html><meta charset="utf-8"><html lang="vi"><body><div id="hv2"><section class="hv2-arena"><div class="hv2-hud"><button class="hv2-seal" data-act="seal" data-state="'+state+'" '+(f.disabled?'disabled':'')+'><span class="hv2-seal__pips">'+(f.badPips?'':pips(f.remaining))+'</span><b class="hv2-seal__label">'+label+'</b><small class="hv2-seal__sub">'+sub+'</small></button></div><div class="hv2-result'+(f.stale?' is-on':'')+'">'+stale+'</div>'+(f.loading?'<div class="hv2-loading">Đang triệu hồi…</div>':'')+'</section></div><div class="hv2-layer"><div class="hv2-modal hv2-modal--claim'+(f.staleClaim&&!f.newBoss?' is-on':'')+'" role="dialog"><div class="hv2-modal__card"><div class="hv2-modal__head"><h2>Phần thưởng kỳ trước</h2><span class="hv2-modal__sub">'+(f.staleClaim?'Đã cộng vào tài khoản':'')+'</span><button class="hv2-modal__x" data-act="close" aria-label="Đóng">×</button></div><div class="hv2-tiles"><div class="hv2-tile"><b>900</b><span>Tu Vi</span></div><div class="hv2-tile"><b>390</b><span>Tinh Thạch</span></div><div class="hv2-tile"><b>x120</b><span>Tinh Huyết</span></div><div class="hv2-tile"><b>300</b><span>Tiên Ngọc</span></div></div><div class="hv2-modal__foot"><button data-act="reload">Khiêu chiến Thần Thú mới</button></div></div></div></div><style>.hv2-modal--claim:not(.is-on){display:none}.hv2-modal--claim{padding:12px}.hv2-result:not(.is-on){display:none}.hv2-result{padding:10px}.hv2-seal__pips i{display:inline-block;width:5px;height:5px}</style><script>('+initPage.toString()+')();</script></body></html>';
}
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,"http://localhost");
 if(u.pathname.endsWith("/wp-admin/admin-ajax.php")){
   let body="";for await(const chunk of req)body+=chunk;
   assert.equal(new URLSearchParams(body).get("action"),"claim_chest");
   fixture.claimHits++;
   res.setHeader("content-type","application/json");
   if(fixture.rejectClaim)return res.end(JSON.stringify({error:"fixture rejected"}));
   fixture.claimed=true;
   return res.end(JSON.stringify({success:"Phần thưởng đã được nhận.",total_rewards:{tu_vi:900,tinh_thach:390,tinh_huyet:120,tien_ngoc:300},data:{noCredit:fixture.noCredit}}));
 }
 if(u.pathname.endsWith("hh3d-ajax.php")){
   let body=""; for await(const chunk of req)body+=chunk;
   assert.equal(new URLSearchParams(body).get("action"),"3bcf73de");
   fixture.hits++;
   await new Promise(r=>setTimeout(r,120));
   res.setHeader("content-type","application/json");
   return res.end(JSON.stringify(fixture.reject?{success:false,data:{status:"failed"}}:{success:true,data:{status:"completed",remaining_attacks:Math.max(0,fixture.remaining-1),damage:479,drop_result:{item_type:"tinh_huyet",quantity:12},cooldown:fixture.cooldown??"14:54",noCount:fixture.noCount,noCooldown:fixture.noCooldown,noResult:fixture.noResult}}));
 }
 res.setHeader("content-type","text/html; charset=utf-8");
 if(fixture.visits++>0 && (fixture.claimed||fixture.staleClaim) && !fixture.stuckClaim)fixture.newBoss=true;
 res.end(html(fixture));
});
server.listen(0,"127.0.0.1");await once(server,"listening");
const baseUrl="http://127.0.0.1:"+server.address().port;
let browser;
function shorten(steps){for(const s of steps){if(s.action==="repeat"&&s.until?.selector==="body.jvz-hv2-accepted"){s.maxIterations=10;s.maxSeconds=8}if(s.action==="waitMilliseconds")s.timeoutMs=80;else if(s.action==="waitForCondition")s.timeoutMs=Math.min(s.timeoutMs,1200);if(s.steps)shorten(s.steps)}}
async function run(name,id,config,want){
 fixture={...config,hits:0,claimHits:0,visits:0};
 const page=await browser.newPage();
 await page.route("**/*",r=>r.request().url().startsWith(baseUrl+"/")?r.continue():r.abort());
 const logs=[];
 const log={info:(_s,m)=>logs.push(m),warning:(_s,m)=>logs.push(m),debug:()=>{}};
 const session=createSession(page,{baseUrl,minActionDelayMs:0,maxActionDelayMs:1,log:{info:()=>{},warning:()=>{},debug:()=>{}}});
 const quest=structuredClone(quests.find(q=>q.id===id));quest.enabled=true;shorten(quest.steps);
 try{
   const out=await createQuestEngine({log}).run(session,{dailyQuestPath:"/"},quest);
   assert.equal(fixture.hits,want.hits,name+" exact click count");
   assert.equal(fixture.claimHits,want.claimHits??0,name+" exact claim count");
   if(want.reward)assert(logs.some(m=>m.includes("900 Tu Vi")&&m.includes("390 Tinh Thạch")&&m.includes("x120 Tinh Huyết")&&m.includes("300 Tiên Ngọc")),name+" reward log");
   if(want.visits!==undefined)assert.equal(fixture.visits,want.visits,name+" exact page visits");
   assert.equal(out.outcome,want.outcome,name+" "+JSON.stringify(out));
   if(want.cooldown!==undefined)assert.equal(out.cooldownSeconds,want.cooldown,name+" real timer");
   assert.equal(out.dailyCapReached===true,!!want.cap,name+" daily cap");
   if(want.loot)assert(logs.some(m=>m.includes("479")&&m.includes("x12 Tinh Huyết")),name+" reward log");
   if(want.close!==undefined)assert.equal(await page.evaluate(()=>window.__closed||0),want.close,name+" close result");
   console.log("PASS",name,JSON.stringify({hits:fixture.hits,claims:fixture.claimHits,visits:fixture.visits,outcome:out.outcome,cooldown:out.cooldownSeconds,cap:out.dailyCapReached}));
 }finally{await page.close()}
}
try{
 browser=await chromium.launch({headless:true,...(process.env.JARVIS_SMOKE_BROWSER_PATH?{executablePath:process.env.JARVIS_SMOKE_BROWSER_PATH}:{})});
 for(const id of ids){
   const cd=id==="hoang-vuc"?"07:19":"14:54";
   await run(id+" recorded direct attack",id,{remaining:5,cooldown:cd,loading:true},{hits:1,outcome:"completed",cooldown:id==="hoang-vuc"?439:894,loot:true,close:1});
   await run(id+" claim then new boss attack",id,{remaining:5,claim:true,cooldown:cd,loading:true},{hits:1,claimHits:1,visits:2,outcome:"completed",cooldown:id==="hoang-vuc"?439:894,reward:true,loot:true,close:1});
   await run(id+" claim then new boss cooldown",id,{remaining:4,claim:true,state:"cooldown",sub:cd},{hits:0,claimHits:1,visits:2,outcome:"onCooldown",cooldown:id==="hoang-vuc"?439:894,reward:true});
   await run(id+" already open reward dialog",id,{remaining:5,claim:true,staleClaim:true,cooldown:cd},{hits:1,claimHits:0,visits:2,outcome:"completed",cooldown:id==="hoang-vuc"?439:894,reward:true});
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
 await run("reward request rejected",ids[0],{remaining:5,claim:true,rejectClaim:true},{hits:0,claimHits:1,outcome:"failed"});
 await run("reward dialog without credit confirmation",ids[1],{remaining:5,claim:true,noCredit:true},{hits:0,claimHits:1,outcome:"failed"});
 await run("next arena remains claim after reload",ids[1],{remaining:5,claim:true,stuckClaim:true},{hits:0,claimHits:1,outcome:"failed"});
 console.log("PASS 24 Hoang Vuc v2 scenarios (recorded reward UI + attack regressions)");
}finally{if(browser)await browser.close();server.close();await once(server,"close")}
