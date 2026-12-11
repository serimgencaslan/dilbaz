/* Paylaşım: story boyutunda sonuç kartı ve günlük meydan okuma metni */
(function(){
"use strict";
const A = window.A, P = A.P, C = A.C;
const Sh = A.Share = {};
const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';

function rr(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function grad(c, x0, x1){ const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, "#7c5cff"); g.addColorStop(1, "#22d3ee"); return g; }
function text(c, s, x, y, size, weight, color, align){ c.font = (weight || 800) + " " + size + "px " + FONT; c.fillStyle = color || "#f4f6ff"; c.textAlign = align || "center"; c.textBaseline = "middle"; c.fillText(s, x, y); }

Sh.draw = R => {
  const W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"), g = R.g, mode = R.mode, cfg = A.MODES[mode];
  // zemin
  c.fillStyle = "#0b0f2a"; c.fillRect(0, 0, W, H);
  [[150, 260, 700, "124,92,255", .55], [980, 700, 620, "34,211,238", .35], [520, 1900, 800, "236,72,153", .3]].forEach(([x, y, r, col, a]) => {
    const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(1, `rgba(${col},0)`); c.fillStyle = rg; c.fillRect(0, 0, W, H);
  });
  // logo
  const lg = c.createLinearGradient(470, 150, 610, 290); lg.addColorStop(0, "#7c5cff"); lg.addColorStop(1, "#22d3ee");
  rr(c, 470, 150, 140, 140, 42); c.fillStyle = lg; c.fill();
  text(c, "🎯", 540, 222, 80);
  c.font = "800 72px " + FONT; const t1 = "Kelime ", t2 = "Avcısı", w1 = c.measureText(t1).width, w2 = c.measureText(t2).width, x0 = 540 - (w1 + w2) / 2;
  text(c, t1, x0, 370, 72, 800, "#f4f6ff", "left");
  c.fillStyle = grad(c, x0 + w1, x0 + w1 + w2); c.textAlign = "left"; c.fillText(t2, x0 + w1, 370);
  // mod etiketi
  const lvl = mode === "mixed" ? "A1–C2" : mode === "theme" ? C.themeNow().name : mode === "daily" ? "Günlük #" + C.dailyNo() : g.level;
  const label = (cfg ? cfg.icon + " " + (mode === "stage" ? "Bölüm " + (g.stage.i + 1) : cfg.name) : "") + (mode === "daily" ? "" : " · " + lvl) + (["survival","endless","mixed","theme"].includes(mode) && g.dir ? " · " + A.DIRS[g.dir] : "");
  c.font = "700 40px " + FONT; const lw = c.measureText(label).width + 70;
  rr(c, 540 - lw / 2, 450, lw, 84, 42); c.fillStyle = "rgba(255,255,255,.1)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.2)"; c.lineWidth = 2; c.stroke();
  text(c, label, 540, 493, 40, 700, "#dfe3ff");
  // büyük skor
  let big = A.fmt(g.score), y = 720;
  if(mode === "stage" || mode === "boss") big = g.correct + "/" + g.total;
  if(mode === "daily") big = g.correct + "/10";
  c.font = "900 230px " + FONT; const bw = c.measureText(big).width;
  c.fillStyle = grad(c, 540 - bw / 2, 540 + bw / 2); c.textAlign = "center"; c.fillText(big, 540, y);
  text(c, mode === "daily" || mode === "stage" || mode === "boss" ? "doğru" : "puan", 540, y + 140, 46, 700, "#a4abd6");
  y += 230;
  if(R.rec){ const tw = 470; rr(c, 540 - tw / 2, y - 45, tw, 90, 45); const gg = c.createLinearGradient(305, 0, 775, 0); gg.addColorStop(0, "#f97316"); gg.addColorStop(1, "#fbbf24"); c.fillStyle = gg; c.fill(); text(c, "🏆 YENİ REKOR!", 540, y + 2, 44, 900, "#1a1000"); y += 120; }
  if(R.stars != null){ text(c, "⭐".repeat(R.stars) + "☆".repeat(3 - R.stars), 540, y, 90, 400, "#fbbf24"); y += 120; }
  if(mode === "daily"){ text(c, R.daily.marks.map(m => m === 1 ? "🟩" : m === 0 ? "🟥" : "⬜").join(""), 540, y, 70, 400); y += 120; }
  // istatistikler
  const total = g.correct + g.wrong, acc = total ? Math.round(g.correct * 100 / total) : 0;
  const stats = [[g.correct, "doğru"], [g.bestStreak, "en iyi seri"], ["%" + acc, "isabet"]];
  stats.forEach(([v, l], i) => {
    const x = 90 + i * 310; rr(c, x, y, 280, 200, 36); c.fillStyle = "rgba(255,255,255,.07)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.14)"; c.stroke();
    text(c, String(v), x + 140, y + 85, 80, 900); text(c, l, x + 140, y + 155, 34, 700, "#a4abd6");
  });
  y += 290;
  const lines = [];
  if(R.rankText) lines.push(R.rankText);
  const s = P.streakAlive(); if(s > 0) lines.push("🔥 " + s + " günlük seri");
  lines.push("⭐ Seviye " + P.levelInfo().level + "  ·  📚 " + A.fmt(P.learned.size) + " kelime");
  lines.forEach((l, i) => text(c, l, 540, y + i * 76, 44, 700, i === 0 && R.rankText ? "#22d3ee" : "#dfe3ff"));
  // alt kısım
  text(c, "Beni geçebilir misin? 😏", 540, 1700, 58, 900);
  text(c, (P.nick() ? P.nick() + " · " : "") + "Dilbaz · Türkçe ⇄ İngilizce", 540, 1790, 34, 700, "#a4abd6");
  return cv;
};

Sh.shareCanvas = async (cv, msg) => {
  const url = cv.toDataURL("image/png");
  try{ if(A.Native && A.Native.shareImage){ A.Native.shareImage(url.split(",")[1], msg); return; } }catch(e){}
  try{
    const blob = await new Promise(r => cv.toBlob(r, "image/png"));
    const file = new File([blob], "kelime-avcisi.png", {type:"image/png"});
    if(navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], text:msg}); return; }
  }catch(e){ if(e && e.name === "AbortError") return; }
  A.dialog({title:"Görseli kaydet", text:"Görsele basılı tutup kaydedebilir ve hikâyende paylaşabilirsin.", img:url, buttons:[{label:"Kapat", cls:"ghost"}]});
};
Sh.card = R => {
  const cv = Sh.draw(R);
  const msg = R.mode === "daily" ? C.dailyText(R.daily) : "Dilbaz'da " + (R.mode === "stage" || R.mode === "boss" ? R.g.correct + "/" + R.g.total + " yaptım" : A.fmt(R.g.score) + " puan yaptım") + "! Beni geçebilir misin? 🎯";
  Sh.shareCanvas(cv, msg);
};
Sh.daily = res => {
  const txt = C.dailyText(res);
  const pre = A.el("div", "emojigrid", res.marks.map(m => m === 1 ? "🟩" : m === 0 ? "🟥" : "⬜").join(""));
  A.dialog({emo:"📅", title:"Günlük #" + C.dailyNo() + " · " + res.correct + "/10", node:pre, text:"Sonucunu arkadaşlarına gönder, onlar kaç yapacak?",
    buttons:[{label:"📤 Metin olarak paylaş", fn:() => { A.shareText(txt); }},
             {label:"📸 Görsel olarak paylaş", cls:"gold", fn:() => { Sh.card({mode:"daily", daily:res, g:{correct:res.correct, wrong:10 - res.correct, bestStreak:0, score:res.score, level:""}}); }},
             {label:"Kapat", cls:"ghost"}]});
};
})();
