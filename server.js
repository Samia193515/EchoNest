/* EcoNest secure server — zero dependencies, Node 16+.  Run:  node server.js  */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");

const PORT = +process.env.PORT || 3000;
const ROOT = __dirname, DATA_DIR = path.join(ROOT, "data"), DB_FILE = path.join(DATA_DIR, "db.json");
const SESSION_DAYS = 7, MAX_BODY = 20 * 1024;
const COOKIE = "econest_sid";

/* ---------- tiny JSON database (atomic writes) ---------- */
fs.mkdirSync(DATA_DIR, { recursive: true });
let db = { seq: 0, users: [], sessions: [], plans: [], logs: [] };
try { db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, "utf8"))); } catch (e) { /* first run */ }
let saveT = null;
function persist() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const tmp = DB_FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(db), { mode: 0o600 });
    fs.renameSync(tmp, DB_FILE);
  }, 100);
}
const id = () => ++db.seq;
const now = () => Date.now();

/* ---------- password hashing (scrypt + per-user salt) ---------- */
const hashPw = pw => { const s = crypto.randomBytes(16); return s.toString("hex") + ":" + crypto.scryptSync(pw, s, 64, { N: 16384, r: 8, p: 1 }).toString("hex"); };
function checkPw(pw, stored) {
  const [s, h] = String(stored).split(":");
  const a = crypto.scryptSync(pw, Buffer.from(s, "hex"), 64, { N: 16384, r: 8, p: 1 }), b = Buffer.from(h, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const DUMMY = hashPw("dummy-password-for-timing"); // so unknown emails take the same time as real ones
const sha = t => crypto.createHash("sha256").update(t).digest("hex");

/* ---------- validation ---------- */
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const COMMON = new Set(["password", "password1", "12345678", "123456789", "qwerty123", "iloveyou", "admin123", "econest123", "11111111", "abc12345"]);
function pwProblem(pw) {
  if (typeof pw !== "string" || pw.length < 8) return "Password must be at least 8 characters.";
  if (pw.length > 128) return "Password is too long.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Password needs at least one letter and one number.";
  if (COMMON.has(pw.toLowerCase())) return "That password is too common. Choose another.";
  return null;
}
const clean = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, max);
const publicUser = u => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role });

/* ---------- logging + rate limiting ---------- */
function log(userId, email, event, req) {
  db.logs.unshift({ t: now(), userId, email, event, ip: ip(req) });
  db.logs.length = Math.min(db.logs.length, 500);
  persist();
}
const ip = req => req.socket.remoteAddress || "?";
const hits = new Map();
function limited(key, max, windowMs) {
  const t = now(), arr = (hits.get(key) || []).filter(x => t - x < windowMs);
  arr.push(t); hits.set(key, arr);
  return arr.length > max;
}
setInterval(() => { const t = now(); for (const [k, v] of hits) if (!v.some(x => t - x < 3600e3)) hits.delete(k); db.sessions = db.sessions.filter(s => s.exp > t); }, 600e3).unref();

