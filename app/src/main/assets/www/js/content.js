/* İçerik: haftalık temalar, macera haritası, günlük meydan okuma */
(function(){
"use strict";
const A = window.A;
const C = A.C = {};

/* ---------- haftalık temalar (her hafta sıradaki tema) ---------- */
C.THEMES = [
  {id:"travel", e:"✈️", name:"Seyahat", c:"#22d3ee", words:"havaalanı|uçak|bilet|pasaport|vize|bavul|bagaj|el bagajı|otel|rezervasyon|resepsiyon|tek kişilik oda|çift kişilik oda|harita|pusula|tur|rehberli tur|hediyelik eşya|turist|yolcu|uçuş|kalkış|varış|gecikme|gümrük|sınır|konaklama|manzara|gezi|yolculuk|tren|istasyon|peron|gişe|tarife|gidiş-dönüş bilet|tek yön bilet|taksi|metro|plaj|ada|seyahat etmek|rezervasyon yapmak|bavul hazırlamak|kaybolmak|varmak|ayrılmak|büyükelçilik|konsolosluk|döviz"},
  {id:"food", e:"🍝", name:"Yemek & Mutfak", c:"#f97316", words:"ekmek|peynir|yumurta|süt|bal|reçel|zeytin|tereyağı|kahvaltı|öğle yemeği|akşam yemeği|çorba|salata|makarna|pirinç|et|tavuk|balık|köfte|sucuk|dana eti|kıyma|somon|karides|mercimek|nohut|soğan|sarımsak|biber|domates|patates|havuç|limon|çilek|üzüm|karpuz|tencere|tava|fırın|bıçak|kaşık|çatal|tabak|bardak|fincan|pişirmek|kızartmak|kaynatmak|doğramak|soymak|tatmak|karıştırmak|lezzetli|acılı|tuzlu|ekşi|tatlı|taze|bayat|çiğ|pişmiş"},
  {id:"sport", e:"⚽", name:"Spor", c:"#22c55e", words:"futbol|futbolcu|takım|maç|hakem|antrenör|kupa|madalya|puan|skor|kazanan|yarışma|stadyum|spor salonu|yüzme|koşu|dağcılık|satranç|top|sporcu|rakip|rekabet|kazanmak|kaybetmek|yenmek|yenilmek|gol atmak|antrenman yapmak|koşmak|yüzmek|atlamak|tırmanmak|atmak|yakalamak|tekmelemek|bisiklet sürmek|kayak yapmak|egzersiz yapmak|güçlü|hızlı|yorgun|kas|ter|terlemek|nefes almak|hayran"},
  {id:"nature", e:"🌿", name:"Doğa", c:"#16a34a", words:"ağaç|çiçek|orman|dağ|nehir|göl|deniz|okyanus|ada|çöl|mağara|şelale|tepe|vadi|uçurum|kıyı|dere|kaya|kum|toprak|taş|yaprak|dal|kök|tohum|çimen|çalı|çam|meşe|gül|papatya|lale|gökyüzü|bulut|güneş|ay|yıldız|gökkuşağı|yağmur|kar|rüzgar|fırtına|sis|buz|şimşek|gök gürültüsü|deprem|sel|yanardağ|doğa|tür|çayır"},
  {id:"work", e:"💼", name:"İş Hayatı", c:"#7c5cff", words:"iş|ofis|şirket|patron|müdür|çalışan|işveren|meslektaş|maaş|prim|toplantı|toplantı odası|gündem|sunum|rapor|son tarih|görev|vardiya|iş yeri|iş ilanı|iş görüşmesi|özgeçmiş|başvuru|terfi|istifa|emeklilik|sözleşme|müşteri|ürün|hizmet|satış|pazarlama|bütçe|kazanç|maliyet|yatırım|insan kaynakları|geri bildirim|değerlendirme|çalışmak|yönetmek|işe almak|kovmak|istifa etmek|emekli olmak|para kazanmak|imzalamak|başvurmak|meşgul|çalışkan|sorumlu|deneyimli"},
  {id:"tech", e:"💻", name:"Teknoloji", c:"#0ea5e9", words:"bilgisayar|telefon|cep telefonu|akıllı telefon|dizüstü bilgisayar|ekran|klavye|fare|yazıcı|kulaklık|hoparlör|şarj aleti|pil|kablo|şifre|kullanıcı adı|hesap|e-posta|web sitesi|uygulama|dosya|klasör|ek|tarayıcı|arama motoru|sosyal medya|takipçi|bildirim|ayarlar|güncelleme|yazılım|donanım|işlemci|depolama|ekran görüntüsü|ağ|bağlantı|kablosuz|yapay zeka|uydu|robot|veri|veri tabanı|sunucu|virüs|bilgisayar korsanı|yüklemek|indirmek|silmek|kaydetmek|güncellemek|tıklamak|kaydırmak|yazdırmak|taramak|şarj etmek|bağlanmak|yedeklemek|abone olmak"},
  {id:"health", e:"🩺", name:"Sağlık", c:"#ef4444", words:"doktor|hemşire|hastane|eczane|ilaç|hap|şurup|ağrı|baş ağrısı|diş ağrısı|boğaz ağrısı|öksürük|grip|alerji|ateşi olmak|yara|bandaj|ambulans|randevu|reçete|muayene|kan testi|röntgen|acil servis|tansiyon|kalp krizi|sağlık|hastalık|hasta|sağlıklı|yorgun|uyku|diyet|kalori|vitamin|kas|kemik|kan|kalp|mide|akciğer|beyin|deri|tedavi|ameliyat|aşı|iyileşmek|kusmak|öksürmek|kanamak|yaralanmak|dinlenmek|nabız"},
  {id:"feelings", e:"💛", name:"Duygular", c:"#fbbf24", words:"mutlu|üzgün|kızgın|korkmuş|şaşırmış|heyecanlı|endişeli|sakin|utangaç|yalnız|gururlu|kıskanç|sabırsız|meraklı|şaşkın|rahatlamış|utanmış|minnettar|memnun|gergin|neşeli|umutlu|umutsuz|çaresiz|huzursuz|kırgın|sevgi|nefret|korku|öfke|umut|güven|mutluluk|üzüntü|sevinç|heyecan|endişe|özlem|pişmanlık|utanç|kıskançlık|yalnızlık|gülmek|ağlamak|gülümsemek|sarılmak|öpmek|özlemek|endişelenmek|korkmak|üzülmek|sinirlenmek|sakinleşmek"},
  {id:"home", e:"🏠", name:"Ev & Eşyalar", c:"#ec4899", words:"ev|oda|mutfak|banyo|yatak odası|salon|balkon|bahçe|garaj|kapı|pencere|duvar|çatı|tavan|kat|merdiven|asansör|masa|sandalye|yatak|kanepe|koltuk|dolap|raf|lamba|ayna|halı|perde|yastık|battaniye|yorgan|çarşaf|havlu|sabun|şampuan|diş fırçası|buzdolabı|bulaşık makinesi|çamaşır makinesi|elektrik süpürgesi|ütü|su ısıtıcısı|anahtar|kilit|zil|çöp kutusu|ev işi|bulaşık|çamaşır|toz|temizlemek|yıkamak|ütülemek|katlamak|kira|ev sahibi|komşu|mobilya"},
  {id:"animals", e:"🐾", name:"Hayvanlar", c:"#a3e635", words:"kedi|köpek|at|inek|koyun|keçi|domuz|tavuk|ördek|kaz|hindi|horoz|tavşan|fare|aslan|kaplan|ayı|kurt|tilki|maymun|fil|zürafa|deve|geyik|sincap|kirpi|yılan|kaplumbağa|timsah|kurbağa|kertenkele|kartal|baykuş|papağan|penguen|serçe|leylek|kuğu|balık|köpekbalığı|balina|yunus|ahtapot|yengeç|deniz anası|arı|karınca|kelebek|örümcek|sinek|sivrisinek|böcek|kuzu|civciv|kedi yavrusu|köpek yavrusu|su aygırı|gergedan"},
  {id:"city", e:"🏙️", name:"Şehir Hayatı", c:"#94a3b8", words:"şehir|kasaba|köy|mahalle|sokak|yol|köprü|tünel|kavşak|trafik ışığı|kaldırım|yaya|yaya geçidi|otobüs|durak|metro|taksi|otopark|benzin istasyonu|banka|postane|polis karakolu|hastane|okul|kütüphane|müze|sinema|tiyatro|park|restoran|kafe|süpermarket|pazar yeri|alışveriş merkezi|dükkan|fırıncı|kasap|manav|kitapçı|eczane|bina|apartman dairesi|belediye|belediye başkanı|toplu taşıma|kalabalık|gürültülü|trafik cezası|park etmek|karşıya geçmek"},
  {id:"school", e:"🎓", name:"Okul & Eğitim", c:"#8b5cf6", words:"okul|öğretmen|öğrenci|sınıf|ders|ev ödevi|ödev|sınav|not|karne|kitap|defter|kalem|kurşun kalem|silgi|cetvel|sözlük|sırt çantası|yazı tahtası|teneffüs|matematik|coğrafya|tarih|bilim|sanat|müzik|beden eğitimi|lise|ilkokul|ortaokul|anaokulu|üniversite|lisans|yüksek lisans|doktora|burs|mezuniyet|mezun|ders kitabı|konu|sunum|özet|paragraf|okul müdürü|öğrenmek|öğretmek|ders çalışmak|ezberlemek|not almak|sınava girmek|mezun olmak|kopya çekmek|başarısız olmak|cevap vermek|sormak"}
];
C.THEMES.forEach(t => { t.list = t.words.split("|").map(s => A.BY_TR[s]).filter(Boolean); });
C.themeNow = () => C.THEMES[A.weekNum() % C.THEMES.length];

/* ---------- macera haritası ---------- */
// Her seviye: 4 normal bölüm (10'ar kelime) + 1 boss (önceki 4 bölüm, 15 soru, 3 can)
C.stages = code => {
  const ws = A.BY_LEVEL[code], out = [];
  let chunk = [], normals = [];
  for(let i = 0; i < ws.length; i += 10){
    const words = ws.slice(i, i + 10);
    if(words.length < 5 && out.length){   // küçük kalan parça son bölüme eklenir
      const last = [...out].reverse().find(s => !s.boss); last.words = last.words.concat(words); continue;
    }
    const st = {boss:false, words}; out.push(st); normals.push(st);
    if(normals.length === 4){ out.push({boss:true, words:normals.flatMap(s => s.words)}); normals = []; }
  }
  if(normals.length >= 2) out.push({boss:true, words:normals.flatMap(s => s.words)});
  out.forEach((s, i) => { s.i = i; s.id = code + "_" + i; });
  return out;
};
C.stageCache = {};
C.getStages = code => C.stageCache[code] || (C.stageCache[code] = C.stages(code));
C.mapState = () => A.store.get("map", {});        // {"A1_0": stars}
C.setStars = (id, stars) => { const m = C.mapState(); if((m[id] || 0) < stars){ m[id] = stars; A.store.set("map", m); return true; } return false; };
C.isOpen = (code, i) => { if(i === 0) return true; const m = C.mapState(); return (m[code + "_" + (i - 1)] || 0) > 0; };
C.currentStage = code => { const st = C.getStages(code), m = C.mapState(); for(let i = 0; i < st.length; i++){ if(!m[st[i].id]) return i; } return st.length; };
C.REGIONS = ["Köy Yolu","Çiçekli Vadi","Fısıltı Ormanı","Kristal Göl","Rüzgârlı Tepe","Sisli Bataklık","Altın Çöl","Buzul Geçidi","Yanardağ Eteği","Gök Kalesi"];

/* ---------- günlük meydan okuma ---------- */
C.DAY0 = "2026-12-01";
C.dailyNo = () => A.dayDiff(C.DAY0, A.today()) + 1;
C.dailyQuestions = day => {
  const r = A.seeded(A.hash("kelime-avcisi:" + day));
  const plan = ["A1","A1","A2","A2","B1","B1","B2","B2","C1","C2"], used = new Set(), out = [];
  plan.forEach((code, i) => {
    let w; do { w = A.pick(A.BY_LEVEL[code], r); } while(used.has(w.id) || /\(/.test(w.en));
    used.add(w.id);
    out.push({w, ask: i % 2 === 0 ? (r() < .5 ? "tr" : "en") : (r() < .5 ? "en" : "tr"), opts:A.buildOptions(w, r)});
  });
  return out;
};
C.dailyDone = () => A.store.get("daily", {})[A.today()] || null;
C.saveDaily = res => { const d = A.store.get("daily", {}); d[A.today()] = res; A.store.set("daily", d); };
C.dailyText = res => {
  const grid = res.marks.map(m => m === 1 ? "🟩" : m === 0 ? "🟥" : "⬜").join("");
  const s = A.P.streakAlive();
  return "Dilbaz · Günlük #" + C.dailyNo() + "\n" + grid + "  " + res.correct + "/10" + (s > 1 ? "\n🔥 " + s + " günlük seri" : "") + "\nSen kaç yaparsın?";
};
})();
