# Çevrimiçi sıralamayı açmak (Firebase, ücretsiz)

Sıralamanın herkes için ortak olması için skorların bir sunucuda tutulması gerekiyor.
Bunun için Google'ın ücretsiz Firebase hizmeti kullanılıyor. Kurulum 5–10 dakika sürer,
sadece bir kez yapılır. Ücretsiz kota (günde 50.000 okuma, 20.000 yazma) binlerce
oyuncuya yeter.

## 1. Proje oluştur
1. https://console.firebase.google.com adresine Google hesabınla gir.
2. **Proje ekle** → isim: `kelime-avcisi` → Google Analytics'i kapatabilirsin → **Proje oluştur**.

## 2. Anonim girişi aç
Oyuncuların şifre girmeden, her telefonun kendi kimliğiyle skor göndermesi için:
1. Sol menü: **Build → Authentication → Get started**.
2. **Sign-in method** sekmesi → **Anonymous** → **Enable** → **Save**.

## 3. Veritabanını oluştur
1. Sol menü: **Build → Firestore Database → Create database**.
2. Konum olarak `eur3 (europe-west)` seç → **production mode** ile oluştur.
3. Üstteki **Rules (Kurallar)** sekmesine geç, oradaki her şeyi sil,
   bu projedeki `firestore.rules` dosyasının içeriğini yapıştır → **Publish**.
   (Bu kurallar herkesin sadece kendi skorunu yazmasına, skorun sadece yükselmesine
   ve saçma değerlerin reddedilmesine izin verir.)

## 4. Anahtarları uygulamaya yaz
1. Sol üstte ⚙️ → **Project settings**.
2. **General** sekmesinde **Project ID** ve **Web API Key** değerlerini kopyala.
   (Web API Key görünmüyorsa aynı sayfanın altından **</> Web uygulaması ekle** de,
   çıkan kodda `apiKey` ve `projectId` yazar.)
3. `app/src/main/assets/www/leaderboard-config.js` dosyasını aç ve doldur:

```js
window.LB_CONFIG = {
  apiKey: "AIzaSy....",
  projectId: "kelime-avcisi-xxxxx"
};
```

4. APK'yı yeniden derle. Bu kadar.

## Nasıl çalışıyor?
- **Haftalık ligler:** Bronz → Gümüş → Altın → Elmas. Oyuncular hafta boyunca kazandığı XP ile
  yarışır; yeni hafta başladığında ilk %20 (en fazla 5 kişi) bir üst lige çıkar, son %20 bir alt lige
  düşer (Bronz hariç). Koleksiyon adları: `lg_2026W49_0` gibi (hafta + lig numarası).
- **Sıralama tabloları:** Hayatta Kal, Sonsuz ve Dinleme (A1–C2 ayrı ayrı), Karışık Mod,
  her günün Günlük Meydan Okuması ve her haftanın Tema Haftası.
- Oyuncu ilk kez sıralamaya girerken bir takma ad seçer, sonra istediği zaman değiştirebilir.
- Rekor kırıldığında skor otomatik gönderilir, sonuç ekranında dünya sıralamasındaki yeri görünür.
- Firebase'de her tablo `lb_survival_A1`, `lb_mixed`, `lb_daily_2026-12-04` gibi bir koleksiyondur; istenmeyen
  bir ismi Firestore ekranından elle silebilirsin.

## Not: hile
Skorlar telefondan gönderildiği için çok kararlı biri sahte skor gönderebilir. Kurallar
mantıksız değerleri engeller ama %100 koruma için ileride sunucu tarafında doğrulama
(Cloud Functions) eklenebilir. Başlangıç için bu düzey yeterlidir.
