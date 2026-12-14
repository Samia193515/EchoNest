/* Realistic 3D room (Three.js). If Three.js cannot load, app.js falls back to a simple Canvas view. */
const R3=(()=>{
let ren,scene,cam,root,cv,ok=false,key="",lw=0,lh=0,walls=[],nLights=0,GEO=[];const TC={},MC={};
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const col=h=>new THREE.Color(h).convertSRGBToLinear();
const lit=(h,k)=>"#"+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(h.slice(i,i+2),16)*k))).toString(16).padStart(2,"0")).join("");
/* ---- procedural textures ---- */
const tex=(k,w,h,fn)=>{if(TC[k])return TC[k];const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return TC[k]=t};
const woodTex=b=>tex("w"+b,512,512,(g,w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);const r=rng(7),n=8,ph=h/n;for(let i=0;i<n;i++){g.fillStyle=`rgba(${r()<.5?"0,0,0":"255,255,255"},${.03+r()*.07})`;g.fillRect(0,i*ph,w,ph);for(let k=0;k<22;k++){g.strokeStyle=`rgba(60,35,15,${.05+r()*.1})`;g.lineWidth=.6+r()*1.2;g.beginPath();const y=i*ph+r()*ph;g.moveTo(0,y);g.bezierCurveTo(w*.3,y+(r()-.5)*5,w*.6,y+(r()-.5)*5,w,y+(r()-.5)*3);g.stroke()}g.fillStyle="rgba(0,0,0,.3)";g.fillRect(0,i*ph,w,2);g.fillRect((i*173)%w,i*ph,2,ph)}});
const tileTex=(b,n)=>tex("t"+b+n,512,512,(g,w,h)=>{const r=rng(3),s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle=lit(b,.96+r()*.08);g.fillRect(i*s,j*s,s,s)}g.fillStyle="rgba(0,0,0,.28)";for(let i=0;i<=n;i++){g.fillRect(i*s-1.5,0,3,h);g.fillRect(0,i*s-1.5,w,3)}});
const noiseTex=(b,a=.12)=>tex("n"+b+a,256,256,(g,w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);const r=rng(5);for(let i=0;i<5000;i++){g.fillStyle=`rgba(${r()<.5?"0,0,0":"255,255,255"},${r()*a})`;g.fillRect(r()*w,r()*h,1+r()*2,1+r()*2)}});
const weaveTex=(b,s=8)=>tex("v"+b+s,256,256,(g,w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);for(let i=0;i<w;i+=s){g.fillStyle="rgba(0,0,0,.14)";g.fillRect(i,0,s/2,h);g.fillStyle="rgba(255,255,255,.12)";g.fillRect(0,i,w,s/2)}});
const leafTex=(bg,fg)=>tex("l"+bg+fg,256,256,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.strokeStyle=fg;for(let i=0;i<7;i++){const x=30+(i%3)*85,y=40+Math.floor(i/3)*85,a=(i*1.3)%3-1.4;g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.ellipse(0,0,13,32,0,0,7);g.fill();g.strokeStyle=bg;g.lineWidth=2;g.beginPath();g.moveTo(0,-30);g.lineTo(0,30);g.stroke();g.restore()}});
const artTex=(bg)=>tex("a"+bg,256,320,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle="#4f7a55";g.lineWidth=3;g.beginPath();g.moveTo(128,300);g.quadraticCurveTo(120,170,135,40);g.stroke();for(let i=0;i<8;i++){const y=60+i*32,s=i%2?1:-1;g.fillStyle=i%3?"#5f9a68":"#3f7d4e";g.beginPath();g.ellipse(128+s*26,y,12,30,s*.9,0,7);g.fill()}});
const rugTex=(kind,b)=>tex("r"+kind+b,512,512,(g,w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);const r=rng(9);
  if(kind==="braid"){for(let i=0;i<7;i++){g.strokeStyle=lit(b,.75+i%3*.2);g.lineWidth=30;g.strokeRect(20+i*34,20+i*30,w-40-i*68,h-40-i*60)}}
  else if(kind==="mat"){for(let i=0;i<w;i+=16){g.fillStyle=lit(b,.88+r()*.22);g.fillRect(i,0,14,h);g.fillStyle="rgba(0,0,0,.15)";g.fillRect(i+14,0,2,h)}}
  else if(kind==="prayer"){g.fillStyle="#1f5a43";g.fillRect(0,0,w,h);g.fillStyle="#e8d9a8";g.fillRect(14,14,w-28,10);g.fillRect(14,h-24,w-28,10);g.fillRect(14,14,10,h-28);g.fillRect(w-24,14,10,h-28);g.fillStyle="#2e7a5c";g.beginPath();g.moveTo(w*.2,h*.85);g.lineTo(w*.2,h*.4);g.quadraticCurveTo(w/2,h*.02,w*.8,h*.4);g.lineTo(w*.8,h*.85);g.closePath();g.fill();g.strokeStyle="#e8d9a8";g.lineWidth=5;g.stroke()}
  else{for(let i=0;i<w;i+=10){g.fillStyle=`rgba(0,0,0,${.05+r()*.1})`;g.fillRect(i,0,5,h)}for(let j=0;j<h;j+=10){g.fillStyle=`rgba(255,255,255,${r()*.1})`;g.fillRect(0,j,w,4)}g.fillStyle=lit(b,.6);g.fillRect(0,60,w,14);g.fillRect(0,h-74,w,14)}});
