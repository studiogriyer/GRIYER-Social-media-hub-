# Plan ve kararlar

## Fazlar
- [x] Faz 0 · İsteğin prompt'a çevrilmesi, mevcut hub'ların analizi
- [x] Faz 1 · Temel hub (Şimdi, İçerik, Takvim, Strateji, Dosyalar; onay akışı; önizleme; ekip panosu)
- [ ] Faz 2 · Bağımsız inceleme agentları ve düzeltmeler
- [ ] Faz 3 · Aylık rapor motoru
- [ ] Faz 4 · Rapor iyileştirme agentı
- [ ] Faz 5 · Cloudflare'da pilot marka (kullanıcı onayı gerekir)

## Kararlar
- **Tek mantık:** kurallar `cekirdek.js` içinde; demo ve Worker aynı kodu çalıştırır.
- **Tek tablo:** D1'de `kayit(tur,id,marka,veri)`. Alan eklemek göç gerektirmez.
- **Kişiye özel link:** şifre yok, ama her karar bir ada bağlı. Anahtar 192 bit; D1'de açık durur, çünkü ekip linki her ay yeniden gönderiyor. Yenileme eskisini anında kapatır.
- **Onay sürüme bağlı:** görsel ya da metin onaydan sonra değişirse içerik yeniden onaya döner.
- **Bildirim:** sunucu e-postası yerine hazır WhatsApp mesajı; ekibin bugünkü alışkanlığına oturur, kurulum istemez.
- **Boş bölüm müşteriye gösterilmez.**

## Sıradaki fikirler
- Görsel üzerinde nokta işaretleyerek yorum
- İngilizce müşteri arayüzü (marka ayarında `dil` alanı hazır)
- E-posta bildirimi (Cloudflare Email / Resend)
- Teklif sistemindeki kapsamın marka hedeflerine otomatik gelmesi

## Görsel yön (kullanıcı düzeltmesi)
Referans teklif PDF'i değil, **teklif-os uygulamasının arayüzü**: solda 468 px beyaz panel, "1 · Başlık" biçiminde açılır bölümler ve sağda soluk özet; sağda etiketli önizleme alanı; küçük rozetler; siyah etkin sekme; lime yalnız "sıra sizde" ve ana eylem. Numaralı belge, dikey çizgili değer sütunu ve kalın tarih kullanılmaz.
