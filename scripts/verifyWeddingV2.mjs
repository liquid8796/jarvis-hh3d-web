#!/usr/bin/env node
// Offline real-engine fixtures reconstructed from the 25/11 recording.
// No live credentials, game traffic, currency spending, or captured private data.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { chromium } from "playwright-core";
import { createQuestEngine } from "../src/lib/quest-engine/engine.mjs";
import { createSession } from "../src/lib/quest-engine/session.mjs";
import { loadProfile } from "../src/lib/quest-engine/profile.mjs";

const ids = ["hy-su-duong", "hy-su-duong-thuong"];
const twins = ids.map(id => loadProfile().quests.find(q => q.id === id));
assert.equal(twins[0].requiresVip, true);
assert.equal(twins[1].requiresVip, false);
assert.deepEqual(twins[0].steps, twins[1].steps);
const html = body => "<!doctype html><meta charset='utf-8'><html lang='vi'><body>" + body + "</body></html>";
let fixture;
const escape = s => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const hall = () => html('<button class="tien-duyen-btn hy-su-btn">Hỷ Sự Đường</button><div id="wedding-now-modal" hidden><div id="wedding-now-body"></div></div><script>document.querySelector(".hy-su-btn").onclick=()=>{document.querySelector("#wedding-now-modal").hidden=false;setTimeout(()=>{document.querySelector("#wedding-now-body").innerHTML=' + JSON.stringify(fixture.rooms.map(r => '<div class="wedding-now-item"><p class="wedding-now-couple">Phòng '+r.id+'</p><p class="wedding-now-li-xi-status"><span class="li-xi-sent">Đã phát lì xì</span></p><p class="wedding-now-blessing-status">Trạng thái: <span class="'+(r.blessed?"blessed":"not-blessed")+'">'+(r.blessed?"Đã chúc":"Chưa chúc")+'</span></p><a class="wedding-now-btn'+(r.legacy?"":" tdwf-open")+'" href="'+(r.hongNhan?'/hong-nhan/':'/phong-cuoi')+'?id='+r.id+'">Vào Chúc Ngay</a></div>').join("")) + '},30)};</script>');
function room(r) {
 const options='<option value="">Chọn lời chúc mẫu…</option>'+(r.empty?"":'<option value="Chúc hai vị đạo hữu đồng tâm song tiến!">Thiên duyên vạn kiếp</option>');
 const form=r.legacy?'<div class="blessing-form" id="fixture-form"><select id="blessing-default-options">'+options+'</select><textarea id="blessing-message"></textarea><button class="blessing-button">Gửi Chúc Phúc</button></div>':'<div id="wed2"><div class="wed2-panel wed2-bless"><div class="wed2-bform-host"><div class="wed2-bform" id="fixture-form"><select class="wed2-select">'+options+'</select><textarea></textarea><div class="wed2-bform__foot"><span class="wed2-count">0/200</span><button class="wed2-btn wed2-btn--gold">Gửi Chúc Phúc</button></div></div></div></div></div>';
 const confirm=r.legacy?'<div id="confirm-modal"><h3>Xác Nhận Gửi Lời Chúc</h3><button class="custom-modal-button cancel">Hủy</button><button class="custom-modal-button confirm">Xác Nhận</button></div>':'<div class="wed2-layer"><div class="wed2-modal wed2-modal--confirm"><div class="wed2-modal__card"><div class="wed2-modal__head"><h2>Xác Nhận Gửi Lời Chúc</h2></div><div class="wed2-modal__body"><p class="wed2-confirm">Dùng '+(r.plainPrice?escape(r.price??"30 Tiên Ngọc"):"<b>"+escape(r.price??"30 Tiên Ngọc")+"</b>")+' để gửi lời chúc này?</p><div class="wed2-quote">Mẫu lời chúc đã chọn</div></div><div class="wed2-modal__foot"><button class="wed2-btn wed2-btn--soft">Hủy</button><button class="wed2-btn wed2-btn--gold" data-act="'+(r.wrongAction?"lixi-send-ok":"bless-ok")+'">Xác Nhận</button></div></div></div></div>';
 return html(form+'<script>const sel=document.querySelector("select"),box=document.querySelector("textarea"),form=document.querySelector("#fixture-form");sel.addEventListener("change",()=>{box.value=sel.value;const c=document.querySelector(".wed2-count");if(c)c.textContent=box.value.length+"/200"});form.querySelector("button").onclick=()=>{const host='+(r.portal?"document.body":'document.querySelector("#wed2")||document.body')+';host.insertAdjacentHTML("beforeend",'+JSON.stringify(confirm)+');'+(r.animated?'const modal=host.querySelector(".wed2-modal--confirm");modal.style.opacity="0";modal.style.transition="opacity .22s";setTimeout(()=>{modal.classList.add("is-in");modal.style.opacity="1"},450);':'')+'const buttons=host.querySelectorAll("#confirm-modal button,.wed2-modal--confirm button");buttons[0].onclick=()=>{window.__cancelled=true};buttons[1].onclick=async()=>{buttons[1].disabled=true;buttons[1].textContent="Đang gửi…";form.style.display="none";const response=await fetch('+JSON.stringify(r.hongNhan?"/wp-json/hh3d/v1/hong-nhan/bless":"/wp-json/hh3d/v1/action")+',{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({'+(r.hongNhan?'':'action:"hh3d_add_blessing",')+'wedding_room_id:'+JSON.stringify(r.id)+',message:box.value})});const data=await response.json();(document.querySelector("#confirm-modal")||document.querySelector(".wed2-layer")).remove();if(data.success){const toast=document.createElement("div");toast.textContent="Lời chúc phúc đã gửi thành công";host.append(toast)}}};</script>');
}
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,"http://localhost");
 res.setHeader("content-type","text/html; charset=utf-8");
 if(u.pathname==="/tien-duyen")return res.end(hall());
 if(u.pathname==="/phong-cuoi" || u.pathname==="/hong-nhan/"){
   const r=fixture.rooms.find(r=>r.id===u.searchParams.get("id"));
   if(!r){res.statusCode=404;return res.end("not found")}
   fixture.visits.push({id:r.id,path:u.pathname,embed:u.searchParams.get("nv_embed")});
   assert.equal(u.pathname,r.hongNhan?"/hong-nhan/":"/phong-cuoi");
   if(!r.legacy && u.searchParams.get("nv_embed")!=="1"){res.statusCode=503;return res.end("missing recorded embed mode")}
   return res.end(room(r));
 }
 if(["/wp-json/hh3d/v1/action","/wp-json/hh3d/v1/hong-nhan/bless"].includes(u.pathname) && req.method==="POST"){
   let body="";for await(const chunk of req)body+=chunk;
   const p=JSON.parse(body);const id=String(p.wedding_room_id),r=fixture.rooms.find(r=>r.id===id);
   fixture.requests.push({id,path:u.pathname,action:p.action,message:p.message});
   const success=!!r&&!r.reject&&!r.blessed&&u.pathname===(r.hongNhan?"/wp-json/hh3d/v1/hong-nhan/bless":"/wp-json/hh3d/v1/action")&&(r.hongNhan?p.action===undefined:p.action==="hh3d_add_blessing")&&!!p.message;
   await new Promise(resolve=>setTimeout(resolve,80));
   if(success)r.blessed=true;
   res.setHeader("content-type","application/json");
   return res.end(JSON.stringify({success,message:success?"Lời chúc đã được gửi thành công, cảm tạ đạo hữu!":"Không thể gửi lời chúc"}));
 }
 res.end("fixture");
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const baseUrl="http://127.0.0.1:"+server.address().port;
let browser;
const shorten = steps => {for(const s of steps){if(s.action==="waitMilliseconds")s.timeoutMs=30;else if(s.timeoutMs)s.timeoutMs=Math.min(s.timeoutMs,1100);if(s.steps)shorten(s.steps)}};
async function runCase(name,id,rooms,want,{filter,failed=false,reason}={}){
 fixture={rooms:structuredClone(rooms),requests:[],visits:[]};
 const page=await browser.newPage();
 // Explicitly prevent any request outside this isolated local fixture.
 await page.route("**/*",route=>route.request().url().startsWith(baseUrl+"/")?route.continue():route.abort());
 const infos=[];
 const log={info:(_s,m)=>infos.push(m),warning:(_s,m)=>infos.push(m),debug:()=>{}};
 const session=createSession(page,{baseUrl,minActionDelayMs:0,maxActionDelayMs:1,log:{info:()=>{},warning:()=>{},debug:()=>{}}});
 const q=structuredClone(twins.find(q=>q.id===id));q.enabled=true;shorten(q.steps);
 if(filter)q.options.find(o=>o.key==="blessFilter").selectedValue=filter;
 try{
   const outcome=await createQuestEngine({log}).run(session,{dailyQuestPath:"/"},q);
   const entries=await page.evaluate(()=>JSON.parse(sessionStorage.getItem("__jvz_hy_su_log")||"[]"));
   assert.deepEqual(fixture.requests.map(x=>x.id),want,name+" POST count/identity");
   assert(fixture.requests.every(x=>{const r=rooms.find(r=>r.id===x.id);return x.path===(r.hongNhan?"/wp-json/hh3d/v1/hong-nhan/bless":"/wp-json/hh3d/v1/action")&&(r.hongNhan?x.action===undefined:x.action==="hh3d_add_blessing")&&x.message?.length>0}),name+" recorded request body");
   assert(!fixture.visits.some(v=>!rooms.find(r=>r.id===v.id).legacy&&v.embed!=="1"),name+" embed");
   assert.equal(outcome.outcome==="failed",failed,name+" "+outcome.outcome+" "+outcome.message+" "+JSON.stringify(entries));
   assert.equal(entries.filter(x=>x.state==="ok").length,rooms.filter(r=>want.includes(r.id)&&!r.reject).length,name+" authoritative hall verdict");
   assert.equal(new Set(fixture.requests.map(x=>x.id)).size,fixture.requests.length,name+" no repeated spend");
   if(reason)assert(entries.some(e=>e.why.includes(reason)),name+" exact rejection reason: "+JSON.stringify(entries));
   console.log("PASS",name,JSON.stringify(entries.map(e=>({state:e.state,roomId:e.roomId}))));
 }finally{await page.close()}
}
try {
 browser=await chromium.launch({headless:true,...(process.env.JARVIS_SMOKE_BROWSER_PATH?{executablePath:process.env.JARVIS_SMOKE_BROWSER_PATH}:{channel:"chromium"})});
 for(const id of ids)await runCase(id+" v2 Đạo Lữ + Hồng Nhan",id,[{id:"101"},{id:"102",hongNhan:true}],["101","102"]);
 await runCase("already blessed even with a stale form",ids[0],[{id:"103",blessed:true}],[],{filter:".blessed"});
 await runCase("wrong price does not confirm",ids[1],[{id:"104",price:"300 Tiên Ngọc"}],[],{failed:true});
 await runCase("disabled/hidden send before failed response does not imply success",ids[1],[{id:"105",reject:true}],["105"],{failed:true});
 await runCase("no usable template does not send",ids[1],[{id:"106",empty:true}],[],{failed:true});
 await runCase("legacy room still works",ids[0],[{id:"107",legacy:true}],["107"]);
 await runCase("Hong Nhan portal dialog with plain exact cost",ids[1],[{id:"110",hongNhan:true,portal:true,plainPrice:true}],["110"]);
 await runCase("Hong Nhan portal dialog rejects 130 Tiên Ngọc",ids[0],[{id:"111",hongNhan:true,portal:true,plainPrice:true,price:"130 Tiên Ngọc"}],[],{failed:true});
 for(const id of ids)await runCase(id+" animated confirm modal",id,[{id:"112",hongNhan:true,animated:true}],["112"]);
 await runCase("wrong data-act cannot send",ids[0],[{id:"113",wrongAction:true}],[],{failed:true,reason:"wrong-confirm-action"});
 await runCase("one failed room does not stop next room",ids[0],[{id:"108",reject:true},{id:"109"}],["108","109"]);
 console.log("PASS 13 wedding scenarios: both room types, animated modal readiness, semantic action and price guard, legacy compatibility.");
} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
