# Aylık rapor

Akış: **veri → hesap → taslak → ekip kontrolü → yayımlama → sunum / PDF.** Müşteri yalnız yayımlanan sabit kopyayı görür.

## Ekip her ay ne yapar?
1. Ayın 3'ünden sonra pano "Rapor taslağı kontrol bekliyor" der. Marka → **Raporlar**.
2. Veri bölümündeki “Kontrol edin” notlarına bakın, sonra slaytları okuyun. "Düzenle" ile cümleyi değiştirin, boş bırakırsanız gizlenir; "Yorumunuz" kendi değerlendirmenizdir. Slaytları gizleyebilir, sırasını değiştirebilirsiniz.
3. **Müşteriye yayımla.** Sonraki düzenlemeler, siz yeniden yayımlayana kadar müşteriye yansımaz. Slaytların yanındaki ayrıntı tabloları istenmiyorsa Slaytlar → Ayrıntı tabloları → **Gizle**.
4. Yayımlayınca **Kısa özet** penceresi açılır: toplantı yoksa WhatsApp'a gidecek 4–5 satır ve link. Sonradan rapor başlığındaki düğmeyle de açılır; yayımlanan kopyadan yazılır.
5. Toplantıdan önce **Konuşma notları**: her slayt için ne söyleyeceğiniz ve gelebilecek soru. Kopyalayıp telefonunuzda açın. Notlar slaytların altında da yazar; sunumda, PDF'te ve müşteride yoktur.
6. Toplantıda **Sunum**: ok tuşları, dokunma, `f` tam ekran, Esc kapatır. **PDF**: yazdırma penceresinde "PDF olarak kaydet"; her slayt bir sayfadır.
7. Kabul edilen öneri için **Önerileri plana ekle → Plana ekle**: sonraki ayın planına taslak içerik olur, müşteri görmez. Geçmiş ay için düğme çıkmaz; önerilen gün geçtiyse taslak tarihsiz girer.

## Sunumun akışı
Kapak → Ayın özeti → Eğilim → Bu ay yayımlananlar (plan ve ızgara) → Öne çıkanlar → Türler → Sütunlar → Geçen ayın önerileri → Ne öğrendik → Gelecek ay. Verisi olmayan slayt çıkmaz.
- **Başlık:** ana ölçü %10'dan az oynadıysa ve başka bir ölçü en az iki katı oynadıysa o öne geçer; ters yöndeki değişim aynı cümlede söylenir. Önceki değeri 30'un altındaki ölçü başlığa çıkmaz.
- **Kendiliğinden gizlenen slaytlar:** yayın günü (fark varsa tek cümleyle “Ne öğrendik”te yazar), fark bulunmayan ya da kıyaslanamayan içerik türleri ve sütunları, en kalabalık yaş grubu ve şehri geçen ayla aynı olan takipçiler. Slaytlar bölümünden “Göster” ile açılır. Öneri çıkmayan ayda “Gelecek ay” da gizlidir; yorum yazınca açılır.
- **Geçen ayın önerileri:** yalnız yayımlanmış raporun önerilerine bakar. Önce plana eklenen içeriğin yayımlanıp yayımlanmadığı, yoksa sayılabilen hedef (tür, sütun, konu adı) okunur. Metnini değiştirdiğiniz öneri yalnız plana eklendiyse izlenir.
- **Tipik içerik:** ortanca (medyan). Müşteriye bu adla ve kısa açıklamasıyla yazılır.
- **Zayıf ay:** iki ay ya da daha uzun süren düşüş “Eğilim”in başlığı olur. Özette tipik içeriğin değişimi ve içerik sayısı yan yana durur; aralarında neden kurulmaz.
- **Tekrar yok:** önceki ayın sayısı kartta yazıyorsa başlığın altında yinelenmez; tablodaki sayılar cümleye dökülmez; aynı şeyi isteyen iki öneriden biri kalır.
- **Takipçi çizgisi:** ölçek en az %8 açıktır; birkaç kişilik oynama büyük düşüş gibi görünmez.
- **Konuşma notu:** ekranda slaytlardan üretilir, hiçbir yere kaydedilmez.
- **Yazı boyu:** 1920 px sunumda küçük yazı 25–31 px. Metin sığmazsa slayt ölçülerek küçülür.

## Veri kaynakları
| Yol | Ne gelir | Ne zaman |
|---|---|---|
| Instagram bağlantısı | Hesap, gönderi, hikâye, kitle | Kendiliğinden; "Bu ayı al" ile de |
| Meta Business Suite CSV | Gönderi satırları ve genel bakış toplamları | Geçmiş ayları doldurmak, bağlantı yoksa |
| Elle giriş | Hesap toplamları | Eksik değer varsa. Elle girilenin üzerine diğerleri yazmaz |

Değeri olmayan alan "veri yok" kalır, sıfır sayılmaz. Tekil sayılar (erişim, etkileşen hesap) günlerden ya da gönderilerden toplanmaz.