/* ---------- sessions ---------- */
function parseCookies(req) {
  const o = {}; (req.headers.cookie || "").split(";").forEach(p => { const i = p.indexOf("="); if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return o;
}
function setCookie(req, res, val, maxAge) {
  const secure = req.socket.encrypted || req.headers["x-forwarded-proto"] === "https";
  res.setHeader("Set-Cookie", `${COOKIE}=${val}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? "; Secure" : ""}`);
}
function startSession(req, res, user) {
  const tok = crypto.randomBytes(32).toString("hex");
  db.sessions.push({ h: sha(tok), uid: user.id, exp: now() + SESSION_DAYS * 864e5 });
  setCookie(req, res, tok, SESSION_DAYS * 86400); persist();
}
function currentUser(req) {
  const tok = parseCookies(req)[COOKIE]; if (!tok) return null;
  const h = sha(tok), s = db.sessions.find(x => x.h === h && x.exp > now()); if (!s) return null;
  const u = db.users.find(x => x.id === s.uid);
  return u && u.status === "active" ? u : null;
}
const killSessions = uid => { db.sessions = db.sessions.filter(s => s.uid !== uid); };

/* ---------- first-run admin ---------- */
if (!db.users.some(u => u.role === "admin")) {
  const email = (process.env.ADMIN_EMAIL || "admin@econest.local").toLowerCase();
  const pw = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString("base64url") + "7";
  db.users.push({ id: id(), name: "Administrator", email, phone: "", passHash: hashPw(pw), role: "admin", status: "active", createdAt: now(), lastLoginAt: null, loginCount: 0, failed: 0, lockUntil: 0 });
  persist();
  console.log("\n==============================================");
  console.log(" ADMIN ACCOUNT CREATED (shown only once!)");
  console.log("  Email   : " + email);
  console.log("  Password: " + pw);
  console.log(" Log in, then change it in Settings.");
  console.log("==============================================\n");
}

/* ---------- http helpers ---------- */
const SEC_HEADERS = {
  "Content-Security-Policy": "default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()", "Cross-Origin-Opener-Policy": "same-origin"
};
function send(res, code, body, type = "application/json; charset=utf-8", extra = {}) {
  res.writeHead(code, Object.assign({ "Content-Type": type, "Cache-Control": "no-store" }, SEC_HEADERS, extra));
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
const fail = (res, code, msg) => send(res, code, { error: msg });
function readJson(req) {
  return new Promise((ok, no) => {
    let n = 0; const chunks = [];
    req.on("data", c => { n += c.length; if (n > MAX_BODY) { no(new Error("big")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {}); } catch (e) { no(new Error("json")); } });
    req.on("error", no);
  });
}

/* ---------- static files (whitelist only) ---------- */
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
function serveStatic(req, res, pathname) {
  if (pathname === "/") pathname = "/index.html";
  const ok = pathname === "/index.html" || /^\/(css|js|img)\/[\w.\-]+$/.test(pathname);
  if (!ok) return fail(res, 404, "Not found");
  const file = path.join(ROOT, pathname);
  if (!file.startsWith(ROOT + path.sep)) return fail(res, 404, "Not found");
  fs.readFile(file, (e, buf) => e ? fail(res, 404, "Not found") : send(res, 200, buf, MIME[path.extname(file)] || "application/octet-stream", { "Cache-Control": "no-cache" }));
}

/* ---------- API ---------- */
async function api(req, res, pathname) {
  const m = req.method;
  if (m !== "GET") { // CSRF defence: custom header + same-origin check (on top of SameSite=Strict cookies)
    if (req.headers["x-econest"] !== "1") return fail(res, 403, "Blocked.");
    const o = req.headers.origin; if (o && new URL(o).host !== req.headers.host) return fail(res, 403, "Blocked.");
  }
  let body = {};
  if (m === "POST" || m === "PATCH" || m === "PUT") { try { body = await readJson(req); } catch (e) { return fail(res, 400, "Bad request."); } }

  /* --- public: register / login --- */
  if (pathname === "/api/register" && m === "POST") {
    if (limited("reg:" + ip(req), 10, 3600e3)) return fail(res, 429, "Too many sign-ups. Try again later.");
    const name = clean(body.name, 60), email = clean(body.email, 120).toLowerCase(), phone = clean(body.phone, 20), pw = body.password;
    if (name.length < 2) return fail(res, 400, "Please enter your name.");
    if (!EMAIL_RE.test(email)) return fail(res, 400, "Please enter a valid email.");
    if (phone && !/^[+\d][\d\s\-]{6,18}$/.test(phone)) return fail(res, 400, "Phone number looks wrong.");
    const pp = pwProblem(pw); if (pp) return fail(res, 400, pp);
    if (db.users.some(u => u.email === email)) return fail(res, 409, "An account with this email already exists. Try logging in.");
    const u = { id: id(), name, email, phone, passHash: hashPw(pw), role: "user", status: "active", createdAt: now(), lastLoginAt: now(), loginCount: 1, failed: 0, lockUntil: 0 };
    db.users.push(u); log(u.id, email, "register", req); startSession(req, res, u);
    return send(res, 201, { user: publicUser(u) });
  }
  if (pathname === "/api/login" && m === "POST") {
    const email = clean(body.email, 120).toLowerCase(), pw = typeof body.password === "string" ? body.password.slice(0, 128) : "";
    if (limited("login:" + ip(req), 20, 15 * 60e3)) return fail(res, 429, "Too many attempts. Please wait 15 minutes.");
    const u = db.users.find(x => x.email === email);
    if (u && u.lockUntil > now()) { checkPw(pw, DUMMY); return fail(res, 429, "Account locked for a few minutes after too many wrong passwords."); }
    const good = checkPw(pw, u ? u.passHash : DUMMY);
    if (!u || !good) {
      if (u) { u.failed = (u.failed || 0) + 1; if (u.failed >= 5) { u.lockUntil = now() + 15 * 60e3; u.failed = 0; } log(u.id, email, "login_failed", req); }
      return fail(res, 401, "Email or password is incorrect.");
    }
    if (u.status !== "active") return fail(res, 403, "This account has been disabled. Please contact the admin.");
    u.failed = 0; u.lockUntil = 0; u.lastLoginAt = now(); u.loginCount = (u.loginCount || 0) + 1;
    log(u.id, email, "login", req); startSession(req, res, u);
    return send(res, 200, { user: publicUser(u) });
  }
  if (pathname === "/api/logout" && m === "POST") {
    const tok = parseCookies(req)[COOKIE]; if (tok) { db.sessions = db.sessions.filter(s => s.h !== sha(tok)); persist(); }
    setCookie(req, res, "", 0); return send(res, 200, { ok: true });
  }

  /* --- everything below needs a logged-in user --- */
  const me = currentUser(req); if (!me) return fail(res, 401, "Please log in.");

  if (pathname === "/api/me" && m === "GET") return send(res, 200, { user: publicUser(me) });
  if (pathname === "/api/me" && m === "PATCH") {
    const name = clean(body.name, 60); if (name.length < 2) return fail(res, 400, "Name is too short.");
    me.name = name; persist(); return send(res, 200, { user: publicUser(me) });
  }
  if (pathname === "/api/me/password" && m === "POST") {
    if (limited("pw:" + me.id, 8, 15 * 60e3)) return fail(res, 429, "Too many attempts.");
    if (!checkPw(String(body.current || ""), me.passHash)) return fail(res, 401, "Current password is wrong.");
    const pp = pwProblem(body.next); if (pp) return fail(res, 400, pp);
    me.passHash = hashPw(body.next);
    const keep = sha(parseCookies(req)[COOKIE]); db.sessions = db.sessions.filter(s => s.uid !== me.id || s.h === keep); // log out other devices
    log(me.id, me.email, "password_changed", req); return send(res, 200, { ok: true });
  }

  /* --- saved plans (each user sees ONLY their own) --- */
  if (pathname === "/api/plans" && m === "GET") return send(res, 200, { plans: db.plans.filter(p => p.uid === me.id).map(p => p.data).reverse() });
  if (pathname === "/api/plans" && m === "POST") {
    if (db.plans.filter(p => p.uid === me.id).length >= 100) return fail(res, 400, "Plan limit reached. Delete some old plans.");
    const d = body.plan || {}, str = (s, n) => clean(s, n), num = n => Math.max(0, Math.min(1e9, +n || 0));
    const data = { id: id(), name: str(d.name, 80) || "My design", room: str(d.room, 40), style: str(d.style, 40), area: num(d.area), light: str(d.light, 40), budget: num(d.budget), cost: num(d.cost), score: num(d.score), rk: str(d.rk, 20), own: num(d.own),
      items: (Array.isArray(d.items) ? d.items : []).slice(0, 60).map(x => (typeof x === "object" && x) ? { n: str(x.n, 80), p: num(x.p) } : { n: str(x, 80), p: 0 }), savedAt: now() };
    db.plans.push({ uid: me.id, data }); persist(); return send(res, 201, { plan: data });
  }
  let mm;
  if ((mm = pathname.match(/^\/api\/plans\/(\d+)$/)) && m === "DELETE") {
    db.plans = db.plans.filter(p => !(p.uid === me.id && p.data.id === +mm[1])); persist(); return send(res, 200, { ok: true });
  }
  if (pathname === "/api/plans" && m === "DELETE") { db.plans = db.plans.filter(p => p.uid !== me.id); persist(); return send(res, 200, { ok: true }); }

  /* --- ADMIN only (checked on the server, not just hidden in the UI) --- */
  if (pathname.startsWith("/api/admin/")) {
    if (me.role !== "admin") return fail(res, 403, "Admins only.");
    const adminUser = u => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, status: u.status, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt, loginCount: u.loginCount || 0, plans: db.plans.filter(p => p.uid === u.id).length });
    if (pathname === "/api/admin/users" && m === "GET") return send(res, 200, { users: db.users.map(adminUser) });
    if (pathname === "/api/admin/logs" && m === "GET") return send(res, 200, { logs: db.logs.slice(0, 100) });
    if ((mm = pathname.match(/^\/api\/admin\/users\/(\d+)$/))) {
      const u = db.users.find(x => x.id === +mm[1]); if (!u) return fail(res, 404, "User not found.");
      if (m === "GET") return send(res, 200, { user: adminUser(u), plans: db.plans.filter(p => p.uid === u.id).map(p => p.data).reverse(), logs: db.logs.filter(l => l.userId === u.id).slice(0, 15) });
      if (u.id === me.id) return fail(res, 400, "You cannot do this to your own account.");
      if (m === "PATCH") {
        if (!["active", "disabled"].includes(body.status)) return fail(res, 400, "Bad status.");
        u.status = body.status; if (u.status === "disabled") killSessions(u.id);
        log(me.id, me.email, "admin_" + u.status + ":" + u.email, req); return send(res, 200, { user: adminUser(u) });
      }
      if (m === "DELETE") {
        db.users = db.users.filter(x => x.id !== u.id); db.plans = db.plans.filter(p => p.uid !== u.id); killSessions(u.id);
        log(me.id, me.email, "admin_deleted:" + u.email, req); return send(res, 200, { ok: true });
      }
    }
    if ((mm = pathname.match(/^\/api\/admin\/users\/(\d+)\/reset-password$/)) && m === "POST") {
      const u = db.users.find(x => x.id === +mm[1]); if (!u) return fail(res, 404, "User not found.");
      if (u.id === me.id) return fail(res, 400, "Use Settings to change your own password.");
      const temp = crypto.randomBytes(7).toString("base64url") + "9"; u.passHash = hashPw(temp); u.failed = 0; u.lockUntil = 0; killSessions(u.id);
      log(me.id, me.email, "admin_reset_pw:" + u.email, req); return send(res, 200, { temp });
    }
  }
  return fail(res, 404, "Not found");
}

http.createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (pathname.startsWith("/api/")) return api(req, res, pathname).catch(e => { console.error(e); fail(res, 500, "Server error."); });
    if (req.method !== "GET" && req.method !== "HEAD") return fail(res, 405, "Method not allowed");
    serveStatic(req, res, pathname);
  } catch (e) { fail(res, 400, "Bad request"); }
}).listen(PORT, () => console.log(`EcoNest running → http://localhost:${PORT}`));
