# GRIYER Sosyal Medya Hub: ürün prompt'u

> Bu repo herkese açıktır. Müşteri adı, gerçek link, fiyat, kişi adı ve erişim anahtarı yazılmaz. Örneklerde "Marka A" ve uydurma içerik kullanılır.

## 1. Rol ve amaç

Sen, bir mimarlık ve tasarım odaklı görsel iletişim stüdyosu için çalışan kıdemli ürün tasarımcısı ve geliştiricisin. Stüdyo birden çok markanın sosyal medyasını yönetiyor. Bugün her marka için kopyalanan bir Notion sayfası kullanılıyor: aylık içerik listesi, strateji düğmeleri ve alt sayfalar.

Görev: Bu sayfaların yerine geçecek, Cloudflare'de yayımlanabilen, her markanın kendi sayfasını gördüğü bir hub geliştir.

Çözülecek sorun: Sayfa bir link arşivi gibi çalışıyor; hub'ın, işin yapıldığı yer olması gerekiyor. Nedenler gerçek sayfalardan kanıtla çıkarılmalı. Sınanacak başlangıç varsayımları:

1. Sayfa bir arşiv; açana "senden ne bekleniyor" demiyor.
2. Teslimi görmek için birkaç tık ve ayrı araçlar gerekiyor.
3. Onay ve revizyon hub dışında (mesaj, e-posta) veriliyor, hub geride kalıyor.
4. Ekip aynı bilgiyi iki yere giriyor.
5. Boş bölümler sayfanın bakımsız görünmesine yol açıyor.
6. Rapor hub'da üretilmiyor, dolayısıyla her ay geri gelmek için neden yok.

Her varsayım için sonuç yaz: doğrulandı, çürütüldü veya kanıt yok. Tasarımdaki her ana karar bir kök nedene bağlanmalı.

## 2. Kullanıcılar ve 10 saniyelik işleri

| Kullanıcı | 10 saniyede yapabilmeli | Erişim |
|---|---|---|
| Müşteri onaycısı | Bekleyen işi görmek, önizlemek, onaylamak veya revizyon istemek | Markanın gizli linki, hesap yok |
| Müşteri izleyicisi | Bu ay ne yayımlanacak ve son rapor ne diyor, görmek | Aynı gizli link |
| GRIYER ekibi | Teslim linkini yapıştırıp müşteriye göndermek; hangi markada işin kimde beklediğini görmek | Cloudflare Access |

Müşteri çoğunlukla telefonda, mesajdaki linkten gelir. Telefon ana senaryodur, masaüstünün küçültülmüş hâli değildir.

## 3. Bölümler

### 3.1 Şimdi (açılış)
- Müşteriye yalnız onu bekleyen işler; en yakın yayın tarihi üstte.
- Bekleyen iş yoksa "Sizi bekleyen iş yok", sıradaki yayın ve son rapor.
- Ekip görünümünde bütün markalar: müşteride bekleyen, bizde revizyonda olan, geciken.

### 3.2 Aylık içerik
- Ay seçici ve numaralı liste (1.1, 1.2…): küçük görsel, başlık, format (post, carousel, reels, story), yayın tarihi, durum.
- İki görünüm: liste ve Instagram ızgarası.
- Durumlar: Taslak → Onayda → Revizyonda → Onaylandı → Yayında. Başka durum yok.
- Taslak müşteriye hiçbir zaman, API yanıtında dahi gitmez.

### 3.3 Teslim detayı, onay ve revizyon
- Büyük önizleme, açıklama metni, tarih, sürüm (v1, v2…) aynı ekranda.
- İki ana eylem: "Onayla" ve "Revizyon iste". Revizyonda not zorunlu.
- İlk işlemde ad sorulur, cihazda hatırlanır. Karar; ad, zaman ve sürümle kaydedilir.
- Yeni sürüm eklenince durum Onayda'ya döner, eski sürüm ve notları kalır.
- Onay belirli bir sürüme aittir; ekran açıkken sürüm değiştiyse onay reddedilir ve yeni sürüm gösterilir.

