# Kurulum

İki yol var. **Yol A** zamanlayıcıyı da içerir (raporlar kendiliğinden hazırlanır). **Yol B** `griyer-os` gibi sürükle-bırak ile çalışır; raporu ekip düğmeyle başlatır.

## 1. Veritabanı (iki yolda da)
1. Cloudflare → Storage & databases → D1 → **Create**, ad: `griyer-hub`. (Teklif sisteminin veritabanını kullanmayın; ayrı kalsın.)
2. Açılan veritabanında **Console** → `sunucu/sema.sql` içeriğini yapıştırıp çalıştırın.

## 2A. Workers ile (önerilen)
1. `wrangler.toml` içindeki `database_id` alanına D1 kimliğini yazın.
2. `npm install && npm run derle && npx wrangler deploy`
3. `npx wrangler secret put EKIP_SIFRE` → en az 12 karakter.

## 2B. Pages ile sürükle-bırak
1. Workers & Pages → Create → Pages → **Upload assets**, ad: `griyer-hub`, `yayin/` klasörünün içini yükleyin.
2. Settings → Bindings → **D1 database**, değişken adı `DB`, veritabanı `griyer-hub`.
3. Settings → Variables and Secrets → `EKIP_SIFRE` (Secret, en az 12 karakter).
4. Yeni ayarların geçerli olması için bir kez daha yükleyin.

## 3. Ekip girişi
Başlangıçta `/ekip` adresine ad ve ekip şifresiyle girilir. Şifre yerine e-posta ile giriş isterseniz:
1. Zero Trust → Access → Applications → Self-hosted. Adres: hub alan adı, **yol: `ekip`**. Müşteri yolu `/m/*` ve `/api/*` Access'in dışında kalmalı; yoksa müşteriler giriş ekranı görür.
2. `ACCESS_TAKIM` (örn. `takim-adi`) ve `ACCESS_AUD` (uygulamanın AUD etiketi) değişkenlerini ekleyin. `/ekip` açıldığında oluşan Access çerezi API isteklerinde de gelir, Worker imzasını kendisi doğrular; Access çerezi yoksa şifreye düşer. Yalnız Access isterseniz `EKIP_SIFRE`yi silin.
3. Access uygulamasının ayarlarında **Cookie Path Attribute kapalı** olmalı; açıksa çerez `/api` isteklerine ulaşmaz.
4. Şifreyle giriş açık kalacaksa: Security → WAF → Rate limiting, yol `/api/giris`, IP başına dakikada 10 istek.

## 4. Font
`griyer-os` içindeki `SuisseIntl-Regular.otf`, `SuisseIntl-Medium.otf`, `SuisseIntl-SemiBold.otf` dosyalarını yüklemeden önce `yayin/fonts/` içine kopyalayın. Lisanslı olduğu için repoya girmez (`.gitignore` engeller). Konmazsa Inter kullanılır.

## 5. İlk marka
`/ekip` → **+ Marka** → **Müşteri linki** → kişiye özel link → WhatsApp mesajı hazır gelir.

İlk gün geçmişi taşımaya çalışmayın: ayın **Drive plan klasörünü** "Ayın odağı → Düzenle" alanına yapıştırmak yeterli; klasörün içi sayfada açılır. İçerikleri "Toplu ekle" ile sonradan ayırabilirsiniz.

## 6. Drive ve Figma paylaşımı
Hub linki kaydederken müşterinin açıp açamadığını oturumsuz dener. "Müşteri açamıyor" derse: Drive → Paylaş → *Bağlantıya sahip olan herkes · Görüntüleyen*; Figma → Share → *Anyone with the link · can view*.

## Yedek ve geri dönüş
- Ekip ana sayfası → **Yedek al**: bütün veriyi JSON indirir (müşteri anahtarlarını içerir, paylaşmayın).
- Kod geri dönüşü: Cloudflare → Deployments → önceki sürüm → Rollback. Veriye dokunmaz.
- Yedeği geri yükleme: `node araclar/yedekten-sql.mjs yedek.json > geri.sql`, sonra `npx wrangler d1 execute griyer-hub --remote --file geri.sql`. Aynı kimlikli kayıtların üstüne yazar, sonradan eklenenleri silmez.
- D1 Time Travel son günlere dönmeyi sağlar.
