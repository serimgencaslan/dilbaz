/* Ekranlar: ana sayfa, harita, defter, profil, dükkan, ayarlar, sonuç */
(function(){
"use strict";
const A = window.A, $ = A.$, P = A.P, C = A.C, store = A.store, el = A.el;
const LV_NAMES = {}; A.LEVELS.forEach(L => LV_NAMES[L.code] = L.name);

/* ---------- ortak: seviye düğmeleri ---------- */
function levelRow(box, onPick){
  box.innerHTML = "";
  A.LEVELS.forEach(L => {
    const b = el("button", A.settings.level === L.code ? "on" : "");
    b.append(L.code); b.appendChild(el("small", null, L.name));
    const pg = el("i", "pg"); pg.style.width = Math.round(P.learnedIn(L.code) * 100 / A.COUNT[L.code]) + "%"; b.appendChild(pg);
    b.addEventListener("click", () => { A.settings.level = L.code; A.saveSettings(); A.vibrate(8); onPick && onPick(); });
    box.appendChild(b);
  });
}

/* ================= ANA SAYFA ================= */
const TILES = [
  {m:"survival", e:"❤️", n:"Hayatta Kal", d:"Tek canın var, ilk yanlışta biter", c:"#ff5470", ce:"#d6334f"},
  {m:"endless", e:"♾️", n:"Sonsuz", d:"Can derdi yok, yanlışlar tekrar gelir", c:"#1fc1e8", ce:"#0e93b8"},
  {m:"mixed", e:"🎲", n:"Tüm Seviyeler", d:"A1'den C2'ye her seviyeden, 3 can", c:"#ff9142", ce:"#e06a1c"},
  {m:"listen", e:"🎧", n:"Dinleme", d:"Kelimeyi duy, anlamını bul", c:"#7c5cff", ce:"#5a37e0"},
  {m:"speak", e:"🎙️", n:"Konuşma", d:"İngilizcesini sesli söyle", c:"#ff5fa2", ce:"#d03a7c"},
  {m:"duel", e:"👥", n:"Düello", d:"Aynı telefonda arkadaşınla yarış", c:"#2ecc71", ce:"#1f9e56"}
];
function renderHome(){
  const li = P.levelInfo();
  $("hAva").textContent = P.avatar();
  $("hNick").textContent = P.nick() || "Dilbaz";
  const hr = new Date().getHours();
  $("hHi").textContent = (hr < 6 ? "İyi geceler" : hr < 12 ? "Günaydın" : hr < 18 ? "Merhaba" : "İyi akşamlar") + " 👋";
  $("placeCard").classList.toggle("hide", !!store.get("placement", null));
  $("hLv").textContent = "Seviye " + li.level + " · " + li.into + "/" + li.need + " XP";
  $("hXp").style.width = Math.round(li.into * 100 / li.need) + "%";
  const s = P.streakAlive(), done = P.goalDoneToday();
  $("hFire").textContent = s; $("hFireChip").className = "chip fire " + (done ? "on" : "off");
  $("hCoins").textContent = A.fmt(P.coins());
  // günlük hedef
  const tx = P.todayXP(), goal = A.settings.goal, pct = Math.min(1, tx / goal);
  $("goalTxt").textContent = done ? "Bugünkü hedef tamam!" : "Günlük hedef " + Math.min(tx, goal) + "/" + goal;
  $("goalSub").textContent = done ? "Serin " + s + " gün oldu 🔥" : "Oyna, puan topla, serini " + (s ? "koru" : "başlat");
  const qs = A.Quests.today().list, qd = qs.filter(x => x.done).length;
  $("questPill").textContent = "🎯 Görevler " + qd + "/" + qs.length; $("questPill").classList.toggle("ok", qd === qs.length);
  $("goalBar").style.width = pct * 100 + "%";
  $("goalRing").setAttribute("stroke-dasharray", (pct * 138.2).toFixed(1) + " 200");
  $("goalEmo").textContent = done ? "✅" : "🔥";
  // günlük meydan okuma
  const dd = C.dailyDone(), started = store.get("dailyStarted", "") === A.today();
  $("dailyCard").classList.toggle("done", !!dd);
  $("dailyTitle").textContent = "Günün 10 sorusu";
  $("dailyGo").textContent = dd ? "Paylaş 📤" : (started ? "Devam" : "Başla");
  updateTimers();
  // tema
  const th = C.themeNow();
  $("themeIc").textContent = th.e; $("themeTitle").textContent = "Haftanın konusu: " + th.name;
  // seviye ve kutucuklar
  levelRow($("hLevels"), renderHome);
  $("hDir").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === A.settings.dir));
  $("hLvInfo").textContent = LV_NAMES[A.settings.level] + " seviyesi · " + P.learnedIn(A.settings.level) + " / " + A.COUNT[A.settings.level] + " kelime öğrendin";
  const tb = $("tiles"); tb.innerHTML = "";
  TILES.forEach(t => {
    const b = el("button", "row tile"); b.style.setProperty("--c", t.c); b.style.setProperty("--ce", t.ce);
    b.appendChild(el("span", "ic", t.e));
    const tx = el("span", "tx"); tx.appendChild(el("b", null, t.n)); tx.appendChild(el("small", null, t.d)); b.appendChild(tx);
    const sfx = A.dirSuffix(A.settings.dir);
    const best = t.m === "mixed" ? P.best("mixed" + sfx) : (["survival","endless"].includes(t.m) ? P.best(t.m + "_" + A.settings.level + sfx) : t.m === "listen" ? P.best("listen_" + A.settings.level) : 0);
    if(best) b.appendChild(el("span", "rec", "🏆 " + A.fmt(best)));
    b.appendChild(el("span", "chev", "›"));
    b.addEventListener("click", () => { A.vibrate(12); startTile(t.m); });
    tb.appendChild(b);
  });
  $("wordCount").textContent = A.fmt(A.WORDS.length) + " kelime · A1 → C2";
  const nb = P.nbCount(); $("tabNbDot").textContent = nb; $("tabNbDot").classList.toggle("hide", !nb);
}
function startTile(m){
  if(m === "speak") return A.Speak.open();
  if(m === "duel") return A.Duel.open();
  A.Q.start({mode:m});
}
function updateTimers(){
  const dd = C.dailyDone();
  $("dailySub").textContent = dd ? "Bugün " + dd.correct + "/10 yaptın · yenisi " + A.countdown(A.dayEnd()) + " sonra" : "Herkes aynı soruları çözüyor";
  const th = C.themeNow(), best = P.best("theme_" + A.weekId());
  $("themeSub").textContent = "15 soru" + (best ? " · rekorun " + A.fmt(best) : "") + " · " + A.countdown(A.weekEnd()) + " kaldı";
}
setInterval(() => { if(A.current === "home") updateTimers(); }, 1000);
A.on("show:home", renderHome);
["xp","coins","streak","nb","inv","quests"].forEach(e => A.on(e, () => { if(A.current === "home") renderHome(); }));