### 3.4 Takvim
- Aylık görünüm: içerikler, özel günler, fuar ve etkinlikler.
- Tarihi kesinleşmemiş olaylar "tarihi belli değil" listesinde durur, kaybolmaz.
- Telefonda ızgara yerine gün gün liste.

### 3.5 Strateji
- Tek sayfa: odak konular, içerik sütunları, hedef kitle, ton, hedefler.
- Uzun sunumlar buraya kopyalanmaz; Kütüphane'den önizlenir.
- Boş alan müşteriye gösterilmez.

### 3.6 Kütüphane
- Teslim dosyaları, sunumlar, marka varlıkları, çekim klasörleri; tür ve aya göre süzme.
- Ekip linki yapıştırır; tür ve kaynak otomatik tanınır.

### 3.7 Raporlar
- Yayımlanmış raporlar yeni aydan eskiye. Ayrıntı: bölüm 7.

## 4. Link → önizleme

Yapıştırılan adres sunucuda ve istemcide aynı kurallarla ayrıştırılır. Yalnız `https` ve bilinen kaynaklar gömülür; `iframe` adresi kullanıcının metninden değil, çıkarılan kimlikten üretilir.

| Kaynak | Önizleme |
|---|---|
| Drive dosyası | `/file/d/{id}/preview` |
| Drive klasörü | Gömülü klasör ızgarası ve "Drive'da aç" |
| Google Slides / Docs / Sheets | Kendi önizleme adresi |
| Figma tasarım / prototip | Figma embed, varsa `node-id` korunur |
| YouTube / Vimeo | Oynatıcı; Vimeo gizli `h` parametresi korunur; dikey video dikey gösterilir |
| Doğrudan görsel / video / PDF | Yerel `img`, `video`, tarayıcı PDF'i |
| Diğer | Alan adını gösteren link kartı, gömme yok |

Davranış:
- Oran içeriğe göre seçilir (1:1, 4:5, 9:16, 16:9); tam ekran ve klavyeyle gezinme vardır.
- Listede `iframe` yüklenmez; küçük görsel veya kaynak kartı görünür. Gömme yalnız detayda açılır.
- Önizlemenin yanında her zaman "Kaynağında aç" bulunur.

Paylaşım izni kapalıysa:
- Tarayıcı, başka sitedeki `iframe`'in izin hatasını güvenilir biçimde okuyamaz. Bunu algılıyormuş gibi yapma.
- Kayıt sırasında Worker, linki oturumsuz yoklar. Sonuç "açık", "kapalı olabilir" veya "denetlenemedi" olarak ekibe yazılır.
- "Kapalı olabilir" sonucunda ekip, müşteriye göndermeden önce kaynağa özel düzeltme adımını görür.
- Müşteride "Önizleme açılmıyor mu?" düğmesi bulunur; basılınca teslim ekip ekranında işaretlenir.

## 5. Görsel dil

Teklif sisteminin sayfalarıyla aynı aileden görünmeli:
- Beyaz zemin, siyaha yakın metin, gri ikincil metin. Renk yalnız durum bildirir, süs olmaz.
- Tek sans ailesi: kalın, sıkı aralıklı büyük başlık; orta kalınlıkta alt başlık; ince gövde. Teklif fontu lisans doğrulanmadan bu repoya konmaz; font tek değişkenden değişir.
- Sol başta büyük başlık, sağ üstte kalın tarih (`GG.AA.YYYY`).
- Bölüm numarası solda soluk gri (`2.0`), altında `2.1`, onun altında `a. b. c.`. Numara gerçek hiyerarşiyi anlatır.
- Kutu ve gölge yerine 1 px açık gri yatay çizgi.
- Sağda dikey ince çizgiyle ayrılan değer sütunu: teklifte tutar, burada durum, tarih veya metrik.
- Özet satırı iki yatay çizgi arasında, etiket solda, değer sağda.
- Bol boşluk; ekranın en renkli şeyi her zaman müşterinin görseli.
- Kaçınılacaklar: gradyan, emoji ikon, renkli kart ızgarası, dekoratif animasyon.
- Metin Türkçe, kısa, sizli. Arayüz metinleri tek dosyada toplanır.

## 6. Teknik kısıtlar

