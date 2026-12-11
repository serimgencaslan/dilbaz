/* Arkadaşa meydan okuma: sunucusuz, kodla çalışır.
   Kod = tohum + seviye + puan + 10 sorunun sonucu + sürüm parmak izi + sağlama, ardından isim.
   Aynı tohum her telefonda aynı 10 soruyu (aynı şıklarla) üretir. */
(function(){
"use strict";
const A = window.A, $ = A.$, P = A.P, C = A.C, store = A.store, el = A.el;
const Ch = A.Chal = {};
A.MODES.challenge = {name:"Meydan Okuma", icon:"⚔️", lives:Infinity, jokers:false, list:true, fixedTime:10};
const MIX = 6;
const FP = () => A.WORDS.length % 256;
const lvName = lv => lv === MIX ? "Tüm seviyeler (A1–C2)" : A.LEVELS[lv].code + " · " + A.LEVELS[lv].name;
const DIR_CODES = ["mix", "tr", "en"];
const fullName = c => lvName(c.lv) + " · " + A.DIRS[c.dir || "mix"];
const cleanName = s => (s || "").replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü]/g, "").slice(0, 12);

/* ---------- soru üretimi ---------- */
C.chalQuestions = (seed, lv, dir) => {
  const r = A.seeded(A.hash("meydan:" + seed + ":" + lv));
  const plan = lv === MIX ? ["A1","A1","A2","A2","B1","B1","B2","B2","C1","C2"] : Array(10).fill(A.LEVELS[lv].code);
  const used = new Set();
  return plan.map(code => {
    let w; do { w = A.pick(A.BY_LEVEL[code], r); } while(used.has(w.id) || /\(/.test(w.en));
    used.add(w.id);
    const ask = r() < .5 ? "tr" : "en";   // rastgelelik sırası yön ne olursa olsun aynı kalsın
    return {w, ask: dir === "tr" || dir === "en" ? dir : ask, opts:A.buildOptions(w, r)};
  });
};

/* ---------- kod ---------- */
// Crockford base32: karıştırılabilecek I, L, O, U harfleri yok (O→0, I/L→1 olarak okunur)
const B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function toB32(n, len){ let s = ""; while(n > 0n){ s = B32[Number(n & 31n)] + s; n >>= 5n; } return s.padStart(len, "0"); }
function fromB32(s){ let n = 0n; for(let c of s.toUpperCase()){ if(c === "O") c = "0"; if(c === "I" || c === "L") c = "1"; const v = B32.indexOf(c); if(v < 0) return null; n = (n << 5n) | BigInt(v); } return n; }
function sum6(n){ let s = 0; while(n > 0n){ s += Number(n & 63n); n >>= 6n; } return s % 64; }
// Sürüm 2 düzeni: sürüm 2 · tohum 23 · seviye 3 · yön 2 · puan 11 · işaretler 20 · parmak izi 8 · sağlama 6 = 75 bit
Ch.encode = ({seed, lv, dir, score, marks}, name) => {
  let n = 2n;
  n = (n << 23n) | BigInt(seed & 0x7FFFFF);
  n = (n << 3n) | BigInt(lv);
  n = (n << 2n) | BigInt(Math.max(0, DIR_CODES.indexOf(dir || "mix")));
  n = (n << 11n) | BigInt(Math.min(2047, Math.max(0, Math.round(score))));
  let m = 0n; marks.forEach(x => { m = (m << 2n) | BigInt(x === 1 ? 1 : x === 0 ? 0 : 2); });
  n = (n << 20n) | m;
  n = (n << 8n) | BigInt(FP());
  n = (n << 6n) | BigInt(sum6(n));
  const s = toB32(n, 15), nm = cleanName(name);
  return "KA-" + s.slice(0, 5) + "-" + s.slice(5, 10) + "-" + s.slice(10) + (nm ? "-" + nm : "");
};
Ch.decode = text => {
  const m = /[Kk][Aa]-?([0-9A-Za-z]{5})-?([0-9A-Za-z]{5})-?([0-9A-Za-z]{5})(?:-([0-9A-Za-zÇĞİÖŞÜçğıöşü]{1,12}))?/.exec(text || "");
  if(!m) return {err:"Kod bulunamadı. KA- ile başlayan kodu yapıştır."};
  let n = fromB32(m[1] + m[2] + m[3]);
  if(n === null) return {err:"Kod geçersiz."};
  const chk = Number(n & 63n); n >>= 6n;
  if(sum6(n) !== chk) return {err:"Kod hatalı yazılmış gibi görünüyor. Tekrar kopyala."};
  const fp = Number(n & 255n); n >>= 8n;
  let mm = n & 0xFFFFFn; n >>= 20n;
  // Sürüm, en üstteki 2 bitte: 1 = eski düzen (yön yok), 2 = yönlü düzen
  const ver = Number(n >> 39n);
  let score, lv, seed, dir = "mix";
  if(ver === 2){
    score = Number(n & 2047n); n >>= 11n;
    dir = DIR_CODES[Number(n & 3n)] || "mix"; n >>= 2n;
    lv = Number(n & 7n); n >>= 3n;
    seed = Number(n & 0x7FFFFFn); n >>= 23n;
  }else if(ver === 1){
    score = Number(n & 4095n); n >>= 12n;
    lv = Number(n & 7n); n >>= 3n;
    seed = Number(n & 0xFFFFFFn); n >>= 24n;
  }else return {err:"Kod geçersiz."};
  if(BigInt(ver) !== n || lv > MIX) return {err:"Kod geçersiz."};
  if(fp !== FP()) return {err:"Bu kod farklı bir uygulama sürümünden geliyor. İkiniz de en güncel sürümü kullanın."};
  const marks = [];
  for(let i = 0; i < 10; i++){ const v = Number(mm & 3n); mm >>= 2n; marks.unshift(v === 1 ? 1 : v === 0 ? 0 : -1); }
  return {seed, lv, dir, score, marks, correct:marks.filter(x => x === 1).length, name:m[4] || "Arkadaşın"};
};

/* ---------- kayıt ---------- */
const list = () => store.get("chals", []);
const save = l => store.set("chals", l.slice(0, 30));
const keyOf = (seed, lv, dir) => seed + "_" + lv + A.dirSuffix(dir);
const find = k => list().find(c => c.k === k);
function upsert(c){ const l = list().filter(x => x.k !== c.k); l.unshift(c); save(l); }

/* ---------- başlatma ---------- */
let pickLv = null, pickDir = null;
Ch.open = () => {
  if(pickLv === null) pickLv = A.LEVELS.findIndex(L => L.code === A.settings.level);
  if(pickDir === null) pickDir = A.settings.dir;
  const box = el("div"); box.appendChild(el("div", "grab"));
  box.appendChild(el("h3", null, "⚔️ Arkadaşına Meydan Oku"));
  box.appendChild(el("p", null, "10 soruyu çöz, sana bir kod verelim. Kodu WhatsApp'tan arkadaşına gönder; o da aynı soruları çözsün. Bakalım kim kazanacak!"));
  const row = el("div", "optrow"); row.style.margin = "16px 0";
  row.appendChild(el("label", null, "Seviye"));
  const seg = el("div", "seg");
  [[A.LEVELS.findIndex(L => L.code === A.settings.level), A.settings.level], [MIX, "Tümü"]].forEach(([v, t]) => {
    const b = el("button", pickLv === v ? "on" : "", t); b.addEventListener("click", () => { pickLv = v; seg.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); A.vibrate(8); }); seg.appendChild(b);
  });
  row.appendChild(seg); box.appendChild(row);
  const row2 = el("div", "optrow"); row2.style.margin = "0 0 16px";
  row2.appendChild(el("label", null, "Soru yönü"));
  const seg2 = el("div", "seg");
  ["tr","en","mix"].forEach(v => {
    const b = el("button", pickDir === v ? "on" : "", A.DIRS[v]); b.addEventListener("click", () => { pickDir = v; seg2.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); A.vibrate(8); }); seg2.appendChild(b);
  });
  row2.appendChild(seg2); box.appendChild(row2);
  const go = el("button", "btn cyan", "Yeni meydan okuma başlat ⚔️");
  go.addEventListener("click", () => { A.closeSheet(); Ch.play(Math.floor(Math.random() * 0x7FFFFF), pickLv, pickDir); });
  box.appendChild(go);
  const enter = el("button", "btn ghost", "🔑 Arkadaşımdan gelen kodu gir"); enter.style.marginTop = "12px";
  enter.addEventListener("click", () => { A.closeSheet(); Ch.enterCode(); });
  box.appendChild(enter);
  const l = list();
  if(l.length){
    box.appendChild(el("div", "sec", "Geçmiş"));
    const lb = el("div", "lblist chlist");
    let w = 0, ls = 0;
    l.slice(0, 10).forEach(c => {
      const r = el("div", "lbrow");
      const res = c.mine && c.opp ? (c.mine.score > c.opp.score ? "🏆" : c.mine.score < c.opp.score ? "💔" : "🤝") : "⏳";
      if(res === "🏆") w++; if(res === "💔") ls++;
      r.appendChild(el("span", "rk", res));
      r.appendChild(el("span", "nm", (c.opp ? c.opp.name : "Gönderildi") + " · " + (c.lv === MIX ? "Tümü" : A.LEVELS[c.lv].code) + " · " + A.DIRS[c.dir || "mix"]));
      r.appendChild(el("span", "sc", (c.mine ? c.mine.correct : "?") + " – " + (c.opp ? c.opp.correct : "?")));
      r.style.cursor = "pointer";
      r.addEventListener("click", () => { A.closeSheet(); if(c.mine) showResult(c, false); else Ch.play(c.seed, c.lv, c.dir || "mix"); });
      lb.appendChild(r);
    });
    box.appendChild(lb);
    box.appendChild(el("p", null, "Toplam: " + w + " galibiyet, " + ls + " mağlubiyet"));
  }
  A.sheet(box);
};
Ch.play = (seed, lv, dir) => A.Q.start({mode:"challenge", seed, lv, dir:dir || "mix"});

