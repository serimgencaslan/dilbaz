/* Çevrimiçi: Firebase (Firestore REST) üzerinde sıralamalar ve haftalık ligler */
(function(){
"use strict";
const A = window.A, $ = A.$, P = A.P, C = A.C, store = A.store, el = A.el;
const O = A.O = {};
const cfg = window.LB_CONFIG || {};
O.enabled = !!(cfg.apiKey && cfg.projectId);
const FS = "https://firestore.googleapis.com/v1/projects/" + cfg.projectId + "/databases/(default)/documents";
let tok = null;

/* ---------- Firebase istemcisi ---------- */
async function req(url, opt, ms){
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms || 9000);
  try{
    const r = await fetch(url, Object.assign({signal:ac.signal}, opt || {}));
    const j = await r.json().catch(() => ({}));
    if(!r.ok) throw new Error((j.error && (j.error.message || j.error.status)) || ("HTTP " + r.status));
    return j;
  } finally { clearTimeout(t); }
}
async function token(){
  if(tok && tok.exp > Date.now() + 60000) return tok.id;
  const rt = store.get("lb_rt", "");
  if(rt){
    try{
      const j = await req("https://securetoken.googleapis.com/v1/token?key=" + cfg.apiKey, {method:"POST", headers:{"Content-Type":"application/x-www-form-urlencoded"}, body:"grant_type=refresh_token&refresh_token=" + encodeURIComponent(rt)});
      tok = {id:j.id_token, exp:Date.now() + (+j.expires_in || 3600) * 1000}; store.set("lb_rt", j.refresh_token); store.set("lb_uid", j.user_id); return tok.id;
    }catch(e){}
  }
  const j = await req("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + cfg.apiKey, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({returnSecureToken:true})});
  tok = {id:j.idToken, exp:Date.now() + (+j.expiresIn || 3600) * 1000}; store.set("lb_rt", j.refreshToken); store.set("lb_uid", j.localId); store.set("lb_synced", {});
  return tok.id;
}
async function put(coll, score){
  const id = await token(), uid = store.get("lb_uid", "");
  const mask = "updateMask.fieldPaths=name&updateMask.fieldPaths=score&updateMask.fieldPaths=updatedAt";
  await req(FS + "/" + coll + "/" + uid + "?" + mask, {method:"PATCH", headers:{"Content-Type":"application/json", "Authorization":"Bearer " + id},
    body:JSON.stringify({fields:{name:{stringValue:Array.from(P.avatar() + " " + P.nick()).slice(0, 18).join("")}, score:{integerValue:String(Math.floor(score))}, updatedAt:{timestampValue:new Date().toISOString()}}})});
}
async function top(coll, n){
  const j = await req(FS + ":runQuery?key=" + cfg.apiKey, {method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify({structuredQuery:{from:[{collectionId:coll}], orderBy:[{field:{fieldPath:"score"}, direction:"DESCENDING"}], limit:n || 50}})});
  return (Array.isArray(j) ? j : []).filter(x => x.document).map(x => ({uid:x.document.name.split("/").pop(), name:(x.document.fields.name || {}).stringValue || "?", score:+((x.document.fields.score || {}).integerValue || 0)}));
}
async function count(coll, above){
  const q = {from:[{collectionId:coll}]};
  if(above != null) q.where = {fieldFilter:{field:{fieldPath:"score"}, op:"GREATER_THAN", value:{integerValue:String(above)}}};
  const j = await req(FS + ":runAggregationQuery?key=" + cfg.apiKey, {method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify({structuredAggregationQuery:{structuredQuery:q, aggregations:[{alias:"c", count:{}}]}})});
  const r = Array.isArray(j) && j[0] && j[0].result; return r ? +r.aggregateFields.c.integerValue : 0;
}

/* ---------- sıralama tabloları ---------- */
const BOARD_NAMES = {survival:"Hayatta Kal", endless:"Sonsuz", mixed:"Tüm Seviyeler", listen:"Dinleme", daily:"Günlük", theme:"Tema"};
const boardName = b => {
  const parts = b.split("_"); let d = "mix";
  if(parts.length > 1 && (parts[parts.length - 1] === "tr" || parts[parts.length - 1] === "en")) d = parts.pop();
  const [m, x] = parts;
  return BOARD_NAMES[m] + (m === "daily" ? " #" + C.dailyNo() : m === "theme" ? " · " + C.themeNow().name : x ? " " + x : "") + (["survival","endless","mixed","theme"].includes(m) ? " · " + A.DIRS[d] : "");
};
O.boardName = boardName;
async function submitBoard(b, score){
  const sy = store.get("lb_synced", {}); const k = b + "|" + P.nick() + P.avatar();
  if(sy[b] && sy[b].s >= score && sy[b].k === k) return;
  await put("lb_" + b, score); sy[b] = {s:score, k}; store.set("lb_synced", sy);
}
async function syncBoards(){
  if(!O.enabled || !P.nick()) return;
  const keys = ["daily_" + A.today()];
  A.LEVELS.forEach(L => keys.push("listen_" + L.code));
  ["", "_tr", "_en"].forEach(s => {
    keys.push("mixed" + s, "theme_" + A.weekId() + s);
    ["survival","endless"].forEach(m => A.LEVELS.forEach(L => keys.push(m + "_" + L.code + s)));
  });
  for(const b of keys){ const s = P.best(b); if(s > 0){ try{ await submitBoard(b, s); }catch(e){} } }
}

/* ---------- haftalık ligler ---------- */
O.TIERS = [{e:"🥉", n:"Bronz"}, {e:"🥈", n:"Gümüş"}, {e:"🥇", n:"Altın"}, {e:"💎", n:"Elmas"}];
O.tier = () => store.get("tier", 0);
const lgColl = (week, tier) => "lg_" + week + "_" + tier;
const cut = n => Math.max(1, Math.min(5, Math.ceil(n * 0.2)));
let wTimer = 0;
O.submitWeekly = () => {
  if(!O.enabled || !P.nick()) return;
  clearTimeout(wTimer);
  wTimer = setTimeout(async () => {
    const xp = P.weekXP(); if(xp <= 0) return;
    try{ await put(lgColl(A.weekId(), O.tier()), xp); store.set("lgLast", {w:A.weekId(), t:O.tier()}); }catch(e){}
  }, 600);
};
// Yeni haftada geçen haftanın sonucunu değerlendir: terfi / düşme
O.evaluate = async () => {
  if(!O.enabled || !P.nick()) return;
  const last = store.get("lgLast", null);
  if(!last || last.w === A.weekId() || store.get("lgEval", "") === last.w) return;
  try{
    const my = (await top(lgColl(last.w, last.t), 200)), uid = store.get("lb_uid", "");
    const n = my.length, r = my.findIndex(x => x.uid === uid) + 1;
    store.set("lgEval", last.w);
    if(!r) return;
    let t = last.t, msg = null;
    if(r <= cut(n) && t < 3 && n >= 2){ t++; P.bump("promotions"); msg = {emo:O.TIERS[t].e, title:O.TIERS[t].n + " Lig'e yükseldin! 🎉", text:"Geçen hafta " + n + " oyuncu arasında " + r + ". oldun. +50 🪙"}; P.addCoins(50); }
    else if(t > 0 && n >= 10 && r > n - cut(n)){ t--; msg = {emo:"📉", title:O.TIERS[t].n + " Lig'e düştün", text:"Geçen hafta " + n + " oyuncu arasında " + r + ". oldun. Bu hafta daha çok XP topla, geri dön!"}; }
    else msg = {emo:O.TIERS[t].e, title:O.TIERS[t].n + " Lig'de kaldın", text:"Geçen hafta " + n + " oyuncu arasında " + r + ". oldun. İlk " + cut(n) + " bir üst lige çıkar!"};
    store.set("tier", t);
    A.dialog(Object.assign(msg, {buttons:[{label:"Hadi!"}]}));
  }catch(e){}
};

/* ---------- oyun sonu ---------- */
O.afterGame = async R => {
  O.submitWeekly();
  if(!O.enabled || !R.board || !(R.g.score > 0)) return;
  const el2 = $("rRank");
  if(!P.nick()){
    el2.innerHTML = ""; const bt = el("button", null, "Sıralamaya girmek için isim seç ➜");
    bt.addEventListener("click", () => A.editNick(() => O.afterGame(R))); el2.appendChild(bt); return;
  }
  el2.textContent = "Sıralama yükleniyor…";
  try{
    await submitBoard(R.board, R.best);
    const [r, n] = await Promise.all([count("lb_" + R.board, R.best), count("lb_" + R.board)]);
    R.rankText = "🌍 " + boardName(R.board) + ": " + (r + 1) + ". / " + n + " oyuncu";
    if(A.current === "result") el2.textContent = R.rankText;
  }catch(e){ el2.textContent = "Sıralamaya bağlanılamadı (internet?)"; }
};

/* ---------- LİG / SIRALAMA ekranı ---------- */
let view = "league", bmode = "survival", blv = null, bdir = null, seq = 0;
function row(rk, name, score, me, cls){
  const d = el("div", "lbrow" + (me ? " me" : "") + (cls ? " " + cls : ""));
  d.appendChild(el("span", "rk" + (rk <= 3 ? " medal" : ""), rk === 1 ? "🥇" : rk === 2 ? "🥈" : rk === 3 ? "🥉" : String(rk)));
  d.appendChild(el("span", "nm", name)); d.appendChild(el("span", "sc", A.fmt(score))); return d;
}
const msg = html => { const d = el("div", "lbmsg"); d.innerHTML = html; return d; };
function render(){
  $("lgTabs").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === view));
  $("lgView").classList.toggle("hide", view !== "league");
  $("bdView").classList.toggle("hide", view !== "boards");
  if(view === "league") renderLeague(); else renderBoards();
}
async function renderLeague(){
  const t = O.tier(), T = O.TIERS[t];
  $("tierCard").className = "tier t" + t;
  $("tierEm").textContent = T.e; $("tierName").textContent = T.n + " Lig";
  $("tierSub").textContent = "Bu hafta " + A.fmt(P.weekXP()) + " XP · bitişe " + A.countdown(A.weekEnd());
  $("tierLad").innerHTML = ""; O.TIERS.forEach((x, i) => $("tierLad").appendChild(el("span", i === t ? "on" : "", x.e)));
  const list = $("lgList"); list.innerHTML = "";
  if(!O.enabled){ list.appendChild(msg("<b>Ligler çok yakında!</b><br>Her hafta aynı ligdeki oyuncularla XP yarışı yapacaksın: ilk 5 bir üst lige çıkar.<br><br>Bu hafta topladığın XP: <b>" + A.fmt(P.weekXP()) + "</b>")); return; }
  if(!P.nick()){ list.appendChild(msg("Ligde yarışmak için bir isim seç.")); const b = el("button", "btn sm", "İsim seç ✏️"); b.style.margin = "0 auto 16px"; b.style.display = "block"; b.onclick = () => A.editNick(() => { O.submitWeekly(); setTimeout(render, 900); }); list.appendChild(b); return; }
  list.appendChild(msg("Yükleniyor…"));
  const my = ++seq;
  try{
    const rows = await top(lgColl(A.weekId(), t), 100); if(my !== seq) return;
    list.innerHTML = "";
    const uid = store.get("lb_uid", ""), n = rows.length, c = cut(n);
    if(!n) list.appendChild(msg("Bu hafta ligde henüz kimse yok. Bir oyun oyna, <b>ilk sen ol!</b>"));
    rows.slice(0, 30).forEach((r, i) => {
      if(i === 0 && t < 3 && n >= 2) list.appendChild(el("div", "zone up", "⬆ Terfi bölgesi"));
      const up = i < c && t < 3 && n >= 2, down = t > 0 && n >= 10 && i >= n - c;
      if(down && (i === n - c)) list.appendChild(el("div", "zone down", "⬇ Düşme bölgesi"));
      list.appendChild(row(i + 1, r.name, r.score, r.uid === uid, up ? "up" : down ? "down" : ""));
      if(i === c - 1 && t < 3 && n > c) list.appendChild(el("div", "zone", "Güvenli bölge"));
    });
    const mi = rows.findIndex(r => r.uid === uid);
    $("lgMe").textContent = mi >= 0 ? "Bu haftaki yerin: " + (mi + 1) + ". / " + n + " oyuncu" : "Bu hafta XP kazanınca listeye girersin";
  }catch(e){ if(my !== seq) return; list.innerHTML = ""; list.appendChild(msg("<b>Bağlanılamadı.</b><br>İnternetini kontrol edip tekrar dene.")); }
}
async function renderBoards(){
  blv = blv || A.settings.level;
  bdir = bdir || A.settings.dir;
  const hasDir = ["survival","endless","mixed","theme"].includes(bmode);
  $("bdDirs").classList.toggle("hide", !hasDir);
  $("bdDirs").querySelectorAll("button").forEach(x => x.classList.toggle("on", x.dataset.v === bdir));
  const sfx = hasDir ? A.dirSuffix(bdir) : "";
  $("bdModes").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === bmode));
  const hasLv = ["survival","endless","listen"].includes(bmode);
  $("bdLevels").classList.toggle("hide", !hasLv);
  $("bdLevels").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === blv));
  const b = (hasLv ? bmode + "_" + blv : bmode === "daily" ? "daily_" + A.today() : bmode === "theme" ? "theme_" + A.weekId() : "mixed") + sfx;
  const mine = P.best(b), list = $("bdList"); list.innerHTML = "";
  $("bdMe").textContent = boardName(b) + " rekorun: " + A.fmt(mine);
  if(!O.enabled){ list.appendChild(msg("<b>Genel sıralama çok yakında!</b><br>Yakında herkesle yarışacaksın. Şimdilik kendi rekorun: <b>" + A.fmt(mine) + "</b>")); return; }
  list.appendChild(msg("Yükleniyor…"));
  const my = ++seq;
  try{
    const rows = await top("lb_" + b, 50); if(my !== seq) return;
    list.innerHTML = "";
    const uid = store.get("lb_uid", "");
    if(!rows.length) list.appendChild(msg("Bu tabloda henüz kimse yok. <b>İlk sen ol!</b>"));
    rows.forEach((r, i) => list.appendChild(row(i + 1, r.name, r.score, r.uid === uid)));
    if(mine > 0 && P.nick()){ const [r, n] = await Promise.all([count("lb_" + b, mine), count("lb_" + b)]); if(my === seq) $("bdMe").textContent = "Sıran: " + (r + 1) + ". / " + n + " · rekorun " + A.fmt(mine); }
  }catch(e){ if(my !== seq) return; list.innerHTML = ""; list.appendChild(msg("<b>Bağlanılamadı.</b><br>İnternetini kontrol edip tekrar dene.")); }
}
A.LEVELS.forEach(L => { const b = el("button", null, L.code); b.dataset.v = L.code; $("bdLevels").appendChild(b); });
$("bdLevels").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; blv = b.dataset.v; A.vibrate(6); renderBoards(); });
$("bdDirs").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; bdir = b.dataset.v; A.vibrate(6); renderBoards(); });
$("bdModes").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; bmode = b.dataset.v; A.vibrate(6); renderBoards(); });
$("lgTabs").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; view = b.dataset.v; A.vibrate(6); render(); });
A.on("show:league", () => { render(); if(O.enabled && P.nick()) syncBoards(); });
A.on("nick", () => { if(O.enabled){ store.set("lb_synced", {}); syncBoards(); O.submitWeekly(); } });
setInterval(() => { if(A.current === "league" && view === "league") $("tierSub").textContent = "Bu hafta " + A.fmt(P.weekXP()) + " XP · bitişe " + A.countdown(A.weekEnd()); }, 1000);
if(O.enabled) setTimeout(() => { O.evaluate(); syncBoards(); O.submitWeekly(); }, 1500);
})();