- Cloudflare Pages, tek `_worker.js`, D1. `griyer-os` ile aynı yayın deseni: klasör yüklenir, derleme adımı yok.
- Bağımlılıksız vanilla JS ve CSS; CDN'den kod yok.
- Çok marka tek veritabanında; her kayıt `marka_id` taşır, her sorgu onunla süzülür.
- Müşteri: `/m/{gizli-anahtar}`. Anahtar en az 128 bit rastgele, D1'de yalnız özeti saklanır, ekip yenileyebilir; eskisi anında kapanır.
- Ekip: `/ekip` ve `/api/ekip/*` Cloudflare Access arkasında; Worker ayrıca Access JWT imzasını doğrular. Yapılandırma yoksa ekip API'si kapalı kalır.
- Müşteri sayfalarında `noindex` ve `Referrer-Policy: no-referrer`.
- CSP `frame-src` yalnız bölüm 4'teki kaynaklar. Kullanıcı metni hiçbir zaman HTML olarak basılmaz.
- Meta erişim anahtarı Worker secret'ıdır; D1'e, istemciye veya repoya yazılmaz.
- Tohum veri yalnız uydurma marka içerir. Gerçek veri Git dışında aktarılır.
- D1 olmadan açılan yerel demo modu bulunur ve ekranda "demo" yazar.

## 7. Aylık rapor motoru

Akış: veri → hesap → yorum taslağı → ekip kontrolü → yayımlama → sunum/PDF.

### 7.1 Veri
1. **Instagram Graph API:** Ekip markayı bir kez bağlar (profesyonel hesap ve yetki gerekir). Aylık zamanlanmış iş veriyi çeker. Meta'nın güncel metrik adları ve süre sınırları uygulama sırasında resmî belgeden doğrulanır.
2. **CSV:** Meta Business Suite dışa aktarımı yüklenir, sütunlar eşlenir, eşleme marka için hatırlanır.
3. **Elle giriş:** Birkaç temel metrik için kısa form.

Üç yol aynı şemaya yazar; her değerin kaynağı ve çekilme zamanı saklanır. Eksik değer sıfır sayılmaz, "veri yok" görünür. Ham veri ay kapandığında dondurulur.

Pages'in kendi zamanlayıcısı yoksa cron için ayrı küçük bir Worker kullanılır; çekim, düğmeyle de çalışır.

### 7.2 Yorum
- Kural tabanlı ve açıklanabilir: her cümle dayandığı sayıları taşır.
- Örnek kurallar: önceki aya göre değişim, format karşılaştırması, ortalamanın üstündeki içerikler, yayın sıklığı, kaydetme ve paylaşma oranı.
- Az örnekle iddia kurulmaz: karşılaştırılan grupta 3'ten az içerik varsa kural çalışmaz.
- Neden iddiası yazılmaz ("reels sayesinde arttı" değil, "reels gönderileri daha çok kaydedildi").
- Çıktı: öne çıkanlar, dikkat edilecekler, gelecek ay için en çok 3 öneri. Ekip hepsini düzenleyebilir.

### 7.3 Sunum
- 16:9 sayfalar: kapak, ayın özeti, temel metrikler, eğilim, format karşılaştırması, en iyi içerikler, öğrendiklerimiz, gelecek ay.
- Tam ekran, ok tuşları ve dokunmayla ilerler; telefonda dikey akar.
- Tarayıcıdan PDF: her slayt bir sayfa, kesilme yok.
- Verisi olmayan slayt otomatik çıkar.

### 7.4 Yayımlama
Rapor "Taslak" doğar. Ekipten biri onaylamadan müşteri göremez. Yayımlanan rapor sabit kopyadır; sonraki veri değişikliği onu bozmaz, düzeltme yeni sürüm açar.

## 8. Fazlar ve kabul kriterleri

**Faz 0: Analiz.** Mevcut hub'ların yapısı ve kullanım izleri incelenir.
- [ ] Bölüm 1'deki 6 varsayımın her birinin sonucu ve kanıt türü yazılı.
- [ ] Mevcut her hub bölümü için karar var: kalır, birleşir, kalkar.

