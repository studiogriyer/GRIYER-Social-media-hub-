// Aynı senaryo gerçek Worker (D1 yerine sqlite) üzerinden koşar: kimlik, gizlilik, onay kuralları.
import test from 'node:test'; import a from 'node:assert/strict';
import { istek } from '../src/cekirdek.js'; import { bellekDepo } from '../src/depo.js';
import worker from '../src/worker.js'; import { d1, varliklar } from '../araclar/yerel.mjs';
const env = { DB: d1(), ASSETS: varliklar, EKIP_SIFRE: 'cok-gizli-ekip-sifresi' };
let cerez = '';
const cagir = async (y, yol, g, h = {}) => { const r = await worker.fetch(new Request('https://hub.test/api/' + yol, { method: y, headers: { 'x-hub': '1', ...h }, body: y === 'GET' ? undefined : JSON.stringify(g || {}) }), env, {}); return { kod: r.status, v: await r.json(), h: r.headers }; };
const ekip = (y, yol, g) => cagir(y, yol, g, { cookie: cerez }), mus = k => (y, yol, g) => cagir(y, yol, g, { 'x-hub-anahtar': k });
let A, B, ma, mb, i1; const notlu = o => o.isler.filter(x => x.metin && x.ne !== 'revizyon');

const kapat = (kim, ay = '2027-01', g = {}) => kim('POST', `donem/${A.id}/${ay}/karar`, g), durumu = async () => (await ekip('GET', 'marka/' + A.id)).v.icerikler.find(x => x.id === i1.id).durum;

