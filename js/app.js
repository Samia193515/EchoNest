const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const C=CONFIG,K=CATALOG,fmt=n=>C.currency+Math.round(n).toLocaleString(),get=(l,id)=>l.find(x=>(x.id||x)===id);
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const S={room:"Master Bedroom",rk:"bed",len:14,wid:12,style:"Scandinavian",light:"Some light",care:"A little time",goals:[],wall:null,floor:"Light wood",budget:C.budget.default,own:[],sel:new Set(),tab:"all",q:"",mode:null,bak:null,name:"Friend"};
/* saved plans now live on the server, one private list per user */
const store={list:[],get(){return this.list},
  async load(){try{this.list=(await api("/api/plans")).plans}catch(e){this.list=[]}},
  async add(d){const r=await api("/api/plans","POST",{plan:d});this.list=[r.plan,...this.list];return r.plan},
  async del(id){await api("/api/plans/"+id,"DELETE");this.list=this.list.filter(x=>x.id!=id)},
  async clear(){await api("/api/plans","DELETE");this.list=[]}};
const TABS={all:"🍃 All",materials:"🌱 Eco things",plants:"🪴 Plants",lighting:"💡 Lights",recycled:"♻️ Reuse old things",daylight:"☀️ Sunlight tips"},CK={m:"materials",p:"plants",l:"lighting",r:"recycled",d:"daylight"};
const GN={energy:"Energy Saving",money:"Low Cost",waste:"Upcycled",air:"Air Cleaner",calm:"Calming",nature:"Natural",water:"Water Saver",cozy:"Cozy"};
const all=()=>Object.values(K).flat(),area=()=>S.len*S.wid,lvl=()=>get(C.light,S.light).l,wallCol=()=>S.wall?get(C.colors,S.wall).c:get(C.styles,S.style).c,floorCol=()=>get(C.floors,S.floor).c;
const price=it=>it.sc?Math.round(it.price*Math.max(.6,area()/120)/100)*100:it.price,pf=it=>price(it)?fmt(price(it)):"Free",prof=()=>PROFILE[S.rk]||PROFILE.bed;
const lum=h=>{const[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return(.299*r+.587*g+.114*b)/255};
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)};

/* ---------- navigation ---------- */
const NAV=[["home","🏠","Dashboard"],["room","🆕","New Room Plan"],["results","🍃","Recommendations","all"],["results","🪴","Plants Advisor","plants"],["results","💡","Lighting Guide","lighting"],["plan","🧮","Budget Planner"],["demo","🧊","Room Makeover"],["saved","🔖","Saved Plans"],["settings","⚙️","Settings"],["help","❓","Help & Support"]];
const navList=()=>Auth.isAdmin()?[...NAV.slice(0,-3),["admin","🛡️","Admin Panel"],...NAV.slice(-3)]:NAV;
const order=["room","prefs","results","demo","plan"];let cur="home";
function go(v,tab){
  if(v==="admin"&&!Auth.isAdmin())v="home";
  if(tab)S.tab=tab;cur=v;
  $$(".view").forEach(s=>s.classList.toggle("on",s.id===v));const i=order.indexOf(v);$("#stepper").hidden=i<0;
  $$("#stepper li").forEach((li,k)=>{li.classList.toggle("act",k===i);li.classList.toggle("done",k<i)});
  $("#nav").innerHTML=navList().map(n=>`<a href="#" data-go="${n[0]}" ${n[3]?`data-tab="${n[3]}"`:""} class="${n[0]===v&&(!n[3]||(n[3]===S.tab)||(n[3]==="all"&&!["plants","lighting"].includes(S.tab)))?"on":""}"><span>${n[1]}</span>${n[2]}</a>`).join("");
  $("#sb").classList.remove("open");
  if(v==="home")renderHome();if(v==="results")renderItems();if(v==="plan")renderPlan();if(v==="saved")renderSaved();if(v==="demo")renderDemo();if(v==="admin")renderAdmin();if(v==="settings"){$("#nameIn").value=S.name;$("#accEmail").value=Auth.user.email}
  scrollTo({top:0,behavior:"smooth"});
}
document.addEventListener("click",e=>{const g=e.target.closest("[data-go]");if(g){e.preventDefault();go(g.dataset.go,g.dataset.tab)}});

/* ---------- option buttons ---------- */
function opts(el,list,key,mode,cb){
  el.innerHTML=list.map(o=>`<button type="button" class="opt" data-v="${o.id||o}">${o.c&&!o.icon?`<i class="dot" style="background:${o.c}"></i>`:`<span class="oi">${o.icon||""}</span>`}<span><b>${o.n||o.id||o}</b>${o.d?`<small>${o.d}</small>`:""}</span></button>`).join("");
  const sync=()=>$$(".opt",el).forEach(b=>b.classList.toggle("sel",mode===1?S[key].includes(b.dataset.v):S[key]===b.dataset.v));
  el.onclick=e=>{const b=e.target.closest(".opt");if(!b)return;const v=b.dataset.v;
    if(mode===1)S[key]=S[key].includes(v)?S[key].filter(x=>x!==v):[...S[key],v];else S[key]=(mode===2&&S[key]===v)?null:v;sync();cb&&cb(v)};
  sync();
}
function buildOpts(){
  const L=$("#len"),W=$("#wid"),upd=()=>{S.len=Math.max(5,+L.value||5);S.wid=Math.max(5,+W.value||5);$("#area").textContent=area()};
  opts($("#roomType"),C.rooms,"room",0,v=>{const r=get(C.rooms,v);S.rk=r.k;[L.value,W.value]=r.sz;upd()});
  opts($("#styleOpts"),C.styles,"style");opts($("#lightOpts"),C.light,"light");opts($("#careOpts"),C.care,"care");
  opts($("#goalOpts"),C.goals,"goals",1);opts($("#wallOpts"),C.colors,"wall",2);opts($("#ownOpts"),C.own,"own",1);
  L.value=S.len;W.value=S.wid;L.oninput=W.oninput=upd;upd();
}
function pickRoom(id){const r=get(C.rooms,id);S.room=id;S.rk=r.k;[S.len,S.wid]=r.sz;buildOpts();go("room")}
function setTheme(t){const v=C.themes[t];if(!v)return;const r=document.documentElement.style;r.setProperty("--pri",v[0]);r.setProperty("--pri-d",v[1]);r.setProperty("--soft",v[2]);
  $$("#themes button").forEach(b=>b.classList.toggle("on",b.dataset.t===t));ls.set("econest_theme",t)}
const who=()=>{$("#meName").textContent=$("#wName").textContent=S.name;$("#av").textContent=S.name[0].toUpperCase()};

/* ---------- smart rules ---------- */
const CARE=["No time","A little time","Some time","I love plants"],careN=()=>CARE.indexOf(S.care)<0?1:get(C.care,S.care).c;
function rel(it,p){p=p||{style:S.style,goals:S.goals};let s=it.score*.4;if(it.t&&it.t.includes(p.style))s+=14;s+=(it.g||[]).filter(x=>p.goals.includes(x)).length*9;if(it.needs&&S.own.includes(it.needs))s+=16;return s-price(it)/S.budget*20}
function why(it,p){p=p||{style:S.style,goals:S.goals};const r=[],gm=(it.g||[]).filter(x=>p.goals.includes(x));
  if(it.t&&it.t.includes(p.style))r.push(`fits ${p.style} look`);if(gm.length)r.push("helps you "+gm.map(x=>get(C.goals,x).n.toLowerCase()).join(" & "));
  if(it.needs&&S.own.includes(it.needs))r.push("uses what you already have");if(it.v==="plant")r.push("grows well in your light");
  if(it.score>=94)r.push("very eco-friendly");if(price(it)<=S.budget*.02)r.push("very low cost");return r.slice(0,3).join(" · ")}
