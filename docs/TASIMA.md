# Notion'dan taşıma

Bir müşterinin Notion'daki hub'ını yeni sisteme taşır. Notion'a hiçbir şey yazmaz ve silmez; orası olduğu gibi kalır.

**Önce tek marka taşıyın.** Az sayfalı ve ekibin iyi bildiği bir müşteri seçin. Bir ay kullanın, sonra diğerlerine geçin. Taşınan marka doğru görünene kadar müşteriye link göndermeyin.

## 1. Notion'dan dışa aktarın
1. Müşterinin hub ana sayfasını açın. Bütün çalışma alanını değil, **yalnız o müşterinin sayfasını**.
2. Sağ üstte **••• → Export**.
3. Biçim: **Markdown & CSV**. Veritabanları, alt sayfalar ve "alt sayfalar için klasör oluştur" seçenekleri açık olsun.
4. İnen zip'i açın. İçinden adı `…Part-1.zip` ile biten ikinci bir zip çıkarsa onu da açın.
5. Klasörü bilgisayarınızda, bu projenin **dışında** bir yere koyun. Şifre sayfaları varsa düz metin olarak bu klasörün içindedir.

## 2. Önce bakın, bir şey yazmadan
```
node araclar/notiondan.mjs "KLASÖRÜN YOLU" --prova --diger-markalar "Müşteri A,Müşteri B"
```
`--diger-markalar` alanına diğer müşterilerin adlarını yazın. Şablondan kalmış adlar böyle yakalanır.

Özette şu bölümlere bakın:

| Bölüm | Ne yapmalı |
|---|---|
| Müşteri linki açarsa hemen görecekleri | Müşterinin görmesini istemediğiniz bir şey varsa Notion'da düzeltip yeniden dışa aktarın |
| Şifre bulundu | Taşınmadı. Şifre yöneticisine alın, Notion'dan silin ve şifreyi değiştirin |
| Dikkat | Aynı klasöre bağlı aylar, başka müşteri adı, uzak tarih. Tek tek kontrol edin |
| Anlaşılamayanlar | Hiçbiri taşınmadı. Önemli olanı Notion'da düzeltin ya da sonra hub'a elle ekleyin |

Sık gereken ekler:
- Ayların yılı yazmıyorsa: `--yil 2026`. Yılı yazmayan **bütün** aylara uygulanır; iki ayrı yıl varsa önce Notion'da yılı yazın.
- `03/04/2026` gibi tarihler belirsiz çıkarsa: `--tarih-sirasi gun-ay` ya da `--tarih-sirasi ay-gun`.
- Marka adı yanlış çıkarsa: `--marka "Doğru Ad"`. Onaylayan kişi: `--kisi "Ad"`.
- Bir tablo tanınmazsa: `--tur "Tablo adı=icerik"` (ya da `etkinlik`, `dosya`, `plan`, `rapor`).

## 3. Dosyayı hazırlayın
Marka hub'da zaten varsa hemen öncesinde hub'dan **Yedek al** deyin ve komuta `--onceki yedek.json` ekleyin. Böylece hub'daki hiçbir düzenlemenin üstüne yazılmaz.
```
node araclar/notiondan.mjs "KLASÖRÜN YOLU" --cikti ozel/tasima.json --diger-markalar "Müşteri A,Müşteri B"
node araclar/yedekten-sql.mjs ozel/tasima.json > ozel/tasima.sql
```
`tasima.json` ve `tasima.sql` müşteri linkinin anahtarını içerir. Paylaşmayın. İş bitene kadar silmeyin; aynı dosyaya yeniden yazınca link değişmez.

## 4. Yükleyin
Önce yerelde deneyin ya da hub'dan **Yedek al** deyin. Sonra:
```
npx wrangler d1 execute griyer-hub --remote --file ozel/tasima.sql
```

## 5. Kontrol edin
1. `/ekip` → marka → planlar, içerikler, takvim, dosyalar.
2. Müşteri linkini gizli pencerede açın: başka müşteri adı, iç not ya da açılmayan dosya var mı?
3. Drive linkleri "bağlantıya sahip olan herkes" ile açılıyor mu? Araç bunu denemez.
4. Doğruysa linki müşteriye gönderin. Notion sayfasını hemen silmeyin.

Bitince dışa aktarım klasörünü ve zip'leri silin.

## Ne neye dönüşür
| Notion'da | Hub'da |
|---|---|
| Ay başlığı + Drive klasörü | O ayın plan klasörü |
| Yayın takvimi kaydı, tarihli plan satırı | İçerik ve dosyaları |
| Strateji: ton, hedef kitle, sütunlar, odak, platform | Marka bilgileri |
| Özel günler, etkinlik takvimi | Etkinlik |
| Rapor, sunum, arşiv linkleri | Dosyalar |

- Tarihi geçmiş içerik **yayında**, diğerleri **taslak** gelir. Geçmiş içerik gerçekten yayınlanmamış olabilir; durumunda ❌, ⏳, revizyon, askıda yazanlar bu yüzden taslak yapılır. Müşteriye kendiliğinden onaya açılan bir şey yoktur.
- Taslaklar müşteriye görünmez. Plan klasörleri, dosyalar, etkinlikler ve strateji metinleri **görünür**.
- İçerik sayfasındaki düz metin paylaşım metni sayılır. "Notlar", "Revizyon", "Brief" başlığının altı iç nota gider.
- Şifre geçen satırla birlikte o bölümün kalanı da atılır. Fazla atmış olabilir; özette satır sayısı yazar.

## Yeniden çalıştırma
Aynı sayfa hep aynı kimliği alır, kopya oluşmaz. Ama `--onceki` olmadan yüklemek, hub'da sonradan yaptığınız düzenlemeleri Notion'daki eski hâline çevirir. Hub'da sildiğiniz kayıtlar da geri gelir. Notion'da sayfası olmayan bir satırın adını ya da tarihini değiştirirseniz yeni kayıt sayılır.

## Bilinen sınırlar
- Notion **düğmeleri** ve hedefleri dışa aktarımda bulunmayabilir. Strateji sayfaları yalnız düğmeyle açılıyorsa klasörde olup olmadıklarına bakın.
- Notion'a yüklenmiş görsel ve dosyalar taşınmaz; hub link ister. Özet hepsini adıyla yazar.
- Görselin içindeki yazı okunmaz; şifre ya da başka marka adı görselde duruyorsa araç fark etmez.
- Başka müşterinin adı yalnız sizin yazdığınız listeyle aranır.

**Dışa aktarma biçimi hakkında:** gerçek Notion dışa aktarımlarından oluşan iki açık örnekle ([obsidian-importer testleri](https://github.com/obsidianmd/obsidian-importer/tree/master/tests/notion)) karşılaştırıldı. Doğrulananlar: iç içe zip, dosya adındaki 32 haneli kimlik, veritabanı için `.csv` ve `_all.csv`, sayfa başındaki "Alan: değer" satırları, İngilizce tarih biçimi, HTML sayfa ve özellik yapısı. **Doğrulanamayanlar:** CSV'de tarih aralığının yazımı (`→`), Türkçe arayüzde tarih ve seçenek adları, HTML içindeki veritabanı tablosu, yorumların HTML'de nasıl durduğu ve kimliksiz klasör adları. Araç ilk üçünü ve kimliksiz klasörleri okumaya çalışır; yorumları ayrıca tanımaz. Bu yüzden Markdown & CSV önerilir ve ilk markada özet dikkatle okunmalıdır.