test('girişsiz ve yanlış şifreyle erişim yok', async () => {
  a.equal((await cagir('GET', 'markalar')).kod, 401); a.equal((await cagir('POST', 'giris', { sifre: 'x' })).kod, 401);
  a.equal((await cagir('GET', 'markalar', null, { cookie: 'hub_ekip=e30.AAAA' })).kod, 401);
  a.equal((await cagir('GET', 'markalar', null, { 'cf-access-jwt-assertion': 'a.b.c' })).kod, 401);
  const g = await cagir('POST', 'giris', { ad: 'Test', sifre: env.EKIP_SIFRE }); a.equal(g.kod, 200); cerez = g.h.get('set-cookie').split(';')[0]; a.match(g.h.get('set-cookie'), /HttpOnly; Secure/);
});
test('CSRF başlığı olmadan yazma reddedilir', async () => { const r = await worker.fetch(new Request('https://hub.test/api/marka', { method: 'POST', headers: { cookie: cerez }, body: '{"ad":"X"}' }), env, {}); a.equal(r.status, 403); });
test('marka, link ve içerik kurulur', async () => {
  A = (await ekip('POST', 'marka', { ad: 'A', kisi: 'Ayşe' })).v; B = (await ekip('POST', 'marka', { ad: 'B' })).v;
  const p = (await ekip('GET', 'marka/' + A.id)).v; a.match(p.baglantilar[0].anahtar, /^[\w-]{32}$/); ma = mus(p.baglantilar[0].anahtar); mb = mus((await ekip('GET', 'marka/' + B.id)).v.baglantilar[0].anahtar);
  const t = (await ekip('POST', `marka/${A.id}/toplu`, { satirlar: [{ ay: '2027-01', baslik: 'Bir', metin: 'm', icNot: 'GİZLİ', linkler: ['https://a.com/1.jpg'] }, { ay: '2027-01', baslik: 'TASLAK-İKİ' }] })).v; i1 = t.icerikler[0]; a.equal(t.teslimler.length, 1);
});
test('müşteri taslağı, iç notu, anahtarı ve başka markayı göremez', async () => {
  let r = await ma('GET', 'marka/' + A.id); a.equal(r.v.icerikler.length, 0); a.equal(r.v.teslimler.length, 0);
  a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'x' })).kod, 404);
  await ekip('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'İÇ-YORUM', ic: true });
  await ekip('POST', `marka/${A.id}/gonder`, { idler: [i1.id] });
  r = await ma('GET', 'marka/' + A.id); const s = JSON.stringify(r.v); a.equal(r.v.icerikler.length, 1);
  for (const g of ['GİZLİ', 'İÇ-YORUM', 'TASLAK-İKİ', 'anahtar']) a.ok(!s.includes(g), g);
  a.equal((await mb('GET', 'marka/' + A.id)).kod, 403); a.equal((await mb('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 1 })).kod, 403);
  for (const [y, yol] of [['GET', 'markalar'], ['GET', 'yedek'], ['PUT', 'icerik/' + i1.id], ['DELETE', 'icerik/' + i1.id], ['POST', 'marka'], ['PUT', 'marka/' + A.id], ['POST', 'baglanti']]) a.equal((await ma(y, yol, {})).kod, 404, yol);
});
test('karar paket gönderilene dek taslaktır; revizyon paketle gider, paketle döner', async () => {
  const al = async () => (await ma('GET', 'marka/' + A.id)).v, ic = async () => (await al()).icerikler[0];
  a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'revizyon', surum: 1 })).kod, 400); a.match((await kapat(ma)).v.hata, /1 içeriğe henüz/);
  let r = await ma('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 1, guncel: (await ic()).guncel }); a.equal(r.v.icerik.durum, 'onayda'); a.equal(r.v.icerik.isaret.tur, 'onay');
  // Onay kesindir: karar, not ve işaret değişmez; içerik değişirse yeniden bakılır.
  for (const g of [{ tur: 'revizyon', metin: 'x', surum: 1 }, { tur: 'not', metin: 'x' }, { tur: 'yorum', metin: 'x' }]) a.equal((await ma('POST', `icerik/${i1.id}/olay`, { ...g, guncel: (await ic()).guncel })).kod, 409); await ekip('PUT', 'icerik/' + i1.id, { saat: '11:11' });
  r = await ma('POST', `icerik/${i1.id}/olay`, { tur: 'revizyon', surum: 1, metin: 'daha açık', guncel: (await ic()).guncel }); a.equal(r.v.icerik.isaret.kim, 'Ayşe'); a.ok(!r.ham?.includes('"bag"')); a.ok(!(await al()).olaylar.some(o => o.tur === 'revizyon'), 'gönderilmeden kesinleşmez');
  a.deepEqual((await kapat(ma)).v, { onay: 0, revizyon: 1 }); a.equal((await kapat(ma)).kod, 409); let p = await al(); a.equal(p.icerikler[0].durum, 'revizyon'); a.equal(p.donemler[0].revizyon, 1); a.equal(p.olaylar.filter(o => o.tur === 'revizyon')[0].metin, 'daha açık');
  a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 1, guncel: p.icerikler[0].guncel })).kod, 409); a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'bir de şu' })).kod, 409);
  await ekip('POST', 'teslim', { marka: A.id, icerik: i1.id, url: 'https://a.com/2.jpg', yeniSurum: true });
  p = await al(); a.equal(p.icerikler[0].durum, 'revizyon'); a.ok(!JSON.stringify(p).includes('a.com/2.jpg') && !p.olaylar.some(o => o.tur === 'surum'), 'ara sürüm müşteriye görünmez'); a.equal((await ekip('POST', `icerik/${i1.id}/durum`, { durum: 'onayda' })).kod, 409);
  await ekip('POST', `marka/${A.id}/gonder`, { idler: [i1.id] }); p = await al(); a.equal(p.icerikler[0].durum, 'onayda'); a.equal(p.icerikler[0].isaret, undefined); a.ok(JSON.stringify(p).includes('a.com/2.jpg'));
  a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 1, guncel: p.icerikler[0].guncel })).kod, 409);
  r = await ma('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 2, guncel: p.icerikler[0].guncel }); a.ok(!('icNot' in r.v.icerik) && !('sorumlu' in r.v.icerik), 'POST yanıtında iç not');
  // Karardan sonra içerik değişirse o karar düşer, paket kapanmaz.
  await ekip('PUT', 'icerik/' + i1.id, { saat: '12:00' }); a.equal((await kapat(ma)).kod, 409); await ma('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 2, guncel: (await ic()).guncel }); a.equal((await kapat(ma)).v.onay, 1); p = await al(); a.equal(p.icerikler[0].durum, 'onayli'); a.equal(p.donemler[0].revizyon, 1); a.equal(p.olaylar.filter(o => o.tur === 'onay')[0].kim, 'Ayşe');
  const g0 = p.icerikler[0].guncel, s1 = (await ekip('PUT', 'icerik/' + i1.id, { sorumlu: 'x' })).v; a.equal(s1.durum, 'onayli'); a.equal(s1.guncel, g0, 'görünmeyen alan müşteriyi eskitmez');
  a.equal((await ekip('PUT', 'icerik/' + i1.id, { metin: 'yeni metin' })).v.durum, 'onayda');
  a.equal((await ekip('POST', `icerik/${i1.id}/durum`, { durum: 'onayli' })).kod, 400);
});
test('izleyen karar veremez; yenilenen link kapanır; arşivli marka kapanır', async () => {
  const k = (await ekip('POST', 'baglanti', { marka: A.id, ad: 'İzleyen', rol: 'izle' })).v, iz = mus(k.anahtar);
  a.equal((await iz('GET', 'marka/' + A.id)).kod, 200); a.equal((await iz('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 2 })).kod, 403); a.equal((await kapat(iz)).kod, 403); a.equal((await kapat(mb)).kod, 403); a.equal((await ma('POST', `donem/${A.id}/2027-01/geriAc`)).kod, 404); a.equal((await iz('PUT', `donem/${A.id}/2027-02`, { odak: 'x' })).kod, 403);
  await ekip('POST', `baglanti/${k.id}/yenile`); a.equal((await iz('GET', 'ben')).kod, 401);
  a.equal((await ma('PUT', `donem/${A.id}/2027-02`, { odak: 'ele geçirme' })).kod, 403);
  await ekip('PUT', 'marka/' + B.id, { arsiv: true }); a.equal((await mb('GET', 'ben')).kod, 401);
});
test('geçersiz girdiler', async () => {
  a.equal((await ekip('POST', 'teslim', { marka: A.id, url: 'javascript:alert(1)' })).kod, 400);
  a.equal((await ekip('POST', 'icerik', { marka: A.id, baslik: 'x', ay: '2027-13' })).kod, 400);
  a.equal((await ekip('POST', 'icerik', { marka: 'yok', baslik: 'x', ay: '2027-01' })).kod, 404);
  a.equal((await ekip('DELETE', 'marka/' + A.id, { onay: 'yanlış' })).kod, 400);
});
test('uygulama yolları ve güvenlik başlıkları', async () => { const r = await worker.fetch(new Request('https://hub.test/m/abc'), env, {}); a.equal(r.status, 200); a.match(await r.text(), /uygulama\.js/); a.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/); a.match(r.headers.get('x-robots-tag'), /noindex/); });

test('eşzamanlı düzenleme veri kaybettirmez; bayat onay revizyonu ezmez', async () => {
  const al = async () => (await ekip('GET', 'marka/' + A.id)).v.icerikler.find(x => x.id === i1.id);
  const e = await al(); a.equal((await ekip('PUT', 'icerik/' + i1.id, { metin: 'birinci', rv: e.rv })).kod, 200); a.equal((await ekip('PUT', 'icerik/' + i1.id, { saat: '10:00', rv: e.rv })).kod, 409); a.equal((await al()).metin, 'birinci');
  const g = (await al()).guncel; a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'revizyon', metin: 'fiyat hatalı', surum: 2, guncel: g })).kod, 200); await kapat(ma);
  a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 2, guncel: g })).kod, 409); a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 2 })).kod, 409);
});
test('onaylı içeriğin dosyası silinince ya da kapağı değişince onay düşer; ekip dışarıdan gelen kararla paketi kapatır', async () => {
  await ekip('POST', `marka/${A.id}/gonder`, { idler: [i1.id] }); a.equal((await kapat(ma, '2027-01', { kalan: 'onay' })).kod, 409, 'müşteri bakmadan toplu onaylayamaz'); a.equal((await kapat(ekip, '2027-01', { kalan: 'onay', adina: 'Ayşe' })).v.onay, 1); a.equal(await durumu(), 'onayli');
  const o = (await ma('GET', 'marka/' + A.id)).v.olaylar.filter(o => o.tur === 'onay').pop(); a.equal(o.adina, 'Ayşe');
  const y = (await ekip('POST', 'teslim', { marka: A.id, icerik: i1.id, linkler: ['https://a.com/3.jpg', 'https://a.com/4.jpg'] })).v.teslimler; a.deepEqual(y.map(x => [x.surum, x.sira]), [[2, 1], [2, 2]]); a.equal(await durumu(), 'onayda');
  for (const f of [() => ekip('DELETE', 'teslim/' + y[1].id), () => ekip('PUT', 'teslim/' + y[0].id, { kapak: 'https://a.com/k.jpg' })]) { await kapat(ekip, '2027-01', { kalan: 'onay' }); a.equal(await durumu(), 'onayli'); await f(); a.equal(await durumu(), 'onayda'); }
});
test('müşterinin notu paket kapanınca panoya düşer, ekip yanıtlayınca kalkar', async () => {
  const oz = async () => (await ekip('GET', 'markalar')).v.markalar.find(m => m.id === A.id).ozet;
  await ma('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'Bu ürün mü?' }); a.equal(notlu(await oz()).length, 0); await kapat(ekip, '2027-01', { kalan: 'onay' }); a.equal(notlu(await oz())[0].metin, 'Bu ürün mü?');
  await ekip('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'iç', ic: true }); a.equal(notlu(await oz()).length, 1);
  await ekip('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'Evet' }); a.equal(notlu(await oz()).length, 0);
});
test('ekip müşteri linkini açınca giriş sayılmaz, müşteri adına karar verilemez', async () => {
  const k = (await ekip('POST', 'baglanti', { marka: A.id, ad: 'Can' })).v, on = (y, yol, g) => cagir(y, yol, g, { cookie: cerez, 'x-hub-anahtar': k.anahtar });
  a.equal((await on('GET', 'ben')).v.onizleme, true); await on('GET', 'marka/' + A.id); a.equal((await on('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'x' })).kod, 403);
  const gir = async () => (await ekip('GET', 'marka/' + A.id)).v.baglantilar.find(x => x.id === k.id).sonGiris; a.equal(await gir(), undefined); await mus(k.anahtar)('GET', 'marka/' + A.id); a.ok(await gir());
});
test('ücretsiz D1 sınırı: 40 içerikli ay ve toplu gönderim 50 sorgunun altında', async () => {
  let n = 0; const say = { ...env, DB: { prepare: q => { n++; return env.DB.prepare(q); }, batch: l => { n -= l.length - 1; return env.DB.batch(l); } } };
  const c = async (yol, g) => { n = 0; const r = await worker.fetch(new Request('https://hub.test/api/' + yol, { method: 'POST', headers: { 'x-hub': '1', cookie: cerez }, body: JSON.stringify(g) }), say, {}); a.equal(r.status, 200); return r.json(); };
  const t = await c(`marka/${A.id}/toplu`, { satirlar: Array.from({ length: 40 }, (_, k) => ({ ay: '2027-03', baslik: 'S' + k, linkler: ['https://a.com/a.jpg', 'https://a.com/b.jpg'] })) }); a.ok(n < 20, 'toplu ' + n);
  await c(`marka/${A.id}/gonder`, { idler: t.icerikler.map(x => x.id) }); a.ok(n < 20, 'gonder ' + n); await c(`donem/${A.id}/2027-03/karar`, { kalan: 'onay' }); a.ok(n < 20, 'karar ' + n); await c(`donem/${A.id}/2027-03/geriAc`, {}); a.ok(n < 20, 'geriAc ' + n);
});
test('takvimde olmayan gün ve bozuk alan biçimi reddedilir', async () => {
  a.equal((await ekip('POST', 'icerik', { marka: A.id, baslik: 'x', ay: '2027-02', tarih: '2027-02-31' })).kod, 400); a.equal((await ekip('PUT', 'icerik/' + i1.id, { platform: 'Instagram' })).kod, 400);
  a.equal((await cagir('POST', 'giris', null)).kod, 401);
});

test('revizyon bölünmez; revizyon sürerken değişen onaylı içerik pakete katılır; geri açılan paket hakkı düşürmez', async () => {
  const ay = '2027-05', { icerikler: [x, y, z] } = (await ekip('POST', `marka/${A.id}/toplu`, { satirlar: ['X', 'Y', 'Z'].map(baslik => ({ ay, baslik, metin: 'm', linkler: ['https://a.com/1.jpg'] })) })).v, gon = l => ekip('POST', `marka/${A.id}/gonder`, { idler: l.map(i => i.id) }), al = async () => (await ma('GET', 'marka/' + A.id)).v, d = async i => (await al()).icerikler.find(k => k.id === i.id);
  const isle = async (i, tur, metin) => ma('POST', `icerik/${i.id}/olay`, { tur, metin, surum: 1, guncel: (await d(i)).guncel }), hak = async () => (await al()).donemler.find(k => k.ay === ay)?.revizyon;
  a.deepEqual((await al()).hazirlanan.includes(ay), true); await gon([x, y, z]); await isle(x, 'revizyon', 'bir'); await isle(y, 'revizyon', 'iki'); await isle(z, 'onay'); await kapat(ma, ay); a.equal(await hak(), 1);
  a.match((await gon([x])).v.hata, /Revizyondaki 1 içerik daha/); a.equal((await d(x)).durum, 'revizyon');
  a.equal((await ekip('PUT', 'icerik/' + z.id, { metin: 'yazım düzeltildi' })).v.durum, 'revizyon'); a.equal((await gon([x, y])).kod, 409);
  a.equal((await ekip('POST', `donem/${A.id}/${ay}/geriAc`)).v.sayi, 3); a.equal(await hak(), 0); const g = await d(x); a.equal(g.durum, 'onayda'); a.equal(g.isaret.notlar[0].metin, 'bir'); a.equal(g.isaret.guncel, g.guncel); a.deepEqual((await d(z)).isaret, { notlar: [] });
  a.equal((await kapat(ma, ay)).kod, 409); await isle(z, 'onay'); a.deepEqual((await kapat(ma, ay)).v, { onay: 1, revizyon: 2 }); a.equal(await hak(), 1); a.equal((await gon([x, y])).kod, 200); a.ok(!JSON.stringify(await al()).includes('"bag"'));
});

test('görselde işaret: yalnız güncel sürümün dosyasına, geçerli konumla', async () => {
  await ekip('POST', `icerik/${i1.id}/durum`, { durum: 'onayda' });
  const pk = (await ma('GET', 'marka/' + A.id)).v, son = Math.max(...pk.teslimler.filter(t => t.icerik === i1.id).map(t => t.surum || 1)), d = pk.teslimler.find(t => t.icerik === i1.id && (t.surum || 1) === son), eski = pk.teslimler.find(t => t.icerik === i1.id && (t.surum || 1) < son);
  const at = nokta => ma('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'burası', nokta });
  a.deepEqual((await at({ t: d.id, x: 40.5, y: 12, kotu: '<b>' })).v.olay.nokta, { t: d.id, x: 40.5, y: 12 });
  for (const n of [{ t: d.id, x: 140, y: 1 }, { t: d.id, x: '1', y: 1 }, { t: 'yok', x: 1, y: 1 }, eski && { t: eski.id, x: 1, y: 1 }].filter(Boolean)) a.equal((await at(n)).kod, 409);
});

test('yedekten SQL: 100 KB sınırını aşan kayıt parçalanır ve aynen geri gelir', async () => {
  const { DatabaseSync } = await import('node:sqlite'), { spawnSync } = await import('node:child_process'), { mkdtempSync, writeFileSync, readFileSync } = await import('node:fs'), { tmpdir } = await import('node:os');
  const k = mkdtempSync(tmpdir() + '/hub-'), v = { id: 'r1', marka: 'm', metin: "çok 'uzun' 😀 satır\n; UPDATE ".repeat(9000) };
  writeFileSync(k + '/y.json', JSON.stringify({ kayitlar: { raporveri: [v], marka: [{ id: 'm', ad: "O'na" }] } }));
  const y = spawnSync(process.execPath, ['araclar/yedekten-sql.mjs', k + '/y.json'], { encoding: 'utf8', maxBuffer: 1e8 }).stdout;
  a.ok(y.split('\n').every(s => Buffer.byteLength(s) < 1e5));
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync('sunucu/sema.sql', 'utf8')); db.exec(y); db.exec(y);
  a.deepEqual(JSON.parse(db.prepare("SELECT veri FROM kayit WHERE id='r1'").get().veri), v);
});

test('ekip panosu: sıradaki yayınların kapağı, revizyon notu iki kez sayılmaz, eksik rapor söylenir', async () => {
  const depo = bellekDepo(), ekip = { rol: 'ekip', ad: 'E' }, saat = z => ({ simdi: () => new Date(z) }), c = (y, yol, g, z = '2027-01-03T09:00:00Z', kim = ekip) => istek(depo, kim, y, yol, g, saat(z));
  const m = await c('POST', 'marka', { ad: 'A' }), { icerikler: [i, k] } = await c('POST', `marka/${m.id}/toplu`, { satirlar: [{ baslik: 'Bir', tarih: '2027-01-05', linkler: ['https://a.b/1.png', 'https://a.b/2.png'] }, { baslik: 'İki', tarih: '2027-01-04' }] });
  await c('POST', 'teslim', { marka: m.id, icerik: i.id, url: 'https://a.b/3.png', yeniSurum: true }); await c('POST', `marka/${m.id}/gonder`, { idler: [i.id, k.id] });
  const mus = { rol: 'onay', ad: 'M', marka: m.id }; await c('POST', `icerik/${i.id}/olay`, { tur: 'yorum', metin: 'büyüsün' }, undefined, mus); await c('POST', `icerik/${k.id}/olay`, { tur: 'yorum', metin: 'soru' }, undefined, mus);
  const g = (await c('GET', 'marka/' + m.id, {}, undefined, mus)).icerikler.find(x => x.id === i.id); await c('POST', `icerik/${i.id}/olay`, { tur: 'revizyon', metin: 'büyüsün', surum: 2, guncel: g.guncel }, undefined, mus); a.deepEqual((await c('GET', 'markalar')).markalar[0].ozet.isler.filter(x => x.ne !== 'eksik'), [], 'paket gelmeden ekibe iş düşmez'); await c('POST', `donem/${m.id}/2027-01/karar`, { kalan: 'onay' });
  const [p] = (await c('GET', 'markalar')).markalar; a.deepEqual(p.ozet.siradakiler.map(x => [x.baslik, x.kapak?.url]), [['İki', undefined], ['Bir', 'https://a.b/3.png']]); a.deepEqual(p.ozet.isler.map(x => [x.id, x.ne, x.metin]).sort(), [[i.id, 'revizyon', 'büyüsün'], [k.id, 'not', 'soru']].sort()); a.equal(p.raporEksik, null);
  await c('POST', `icerik/${k.id}/durum`, { durum: 'yayinda' }); a.equal((await c('GET', 'markalar', {}, '2027-02-01T09:00:00Z')).markalar[0].raporEksik, '2027-01');
  a.equal((await c('GET', 'marka/' + m.id, {}, undefined, mus)).ozet, undefined);
});

test('pencere açıkken değişen içerik “yayında” yapılmaz; ben yanıtı kişiyi ayırır', async () => {
  const depo = bellekDepo([{ tur: 'marka', id: 'm', marka: null, veri: { id: 'm', ad: 'M' } }, { tur: 'icerik', id: 'i', marka: 'm', veri: { id: 'i', marka: 'm', ay: '2027-01', baslik: 'x', durum: 'onayli', guncel: 'g', rv: 3 } }]), E = { rol: 'ekip', ad: 'E' }, M = { rol: 'onay', ad: 'A', marka: 'm', baglanti: 'b1' };
  await istek(depo, E, 'PUT', 'icerik/i', { metin: 'değişti' }); await a.rejects(istek(depo, E, 'POST', 'icerik/i/durum', { durum: 'yayinda', rv: 3 }), { kod: 409 }); a.equal((await depo.al('icerik', 'i')).durum, 'onayda');
  a.equal((await istek(depo, E, 'POST', 'icerik/i/durum', { durum: 'yayinda', rv: 4 })).durum, 'yayinda'); a.equal((await istek(depo, M, 'GET', 'ben')).baglanti, 'b1');
});

test('ortak inceleme: herkesin notu ayrı durur, aynı anda yazılsa da kaybolmaz; kaldığı yerden başkası sürdürür', async () => {
  const ay = '2027-06', { icerikler: [x] } = (await ekip('POST', `marka/${A.id}/toplu`, { satirlar: [{ ay, baslik: 'Ortak', metin: 'm', linkler: ['https://a.com/1.jpg'] }] })).v; await ekip('POST', `marka/${A.id}/gonder`, { idler: [x.id] });
  const kisi = async (ad, rol = 'onay') => mus((await ekip('POST', 'baglanti', { marka: A.id, ad, rol })).v.anahtar), can = await kisi('Can'), ece = await kisi('Ece'), bakan = await kisi('Bakan', 'izle'), ic = async f => (await f('GET', 'marka/' + A.id)).v.icerikler.find(i => i.id === x.id), de = (f, g) => f('POST', `icerik/${x.id}/olay`, g);
  a.deepEqual((await Promise.all([de(can, { tur: 'not', metin: 'Logo büyüsün', once: '' }), de(ece, { tur: 'not', metin: 'Tarih 5 Haziran', once: '' })])).map(r => r.kod), [200, 200]); a.equal((await de(bakan, { tur: 'not', metin: 'z' })).kod, 403);
  let e = await ic(ece); a.deepEqual(e.isaret.notlar.map(n => [n.kim, n.metin, !!n.benim]).sort(), [['Can', 'Logo büyüsün', false], ['Ece', 'Tarih 5 Haziran', true]]); a.ok(!JSON.stringify(e).includes('sahip')); a.equal((await kapat(ma, ay)).kod, 409, 'yalnız not, karar sayılmaz');
  // Aynı linki iki kişi kullanıyorsa ötekinin yazısı görülmeden ezilmez.
  a.equal((await de(can, { tur: 'not', metin: 'Bambaşka', once: '' })).kod, 409); a.equal((await de(can, { tur: 'not', metin: 'Logo büyüsün, sağa', once: 'Logo büyüsün' })).kod, 200);
  a.equal((await de(can, { tur: 'revizyon', surum: 1, guncel: e.guncel })).kod, 200); a.equal((await ic(ece)).isaret.tur, 'revizyon'); a.equal((await ic(ece)).isaret.notlar.length, 2);
  // İçerik değişirse karar düşer, notlar kalır.
  await ekip('PUT', 'icerik/' + x.id, { saat: '10:10' }); a.equal((await kapat(ece, ay)).kod, 409); e = await ic(ece); a.equal(e.isaret.notlar.length, 2); await de(ece, { tur: 'revizyon', surum: 1, guncel: e.guncel }); a.deepEqual((await kapat(ece, ay)).v, { onay: 0, revizyon: 1 });
  a.equal((await ma('GET', 'marka/' + A.id)).v.olaylar.find(o => o.icerik === x.id && o.tur === 'revizyon').metin, 'Can: Logo büyüsün, sağa\nEce: Tarih 5 Haziran');
});

test('onay notsuz verilir ve kilitlenir; işaret kaldırılınca onay açılır; geri açılan pakette onay düzenlenebilir', async () => {
  const ay = '2027-07', { icerikler: [x] } = (await ekip('POST', `marka/${A.id}/toplu`, { satirlar: [{ ay, baslik: 'Kilit', metin: 'm', linkler: ['https://a.com/1.jpg'] }] })).v; await ekip('POST', `marka/${A.id}/gonder`, { idler: [x.id] });
  const de = g => ma('POST', `icerik/${x.id}/olay`, g), al = async () => (await ma('GET', 'marka/' + A.id)).v, ic = async () => (await al()).icerikler.find(i => i.id === x.id), onay = async () => de({ tur: 'onay', surum: 1, guncel: (await ic()).guncel }), t = (await al()).teslimler.find(k => k.icerik === x.id);
  await de({ tur: 'not', metin: 'küçük bir şey' }); a.match((await onay()).v.hata, /Not varken/); await de({ tur: 'not', metin: '' });
  const { olay } = (await de({ tur: 'yorum', metin: 'şurası', surum: 1, nokta: { t: t.id, x: 5, y: 5 } })).v; a.equal((await onay()).kod, 409); a.equal((await de({ tur: 'isaretSil', not: 'yok' })).kod, 404); a.equal((await de({ tur: 'isaretSil', not: olay.id })).kod, 200); a.ok(!(await al()).olaylar.some(o => o.id === olay.id));
  a.equal((await onay()).kod, 200); a.equal((await onay()).kod, 409); a.deepEqual((await kapat(ma, ay)).v, { onay: 1, revizyon: 0 });
  await ekip('POST', `donem/${A.id}/${ay}/geriAc`); a.equal((await ic()).isaret.tur, 'onay'); a.equal((await de({ tur: 'not', metin: 'vazgeçtik' })).kod, 200); a.equal((await kapat(ma, ay)).kod, 409, 'notu olan onay karar sayılmaz'); await de({ tur: 'not', metin: '' }); a.equal((await onay()).kod, 200); a.equal((await de({ tur: 'not', metin: 'z' })).kod, 409);
});