$("dailyCard").addEventListener("click", () => {
  const dd = C.dailyDone();
  if(dd) return A.Share.daily(dd);
  A.dialog({emo:"📅", title:"Günün 10 Sorusu #" + C.dailyNo(), text:"10 soru, A1'den C2'ye zorlaşıyor. Herkes bugün aynı soruları çözüyor. Tek hakkın var, jokerler kapalı. Hazır mısın?",
    buttons:[{label:"Başla", fn:() => A.Q.start({mode:"daily"})}, {label:"Sonra", cls:"ghost"}]});
});
$("themeCard").addEventListener("click", () => {
  const th = C.themeNow();
  A.dialog({emo:th.e, title:th.name + " Haftası", text:"Bu haftanın konusu " + th.name.toLowerCase() + ". " + th.list.length + " kelimelik paketten 15 soru. Haftalık tema sıralamasında yerini al!",
    buttons:[{label:"Oyna", fn:() => A.Q.start({mode:"theme"})}, {label:"Sonra", cls:"ghost"}]});
});
$("hMe").addEventListener("click", () => A.show("profile"));
A.openQuests = () => { A.Quests.render(); $("qsheet").classList.add("on"); };
A.closeQuests = () => $("qsheet").classList.remove("on");
$("todayCard").addEventListener("click", () => { A.vibrate(8); A.openQuests(); });
$("qsClose").addEventListener("click", A.closeQuests);
$("qsheet").addEventListener("click", e => { if(e.target.id === "qsheet") A.closeQuests(); });
$("hDir").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; A.settings.dir = b.dataset.v; A.saveSettings(); A.vibrate(8); renderHome(); });
$("placeCard").addEventListener("click", () => A.Place.start(false));
$("hCoinChip").addEventListener("click", () => A.go("shop"));
$("hFireChip").addEventListener("click", () => {
  const s = P.streak();
  A.dialog({emo:"🔥", title:P.streakAlive() + " günlük seri", text:"Her gün " + A.settings.goal + " XP kazanınca serin bir gün uzar. En uzun serin: " + s.best + " gün. 🧊 Seri dondurucu: " + P.inv().streakFreeze + " adet (oynamadığın bir günde serini korur).", buttons:[{label:"Tamam"}]});
});