/* ---------- kod girme ---------- */
async function readClip(){
  try{ if(A.Native && A.Native.readClipboard){ return A.Native.readClipboard() || ""; } }catch(e){}
  try{ return await navigator.clipboard.readText(); }catch(e){ return null; }
}
Ch.enterCode = prefill => {
  A.dialog({emo:"🔑", title:"Meydan okuma kodu", text:"Arkadaşının gönderdiği mesajı ya da kodu buraya yapıştır.", input:{placeholder:"KA-XXXXX-XXXXX-XXXXX", max:200, value:prefill || ""},
    buttons:[
      {label:"📋 Panodan yapıştır", cls:"ghost", keep:true, fn:async (v, err) => {
        const t = await readClip(); const inp = $("dlgBox").querySelector("input");
        if(t){ inp.value = t; err.textContent = ""; } else err.textContent = "Panoya erişilemedi; kutuya basılı tutup Yapıştır de.";
      }},
      {label:"Başla ⚔️", cls:"cyan", keep:true, fn:(v, err) => {
        const d = Ch.decode(v);
        if(d.err){ err.textContent = d.err; return; }
        const k = keyOf(d.seed, d.lv, d.dir), ex = find(k);
        if(ex && ex.mine && !ex.opp && d.score === ex.mine.score && d.name === cleanName(P.nick())){ err.textContent = "Bu senin kendi kodun 🙂 Arkadaşına gönder!"; return; }
        A.closeDialog();
        if(ex && ex.mine){
          ex.opp = {name:d.name, score:d.score, correct:d.correct, marks:d.marks}; upsert(ex);
          showResult(ex, true);
          return;
        }
        upsert({k, seed:d.seed, lv:d.lv, dir:d.dir, t:Date.now(), mine:null, opp:{name:d.name, score:d.score, correct:d.correct, marks:d.marks}});
        A.dialog({emo:"⚔️", title:d.name + " seni çağırıyor!", text:fullName(d) + " · 10 soru. " + d.name + " " + d.correct + "/10 doğru, " + A.fmt(d.score) + " puan yaptı. Tek hakkın var, jokerler kapalı. Hazır mısın?",
          buttons:[{label:"Başla", cls:"cyan", fn:() => Ch.play(d.seed, d.lv, d.dir)}, {label:"Sonra", cls:"ghost"}]});
      }},
      {label:"Vazgeç", cls:"ghost"}
    ]});
};

