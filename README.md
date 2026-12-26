# GRIYER · 04 Sosyal Medya

Sosyal medyası yönetilen markalar için müşteri portalı. Müşteri tek linkten içerikleri görür, onaylar ya da revizyon ister; ekip Drive/Figma linki yapıştırır, onaya gönderir ve aylık raporu yayımlar. Teklif sistemiyle (`griyer-os`) aynı mimari ve aynı görsel dil.

> Bu repo herkese açıktır. Müşteri adı, link, şifre ve gerçek veri buraya konmaz. Demo verisi uydurmadır.

| Belge | İçerik |
|---|---|
| [docs/KURULUM.md](docs/KURULUM.md) | Cloudflare kurulumu, adım adım |
| [docs/PROMPT.md](docs/PROMPT.md) | Ürün tanımı ve kabul kriterleri |
| [docs/PLAN.md](docs/PLAN.md) | Yapılanlar, kararlar, sıradaki işler |

```
npm install
npm test          # iş kuralları, gizlilik, link tanıma
npm run yerel     # http://localhost:8787 (gerçek _worker.js, yerel veritabanı)
npm run derle     # src/ -> yayin/ (yüklenecek klasör) ve yayin-demo/index.html
```

- `src/cekirdek.js` bütün iş kuralları; Worker da demo da bunu çağırır
- `src/baglanti.js` link → önizleme
- `src/worker.js` kimlik doğrulama, API, güvenlik başlıkları
- `src/arayuz/` ekranlar · `src/rapor/` rapor motoru · `src/demo/` uydurma veri
- `yayin/` derlenmiş hâl; elle düzenlenmez
