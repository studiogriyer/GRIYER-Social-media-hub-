# Plan ve kararlar

## Fazlar
- [x] Faz 0 · İsteğin prompt'a çevrilmesi, mevcut hub'ların analizi
- [x] Faz 1 · Temel hub (Şimdi, İçerik, Takvim, Strateji, Dosyalar; onay akışı; önizleme; ekip panosu)
- [x] Faz 2 · Bağımsız inceleme agentları ve düzeltmeler
- [x] Faz 3 · Aylık rapor motoru (gerçek Instagram hesabıyla denenmedi)
- [x] Faz 4 · Rapor iyileştirme agentı
- [ ] Faz 5 · Cloudflare'da pilot marka (`npm run kur`, kullanıcının Mac'inde)

## Kararlar
- **Tek mantık:** kurallar `cekirdek.js` içinde; demo ve Worker aynı kodu çalıştırır.
- **Tek tablo:** D1'de `kayit(tur,id,marka,veri)`. Alan eklemek göç gerektirmez.
- **Kişiye özel link:** şifre yok, ama her karar bir ada bağlı. Anahtar 192 bit; D1'de açık durur, çünkü ekip linki her ay yeniden gönderiyor. Yenileme eskisini anında kapatır.
- **Karar birimi ayın paketidir, tek içerik değil.** Müşteri her içeriğe onay ya da değişiklik notu bırakır; değişiklik isteği paket gidene dek düzenlenebilir (`isaret`). Hepsine bakınca paketi bir kez gönderir (`POST donem/:marka/:ay/karar`); o an kesinleşir, iş ekibe geçer. Revizyon da tek paket olarak döner; ara sürümler gönderilene dek müşteriye görünmez. Revizyon hakkı ay başınadır (varsayılan 2). Ekip dışarıdan gelen kararı girebilir, yanlış gönderilen paketi geri açabilir.
- **Müşteri ekibi yan yana olmak zorunda değil:** her kişinin notu kendi linkinin adıyla ayrı durur, yazdıkça kaydedilir (`not`), başkası kaldığı yerden sürdürür. Aynı anda yazanların ikisi de kalır; başkasının değişiklik isteği sorulmadan onaya dönmez.
- **Onay kesindir:** onaylanan içerik kilitlenir, yayına girer (`kilitli`); not ya da işaret varken onaylanamaz. İçerik değişirse veya ekip paketi geri açarsa kilit kalkar. Hiç değişiklik isteği yoksa ay “Yayın için onayla” ile kapanır.
- **Ana sayfadaki Gündem ay konuşur:** her ay tek satır (hazırlanıyor, onayda, revizyonda, onaylandı, yayında), ne kadar süredir beklediğiyle (`paketler`, `gundem`). Tekil içerik işi ay ekranındaki listelerdedir.
- **Onay sürüme bağlı:** görsel ya da metin onaydan sonra değişirse içerik yeniden onaya döner.
- **Bildirim:** sunucu e-postası yerine hazır WhatsApp mesajı; ekibin bugünkü alışkanlığına oturur, kurulum istemez.
- **Boş bölüm müşteriye gösterilmez.**
- **Sorumlu yalnız bir addır:** kullanıcı yönetimi yok; oturum adıyla eşleşir (Türkçe harf duyarsız, "Ada, Ece" iki kişidir). Müşteriye giden hiçbir yanıtta yer almaz; testle korunur.
- **Ekip ana ekranı tek iş listesidir** (`isListesi`): içerik başına bir satır. Sıra: yayın günü geçen ya da bugün olan, müşterinin istediği (revizyon, not), 7 gün içinde yayımlanacak ama hazır olmayan, müşteride 3 gündür bekleyen ya da yayınına 2 gün kalan. Süzgeç sorumlusuz işleri saklamaz, sayısını gösterir.
- **Plan kaynağı Figma değil, Drive klasörü + plan PDF'i:** Figma dosyasında taslak kareler karışıktır; PDF ise ekibin son sözüdür. PDF ekibin tarayıcısında okunur (pdf.js, gerekirse tesseract); Worker yalnız Drive'dan geçirir. Kesilen görseller `gorsel` tablosunda, tahmin edilemeyen `/g/<kimlik>.jpg` adresindedir. Klasörleri tarayıcı gezer, Worker her istekte tek klasör listeler (ücretsiz planda istek başına 50 alt istek). Ay, dosya adından önce PDF kapağından okunur; dosya adlarında yanlış yıl görülüyor. Sınır zorlanırsa sıradaki adım R2.

