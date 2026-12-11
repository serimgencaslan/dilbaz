/* Dilbaz — çekirdek: veri, kayıt, yardımcılar, ses, gezinme */
(function(){
"use strict";
const A = window.A = {};
const $ = A.$ = id => document.getElementById(id);
A.el = (tag, cls, text) => { const e = document.createElement(tag); if(cls) e.className = cls; if(text!=null) e.textContent = text; return e; };

/* ---------- olaylar ---------- */
const handlers = {};
A.on = (ev, fn) => (handlers[ev] = handlers[ev] || []).push(fn);
A.emit = (ev, data) => (handlers[ev] || []).forEach(fn => { try{ fn(data); }catch(e){ console.error(e); } });

/* ---------- kelime verisi ---------- */
const LEVELS = A.LEVELS = window.LEVEL_INFO;
const WORDS = A.WORDS = [];
const SEEN = new Set();
LEVELS.forEach((L, li) => {
  (window.WORD_LEVELS[L.code] || "").trim().split("\n").forEach(line => {
    let [tr, en] = line.split("|"); if(!tr || !en) return;
    tr = tr.trim(); en = en.trim();
    const kt = tr.toLocaleLowerCase("tr"), ke = en.toLowerCase();
    if(SEEN.has("t:"+kt) || SEEN.has("e:"+ke)) return;
    SEEN.add("t:"+kt); SEEN.add("e:"+ke);
    WORDS.push({id:WORDS.length, tr, en, lv:li, code:L.code, verb:en.startsWith("to ")});
  });
});
A.COUNT = {}; A.BY_LEVEL = {};
LEVELS.forEach(L => { A.BY_LEVEL[L.code] = []; });
WORDS.forEach(w => { A.COUNT[w.code] = (A.COUNT[w.code]||0) + 1; A.BY_LEVEL[w.code].push(w); });
A.BY_TR = {}; WORDS.forEach(w => A.BY_TR[w.tr] = w);
const SYN = A.SYN = {};
(window.SYNONYM_GROUPS || []).forEach(g => g.forEach(a => g.forEach(b => { if(a !== b) (SYN[a] = SYN[a] || new Set()).add(b); })));

/* ---------- kayıt ---------- */
const store = A.store = {
  get(k, d){ try{ const v = localStorage.getItem("ka_"+k); return v === null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem("ka_"+k, JSON.stringify(v)); }catch(e){} }
};
const settings = A.settings = Object.assign({theme:"light", dir:"mix", time:10, sound:1, level:"A1", goal:50, remind:1, remindHour:20}, store.get("settings", {}));
if(!A.COUNT[settings.level]) settings.level = "A1";
A.saveSettings = () => store.set("settings", settings);
/* ---------- tema ---------- */
const darkMQ = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
A.isDark = () => settings.theme === "dark" || (settings.theme === "auto" && !!(darkMQ && darkMQ.matches));
A.applyTheme = () => {
  const dark = A.isDark();
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const m = document.querySelector('meta[name="theme-color"]'); if(m) m.content = dark ? "#12142f" : "#f4f1ff";
  try{ window.Native && Native.setTheme && Native.setTheme(dark); }catch(e){}
};
if(darkMQ){ const f = () => settings.theme === "auto" && A.applyTheme(); darkMQ.addEventListener ? darkMQ.addEventListener("change", f) : darkMQ.addListener && darkMQ.addListener(f); }
A.applyTheme();
/* ---------- soru yönü ---------- */
A.DIRS = {mix:"Karışık", tr:"TR → EN", en:"EN → TR"};
A.DIR_LONG = {mix:"Karışık yön", tr:"Türkçe → İngilizce", en:"İngilizce → Türkçe"};
A.dirSuffix = d => (d === "tr" || d === "en") ? "_" + d : "";
A.askFor = (dir, r) => dir === "tr" || dir === "en" ? dir : ((r || Math.random)() < .5 ? "tr" : "en");

/* ---------- rastgelelik ---------- */
A.rng = Math.random;
A.seeded = seed => { let s = seed >>> 0; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
A.hash = str => { let h = 2166136261; for(let i=0;i<str.length;i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
A.rnd = (n, r) => Math.floor((r || Math.random)() * n);
A.shuffle = (a, r) => { for(let i=a.length-1;i>0;i--){ const j = A.rnd(i+1, r); [a[i], a[j]] = [a[j], a[i]]; } return a; };
A.pick = (a, r) => a[A.rnd(a.length, r)];

/* ---------- tarih (yerel saat) ---------- */
const pad = n => String(n).padStart(2, "0");
A.dayStr = d => { d = d || new Date(); return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); };
A.today = () => A.dayStr(new Date());
A.parseDay = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d); };
A.addDays = (s, n) => { const d = A.parseDay(s); d.setDate(d.getDate()+n); return A.dayStr(d); };
A.dayDiff = (a, b) => Math.round((A.parseDay(b) - A.parseDay(a)) / 86400000);   // b - a
A.weekId = d => {   // ISO hafta: "2026W49"
  d = d ? new Date(d) : new Date();
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (t.getDay() + 6) % 7; t.setDate(t.getDate() - day + 3);
  const firstThu = new Date(t.getFullYear(), 0, 4);
  const wk = 1 + Math.round(((t - firstThu) / 86400000 - 3 + ((firstThu.getDay() + 6) % 7)) / 7);
  return t.getFullYear() + "W" + pad(wk);
};
A.weekNum = () => Math.floor((A.parseDay(A.today()) - new Date(2024, 0, 1)) / (7*86400000));   // pazartesi başlangıçlı sayaç
A.prevWeekId = () => { const d = new Date(); d.setDate(d.getDate() - 7); return A.weekId(d); };
A.weekEnd = () => { const d = new Date(); const day = (d.getDay() + 6) % 7; const e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (7 - day)); return e; };
A.dayEnd = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); };
A.countdown = until => {
  let s = Math.max(0, Math.floor((until - Date.now()) / 1000));
  const g = Math.floor(s / 86400); s -= g*86400; const h = Math.floor(s/3600); s -= h*3600; const m = Math.floor(s/60); s -= m*60;
  if(g > 0) return g + "g " + h + "s";
  return pad(h) + ":" + pad(m) + ":" + pad(s);
};
A.fmt = n => Number(n || 0).toLocaleString("tr-TR");

