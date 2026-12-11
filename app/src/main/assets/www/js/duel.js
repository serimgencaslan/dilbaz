/* Düello: aynı telefonda 2 kişi */
(function(){
"use strict";
const A = window.A, $ = A.$, P = A.P, el = A.el, store = A.store;
const Du = A.Duel = {};
const COL = ["#22d3ee", "#ec4899"];
const dset = Object.assign({n1:"", n2:"", rounds:10, lv:"sel", dir:A.settings.dir}, store.get("duel", {}));
let D = null, raf = 0, nextT = 0;

const paintSeg = (id, v) => $(id).querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
Du.open = () => {
  $("dsN1").value = dset.n1 || P.nick(); $("dsN2").value = dset.n2;
  $("dsLvBtn").textContent = A.settings.level;
  paintSeg("segRounds", String(dset.rounds)); paintSeg("segDLevel", dset.lv); paintSeg("segDDir", dset.dir);
  A.go("duelSetup");
};
$("segRounds").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; dset.rounds = +b.dataset.v; paintSeg("segRounds", b.dataset.v); A.vibrate(8); });
$("segDDir").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; dset.dir = b.dataset.v; paintSeg("segDDir", b.dataset.v); A.vibrate(8); });
$("segDLevel").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; dset.lv = b.dataset.v; paintSeg("segDLevel", b.dataset.v); A.vibrate(8); });
$("dsStart").addEventListener("click", () => { dset.n1 = $("dsN1").value.trim(); dset.n2 = $("dsN2").value.trim(); store.set("duel", dset); A.vibrate(15); start(); });
$("deAgain").addEventListener("click", () => start());
$("deHome").addEventListener("click", () => A.show("home"));
$("dQuit").addEventListener("click", () => Du.askQuit());