/* ---------- oyun sonu ---------- */
Ch.finish = R => {
  const g = R.g, k = keyOf(g.seed, g.lv, g.dir);
  const c = find(k) || {k, seed:g.seed, lv:g.lv, dir:g.dir, t:Date.now(), mine:null, opp:null};
  const isNew = !c.mine;
  if(isNew) c.mine = {score:g.score, correct:g.correct, marks:g.marks.slice(0, 10)};
  upsert(c);
  showResult(c, isNew && !!c.opp, R);
};
function myCode(c){ return Ch.encode({seed:c.seed, lv:c.lv, dir:c.dir || "mix", score:c.mine.score, marks:c.mine.marks}, P.nick() || "Arkadasin"); }
function shareCode(c){
  const code = myCode(c), name = P.nick() || "Bir arkadaşın";
  const txt = c.opp
    ? "⚔️ Dilbaz meydan okumasında " + c.mine.correct + "/10 yaptım (" + A.fmt(c.mine.score) + " puan)! Karşılaştırmak için kodumu gir:\n" + code
    : "⚔️ " + name + " seni Dilbaz'da kelime düellosuna çağırıyor!\n" + fullName(c) + " · 10 soruda " + c.mine.correct + " doğru, " + A.fmt(c.mine.score) + " puan.\nBeni geçebilir misin? Uygulamada Ana Sayfa → Arkadaşına meydan oku → Kod gir:\n" + code;
  A.shareText(txt);
  A.emit("q:chal");
}
const MARK = m => m === 1 ? "🟩" : m === 0 ? "🟥" : "⬜";
function showResult(c, fresh, R){
  const qs = C.chalQuestions(c.seed, c.lv, c.dir || "mix"), me = c.mine, op = c.opp;
  let title, emo;
  if(!op){ emo = "📤"; title = "Kodun hazır!"; }
  else if(me.score > op.score){ emo = "🏆"; title = "Kazandın!"; }
  else if(me.score < op.score){ emo = "💪"; title = op.name + " kazandı"; }
  else { emo = "🤝"; title = "Berabere!"; }
  if(op && fresh && me.score > op.score && !c.rewarded){ c.rewarded = true; upsert(c); P.addCoins(15); A.toastQ("🏆 Meydan okumayı kazandın! +15 🪙"); }
  $("crEmo").textContent = emo; $("crTitle").textContent = title; $("crSub").textContent = fullName(c) + " · 10 soru";
  const vs = $("crVs"); vs.innerHTML = "";
  const side = (name, d, win) => { const p = el("div", "p" + (win ? " win" : "")); p.appendChild(el("b", null, d ? String(d.correct) : "?")); p.appendChild(el("small", null, name)); if(d) p.appendChild(el("div", null, A.fmt(d.score) + " puan")); return p; };
  vs.appendChild(side(P.nick() || "Sen", me, op && me.score > op.score));
  vs.appendChild(el("div", "x", "VS"));
  vs.appendChild(side(op ? op.name : "Arkadaşın", op, op && op.score > me.score));
  const t = $("crTable"); t.innerHTML = "";
  t.appendChild(el("span", "h", "Kelime")); t.appendChild(el("span", "h", "Sen")); t.appendChild(el("span", "h", op ? op.name.slice(0, 8) : "?"));
  qs.forEach((q, i) => {
    t.appendChild(el("span", null, q.w.tr + " → " + A.cleanEn(q.w.en)));
    t.appendChild(el("span", null, MARK(me.marks[i])));
    t.appendChild(el("span", null, op ? MARK(op.marks[i]) : "❔"));
  });
  $("crCodeWrap").classList.toggle("hide", !!op);
  $("crCode").textContent = myCode(c);
  $("crShare").textContent = op ? "📤 Sonucumu gönder" : "📤 Kodu arkadaşına gönder";
  $("crShare").onclick = () => shareCode(c);
  $("crAgain").onclick = () => Ch.play(Math.floor(Math.random() * 0x7FFFFF), c.lv, c.dir || "mix");
  $("crRw").innerHTML = "";
  if(R){ if(R.session.xp) $("crRw").appendChild(el("span", null, "+" + R.session.xp + " XP")); if(R.session.coins) $("crRw").appendChild(el("span", null, "+" + R.session.coins + " 🪙")); }
  A.show("chalRes", "home");
  $("chalRes").scrollTop = 0;
  if(op && me.score > op.score) setTimeout(() => { A.sfx.combo(); A.burst($("crEmo"), 30); }, 300);
}
$("crHome").addEventListener("click", () => A.show("home"));
$("chalCard").addEventListener("click", () => Ch.open());
})();