/* ---------- telefon köprüsü ---------- */
const Native = A.Native = window.Native || null;
A.isApp = !!Native;
// Seslendirme. onFail(sebep): ses çalınamazsa çağrılır ("voice" = İngilizce ses paketi yok, "blocked" = tarayıcı engelledi)
let enVoice = null;
const loadVoices = () => { try{ const vs = speechSynthesis.getVoices(); enVoice = vs.find(v => /^en[-_]US/i.test(v.lang)) || vs.find(v => /^en[-_]GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; }catch(e){} };
if(!Native && window.speechSynthesis){
  loadVoices();
  try{ speechSynthesis.addEventListener("voiceschanged", loadVoices); }catch(e){ speechSynthesis.onvoiceschanged = loadVoices; }
  // Bazı tarayıcılar ilk sesi ancak bir dokunuştan sonra çalar: ilk dokunuşta sessiz bir "kilit açma" yapılır
  const unlock = () => { try{ const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); }catch(e){} document.removeEventListener("pointerdown", unlock, true); };
  document.addEventListener("pointerdown", unlock, true);
}
A.speak = (text, onFail) => {
  if(!text) return;
  text = text.replace(/\(.*?\)/g, "").trim();
  if(Native && Native.speak){
    let ok = true;
    try{ ok = Native.speak(text) !== false; }catch(e){ ok = false; }
    if(!ok && onFail) onFail("voice");
    return;
  }
  const ss = window.speechSynthesis;
  if(!ss){ if(onFail) onFail("none"); return; }
  const go = () => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = enVoice ? enVoice.lang : "en-US"; if(enVoice) u.voice = enVoice;
    u.rate = .9; u.volume = 1;
    let started = false, failed = false;
    const fail = why => { if(started || failed) return; failed = true; if(onFail) onFail(why); };
    u.onstart = () => { started = true; };
    u.onerror = e => fail(e && e.error === "not-allowed" ? "blocked" : "error");
    try{ ss.resume(); ss.speak(u); }catch(e){ fail("error"); }
    setTimeout(() => { if(!started && !ss.speaking) fail("blocked"); }, 1800);
  };
  // Chrome: iptalin hemen ardından gelen konuşma bazen yutulur, kısa bekle
  if(ss.speaking || ss.pending){ ss.cancel(); setTimeout(go, 80); } else go();
};
A.canSpeak = () => !!((Native && Native.speak) || window.speechSynthesis);
A.vibrate = ms => {
  if(!settings.sound) return;
  try{ if(Native && Native.vibrate) Native.vibrate(typeof ms === "number" ? ms : 120); else if(navigator.vibrate) navigator.vibrate(ms); }catch(e){}
};
A.shareText = async text => {
  try{ if(Native && Native.shareText){ Native.shareText(text); return true; } }catch(e){}
  try{ if(navigator.share){ await navigator.share({text}); return true; } }catch(e){ if(e && e.name === "AbortError") return true; }
  try{ await navigator.clipboard.writeText(text); A.toast("📋 Panoya kopyalandı", "blue"); return true; }catch(e){}
  return false;
};

