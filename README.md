# Dilbaz

**Türkçe ⇄ İngilizce kelime oyunu (Android).** A1'den C2'ye 3.563 kelime, 9 oyun modu, macera haritası,
günlük seri, ligler, rozetler, arkadaşa meydan okuma ve aynı telefonda düello.

<p>
<img src="magaza/ekran-1.png" width="180"> <img src="magaza/ekran-3.png" width="180"> <img src="magaza/ekran-4.png" width="180">
</p>

- 📲 **Google Play'de yayınlamak için:** [YAYIN.md](YAYIN.md) (adım adım)
- 🛍️ **Mağaza metinleri ve form cevapları:** [magaza/play-store-metinleri.md](magaza/play-store-metinleri.md)
- 🔒 **Gizlilik politikası:** https://serimgencaslan.github.io/dilbaz/gizlilik.html
- 🏆 **Çevrimiçi sıralamalar (isteğe bağlı):** [FIREBASE_KURULUM.md](FIREBASE_KURULUM.md)

## Telefona deneme sürümü kurmak

1. GitHub'da bu reponun **Actions** sekmesini aç. Her push'ta "Derle" iş akışı kendiliğinden çalışır (~4 dk).
2. Son çalışmaya tıkla, en alttaki **Dilbaz-deneme-apk** dosyasını indir.
3. Zip'in içindeki `app-debug.apk` dosyasını telefona at ve kur (bilinmeyen kaynaklara izin vermen gerekir).

Android Studio ile: File → Open → bu klasör → yeşil ▶ Run.

## Teknik bilgiler

