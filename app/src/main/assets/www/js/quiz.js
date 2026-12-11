/* Oyun motoru: tüm soru-cevap modları */
(function(){
"use strict";
const A = window.A, $ = A.$, P = A.P, C = A.C, store = A.store;

const MODES = {
  survival:{name:"Hayatta Kal", icon:"❤️", lives:1, jokers:true},
  endless: {name:"Sonsuz", icon:"♾️", lives:Infinity, jokers:true, review:true},
  mixed:   {name:"Tüm Seviyeler", icon:"🎲", lives:3, jokers:true, review:true, all:true},
  listen:  {name:"Dinleme", icon:"🎧", lives:3, jokers:true, review:true, ask:"listen"},
  stage:   {name:"Bölüm", icon:"🗺️", lives:Infinity, jokers:true, list:true},
  boss:    {name:"Boss", icon:"🐉", lives:3, jokers:true, list:true},
  daily:   {name:"Günün 10 Sorusu", icon:"📅", lives:Infinity, jokers:false, list:true, fixedTime:10},
  notebook:{name:"Hata Defteri", icon:"📕", lives:Infinity, jokers:true, list:true},
  theme:   {name:"Tema Haftası", icon:"🎉", lives:Infinity, jokers:true, list:true}
};
A.MODES = MODES;
let G = null;
A.Q = {get G(){ return G; }};

/* ---------- başlat ---------- */
// opt: {mode, level, stage (obj), code}
A.Q.start = opt => {
  const cfg = MODES[opt.mode];
  G = Object.assign({cfg, mode:opt.mode, level:opt.level || A.settings.level, dir:A.settings.dir, score:0, streak:0, bestStreak:0, correct:0, wrong:0,
    lives:cfg.lives, q:0, recent:[], review:[], missed:new Map(), answered:false, t0:0, raf:0, word:null, ask:"tr", opts:[],
    marks:[], usedFifty:false, usedFreeze:false, frozen:false, mastered:0, started:Date.now()}, opt);
  P.resetSession();
  if(cfg.list){
    if(opt.mode === "stage") G.queue = A.shuffle(opt.stage.words.slice());
    if(opt.mode === "boss") G.queue = A.shuffle(opt.stage.words.slice()).slice(0, 15);
    if(opt.mode === "theme") G.queue = A.shuffle(C.themeNow().list.slice()).slice(0, 15);
    if(opt.mode === "notebook") G.queue = A.shuffle(Object.keys(P.nb()).map(t => A.BY_TR[t]).filter(Boolean)).slice(0, 12);
    if(opt.mode === "daily"){ G.daily = C.dailyQuestions(A.today()); G.queue = G.daily.map(d => d.w); store.set("dailyStarted", A.today()); }
    if(opt.mode === "challenge"){ G.daily = C.chalQuestions(opt.seed, opt.lv, opt.dir); G.queue = G.daily.map(d => d.w); }
    G.total = G.queue.length;
    if(!G.total){ A.toast("Burada henüz soru yok", "blue"); return; }
  }
  renderHud(false);
  $("dots").innerHTML = "";
  if(cfg.list && G.total <= 15) for(let i = 0; i < G.total; i++) $("dots").appendChild(A.el("i"));
  $("jokers").classList.toggle("hide", !cfg.jokers);
  A.go("game");
  next();
};

/* ---------- soru seçimi ---------- */
function pickWord(){
  if(G.cfg.list) return G.queue[G.q - 1];
  if(G.cfg.review && G.review.length){
    const i = G.review.findIndex(r => r.due <= G.q);
    if(i >= 0) return A.WORDS[G.review.splice(i, 1)[0].id];
  }
  let base = G.cfg.all ? A.WORDS : A.BY_LEVEL[G.level];
  if(G.mode === "listen") base = base.filter(w => !/\(/.test(w.en) && w.en.split(" ").length <= 3);
  let pool = base.filter(w => !G.recent.includes(w.id));
  if(pool.length < 10) pool = base;
  const fresh = pool.filter(w => !P.learned.has(w.tr));
  if(fresh.length && Math.random() < .6) pool = fresh;
  return A.pick(pool);
}

/* ---------- yeni soru ---------- */
function next(){
  G.q++; G.answered = false; G.usedFifty = false; G.usedFreeze = false; G.frozen = false;
  const w = pickWord(); G.word = w;
  G.recent.push(w.id); if(G.recent.length > 40) G.recent.shift();
  if(G.daily){ const d = G.daily[G.q - 1]; G.ask = d.ask; G.opts = d.opts; }
  else { G.ask = G.cfg.ask || A.askFor(G.dir); G.opts = A.buildOptions(w); }
  const listen = G.ask === "listen", trAsk = G.ask === "tr";
  $("qdir").textContent = listen ? "🎧 Dinle · Türkçesi hangisi?" : (trAsk ? "İngilizcesi hangisi?" : "Türkçesi hangisi?") + " · " + w.code;
  const qtext = trAsk ? w.tr : A.cleanEn(w.en);
  $("qword").textContent = listen ? "" : qtext;
  $("qword").classList.toggle("hide", listen);
  $("qword").style.fontSize = qtext.length > 18 ? "26px" : qtext.length > 12 ? "31px" : "";
  $("bigplay").classList.toggle("show", listen);
  $("qmean").textContent = ""; $("qmean").classList.remove("show");
  $("qSpeak").classList.toggle("show", G.ask === "en");
  const qc = $("qcard"); qc.classList.remove("enter"); void qc.offsetWidth; qc.classList.add("enter");
  $("qNo").textContent = G.cfg.list ? "Soru " + G.q + " / " + G.total : "Soru " + G.q;
  $("verdict").textContent = ""; $("verdict").className = "verdict";
  $("nextBtn").hidden = true;
  [...$("dots").children].forEach((d, i) => d.classList.toggle("cur", i === G.q - 1));
  const box = $("answers"); box.innerHTML = "";
  G.opts.forEach((o, i) => {
    const b = A.el("button", "ans");
    const shown = trAsk ? A.cleanEn(o.en) : o.tr, mean = trAsk ? o.tr : A.cleanEn(o.en);
    b.innerHTML = '<span class="k"></span><span class="t"><span class="w"></span><span class="m"></span></span><span class="sp">🔊</span>';
    b.querySelector(".k").textContent = "ABCD"[i];
    b.querySelector(".w").textContent = shown;
    b.querySelector(".m").textContent = "= " + mean;
    b.querySelector(".sp").addEventListener("click", ev => { ev.stopPropagation(); A.speak(o.en); });
    b.addEventListener("click", () => answer(i));
    box.appendChild(b);
  });
  $("jokers").classList.toggle("hide", !G.cfg.jokers);
  $("game").scrollTop = 0;
  renderJokers();
  $("sndFail").classList.add("hide");
  if(G.ask !== "tr") setTimeout(() => { if(G && G.word === w && !G.answered) A.speak(w.en, listen ? soundFail : null); }, 250);
  startTimer();
}

/* ---------- süre ---------- */
let lastTick = -1;
const totalTime = () => (G.cfg.fixedTime || A.settings.time) * 1000;
function startTimer(){
  cancelAnimationFrame(G.raf);
  G.t0 = performance.now(); lastTick = -1;
  const total = totalTime(), bar = $("timerBar"), tm = $("timer");
  tm.classList.remove("frozen", "warn");
  const loop = now => {
    if(!G || G.answered || G.frozen) return;
    const left = Math.max(0, total - (now - G.t0));
    bar.style.transform = `scaleX(${left / total})`;
    const sec = Math.ceil(left / 1000);
    $("tLeft").textContent = sec + " sn";
    tm.classList.toggle("warn", left < 3000);
    if(left < 3000 && sec !== lastTick && sec > 0){ lastTick = sec; A.sfx.tick(); }
    if(left <= 0){ answer(-1); return; }
    G.raf = requestAnimationFrame(loop);
  };
  G.raf = requestAnimationFrame(loop);
}
const leftSec = () => G.frozen ? G.frozenLeft : Math.max(0, totalTime() / 1000 - (performance.now() - G.t0) / 1000);

/* ---------- jokerler ---------- */
function renderJokers(){
  if(!G.cfg.jokers) return;
  const inv = P.inv();
  $("jkFiftyN").textContent = inv.fifty; $("jkFreezeN").textContent = inv.freeze; $("jkShieldN").textContent = inv.shield;
  $("jkFifty").disabled = G.answered || G.usedFifty || inv.fifty <= 0;
  $("jkFreeze").disabled = G.answered || G.usedFreeze || inv.freeze <= 0;
  $("jkShield").classList.toggle("hide", G.lives === Infinity);
}
A.Q.fifty = () => {
  if(!G || G.answered || G.usedFifty || !P.useItem("fifty")) return;
  G.usedFifty = true;
  const ci = G.opts.indexOf(G.word);
  const wrong = A.shuffle([0,1,2,3].filter(i => i !== ci)).slice(0, 2);
  const btns = [...$("answers").children];
  wrong.forEach(i => btns[i].classList.add("gone"));
  A.sfx.tap(); A.vibrate(15); renderJokers(); A.emit("q:joker");
};
A.Q.freeze = () => {
  if(!G || G.answered || G.usedFreeze || !P.useItem("freeze")) return;
  G.usedFreeze = true; G.frozenLeft = leftSec(); G.frozen = true;
  cancelAnimationFrame(G.raf);
  $("timer").classList.remove("warn"); $("timer").classList.add("frozen");
  $("tLeft").textContent = "❄️ donduruldu";
  A.sfx.freeze(); A.vibrate(15); renderJokers(); A.emit("q:joker");
};
A.Q.shieldInfo = () => A.dialog({emo:"🛡️", title:"Kalkan", text:"Canlı modlarda (Hayatta Kal, Tüm Seviyeler, Dinleme, Boss) yanlış yaptığında kalkan kendiliğinden devreye girer ve canın gitmez. Dükkandan alabilirsin.", buttons:[{label:"Tamam"}]});

/* ---------- cevap ---------- */
function answer(i){
  if(!G || G.answered) return;
  G.answered = true; cancelAnimationFrame(G.raf);
  const w = G.word, listen = G.ask === "listen", trAsk = G.ask === "tr";
  const ci = G.opts.indexOf(w), ok = i === ci;
  const ms = performance.now() - G.t0;
  const btns = [...$("answers").children];
  btns.forEach((b, k) => { b.classList.add("rev"); b.classList.remove("gone"); if(k === ci) b.classList.add("ok"); else if(k === i) b.classList.add("bad"); else b.classList.add("dim"); });
  if(listen){ $("qword").textContent = A.cleanEn(w.en); $("qword").classList.remove("hide"); }
  $("sndFail").classList.add("hide");
  $("qmean").innerHTML = ""; const strong = A.el("b", null, trAsk ? A.cleanEn(w.en) : w.tr);
  $("qmean").append("= ", strong); $("qmean").classList.add("show");
  $("qSpeak").classList.add("show");
  const v = $("verdict"), dot = $("dots").children[G.q - 1];
  const res = P.onAnswer({w, ok, mode:G.mode, ms});
  if(ok){
    const ls = leftSec();
    G.correct++; G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak);
    let pts;
    if(G.daily) pts = 100 + Math.round(ls) * 10;
    else if(G.mode === "stage" || G.mode === "boss") pts = 1;
    else { const mult = 1 + Math.floor(G.streak / 5) * 0.5; const base = G.mode === "mixed" ? 10 + w.lv * 4 : 10; pts = Math.round((base + Math.round(ls) * 2) * mult); }
    G.score += pts;
    G.marks.push(1);
    v.textContent = A.pick(["Harika!","Süper!","Doğru!","Mükemmel!","Bravo!","Çok iyi!","Tam isabet!"]) + (G.mode === "stage" || G.mode === "boss" ? "" : "  +" + pts);
    v.className = "verdict ok";
    if(res.mastered){ G.mastered++; v.textContent += "  📕✓"; }
    A.sfx.ok(); A.vibrate(20); A.burst(btns[ci]);
    if(dot) dot.className = "ok";
    if(G.streak % 5 === 0 && !G.cfg.list){ A.toast("🔥 " + G.streak + "'li seri!  x" + (1 + Math.floor(G.streak / 5) * 0.5)); A.sfx.combo(); }
  }else{
    G.wrong++; G.streak = 0; G.marks.push(i < 0 ? -1 : 0);
    G.missed.set(w.tr, A.cleanEn(w.en));
    if(dot) dot.className = "bad";
    let shielded = false;
    if(G.lives !== Infinity){
      if(P.inv().shield > 0 && P.useItem("shield")) shielded = true;
      else G.lives = Math.max(0, G.lives - 1);
    }
    if(G.cfg.review) G.review.push({id:w.id, due:G.q + 3 + A.rnd(3)});
    v.textContent = shielded ? "🛡️ Kalkan seni korudu!" : (i < 0 ? "⏰ Süre doldu!" : "Yanlış! Doğrusu yeşil olan.");
    v.className = "verdict " + (shielded ? "info" : "bad");
    A.sfx.bad(); A.vibrate(i < 0 ? 60 : [40,60,40]);
    if(G.lives !== Infinity && G.lives > 0 && !shielded && G.cfg.lives > 1) v.textContent += "  (" + G.lives + " can kaldı)";
  }
  renderHud(true); renderJokers();
  const over = isOver();
  const nb = $("nextBtn");
  nb.textContent = over ? "Sonucu Gör ➜" : "Devam ➜";
  nb.className = over ? (G.lives === 0 ? "btn red" : "btn green") : "btn";
  nb.hidden = false;
  $("jokers").classList.add("hide");
  setTimeout(() => { try{ nb.scrollIntoView({block:"end", behavior:"smooth"}); }catch(e){} }, 60);
}
const isOver = () => (G.lives !== Infinity && G.lives <= 0) || (G.cfg.list && G.q >= G.total);

function renderHud(anim){
  const set = (id, val) => { const el = $(id); if(el.textContent !== String(val)){ el.textContent = val; if(anim){ el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); } } };
  $("lifePill").classList.toggle("hide", G.lives === Infinity && G.cfg.lives === Infinity);
  set("lives", G.lives === Infinity ? "∞" : G.lives);
  $("cwPill").classList.toggle("hide", G.cfg.list || G.cfg.lives !== Infinity);
  set("cCount", G.correct); set("wCount", G.wrong);
  set("streak", G.streak); set("score", G.score);
  $("modeTag").textContent = G.cfg.icon + " " + (G.mode === "stage" || G.mode === "boss" ? (G.mode === "boss" ? "Boss" : "Bölüm " + (G.stage.i + 1)) : G.cfg.name);
}

A.Q.next = () => { A.vibrate(10); if(isOver()) A.Q.end(false); else next(); };
A.Q.speakCurrent = () => { if(G && G.word) A.speak(G.word.en, G.ask === "listen" ? soundFail : null); };
// Ses çalınamazsa dinleme modunda takılmamak için yardım
function soundFail(why){
  if(!G || G.ask !== "listen" || G.answered) return;
  $("sndFailTxt").textContent = why === "voice" ? "🔇 Telefonda İngilizce ses paketi yok." : "🔇 Ses çalınamadı. Medya sesini açıp 🔊'ye dokun.";
  $("sndFix").classList.toggle("hide", !(why === "voice" && A.Native && A.Native.installVoice));
  $("sndFail").classList.remove("hide");
}
A.Q.showWord = () => { if(!G || !G.word) return; $("qword").textContent = A.cleanEn(G.word.en); $("qword").classList.remove("hide"); $("sndFail").classList.add("hide"); };
A.Q.quit = () => {
  if(!G) return;
  if(G.correct + G.wrong === 0 && G.mode !== "daily"){ cancelAnimationFrame(G.raf); G.answered = true; A.back(); G = null; return; }
  A.dialog({emo:"🚪", title:"Oyundan çık?", text: G.daily ? "Burada tek hakkın var. Çıkarsan kalan sorular boş sayılır." :
      (G.mode === "stage" || G.mode === "boss") ? "Bölüm yarıda kalacak, ilerlemen kaydedilmez." : "Şu ana kadarki sonucun kaydedilecek.",
    buttons:[{label:"Çık", cls:"red", fn:() => A.Q.end(true)}, {label:"Devam et", cls:"ghost"}]});
};

/* ---------- oyun sonu ---------- */
A.Q.end = quit => {
  if(!G) return;
  cancelAnimationFrame(G.raf); G.answered = true;
  const g = G, mode = g.mode, R = {mode, g};
  if(g.daily) while(g.marks.length < 10) g.marks.push(-1);
  const total = g.correct + g.wrong, acc = total ? Math.round(g.correct * 100 / total) : 0;
  R.acc = acc;
  // mod özel sonuçlar
  if(mode === "stage" || mode === "boss"){
    let stars = 0;
    if(!quit){
      if(mode === "stage"){ const r = g.correct / g.total; stars = r >= 1 ? 3 : r >= .9 ? 2 : r >= .8 ? 1 : 0; }
      else if(g.lives > 0) stars = g.wrong === 0 ? 3 : g.wrong === 1 ? 2 : 1;
    }
    const prevStars = C.mapState()[g.stage.id] || 0;
    if(stars > 0){
      C.setStars(g.stage.id, stars);
      if(!prevStars){
        if(mode === "boss"){ P.stats.bosses++; P.addCoins(50); } else { P.stats.stages++; P.addCoins(5 + stars * 5); }
      }else if(stars > prevStars) P.addCoins((stars - prevStars) * 5);
      if(stars === 3 && prevStars < 3) P.stats.threeStars++;
      store.set("stats", P.stats);
    }
    R.stars = stars; R.passed = stars > 0; R.prevStars = prevStars;
    if(stars > 0) A.emit("q:stage", {boss:mode === "boss"});
  }
  if(mode === "daily"){
    const res = {correct:g.correct, score:g.score, marks:g.marks};
    if(!C.dailyDone()){
      C.saveDaily(res);
      P.stats.daily++; if(g.correct === 10){ P.stats.dailyPerfect++; P.addCoins(20); }
      store.set("stats", P.stats);
      P.addCoins(g.correct * 3);
      A.emit("q:daily");
    }
    R.daily = res;
  }
  // rekor
  let recKey = null;
  const sfx = A.dirSuffix(g.dir);
  if(mode === "survival" || mode === "endless") recKey = mode + "_" + g.level + sfx;
  if(mode === "listen") recKey = "listen_" + g.level;
  if(mode === "mixed") recKey = "mixed" + sfx;
  if(mode === "theme") recKey = "theme_" + A.weekId() + sfx;
  if(mode === "daily") recKey = "daily_" + A.today();
  if(recKey){ R.prev = P.best(recKey); R.rec = g.score > 0 && P.setBest(recKey, g.score); R.board = recKey; R.best = Math.max(R.prev, g.score); if(mode === "daily") R.rec = false; }
  P.onGameEnd({mode, correct:g.correct, bestStreak:g.bestStreak});
  R.session = Object.assign({}, P.session);
  G = null;
  if(mode === "challenge"){ A.Chal.finish(R); return; }
  A.Result.render(R);
  if(A.O) A.O.afterGame(R);
};
})();
