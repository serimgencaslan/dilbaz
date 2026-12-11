# Dilbaz'ı Google Play'de yayınlama rehberi

Uygulamanın teknik hazırlığı tamam: Android 16 (API 36) hedefleniyor, imzalı AAB derlemesi hazır,
gizlilik politikası, mağaza metinleri ve görseller `magaza/` klasöründe. Senin yapacakların aşağıda.

**Toplam süre:** Kişisel hesapta yaklaşık 3 hafta. Bunun 14 günü zorunlu kapalı test.

---

## 1. Google Play geliştirici hesabını aç

1. https://play.google.com/console adresine Google hesabınla gir.
2. Hesap türü: **Kişisel** (şirketin yoksa bu).
3. Tek seferlik kayıt ücretini öde (25 USD, ödeme ekranında kontrol et).
4. Kimlik doğrulama, telefon doğrulama ve Android telefonla doğrulama adımlarını tamamla. Onay birkaç gün sürebilir.

## 2. İmza anahtarını oluştur ve GitHub'a ekle

Play'e yüklenen her paket aynı "yükleme anahtarı" ile imzalanmalı. Bu anahtarı **bir kez** oluşturursun.

> ⚠️ Anahtar dosyasını (`.jks`) ve şifresini **kaybetme ve kimseyle paylaşma**. Bir bulut klasörüne ve bir USB belleğe yedekle. Bu dosyayı repoya koyma (repo herkese açık).

### 2a. Anahtarı oluştur

**Android Studio ile (en kolayı):**
1. Android Studio'da bu projeyi aç.
2. Build → Generate Signed App Bundle or APK → Android App Bundle → Next.
3. "Create new…" düğmesine bas:
   - Key store path: örn. `Belgeler/dilbaz-upload.jks`
   - Password: güçlü bir şifre (not al)
   - Alias: `dilbaz`
   - Key password: aynı şifreyi kullanabilirsin
   - Validity: 25 yıl veya daha fazla
   - First and Last Name: adın soyadın
4. OK. Sihirbazın geri kalanını kapatabilirsin; dosya oluştu.

**Komut satırıyla (Java kuruluysa):**
```
keytool -genkeypair -v -keystore dilbaz-upload.jks -alias dilbaz -keyalg RSA -keysize 2048 -validity 10000
```

### 2b. Anahtarı GitHub Secrets'a ekle

Böylece GitHub her seferinde imzalı paketi kendisi üretir.

1. Anahtar dosyasını metne (base64) çevir.
   - **Windows (PowerShell):**
     ```
     [Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\yol\dilbaz-upload.jks")) | Set-Clipboard
     ```
     Metin panoya kopyalanır.
   - **Mac:** `base64 -i dilbaz-upload.jks | pbcopy`
2. GitHub → bu repo → **Settings → Secrets and variables → Actions → New repository secret**.
   Şu 4 gizli değeri ekle:

| Name | Value |
|---|---|
| `DILBAZ_KEYSTORE_BASE64` | Panodaki uzun metin |
| `DILBAZ_KEYSTORE_PASSWORD` | Anahtar deposu şifresi |
| `DILBAZ_KEY_ALIAS` | `dilbaz` |
| `DILBAZ_KEY_PASSWORD` | Anahtar şifresi |

3. **Actions** sekmesi → "Derle" → **Run workflow**.
   Bitince en altta **Dilbaz-play-store-aab** çıkar. İndir; içindeki `app-release.aab` Play'e yüklenecek dosya.

## 3. Gizlilik politikası sayfasını yayınla

Repodaki `docs/` klasörü GitHub Pages ile yayınlanır:

1. GitHub → repo → **Settings → Pages**.
2. Source: **Deploy from a branch**, Branch: **main**, Folder: **/docs** → Save.
3. 1-2 dakika sonra şu adres açılmalı: https://serimgencaslan.github.io/dilbaz/gizlilik.html

## 4. Play Console'da uygulamayı oluştur

1. **Uygulama oluştur**:
   - Ad: `Dilbaz: İngilizce Kelime Oyunu`
   - Varsayılan dil: Türkçe
   - Uygulama mı oyun mu: Oyun
   - Ücretli mi: Ücretsiz
2. **Mağaza girişi** (Büyüme → Mağaza varlığı → Ana mağaza girişi):
   Metinler [magaza/play-store-metinleri.md](magaza/play-store-metinleri.md) dosyasında.
   Görseller `magaza/` klasöründe:
   - `ikon-512.png`
   - `tanitim-1024x500.png`
   - `ekran-1.png` … `ekran-6.png`
3. **Uygulama içeriği** (Politika → Uygulama içeriği): Gizlilik politikası, reklamlar, içerik derecelendirmesi, hedef kitle ve veri güvenliği formlarının cevapları yine aynı dosyada.
4. **Play Uygulama İmzalama**: İlk yüklemede "Google tarafından oluşturulan anahtarı kullan" seçeneği varsayılan. Böyle bırak; senin anahtarın sadece yükleme anahtarı olur.

## 5. Kapalı test: 12 kişi, 14 gün (kişisel hesaplarda zorunlu)

1. Test ve yayınlama → Test → **Kapalı test** → Yeni kanal oluştur (veya "Alpha"yı kullan).
2. **Test kullanıcıları**: Bir e-posta listesi oluştur, **en az 14-15 kişinin** Play Store'da kullandığı Gmail adresini ekle (biri çıkarsa 12'nin altına düşme).
3. **Yeni sürüm oluştur** → `app-release.aab` yükle → Sürüm notu: "İlk test sürümü" → İncelemeye gönder.
4. Onaylanınca (genelde birkaç saat-birkaç gün) **katılım linkini** test kullanıcılarına gönder. Davet metni `magaza/play-store-metinleri.md` dosyasının sonunda.
5. Dikkat edilecekler:
   - Herkes linke **listeye eklenen Gmail hesabıyla** girmeli ve "Test kullanıcısı ol"a basmalı.
   - 14 gün boyunca kimse uygulamayı silmesin, arada açıp oynasınlar.
   - Bu sürede çok sık yeni sürüm yükleme. Kritik bir hata olursa düzeltip yükleyebilirsin.
6. Kontrol Paneli'nde "Kapalı test: 12 test kullanıcısı, 14 gün" sayacını takip et.

## 6. Üretime (herkese açık yayına) başvur

1. 14 gün dolunca Kontrol Paneli → **Üretim erişimi için başvur**.
2. Sorulara kısa ve dürüst cevap ver: kaç kişi test etti, hangi geri bildirimleri aldın, neyi düzelttin.
3. Onay gelince: Test ve yayınlama → **Üretim** → Yeni sürüm → aynı (ya da yeni) AAB → Ülkeler: Türkiye (ve istediğin diğerleri) → İncelemeye gönder.

## Sonraki güncellemeler

1. `app/build.gradle` dosyasında `versionCode` değerini 1 artır (2, 3, 4…), `versionName` değerini güncelle (1.1 gibi).
2. Push et. Actions yeni AAB'yi üretir.
3. Play Console → Üretim → Yeni sürüm → AAB'yi yükle.

## İsteğe bağlı: çevrimiçi lig ve sıralamalar

Varsayılan olarak lig ve sıralama ekranları "çok yakında" der; oyunun geri kalanı tamamen çalışır.
Açmak için [FIREBASE_KURULUM.md](FIREBASE_KURULUM.md) adımlarını uygula.
Açarsan Play Console'daki **veri güvenliği formunu** da güncelle (cevaplar mağaza dosyasında).
