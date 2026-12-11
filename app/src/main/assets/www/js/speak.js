/* Konuşma modu: Türkçe kelimeyi gör, İngilizcesini yüksek sesle söyle */
(function(){
"use strict";
const A = window.A, $ = A.$, P = A.P, el = A.el;
A.MODES.speak = {name:"Konuşma", icon:"🎙️", lives:Infinity};
const S = A.Speak = {};
let K = null, rec = null;

/* ---------- ses tanıma köprüsü ---------- */
S.supported = () => !!((A.Native && A.Native.startListening) || window.SpeechRecognition || window.webkitSpeechRecognition);
let cb = null;
window.__speech = list => { const f = cb; cb = null; if(f) f(Array.isArray(list) ? list : [], null); };
window.__speechErr = msg => { const f = cb; cb = null; if(f) f([], msg || "hata"); };
function listen(done){
  cb = done;
  if(A.Native && A.Native.startListening){ try{ A.Native.startListening("en-US"); return; }catch(e){ return window.__speechErr("başlatılamadı"); } }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR) return window.__speechErr("desteklenmiyor");
  try{
    rec = new SR(); rec.lang = "en-US"; rec.maxAlternatives = 5; rec.interimResults = false;
    rec.onresult = e => { const out = []; for(const r of e.results) for(const a of r) out.push(a.transcript); window.__speech(out); };
    rec.onerror = e => window.__speechErr(e.error);
    rec.onend = () => { if(cb) window.__speechErr("no-speech"); };
    rec.start();
  }catch(e){ window.__speechErr("başlatılamadı"); }
}

/* ---------- eşleştirme ---------- */
const norm = s => s.toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim()
  .replace(/^(to|a|an|the) /, "");
function lev(a, b){
  const m = a.length, n = b.length; if(!m) return n; if(!n) return m;
  let prev = Array.from({length:n + 1}, (_, j) => j);
  for(let i = 1; i <= m; i++){ const cur = [i]; for(let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[n];
}
S.match = (heard, target) => {
  const t = norm(target), tol = t.length <= 4 ? 0 : t.length <= 8 ? 1 : 2;
  return heard.some(h => { h = norm(h); return h === t || h === t + "s" || h + "s" === t || lev(h, t) <= tol || (" " + h + " ").includes(" " + t + " "); });
};
const hintOf = (en, shown) => norm(en).split("").map((c, i) => c === " " ? "  " : (i < shown ? c : "_")).join(" ");

/* ---------- ekran ---------- */
S.open = () => {
  if(!S.supported()){
    return A.dialog({emo:"🎙️", title:"Ses tanıma yok", text:"Bu cihazda ya da tarayıcıda konuşma tanıma desteklenmiyor. Android uygulamasında Google ses tanıma ile çalışır.", buttons:[{label:"Tamam"}]});
  }
  if(!A.store.get("speakIntro", false)){
    A.store.set("speakIntro", true);
    return A.dialog({emo:"🎙️", title:"Konuşma modu", text:"Ekrana Türkçe bir kelime gelir. Mikrofona dokun ve İngilizcesini yüksek sesle söyle. Her kelime için 2 hakkın var; takılırsan 💡 ipucu al.", buttons:[{label:"Başla", fn:() => S.start()}]});
  }
  S.start();
};
S.start = () => {
  const lvl = A.settings.level;
  const pool = A.BY_LEVEL[lvl].filter(w => !/\(/.test(w.en) && norm(w.en).split(" ").length <= 3 && norm(w.en).length >= 2);
  const fresh = pool.filter(w => !P.learned.has(w.tr));
  const src = fresh.length >= 10 && Math.random() < .5 ? fresh : pool;
  K = {level:lvl, list:A.shuffle(src.slice()).slice(0, 10), i:-1, correct:0, wrong:0, streak:0, bestStreak:0, missed:new Map(), score:0};
  P.resetSession();
  A.go("speak");
  nextWord();
};
function nextWord(){
  K.i++;
  if(K.i >= K.list.length) return finish(false);
  K.tries = 0; K.hint = 1; K.done = false;
  const w = K.list[K.i];
  $("spProg").textContent = (K.i + 1) + " / " + K.list.length;
  $("spScore").textContent = K.score;
  $("spWord").textContent = w.tr;
  $("spLevel").textContent = w.code + " · İngilizcesini söyle";
  $("spHint").textContent = hintOf(w.en, K.hint);
  $("spHeard").innerHTML = ""; $("spHeard").textContent = "Mikrofona dokun ve söyle";
  $("spMic").className = "mic"; $("spMic").disabled = false;
  $("spNext").hidden = true; $("spSkip").hidden = false; $("spHintBtn").hidden = false;
  const qc = $("spCard"); qc.classList.remove("enter"); void qc.offsetWidth; qc.classList.add("enter");
  $("spVerdict").textContent = ""; $("spVerdict").className = "verdict";
}
function setHeard(label, text){ const h = $("spHeard"); h.innerHTML = ""; h.append(label); if(text){ h.appendChild(A.el("b", null, text)); } }
$("spMic").addEventListener("click", () => {
  if(!K || K.done || $("spMic").classList.contains("listening")) return;
  $("spMic").classList.add("listening"); setHeard("Dinliyorum… 👂");
  A.vibrate(15);
  listen((heard, err) => {
    $("spMic").classList.remove("listening");
    if(!K || K.done) return;
    const w = K.list[K.i];
    if(err && !heard.length){ setHeard(err === "no-speech" ? "Ses duyulmadı, tekrar dene 🎙️" : err === "not-allowed" ? "Mikrofon izni gerekiyor" : "Anlaşılamadı, tekrar dene"); return; }
    setHeard("Duyulan: ", heard[0] || "—");
    if(S.match(heard, w.en)) return resolve(true);
    K.tries++;
    if(K.tries >= 2) return resolve(false);
    $("spVerdict").textContent = "Olmadı, bir hakkın daha var!"; $("spVerdict").className = "verdict bad";
    A.sfx.bad(); A.vibrate([30,40,30]);
  });
});
$("spHintBtn").addEventListener("click", () => {
  if(!K || K.done) return;
  const w = K.list[K.i]; K.hint = Math.min(norm(w.en).length, K.hint + 1); K.usedHint = true;
  $("spHint").textContent = hintOf(w.en, K.hint); A.sfx.tap();
});
$("spSkip").addEventListener("click", () => { if(K && !K.done) resolve(false); });
$("spNext").addEventListener("click", () => nextWord());
$("spSpeakBtn").addEventListener("click", () => { if(K && K.list[K.i]) A.speak(K.list[K.i].en); });
function resolve(ok){
  K.done = true;
  const w = K.list[K.i], en = A.cleanEn(w.en);
  $("spHint").textContent = norm(w.en);
  P.onAnswer({w, ok, mode:"speak"});
  if(ok){
    K.correct++; K.streak++; K.bestStreak = Math.max(K.bestStreak, K.streak);
    const pts = K.hint > 1 ? 10 : 20; K.score += pts;
    $("spVerdict").textContent = "Mükemmel telaffuz! +" + pts; $("spVerdict").className = "verdict ok";
    A.sfx.ok(); A.vibrate(20); A.burst($("spMic"));
  }else{
    K.wrong++; K.streak = 0; K.missed.set(w.tr, en);
    $("spVerdict").textContent = "Doğrusu: " + en; $("spVerdict").className = "verdict bad";
    A.sfx.bad(); A.speak(w.en);
  }
  $("spScore").textContent = K.score;
  $("spMic").disabled = true; $("spSkip").hidden = true; $("spHintBtn").hidden = true;
  $("spNext").hidden = false; $("spNext").textContent = K.i + 1 >= K.list.length ? "Sonucu Gör ➜" : "Devam ➜";
}
function finish(quit){
  if(!K) return;
  const k = K; K = null;
  P.onGameEnd({mode:"speak", correct:k.correct, bestStreak:k.bestStreak});
  const total = k.correct + k.wrong;
  A.Result.render({mode:"speak", acc: total ? Math.round(k.correct * 100 / total) : 0, session:Object.assign({}, P.session),
    g:{level:k.level, correct:k.correct, wrong:k.wrong, bestStreak:k.bestStreak, score:k.score, missed:k.missed}});
}
S.quit = () => {
  if(!K) return A.back();
  if(K.correct + K.wrong === 0){ K = null; return A.back(); }
  A.dialog({emo:"🚪", title:"Çıkmak istiyor musun?", text:"Şu ana kadarki sonucun kaydedilecek.", buttons:[{label:"Çık", cls:"red", fn:() => finish(true)}, {label:"Devam et", cls:"ghost"}]});
};
$("spQuit").addEventListener("click", () => S.quit());
})();