function half(p){ return $(p === 0 ? "h1" : "h2"); }
function build(p){
  const h = half(p); h.innerHTML = "";
  h.innerHTML = '<div class="hhead"><span class="pname"><span class="pdot"></span><span class="nm"></span></span><span class="pscore">0</span></div>' +
    '<div class="hq"><div class="hdir"></div><div class="hword"></div><div class="hmean"></div></div><div class="hgrid"></div><div class="hstat"></div>';
  h.querySelector(".pdot").style.background = COL[p];
  h.querySelector(".nm").textContent = D.names[p];
  const grid = h.querySelector(".hgrid");
  for(let i = 0; i < 4; i++){
    const b = el("button", "dans"); b.innerHTML = '<span class="w"></span><span class="m"></span>';
    b.addEventListener("pointerdown", ev => { ev.preventDefault(); answer(p, i); });
    grid.appendChild(b);
  }
}
function start(){
  clearTimeout(nextT); cancelAnimationFrame(raf);
  D = {names:[dset.n1 || "Oyuncu 1", dset.n2 || "Oyuncu 2"], rounds:dset.rounds, lv:dset.lv === "mix" ? "mix" : A.settings.level, dir:dset.dir, round:0, scores:[0,0], recent:[], words:[]};
  build(0); build(1);
  A.show("duel", "home");
  next();
}
function next(){
  if(!D) return;
  if(D.round >= D.rounds) return finish();
  D.round++; D.locked = [false, false]; D.done = false;
  const base = D.lv === "mix" ? A.WORDS : A.BY_LEVEL[D.lv];
  const pool = base.filter(w => !D.recent.includes(w.id));
  const w = A.pick(pool); D.recent.push(w.id); D.word = w;
  D.ask = A.askFor(D.dir);
  D.opts = A.buildOptions(w);
  const tr = D.ask === "tr";
  $("dRound").textContent = D.round + "/" + D.rounds;
  [0,1].forEach(p => {
    const h = half(p); h.classList.remove("win", "locked");
    h.querySelector(".hdir").textContent = (tr ? "İngilizcesi hangisi?" : "Türkçesi hangisi?") + " · " + w.code;
    const q = tr ? w.tr : A.cleanEn(w.en), hw = h.querySelector(".hword");
    hw.textContent = q; hw.style.fontSize = q.length > 16 ? "22px" : q.length > 11 ? "26px" : "";
    h.querySelector(".hmean").textContent = "";
    const st = h.querySelector(".hstat"); st.textContent = ""; st.className = "hstat";
    [...h.querySelectorAll(".dans")].forEach((b, i) => {
      b.className = "dans";
      b.querySelector(".w").textContent = tr ? A.cleanEn(D.opts[i].en) : D.opts[i].tr;
      b.querySelector(".m").textContent = "= " + (tr ? D.opts[i].tr : A.cleanEn(D.opts[i].en));
    });
  });
  D.t0 = performance.now();
  const total = A.settings.time * 1000, bar = $("dTimerBar"), tm = $("dTimer");
  cancelAnimationFrame(raf);
  const loop = now => {
    if(!D || D.done) return;
    const left = Math.max(0, total - (now - D.t0));
    bar.style.transform = `scaleX(${left / total})`; tm.classList.toggle("warn", left < 3000);
    if(left <= 0) return reveal(-1);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}
function answer(p, i){
  if(!D || D.done || D.locked[p]) return;
  const h = half(p);
  if(D.opts[i] === D.word){ D.scores[p]++; h.querySelectorAll(".dans")[i].classList.add("ok"); reveal(p); }
  else{
    D.locked[p] = true; h.classList.add("locked"); h.querySelectorAll(".dans")[i].classList.add("bad");
    const st = h.querySelector(".hstat"); st.textContent = "Yanlış! Bu soruda bekle"; st.className = "hstat bad";
    A.sfx.bad(); A.vibrate(40);
    if(D.locked[0] && D.locked[1]) reveal(-1);
  }
}
function reveal(winner){
  D.done = true; cancelAnimationFrame(raf);
  const w = D.word, tr = D.ask === "tr", ci = D.opts.indexOf(w);
  if(winner < 0) D.words.push(w);
  [0,1].forEach(p => {
    const h = half(p);
    h.querySelector(".pscore").textContent = D.scores[p];
    h.querySelector(".hmean").textContent = "= " + (tr ? A.cleanEn(w.en) : w.tr);
    [...h.querySelectorAll(".dans")].forEach((b, i) => { b.classList.add("rev"); if(i === ci) b.classList.add("ok"); else if(!b.classList.contains("bad")) b.classList.add("dim"); });
    const st = h.querySelector(".hstat");
    if(winner === p){ st.textContent = "+1 puan! 🎉"; st.className = "hstat ok"; h.classList.add("win"); }
    else if(winner >= 0){ st.textContent = "Rakibin daha hızlıydı ⚡"; st.className = "hstat bad"; }
    else { st.textContent = "Kimse bilemedi"; st.className = "hstat bad"; }
  });
  if(winner >= 0){ A.sfx.ok(); A.vibrate(25); } else A.sfx.bad();
  nextT = setTimeout(next, 2600);
}
Du.askQuit = () => A.dialog({emo:"⚔️", title:"Düelloyu bitir?", text:"Maç yarıda kalacak.", buttons:[{label:"Bitir", cls:"red", fn:() => stop()}, {label:"Devam et", cls:"ghost"}]});
function stop(){ clearTimeout(nextT); cancelAnimationFrame(raf); if(D) D.done = true; D = null; A.show("home"); }
function finish(){
  const [a, b] = D.scores;
  $("deP1").textContent = a; $("deP2").textContent = b;
  $("deN1").textContent = D.names[0]; $("deN2").textContent = D.names[1];
  $("deS1").classList.toggle("win", a > b); $("deS2").classList.toggle("win", b > a);
  $("deTitle").textContent = a === b ? "Berabere! 🤝" : (a > b ? D.names[0] : D.names[1]) + " kazandı!";
  $("deSub").textContent = (D.lv === "mix" ? "Tüm seviyeler" : D.lv) + " · " + A.DIRS[D.dir] + " · " + D.rounds + " soru";
  const m = $("deWords"); m.innerHTML = ""; m.appendChild(el("h4", null, "📚 Kimsenin bilemedikleri"));
  if(!D.words.length) m.appendChild(el("div", "none", "Hepsi bilindi, harika maç! 🔥"));
  D.words.forEach(w => { const it = el("div", "it"); it.appendChild(el("span", null, w.tr)); it.appendChild(el("span", null, A.cleanEn(w.en))); it.addEventListener("click", () => A.speak(w.en)); m.appendChild(it); });
  D = null;
  P.onGameEnd({mode:"duel", correct:0, bestStreak:0});
  A.show("duelEnd", "home");
  A.sfx.combo(); setTimeout(() => A.burst($("deTitle"), 28), 200);
}
})();