/* ================= HARİTA ================= */
function renderMap(){
  levelRow($("mLevels"), renderMap);
  const code = A.settings.level, st = C.getStages(code), m = C.mapState(), cur = C.currentStage(code);
  let stars = 0; st.forEach(s => stars += (m[s.id] || 0));
  $("mInfo1").textContent = "Bölüm " + Math.min(cur + 1, st.length) + " / " + st.length;
  $("mInfo2").textContent = "⭐ " + stars + " / " + st.length * 3;
  const path = $("path"); path.innerHTML = "";
  let region = 0;
  st.forEach((s, i) => {
    if(i === 0 || st[i - 1].boss){ const r = el("div", "region"); r.append("Bölge " + (region + 1) + " · "); r.appendChild(el("b", null, C.REGIONS[region % C.REGIONS.length])); path.appendChild(r); region++; }
    const open = C.isOpen(code, i), done = (m[s.id] || 0) > 0;
    const n = el("button", "node" + (s.boss ? " boss" : "") + (done ? " done" : open ? " cur" : " lock"));
    n.style.transform = "translateX(" + Math.round(Math.sin(i * 0.9) * 70) + "px)";
    n.appendChild(el("span", "n", s.boss ? (done ? "🏆" : "🐉") : (open || done ? String(i + 1 - Math.floor((i + 1) / 5)) : "🔒")));
    if(done){ n.appendChild(el("span", "st", "⭐".repeat(m[s.id]) + "☆".repeat(3 - m[s.id]))); }
    n.addEventListener("click", () => stageSheet(code, s, open));
    path.appendChild(n);
  });
  // mevcut bölüme kaydır
  setTimeout(() => { const c = path.querySelector(".cur"); if(c) c.scrollIntoView({block:"center"}); }, 60);
}
function stageSheet(code, s, open){
  const box = el("div"); box.appendChild(el("div", "grab"));
  const m = C.mapState()[s.id] || 0, num = s.i + 1 - Math.floor((s.i + 1) / 5);
  box.appendChild(el("h3", null, s.boss ? "🐉 Boss Savaşı" : "Bölüm " + num));
  box.appendChild(el("p", null, s.boss ? "Son 4 bölümün kelimelerinden 15 soru. 3 canın var. Yen ve bir sonraki bölgeyi aç! (+50 🪙)"
                                         : s.words.length + " kelime, " + s.words.length + " soru. Geçmek için en az %80 doğru. 3 yıldız için hepsi!"));
  if(m) box.appendChild(el("div", "stars", "⭐".repeat(m) + "☆".repeat(3 - m)));
  const wc = el("div", "wordchips");
  (s.boss ? s.words.slice(0, 16) : s.words).forEach(w => wc.appendChild(el("span", null, w.tr)));
  if(s.boss && s.words.length > 16) wc.appendChild(el("span", null, "+" + (s.words.length - 16)));
  box.appendChild(wc);
  const b = el("button", "btn" + (s.boss ? " red" : ""), open ? (m ? "Tekrar oyna" : (s.boss ? "Savaşa gir ⚔️" : "Başla")) : "🔒 Önceki bölümü geç");
  b.disabled = !open;
  b.addEventListener("click", () => { A.closeSheet(); A.Q.start({mode:s.boss ? "boss" : "stage", stage:s, level:code}); });
  box.appendChild(b);
  A.sheet(box);
}
A.on("show:map", renderMap);
A.startStage = (code, i) => { const s = C.getStages(code)[i]; if(s) A.Q.start({mode:s.boss ? "boss" : "stage", stage:s, level:code}); };