## Ay döngüsü
- **Tek ayar, bütün tarihler:** marka ayarındaki teslim gününden notların istenmesi (14 gün önce), hatırlatma (3 iş günü), notların kapanması (+1), iç bitiş (3 gün önce) ve müşteri dönüşü (3 iş günü) hesaplanır (`src/dongu.js`). Ay kayarsa yalnız o ayın teslim günü değişir. Teslim günü yazılmamış markada tarih uydurulmaz.
- **Müşterinin süresi gerçek gönderimden başlar.** Hafta sonu ve sabit resmî tatiller sayılmaz; dinî bayramlar elle ertelenir.
- **Takip iz bırakır:** not isteme ve hatırlatma hazır mesajdır; kimin ne zaman yazdığı kaydedilir, aynı iş iki gün susar. Teslim, dönüş ve tur ölçüleri gönderimlerden kendiliğinden çıkar.
- **Kayan yayın kendi paketinde kalır.** “Yayınları diz” günleri önizlemeyle dağıtır, geri alınır.
- **Ayın iki notu:** müşterinin gündemi (müşteri görür), kreatif yön (görmez). Aylık toplantıda (`#toplanti`) yazılır, ay ekranının üstünde okunur; sonraki toplantıda “oldu, kısmen, olmadı” diye sorulur.
- **Strateji form değildir:** workshop, sunum ve toplantıların yolu; her birinden çıkan kararlar en üstte. Strateji sütunları, haftalık mesaj ve HUB haritası kalktı; eski veri silinmedi.
- **Gönderimden önce tek imza:** ortak kontrol listesi stüdyonundur, düzenlenir. Yapılmamış revizyon ikinci kez sorulmadan gitmez.
- **Müşteriye izinli alanlar gider:** ayın kaydından yalnız adı yazılan alanlar çıkar; yeni eklenen iç bilgi kendiliğinden sızmaz.
- **Yalnız gerçek değişiklik “hazır” sayılır:** dosya, metin ya da “Yapıldı”. Yayın günü oynamak revizyonu hazır, onayı geçersiz yapmaz.
- **Dönüş gelmezse onay uydurulmaz:** hatırlatılır, yayın günleri kaydırılır. Günü onaydan önce geçen yayın “yayımlandı” sayılmaz, yeni gün ister.
- **Biten ay düşer, bitmeyen kalır:** içeriği olan ay tamamlanmadan panodan çıkmaz. Hub dışında yayımlanan ay “Zaten yayımlandı” ile kapanır.
- **Toplantılar:** aylık iç toplantı ayın ilk Pazartesi’si (panoda üç gün önceden); son buluşmanın üstünden 60 gün geçerse hizalama hatırlatılır. Çekim de bir buluşma türüdür, müşterinin takvimine düşer.
- **Yayın günü:** panodaki satırdan metin kopyalanır, dosya açılır, “Yayımlandı” denir.

## Sıradaki fikirler
- İngilizce müşteri arayüzü (marka ayarında `dil` alanı hazır)
- E-posta bildirimi (Cloudflare Email / Resend)
- Teklif sistemindeki kapsamın marka hedeflerine otomatik gelmesi

## Görsel yön (kullanıcı düzeltmesi)
Referans teklif PDF'i değil, **teklif-os uygulamasının arayüzü**: solda 468 px beyaz panel, "1 · Başlık" biçiminde açılır bölümler ve sağda soluk özet; sağda etiketli önizleme alanı; küçük rozetler; siyah etkin sekme; lime yalnız "sıra sizde" ve ana eylem. Numaralı belge, dikey çizgili değer sütunu ve kalın tarih kullanılmaz.

## İnceleme sonuçları
**Ekip iş akışı ve kod/güvenlik incelemesi yapıldı; giderilenler:** yanıt bekleyen not ve yeni brief panoda; onaylı içerikte dosya/kapak değişince onay düşer; eşzamanlı düzenleme 409 (sayaç `rv`), form yalnız değişen alanı gönderir; bayat onay revizyonu ezmez; iç not POST yanıtlarından da süzülür; kapatılan link girişle geri açılamaz; toplu yazım tek işlem (D1 ücretsiz sınırı); ekip müşteri linkini açınca giriş sayılmaz; gün Türkiye saatiyle döner; toplu ekleme serbest yazımları okur; aynı link uyarısı; paylaşım denetimi her linkte; arşivden dönüş; Esc koruması; ay adreste; ay tablosu; yedekten SQL.

**Açık:** gerçek Drive/Figma linkleriyle deneme; canlı Access denemesi; revizyondayken değişen metin müşteriye hemen görünür (yeni görsel sürümü paketle açılır); ekibe e-posta/kanal özeti.

