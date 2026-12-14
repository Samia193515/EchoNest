/* Login / registration screen + tiny API helper. All security checks happen on the SERVER. */
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function api(url,method="GET",body){
  const o={method,credentials:"same-origin",headers:{"X-EcoNest":"1"}};
  if(body!==undefined){o.headers["Content-Type"]="application/json";o.body=JSON.stringify(body)}
  let r;try{r=await fetch(url,o)}catch(e){throw new Error("Cannot reach the server. Start it with:  node server.js")}
  let d={};
  if(!(r.headers.get("content-type")||"").includes("application/json"))throw new Error("EcoNest server is not running on this page. Close this tab, open a terminal in the econest folder, run:  node server.js  and then open http://localhost:3000");
  try{d=await r.json()}catch(e){}
  if(r.status===401&&url!=="/api/login"&&url!=="/api/me"&&!url.startsWith("/api/me/password")){location.reload();throw new Error("Session ended. Please log in again.")}
  if(!r.ok)throw new Error(d.error||"Something went wrong.");
  return d;
}
const Auth={user:null,isAdmin:()=>!!Auth.user&&Auth.user.role==="admin",started:false,
  async boot(start){
    const q=s=>document.querySelector(s);this.start=start;
    let bootErr="";try{const d=await api("/api/me");this.enter(d.user);return}catch(e){bootErr=e.message}
    q("#auth").hidden=false;
    const mode=m=>{q("#auth").dataset.mode=m;q("#authErr").textContent="";q("#tabLogin").classList.toggle("on",m==="login");q("#tabReg").classList.toggle("on",m==="register")};
    q("#tabLogin").onclick=()=>mode("login");q("#tabReg").onclick=()=>mode("register");mode("login");if(bootErr&&bootErr.includes("not running"))q("#authErr").textContent=bootErr;
    document.querySelectorAll(".pwEye").forEach(b=>b.onclick=()=>{const i=b.previousElementSibling;i.type=i.type==="password"?"text":"password"});
    const meter=q("#rPw");meter.oninput=()=>{const v=meter.value;let s=0;if(v.length>=8)s++;if(v.length>=12)s++;if(/[A-Z]/.test(v)&&/[a-z]/.test(v))s++;if(/\d/.test(v))s++;if(/[^A-Za-z0-9]/.test(v))s++;
      const bar=q("#pwBar");bar.style.width=(v?Math.max(12,s*20):0)+"%";bar.style.background=["#c0392b","#c0392b","#e3a43b","#e3a43b","#4caf6a","#2f8f5a"][s];q("#pwTxt").textContent=v?["Very weak","Weak","Okay","Okay","Strong","Very strong"][s]:""};
    const submit=async(path,payload,btn)=>{const err=q("#authErr");err.textContent="";btn.disabled=true;
      try{const d=await api(path,"POST",payload);this.enter(d.user)}catch(e){err.textContent=e.message;btn.disabled=false}};
    q("#loginForm").onsubmit=e=>{e.preventDefault();submit("/api/login",{email:q("#lEmail").value,password:q("#lPw").value},q("#lBtn"))};
    q("#regForm").onsubmit=e=>{e.preventDefault();const err=q("#authErr");
      if(q("#rPw").value!==q("#rPw2").value){err.textContent="The two passwords do not match.";return}
      submit("/api/register",{name:q("#rName").value,email:q("#rEmail").value,phone:q("#rPhone").value,password:q("#rPw").value},q("#rBtn"))};
  },
  enter(u){this.user=u;document.querySelector("#auth").hidden=true;document.querySelector(".app").hidden=false;if(!this.started){this.started=true;this.start()}},
  async logout(){try{await api("/api/logout","POST")}catch(e){}location.reload()}
};