/* ================= HATA DEFTERİ ================= */
function renderNotebook(){
  const nb = P.nb(), keys = Object.keys(nb).sort((a, b) => nb[b].t - nb[a].t);
  $("nbN").textContent = keys.length;
  $("nbStudy").disabled = !keys.length;
  $("nbText").textContent = keys.length ? "Yanlış bildiğin kelimeler burada. Bir kelimeyi 3 kez üst üste doğru bilince defterden çıkar (+3 🪙)." : "Defterin tertemiz! 🎉 Oyunlarda yanlış bildiğin kelimeler buraya eklenir.";
  $("nbMastered").textContent = P.stats.nbMastered ? "Şimdiye kadar " + P.stats.nbMastered + " kelimeyi defterden çıkardın." : "";
  const list = $("nbList"); list.innerHTML = "";
  keys.forEach(k => {
    const w = A.BY_TR[k]; if(!w) return;
    const it = el("div", "nbitem"), t = el("div", "w");
    t.appendChild(el("b", null, w.tr)); t.appendChild(el("small", null, A.cleanEn(w.en) + " · " + w.code));
    const d = el("div", "dots"); for(let i = 0; i < 3; i++) d.appendChild(el("i", i < nb[k].s ? "on" : ""));
    const sp = el("button", "iconbtn", "🔊"); sp.style.width = sp.style.height = "36px"; sp.addEventListener("click", () => A.speak(w.en));
    it.append(t, d, sp); list.appendChild(it);
  });
  $("nbListWrap").classList.toggle("hide", !keys.length);
}
$("nbStudy").addEventListener("click", () => A.Q.start({mode:"notebook"}));
A.on("show:notebook", renderNotebook);

/* ================= PROFİL ================= */
function renderProfile(){
  const li = P.levelInfo();
  $("pAva").textContent = P.avatar();
  $("pNick").textContent = P.nick() || "İsim seç ✏️";
  $("pLv").textContent = "Seviye " + li.level + " · toplam " + A.fmt(li.total) + " XP";
  $("pXp").style.width = Math.round(li.into * 100 / li.need) + "%";
  $("pXpTxt").textContent = li.into + " / " + li.need + " XP — sonraki seviyeye " + (li.need - li.into) + " XP";
  const s = P.stats, st = [[P.learned.size, "Öğrenilen"], [A.fmt(s.correct), "Doğru"], [s.games, "Oyun"], [P.streak().best, "En uzun seri"], [s.bestGameStreak, "Oyun serisi"], [A.fmt(P.coins()), "Altın"]];
  const g = $("pStats"); g.innerHTML = "";
  st.forEach(([v, l]) => { const d = el("div", "stat"); d.appendChild(el("b", null, String(v))); d.appendChild(el("small", null, l)); g.appendChild(d); });
  const got = P.got(), bx = $("pBadges"); bx.innerHTML = "";
  $("pBadgeN").textContent = got.size + " / " + P.BADGES.length;
  P.BADGES.forEach(([id, e, name, desc, fn]) => {
    const has = got.has(id), b = el("button", "bdg " + (has ? "got" : "lock"));
    b.appendChild(el("span", "e", e)); b.appendChild(el("small", null, name));
    b.addEventListener("click", () => { const [c, t] = fn(); A.dialog({emo:e, title:name, text:desc + (has ? " ✓ Kazanıldı!" : " · İlerleme: " + Math.min(c, t) + " / " + t), buttons:[{label:"Tamam"}]}); });
    bx.appendChild(b);
  });
}
A.editNick = cb => A.dialog({emo:"✏️", title:"Oyuncu adın", text:"Sıralamalarda ve liglerde bu isimle görüneceksin.", input:{value:P.nick(), placeholder:"Takma ad", max:16},
  buttons:[{label:"Kaydet", fn:(v, err) => { v = (v || "").trim().replace(/\s+/g, " "); if(v.length < 2){ err.textContent = "En az 2 karakter olmalı"; return false; } store.set("nick", v); A.emit("nick"); renderProfile(); if(A.current === "home") renderHome(); cb && cb(); }}, {label:"Vazgeç", cls:"ghost"}]});
