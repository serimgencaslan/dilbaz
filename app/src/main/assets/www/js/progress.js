/* İlerleme: XP, seviye, altın, envanter, günlük seri, rozetler, hata defteri */
(function(){
"use strict";
const A = window.A, store = A.store;
const P = A.P = {};

/* ---------- ilk açılış hediyesi ---------- */
if(!store.get("init", false)){
  store.set("coins", 100);
  store.set("inv", {fifty:2, freeze:2, shield:1, streakFreeze:1});
  store.set("init", true);
}

P.learned = new Set(store.get("learned", []));
P.stats = Object.assign({games:0, correct:0, c2:0, listen:0, speak:0, duels:0, stages:0, threeStars:0, bosses:0, daily:0, dailyPerfect:0,
  nbMastered:0, coinsEarned:0, fast:0, night:0, early:0, bestGameStreak:0, promotions:0, themes:[]}, store.get("stats", {}));
const saveStats = () => store.set("stats", P.stats);
P.session = {xp:0, coins:0};
P.resetSession = () => { P.session = {xp:0, coins:0}; };

/* ---------- XP ve seviye ---------- */
P.need = l => 100 + (l - 1) * 50;
P.levelInfo = (xp) => {
  xp = xp == null ? store.get("xp", 0) : xp;
  let l = 1, rest = xp;
  while(rest >= P.need(l)){ rest -= P.need(l); l++; }
  return {level:l, into:rest, need:P.need(l), total:xp};
};
P.todayXP = () => { const d = store.get("dayxp", {d:"", xp:0}); return d.d === A.today() ? d.xp : 0; };
P.weekXP = () => { const w = store.get("wxp", {w:"", xp:0}); return w.w === A.weekId() ? w.xp : 0; };

P.addXP = n => {
  if(n <= 0) return;
  const before = P.levelInfo();
  store.set("xp", before.total + n);
  P.session.xp += n;
  const t = A.today(), d = store.get("dayxp", {d:"", xp:0});
  const prevToday = d.d === t ? d.xp : 0;
  store.set("dayxp", {d:t, xp:prevToday + n});
  const wk = A.weekId(), w = store.get("wxp", {w:"", xp:0});
  store.set("wxp", {w:wk, xp:(w.w === wk ? w.xp : 0) + n});
  if(prevToday < A.settings.goal && prevToday + n >= A.settings.goal) goalReached();
  const after = P.levelInfo();
  if(after.level > before.level){
    P.addCoins(30);
    A.sfx.level();
    A.toastQ("⭐ Seviye " + after.level + "! +30 🪙", "blue");
  }
  A.emit("xp");
  A.emit("q:xp", n);
};

/* ---------- altın ve envanter ---------- */
P.coins = () => store.get("coins", 0);
P.addCoins = n => {
  if(!n) return;
  store.set("coins", Math.max(0, P.coins() + n));
  if(n > 0){ P.session.coins += n; P.stats.coinsEarned += n; saveStats(); }
  A.emit("coins");
};
P.inv = () => Object.assign({fifty:0, freeze:0, shield:0, streakFreeze:0}, store.get("inv", {}));
P.useItem = k => { const i = P.inv(); if(i[k] <= 0) return false; i[k]--; store.set("inv", i); A.emit("inv"); return true; };
P.addItem = (k, n) => { const i = P.inv(); i[k] += (n || 1); store.set("inv", i); A.emit("inv"); };
P.SHOP = [
  {k:"fifty", e:"✂️", name:"50:50", desc:"İki yanlış şıkkı siler.", price:40},
  {k:"freeze", e:"❄️", name:"Süre Dondur", desc:"O sorunun süresini durdurur, rahatça düşün.", price:30},
  {k:"shield", e:"🛡️", name:"Kalkan", desc:"Canlı modlarda bir yanlışını affeder. Kendiliğinden devreye girer.", price:60},
  {k:"streakFreeze", e:"🧊", name:"Seri Dondurucu", desc:"Bir gün oynamazsan günlük serin bozulmaz. Kendiliğinden devreye girer.", price:120}
];
P.buy = k => {
  const it = P.SHOP.find(x => x.k === k); if(!it) return false;
  if(P.coins() < it.price) return false;
  P.addCoins(-it.price); P.addItem(k, 1); return true;
};

/* ---------- günlük hedef ve seri ---------- */
P.streak = () => Object.assign({count:0, best:0, last:""}, store.get("streak", {}));
P.streakAlive = () => { const s = P.streak(); if(!s.last) return 0; const d = A.dayDiff(s.last, A.today()); return d <= 1 ? s.count : 0; };
P.goalDoneToday = () => P.streak().last === A.today();
function goalReached(){
  const s = P.streak(), t = A.today();
  if(s.last === t) return;
  if(s.last && A.dayDiff(s.last, t) === 1) s.count++; else s.count = 1;
  s.last = t; s.best = Math.max(s.best, s.count);
  store.set("streak", s);
  P.addCoins(10);
  A.sfx.combo();
  A.toastQ("🔥 Günlük hedef tamam! Seri: " + s.count + " gün  +10 🪙");
  P.syncNative();
  A.emit("streak");
}
// Açılışta: kaçırılan günler için seri dondurucu kullan, yetmezse seri biter
P.checkStreak = () => {
  const s = P.streak(); if(!s.last || !s.count) return;
  const gap = A.dayDiff(s.last, A.today()) - 1;   // oynanmayan gün sayısı
  if(gap <= 0) return;
  const inv = P.inv();
  if(inv.streakFreeze >= gap){
    inv.streakFreeze -= gap; store.set("inv", inv);
    s.last = A.addDays(A.today(), -1); store.set("streak", s);
    setTimeout(() => A.toastQ("🧊 Seri dondurucu " + s.count + " günlük serini korudu!", "blue"), 900);
  }else{
    const lost = s.count; s.count = 0; store.set("streak", s);
    setTimeout(() => A.dialog({emo:"💔", title:"Serin bitti", text:lost + " günlük serin sona erdi. Bugün yeniden başla! Bir dahaki sefere dükkandan 🧊 Seri Dondurucu alabilirsin.", buttons:[{label:"Hadi başlayalım"}]}), 700);
  }
  P.syncNative();
};
P.syncNative = () => {
  const N = A.Native; if(!N) return;
  try{ if(N.setDailyState) N.setDailyState(P.streak().last || "", P.streakAlive()); }catch(e){}
  try{ if(N.setReminder) N.setReminder(!!A.settings.remind, A.settings.remindHour, 0); }catch(e){}
};

/* ---------- hata defteri ---------- */
P.nb = () => store.get("nb", {});
P.nbAdd = tr => { const n = P.nb(); n[tr] = {s:0, t:n[tr] ? n[tr].t : Date.now()}; store.set("nb", n); A.emit("nb"); };
P.nbCorrect = tr => {
  const n = P.nb(); if(!n[tr]) return false;
  n[tr].s++;
  let mastered = false;
  if(n[tr].s >= 3){ delete n[tr]; mastered = true; P.stats.nbMastered++; saveStats(); P.addCoins(3); A.emit("q:nb"); }
  store.set("nb", n); A.emit("nb");
  return mastered;
};
P.nbCount = () => Object.keys(P.nb()).length;

/* ---------- cevap ve oyun sonu ---------- */
P.onAnswer = ({w, ok, mode, ms}) => {
  A.emit("q:answer", {w, ok, mode});
  if(ok){
    P.stats.correct++;
    if(w.code === "C2") P.stats.c2++;
    if(mode === "listen") P.stats.listen++;
    if(mode === "speak") P.stats.speak++;
    if(ms != null && ms < 1000) P.stats.fast = 1;
    if(!P.learned.has(w.tr)){ P.learned.add(w.tr); store.set("learned", [...P.learned]); }
    P.addXP((mode === "speak" ? 15 : 10) + w.lv * 2);
    P.addCoins(1 + (w.lv >= 3 ? 1 : 0));
    const mastered = P.nbCorrect(w.tr);
    saveStats();
    return {mastered};
  }else{
    P.nbAdd(w.tr);
    return {};
  }
};
P.onGameEnd = ({mode, correct, bestStreak}) => {
  P.stats.games++;
  P.stats.bestGameStreak = Math.max(P.stats.bestGameStreak, bestStreak || 0);
  const h = new Date().getHours();
  if(h >= 23 || h < 4) P.stats.night = 1;
  if(h >= 5 && h < 8) P.stats.early = 1;
  if(mode === "theme"){ const w = A.weekId(); if(!P.stats.themes.includes(w)) P.stats.themes.push(w); }
  if(mode === "duel") P.stats.duels++;
  saveStats();
  if(correct >= 5 && mode !== "duel") P.addCoins(5);
  store.set("played", store.get("played", 0) + 1);
  P.checkBadges();
  A.emit("q:end", {mode, correct, bestStreak});
};
P.bump = (k, n) => { P.stats[k] = (P.stats[k] || 0) + (n || 1); saveStats(); P.checkBadges(); };

/* ---------- rozetler ---------- */
const S = () => P.stats;
P.BADGES = [
  ["first","🎯","İlk Adım","İlk oyununu bitir", () => [S().games, 1]],
  ["w100","📗","Kelime Toplayıcı","100 kelime öğren", () => [P.learned.size, 100]],
  ["w500","📘","Kelime Avcısı","500 kelime öğren", () => [P.learned.size, 500]],
  ["w1000","📙","Sözlük Kurdu","1000 kelime öğren", () => [P.learned.size, 1000]],
  ["s10","🔥","Isınma","Bir oyunda 10'lu seri yap", () => [S().bestGameStreak, 10]],
  ["s25","☄️","Durdurulamaz","Bir oyunda 25'li seri yap", () => [S().bestGameStreak, 25]],
  ["d3","📅","Düzenli","3 gün üst üste hedefini tamamla", () => [P.streak().best, 3]],
  ["d7","🗓️","Bir Hafta","7 günlük seri", () => [P.streak().best, 7]],
  ["d30","🏅","Bir Ay","30 günlük seri", () => [P.streak().best, 30]],
  ["night","🦉","Gece Kuşu","Gece 23:00–04:00 arası bir oyun bitir", () => [S().night, 1]],
  ["early","🌅","Erkenci","Sabah 05:00–08:00 arası bir oyun bitir", () => [S().early, 1]],
  ["c2","👑","C2 Avcısı","C2 kelimelerinde toplam 50 doğru", () => [S().c2, 50]],
  ["duel","⚔️","Düellocu","5 düello oyna", () => [S().duels, 5]],
  ["map10","🗺️","Kâşif","Haritada 10 bölüm geç", () => [S().stages, 10]],
  ["star10","⭐","Mükemmeliyetçi","10 bölümü 3 yıldızla bitir", () => [S().threeStars, 10]],
  ["boss","🐉","Ejderha Avcısı","İlk boss'u yen", () => [S().bosses, 1]],
  ["daily7","☀️","Günün Yıldızı","Günlük meydan okumayı 7 kez tamamla", () => [S().daily, 7]],
  ["perfect","💯","Kusursuz Gün","Günlük meydan okumada 10/10 yap", () => [S().dailyPerfect, 1]],
  ["nb25","📕","Defter Temizliği","Hata defterinden 25 kelime çıkar", () => [S().nbMastered, 25]],
  ["ear","🎧","Keskin Kulak","Dinleme modunda 50 doğru", () => [S().listen, 50]],
  ["voice","🎙️","Bülbül","Konuşma modunda 30 doğru", () => [S().speak, 30]],
  ["fast","⚡","Şimşek","1 saniyeden kısa sürede doğru cevap ver", () => [S().fast, 1]],
  ["rich","💰","Kumbara","Toplam 1000 altın kazan", () => [S().coinsEarned, 1000]],
  ["theme4","🎉","Tema Gezgini","4 farklı tema haftasında oyna", () => [S().themes.length, 4]],
  ["lv10","🚀","Yükselen Yıldız","Oyuncu seviyesi 10'a ulaş", () => [P.levelInfo().level, 10]],
  ["league","🏆","Lig Atlayan","Haftalık ligde bir üst lige çık", () => [S().promotions, 1]]
];
P.got = () => new Set(store.get("badges", []));
P.checkBadges = () => {
  const got = P.got(); let n = 0;
  P.BADGES.forEach(([id, e, name, , fn]) => {
    if(got.has(id)) return;
    const [c, t] = fn();
    if(c >= t){ got.add(id); n++; A.toastQ("🏅 Yeni rozet: " + e + " " + name + "  +25 🪙"); P.addCoins(25); }
  });
  if(n){ store.set("badges", [...got]); A.emit("badges"); }
};

/* ---------- rekorlar ---------- */
P.best = k => store.get("best_" + k, 0);
P.setBest = (k, v) => { const p = P.best(k); if(v > p){ store.set("best_" + k, v); return true; } return false; };
P.learnedIn = code => { let n = 0; A.BY_LEVEL[code].forEach(w => { if(P.learned.has(w.tr)) n++; }); return n; };

/* ---------- profil ---------- */
P.AVATARS = ["🦊","🐼","🦁","🐯","🐸","🐙","🦉","🐧","🦄","🐲","🐺","🐨","🦋","🐬","🦖","🤖","👽","🧙"];
P.avatar = () => store.get("avatar", "🦊");
P.nick = () => store.get("nick", "");
})();
