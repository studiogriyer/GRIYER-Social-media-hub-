# Kurulum

Mac'te Terminal ile tek komut. İlk kurulum 5–10 dakika sürer; **güncelleme de aynı komuttur**.

## 1. Kurulum (Mac)
1. **Node.js** kurun: [nodejs.org](https://nodejs.org) → **LTS** → indirilen dosyayı açıp ilerleyin. (Bir kez yapılır. macOS 13.5 ya da yenisi gerekir.)
2. **Terminal**'i açın: `Cmd + Boşluk` → `Terminal` → Enter.
3. Şunu yapıştırıp Enter'a basın. Dosyaları ev klasörünüzde `griyer-hub` içine indirir ve kurulumu başlatır:

   ```
   mkdir -p ~/griyer-hub && curl -fL https://github.com/studiogriyer/GRIYER-Social-media-hub-/archive/refs/heads/claude/social-media-hub-page-873mq8.tar.gz | tar xz --strip-components=1 -C ~/griyer-hub && cd ~/griyer-hub && npm run kur
   ```
4. Tarayıcı açılırsa Cloudflare sayfasında izin verin ve Terminal'e dönün.
5. Kurulacak hesabı ve yapılacakları okuyun, doğruysa Enter'a basın. (Hesapta hiç `workers.dev` adresi yoksa bir ad seçmeniz istenir; ne yazacağınız ekranda anlatılır.)
6. Ekranda çıkan **ekip şifresini** şifre yöneticinize kaydedin; bir daha gösterilmez.
7. Sonda yazan adresi açın: `https://griyer-hub.….workers.dev/ekip`

Komut kendi `griyer-hub` veritabanını açar; teklif sistemine (`griyer-os`) dokunmaz, hiçbir şeyi silmez. Yarıda kalırsa yeniden çalıştırın, kaldığı yerden sürer.

**Önce yalnız bakmak isterseniz** 3. maddedeki komut yerine bunu yapıştırın. Dosyaları indirir, Cloudflare'da hiçbir şeyi değiştirmez:

```
mkdir -p ~/griyer-hub && curl -fL https://github.com/studiogriyer/GRIYER-Social-media-hub-/archive/refs/heads/claude/social-media-hub-page-873mq8.tar.gz | tar xz --strip-components=1 -C ~/griyer-hub && cd ~/griyer-hub && npm install --cache .npm-onbellek && npm run kur -- --prova
```
Bu Mac'te Cloudflare'a daha önce girilmediyse "Cloudflare girişi yok" deyip biter; bu normaldir. Asıl kurulum da aynı listeyi gösterir ve siz Enter'a basmadan hiçbir şeyi değiştirmez.

## 2. Güncelleme
3. maddedeki komutu yeniden yapıştırın. Veriler, şifreler, panelden eklediğiniz değişkenler ve fontlar yerinde kalır. Yeni sürümden önce hub'dan **Yedek al**mak iyi alışkanlıktır.

`wrangler.yerel.toml` dosyası bu Mac'in Cloudflare kimliklerini tutar ve repoya girmez. Kaybolursa komut hesabınızdaki kurulumu bulup dosyayı yeniden yazar.

## 3. İlk marka
`/ekip` → **+ Marka** → **Müşteri linki** → kişiye özel link → WhatsApp mesajı hazır gelir.

İlk gün geçmişi taşımaya çalışmayın: ayın **Drive plan klasörünü** "Ayın odağı → Düzenle" alanına yapıştırmak yeterli; klasörün içi sayfada açılır. İçerikleri "Toplu ekle" ile sonradan ayırabilirsiniz.

**Paylaşım izni:** Hub, linki kaydederken müşterinin açıp açamadığını oturumsuz dener. "Müşteri açamıyor" derse: Drive → Paylaş → *Bağlantıya sahip olan herkes · Görüntüleyen*; Figma → Share → *Anyone with the link · can view*.

### Aylık planı Drive'dan almak
**İçerik → Drive'dan planı al** → linkleri yapıştırın → ayı seçip **Planı oku** → kontrol edin → ekleyin. Üç yol var:

- **Bütün aylar:** Notion'daki "Monthly Content Plans" sayfasında her şeyi seçip kopyalayın, kutuya yapıştırın. Hub linkleri ayıklar, ayları sıralar. Düğme ya da gömme olarak duran linkler kopyalanmaz; onları tek tek ekleyin.
- **Üst klasör:** markanın bütün aylarını barındıran Drive klasörünün linki. Yeni ay açılınca **Yeni ay var mı?** yeter.
- **Tek ay:** o ayın `05_Plan` klasörünün linki. Plan PDF'i içindeyse ayrıca link gerekmez.

Aylar markada saklanır, bir daha link istenmez. Paylaşım "Bağlantıya sahip olan herkes" olmalı. Okuma sizin tarayıcınızda yapılır (ay başına yaklaşık bir dakika); pencereyi açık tutun. Yeni ay taslak olarak eklenir, müşteri "Onaya gönder" demeden görmez. Üç aydan eski planda **Bu ay yayımlandı** işaretli gelir: içerikler onay istenmeden arşive girer ve müşteri görür.

| Klasörde | Hub'da |
|---|---|
| `Marka_Kasım_2026_v2.pdf` | Ay, içerik numaraları, metinler, görseller. Birden çok PDF varsa son sürüm. |
| `01_….mp4`, `07_….mov` | Aynı numaralı içeriğin videosu |
| `04_1.jpg`, `04_2.jpg` | PDF'ten kesilen görsellerin yerine asıl dosyalar (isteğe bağlı) |
| `29 Ekim Story/` | Ayrı bir hikâye; tarihi klasör adından |
| `02_Carousel_…/1.jpg, 2.mp4` | O içeriğin kareleri, sırasıyla |
| `03_Carousel-2.mp4` | Kaydırmalının 2. karesi |
| `…_v2`, `Revizyon/` | En yeni sürüm alınır |
| `…_EN`, `…_FR`, `…_GER` | Türkçesi varsa eklenmez, satırda yazar |
| `x`, `eski`, `arşiv`, `alternatif` klasörleri | Bakılmaz |
| Numarasız dosya | Adı tek bir metinde geçiyorsa önerilir, yoksa "Eşleşmeyen dosyalar"da siz seçersiniz |

- Video: H.264 (mp4), AAC ses, 10-15 Mbps. Her orandaki video kendi oranında açılır; boyut seçmeniz gerekmez. HEVC bazı bilgisayarlarda Drive oynatıcısıyla açılır, hub yükleyince uyarır.
- PDF'te her içerik bir sayfa, başlık `01_İçerik Metni` biçiminde olmalı. Videolu kaydırmalıda karenin üstüne "video" yazın; video o sıraya oturur.
- PDF'i Figma'dan **doğrudan** dışa aktarın. Önizleme'de küçültülen ya da yeniden yazdırılan PDF resme döner; hub onu da okur ama bir iki harf hatası olabilir. "PDF'teki yazıyla karşılaştır" bunun için.
- Yeni sürüm gelince (v3) aynı işlemi tekrarlayın: değişmeyene dokunulmaz, değişen "yeni sürüm" olarak gelir, hub'da elle düzelttiğiniz metin için uyarır.
- Kesilen görseller hub'ın veritabanında durur: yeni ayda marka başına yaklaşık 10 MB, arşiv aylarında daha az. Ücretsiz planın sınırı 500 MB'tır.

## 4. Font
`griyer-os` içindeki `SuisseIntl-Regular.otf`, `SuisseIntl-Medium.otf`, `SuisseIntl-SemiBold.otf` dosyalarını `griyer-hub/yayin/fonts/` içine kopyalayıp `npm run kur` çalıştırın. Lisanslı olduğu için repoya girmez (`.gitignore` engeller). Konmazsa Inter kullanılır.

## 5. Şifreler
| Ad | Ne işe yarar | Değiştirmek |
|---|---|---|
| `EKIP_SIFRE` | `/ekip` girişi, en az 12 karakter | `cd ~/griyer-hub && npx wrangler secret put EKIP_SIFRE -c wrangler.yerel.toml` → yeni şifreyi yapıştırın. Herkes yeniden giriş yapar. |
| `IG_SIFRE` | Rapor için kaydedilen Instagram anahtarlarını kilitler | **Değiştirmeyin.** Değişirse bütün Instagram hesapları yeniden bağlanır. |

İkisini de kurulum üretir, varsa dokunmaz. Instagram bağlantısı ve aylık rapor: [RAPOR.md](RAPOR.md).

Şifreyle giriş açık kaldıkça deneme sayısını sınırlayın (kendi alan adınızda): Security → WAF → Rate limiting, yol `/api/giris`, IP başına dakikada 10 istek.

## 6. E-posta ile giriş (Access, isteğe bağlı)
Kendi alan adınızı kullanın: Workers & Pages → `griyer-hub` → Settings → Domains & Routes → Add.
1. Zero Trust → Access → Applications → Self-hosted. Adres: hub alan adı, **yol: `ekip`**. `/m/*` ve `/api/*` Access'in dışında kalmalı; yoksa müşteriler giriş ekranı görür.
2. `griyer-hub` → Settings → Variables and Secrets: `ACCESS_TAKIM` (örn. `takim-adi`) ve `ACCESS_AUD` (uygulamanın AUD etiketi). `/ekip` açıldığında oluşan Access çerezi API isteklerinde de gelir, Worker imzasını kendisi doğrular; çerez yoksa şifreye düşer.
3. Access uygulamasının ayarlarında **Cookie Path Attribute kapalı** olmalı; açıksa çerez `/api` isteklerine ulaşmaz.
4. Yalnız Access isterseniz `EKIP_SIFRE`yi silin. Sonraki güncellemede "Yeni şifre üretilsin mi?" sorusuna **H** deyin.

## Yedek ve geri dönüş
- **Yedek:** Ekip ana sayfası → **Yedek al**. Bütün veriyi JSON indirir (müşteri anahtarlarını içerir, paylaşmayın). Instagram anahtarları, rapor görselleri ve plandan kesilen görseller yedeğe girmez (planın aslı Drive'da kalır); geri yükledikten sonra hesapları yeniden bağlayın, eski raporlar görselsiz açılır.
- **Kod geri dönüşü:** Cloudflare → Workers & Pages → `griyer-hub` → Deployments → önceki sürüm → Rollback. Veriye dokunmaz.
- **Yedeği geri yükleme:** aynı kimlikli kayıtların üstüne yazar, sonradan eklenenleri silmez. Yükleme bitene dek hub kısa süre yanıt vermeyebilir.

  ```
  cd ~/griyer-hub
  node araclar/yedekten-sql.mjs "$(ls -t ~/Downloads/griyer-hub-yedek-*.json | head -1)" > geri.sql &&
  npx wrangler d1 execute griyer-hub --remote -c wrangler.yerel.toml --file geri.sql
  ```
  İndirilenler klasöründeki **en yeni** yedeği yükler; başka bir günü istiyorsanız tırnak içine o dosyanın adını yazın. Sorulursa `y` yazıp Enter'a basın. Bitince `geri.sql` dosyasını silin; müşteri anahtarlarını içerir.
- **Son günlere dönme:** D1 Time Travel (Cloudflare → D1 → `griyer-hub` → Time Travel).

## Yedek yol: Terminal'siz, sürükle-bırak (Pages)
Komut çalışmazsa kullanın. Zamanlayıcı yoktur: raporu ekip düğmeyle başlatır. "Drive'dan planı al" da bu yolla çalışmaz; okuma araçları `npm run kur` sırasında eklenir. Terminal kurulumuyla birlikte değil, onun yerine kullanın.
1. GitHub repo sayfası → dal seçiciden `claude/social-media-hub-page-873mq8` → **Code → Download ZIP** → açın.
2. Cloudflare → Storage & databases → D1 → **Create**, ad `griyer-hub` (teklif sisteminin veritabanını kullanmayın) → **Console** → `sunucu/sema.sql` içeriğini yapıştırıp çalıştırın.
3. Workers & Pages → Create → Pages → **Upload assets**, ad `griyer-hub` → `yayin/` klasörünün içini yükleyin. (Fontları önce `yayin/fonts/` içine koyun.)
4. Settings → Bindings → **D1 database**: değişken adı `DB`, veritabanı `griyer-hub`.
5. Settings → Variables and Secrets → Secret olarak `EKIP_SIFRE` (en az 12 karakter) ve `IG_SIFRE` (şifre yöneticisinden rastgele 40+ karakter; sonradan değiştirmeyin).
6. Ayarların geçerli olması için `yayin/` içini bir kez daha yükleyin. Güncelleme: yeni ZIP'in `yayin/` içini yükleyin.

## Sorun çıkarsa
| Ekranda | Yapılacak |
|---|---|
| `command not found: npm` | Node.js'i kurun, Terminal'i kapatıp açın. |
| `404` (indirirken) ya da `Missing script: "kur"` | Komuttaki dal adı GitHub'da artık yok ya da repo özel yapılmış. Dal `main`e birleştirildiyse komutta `claude/social-media-hub-page-873mq8` yerine `main` yazın. Repo özelse GitHub sayfasından **Code → Download ZIP** ile indirip klasörde `npm run kur` çalıştırın. |
| "başka bir Cloudflare hesabına kurulmuş" | `npx wrangler logout`, sonra `npm run kur` ile doğru e-postadan girin. |
| "BOŞ bir veritabanı açılır" | Enter'a basıp vazgeçin; önce doğru hesapta olduğunuzu ve D1'de `griyer-hub` olduğunu denetleyin. |
| "adres henüz yanıt vermiyor" | Yeni adres birkaç dakikada açılır; bekleyip tarayıcıda deneyin. |
| Başka hata | Komutu yeniden çalıştırın; sürerse ekrandaki "Ayrıntı" bölümünü iletin. |