$("pNick").addEventListener("click", () => A.editNick());
$("pAva").addEventListener("click", () => {
  const box = el("div", "avas"), owned = A.Quests.ownedRare();
  const pick = a => { store.set("avatar", a); A.closeDialog(); renderProfile(); A.emit("nick"); };
  P.AVATARS.forEach(a => { const b = el("button", a === P.avatar() ? "on" : "", a); b.addEventListener("click", () => pick(a)); box.appendChild(b); });
  A.Quests.RARE.forEach(a => {
    const has = owned.includes(a), b = el("button", "rare" + (has ? "" : " locked") + (a === P.avatar() ? " on" : ""), a);
    b.addEventListener("click", () => { if(has) pick(a); else A.toast("👑 Haftalık büyük sandıktan çıkar", "blue"); });
    box.appendChild(b);
  });
  A.dialog({title:"Avatarını seç", text:"✦ işaretli nadir avatarlar haftalık büyük sandıktan çıkar.", node:box, buttons:[{label:"Kapat", cls:"ghost"}]});
});
$("pShop").addEventListener("click", () => A.go("shop"));
$("pSettings").addEventListener("click", () => A.go("settings"));
A.on("show:profile", renderProfile);
A.on("badges", () => { if(A.current === "profile") renderProfile(); });

/* ================= DÜKKAN ================= */
function renderShop(){
  $("sCoins").textContent = A.fmt(P.coins());
  const inv = P.inv(), box = $("shopItems"); box.innerHTML = "";
  P.SHOP.forEach(it => {
    const d = el("div", "item"); d.appendChild(el("div", "e", it.e));
    const t = el("div", "t"); t.appendChild(el("b", null, it.name)); t.appendChild(el("small", null, it.desc)); t.appendChild(el("div", "own", "Sende: " + inv[it.k]));
    const b = el("button", "btn sm gold", it.price + " 🪙"); b.disabled = P.coins() < it.price;
    b.addEventListener("click", () => { if(P.buy(it.k)){ A.sfx.coin(); A.vibrate(20); A.toast(it.e + " " + it.name + " alındı!", "green"); A.burst(b, 12); renderShop(); } });
    d.append(t, b); box.appendChild(d);
  });
}
A.on("show:shop", renderShop);

/* ================= AYARLAR ================= */
function seg(id, key, num, after){
  const s = $(id);
  const paint = () => s.querySelectorAll("button").forEach(b => b.classList.toggle("on", String(A.settings[key]) === b.dataset.v));
  s.onclick = e => { const b = e.target.closest("button"); if(!b) return; A.settings[key] = num ? +b.dataset.v : b.dataset.v; A.saveSettings(); paint(); A.vibrate(8); after && after(); };
  paint();
}
function renderSettings(){
  seg("setTheme", "theme", false, A.applyTheme); seg("setDir", "dir", false); seg("setTime", "time", true); seg("setGoal", "goal", true);
  seg("setHour", "remindHour", true, () => P.syncNative());
  $("setSound").classList.toggle("on", !!A.settings.sound);
  $("setRemind").classList.toggle("on", !!A.settings.remind);
  $("setHourRow").classList.toggle("hide", !A.settings.remind);
  $("setRemindNote").textContent = A.isApp ? "Hedefini tamamlamadığın günlerde seçtiğin saatte hatırlatır." : "Bildirimler Android uygulamasında çalışır.";
  const pl = store.get("placement", null);
  $("setPlaceNote").textContent = pl ? "Son sonuç: " + pl.lv + " · ~" + A.fmt(pl.est) + " kelime" : "2 dakikada seviyeni bul";
}
$("setSound").addEventListener("click", () => { A.settings.sound = A.settings.sound ? 0 : 1; A.saveSettings(); renderSettings(); });
$("setRemind").addEventListener("click", () => {
  A.settings.remind = A.settings.remind ? 0 : 1; A.saveSettings(); renderSettings();
  if(A.settings.remind && A.Native && A.Native.requestNotifPermission){ try{ A.Native.requestNotifPermission(); }catch(e){} }
  P.syncNative();
});
$("setNick").addEventListener("click", () => A.editNick());
$("setPlace").addEventListener("click", () => A.Place.start(false));
A.on("show:settings", renderSettings);