**Müşteri gözüyle inceleme yapıldı; giderilenler:** çift dokunma ikinci içeriği onaylamaz; karar 15 dakika içinde geri alınır; onayla birlikte yazılan not iletilir; tam ekrandan çıkış; telefonda metin görünür; müşteriye "eksik" sayısı gösterilmez. **Eklenenler:** görselde işaret, son girişten beri, haftalık mesaj, takvimde sürükleme, Notion'dan taşıma ([TASIMA.md](TASIMA.md)).

**Bir ay baştan sona yaşandı (boş sistem → rapor); giderilenler:** formda yazılan cihazda taslak kalır; geri tuşu önce pencereyi kapatır; kaydedilemeyen tablo hücresi durur; ayın 20'sinden sonra boş marka gelecek ayla açılır; revizyonda ana eylem yeni sürüm; ekip "Müşteride", müşteri "Sizi bekliyor" görür; ekip rozeti ekibin işini sayar; panoda bütün markaların sıradaki yayınları; yayımlananlar toplu işaretlenir; müşteride boş sekme gizli.

**Son bağımsız inceleme (14 hata giderildi):** zamanlayıcı hatalı ya da çok hikâyeli markada diğerlerini bekletmez (25–30 marka simüle edildi); farklı tanımla ölçülen aylar kıyaslanmaz; cihazdaki taslaklar kişiye göre ayrı; toplu "yayımlandı" araya giren revizyonu ezmez; öneri iki kez plana eklenmez.

**Açık:** gerçek Instagram hesabı, gerçek D1, iOS Safari, ekran okuyucu ve gerçek Drive/Figma linkleri denenmedi; bildirimdeki "Geri al"a klavyeyle ulaşmak zor.

**Video:** Drive videosu hub'ın kendi oynatıcısında akar (`/v/{teslim}/{dosya}`, `src/video.js`). Oran, süre, kodek ve başlangıç bilgisi bir kez okunup `kayit` tablosunda `video` türüyle saklanır; ekip markayı açtıkça arkada tamamlanır. Kutu videonun oranındadır, kenarda boşluk kalmaz. Tarayıcı kodeği tanımazsa ya da bağlantı takılırsa Drive oynatıcısı aynı kutuda açılır.

**Önizleme turu:** Figma, klasör ve belgeler büyük açılır; dosyalar arası geçiş; yanıt gelmezse yardım; telefonda kaydırma tuzağı yok; Vimeo/YouTube/Figma kapağı kendiliğinden gelir; mesaj penceresinde e-posta. **Pilotta ilk bakılacak:** Drive klasör görünümü (`embeddedfolderview`), yayımlanmamış Slides, Figma dalı. Post türünde Drive videosu durağan görünür; oynaması için tür Reels olmalı.

**Son cila:** tek dil (tekli, link, onaylı), ne yapılacağını söyleyen hata mesajları, eski telefon tarayıcıları için yedekler, bildirimde Ctrl/⌘+Z ile geri alma. Gerçek iPhone ve eski Android denenmedi.

**Son hata avı:** iç not işaretinin düşmesi, ay tablosunda sessiz üstüne yazma, marka değişince kayıp hücre, tazelemede odak kaybı ve saat dilimi düzeltildi. Toplu yazma birkaç sorguya indi.

**Birlikte çalışma:** öncelik, strateji, marka ayarı ve takvimde aynı alanı iki kişi değiştirirse yazılan kaybolmaz, uyarı çıkar. Ay tablosunda boş olanlara tek seferde sorumlu yazılır. Eğilim grafiği yayımlanmamış ayların toplamlarını da gösteriyorsa ekip yayımlamadan önce görür.

**Rapor ve arayüz sadeleşti:** müşteri raporu en çok altı slayt; ekip sayıdan bağımsız üç iş seçer. Instagram tek tuşla ya da müşteriye giden linkle bağlanır. İçerik ekranı yalnız galeri; Şimdi'de işler görselleriyle, türüne göre. Aynı bilgiyi yineleyen listeler, sayaçlar ve ipuçları kalktı.

**Ana sayfa Notion girişine benzedi:** her markanın ilk ekranı eski hub'la aynı iskelette: kapak, logo, “Marka - Social Media HUB”, solda Aylık İçerik (İçerik Planları, Çekim Arşivi, Materyal Arşivi), sağda Strateji düğmeleri, altta HUB haritası. Bekleyen karar başlığın altında; bölümler üst sekmelerde de durur. Logo ve kapak marka ayarlarından verilir; kapak boşsa son içerikler görünür.

**Ana sayfa yalnız kapı:** müşteriden yazı isteyen öncelik formu kaldırıldı (öncelikler toplantıda konuşulur; ekip “Ayın odağı”na tek cümle yazar). Bekleyen işler başlığın altında küçük görsellerle, diğer işler kartlardan küçük satırlarla durur.
