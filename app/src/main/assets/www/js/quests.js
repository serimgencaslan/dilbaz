/* Günlük görevler ve haftalık sandık */
(function(){
"use strict";
const A = window.A, $ = A.$, P = A.P, store = A.store, el = A.el;
const Q = A.Quests = {};

/* ---------- görev havuzu ----------
   ev: dinlenen olay · inc(data): ilerlemeye eklenecek miktar · max: true ise ilerleme = en yüksek değer
   ok(): o gün havuza girebilir mi */
const POOL = {
  easy: [
    {id:"c15", e:"✅", t:"15 doğru cevap ver", n:15, ev:"answer", inc:d => d.ok ? 1 : 0},
    {id:"xp60", e:"⭐", t:"60 XP kazan", n:60, ev:"xp", inc:d => d},
    {id:"g2", e:"🎮", t:"2 oyun bitir", n:2, ev:"end", inc:d => d.mode === "duel" ? 0 : 1},
    {id:"l5", e:"🎧", t:"Dinleme modunda 5 doğru", n:5, ev:"answer", inc:d => d.ok && d.mode === "listen" ? 1 : 0},
    {id:"j1", e:"✂️", t:"Bir joker kullan", n:1, ev:"joker", inc:() => 1}
  ],
  medium: [
    {id:"c30", e:"✅", t:"30 doğru cevap ver", n:30, ev:"answer", inc:d => d.ok ? 1 : 0},
    {id:"s7", e:"🔥", t:"Bir oyunda 7'li seri yap", n:7, ev:"end", max:true, inc:d => d.bestStreak || 0},
    {id:"st1", e:"🗺️", t:"Haritada 1 bölüm geç", n:1, ev:"stage", inc:() => 1},
    {id:"dy", e:"📅", t:"Günlük meydan okumayı bitir", n:1, ev:"daily", inc:() => 1, ok:() => !A.C.dailyDone()},
    {id:"th", e:"🎉", t:"Tema haftasında bir oyun bitir", n:1, ev:"end", inc:d => d.mode === "theme" ? 1 : 0},
    {id:"b1", e:"📈", t:"B1 ve üstü kelimelerde 10 doğru", n:10, ev:"answer", inc:d => d.ok && d.w && d.w.lv >= 2 ? 1 : 0},
    {id:"nb2", e:"📕", t:"Hata defterinden 2 kelime çıkar", n:2, ev:"nb", inc:() => 1, ok:() => P.nbCount() >= 4},
    {id:"ch1", e:"⚔️", t:"Bir arkadaşına meydan oku", n:1, ev:"chal", inc:() => 1}
  ],
  hard: [
    {id:"xp200", e:"⭐", t:"200 XP kazan", n:200, ev:"xp", inc:d => d},
    {id:"s12", e:"☄️", t:"Bir oyunda 12'li seri yap", n:12, ev:"end", max:true, inc:d => d.bestStreak || 0},
    {id:"sv15", e:"❤️", t:"Hayatta Kal'da tek oyunda 15 doğru", n:15, ev:"end", max:true, inc:d => d.mode === "survival" ? d.correct : 0},
    {id:"c60", e:"✅", t:"60 doğru cevap ver", n:60, ev:"answer", inc:d => d.ok ? 1 : 0},
    {id:"sp5", e:"🎙️", t:"Konuşma modunda 5 doğru", n:5, ev:"answer", inc:d => d.ok && d.mode === "speak" ? 1 : 0, ok:() => A.Speak && A.Speak.supported()},
    {id:"st3", e:"🗺️", t:"Haritada 3 bölüm geç", n:3, ev:"stage", inc:() => 1}
  ]
};
const ALL = {}; Object.values(POOL).flat().forEach(q => ALL[q.id] = q);
const REWARD = {easy:10, medium:20, hard:30};

/* ---------- bugünün görevleri ---------- */
Q.today = () => {
  let s = store.get("quests", null);
  if(s && s.d === A.today() && s.list.every(x => ALL[x.id])) return s;
  const r = A.seeded(A.hash("gorev:" + A.today()));
  const list = ["easy","medium","hard"].map(tier => {
    const opts = POOL[tier].filter(q => !q.ok || q.ok());
    return {id:A.pick(opts, r).id, tier, p:0, done:false};
  });
  s = {d:A.today(), list};
  store.set("quests", s);
  return s;
};
function bump(ev, data){
  const s = Q.today(); let changed = false;
  s.list.forEach(x => {
    if(x.done) return;
    const q = ALL[x.id]; if(q.ev !== ev) return;
    const v = q.inc(data); if(!v) return;
    x.p = q.max ? Math.max(x.p, v) : x.p + v;
    if(x.p >= q.n){
      x.p = q.n; x.done = true;
      P.addCoins(REWARD[x.tier]);
      A.toastQ("✅ Görev tamam: " + q.t + "  +" + REWARD[x.tier] + " 🪙", "green");
    }
    changed = true;
  });
  if(!changed) return;
  store.set("quests", s);
  if(s.list.every(x => x.done) && !s.keyGiven){
    s.keyGiven = true; store.set("quests", s);
    const c = Q.chest(); c.keys = Math.min(7, c.keys + 1); store.set("chest", c);
    A.sfx.combo();
    A.toastQ("🔑 Bugünün tüm görevleri bitti! Anahtar: " + c.keys + "/7");
  }
  A.emit("quests");
}
["answer","xp","end","joker","stage","daily","nb","chal"].forEach(ev => A.on("q:" + ev, d => bump(ev, d)));

/* ---------- haftalık sandık ---------- */
Q.MILES = [3, 5, 7];
Q.RARE = ["🦚","🐉","👑","🦩","🐳","🦅","🧞","🦜","🌟","🐝"];
Q.chest = () => { const c = store.get("chest", null); return c && c.w === A.weekId() ? c : {w:A.weekId(), keys:0, opened:[]}; };
Q.readyChest = () => { const c = Q.chest(); return Q.MILES.find(m => c.keys >= m && !c.opened.includes(m)) || 0; };
Q.ownedRare = () => store.get("rareAvatars", []);
function loot(m){
  if(m === 3) return {coins:60, items:{fifty:1}};
  if(m === 5) return {coins:100, items:{freeze:1, shield:1}};
  const left = Q.RARE.filter(a => !Q.ownedRare().includes(a));
  return {coins:200, items:{streakFreeze:1}, avatar:left.length ? A.pick(left) : null};
}
const ITEM_E = {fifty:"✂️ 50:50", freeze:"❄️ Dondur", shield:"🛡️ Kalkan", streakFreeze:"🧊 Seri dondurucu"};
Q.open = m => {
  const c = Q.chest(); if(c.keys < m || c.opened.includes(m)) return;
  const name = m === 3 ? "Küçük sandık" : m === 5 ? "Orta sandık" : "Büyük sandık";
  const box = el("div");
  const ch = el("div", "chestbig", m === 7 ? "👑" : "🎁"); box.appendChild(ch);
  A.dialog({title:name, node:box, text:"Bu haftaki görevlerin için ödülün hazır!", buttons:[{label:"Sandığı aç!", cls:"gold", keep:true, fn:() => {
    const l = loot(m);
    c.opened.push(m); store.set("chest", c);
    P.addCoins(l.coins);
    Object.entries(l.items).forEach(([k, n]) => P.addItem(k, n));
    if(l.avatar){ const o = Q.ownedRare(); o.push(l.avatar); store.set("rareAvatars", o); }
    A.sfx.level(); A.vibrate(40);
    const b = $("dlgBox"); b.innerHTML = "";
    const big = el("div", "chestbig open", l.avatar || "✨"); b.appendChild(big);
    b.appendChild(el("h3", null, l.avatar ? "Nadir avatar: " + l.avatar : "Ödüller"));
    const lt = el("div", "loot");
    [["🪙 +" + l.coins], ...Object.entries(l.items).map(([k, n]) => [ITEM_E[k] + " +" + n])].forEach(([t], i) => { const s = el("span", null, t); s.style.animationDelay = (i * .15) + "s"; lt.appendChild(s); });
    b.appendChild(lt);
    if(l.avatar){ const p = el("p", null, "Profilinden avatarını değiştirebilirsin."); b.appendChild(p); }
    const ok = el("button", "btn", "Harika!"); ok.addEventListener("click", () => { A.closeDialog(); A.emit("quests"); }); b.appendChild(ok);
    setTimeout(() => A.burst(big, 30), 100);
  }}]});
};

/* ---------- ana sayfa kartı ---------- */
Q.render = () => {
  const s = Q.today(), box = $("questList"); box.innerHTML = "";
  s.list.forEach(x => {
    const q = ALL[x.id], row = el("div", "quest" + (x.done ? " done" : ""));
    row.appendChild(el("div", "qi", x.done ? "✓" : q.e));
    const t = el("div", "qt"); t.appendChild(el("b", null, q.t));
    const bar = el("div", "bar " + (x.done ? "green" : "gold")), fill = el("i"); fill.style.width = Math.round(x.p * 100 / q.n) + "%"; bar.appendChild(fill); t.appendChild(bar);
    row.appendChild(t);
    row.appendChild(el("div", "qr", x.done ? "+" + REWARD[x.tier] + "🪙" : x.p + "/" + q.n));
    box.appendChild(row);
  });
  const c = Q.chest(), keys = $("chestKeys"); keys.innerHTML = "";
  for(let i = 1; i <= 7; i++){
    keys.appendChild(el("span", "k" + (c.keys >= i ? " on" : "")));
    if(Q.MILES.includes(i)){
      const st = c.opened.includes(i) ? " open" : c.keys >= i ? " ready" : "";
      const b = el("button", "c" + st, c.opened.includes(i) ? "✓" : i === 7 ? "👑" : "🎁");
      b.addEventListener("click", () => {
        if(c.keys >= i && !c.opened.includes(i)) Q.open(i);
        else if(!c.opened.includes(i)) A.dialog({emo:i === 7 ? "👑" : "🎁", title:(i === 3 ? "Küçük" : i === 5 ? "Orta" : "Büyük") + " sandık", text:"Bu hafta " + i + " gün tüm günlük görevleri bitirince açılır. Şu an: " + c.keys + "/7 🔑" + (i === 7 ? ". İçinden nadir bir avatar çıkar!" : ""), buttons:[{label:"Tamam"}]});
      });
      keys.appendChild(b);
    }
  }
  $("chestTxt").textContent = "🔑 " + c.keys + "/7 anahtar";
  updateTimer();
};
function updateTimer(){ const e = $("questTimer"); if(e) e.textContent = "yenilenir " + A.countdown(A.dayEnd()); const w = $("chestWeek"); if(w) w.textContent = "hafta bitişi " + A.countdown(A.weekEnd()); }
setInterval(() => { if(A.current === "home") updateTimer(); }, 1000);
A.on("quests", () => { if(A.current === "home") Q.render(); });
A.on("show:home", () => Q.render());
})();