const skyTex=()=>tex("sky",256,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"#8cc8f0");gr.addColorStop(.6,"#d6efff");gr.addColorStop(1,"#e8f3df");g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle="rgba(255,255,255,.8)";[[60,50,40],[150,80,50],[210,40,30]].forEach(c=>{g.beginPath();g.arc(c[0],c[1],c[2],0,7);g.fill()});g.fillStyle="rgba(70,130,80,.65)";for(let i=0;i<9;i++){g.beginPath();g.arc(i*34,h-10,40+i%3*14,0,7);g.fill()}});
const M=(c,o={})=>{if(typeof o.emissive==="string")o=Object.assign({},o,{emissive:col(o.emissive)});const k=c+JSON.stringify(o,(a,v)=>v&&v.isTexture?v.uuid:(v&&v.isColor?v.getHex():v));return MC[k]||(MC[k]=new THREE.MeshStandardMaterial(Object.assign({color:col(c),roughness:.8,metalness:0},o)))};
const WOOD=b=>M("#ffffff",{map:woodTex(b),roughness:.6}),FAB=b=>M("#ffffff",{map:noiseTex(b,.18),roughness:.95});
/* ---- primitives ---- */
const reg=g=>(GEO.push(g),g),bx=(w,h,d)=>reg(new THREE.BoxGeometry(w,h,d)),cyl=(a,b,h,s=24,o)=>reg(new THREE.CylinderGeometry(a,b,h,s,1,o)),sph=(r,a=20,b=14)=>reg(new THREE.SphereGeometry(r,a,b));
function rb(w,h,d,r=.08){r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const b=Math.min(r*.6,d/2-.001),iw=w-2*b,ih=h-2*b,rr=Math.max(.001,r-b),s=new THREE.Shape(),x=-iw/2,y=-ih/2;
  s.moveTo(x+rr,y);s.lineTo(x+iw-rr,y);s.quadraticCurveTo(x+iw,y,x+iw,y+rr);s.lineTo(x+iw,y+ih-rr);s.quadraticCurveTo(x+iw,y+ih,x+iw-rr,y+ih);s.lineTo(x+rr,y+ih);s.quadraticCurveTo(x,y+ih,x,y+ih-rr);s.lineTo(x,y+rr);s.quadraticCurveTo(x,y,x+rr,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:4});g.translate(0,0,-(d-2*b)/2);return reg(g)}
const mesh=(p,g,m,x=0,y=0,z=0,o={})=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);q.castShadow=o.cs!==false;q.receiveShadow=o.rs!==false;if(o.r)q.rotation.set(o.r[0],o.r[1],o.r[2]);if(o.s)q.scale.set(o.s[0],o.s[1],o.s[2]);p.add(q);return q};
const grp=(p,x=0,y=0,z=0,ry=0)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;p.add(g);return g};
const PAL={Minimal:["#d9d2c5","#8fa08a"],Scandinavian:["#cbbba0","#5f8f62"],Boho:["#d3a77a","#c0613a"],Rustic:["#b08d68","#6b8e5a"],Modern:["#8d969c","#d9a441"],Classic:["#8a4b4b","#d9c29a"],Japandi:["#d8cfc0","#6f8f78"],Industrial:["#7a5a43","#c9a24b"],Tropical:["#d7e3cc","#e3a43b"],Coastal:["#dfe6ea","#3f87a6"]};
const GREEN=["#2f6a41","#3f7d4e","#4f9a5f","#6bb36f"];
/* ---- lights ---- */
function glowLight(p,x,y,z,i=.9,d=13){if(nLights>=5)return;nLights++;const l=new THREE.PointLight(0xffd29a,i,d,2);l.position.set(x,y,z);p.add(l)}
/* ---- plants ---- */
function plant(p,it,x,z,i){const h=it.h||2.5,r=rng(i*97+13),g=grp(p,x,0,z,r()*6),pot=["#b8664a","#e9e2d4","#c98f6a","#7d8a7a"][i%4],pr=.52+Math.min(.25,h*.04);
  mesh(g,reg(new THREE.LatheGeometry([[0,0],[pr*.7,0],[pr,pr*1.7],[pr*1.06,pr*1.7],[pr*1.06,pr*1.82],[pr*.96,pr*1.82]].map(a=>new THREE.Vector2(a[0],a[1])),28)),M(pot,{roughness:.55}),0,0,0);
  mesh(g,cyl(pr*.95,pr*.95,.06),M("#3b2a1c"),0,pr*1.72,0);const y0=pr*1.75,L=()=>M(GREEN[Math.floor(r()*4)],{roughness:.55}),leaf=sph(1,12,8),fm=it.fm||"broad";
  if(fm==="blade")for(let k=0;k<11;k++){const o=grp(g,0,y0,0,k/11*6.28+r()),n=new THREE.Group();n.rotation.z=-(.04+r()*.2);o.add(n);const Ln=h*(.55+r()*.45);mesh(n,reg(new THREE.ConeGeometry(.17,Ln,4)),M(["#2c5f3b","#3a7a4a","#4a8c58"][k%3],{roughness:.5}),0,Ln/2,0,{s:[1,1,.22]})}
  else if(fm==="broad"||fm==="trail"&&false)for(let k=0;k<9;k++){const o=grp(g,0,y0,0,k/9*6.28+r()*.4),n=new THREE.Group();n.rotation.z=-(.15+r()*.5);o.add(n);const Ls=h*(.35+r()*.35);mesh(n,cyl(.025,.035,Ls,6),M("#4d6b3a"),0,Ls/2,0);const lf=new THREE.Group();lf.position.set(0,Ls,0);lf.rotation.z=1.0;n.add(lf);mesh(lf,leaf,L(),.28,0,0,{s:[.5+h*.06,.05,.34+h*.04]})}
  else if(fm==="trail")for(let k=0;k<7;k++){const a=k/7*6.28,dx=Math.cos(a),dz=Math.sin(a);for(let j=0;j<9;j++){const d=.15+j*.12,yy=y0+.35*Math.sin(Math.min(1,j/4)*1.6)-Math.max(0,j-3)*.2;mesh(g,leaf,L(),dx*d,yy,dz*d,{s:[.17,.04,.14],r:[r(),a,r()]})}}
  else if(fm==="herb")for(let k=0;k<26;k++){const a=r()*6.28,d=r()*.4;mesh(g,leaf,M(["#4f9a5f","#6bb36f","#82c77f"][k%3],{roughness:.5}),Math.cos(a)*d,y0+.1+r()*h*.35,Math.sin(a)*d,{s:[.2,.04,.13],r:[r()*1.2,a,r()*1.2]})}
  else if(fm==="rosette")for(let k=0;k<10;k++){const o=grp(g,0,y0,0,k/10*6.28),n=new THREE.Group();n.rotation.z=-(.45+r()*.5);o.add(n);const Ln=h*.8;mesh(n,reg(new THREE.ConeGeometry(.15,Ln,3)),M("#6f9b6a",{roughness:.5}),0,Ln/2,0,{s:[1,1,.4]})}
  else if(fm==="palm")for(let k=0;k<7;k++){const a=k/7*6.28+r()*.3,dx=Math.cos(a),dz=Math.sin(a),R=.8+r()*.6,pts=[[0,0],[R*.3,h*.55],[R*.8,h*.85],[R*1.2,h*.72]].map(q=>new THREE.Vector3(dx*q[0],y0+q[1],dz*q[0])),cv2=new THREE.CatmullRomCurve3(pts);
    mesh(g,reg(new THREE.TubeGeometry(cv2,12,.03,5)),M("#4d7a42"));for(let t=.35;t<=1;t+=.13){const q=cv2.getPoint(t);[-1,1].forEach(s=>mesh(g,leaf,L(),q.x-dz*s*.12,q.y,q.z+dx*s*.12,{s:[.07,.025,.3],r:[0,a,s*.7]}))}}
  else{for(let k=0;k<46;k++){const a=r()*6.28,d=Math.sqrt(r())*.7;mesh(g,leaf,L(),Math.cos(a)*d,y0+.2+r()*h*.55,Math.sin(a)*d,{s:[.2,.06,.14],r:[r()*3,a,r()*3]})}for(let k=0;k<12;k++){const a=r()*6.28,d=Math.sqrt(r())*.7;mesh(g,sph(.07,8,6),M("#ffffff",{emissive:"#ffffff",roughness:.4}),Math.cos(a)*d,y0+.3+r()*h*.5,Math.sin(a)*d,{cs:false})}}
  return g}
