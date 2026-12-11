/* Seviye tespit sınavı: A1'den başlar, her seviyede 4 soru; 3+ doğru ile bir üst seviyeye geçilir */
(function(){
"use strict";
const A = window.A, $ = A.$, P = A.P, store = A.store, el = A.el;
const Pl = A.Place = {};
const PER = 4, PASS = 3;
const DESC = {
  A1:"Temel kelimeleri öğrenmeye başlıyorsun. Günlük hayatın en sık kelimeleriyle başla!",
  A2:"Basit konuşmaları anlayacak kadar kelime biliyorsun. Şimdi temelini sağlamlaştır.",
  B1:"Günlük konularda rahatsın. Kelime dağarcığını genişletme zamanı!",
  B2:"Haberleri ve dizileri büyük ölçüde anlayabilirsin. İleri kelimelere hazırsın.",
  C1:"Çok iyi! Akademik ve profesyonel kelimelerde ustalaşıyorsun.",
  C2:"Muhteşem! Ana dili İngilizce olanlara çok yakınsın."
};
let T = null;

Pl.start = first => {
  T = {first:!!first, li:0, qi:0, res:[], cur:[], busy:false};
  renderLadder();
  A.go("place");
  nextLevel();
};
function renderLadder(){
  const box = $("plLadder"); box.innerHTML = "";
  A.LEVELS.forEach((L, i) => {
    const r = T.res[i];
    box.appendChild(el("span", r ? (r.pass ? "pass" : "fail") : i === T.li ? "cur" : "", L.code));
  });
}
function nextLevel(){
  const L = A.LEVELS[T.li];
  const pool = A.BY_LEVEL[L.code].filter(w => !/\(/.test(w.en) && w.en.split(" ").length <= 3);
  T.words = A.shuffle(pool.slice()).slice(0, PER);
  T.qi = 0; T.correct = 0;
  renderLadder();
  ask();
}
function ask(){
  const w = T.words[T.qi], L = A.LEVELS[T.li];
  T.w = w; T.opts = A.buildOptions(w); T.busy = false;
  $("plProg").textContent = L.code + " · " + (T.qi + 1) + "/" + PER;
  $("plDir").textContent = "Türkçesi hangisi? · " + L.code;
  $("plWord").textContent = A.cleanEn(w.en);
  const qc = $("plCard"); qc.classList.remove("enter"); void qc.offsetWidth; qc.classList.add("enter");
  const box = $("plAnswers"); box.innerHTML = "";
  T.opts.forEach((o, i) => {
    const b = el("button", "ans");
    b.innerHTML = '<span class="k"></span><span class="t"><span class="w"></span></span>';
    b.querySelector(".k").textContent = "ABCD"[i]; b.querySelector(".w").textContent = o.tr;
    b.addEventListener("click", () => answer(i));
    box.appendChild(b);
  });
  $("plIdk").disabled = false;
}
function answer(i){
  if(!T || T.busy) return;
  T.busy = true; $("plIdk").disabled = true;
  const ci = T.opts.indexOf(T.w), ok = i === ci, btns = [...$("plAnswers").children];
  btns.forEach((b, k) => { if(k === ci) b.classList.add("ok"); else if(k === i) b.classList.add("bad"); else b.classList.add("dim"); });
  if(ok){ T.correct++; A.sfx.ok(); A.vibrate(15); } else A.sfx.bad();
  setTimeout(() => {
    if(!T) return;
    T.qi++;
    if(T.qi < PER) return ask();
    const pass = T.correct >= PASS;
    T.res[T.li] = {pass, c:T.correct};
    if(pass && T.li < A.LEVELS.length - 1){ T.li++; A.toast("✅ " + A.LEVELS[T.li - 1].code + " geçildi!", "green"); nextLevel(); }
    else finish();
  }, 650);
}
$("plIdk").addEventListener("click", () => answer(-1));

function finish(){
  const res = T.res;
  const failIdx = res.findIndex(r => !r.pass);
  const li = failIdx < 0 ? A.LEVELS.length - 1 : failIdx;
  const code = A.LEVELS[li].code;
  let est = 0;
  res.forEach((r, i) => { const n = A.COUNT[A.LEVELS[i].code]; est += r.pass ? n * r.c / PER : n * r.c / PER * 0.6; });
  est = Math.max(50, Math.round(est / 50) * 50);
  const firstTime = !store.get("placement", null);
  store.set("placement", {lv:code, est, d:A.today()});
  if(firstTime) P.addCoins(50);
  const first = T.first; T = null;
  // sonuç ekranı
  $("prLv").textContent = code; $("prName").textContent = A.LEVELS[li].name;
  $("prEst").textContent = "~" + A.fmt(est);
  $("prDesc").textContent = DESC[code];
  const lad = $("prLadder"); lad.innerHTML = "";
  A.LEVELS.forEach((L, i) => lad.appendChild(el("span", res[i] ? (res[i].pass ? "pass" : "fail") : "", L.code)));
  $("prReward").classList.toggle("hide", !firstTime);
  $("prStart").textContent = code + " seviyesiyle başla 🚀";
  $("prStart").onclick = () => {
    A.settings.level = code; A.saveSettings();
    A.show("home");
    if(first && !P.nick()) setTimeout(() => A.editNick(), 300);
  };
  $("prShare").onclick = () => A.shareText("🧭 Dilbaz seviye testinde " + code + " (" + A.LEVELS[li].name + ") çıktım! İngilizcede tahminen ~" + A.fmt(est) + " kelime biliyorum. Sen kaç kelime biliyorsun? 🎯");
  A.show("placeRes", "home");
  A.sfx.level(); setTimeout(() => A.burst($("prLv"), 30), 250);
}
Pl.quit = () => {
  if(!T) return A.back();
  A.dialog({emo:"🧭", title:"Testten çık?", text:"Test yarıda kalacak. İstediğin zaman profilinden yeniden başlayabilirsin.", buttons:[{label:"Çık", cls:"red", fn:() => { T = null; A.show("home"); }}, {label:"Devam et", cls:"ghost"}]});
};
$("plQuit").addEventListener("click", () => Pl.quit());
})();
