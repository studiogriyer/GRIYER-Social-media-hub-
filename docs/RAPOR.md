# Aylık rapor

Akış: **veri → hesap → taslak → ekip kontrolü → yayımlama → sunum / PDF.** Müşteri yalnız yayımlanan sabit kopyayı görür.

## Ekip her ay ne yapar?
Taslak ayın ilk günlerinde kendiliğinden hazırdır. Kalan iş birkaç dakika:
1. Pano "Rapor taslağı kontrol bekliyor" der. Marka → **Raporlar**. "Kontrol edin" notu varsa okuyun.
2. **Stüdyonun seçimi → İşleri seç:** etkileşimine bakmadan en çok üç iş ve tek cümle neden. Bu slaytta sayı görünmez; seçim yoksa slayt da yoktur.
3. **Yayımla.** Açılan pencerede WhatsApp'a gidecek kısa mesaj hazırdır. Sonraki düzenlemeler yeniden yayımlayana kadar müşteriye yansımaz.

İsteğe bağlı: slaydın başındaki ↑ ↓ / Düzenle / Gizle; **Eklenebilir slaytlar** (eğilim, içerik türleri, sütunlar, yayın günü, takipçiler, geçen ayın önerileri, ne öğrendik); **Önerileri plana ekle**; **Diğer** (konuşma notları, iç not, CSV, elle giriş, rapor ayarı, yeniden hesaplama). **Sunum**: ok tuşları, `f` tam ekran, Esc. **PDF**: her slayt bir sayfa.

## Sunumun akışı
Kapak → Ayın özeti (en çok üç sayı, tek grafik) → Görmekten harekete (erişim, profil ziyareti, link tıklaması) → Kim gördü (takip eden ve etmeyen, içerik türü) → Bu ay yayımlananlar → Öne çıkanlar (en çok kişiye ulaşan, en çok kaydedilip paylaşılan, en çok konuşulan) → Gönderi gönderi → Stüdyonun seçimi → Reklam (harcama, geri dönüş, birim maliyet) → Gelecek ay. Verisi olmayan slayt çıkmaz. Daha önce yayımlanmış raporlar eski hâliyle açılır; eski taslak "Yeniden hesapla" ile yeni düzene geçer.
- **Başlık:** ana ölçü %10'dan az oynadıysa ve başka bir ölçü en az iki katı oynadıysa o öne geçer; ters yöndeki değişim aynı cümlede söylenir. Önceki değeri 30'un altındaki ölçü başlığa çıkmaz.
- **Saklı slaytlar:** çözümleme slaytları hesaplanır ama ekip ekleyene kadar müşteriye gitmez.
- **Geçen ayın önerileri:** yalnız yayımlanmış raporun önerilerine bakar. Önce plana eklenen içeriğin yayımlanıp yayımlanmadığı, yoksa sayılabilen hedef (tür, sütun, konu adı) okunur. Metnini değiştirdiğiniz öneri yalnız plana eklendiyse izlenir.
- **Tipik içerik:** ortanca (medyan). Müşteriye bu adla ve kısa açıklamasıyla yazılır.
- **Zayıf ay:** iki ay ya da daha uzun süren düşüş “Eğilim”in başlığı olur. Özette tipik içeriğin değişimi ve içerik sayısı yan yana durur; aralarında neden kurulmaz.
- **Tekrar yok:** önceki ayın sayısı kartta yazıyorsa başlığın altında yinelenmez; tablodaki sayılar cümleye dökülmez; aynı şeyi isteyen iki öneriden biri kalır.
- **Takipçi çizgisi:** ölçek en az %8 açıktır; birkaç kişilik oynama büyük düşüş gibi görünmez.
- **Konuşma notu:** ekranda slaytlardan üretilir, hiçbir yere kaydedilmez.
- **Yazı boyu:** 1920 px sunumda etiket, künye ve dipnot 20–25 px, açıklama 25–29 px. Metin sığmazsa slayt ölçülerek küçülür.

## Veri kaynakları
| Yol | Ne gelir | Ne zaman |
|---|---|---|
| Instagram bağlantısı | Hesap, gönderi, hikâye, kitle | Kendiliğinden; "Yenile" ile de |
| Meta Business Suite CSV | Gönderi satırları ve genel bakış toplamları | Geçmiş ayları doldurmak, bağlantı yoksa |
| Elle giriş | Hesap toplamları | Eksik değer varsa. Elle girilenin üzerine diğerleri yazmaz |