/* ---------- ses efektleri ---------- */
let actx = null;
function tone(freqs, type, dur, vol){
  if(!settings.sound) return;
  try{
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = actx.currentTime;
    freqs.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = f;
      const s = t0 + i*dur*.8;
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s+.02); g.gain.exponentialRampToValueAtTime(0.0001, s+dur);
      o.connect(g); g.connect(actx.destination); o.start(s); o.stop(s+dur+.05);
    });
  }catch(e){}
}
A.sfx = {
  ok(){ tone([660,880,1320], "sine", .12, .18); },
  bad(){ tone([220,165], "square", .18, .08); },
  tick(){ tone([1000], "sine", .05, .05); },
  combo(){ tone([523,659,784,1047], "triangle", .11, .16); },
  coin(){ tone([1318,1760], "sine", .08, .12); },
  level(){ tone([523,659,784,1047,1319], "triangle", .12, .18); },
  tap(){ tone([880], "sine", .04, .06); },
  freeze(){ tone([1760,1568,1397], "sine", .09, .1); }
};

/* ---------- efektler ---------- */
A.toast = (text, kind) => {
  const t = $("toast"); t.textContent = text; t.className = "toast" + (kind ? " " + kind : "");
  void t.offsetWidth; t.classList.add("go");
};
const toastQ = []; let toastBusy = false;
A.toastQ = (text, kind) => { toastQ.push([text, kind]); if(!toastBusy) runQ(); };
function runQ(){ if(!toastQ.length){ toastBusy = false; return; } toastBusy = true; const [t, k] = toastQ.shift(); A.toast(t, k); setTimeout(runQ, 1900); }
const COLORS = ["#7c5cff","#22d3ee","#22c55e","#fbbf24","#ec4899"];
A.burst = (el, n) => {
  if(!el) return;
  const r = el.getBoundingClientRect(), cx = r.left + r.width/2, cy = r.top + r.height/2;
  n = n || 16;
  for(let i=0;i<n;i++){
    const p = document.createElement("i"); p.className = "pt"; p.style.background = COLORS[i % COLORS.length];
    p.style.left = cx+"px"; p.style.top = cy+"px"; document.body.appendChild(p);
    const ang = Math.random()*Math.PI*2, dist = 60 + Math.random()*110;
    const an = p.animate([{transform:"translate(0,0) rotate(0)", opacity:1},
      {transform:`translate(${Math.cos(ang)*dist}px,${Math.sin(ang)*dist-40}px) rotate(${Math.random()*540}deg)`, opacity:0}],
      {duration:700 + Math.random()*400, easing:"cubic-bezier(.2,.8,.3,1)"});
    an.onfinish = () => p.remove();
  }
};