/* ================= SONUÇ ================= */
A.Result = {};
let lastR = null;
A.Result.render = R => {
  lastR = R;
  const g = R.g, mode = R.mode, cfg = A.MODES[mode];
  const isStage = mode === "stage" || mode === "boss";
  let emo, title, sub;
  if(isStage){
    emo = R.passed ? (mode === "boss" ? "🏆" : "🎉") : "💪";
    title = R.passed ? (mode === "boss" ? "Boss yenildi!" : "Bölüm geçildi!") : "Biraz daha!";
    sub = (mode === "boss" ? "Boss" : "Bölüm " + (g.stage.i + 1 - Math.floor((g.stage.i + 1) / 5))) + " · " + g.level + " · " + g.correct + "/" + g.total + " doğru";
  }else if(mode === "daily"){
    emo = g.correct === 10 ? "💯" : g.correct >= 7 ? "🌟" : "📅"; title = "Günlük #" + C.dailyNo() + " tamam"; sub = g.correct + "/10 doğru · yarın yeni sorular";
  }else if(mode === "notebook"){
    emo = "📕"; title = "Defter çalışması bitti"; sub = g.mastered ? g.mastered + " kelime defterden çıktı! 🎉" : "Kalan kelime: " + P.nbCount();
  }else{
    emo = R.rec ? "🏆" : (g.correct >= 15 ? "🚀" : g.correct >= 6 ? "💪" : "🌱");
    title = R.rec ? "Yeni rekor!" : (cfg.lives !== Infinity ? "Oyun bitti" : "Tur tamamlandı");
    sub = (mode === "mixed" ? "A1–C2" : mode === "theme" ? C.themeNow().e + " " + C.themeNow().name : g.level) + " · " + cfg.name + (["survival","endless","mixed","theme"].includes(mode) ? " · " + A.DIRS[g.dir] : "") + " · %" + R.acc + " isabet" + (R.best ? " · Rekor: " + A.fmt(R.best) : "");
  }
  $("rEmo").textContent = emo; $("rTitle").textContent = title; $("rSub").textContent = sub;
  $("rScore").textContent = isStage ? g.correct + "/" + g.total : A.fmt(g.score);
  $("rScore").classList.toggle("hide", mode === "notebook");
  const stars = $("rStars"); stars.innerHTML = ""; stars.classList.toggle("hide", !isStage);
  if(isStage) for(let i = 0; i < 3; i++){ const s = el("i", i < R.stars ? "on" : "", "⭐"); s.style.animationDelay = (0.2 + i * 0.25) + "s"; stars.appendChild(s); }
  $("rBadge").classList.toggle("show", !!R.rec);
  $("rGrid").textContent = mode === "daily" ? R.daily.marks.map(m => m === 1 ? "🟩" : m === 0 ? "🟥" : "⬜").join("") : "";
  $("rGrid").classList.toggle("hide", mode !== "daily");
  $("rRank").textContent = "";
  const rw = $("rRewards"); rw.innerHTML = "";
  if(R.session.xp) rw.appendChild(el("span", null, "+" + R.session.xp + " XP"));
  if(R.session.coins) rw.appendChild(el("span", null, "+" + R.session.coins + " 🪙"));
  const done = P.goalDoneToday(); rw.appendChild(el("span", null, done ? "🔥 Hedef tamam" : "🎯 " + Math.min(P.todayXP(), A.settings.goal) + "/" + A.settings.goal + " XP"));
  $("rC").textContent = g.correct; $("rW").textContent = g.wrong; $("rS").textContent = g.bestStreak;
  const m = $("rMissed"); m.innerHTML = ""; m.appendChild(el("h4", null, "📕 Defterine eklenenler"));
  if(!g.missed.size) m.appendChild(el("div", "none", "Hiç yanlışın yok, tebrikler! 🎉"));
  g.missed.forEach((en, tr) => { const it = el("div", "it"); it.appendChild(el("span", null, tr)); it.appendChild(el("span", null, en)); it.addEventListener("click", () => A.speak(en)); m.appendChild(it); });
  // düğmeler
  const pb = $("rPrimary");
  if(isStage){
    const st = C.getStages(g.level), nxt = st[g.stage.i + 1];
    if(R.passed && nxt){ pb.textContent = "Sonraki bölüm ➜"; pb.onclick = () => A.startStage(g.level, g.stage.i + 1); }
    else if(R.passed){ pb.textContent = "Haritaya dön 🗺️"; pb.onclick = () => A.show("map"); }
    else { pb.textContent = "Tekrar dene"; pb.onclick = () => A.Q.start({mode, stage:g.stage, level:g.level}); }
  }else if(mode === "daily"){ pb.textContent = "Sonucu paylaş 📤"; pb.onclick = () => A.Share.daily(R.daily); }
  else if(mode === "notebook"){ pb.textContent = P.nbCount() ? "Devam et 📕" : "Ana sayfa"; pb.onclick = () => P.nbCount() ? A.Q.start({mode}) : A.show("home"); }
  else if(mode === "speak"){ pb.textContent = "Tekrar oyna"; pb.onclick = () => A.Speak.start(); }
  else { pb.textContent = "Tekrar oyna"; pb.onclick = () => A.Q.start({mode, level:g.level}); }
  $("rHome").textContent = isStage ? "Haritaya dön" : "Ana sayfa";
  $("rHome").onclick = () => A.show(isStage ? "map" : "home");
  $("rShare").classList.toggle("hide", mode === "notebook");
  A.show("result", isStage ? "map" : "home");
  $("result").scrollTop = 0;
  if(R.rec || (isStage && R.passed)) setTimeout(() => { A.sfx.combo(); for(let i = 0; i < 3; i++) setTimeout(() => A.burst($("rScore"), 26), i * 250); }, 300);
};
$("rShare").addEventListener("click", () => { if(lastR) A.Share.card(lastR); });