- Hedef: Android 16 (API 36), en düşük: Android 8 (API 26). Ek kütüphane yok.
- Android 15+ kenardan kenara ekran ve Android 16 geri hareketi destekleniyor.
- Paket adı: `com.serimgencaslan.dilbaz` (Play'de yayınlandıktan sonra değiştirilemez).
- Sürüm numarası: `app/build.gradle` → `versionCode` (her yüklemede 1 artır) ve `versionName`.

## Uygulamada neler var?

**Alt menü:** 🏠 Ana Sayfa · 🗺️ Harita · 🏆 Lig · 📕 Defter · 👤 Profil

| Özellik | Nerede | Nasıl çalışır |
|---|---|---|
| 🧭 Seviye testi | İlk açılış / Ayarlar | A1'den C2'ye kademeli 2 dakikalık test; seviyeni ve tahmini kelime bilgini bulur, oyunu o seviyeden başlatır. |
| 🎯 Günlük görevler | Ana sayfa → Günlük hedef kartı | Her gün 3 görev (kolay/orta/zor) → altın. 3'ü de bitince 🔑 anahtar. |
| 🎁 Haftalık sandık | Ana sayfa → Günlük hedef kartı | 3, 5 ve 7 anahtarda sandık açılır; büyük sandıktan nadir avatar çıkar. |
| 🔀 Soru yönü | Ana sayfa (2. adım) | TR → EN, EN → TR ya da Karışık. Rekorlar, sıralamalar, meydan okuma ve düello yöne göre ayrıdır. |
| 🎨 Görünüm | Ayarlar → Görünüm | Açık (varsayılan), Koyu ya da Oto (telefonun temasını izler). Durum çubuğu da temaya uyar. |
| ⚔️ Arkadaşa meydan okuma | Ana sayfa | 10 soruyu çöz, kodu WhatsApp'tan gönder; arkadaşın aynı soruları çözer, sonuçlar yan yana karşılaştırılır. Sunucu gerekmez. |
| 🔥 Günlük seri | Ana sayfa üstü | Her gün hedef XP'yi (ayarlardan 30/50/100) topla, seri uzasın. Kaçırırsan 🧊 seri dondurucu kendiliğinden korur. |
| 🔔 Hatırlatma | Ayarlar | Hedefi tamamlamadığın günlerde seçtiğin saatte (18/20/22) bildirim gelir. |
| 📅 Günün 10 sorusu | Ana sayfa | Her gün herkese aynı 10 soru (A1→C2). Tek hak, sonuç 🟩🟥 karelerle paylaşılır. |
| 🎉 Tema haftası | Ana sayfa | 12 tema (Seyahat, Yemek, Spor…) her hafta değişir. 15 soru, haftalık sıralama. |
| 🗺️ Macera haritası | Harita sekmesi | Her seviye 10'ar kelimelik bölümler; her 4 bölümde bir 🐉 boss (15 soru, 3 can). Yıldız topla, bölge aç. |
| ✂️❄️🛡️ Jokerler | Oyun ekranı | 50:50, süre dondur, kalkan (yanlışı affeder). Dükkandan altınla alınır. |
| 🪙 Altın ve 🛒 Dükkan | Profil / ana sayfadaki altın | Doğru cevap, hedef, bölüm, rozet, seviye atlama ile altın kazanılır. |
| ⭐ Seviye ve 🏅 26 rozet | Profil | Her doğru cevap XP verir; rozetlere dokununca ilerleme görünür. |
| 📕 Hata defteri | Defter sekmesi | Yanlış bilinen kelimeler toplanır; 3 kez üst üste doğru bilince defterden çıkar. |
| 🎧 Dinleme modu | Ana sayfa | Kelime sadece sesli okunur, Türkçesini seç. |
| 🎙️ Konuşma modu | Ana sayfa | Türkçe kelimeyi gör, İngilizcesini söyle; telefon (Google ses tanıma) kontrol eder. |
| 🏅 Haftalık ligler | Lig sekmesi | Bronz → Gümüş → Altın → Elmas. Haftalık XP yarışı, ilk 5 terfi eder. *(Firebase gerekir)* |
| 🏆 Sıralamalar | Lig sekmesi → Sıralamalar | Mod ve seviyeye göre herkesle yarış. *(Firebase gerekir)* |
| 📸 Paylaşım kartı | Her sonuç ekranı | Instagram story boyutunda sonuç görseli; WhatsApp/Instagram'a tek dokunuşla. |
| ⚔️ Düello | Ana sayfa | 2 kişi tek telefon, bölünmüş ekran. |

## Çevrimiçi lig ve sıralamalar
`FIREBASE_KURULUM.md` dosyasındaki adımları bir kez uygula (ücretsiz, ~10 dk) ve
`firestore.rules` dosyasını Firebase'e yapıştır. Ayarlanmazsa oyunun geri kalanı aynen çalışır;
lig ve sıralama ekranları sadece kendi rekorlarını gösterir.

## Kod yapısı (`app/src/main/assets/www/`)
- `index.html` ekranlar · `app.css` görünüm
- `js/core.js` veri, kayıt, ses, gezinme · `js/progress.js` XP, altın, seri, rozet, defter
- `js/content.js` temalar, harita, günlük sorular · `js/quiz.js` oyun motoru
- `js/screens.js` ekranlar · `js/speak.js` konuşma · `js/duel.js` düello
- `js/share.js` paylaşım kartı · `js/online.js` Firebase, lig, sıralama
- `js/quests.js` görevler ve sandık · `js/placement.js` seviye testi · `js/challenge.js` meydan okuma
- `fonts/` gömülü Fredoka ve Nunito yazı tipleri (SIL Open Font License)
- `words*.js` kelimeler. Yeni kelime: words7.js sonuna `addWords("B1", \`türkçe|english\`);`

## Android tarafı (`app/src/main/java/...`)
- `MainActivity` uygulamayı açar; telefon özelliklerini (ses, titreşim, paylaşım, ses tanıma,
  bildirim izni) oyuna bağlar.
- `ReminderReceiver` günlük hatırlatma bildirimi (telefon yeniden başlasa da kurulur).
- `ShareProvider` paylaşım görselini Instagram/WhatsApp'a verir. Ek kütüphane gerekmez.

## Yayın paketi (AAB)

İmza anahtarı GitHub Secrets'a eklendiğinde "Derle" iş akışı Play Store'a yüklenecek **Dilbaz-play-store-aab**
dosyasını da üretir. Kurulum: [YAYIN.md](YAYIN.md), 2. adım.