/* ---------- gezinme ---------- */
A.TABS = ["home","map","league","notebook","profile"];
A.current = "home";
const parent = {};   // alt ekran -> geri dönülecek ekran
A.show = (id, from) => {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === id));
  if(from) parent[id] = from;
  A.current = id;
  const isTab = A.TABS.includes(id);
  $("tabbar").classList.toggle("on", isTab);
  if(isTab) $("tabbar").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.t === id));
  A.emit("show:" + id);
  A.emit("show", id);
};
A.go = id => A.show(id, A.current);
A.back = () => {
  const id = A.current;
  if(A.TABS.includes(id)){ if(id !== "home"){ A.show("home"); return true; } return false; }
  A.show(parent[id] && parent[id] !== id ? parent[id] : "home");
  return true;
};

/* ---------- pencereler ---------- */
// Basit iletişim penceresi: A.dialog({emo, title, text, input, buttons:[{label, cls, fn, keep}]})
A.dialog = opt => {
  const m = $("dlg"), b = $("dlgBox"); b.innerHTML = "";
  if(opt.emo){ b.appendChild(A.el("div", "emo", opt.emo)); }
  if(opt.img){ const im = A.el("img", "share"); im.src = opt.img; b.appendChild(im); }
  if(opt.title) b.appendChild(A.el("h3", null, opt.title));
  if(opt.text){ const p = A.el("p"); p.textContent = opt.text; b.appendChild(p); }
  if(opt.node) b.appendChild(opt.node);
  let inp = null, err = null;
  if(opt.input){ inp = A.el("input"); inp.maxLength = opt.input.max || 16; inp.placeholder = opt.input.placeholder || ""; inp.value = opt.input.value || ""; inp.autocomplete = "off"; b.appendChild(inp); err = A.el("div", "err"); b.appendChild(err); }
  const bx = A.el("div", "res-btns"); b.appendChild(bx);
  (opt.buttons || [{label:"Tamam"}]).forEach(bt => {
    const x = A.el("button", "btn " + (bt.cls || ""), bt.label);
    x.addEventListener("click", () => {
      if(bt.fn){ const r = bt.fn(inp ? inp.value : undefined, err); if(r === false) return; }
      if(!bt.keep) A.closeDialog();
    });
    bx.appendChild(x);
  });
  m.classList.add("on");
  if(inp) setTimeout(() => { try{ inp.focus(); }catch(e){} }, 120);
};
A.closeDialog = () => $("dlg").classList.remove("on");
A.sheet = node => { const b = $("sheetBody"); b.innerHTML = ""; b.appendChild(node); $("sheet").classList.add("on"); };
A.closeSheet = () => $("sheet").classList.remove("on");

/* ---------- soru yardımcıları ---------- */
// Doğru cevap + 3 çeldirici (aynı seviye, aynı tür, eş anlamlı değil)
A.buildOptions = (w, r) => {
  const banned = SYN[w.tr] || new Set();
  const good = c => c.id !== w.id && !banned.has(c.tr) && c.en.toLowerCase() !== w.en.toLowerCase();
  let cand = A.BY_LEVEL[w.code].filter(c => good(c) && c.verb === w.verb);
  if(cand.length < 3) cand = WORDS.filter(c => good(c) && c.verb === w.verb && Math.abs(c.lv - w.lv) <= 1);
  if(cand.length < 3) cand = WORDS.filter(good);
  cand = A.shuffle(cand.slice(), r);
  const picked = [];
  for(const c of cand){
    if(picked.length === 3) break;
    if(picked.some(p => SYN[p.tr] && SYN[p.tr].has(c.tr))) continue;
    picked.push(c);
  }
  return A.shuffle([w, ...picked], r);
};
A.cleanEn = en => en.replace(/\s*\(.*?\)\s*/g, " ").trim();
})();