Değeri olmayan alan "veri yok" kalır, sıfır sayılmaz. Tekil sayılar (erişim, etkileşen hesap) günlerden ya da gönderilerden toplanmaz.

## Kurulum
### 1. Şifreleme anahtarı (bir kez)
`npm run kur` bunu kendisi ekler; elle yalnız sürükle-bırak kurulumda gerekir. Worker secret'ı: `IG_SIFRE`, en az 24 karakter, rastgele. Örnek üretim: `openssl rand -base64 32`, sonra `npx wrangler secret put IG_SIFRE`.
Instagram anahtarları veritabanında bununla şifreli durur (AES-GCM); ekranda, API yanıtında ve yedekte yer almaz. `IG_SIFRE` değişirse bütün hesaplar yeniden bağlanır.

### 2. Meta uygulaması (bir kez, bütün markalar için)
Meta, Ekim 2026 sonundan beri açılan uygulamalarda eski “Instagram login”i vermiyor; yerine **Unified login** geldi. Hub ikisini de destekler, seçimi **Configuration ID** alanı belirler.

1. developers.facebook.com → **My Apps → Create App** → *Manage messaging & content on Instagram*. Uygulama GRIYER işletme portföyüne bağlı olmalı.
2. **Use cases → Instagram → API setup with Unified login → Create new configuration.** Gerekli izinler: `instagram_basic`, `instagram_manage_insights`, `business_management`; reklam sonuçları da gelsin isteniyorsa `ads_read` ve varlık türlerinde **Ad accounts**. İzinler bu ekranda çıkmazsa: **Facebook Login for Business → Configurations** → aynı yapılandırmayı düzenleyin.
3. **Redirect URL**: hub'ın gösterdiği adres (`https://<hub adresi>/ig/donus`), birebir aynı.
4. Hub: herhangi bir marka → Raporlar → **Instagram’ı kur** → App ID ve App secret (App settings → Basic) ile Configuration ID. Şifreli saklanır, geri gösterilmez. (İstenirse Worker secret'ı: `IG_APP_ID`, `IG_APP_SECRET`, `IG_CONFIG_ID`.)

Hub yalnız okur. Şu izinleri kullanmaz, yapılandırmadan çıkarın: `ads_management`, `instagram_content_publish`, `instagram_manage_messages`, `instagram_manage_comments`.

Hub kaydederken App ID ile App secret'ı Meta'ya sorar; yanlışsa kaydetmez. Bağlanırken çıkan **kod 1**, App secret'ın yanlış olduğunu gösterir (“Error validating client secret”).

### 3. Her marka için
1. Hesap **profesyonel** olmalı. Uygulama incelemeden geçmediyse App roles → **Instagram Testers**'a eklenmeli ve hesap daveti kabul etmeli.
2. Raporlar → **Instagram ile bağlan** ya da **Müşteriye link gönder** (7 gün geçerli; şifre paylaşılmaz).
3. Açık hesap markadaki hesap adıyla aynı değilse bağlanmaz. İzin birden çok hesabı kapsıyorsa markadaki ad seçilir.
4. Bağlanınca son üç ay alınır, geçen ayın taslağı hazırlanır. Unified login anahtarı süresizdir. Eski akışta 60 gündür ve 25 gün kala yenilenir. Bağlantı koparsa Raporlar'da **Yeniden bağla** çıkar.

Yedek yol: Diğer → **Erişim anahtarıyla bağla** (Meta'daki Generate access tokens) ya da CSV.

**Erişim düzeyi:** Uygulamada rolü olmayan hesaplar için App Review (Advanced Access) gerekiyor; Instagram Tester olarak eklenen hesap inceleme beklemeden çalışıyor (gerçek hesapla doğrulandı, Aralık 2026). İnceleme yolu henüz denenmedi.

**Kaynak:** Unified login adımları Meta'nın belgesinden değil (buradan açılamadı), gerçek hesapla deneyen geliştiricilerin notlarından: [trypost #592](https://github.com/trypostit/trypost/pull/592), [openreply #104](https://github.com/diwenne/openreply/issues/104).

### 4. Zamanlayıcı
`wrangler.toml` içindeki cron günlük işi çalıştırır: takipçi sayısı, açık hikâyeler, anahtar yenileme; ayın 3–12'si önceki ayın çekimi ve taslak rapor.
- Hikâye metrikleri 24 saat açık kalır. Günde bir okuma, hikâyenin son saatlerini kaçırır; günde iki ya da daha çok çalışma daha doğru sonuç verir. İş 5 saatten sık tekrarlanmaz.
- Ücretsiz Workers planında çalışma başına 50 dış istek ve 50 D1 sorgusu vardır. İş kendini 45 / 46 ile sınırlar; sığmayan marka sonraki çalışmaya kalır. Sahte yanıtlarla görseller dahil 1–6 markada her çalışmada bir marka bitti (en çok 45 sorgu); görselsiz 9 marka 6 çalışma sürdü. `wrangler.toml` bu yüzden günde beş çalışma kurar.
- Hata veren marka sıranın sonuna geçer, ötekileri bekletmez. Ayın 6'sından sonra raporu bitmemiş marka varsa günlük okuma rapora yer bırakır; o günlerde çok hikâyeli hesaplarda bazı hikâyeler okunmadan kapanabilir. Sahte yanıtlarla 15 marka ayın 5–8'inde, 30 marka 11'inde bitti; aralarında hep hata veren markalar varken de sağlam olanların hepsi bitti.
- Pages'te zamanlayıcı yoktur: ekip "Veriyi al" düğmesini kullanır, hikâyeler toplanmaz.

## Raporun kuralları
- Her cümle dayandığı sayıyı altında gösterir. "Şu yüzden arttı" denmez.
- Kıyas: önceki ay, önceki üç ayın ortalaması, varsa geçen yılın aynı ayı ve markanın sayısal hedefi (Rapor ayarı).
- Tür, sütun ve gün karşılaştırmasında üçten az içerikli grup iddiaya girmez; soluk ve "örnek az" yazılır.
- Bir haftadan yeni gönderi "zayıf" sayılmaz.
- Ay bitmeden alınan Instagram verisi tam ay sayılmaz: rapor “tamamlanmadı” der, kıyas yapılmaz, ay kapandıktan 48 saat sonra yeniden çekilir.
- Müşteriye giden tabloda yalnız raporu yayımlanmış aylar ve bu ay vardır.
- Araya verisiz ay girerse önceki ay oranı verilmez. İki ay farklı yoldan ölçüldüyse de verilmez. Eğilim ve “en yüksek” cümleleri de yalnız aynı yolla ölçülen ayları karşılaştırır; “son üç ay, önceki üç ay” için altı ayın hepsi dolu olmalıdır.
- Sütun kırılımı için gönderi hub içeriğiyle eşleşir: önce gönderi linki, sonra yakın tarih ve metin. En güvenlisi "Yayımlandı" derken linki yapıştırmaktır.

## Meta tarafında bilinenler
26–27.12.2026'da web aramasıyla kontrol edildi. Meta'nın belge sayfaları bu ortamdan doğrudan açılamadı; alıntılar arama özetlerinden.

| Konu | Durum |
|---|---|
| `impressions` 21.04.2025'te kalktı, yerine `views` | Meta belgesi (arama özeti) |
| Hesap verisi 90 güne kadar saklanır, 48 saate kadar gecikebilir | Meta belgesi (arama özeti) |
| Veri yoksa 0 yerine boş küme döner | Meta belgesi (arama özeti) |
| Hikâye metrikleri 24 saat; 5'ten az değerde hata 10 | Meta belgesi (arama özeti) |
| Yaş ve şehir için en az 100 takipçi | Meta belgesi (arama özeti) |
| Anahtar 60 gün; en az 24 saatlikken yenilenir | Meta belgesi (arama özeti) |
| Bir istek en çok 30 gün kapsar | Üçüncü taraf araçların hata kaydı |
| `total_interactions` sayımı 14.12.2026'da değişti; öncesiyle kıyaslanmaz | Üçüncü taraf iki takip sitesi. Kod bu tarihin iki yanını kıyaslamaz |

**Gerçek hesapla doğrulandı (Aralık 2026):** Unified login ile bağlanma, son ayların çekilmesi, hesap toplamları, reklam payı, kitle, gönderi sayıları ve görseller.

**Doğrulanmadı:**
- Reklamların kendiliğinden gelmesi: kod ve testler hazır, gerçek reklam hesabıyla denenmedi.
- Eski “Instagram login” akışı (Configuration ID'siz).
- `graph.instagram.com` için kullanılan sürüm (`v26.0`). `IG_SURUM` değişkeniyle değişir.
- `since` / `until` değerinin İstanbul gece yarısına göre mi, Meta'nın kendi gün sınırına göre mi kesildiği.
- Business Suite CSV sütun adları. Tanınmayan sütun yükleme penceresinde elle eşlenir ve marka için hatırlanır.

## Bilinen sınırlar
- Hub'da görseli olmayan gönderinin Instagram görselinden kopya saklanır: raporda en çok 15 görsel, görsel başına en çok 1,4 MB. Büyük görseli, raporu açan ekibin tarayıcısı arka planda 1080 piksele küçültür. API küçük boy vermiyor (yalnız videoda kapak var). Görseller yedeğe girmez; yoksa slayt sayıyla açılır.
- Bir CSV yüklemesinde ay başına en çok 500 gönderi.
- 31 günlük ayda erişim ayın ilk 30 gününden okunur ve kartta öyle yazar. Toplanabilen sayılar 31 günü kapsar.
- Takipçi sayısının geçmişi sorulamaz. Bağlantıdan önceki aylar için elle girin.
- 90 günden eski aylar Instagram'dan alınamaz; CSV kullanın. En çok ilk üç günü düşmüş ay alınır, eksik günü yazılır ve oranla kıyaslanmaz.
- Hesap toplamları reklamı içerir, gönderi sayıları içermez. Görüntülenmelerin en az %5'i reklamdansa rapor bunu kendiliğinden söyler; yarısını geçerse başlıkta da yazar.
- Yayımlanmamış taslak, hesap kuralı ya da verisi değiştiyse ekip açınca bir kez yeniden hesaplanır; düzenlemeler korunur. Yayımlanan rapor kendiliğinden değişmez.
- Bağlanmadan önceki hikâyeler geri getirilemez.
- Yalnız Instagram. LinkedIn ve diğerleri kapsam dışı.

## Reklam

Raporlar → **Reklam → Reklam ekle**: Instagram’daki “Reklamları yönet” ekranından harcama ve sonuçlar yazılır. Reklam sürerken **Güncelle** denirse o günün okuması eklenir; üç okumadan sonra slaytta gelişim grafiği çizilir. Birim maliyet ve geçen ay kıyası kendiliğinden hesaplanır. Farklı para birimleri toplanmaz.

**Kendiliğinden:** Hesap bağlanırken izin ekranında reklam hesabı da seçilirse (`ads_read`), ay verisiyle birlikte o ay harcanan, görüntülenme, erişim, link tıklaması ve başlayan mesajlaşma gelir. Yalnız bu Instagram hesabının reklamları alınır; ajans hesabındaki başka markalar karışmaz. Meta'nın vermediği sonuç (takip gibi) **Güncelle** ile eklenir ve sonraki okumada korunur. O ay elle eklenmiş reklam varsa Meta'dan gelen yazılmaz, çift sayılmaz.

## Görünüm

Slaytlar GRIYER sunum dilini izler: sayfalar beyazdır (#f5f6f7); özet lime (#cdff35), görselin öne çıktığı sayfalar (Öne çıkanlar, Stüdyonun seçimi) siyah (#1d1d1f); kenar payı ve sütun boşluğu 1920’de 30 px; ince künye, altında çizgi, soluk sayfa numarası ve başlık; çizginin üstünde “↓ (açıklama)” etiketi; kapakta, özette ve kapanışta alta oturan dev yazı. Grafikler ray kullanmaz: iki çizginin arasını dolduran köşesiz bloklardır, değer ucunda yazar. Ayın görselleri düz ızgaradadır; kalabalık ayda öne çıkanlar iki kat büyük durur. Lime yalnız ay özetinde zemin, grafikte tek vurgudur. Kurallar `src/arayuz/rapor.css` sonundaki “GRIYER sunum dili” bölümündedir.