/* ---- lamps etc ---- */
function floorLamp(p,x,z){const g=grp(p,x,0,z);mesh(g,cyl(.45,.5,.08),M("#2b2b2b",{metalness:.6,roughness:.4}),0,.04,0);mesh(g,cyl(.035,.035,4.2),M("#2b2b2b",{metalness:.6,roughness:.4}),0,2.1,0);
  mesh(g,cyl(.6,.82,.95,28,true),M("#f5e7c8",{emissive:"#ffcf8a",side:THREE.DoubleSide,roughness:.9}),0,4.4,0,{cs:false});mesh(g,sph(.16),M("#fff6d8",{emissive:"#fff1c0"}),0,4.25,0,{cs:false});glowLight(g,0,4.2,0,.9,14)}
function pendant(p,x,z,c,W,H){const g=grp(p,x,0,z);mesh(g,cyl(.012,.012,2.4),M("#222"),0,H-1.2,0);const sh=reg(new THREE.LatheGeometry([[.06,0],[.5,.1],[.85,.55],[1.0,1.05],[.96,1.1]].map(a=>new THREE.Vector2(a[0],a[1])),30));
  mesh(g,sh,M("#ffffff",{map:weaveTex(c||"#e8c98a"),emissive:"#ffb868",emissiveIntensity:.25,side:THREE.DoubleSide,roughness:.9}),0,H-3.4,0,{r:[Math.PI,0,0]});mesh(g,sph(.22),M("#fff6d8",{emissive:"#fff0c0"}),0,H-3.1,0,{cs:false});glowLight(g,0,H-3.6,0,1,15)}
function curtain(p,x,w,c,op,H){const gm=reg(new THREE.PlaneGeometry(w,6.9,22,1)),ps=gm.attributes.position;for(let i=0;i<ps.count;i++)ps.setZ(i,Math.sin(ps.getX(i)/w*Math.PI*7)*.13);gm.computeVertexNormals();
  mesh(p,gm,M(c,{side:THREE.DoubleSide,transparent:op<1,opacity:op,roughness:.95}),x,3.75,.5,{cs:op>=1})}