## Kurulum
### 1. Şifreleme anahtarı (bir kez)
`npm run kur` bunu kendisi ekler; elle yalnız sürükle-bırak kurulumda gerekir. Worker secret'ı: `IG_SIFRE`, en az 24 karakter, rastgele. Örnek üretim: `openssl rand -base64 32`, sonra `npx wrangler secret put IG_SIFRE`.
Instagram anahtarları veritabanında bununla şifreli durur (AES-GCM); ekranda, API yanıtında ve yedekte yer almaz. `IG_SIFRE` değişirse bütün hesaplar yeniden bağlanır.

### 2. Meta uygulaması (bir kez)
1. developers.facebook.com → **My Apps → Create App**; kullanım amacı olarak Instagram'ı seçin. *(Düğme adları doğrulanmadı.)*
2. Uygulamada **Instagram → API setup with Instagram business login**.
3. İzinler: `instagram_business_basic` ve `instagram_business_manage_insights`.

### 3. Her marka için
1. Instagram hesabı **profesyonel** (işletme ya da içerik üretici) olmalı.
2. Aynı sayfada hesabı ekleyin, hesabın sahibi oturum açıp izin versin, **Generate token** ile anahtar üretin.
3. Hub'da marka → Raporlar → Veri → Instagram → **Bağla** → anahtarı yapıştırın.
4. Anahtar 60 gün geçerlidir; bitmesine 25 gün kala günlük iş kendisi yeniler. Yenileme başarısız olursa Veri bölümünde uyarı çıkar.

**Erişim düzeyi:** Belge, Standard Access'in sahip olduğunuz ya da yönettiğiniz ve uygulamaya eklediğiniz profesyonel hesaplar için olduğunu söylüyor. Müşteri hesabının ajans uygulamasında "yönetilen hesap" sayılıp sayılmadığı, yani App Review gerekip gerekmediği **doğrulanmadı**. İlk markada görülecek; gerekirse CSV yolu inceleme beklemeden çalışır.

### 4. Zamanlayıcı
`wrangler.toml` içindeki cron günlük işi çalıştırır: takipçi sayısı, açık hikâyeler, anahtar yenileme; ayın 3–12'si önceki ayın çekimi ve taslak rapor.
- Hikâye metrikleri 24 saat açık kalır. Günde bir okuma, hikâyenin son saatlerini kaçırır; günde iki ya da daha çok çalışma daha doğru sonuç verir. İş 5 saatten sık tekrarlanmaz.
- Ücretsiz Workers planında çalışma başına 50 dış istek ve 50 D1 sorgusu vardır. İş kendini 45 / 46 ile sınırlar; sığmayan marka sonraki çalışmaya kalır. Sahte yanıtlarla görseller dahil 1–6 markada her çalışmada bir marka bitti (en çok 45 sorgu); görselsiz 9 marka 6 çalışma sürdü. `wrangler.toml` bu yüzden günde beş çalışma kurar.
- Hata veren marka sıranın sonuna geçer, ötekileri bekletmez. Ayın 6'sından sonra raporu bitmemiş marka varsa günlük okuma rapora yer bırakır; o günlerde çok hikâyeli hesaplarda bazı hikâyeler okunmadan kapanabilir. Sahte yanıtlarla 15 marka ayın 5–8'inde, 30 marka 11'inde bitti; aralarında hep hata veren markalar varken de sağlam olanların hepsi bitti.
- Pages'te zamanlayıcı yoktur: ekip "Bu ayı al" düğmesini kullanır, hikâyeler toplanmaz.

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

**Doğrulanmadı, ilk gerçek hesapta bakılacak:**
- Bütün bağlantı akışı; hiçbir gerçek hesapla denenmedi.
- Gönderi metriklerinin listeyle tek istekte gelmesi. Gelmezse kod gönderi başına sorar, birkaç turda biter.
- `graph.instagram.com` için kullanılan sürüm (`v26.0`). `IG_SURUM` değişkeniyle değişir.
- `since` / `until` değerinin İstanbul gece yarısına göre mi, Meta'nın kendi gün sınırına göre mi kesildiği.
- Business Suite CSV sütun adları. Tanınmayan sütun yükleme penceresinde elle eşlenir ve marka için hatırlanır.

## Bilinen sınırlar
- Hub'da görseli olmayan gönderinin Instagram görselinden kopya saklanır: raporda en çok 15 görsel, görsel başına en çok 900 KB. API küçük boy vermiyor (yalnız videoda kapak var). Görseller yedeğe girmez; yoksa slayt sayıyla açılır.
- Bir CSV yüklemesinde ay başına en çok 500 gönderi.
- 31 günlük ayda erişim ayın ilk 30 gününden okunur ve kartta öyle yazar. Toplanabilen sayılar 31 günü kapsar.
- Takipçi sayısının geçmişi sorulamaz. Bağlantıdan önceki aylar için elle girin.
- 90 günden eski aylar Instagram'dan alınamaz; CSV kullanın.
- Hesap toplamları reklamı içerebilir, gönderi sayıları içermez. Reklam verilen markada Rapor ayarı → Reklam seçeneğini açın.
- Bağlanmadan önceki hikâyeler geri getirilemez.
- Yalnız Instagram. LinkedIn ve diğerleri kapsam dışı.