/* ================= SEKME ÇUBUĞU ve GERİ TUŞU ================= */
$("tabbar").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; A.vibrate(6); A.show(b.dataset.t); });
document.querySelectorAll("[data-back]").forEach(b => b.addEventListener("click", () => A.back()));
window.handleBack = function(){
  if($("dlg").classList.contains("on")){ A.closeDialog(); return true; }
  if($("sheet").classList.contains("on")){ A.closeSheet(); return true; }
  if($("qsheet").classList.contains("on")){ A.closeQuests(); return true; }
  if(A.current === "game"){ A.Q.quit(); return true; }
  if(A.current === "duel"){ A.Duel.askQuit(); return true; }
  if(A.current === "speak"){ A.Speak.quit(); return true; }
  if(A.current === "place"){ A.Place.quit(); return true; }
  return A.back();
};
$("sheet").addEventListener("click", e => { if(e.target.id === "sheet") A.closeSheet(); });

/* ================= AÇILIŞ ================= */
A.init = () => {
  P.checkStreak();
  P.syncNative();
  A.show("home");
  if(!store.get("welcomed", false)){
    store.set("welcomed", true);
    setTimeout(() => A.dialog({emo:"🎯", title:"Dilbaz'a hoş geldin!", text:"Hoş geldin hediyesi: 100 🪙, 2 ✂️ 50:50, 2 ❄️ süre dondur, 1 🛡️ kalkan ve 1 🧊 seri dondurucu! Önce 2 dakikalık testle seviyeni bulalım mı?",
      buttons:[{label:"🧭 Seviyemi bul (2 dk)", cls:"green", fn:() => { setTimeout(() => A.Place.start(true), 200); }},
               {label:"A1'den başla", cls:"ghost", fn:() => { setTimeout(() => A.editNick(), 250); }}]}), 400);
  }
};
})();