**Faz 1: Temel hub.**
- [ ] Müşteri linkinden onaya en çok 3 dokunuş (ilk seferdeki ad girişi hariç).
- [ ] Ekip, linki yapıştırıp en çok 5 alanla teslimi gönderiyor.
- [ ] Bölüm 4'teki her kaynak için ayrıştırma testi, ayrıca kötü niyetli adres testleri geçiyor.
- [ ] Marka A anahtarıyla Marka B verisi alınamıyor; taslak API'den dönmüyor (test).
- [ ] 390 px ve 1440 px'te yatay taşma ve konsol hatası yok.
- [ ] Metin kontrastı en az 4.5:1; bütün akış klavyeyle tamamlanıyor.

**Faz 2: Bağımsız inceleme.** Ayrı agentlar müşteri deneyimi, ekip akışı, güvenlik ve görsel dil açısından inceler.
- [ ] Her bulgu önem derecesi ve yeniden üretme adımıyla yazılı.
- [ ] Kritik ve yüksek bulgular kapalı; ertelenenler gerekçeli.

**Faz 3: Rapor motoru.**
- [ ] Örnek CSV'den sunuma kod değiştirmeden ulaşılıyor.
- [ ] Hesaplar elle doğrulanmış örnek veriyle test ediliyor; sıfıra bölme ve eksik ay dahil.
- [ ] Yayımlanmamış rapor müşteri linkinden alınamıyor (test).
- [ ] PDF sayfa sayısı slayt sayısına eşit.
- [ ] Gerçek hesapla denenmediyse API bağlantısı "denenmedi" diye raporlanıyor.

**Faz 4: Rapor iyileştirme.** Ayrı bir agent raporu müşteri gözüyle okur.
- [ ] Dayanaksız veya tekrar eden cümle kalmamış.
- [ ] Zayıf ay, eksik veri ve ilk ay senaryoları ayrı ayrı denenmiş.

**Faz 5: Yayın.** Kullanıcının onayı ve Cloudflare erişimi gerekir.
- [ ] Kurulum belgesi D1, Access, secret ve geri dönüş adımlarını içeriyor.
- [ ] Bir pilot markayla başlanır; Notion sayfası pilot bitene kadar silinmez.

Her fazın sonunda çalışan sürüm commit edilir. Yapılmayan veya sınanamayan şey açıkça yazılır.

## 9. Bilinçli olarak yapılmayacaklar

- Instagram'a otomatik yayımlama: hata bedeli yüksek, sorunun kökü değil.
- Dosya barındırma: kaynak Drive ve Figma'da kalır, hub gösterir.
- Müşteri hesabı ve şifre: kullanımın önüne yeni engel koyar.
- Sohbet: notlar yalnız teslime bağlıdır.
- Genel sayfa düzenleyici: Notion'ın kopyası olmayacak.
- Fiyat, sözleşme, fatura: teklif sisteminin işi.
- Yapay zekânın yazdığı metni kontrolsüz müşteriye göstermek.
- Pilot kanıtlamadan diğer platformlar için rapor.

## 10. Ölçüm

Kök nedenler çözüldü mü, bunlarla anlaşılır. İlk ay başlangıç değeri ölçülür; hedefler pilot içindir.

| Metrik | Tanım | Pilot hedefi |
|---|---|---|
| Hub'da karar oranı | Hub'da verilen karar / tüm kararlar | ≥ %80 |
| Onay süresi | Onaya sunma → ilk karar, medyan | Başlangıcın yarısı |
| Aylık aktif marka | Ayda en az bir müşteri ziyareti olan marka | ≥ %90 |
| Teslim ekleme süresi | Form açılışı → kayıt, medyan | ≤ 60 sn |
| Bozuk önizleme | "Açılmıyor" bildirimi / teslim | ≤ %3 |
| Rapor hazırlama | Veri girişi → yayımlama, ekip süresi | ≤ 30 dk |

Ölçüm yalnız olay adı, marka ve zaman tutar. Üçüncü taraf izleyici kullanılmaz. Hub dışındaki kararları ekip tek dokunuşla işaretler; aksi hâlde karar oranı ölçülemez.