function recs(){
  const ok=i=>!i.r||i.r.includes(S.rk),cn=careN(),L=lvl(),R={},q=S.q.trim().toLowerCase();
  R.materials=K.materials.filter(ok);R.plants=K.plants.filter(p=>ok(p)&&p.light.includes(L)&&p.c<=cn);R.lighting=K.lighting.filter(ok);
  R.recycled=K.recycled.filter(r=>ok(r)&&(!r.needs||S.own.includes(r.needs)));R.daylight=K.daylight.filter(d=>ok(d)&&d.light.includes(L));
  for(const k in R){if(q)R[k]=R[k].filter(i=>(i.n+" "+i.note).toLowerCase().includes(q));R[k]=R[k].map(i=>[i,rel(i)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
  R.all=Object.values(R).flat().map(i=>[i,rel(i)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,30);return R;
}
const chosen=()=>all().filter(i=>S.sel.has(i.id)),cost=()=>chosen().reduce((s,i)=>s+price(i),0);
const scoreOf=a=>{if(!a.length)return 0;return Math.min(100,Math.round(a.reduce((s,i)=>s+i.score,0)/a.length*.85+Math.min(15,S.own.length*3)))},score=()=>scoreOf(chosen());
/* the project's own engine: build a balanced, budget-safe set for any profile */
function pickSet(p,limit,again){
  const R=recs(),q={materials:3,plants:3,lighting:2,recycled:3,daylight:3},out=[];let tot=0;
  for(const k in q){let c=0;R[k].map(i=>[i,rel(i,p)+(again?Math.random()*16:0)]).sort((a,b)=>b[1]-a[1]).forEach(([i])=>{const pr=price(i);if(c<q[k]&&tot+pr<=limit){out.push(i);tot+=pr;c++}})}return out}
const myProf=()=>({style:S.style,goals:S.goals}),exProf=()=>({style:prof().style,goals:prof().goals});
function restoreLook(){if(S.bak){S.wall=S.bak.wall;S.floor=S.bak.floor;S.bak=null}}
function runMine(again){restoreLook();const a=pickSet(myProf(),S.budget,again);S.sel=new Set(a.map(i=>i.id));S.mode="mine";banner()}
function runExpert(again){if(!S.bak)S.bak={wall:S.wall,floor:S.floor};const p=prof();S.wall=p.wall;S.floor=p.floor;const a=pickSet(exProf(),S.budget*.9,again);S.sel=new Set(a.map(i=>i.id));S.mode="expert";banner()}
function banner(){
  if(!S.mode){["#sugBox","#sugBox2"].forEach(s=>$(s).hidden=true);return}
  const mine=pickSet(myProf(),S.budget),ex=pickSet(exProf(),S.budget*.9),p=prof(),c=chosen(),same=S.style===p.style;
  const m=S.mode==="expert"?`🧠 <b>EcoNest's best idea for a ${S.room.toLowerCase()}:</b> ${p.why} ${same?"Your style choice already matches — nice!":`I used <b>${p.style}</b> instead of ${S.style}, with ${p.wall.toLowerCase()} walls and ${p.floor.toLowerCase()} floor.`} <br><small>Compare → <b>Your answers:</b> ${fmt(mine.reduce((s,i)=>s+price(i),0))}, eco ${scoreOf(mine)} · <b>Expert:</b> ${fmt(ex.reduce((s,i)=>s+price(i),0))}, eco ${scoreOf(ex)}. You can still change anything.</small>`
   :`✨ <b>Best for your answers:</b> ${c.length} items for <b>${fmt(cost())}</b> (${fmt(S.budget-cost())} left), eco score <b>${score()}</b>. <br><small>Curious? EcoNest's own idea for this room scores eco ${scoreOf(ex)} — tap “EcoNest's best idea” to compare.</small>`;
  ["#sugBox","#sugBox2"].forEach(s=>{$(s).innerHTML=m;$(s).hidden=false});
}
/* Smart Check: finds answers that may not work and offers a fix */
function check(){
  const o=[],p=prof(),c=chosen(),L=lvl(),A=area();
  if(L==="Low"&&lum(wallCol())<.8)o.push({k:"warn",i:"🌑",t:"Dark walls in a dim room",d:`Your wall colour absorbs light and the room gets little sun. Light walls make the room feel bigger and save lamp electricity.`,b:"Use warm white",f:()=>S.wall="Warm white"});
  if(S.style!==p.style)o.push({k:"tip",i:"🎯",t:`${p.style} may suit a ${S.room.toLowerCase()} better`,d:p.why,b:`Use ${p.style}`,f:()=>S.style=p.style});
  if(S.budget<A*180)o.push({k:"warn",i:"💰",t:"Your budget is tight for this room",d:`${fmt(S.budget)} for ${A} sq ft is low. Reuse ideas and plants give the most value for money.`,b:"Focus on saving",f:()=>{S.goals=[...new Set([...S.goals,"money","waste"])]}});
  const hard=c.filter(i=>i.v==="plant"&&i.c>careN());if(hard.length)o.push({k:"warn",i:"🪴",t:"Plants that need more care than you can give",d:hard.map(i=>i.n).join(", ")+" need more attention than you said you have.",b:"Remove them",f:()=>hard.forEach(i=>S.sel.delete(i.id))});
  if(L==="Low"&&careN()>=2)o.push({k:"tip",i:"☁️",t:"Very few plants love dark rooms",d:"Even if you enjoy plants, this room will do best with Snake plant, ZZ plant or Money plant. We hide plants that won't survive."});
  const un=S.own.length&&!c.some(i=>i.needs)&&K.recycled.filter(r=>r.needs&&S.own.includes(r.needs));if(un&&un.length)o.push({k:"tip",i:"♻️",t:"You own things we can reuse",d:`You have items for ${un.length} free-or-cheap ideas (like ${un[0].n}). Reusing saves money and waste.`,b:"Add reuse ideas",f:()=>un.slice(0,3).forEach(i=>S.sel.add(i.id))});
  if(A<80&&c.some(i=>["m1","m8"].includes(i.id)))o.push({k:"warn",i:"📏",t:"Big furniture in a small room",d:`At ${A} sq ft, a large furniture set may feel crowded. Choose compact pieces.`,b:"Remove big items",f:()=>["m1","m8"].forEach(x=>S.sel.delete(x))});
  if(S.rk==="balcony"&&L==="Low")o.push({k:"tip",i:"🌇",t:"Balconies are usually sunny",d:"Please double-check the sunlight answer — most balconies get plenty of sun, which opens up many more plants."});
  if(cost()>S.budget)o.push({k:"warn",i:"📈",t:`Over budget by ${fmt(cost()-S.budget)}`,d:"Remove the most expensive item or swap it for a cheaper idea.",b:"Remove priciest",f:()=>{const m=chosen().sort((a,b)=>price(b)-price(a))[0];S.sel.delete(m.id)}});
  return o;
}
let CHK=[];
function renderChecks(){CHK=check().slice(0,4);const n=check().length;$("#bellN").textContent=n;$("#bellN").hidden=!n;
  $("#checks").innerHTML=CHK.length?`<div class="ck-h">🔍 Smart Check <small>— EcoNest reviewed your answers</small></div>`+CHK.map((x,i)=>`<div class="chk ${x.k}"><span>${x.i}</span><div><b>${x.t}</b><p>${x.d}</p></div>${x.b?`<button class="btn sm" data-fix="${i}">${x.b}</button>`:""}</div>`).join(""):"";
  $("#checks").onclick=e=>{const b=e.target.dataset.fix;if(b!==undefined){CHK[b].f();toast("Done ✓");renderItems()}}}

/* ---------- ideas page ---------- */
const catOf=it=>CK[it.id[0]],TAG={materials:"Eco-Friendly",plants:"Easy to Grow",lighting:"Energy Efficient",recycled:"Recycled",daylight:"Sunlight Tip"};
const tagOf=it=>it.v==="plant"&&(it.g||[]).includes("air")?"Air Purifying":TAG[catOf(it)];
function visual(it,cls=""){const im=IMG[it.id];return`<div class="ph ${catOf(it)} ${cls}" ${im?`style="background-image:url(img/${im}.jpg)"`:""}>${im?"":`<span>${it.i}</span>`}<em class="tag">🍃 ${tagOf(it)}</em></div>`}
function card(it){const w=why(it),on=S.sel.has(it.id);
  return`<article class="pc ${on?"on":""}" data-id="${it.id}">${visual(it)}<div class="pb"><h4>${it.n}</h4><p>${it.note}</p><div class="chips2">${(it.g||[]).slice(0,2).map(g=>`<span>${GN[g]}</span>`).join("")}${it.needs?"<span>From your items</span>":""}</div>
  ${w?`<p class="why">💡 ${w}</p>`:""}<div class="rate">★ <b>${(it.score/20).toFixed(1)}</b> eco rating</div><div class="pr">${pf(it)}</div><div class="bt"><button class="btn sm ${on?"":"dark"}" data-add="${it.id}">${on?"✓ Added":"＋ Add to plan"}</button><button class="btn sm ghost" data-info="${it.id}">👁 Details</button></div></div></article>`}
function renderItems(){
  const R=recs();$("#resSub").textContent=`${S.style} ${S.room.toLowerCase()} · ${area()} sq ft · ${S.light.toLowerCase()} · budget ${fmt(S.budget)}`;
  $("#tabs").innerHTML=Object.entries(TABS).map(([k,v])=>`<button class="pill ${k===S.tab?"on":""}" data-k="${k}">${v} <small>${R[k].length}</small></button>`).join("");
  $("#tabs").onclick=e=>{const k=e.target.closest(".pill");if(k){S.tab=k.dataset.k;renderItems()}};
  const list=R[S.tab]||R.all,box=$("#items");
  box.innerHTML=list.length?list.map(card).join(""):`<p class="empty">Nothing found. Try a different search or change your answers.</p>`;
  box.onclick=e=>{const a=e.target.closest("[data-add]"),n=e.target.closest("[data-info]");
    if(a){const id=a.dataset.add;S.sel.has(id)?S.sel.delete(id):S.sel.add(id);S.mode=null;banner();renderItems()}if(n)info(n.dataset.info)};
  renderChecks();meter();
}
function info(id){
  const it=all().find(i=>i.id===id),m=$("#modal"),on=(($("#mbox").className="mbox"),S.sel.has(id)),rooms=it.r?it.r.map(k=>C.rooms.find(r=>r.k===k).id).join(", "):"All rooms";
  $("#mbox").innerHTML=`<button class="mx" id="mclose">✕</button>${visual(it,"big")}<div class="md"><h3>${it.n}</h3><p>${it.note}</p>
  <table><tr><th>Price</th><td>${pf(it)}</td></tr><tr><th>Eco rating</th><td>★ ${(it.score/20).toFixed(1)} (${it.score}/100)</td></tr><tr><th>Best for</th><td>${rooms}</td></tr>
  ${it.v==="plant"?`<tr><th>Sunlight</th><td>${it.light.join(" / ")}</td></tr><tr><th>Water</th><td>Every ${it.w} days</td></tr><tr><th>Care level</th><td>${CARE[it.c]}</td></tr>`:""}${it.sv?`<tr><th>Saves</th><td>≈ ${fmt(it.sv)} / month</td></tr>`:""}${it.t&&it.t.length<10?`<tr><th>Suits</th><td>${it.t.join(", ")}</td></tr>`:""}</table>
  <p class="why">💡 Why EcoNest suggests it: ${why(it)||"a solid eco-friendly choice"}</p><button class="btn" id="mAdd">${on?"Remove from plan":"＋ Add to plan"}</button></div>`;
  m.hidden=false;$("#mclose").onclick=()=>m.hidden=true;$("#mAdd").onclick=()=>{on?S.sel.delete(id):S.sel.add(id);m.hidden=true;S.mode=null;banner();cur==="results"?renderItems():renderDemo()};
}
function meter(){
  const sc=score(),co=cost();$("#scoreN").textContent=sc;$("#ringF").style.strokeDashoffset=263.9*(1-sc/100);
  $("#grade").textContent=!sc?"Add things":sc>=85?"Excellent!":sc>=70?"Great!":"Good start";$("#selInfo").textContent=sc>=85?"Keep going green!":`${S.sel.size} picked`;
  $("#selCost").textContent=fmt(co);$("#selBud").textContent=fmt(S.budget);
}

/* ---------- 3D demo page ---------- */
function renderDemo(){
  const sw=(el,list,key)=>{$(el).innerHTML=list.map(o=>`<button class="swb ${(S[key]||"")===o.id?"on":""}" data-v="${o.id}" title="${o.id}" style="background:${o.c}"></button>`).join("");
    $(el).onclick=e=>{const v=e.target.dataset.v;if(v){S[key]=v;renderDemo()}}};
  sw("#wallSw",C.colors,"wall");sw("#floorSw",C.floors,"floor");
  const c=chosen();$("#demoCost").textContent=`${c.length} items · ${fmt(cost())} · eco ${score()}`;
  $("#demoList").innerHTML=c.length?c.map(i=>`<div class="drow"><span class="di">${i.i}</span><div><b>${i.n}</b><small>${pf(i)}</small></div><button data-sw="${i.id}" title="Swap for another">⇄</button><button data-rm="${i.id}" title="Remove">✕</button></div>`).join(""):`<p class="empty">Your room is empty. Add things below, or tap “Suggest again”.</p>`;
  $("#demoList").onclick=e=>{const b=e.target.closest("button");if(!b)return;
    if(b.dataset.rm)S.sel.delete(b.dataset.rm);
    if(b.dataset.sw){const id=b.dataset.sw,l=recs()[CK[id[0]]],x=l.findIndex(i=>i.id===id),alt=l.slice(x+1).concat(l.slice(0,Math.max(0,x))).find(i=>!S.sel.has(i.id));
      if(!alt)return toast("No other choice for this one");S.sel.delete(id);S.sel.add(alt.id);toast(`Swapped for ${alt.n}`)}renderDemo()};
  $("#addMore").innerHTML=Object.entries(TABS).filter(t=>t[0]!=="all").map(([k,v])=>`<button class="opt" data-k="${k}"><b>+ ${v}</b></button>`).join("");
  $("#addMore").onclick=e=>{const b=e.target.closest(".opt");if(b)go("results",b.dataset.k)};
  $("#legend").innerHTML=`<span>${S.room} · ${S.len}×${S.wid} ft</span><span>${S.style} style</span><span>${S.light}</span>`;
  banner();drawScene();
}
const V={yaw:-.6,pitch:.55,zoom:1,auto:false};
function bindStage(cv){let d=null;cv.onpointerdown=e=>{d=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};cv.onpointerup=()=>d=null;
  cv.onpointermove=e=>{if(!d)return;V.yaw+=(e.clientX-d[0])*.008;V.pitch=Math.max(.18,Math.min(1.35,V.pitch+(e.clientY-d[1])*.006));d=[e.clientX,e.clientY];drawScene()};
  cv.onwheel=e=>{e.preventDefault();V.zoom=Math.max(.5,Math.min(2.6,V.zoom*(e.deltaY<0?1.1:.9)));drawScene()}}
function mountCanvas(){const n=document.createElement("canvas");n.id="cv";const o=$("#cv");o?o.replaceWith(n):$(".cvw").prepend(n);bindStage(n);return n}
function initStage(){
  let ok=false;try{ok=R3.init(mountCanvas())}catch(e){ok=false}if(!ok){mountCanvas();R3.fail()}
  $("#cvmsg").textContent=ok?"":"Basic 3D view (Three.js could not load). Connect to the internet — or put three.min.js in the js folder — for the realistic view.";$("#cvmsg").hidden=ok;
  const t=(id,f)=>$(id).onclick=()=>{f();drawScene()};
  t("#rotL",()=>V.yaw-=.5);t("#rotR",()=>V.yaw+=.5);t("#zIn",()=>V.zoom=Math.min(2.6,V.zoom*1.2));t("#zOut",()=>V.zoom=Math.max(.5,V.zoom/1.2));t("#viewTop",()=>V.pitch=1.35);t("#viewReset",()=>{V.yaw=-.6;V.pitch=.55;V.zoom=1;V.auto=false;$("#autoR").textContent="▶ Auto-turn"});
  $("#autoR").onclick=()=>{V.auto=!V.auto;$("#autoR").textContent=V.auto?"⏸ Stop":"▶ Auto-turn"};
  addEventListener("resize",()=>cur==="demo"&&drawScene());
  (function tick(){if(V.auto&&cur==="demo"){V.yaw+=.007;drawScene()}requestAnimationFrame(tick)})();
}
function drawScene(){
  if(R3.ready){try{R3.update();return}catch(e){console.error(e);R3.fail();mountCanvas();$("#cvmsg").textContent="Showing basic 3D view.";$("#cvmsg").hidden=false}}
  drawFallback();
}
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),shade=(h,k)=>"rgb("+hexRGB(h).map(v=>Math.max(0,Math.min(255,v*k|0))).join(",")+")";
function drawFallback(){
  const cv=$("#cv"),w=cv.clientWidth,hg=cv.clientHeight;if(!w)return;const dpr=devicePixelRatio||1;
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(hg*dpr)){cv.width=w*dpr;cv.height=hg*dpr}
  const g=cv.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,hg);
  const W=S.len,D=S.wid,H=9,cy=Math.cos(V.yaw),sy=Math.sin(V.yaw),cp=Math.cos(V.pitch),sp=Math.sin(V.pitch),hy=Math.hypot(W,D),
    sc=Math.min(w/(hy+3),hg/(H*cp+hy*sp+3));
  const P=(x,y,z)=>{const dx=x-W/2,dz=z-D/2,rx=dx*cy+dz*sy,rz=dx*sy-dz*cy;return[w/2+rx*sc,hg/2-(y*cp+rz*sp-H*cp/2)*sc,rz*cp-y*sp]};
  const vis=(nx,ny,nz)=>(nx*sy-nz*cy)*cp-ny*sp<0;
  const poly=(pts,fill,stroke)=>{g.beginPath();pts.forEach((p,i)=>{const q=P(...p);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}};
  const line=(a,b,col,wd)=>{const p=P(...a),q=P(...b);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.strokeStyle=col;g.lineWidth=wd;g.stroke()};
  const dot=(x,y,z,r,col)=>{const p=P(x,y,z);g.beginPath();g.arc(p[0],p[1],r*sc,0,7);g.fillStyle=col;g.fill()};
  const glow=(x,y,z,r,col)=>{const p=P(x,y,z),gr=g.createRadialGradient(p[0],p[1],0,p[0],p[1],r*sc);gr.addColorStop(0,col);gr.addColorStop(1,"rgba(255,220,150,0)");g.fillStyle=gr;g.beginPath();g.arc(p[0],p[1],r*sc,0,7);g.fill()};
  /* room shell */
  const bg=g.createLinearGradient(0,0,0,hg);bg.addColorStop(0,"rgba(0,0,0,.0)");bg.addColorStop(1,"rgba(0,0,0,.05)");g.fillStyle=bg;g.fillRect(0,0,w,hg);
  poly([[0,0,0],[W,0,0],[W,0,D],[0,0,D]],floorCol());
  g.globalAlpha=.1;for(let x=0;x<=W;x+=2)line([x,0,0],[x,0,D],"#000",1);for(let z=0;z<=D;z+=2)line([0,0,z],[W,0,z],"#000",1);g.globalAlpha=1;
  const walls=[[[0,0,0],[W,0,0],[W,H,0],[0,H,0],0,0,1,1],[[0,0,D],[W,0,D],[W,H,D],[0,H,D],0,0,-1,1],[[0,0,0],[0,0,D],[0,H,D],[0,H,0],1,0,0,.9],[[W,0,0],[W,0,D],[W,H,D],[W,H,0],-1,0,0,.9]];
  const vw=walls.map(x=>vis(x[4],x[5],x[6]));
  walls.forEach((x,i)=>{if(vw[i]){poly(x.slice(0,4),shade(wallCol(),x[7]),"rgba(0,0,0,.15)");poly([[x[0][0],0,x[0][2]],[x[1][0],0,x[1][2]],[x[1][0],.5,x[1][2]],[x[0][0],.5,x[0][2]]].map(p=>p),"rgba(0,0,0,.08)")}});
  const li=C.light.findIndex(x=>x.id===S.light);
  if(vw[0]){const a=W/2-2.5,b=W/2+2.5,sk=["#9fb4c2","#b7cddb","#cfe6f4","#bfe6fb","#a9e0ff"][li];
    poly([[a,3,.03],[b,3,.03],[b,7.2,.03],[a,7.2,.03]],sk,"#fff");line([W/2,3,.03],[W/2,7.2,.03],"#fff",3);line([a,5.1,.03],[b,5.1,.03],"#fff",3);
    if(li>1)poly([[a,0,.1],[b,0,.1],[b+3,0,5.5],[a+3,0,5.5]],`rgba(255,240,190,${.1+li*.045})`)}
  if(vw[2])poly([[.03,0,D-3.9],[.03,0,D-1],[.03,7,D-1],[.03,7,D-3.9]],"#9b7653","#6f5238");
  /* objects */
  const L=[],A=(d,f)=>L.push({d,f}),dp=(x,y,z)=>P(x,y,z)[2];
  const B=(x,z,bw,bd,bh,col,y0=0,flat)=>{const x1=x+bw,z1=z+bd,y1=y0+bh,F=[[[x,y1,z],[x1,y1,z],[x1,y1,z1],[x,y1,z1],0,1,0],[[x1,y0,z],[x1,y0,z1],[x1,y1,z1],[x1,y1,z],1,0,0],[[x,y0,z],[x,y0,z1],[x,y1,z1],[x,y1,z],-1,0,0],[[x,y0,z1],[x1,y0,z1],[x1,y1,z1],[x,y1,z1],0,0,1],[[x,y0,z],[x1,y0,z],[x1,y1,z],[x,y1,z],0,0,-1]];
    A(flat?1e6:dp(x+bw/2,y0+bh/2,z+bd/2),()=>F.forEach(f=>{const[nx,ny,nz]=f.slice(4);if(vis(nx,ny,nz))poly(f.slice(0,4),shade(col,.6+.4*Math.max(0,nx*-.45+ny*.8+nz*.4)),"rgba(0,0,0,.14)")}))};
  const has=id=>S.own.includes(id),rk=S.rk,cnt={};const n=k=>cnt[k]=(cnt[k]||0)+1;
  const sl=[[.9,.9],[W-1.1,D-1.1],[W-1.2,.9],[.9,D-1.1],[W/2-4,.9],[W/2+3.6,.9],[W/2,D-1],[W-1.1,D/2]];
  /* fixed parts of each room */
  if(rk==="kitchen"){B(.3,.1,W*.85,2,3,"#cdbfae");B(.3,.1,W*.85,2,.15,"#8d8579",3);B(W*.5,.4,2,1.2,.9,"#bfc5c9",3.15)}
  if(rk==="coffee"){B(.3,.1,W*.7,1.8,3.2,"#6b4a35");B(.3,.1,W*.7,1.8,.15,"#d9c7a8",3.2);B(1,.4,1.3,1,1.1,"#2b2b2b",3.35)}
  if(rk==="wash"){B(W-3,.2,2.4,1.6,2.8,"#eef2f4");B(.4,.4,1.4,2,1.5,"#f4f6f7");B(.4,.2,1.4,.5,2.8,"#e8edf0",1.5)}
  if(rk==="prayer")B(W/2-1.4,D/2-2.2,2.8,4.4,.08,"#2e6b57",0,1);
  if(rk==="balcony")B(0,D-.25,W,.15,3,"#7d8184");
  if(rk==="drawing")B(W/2-3,D-.6,6,.5,2.2,"#2b2b2b");
  /* what you already own */
  if(has("bed")){const x=(W-5)/2;B(x,.15,5,6.6,1,"#9b7653");B(x+.1,.25,4.8,6.2,.8,"#efe9df",1);B(x,.15,5,.3,3.4,"#8a6143");B(x+.1,2.6,4.8,3.8,.25,"#8fa08a",1.8);B(x+.5,.6,1.6,1,.4,"#fff",1.8);B(x+2.9,.6,1.6,1,.4,"#fff",1.8)}
  if(has("side"))B((W-5)/2-1.8,.2,1.4,1.4,1.8,"#a9835a");
  if(has("wardrobe"))B(W-3.2,.1,3,1.8,6.5,"#a98862");
  if(has("sofa")){B(.1,.6,2.8,6.5,1.4,"#8fa08a");B(.1,.6,.7,6.5,3,"#7d8f7a")}
  if(has("table")){const x=W/2-2.5,z=D/2-1.5;B(x,z,5,3,.2,"#b08a5d",2.3);[[0,0],[4.6,0],[0,2.6],[4.6,2.6]].forEach(p=>B(x+p[0],z+p[1],.4,.4,2.3,"#8a6143"))}
  if(has("chair")){[[W/2-.7,D/2+1.8,D/2+3.1],[W/2-.7,D/2-3.2,D/2-3.2]].forEach(c=>{B(c[0],c[1],1.4,1.4,1.5,"#a9835a");B(c[0],c[2],1.4,.2,3,"#a9835a")})}
  if(has("desk")){const z=(D-4.6)/2;B(W-2.3,z,2.1,4.6,.2,"#c2a47a",2.4);B(W-2.3,z,2.1,1.2,2.4,"#a9835a");B(W-2.3,z+4.2,.3,.3,2.4,"#a9835a")}
  if(has("shelf")){const z=D-3.6;B(W-.5,z,.5,3,6,"#8a6143");[.1,1.8,3.5,5.2].forEach(y=>B(W-1.1,z,1.1,3,.15,"#8a6143",y));B(W-.9,z+.3,.5,.7,.9,"#c25b4f",1.95);B(W-.9,z+1.2,.5,.6,.9,"#4f7ac2",1.95);B(W-.9,z+.5,.5,.8,.8,"#d9b84f",3.65)}
  if(has("pallet"))B(2.8,D-4.4,3,3,.55,"#b59061");
  if(has("jars"))[0,.7,1.4].forEach(o=>B(W-3.4+o,D-1.4,.5,.5,.8,"#bcd9e3"));
  if(has("fabric")){B(.5,1.3,.9,.9,.5,"#5b7ea6",1.4);B(.5,3.2,.9,.9,.5,"#c98f6a",1.4)}
  if(has("ladder")){B(.4,.2,.2,.3,6,"#8a6143");B(1.6,.2,.2,.3,6,"#8a6143");[1,2.4,3.8,5.2].forEach(y=>B(.4,.2,1.4,.25,.15,"#8a6143",y))}
  /* what you picked */
  const any=n2=>chosen().some(i=>i.v===n2);
  if(any("lamp")||any("pendant")||any("strip"))A(1e6,()=>glow(W/2,0,D/2,Math.min(W,D)*.6,"rgba(255,214,130,.38)"));
  chosen().forEach(it=>{const k=n(it.v),col=it.c;
    if(it.v==="rug")B(W/2-3+k*.3,D/2-2,6,4,.06,col,0,1);
    if(it.v==="plant"){const[x,z]=sl[(k-1)%sl.length],h=it.h||2.5;B(x-.4,z-.4,.8,.8,.9,"#b8664a");
      A(dp(x,.9+h/2,z),()=>{[["#2f6a41",.55,0],["#3f7d4e",.5,.35],["#4f9a5f",.4,.7]].forEach(l=>dot(x,.9+h*(.35+l[2]*.5),z,(.35+h*.08)*(1+l[1]*.1),l[0]))})}
    if(it.v==="lamp"){const[x,z]=sl[(k+2)%sl.length];B(x-.1,z-.1,.2,.2,4,"#444");B(x-.45,z-.45,.9,.9,.8,"#f6e3b0",4);A(dp(x,4.4,z)+1,()=>glow(x,4.4,z,2.4,"rgba(255,225,150,.5)"))}
    if(it.v==="pendant"){const x=W/2+[0,3.5,-3.5][(k-1)%3],z=D/2;A(dp(x,H-2.5,z),()=>{line([x,H,z],[x,H-2.2,z],"#555",1.5);dot(x,H-2.5,z,.6,col||"#e8c98a");glow(x,H-2.6,z,2.2,"rgba(255,225,150,.45)")})}
    if(it.v==="strip")A(9e5,()=>walls.forEach((x,i)=>{if(vw[i]){g.save();g.shadowColor="#ffd98a";g.shadowBlur=14;line([x[0][0],H-.35,x[0][2]],[x[1][0],H-.35,x[1][2]],"#fff3c4",3);g.restore()}}));
    if(it.v==="curtain"){const o=(k-1)*.35;B(W/2-3.3-o,.05,1.3,.3,6.8,col,.2);B(W/2+2-o,.05,1.3,.3,6.8,col,.2)}
    if(it.v==="mirror")A(9e5-1,()=>{const a=Math.max(.5,W/2-5.8);poly([[a,2.5,.04],[a+2,2.5,.04],[a+2,6.7,.04],[a,6.7,.04]],"#cfe3ec","#b99a5b");line([a+.3,3,.04],[a+1.1,5.8,.04],"rgba(255,255,255,.8)",2)});
    if(it.v==="art")A(9e5-2,()=>{const a=W-2.8-(k-1)*3,y=3.8+(k%2)*.4;poly([[a,y,.04],[a+2,y,.04],[a+2,y+2.2,.04],[a,y+2.2,.04]],col||"#d8cdb4","#6b5a40")});
    if(it.v==="shelf"){const x=1+(k-1)*(W/2-.5);B(x,.05,3,.7,.2,col,4.9);B(x+.3,.15,.5,.4,.6,"#c25b4f",5.1);B(x+1.2,.15,.6,.4,.8,"#8fa08a",5.1)}
    if(it.v==="chair"){B(W/2+3.4,1.2,1.5,1.5,1.4,col);B(W/2+3.4,1.2,1.5,.2,3.1,col)}
    if(it.v==="table"){B(W/2-1.5+k*.2,D/2-1,3,2,1.3,col)}
    if(it.v==="cushion"){B(1.2+k*1.2,D-1.8,.9,.9,.5,col)}
  });
  L.sort((a,b)=>b.d-a.d).forEach(o=>o.f());
  if(!S.own.length&&!S.sel.size){g.fillStyle="rgba(0,0,0,.45)";g.font="500 14px Inter,sans-serif";g.textAlign="center";g.fillText("Empty room — add things to see them here",w/2,hg-16)}
}


/* ---------- plan + smart insights ---------- */
const CATN={materials:"Eco things",plants:"Plants",lighting:"Lights",recycled:"Reuse ideas",daylight:"Sunlight tips"},CATC={materials:"#4caf6a",plants:"#2f8f5a",lighting:"#e3a43b",recycled:"#4a90c2",daylight:"#e8c24a"};
function renderPlan(){
  const c=chosen(),co=cost(),sc=score(),own=C.own.filter(o=>S.own.includes(o.id));
  $("#planBody").innerHTML=`<div class="sum"><div><small>Total cost</small><b class="money">${fmt(co)}</b></div><div><small>Your budget</small><b>${fmt(S.budget)}</b></div><div><small>${co>S.budget?"Over by":"Money left"}</small><b class="${co>S.budget?"neg":"pos"}">${fmt(Math.abs(S.budget-co))}</b></div><div><small>Eco score</small><b>${sc}/100</b></div></div>
  <div class="bar"><i class="${co>S.budget?"over":""}" style="width:${Math.min(100,co/S.budget*100)}%"></i></div>
  <div class="roomfacts"><span>🏠 ${S.room}</span><span>📐 ${S.len}×${S.wid} ft</span><span>🎨 ${S.style}</span><span>☀️ ${S.light}</span></div>
  <h3 class="h3">Selected items</h3>${c.length?`<div class="minis">${c.map(i=>`<div class="mini">${visual(i,"sm")}<b>${i.n}</b><span class="money">${pf(i)}</span><button class="x" data-rm="${i.id}" title="Remove">✕</button></div>`).join("")}</div>`:`<p class="empty">Nothing picked yet. <a href="#" data-go="results">Browse ideas</a></p>`}
  <h3 class="h3">Reuse ideas <small>(free)</small></h3><div class="opts chips">${own.length?own.map(o=>`<span class="badge g">${o.icon} ${o.n}</span>`).join(""):"<small>None selected</small>"}</div>`;
  $("#planBody").onclick=e=>{const r=e.target.dataset.rm;if(r){S.sel.delete(r);S.mode=null;renderPlan()}};
  insights(c,co);
}
function insights(c,co){
  const by={};c.forEach(i=>by[catOf(i)]=(by[catOf(i)]||0)+price(i));const mx=Math.max(1,...Object.values(by));
  const exp=c.slice().sort((a,b)=>price(b)-price(a))[0];let adv="";
  if(co>S.budget&&exp){const l=recs()[catOf(exp)],alt=l.filter(x=>!S.sel.has(x.id)&&price(x)<price(exp)).sort((a,b)=>price(b)-price(a))[0];adv=alt?`<div class="chk warn"><span>💰</span><div><b>Over budget by ${fmt(co-S.budget)}</b><p>Swap <b>${exp.n}</b> (${pf(exp)}) for <b>${alt.n}</b> (${pf(alt)}) and save ${fmt(price(exp)-price(alt))}.</p></div><button class="btn sm" data-cheap="${exp.id}|${alt.id}">Swap now</button></div>`:`<div class="chk warn"><span>💰</span><div><b>Over budget by ${fmt(co-S.budget)}</b><p>Remove ${exp.n} to get closer to your budget.</p></div></div>`}
  else if(c.length&&S.budget-co>S.budget*.3)adv=`<div class="chk tip"><span>💡</span><div><b>You have ${fmt(S.budget-co)} left</b><p>Good ideas for the rest: a Sun-pipe or smart plug (energy savings), or one more plant.</p></div></div>`;
  const sv=c.reduce((s,i)=>s+(i.sv||0),0),pl=c.filter(i=>i.v==="plant"),waste=c.filter(i=>i.id[0]==="r").length*4+S.own.length*1.5,pal=PAL3();
  $("#insights").innerHTML=`<h3 class="h3 first">✨ Smart insights</h3>
  <div class="ins"><h4>💰 Budget Advisor</h4>${Object.keys(by).length?Object.entries(by).map(([k,v])=>`<div class="bl"><span>${CATN[k]}</span><div><i style="width:${v/mx*100}%;background:${CATC[k]}"></i></div><b>${fmt(v)}</b></div>`).join(""):"<small>Pick items to see where your money goes.</small>"}${adv}</div>
  <div class="ins"><h4>⚡ Energy Saver <small>(estimate)</small></h4><div class="big2"><b>${fmt(sv)}</b> per month <span>≈ ${fmt(sv*12)} per year</span></div><small>Based on LED lighting and daylight tips you picked.</small></div>
  <div class="ins"><h4>🎨 Colour Palette</h4><div class="pal">${pal.map(p=>`<div><i style="background:${p[0]}"></i><small>${p[1]}</small></div>`).join("")}</div></div>
  <div class="ins"><h4>💧 Plant Care Calendar</h4>${pl.length?pl.map(p=>`<div class="cal"><span>${p.i} ${p.n}</span><small>every ${p.w} days</small><div>${Array.from({length:14},(_,d)=>`<i class="${d%p.w===0?"w":""}" title="Day ${d+1}"></i>`).join("")}</div></div>`).join("")+`<small>Next 14 days — blue = water today.</small>`:"<small>Add plants to get a watering calendar.</small>"}</div>
  <div class="ins"><h4>♻️ Eco Impact <small>(rough estimate)</small></h4><div class="big2"><b>${waste.toFixed(1)} kg</b> of waste kept out of the bin <span>${pl.length} plant${pl.length==1?"":"s"} · ${c.filter(i=>i.id[0]==="r").length} reuse idea(s)</span></div></div>`;
  $("#insights").onclick=e=>{const v=e.target.dataset.cheap;if(v){const[a,b]=v.split("|");S.sel.delete(a);S.sel.add(b);S.mode=null;renderPlan()}};
}
function PAL3(){const st=get(C.styles,S.style),wl=S.wall?get(C.colors,S.wall):{c:st.c,id:S.style+" wall"},fl=get(C.floors,S.floor),cs=chosen().filter(i=>i.c).slice(0,2).map(i=>[i.c,i.n.split(" ")[0]]);return[[wl.c,"Wall · "+wl.id],[fl.c,"Floor · "+fl.id],...cs]}
function save(){
  if(!S.sel.size)return toast("Pick at least one thing first");
  const d={name:$("#planName").value.trim()||`${S.style} ${S.room}`,room:S.room,style:S.style,area:area(),light:S.light,budget:S.budget,cost:cost(),score:score(),items:chosen().map(i=>({n:i.n,p:price(i)})),own:S.own.length,rk:S.rk};
  store.add(d).then(()=>{$("#planName").value="";toast("Design saved ✓");go("saved")}).catch(e=>toast(e.message));
}

/* ---------- saved + compare ---------- */
let pick=new Set();
const ROOMIMG={bed:"room_bed",study:"room_study",drawing:"room_living",guest:"room_bed",dining:"room_living"};
const itemRows=l=>(l||[]).map(x=>typeof x==="string"?{n:x,p:null}:x).map(x=>`<div class="ir"><span>${esc(x.n)}</span><b>${x.p==null?"":x.p?fmt(x.p):"Free"}</b></div>`).join("")||"<small>No items</small>";
function renderSaved(){
  const l=store.get();pick=new Set();$("#compare").innerHTML="";$("#cmpBtn").disabled=true;
  $("#savedGrid").innerHTML=l.length?l.map(d=>`<article class="sv"><div class="ph rm" style="background-image:url(img/${ROOMIMG[d.rk]||"makeover"}.jpg)"><label class="ck"><input type="checkbox" data-id="${d.id}"><span></span></label></div><div class="pb"><h4>${esc(d.name)}</h4><p>${esc(d.style)} · ${esc(d.room)} · ${d.area} sq ft</p><div class="meta"><span class="money">${fmt(d.cost)}</span><span class="badge">🌍 ${d.score}</span><span class="badge g">${d.items.length} items</span></div><details class="il"><summary>View items &amp; prices</summary>${itemRows(d.items)}</details><button class="x del" data-del="${d.id}">Delete</button></div></article>`).join(""):`<div class="empty big">🌱<p>No saved plans yet.</p><button class="btn" data-go="room">Create your first design</button></div>`;
  $("#savedGrid").onclick=e=>{const t=e.target;if(t.dataset.del){store.del(t.dataset.del).then(renderSaved).catch(e=>toast(e.message))}
    if(t.type==="checkbox"){t.checked?pick.add(+t.dataset.id):pick.delete(+t.dataset.id);if(pick.size>2){pick.delete(+t.dataset.id);t.checked=false;toast("Pick only two")}$("#cmpBtn").disabled=pick.size!==2}};
}
function compare(){
  const[a,b]=store.get().filter(d=>pick.has(d.id)),row=(l,f,w)=>{const x=f(a),y=f(b);return`<tr><th>${l}</th><td class="${w&&x>y?"win":""}">${x}</td><td class="${w&&y>x?"win":""}">${y}</td></tr>`};
  $("#compare").innerHTML=`<div class="card cmp"><h3 class="h3 first">Compare Designs</h3><table><thead><tr><th></th><th>${esc(a.name)}</th><th>${esc(b.name)}</th></tr></thead><tbody>${row("Style",d=>esc(d.style))}${row("Room",d=>esc(d.room))}${row("Eco score",d=>d.score,1)}${row("Total cost",d=>fmt(d.cost))}${row("Budget",d=>fmt(d.budget))}${row("Items",d=>d.items.length)}<tr><th>Includes</th><td>${itemRows(a.items)}</td><td>${itemRows(b.items)}</td></tr></tbody></table><small>Highlighted = higher eco score.</small></div>`;
  $("#compare").scrollIntoView({behavior:"smooth"});
}

/* ---------- dashboard ---------- */
function renderHome(){
  const sc=score(),n=store.get().length,waste=chosen().filter(i=>i.id[0]==="r").length*4+S.own.length*1.5;
  $("#stats").innerHTML=[["🏠","My Rooms",n,"mint","saved"],["🍃","Eco Score",sc?sc+"%":"—","sky","results"],["👛","Estimated Budget",fmt(S.budget),"peach","prefs"],["♻️","Waste Saved",waste.toFixed(1)+" kg","lav","plan"]].map(x=>`<a href="#" class="st ${x[3]}" data-go="${x[4]}"><i>${x[0]}</i><div><small>${x[1]}</small><b>${x[2]}</b></div><em>›</em></a>`).join("");
  $("#roomCards").innerHTML=[["Drawing Room","room_living","16 ft × 13 ft · Bright"],["Master Bedroom","room_bed","14 ft × 12 ft · Medium light"],["Study Room","room_study","10 ft × 9 ft · Low light"]].map(r=>`<div class="rc"><div class="ph rm" style="background-image:url(img/${r[1]}.jpg)"><em class="tag">${r[0]}</em></div><small>${r[2]}</small><button class="btn sm ghost" data-room="${r[0]}">Plan this room →</button></div>`).join("");
  $("#roomCards").onclick=e=>{const r=e.target.dataset.room;if(r)pickRoom(r)};
  $("#homeScore").textContent=sc?sc+"%":"—";$("#homeRing").style.strokeDashoffset=263.9*(1-sc/100);$("#kindTxt").textContent=sc?"You're helping the planet! ♥":"Make your first plan to see your impact!";
  $("#feats").innerHTML=C.features.map(f=>`<div class="feat ${f.c}"><span>${f.i}</span><h3>${f.t}</h3><p>${f.d}</p></div>`).join("");
}

/* ---------- start ---------- */
function init(){
  S.name=Auth.user.name;
  $("#brand").textContent=$("#brand2").textContent=C.brand;$("#yr").textContent=new Date().getFullYear();who();buildOpts();
  const B=$("#budget");Object.assign(B,C.budget);B.value=S.budget;
  const ub=()=>{S.budget=+B.value;$("#budgetOut").textContent=fmt(S.budget);B.style.setProperty("--p",(B.value-B.min)/(B.max-B.min)*100+"%")};B.oninput=ub;ub();
  $("#genBtn").onclick=()=>{S.sel=new Set();S.tab="all";S.mode=null;S.q="";$("#q").value="";restoreLook();banner();go("results")};
  $("#mMine").onclick=()=>{runMine();renderItems()};$("#mExpert").onclick=()=>{runExpert();renderItems()};$("#mClear").onclick=()=>{restoreLook();S.sel=new Set();S.mode=null;banner();renderItems()};
  $("#dMine").onclick=()=>{runMine();renderDemo()};$("#dExpert").onclick=()=>{runExpert();renderDemo()};
  $("#sugBtn2").onclick=suggestAgain;
  $("#expertHome").onclick=()=>{runExpert();go("demo")};
  $("#saveBtn").onclick=save;$("#saveTop").onclick=save;$("#cmpBtn").onclick=compare;
  $("#q").oninput=e=>{S.q=e.target.value;if(cur!=="results")go("results","all");else renderItems()};
  $("#bell").onclick=()=>{go("results");setTimeout(()=>$("#checks").scrollIntoView({behavior:"smooth"}),150)};
  $("#burger").onclick=()=>$("#sb").classList.toggle("open");
  $("#modal").onclick=e=>{if(e.target.id==="modal")e.target.hidden=true};
  const th=$("#themes");th.innerHTML=Object.keys(C.themes).map(k=>`<button title="${k}" data-t="${k}" style="background:${C.themes[k][0]}"></button>`).join("");th.onclick=e=>{const t=e.target.dataset.t;if(t)setTheme(t)};
  $("#themeOpts").innerHTML=Object.keys(C.themes).map(k=>`<button class="opt" data-t="${k}"><i class="dot" style="background:${C.themes[k][0]}"></i><b>${k}</b></button>`).join("");$("#themeOpts").onclick=e=>{const b=e.target.closest(".opt");if(b)setTheme(b.dataset.t)};
  let nameT;$("#nameIn").oninput=e=>{const v=e.target.value.trim();if(v.length<2)return;S.name=v;who();clearTimeout(nameT);nameT=setTimeout(()=>api("/api/me","PATCH",{name:v}).then(d=>{Auth.user=d.user}).catch(x=>toast(x.message)),700)};
  $("#logout").onclick=$("#logout2").onclick=()=>Auth.logout();
  $("#pwBtn").onclick=async()=>{const c=$("#pwCur"),n=$("#pwNew");try{await api("/api/me/password","POST",{current:c.value,next:n.value});c.value=n.value="";toast("Password updated ✓ (other devices logged out)")}catch(e){toast(e.message)}};
  $("#admRefresh").onclick=renderAdmin;$("#admSearch").oninput=$("#admFilter").onchange=drawAdmin;
  $("#wipe").onclick=()=>{if(confirm("Delete all saved designs?"))store.clear().then(()=>toast("Deleted")).catch(e=>toast(e.message))};
  setTheme(ls.get("econest_theme")||"Forest");initStage();go("home");store.load().then(()=>{if(cur==="home")renderHome();if(cur==="saved")renderSaved()});
}
Auth.boot(init);

/* ---------- "Suggest again": show exactly what changed, with prices ---------- */
const snap=()=>({sel:new Set(S.sel),mode:S.mode,wall:S.wall,floor:S.floor,bak:S.bak?{...S.bak}:null});
const unsnap=o=>{S.sel=new Set(o.sel);S.mode=o.mode;S.wall=o.wall;S.floor=o.floor;S.bak=o.bak?{...o.bak}:null};
function suggestAgain(){
  const before=snap(),bItems=chosen(),bCost=cost(),bScore=score(),bLook=[S.wall,S.floor];
  const same=(a,b)=>a.size===b.size&&[...a].every(x=>b.has(x));
  for(let t=0;t<8;t++){unsnap(before);S.mode==="expert"?runExpert(1):runMine(1);if(!same(S.sel,before.sel))break}
  renderDemo();
  const aItems=chosen(),aCost=cost(),aScore=score(),ids=new Set(aItems.map(i=>i.id)),bids=new Set(bItems.map(i=>i.id));
  const gone=bItems.filter(i=>!ids.has(i.id)),added=aItems.filter(i=>!bids.has(i.id)),kept=aItems.filter(i=>bids.has(i.id));
  const row=(i,sign)=>`<div class="df ${sign}"><span class="di">${i.i}</span><div><b>${i.n}</b><small>${TABS[catOf(i)]||""}</small></div><em>${sign==="add"?"+":sign==="rm"?"−":""} ${pf(i)}</em></div>`;
  const sum=l=>l.reduce((t,i)=>t+price(i),0),d=aCost-bCost;
  const look=(bLook[0]!==S.wall||bLook[1]!==S.floor)?`<div class="dfl">🎨 Look changed: wall <b>${bLook[0]||"style default"}</b> → <b>${S.wall||"style default"}</b>, floor <b>${bLook[1]}</b> → <b>${S.floor}</b></div>`:"";
  $("#mbox").className="mbox wide";
  $("#mbox").innerHTML=`<button class="mx" id="mclose">✕</button><div class="md dfm"><h3>✨ New idea — what changed</h3>
    <p class="sub">${S.mode==="expert"?"EcoNest's best idea":"Best for your answers"} · ${aItems.length} items now (was ${bItems.length})</p>
    <div class="dfs"><div><small>Before</small><b>${fmt(bCost)}</b><small>eco ${bScore}</small></div><div class="arr">→</div><div><small>Now</small><b>${fmt(aCost)}</b><small>eco ${aScore}</small></div><div class="${d>0?"neg":"pos"}"><small>${d>0?"Costs more":d<0?"You save":"Same cost"}</small><b>${d===0?"—":fmt(Math.abs(d))}</b><small>${fmt(S.budget-aCost)} left of ${fmt(S.budget)}</small></div></div>
    ${look}
    ${added.length?`<h4>🆕 Added <small>(${added.length} · ${fmt(sum(added))})</small></h4>${added.map(i=>row(i,"add")).join("")}`:""}
    ${gone.length?`<h4>❌ Removed <small>(${gone.length} · ${fmt(sum(gone))})</small></h4>${gone.map(i=>row(i,"rm")).join("")}`:""}
    ${kept.length?`<h4>✔ Still in your room <small>(${kept.length} · ${fmt(sum(kept))})</small></h4>${kept.map(i=>row(i,"")).join("")}`:""}
    ${!added.length&&!gone.length?`<p class="empty">The best set for these answers did not change. Try “Suggest again” once more or change your answers.</p>`:""}
    <div class="row dfb"><button class="btn ghost" id="dfUndo">↶ Go back to previous</button><button class="btn" id="dfKeep">✓ Keep this idea</button></div></div>`;
  const m=$("#modal"),close=()=>{m.hidden=true;$("#mbox").className="mbox"};m.hidden=false;
  $("#mclose").onclick=$("#dfKeep").onclick=close;
  $("#dfUndo").onclick=()=>{unsnap(before);banner();renderDemo();close();toast("Went back to your previous idea")};
}

/* ---------- admin panel ---------- */
let ADM={users:[],logs:[]};
const dt=t=>t?new Date(t).toLocaleString([],{dateStyle:"medium",timeStyle:"short"}):"—";
const EVT=e=>{const[k,w]=e.split(":");return({login:"✅ Logged in",login_failed:"⚠️ Wrong password",register:"🆕 Registered",password_changed:"🔑 Changed password",admin_disabled:"🚫 Admin disabled "+(w||""),admin_active:"♻️ Admin enabled "+(w||""),admin_deleted:"🗑 Admin deleted "+(w||""),admin_reset_pw:"🔑 Admin reset password of "+(w||"")})[k]||e};
async function renderAdmin(){try{const[u,l]=await Promise.all([api("/api/admin/users"),api("/api/admin/logs")]);ADM.users=u.users;ADM.logs=l.logs;drawAdmin()}catch(e){toast(e.message)}}
function drawAdmin(){
  const U=ADM.users,q=$("#admSearch").value.trim().toLowerCase(),f=$("#admFilter").value;
  $("#admStats").innerHTML=[["👥","Total users",U.length,"mint"],["✅","Active",U.filter(u=>u.status==="active").length,"sky"],["🚫","Disabled",U.filter(u=>u.status!=="active").length,"peach"],["🔖","Saved plans",U.reduce((s,u)=>s+u.plans,0),"lav"]].map(x=>`<div class="st ${x[3]}"><i>${x[0]}</i><div><small>${x[1]}</small><b>${x[2]}</b></div></div>`).join("");
  const L=U.filter(u=>(f==="all"||(f==="admin"?u.role==="admin":u.status===f))&&(!q||(u.name+" "+u.email+" "+u.phone).toLowerCase().includes(q)));
  $("#admRows").innerHTML=L.length?L.map(u=>`<tr><td><b>${esc(u.name)}</b>${u.role==="admin"?' <span class="badge">admin</span>':""}</td><td>${esc(u.email)}</td><td>${esc(u.phone)||"—"}</td><td>${dt(u.createdAt)}</td><td>${dt(u.lastLoginAt)}</td><td>${u.plans}</td><td><span class="badge ${u.status==="active"?"g":"bad"}">${u.status}</span></td><td><button class="btn sm ghost" data-uv="${u.id}">View</button></td></tr>`).join(""):`<tr><td colspan="8"><small>No users found.</small></td></tr>`;
  $("#admLogs").innerHTML=ADM.logs.slice(0,30).map(l=>`<tr><td>${dt(l.t)}</td><td>${esc(l.email)}</td><td>${esc(EVT(l.event))}</td><td>${esc(l.ip)}</td></tr>`).join("")||`<tr><td colspan="4"><small>No activity yet.</small></td></tr>`;
  $("#admRows").onclick=e=>{const b=e.target.closest("[data-uv]");if(b)viewUser(+b.dataset.uv)};
}
async function viewUser(uid,note){
  let d;try{d=await api("/api/admin/users/"+uid)}catch(e){return toast(e.message)}
  const u=d.user,self=u.id===Auth.user.id,m=$("#modal");$("#mbox").className="mbox wide";
  $("#mbox").innerHTML=`<button class="mx" id="mclose">✕</button><div class="md dfm"><h3>${esc(u.name)} ${u.role==="admin"?'<span class="badge">admin</span>':""}</h3>
  ${note?`<div class="chk tip"><span>🔑</span><div><b>Temporary password (shown once)</b><p><code class="tp">${esc(note)}</code> Give it to the user privately — they should change it in Settings.</p></div></div>`:""}
  <table><tr><th>Email</th><td>${esc(u.email)}</td></tr><tr><th>Phone</th><td>${esc(u.phone)||"—"}</td></tr><tr><th>Status</th><td>${u.status}</td></tr><tr><th>Joined</th><td>${dt(u.createdAt)}</td></tr><tr><th>Last login</th><td>${dt(u.lastLoginAt)} (${u.loginCount} logins)</td></tr><tr><th>Password</th><td><small>🔒 Stored encrypted — cannot be viewed by anyone.</small></td></tr></table>
  <h4>🔖 Saved designs (${d.plans.length})</h4>${d.plans.map(p=>`<details class="il"><summary><b>${esc(p.name)}</b> · ${esc(p.room)} · ${fmt(p.cost)} · eco ${p.score}</summary><small>${esc(p.style)} · ${p.area} sq ft · budget ${fmt(p.budget)} · ${dt(p.savedAt)}</small>${itemRows(p.items)}</details>`).join("")||"<small>No saved designs.</small>"}
  <h4>🕒 Recent activity</h4>${d.logs.map(l=>`<div class="ir"><span>${esc(EVT(l.event))}</span><small>${dt(l.t)} · ${esc(l.ip)}</small></div>`).join("")||"<small>None</small>"}
  ${self?"":`<div class="row dfb"><button class="btn ghost" id="uTog">${u.status==="active"?"🚫 Disable account":"♻️ Enable account"}</button><button class="btn ghost" id="uPw">🔑 Reset password</button><button class="btn ghost danger" id="uDel">🗑 Delete user</button></div>`}</div>`;
  m.hidden=false;$("#mclose").onclick=()=>{m.hidden=true;$("#mbox").className="mbox"};
  if(!self){
    $("#uTog").onclick=async()=>{try{await api("/api/admin/users/"+uid,"PATCH",{status:u.status==="active"?"disabled":"active"});toast("Updated ✓");renderAdmin();viewUser(uid)}catch(e){toast(e.message)}};
    $("#uPw").onclick=async()=>{if(!confirm("Reset this user's password? They will be logged out."))return;try{const r=await api("/api/admin/users/"+uid+"/reset-password","POST",{});viewUser(uid,r.temp)}catch(e){toast(e.message)}};
    $("#uDel").onclick=async()=>{if(!confirm("Delete "+u.name+" and ALL their saved designs? This cannot be undone."))return;try{await api("/api/admin/users/"+uid,"DELETE");m.hidden=true;$("#mbox").className="mbox";toast("User deleted");renderAdmin()}catch(e){toast(e.message)}};
  }
}