function cushion(p,x,y,z,c,ry=0,pattern){const m=pattern?M("#ffffff",{map:leafTex(c,lit(c,.6)),roughness:.95}):FAB(c);mesh(p,rb(1.15,1.15,.45,.22),m,x,y,z,{r:[-.25,ry,0]})}
function framePic(p,x,y,z,w,h,ry,bg){const g=grp(p,x,y,z,ry);mesh(g,rb(w+.25,h+.25,.1,.03),WOOD("#a98862"),0,0,0);mesh(g,new THREE.PlaneGeometry(w,h),M("#ffffff",{map:artTex(bg||"#efe6d2"),roughness:.9}),0,0,.06,{cs:false})}
/* ---- build the room ---- */
function build(){
  if(root){root.traverse(o=>{});GEO.forEach(g=>g.dispose());GEO=[];scene.remove(root)}
  root=new THREE.Group();scene.add(root);walls=[];nLights=0;
  const W=S.len,D=S.wid,H=9,t=.5,rk=S.rk,own=S.own,sel=chosen(),has=id=>own.includes(id),pal=PAL[S.style]||PAL.Minimal,li=C.light.findIndex(x=>x.id===S.light),
    wc=wallCol(),fc=floorCol(),cx=W/2,cz=D/2;
  /* floor */
  const fid=S.floor,ft=/wood/i.test(fid)?woodTex(fc):/tiles/i.test(fid)?tileTex(fc,6):/Terracotta/i.test(fid)?tileTex(fc,4):noiseTex(fc,.25);ft.repeat.set(W/8,D/8);
  mesh(root,new THREE.PlaneGeometry(W,D),M("#ffffff",{map:ft,roughness:/tiles/i.test(fid)?.25:.7}),cx,0,cz,{r:[-Math.PI/2,0,0],cs:false});
  mesh(root,bx(W+1.2,.7,D+1.2),M("#e6dfd1"),cx,-.37,cz);
  mesh(root,new THREE.PlaneGeometry(W+40,D+40),new THREE.ShadowMaterial({opacity:.16}),cx,-.74,cz,{r:[-Math.PI/2,0,0],cs:false});
  /* walls */
  const wm=M(wc,{roughness:.95}),cap=M("#f3efe6"),WM=[wm,wm,cap,wm,wm,wm];
  const wall=(g,x0,x1,y0,y1,z0,z1)=>{const m=new THREE.Mesh(bx(x1-x0,y1-y0,z1-z0),WM);m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.castShadow=m.receiveShadow=true;g.add(m)};
  const mk=(nx,nz,px,pz)=>{const g=new THREE.Group();root.add(g);walls.push({g,nx,nz,px,pz});return g};
  const wb=mk(0,1,cx,0),wf=mk(0,-1,cx,D),wl=mk(1,0,0,cz),wr=mk(-1,0,W,cz),x0=cx-2.6,x1=cx+2.6,y0=2.8,y1=7.2;
  wall(wb,-t,x0,0,H,-t,0);wall(wb,x1,W+t,0,H,-t,0);wall(wb,x0,x1,0,y0,-t,0);wall(wb,x0,x1,y1,H,-t,0);wall(wf,-t,W+t,0,H,D,D+t);wall(wl,-t,0,0,H,0,D);wall(wr,W,W+t,0,H,0,D);
  const bb=M("#f6f2ea",{roughness:.5});mesh(wb,bx(W,.5,.1),bb,cx,.25,.05);mesh(wf,bx(W,.5,.1),bb,cx,.25,D-.05);mesh(wl,bx(.1,.5,D),bb,.05,.25,cz);mesh(wr,bx(.1,.5,D),bb,W-.05,.25,cz);
  /* window */
  const fr=M("#fbfaf6",{roughness:.4});[[x0,5,.12,4.4],[x1,5,.12,4.4]].forEach(a=>mesh(wb,bx(a[2],a[3],.35),fr,a[0],a[1],-.1));mesh(wb,bx(5.3,.15,.5),fr,cx,y0-.05,-.1);mesh(wb,bx(5.2,.12,.35),fr,cx,y1,-.1);mesh(wb,bx(.1,4.4,.2),fr,cx,5,-.2);mesh(wb,bx(5.2,.1,.2),fr,cx,5,-.2);
  mesh(wb,new THREE.PlaneGeometry(5.2,4.4),new THREE.MeshBasicMaterial({map:skyTex(),toneMapped:false,color:[0x889aa8,0xa7b8c4,0xd0d8de,0xffffff,0xffffff][li]}),cx,5,-1.3,{cs:false});
  mesh(wb,new THREE.PlaneGeometry(5.2,4.4),new THREE.MeshStandardMaterial({color:0xcfe8f7,transparent:true,opacity:.1,roughness:.05}),cx,5,-.22,{cs:false});
  /* door */
  const dz=Math.max(2,D-2.6);mesh(wl,bx(.14,7,2.9),WOOD("#9b7653"),.08,3.5,dz);mesh(wl,sph(.1),M("#c9a24b",{metalness:.8,roughness:.3}),.2,3.4,dz+1.0);mesh(wl,bx(.16,7.2,.16),fr,.08,3.6,dz-1.5);mesh(wl,bx(.16,7.2,.16),fr,.08,3.6,dz+1.5);
  /* lights */
  const hemi=new THREE.HemisphereLight(0xe8f3ff,0xe3d3b5,.55+li*.05);root.add(hemi);root.add(new THREE.AmbientLight(0xffffff,.28));
  const sun=new THREE.DirectionalLight(0xfff0d8,[.5,.85,1.3,1.7,2.1][li]);sun.position.set(cx+4,17,cz-15);sun.target.position.set(cx,0,cz);sun.castShadow=true;const hy=Math.hypot(W,D)*.8+5;
  sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-hy,right:hy,top:hy,bottom:-hy,near:1,far:70});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;root.add(sun);root.add(sun.target);
  const wg=new THREE.PointLight(0xdcecff,.3+li*.12,16,2);wg.position.set(cx,5,1.5);root.add(wg);
  /* ---- fixtures per room ---- */
  const stone=M("#ffffff",{map:noiseTex("#d9d4cb",.2),roughness:.35}),steel=M("#c9ced2",{metalness:.85,roughness:.28}),dark=M("#25282b",{roughness:.3});
  if(rk==="kitchen"||rk==="coffee"){const w=rk==="coffee"?W*.7:W-.6,x=rk==="coffee"?.3+w/2:cx,body=WOOD(rk==="coffee"?"#6b4a35":"#cdbfae");mesh(root,rb(w,2.8,2,.05),body,x,1.4,1.05);mesh(root,bx(w+.1,.18,2.2),rk==="coffee"?WOOD("#c9a97a"):stone,x,2.9,1.1);
    for(let i=0;i<Math.floor(w/2);i++)mesh(root,bx(1.85,2.4,.05),WOOD(rk==="coffee"?"#7d583f":"#e7dccd"),.3+1+i*2,1.4,2.07);
    if(rk==="kitchen"){mesh(root,bx(2.1,.06,1.3),dark,cx,3.02,1.1);mesh(root,cyl(.05,.05,.8),steel,cx,3.45,.45);mesh(root,bx(.05,.05,.5),steel,cx,3.85,.62);
      if(W>=11){mesh(root,bx(2,.06,1.5),dark,W-3,3.02,1.1);[[-.4,-.35],[.4,-.35],[-.4,.35],[.4,.35]].forEach(a=>mesh(root,cyl(.28,.28,.02),M("#555"),W-3+a[0],3.06,1.1+a[1]))}
      [[.4,cx-3],[cx+3,W-.4]].forEach(a=>{if(a[1]-a[0]>1.5)mesh(wb,rb(a[1]-a[0],2.6,1,.04),WOOD("#d8cdbb"),(a[0]+a[1])/2,6.4,.5)})}
    else{mesh(root,rb(1.4,1.1,1,.12),steel,1.2,3.58,.9);mesh(root,rb(1.3,.25,.9,.05),dark,1.2,3.1,1);[0,.5].forEach(o=>mesh(root,cyl(.22,.17,.34),M("#f4efe6"),2.6+o,3.18,1.3));
      [2.5,4].forEach(o=>{mesh(root,cyl(.55,.55,.14),WOOD("#a9835a"),o+.3,2.4,3.6);mesh(root,cyl(.07,.07,2.3),M("#222"),o+.3,1.2,3.6)});mesh(wb,rb(W*.5,.14,.8,.04),WOOD("#8a6143"),W*.35,5.1,.4);[1.5,2.4,3.3,4.2].forEach(o=>mesh(wb,cyl(.2,.2,.6),M("#bcd9e3",{transparent:true,opacity:.6,roughness:.1}),o+.4,5.45,.4))}}
  if(rk==="wash"){const vx=W-2;mesh(root,rb(3,2.6,1.7,.05),WOOD("#e9e2d4"),vx,1.3,1.05);mesh(root,bx(3.1,.16,1.8),stone,vx,2.68,1.05);mesh(root,cyl(.6,.5,.35),M("#fafafa",{roughness:.2}),vx,2.85,1.1);mesh(root,cyl(.04,.04,.6),steel,vx,3.1,.55);
    mesh(wb,rb(2.4,3.2,.1,.05),M("#cfe3ec",{metalness:.8,roughness:.08,emissive:"#223038"}),vx,5.3,.07);const tx=1.3;mesh(root,rb(1.3,1.5,.6,.1),M("#f6f8f9",{roughness:.2}),tx,1.7,.5);mesh(root,cyl(.55,.45,1.1),M("#f6f8f9",{roughness:.2}),tx,.6,1.35,{s:[1,1,1.35]});mesh(wb,bx(.06,.06,1.2),steel,W/2,4,.3,{r:[0,Math.PI/2,0]})}
  if(rk==="prayer"){mesh(root,rb(1.3,.35,.9,.06),WOOD("#8a6143"),cx,.2,2);mesh(root,rb(.9,.1,.65,.03),M("#e8d9a8"),cx,.43,2);const rs=mesh(root,new THREE.PlaneGeometry(2.8,4.4),M("#ffffff",{map:rugTex("prayer","#1f5a43"),roughness:.95}),cx,.04,cz+.5,{r:[-Math.PI/2,0,0],cs:false})}
  if(rk==="balcony"){mesh(root,bx(W,1.2,.3),M("#cfc8bb"),cx,.6,D-.15);mesh(root,bx(W,.12,.42),M("#e6e0d3"),cx,1.26,D-.15);for(let x=.4;x<W;x+=1.8)mesh(root,cyl(.05,.05,2.2),M("#2b2b2b",{metalness:.7,roughness:.4}),x,2.4,D-.1);mesh(root,bx(W,.08,.08),M("#2b2b2b",{metalness:.7}),cx,3.5,D-.1);mesh(root,bx(W,.05,.05),M("#2b2b2b",{metalness:.7}),cx,2.4,D-.1)}
  if(rk==="drawing"){mesh(wr,rb(1.4,1.6,6,.08),WOOD("#6b4a35"),W-.8,.9,cz);mesh(wr,rb(.18,3.2,5.4,.04),M("#0b0b0e",{roughness:.15,metalness:.4}),W-.15,4.2,cz);mesh(wr,new THREE.PlaneGeometry(4.9,2.7),M("#101820",{emissive:"#10202e",roughness:.1}),W-.24,4.2,cz,{r:[0,-Math.PI/2,0],cs:false})}
  /* ---- things you already own ---- */
  const sofaC=pal[0],acc=pal[1];
  if(has("bed")){const g=grp(root,cx,0,3.45);mesh(g,rb(5.3,.9,6.7,.1),WOOD("#9b7653"),0,.45,0);mesh(g,rb(5.5,3.6,.4,.12),FAB(lit(sofaC,.85)),0,1.9,-3.4);mesh(g,rb(5,.85,6.3,.22),FAB("#f4f0e8"),0,1.35,.1);mesh(g,rb(5.1,.55,4.4,.22),FAB(acc),0,1.85,1.1);mesh(g,rb(5.2,.3,1.3,.12),FAB("#d9a15a"),0,2.1,2.5);
    [-1.2,1.2].forEach(o=>mesh(g,rb(2,.55,1.25,.26),FAB("#fbf9f4"),o,2,-2.3,{r:[-.2,0,0]}));mesh(g,rb(1.3,.9,.4,.2),M("#ffffff",{map:leafTex(acc,lit(acc,.6)),roughness:.95}),0,2.2,-1.3,{r:[-.5,0,0]});
    [-1.8,1.8].forEach(o=>[2.4,-2.4].forEach(q=>mesh(g,cyl(.1,.07,.5),WOOD("#6b4a35"),o+Math.sign(o)*.55,.1,q*1.3,{cs:false})))}
  if(has("side")){const g=grp(root,cx-3.5,0,.9);mesh(g,rb(1.5,1.9,1.4,.06),WOOD("#a9835a"),0,.95,0);mesh(g,bx(1.3,.05,.04),M("#3a2a1c"),0,1.3,.72);mesh(g,sph(.08),M("#c9a24b",{metalness:.8}),0,1.3,.76);mesh(g,cyl(.28,.34,.12),M("#2b2b2b"),0,1.98,0);mesh(g,cyl(.04,.04,.9),M("#2b2b2b"),0,2.4,0);mesh(g,cyl(.35,.5,.6,24,true),M("#f5e7c8",{emissive:"#ffcf8a",emissiveIntensity:.8,side:THREE.DoubleSide}),0,3,0,{cs:false});glowLight(g,0,3,0,.5,9)}
  if(has("wardrobe")){const g=grp(root,W-1.95,0,1);mesh(g,rb(3.3,6.9,1.8,.05),WOOD("#a98862"),0,3.45,0);[-.8,.8].forEach(o=>{mesh(g,bx(1.5,6.4,.05),WOOD("#b8996f"),o,3.45,.92);mesh(g,bx(.06,.9,.08),M("#c9a24b",{metalness:.8,roughness:.3}),o*.35,3.4,.98)})}
  if(has("sofa")){const g=grp(root,1.6,0,cz,0),s=6.4;mesh(g,rb(2.7,1,s,.2),FAB(sofaC),0,.9,0);mesh(g,rb(.85,2.3,s,.28),FAB(sofaC),-.9,1.75,0);[-1,1].forEach(o=>mesh(g,rb(2.7,1.7,.6,.25),FAB(sofaC),0,1.35,o*(s/2-.3)));
    [-2,0,2].forEach(o=>{mesh(g,rb(1.8,.55,1.9,.22),FAB(lit(sofaC,1.06)),.15,1.6,o);mesh(g,rb(.5,1.4,1.9,.22),FAB(lit(sofaC,1.06)),-.35,2.2,o,{r:[0,0,-.12]})});[[.8,-2.2],[.8,2.4]].forEach(a=>cushion(g,-.1,2.4,a[1],acc,Math.PI/2,1));cushion(g,-.1,2.3,.2,"#c98f6a",Math.PI/2);
    [[-1.2,-2.8],[1.2,-2.8],[-1.2,2.8],[1.2,2.8]].forEach(a=>mesh(g,cyl(.09,.06,.4),WOOD("#6b4a35"),a[0],.2,a[1],{cs:false}))}
  if(has("table")){const g=grp(root,cx,0,cz);mesh(g,rb(5.2,.28,3.1,.1),WOOD("#b08a5d"),0,2.4,0);[[-2.3,-1.3],[2.3,-1.3],[-2.3,1.3],[2.3,1.3]].forEach(a=>mesh(g,cyl(.14,.09,2.4),WOOD("#8a6143"),a[0],1.2,a[1]));mesh(g,cyl(.3,.22,.5),M("#e9e2d4"),0,2.8,0);mesh(g,sph(.35,16,10),M(GREEN[1]),0,3.2,0,{s:[1,.8,1]})}
  const chairAt=(x,z,ry)=>{const g=grp(root,x,0,z,ry);mesh(g,rb(1.5,.28,1.5,.08),WOOD("#a9835a"),0,1.5,0);mesh(g,rb(1.5,2,.2,.08),WOOD("#a9835a"),0,2.6,-.7,{r:[.08,0,0]});[[-.6,-.6],[.6,-.6],[-.6,.6],[.6,.6]].forEach(a=>mesh(g,cyl(.07,.05,1.5),WOOD("#8a6143"),a[0],.75,a[1]))};
  if(has("chair")){if(has("table")){chairAt(cx-1.2,cz+2.2,Math.PI);chairAt(cx+1.2,cz+2.2,Math.PI);chairAt(cx-1.2,cz-2.2,0);chairAt(cx+1.2,cz-2.2,0)}else if(has("desk"))chairAt(W-3.6,cz,Math.PI/2);else{chairAt(cx+3,cz-1,-Math.PI/2.4);chairAt(cx+3,cz+1.6,-Math.PI/1.7)}}
  if(has("desk")){const g=grp(root,W-1.2,0,cz,0);mesh(g,rb(2.3,.2,5,.06),WOOD("#c2a47a"),0,2.5,0);mesh(g,rb(2.1,2.4,1.5,.05),WOOD("#a9835a"),0,1.2,1.7);[0,.7,1.4].forEach(o=>{mesh(g,bx(1.8,.05,.04),M("#3a2a1c"),-.1,.5+o*1.1,2.46)});mesh(g,bx(.2,2.4,.2),WOOD("#8a6143"),0,1.2,-2.3);
    mesh(g,rb(1.1,.06,.8,.03),M("#b9bec3",{metalness:.8,roughness:.3}),-.2,2.65,-.5,{r:[0,.1,0]});mesh(g,rb(1.1,.7,.05,.03),M("#14171b",{emissive:"#2f5a86",emissiveIntensity:.6}),-.5,3,-.82,{r:[-.1,.1,0]});mesh(g,cyl(.3,.4,.5,20),M("#f4efe6"),.7,2.85,1.3);mesh(g,cyl(.04,.04,.9),M("#222"),-.5,3.1,.9);glowLight(g,-.5,3.8,.9,.35,8)}
  if(has("shelf")){const z=D-2.2,g=grp(root,W-.6,0,z);mesh(g,bx(.1,6.6,3.4),WOOD("#8a6143"),.4,3.3,0);[0,1].forEach(o=>mesh(g,bx(1.1,6.6,.12),WOOD("#8a6143"),0,3.3,o*3.3-1.65));[.1,1.7,3.3,4.9,6.5].forEach(y=>mesh(g,rb(1.1,.14,3.4,.03),WOOD("#8a6143"),0,y,0));
    const r=rng(4);[1.8,3.4,5].forEach((y,i)=>{let zz=-1.5;while(zz<1.2){const w=.12+r()*.18,h=.7+r()*.5;mesh(g,bx(.8,h,w),M(["#c25b4f","#4f7ac2","#d9b84f","#5f9a68","#8a6a9a","#e8e2d4"][Math.floor(r()*6)],{roughness:.7}),0,y+h/2+.07,zz,{cs:false});zz+=w+.02;if(i===1&&zz>.3)break}});mesh(g,cyl(.25,.2,.4),M("#b8664a"),0,6.7,0);mesh(g,sph(.28,10,8),M(GREEN[1]),0,7.1,0)}
  if(has("pallet")){const g=grp(root,W*.3,0,D-3.2,.3);[-1.2,0,1.2].forEach(o=>mesh(g,bx(3,.45,.3),WOOD("#b59061"),0,.25,o));[-1.3,0,1.3].forEach(o=>mesh(g,bx(.35,.25,3),WOOD("#a07a52"),o,.1,0));[-1.3,0,1.3].forEach(o=>mesh(g,bx(3.1,.08,.38),WOOD("#b59061"),0,.52,o*.9+.2*o))}
  if(has("jars"))[0,.8,1.5].forEach((o,i)=>{mesh(root,cyl(.3,.3,.9+i*.2,20),M("#bcd9e3",{transparent:true,opacity:.45,roughness:.05,metalness:.1}),W-3.2+o,.5+i*.1,D-1.3,{cs:false});mesh(root,cyl(.22,.22,.1),M("#c9a24b",{metalness:.8}),W-3.2+o,1+i*.2,D-1.3)});
  if(has("fabric")){const g=grp(root,W*.2,0,D-1.6,.3);["#5b7ea6","#c98f6a","#e3b64f","#6f9b6a","#b4577a"].forEach((c,i)=>mesh(g,rb(2.2-i*.1,.28,1.6-i*.05,.1),FAB(c),(i%2)*.06,.15+i*.28,0,{r:[0,i*.12,0]}))}
  if(has("ladder")){const g=grp(root,1.4,0,.7);[-.7,.7].forEach(o=>mesh(g,bx(.18,6.6,.24),WOOD("#8a6143"),o,3.2,0,{r:[-.1,0,0]}));[1,2.3,3.6,4.9].forEach(y=>mesh(g,cyl(.07,.07,1.4,8),WOOD("#a07a52"),0,y,-y*.1+.05,{r:[0,0,Math.PI/2]}))}
  /* ---- things you picked ---- */
  const cnt={},nn=k=>cnt[k]=(cnt[k]||0)+1,sl=[[.9,D-1.1],[W-1.1,D-1.1],[W-1.2,Math.min(D-1,3)],[.9,1.2],[cx-3.8,.9],[cx+3.7,.9],[cx,D-1],[W-1.1,cz]];let pi=0;
  sel.forEach(it=>{const k=nn(it.v),c=it.c;
    if(it.v==="rug"){const mat=it.id==="m10"?"mat":it.id==="r9"?"braid":"jute";mesh(root,rb(mat==="mat"?4:6.5,.07,mat==="mat"?2.8:4.6,.03),M("#ffffff",{map:rugTex(mat,c||"#c8a975"),roughness:1}),cx+(k-1)*.5,.05,cz+1.2+(k-1)*.4,{cs:false})}
    if(it.v==="plant"){const s=sl[pi%sl.length];plant(root,it,s[0],s[1],pi+3);pi++}
    if(it.v==="lamp")floorLamp(root,sl[(k+3)%sl.length][0],sl[(k+3)%sl.length][1]);
    if(it.v==="pendant")pendant(root,cx+[0,3.4,-3.4][(k-1)%3],cz,c,W,H);
    if(it.v==="strip")walls.forEach(w=>{const a=w.nx?1:0,len=w.nx?D:W;mesh(w.g,bx(a?.06:len-.4,.07,a?len-.4:.06),M("#fff3c4",{emissive:"#ffd98a",emissiveIntensity:2}),w.nx?(w.nx>0?.08:W-.08):cx,H-.35,w.nz?(w.nz>0?.08:D-.08):cz,{cs:false})});
    if(it.v==="curtain"){const op=/d2|d6/.test(it.id)?.62:1;[-1,1].forEach(s=>curtain(wb,cx+s*3.45,1.7,c||"#f1ead9",op,H));mesh(wb,cyl(.05,.05,9.2,10),M("#2b2b2b",{metalness:.7}),cx,7.3,.5,{r:[0,0,Math.PI/2]})}
    if(it.v==="mirror"){const mx=Math.max(1.5,x0-1.6),g=grp(wb,mx,4.6,.08);mesh(g,rb(2.3,4.7,.12,.08),M("#c9a24b",{metalness:.8,roughness:.3}),0,0,0);mesh(g,new THREE.PlaneGeometry(2,4.4),M("#dbeaf0",{metalness:.9,roughness:.06,emissive:"#243038"}),0,0,.07,{cs:false})}
    if(it.v==="art"){const g=k%2?wb:wl;if(k%2)framePic(g,Math.min(W-1.6,x1+1.6)+(k>2?1:0),5,.08,1.9,2.5,0,c);else framePic(g,.08,5,Math.max(2,cz-2),1.9,2.5,Math.PI/2,c)}
    if(it.v==="shelf"){const side=k%2?wb:wl;if(k%2){mesh(side,rb(3.4,.16,.8,.04),WOOD(c||"#8a6143"),Math.min(W-2.4,x1+1.9),4.2,.4);mesh(side,cyl(.2,.17,.4),M("#b8664a"),Math.min(W-2.4,x1+1.2),4.5,.4);mesh(side,sph(.26,10,8),M(GREEN[2]),Math.min(W-2.4,x1+1.2),4.95,.4);mesh(side,rb(.35,.7,.55,.03),M("#4f7ac2"),Math.min(W-2.4,x1+2.4),4.6,.4)}else{mesh(side,rb(.8,.16,3.4,.04),WOOD(c||"#8a6143"),.4,4.6,Math.max(2,cz-2.5));mesh(side,cyl(.2,.17,.4),M("#e9e2d4"),.4,4.9,Math.max(2,cz-2.5))}}
    if(it.v==="chair"){const g=grp(root,cx+3.8,0,2.2,-.4);mesh(g,cyl(.7,.62,.3),M("#ffffff",{map:weaveTex(c||"#c99a5b"),roughness:.8}),0,1.5,0);mesh(g,reg(new THREE.TorusGeometry(.85,.09,10,28,Math.PI*1.4)),M("#ffffff",{map:weaveTex(c||"#c99a5b")}),0,2.7,-.55,{r:[0,0,Math.PI*.8]});[[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45]].forEach(a=>mesh(g,cyl(.05,.04,1.4),WOOD("#8a6143"),a[0],.7,a[1]))}
    if(it.v==="table"){const g=grp(root,has("sofa")?4.3:cx,0,has("sofa")?cz:cz-.3);mesh(g,rb(3.2,.2,2.2,.08),WOOD(c||"#a07a52"),0,1.4,0);[[-1.3,-.8],[1.3,-.8],[-1.3,.8],[1.3,.8]].forEach(a=>mesh(g,cyl(.1,.06,1.4),WOOD("#6b4a35"),a[0],.7,a[1]));mesh(g,cyl(.28,.2,.45),M("#e9e2d4"),.6,1.72,0);mesh(g,sph(.3,12,8),M(GREEN[2]),.6,2.1,0,{s:[1,.8,1]});mesh(g,cyl(.4,.3,.2),M("#c98f6a"),-.7,1.6,.2)}
    if(it.v==="cushion"){if(has("sofa")){cushion(root,2.2,2.4,cz-1,c||"#d6c3a3",Math.PI/2.6,1)}else if(has("bed"))cushion(root,cx-1.8,2.35,3.6,c||"#d6c3a3",0,1);else mesh(root,rb(1.6,.9,1.6,.4),FAB(c||"#d6c3a3"),cx+(k-1)*2,.5,D-2.2)}
  });
  root.traverse(o=>{if(o.isMesh&&o.material&&o.material.map&&o.material.map.anisotropy!==undefined)o.material.needsUpdate=false});
}
/* ---- public ---- */
function init(canvas){if(!window.THREE)return false;try{cv=canvas;ren=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});ren.setPixelRatio(Math.min(devicePixelRatio||1,2));ren.setClearColor(0x000000,0);ren.outputEncoding=THREE.sRGBEncoding;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.05;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(38,1,.5,400);ok=true;key="";lw=lh=0;return true}catch(e){console.warn("3D not available:",e);ok=false;return false}}
function update(){if(!ok)return false;const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return true;if(w!==lw||h!==lh){ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();lw=w;lh=h}
  const k=[S.len,S.wid,S.rk,S.style,S.wall,S.floor,S.own.join(),[...S.sel].join(),S.light].join("|");if(k!==key){build();key=k}
  const W=S.len,D=S.wid,hy=Math.hypot(W,D),tx=W/2,ty=3,tz=D/2,dist=(hy*1.25+7)/(V.zoom||1),p=V.pitch;
  cam.position.set(tx-Math.sin(V.yaw)*dist*Math.cos(p),ty+Math.sin(p)*dist,tz+Math.cos(V.yaw)*dist*Math.cos(p));cam.lookAt(tx,ty,tz);
  walls.forEach(o=>o.g.visible=(cam.position.x-o.px)*o.nx+(cam.position.z-o.pz)*o.nz>0);ren.render(scene,cam);return true}
return{init,update,get ready(){return ok},fail(){ok=false}}})();
