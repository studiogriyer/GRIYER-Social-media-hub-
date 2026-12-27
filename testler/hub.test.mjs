// Aynı senaryo gerçek Worker (D1 yerine sqlite) üzerinden koşar: kimlik, gizlilik, onay kuralları.
import test from 'node:test'; import a from 'node:assert/strict';
import { istek } from '../src/cekirdek.js'; import { bellekDepo } from '../src/depo.js';
import worker from '../src/worker.js'; import { d1, varliklar } from '../araclar/yerel.mjs';
const env = { DB: d1(), ASSETS: varliklar, EKIP_SIFRE: 'cok-gizli-ekip-sifresi' };
let cerez = '';
const cagir = async (y, yol, g, h = {}) => { const r = await worker.fetch(new Request('https://hub.test/api/' + yol, { method: y, headers: { 'x-hub': '1', ...h }, body: y === 'GET' ? undefined : JSON.stringify(g || {}) }), env, {}); return { kod: r.status, v: await r.json(), h: r.headers }; };
const ekip = (y, yol, g) => cagir(y, yol, g, { cookie: cerez }), mus = k => (y, yol, g) => cagir(y, yol, g, { 'x-hub-anahtar': k });
let A, B, ma, mb, i1; const notlu = o => o.isler.filter(x => x.metin && x.ne !== 'revizyon');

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
test('onay sürüme bağlıdır; değişen içerik yeniden onaya döner', async () => {
  a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'revizyon', surum: 1 })).kod, 400);
  let r = await ma('POST', `icerik/${i1.id}/olay`, { tur: 'revizyon', surum: 1, metin: 'daha açık', guncel: (await ma('GET', 'marka/' + A.id)).v.icerikler[0].guncel }); a.equal(r.v.icerik.durum, 'revizyon'); a.equal(r.v.icerik.revizyonSayisi, 1);
  await ekip('POST', 'teslim', { marka: A.id, icerik: i1.id, url: 'https://a.com/2.jpg', yeniSurum: true });
  let p = (await ma('GET', 'marka/' + A.id)).v; a.equal(p.icerikler[0].durum, 'onayda');
  a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 1 })).kod, 409);
  r = await ma('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 2, guncel: p.icerikler[0].guncel }); a.equal(r.v.icerik.durum, 'onayli'); a.equal(r.v.olay.kim, 'Ayşe');
  a.ok(!('icNot' in r.v.icerik) && !('sorumlu' in r.v.icerik), 'POST yanıtında iç not');
  a.ok(!JSON.stringify((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'soru' })).v).includes('GİZLİ'));
  const g0 = r.v.icerik.guncel, s1 = (await ekip('PUT', 'icerik/' + i1.id, { sorumlu: 'x' })).v; a.equal(s1.durum, 'onayli'); a.equal(s1.guncel, g0, 'görünmeyen alan müşteriyi eskitmez');
  a.equal((await ekip('PUT', 'icerik/' + i1.id, { metin: 'yeni metin' })).v.durum, 'onayda');
  a.equal((await ekip('POST', `icerik/${i1.id}/durum`, { durum: 'onayli' })).kod, 400);
});
test('izleyen karar veremez; yenilenen link kapanır; arşivli marka kapanır', async () => {
  const k = (await ekip('POST', 'baglanti', { marka: A.id, ad: 'İzleyen', rol: 'izle' })).v, iz = mus(k.anahtar);
  a.equal((await iz('GET', 'marka/' + A.id)).kod, 200); a.equal((await iz('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 2 })).kod, 403); a.equal((await iz('PUT', `donem/${A.id}/2027-02`, { brief: 'x' })).kod, 403);
  await ekip('POST', `baglanti/${k.id}/yenile`); a.equal((await iz('GET', 'ben')).kod, 401);
  a.equal((await ma('PUT', `donem/${A.id}/2027-02`, { brief: 'lansman', odak: 'ele geçirme' })).v.odak, undefined);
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
  const g = (await al()).guncel; a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'revizyon', metin: 'fiyat hatalı', surum: 2, guncel: g })).kod, 200);
  a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 2, guncel: g })).kod, 409); a.equal((await ma('POST', `icerik/${i1.id}/olay`, { tur: 'onay', surum: 2 })).kod, 409);
});
test('onaylı içeriğin dosyası silinince ya da kapağı değişince onay düşer', async () => {
  const p = (await ekip('GET', 'marka/' + A.id)).v, i = p.icerikler.find(x => x.id === i1.id); await ekip('POST', `icerik/${i.id}/olay`, { tur: 'onay', surum: 2, adina: 'Ayşe' });
  const y = (await ekip('POST', 'teslim', { marka: A.id, icerik: i.id, linkler: ['https://a.com/3.jpg', 'https://a.com/4.jpg'] })).v.teslimler; a.deepEqual(y.map(x => [x.surum, x.sira]), [[2, 1], [2, 2]]);
  const durum = async () => (await ekip('GET', 'marka/' + A.id)).v.icerikler.find(x => x.id === i.id).durum; a.equal(await durum(), 'onayda');
  for (const f of [() => ekip('DELETE', 'teslim/' + y[1].id), () => ekip('PUT', 'teslim/' + y[0].id, { kapak: 'https://a.com/k.jpg' })]) { await ekip('POST', `icerik/${i.id}/olay`, { tur: 'onay', surum: 2, adina: 'Ayşe' }); a.equal(await durum(), 'onayli'); await f(); a.equal(await durum(), 'onayda'); }
});
test('yanıt bekleyen not panoya düşer, ekip yanıtlayınca kalkar', async () => {
  const oz = async () => (await ekip('GET', 'markalar')).v.markalar.find(m => m.id === A.id).ozet;
  await ma('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'Bu ürün mü?' }); a.equal(notlu(await oz())[0].metin, 'Bu ürün mü?');
  await ekip('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'iç', ic: true }); a.equal(notlu(await oz()).length, 1);
  await ekip('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'Evet' }); a.equal(notlu(await oz()).length, 0); a.equal((await oz()).briefler.length, 1);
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
  await c(`marka/${A.id}/gonder`, { idler: t.icerikler.map(x => x.id) }); a.ok(n < 20, 'gonder ' + n);
});
test('takvimde olmayan gün ve bozuk alan biçimi reddedilir', async () => {
  a.equal((await ekip('POST', 'icerik', { marka: A.id, baslik: 'x', ay: '2027-02', tarih: '2027-02-31' })).kod, 400); a.equal((await ekip('PUT', 'icerik/' + i1.id, { platform: 'Instagram' })).kod, 400);
  a.equal((await cagir('POST', 'giris', null)).kod, 401);
});

test('kişi kendi son kararını geri alır; içerik değiştiyse ya da başkasınınsa alamaz; onay notu yanıt bekler', async () => {
  const oz = async () => (await ekip('GET', 'markalar')).v.markalar.find(m => m.id === A.id).ozet, al = async () => (await ma('GET', 'marka/' + A.id)).v.icerikler.find(x => x.id === i1.id);
  await ekip('POST', `icerik/${i1.id}/durum`, { durum: 'onayda' }); let i = await al(); const n = i.revizyonSayisi || 0;
  const k = (g, m) => ma('POST', `icerik/${i1.id}/olay`, { tur: g, surum: 2, metin: m, guncel: i.guncel });
  a.equal((await k('onay', 'ama logo küçülsün')).v.icerik.durum, 'onayli'); a.equal(notlu(await oz()).length, 1);
  const c = mus((await ekip('POST', 'baglanti', { marka: A.id, ad: 'Başkası' })).v.anahtar); a.equal((await c('POST', `icerik/${i1.id}/olay`, { tur: 'geriAl' })).kod, 409);
  a.equal((await k('geriAl')).v.icerik.durum, 'onayda'); a.equal((await k('geriAl')).kod, 409);
  i = await al(); await k('revizyon', 'x'); a.equal((await al()).revizyonSayisi, n + 1); a.equal((await k('geriAl')).v.icerik.revizyonSayisi, n);
  i = await al(); await k('onay'); await ekip('PUT', 'icerik/' + i1.id, { saat: '09:15' }); a.equal((await k('geriAl')).kod, 409);
});

test('görselde işaret: yalnız güncel sürümün dosyasına, geçerli konumla', async () => {
  const pk = (await ma('GET', 'marka/' + A.id)).v, son = Math.max(...pk.teslimler.filter(t => t.icerik === i1.id).map(t => t.surum || 1)), d = pk.teslimler.find(t => t.icerik === i1.id && (t.surum || 1) === son), eski = pk.teslimler.find(t => t.icerik === i1.id && (t.surum || 1) < son);
  const at = nokta => ma('POST', `icerik/${i1.id}/olay`, { tur: 'yorum', metin: 'burası', nokta });
  a.deepEqual((await at({ t: d.id, x: 40.5, y: 12, kotu: '<b>' })).v.olay.nokta, { t: d.id, x: 40.5, y: 12 });
  for (const n of [{ t: d.id, x: 140, y: 1 }, { t: d.id, x: '1', y: 1 }, { t: 'yok', x: 1, y: 1 }, eski && { t: eski.id, x: 1, y: 1 }].filter(Boolean)) a.equal((await at(n)).kod, 409);
});

test('geri alma önceki karara döner; aynı adlı başka link geri alamaz; link kimliği müşteriye gitmez', async () => {
  const al = async () => (await ma('GET', 'marka/' + A.id)).v, ic = async () => (await al()).icerikler.find(x => x.id === i1.id);
  await ekip('POST', `icerik/${i1.id}/durum`, { durum: 'onayda' }); let i = await ic();
  const p = await al(), surum = Math.max(...p.teslimler.filter(t => t.icerik === i1.id).map(t => t.surum || 1)), k = async (f, tur) => f('POST', `icerik/${i1.id}/olay`, { tur, surum, metin: 'x', guncel: (await ic()).guncel });
  const l = async () => mus((await ekip('POST', 'baglanti', { marka: A.id, ad: 'Aynı Ad' })).v.anahtar), b1 = await l(), b2 = await l();
  const once = await k(b1, 'onay'); a.equal(once.v.icerik.durum, 'onayli'); a.equal(once.v.olay.bag, undefined);
  a.equal((await k(b2, 'geriAl')).kod, 409);
  a.equal((await k(b1, 'revizyon')).v.icerik.durum, 'revizyon'); a.equal((await k(b1, 'geriAl')).v.icerik.durum, 'onayli');
  a.ok(!JSON.stringify((await al()).olaylar).includes('"bag"'));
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
  const g = (await c('GET', 'marka/' + m.id, {}, undefined, mus)).icerikler.find(x => x.id === i.id); await c('POST', `icerik/${i.id}/olay`, { tur: 'revizyon', metin: 'büyüsün', surum: 2, guncel: g.guncel }, undefined, mus);
  const [p] = (await c('GET', 'markalar')).markalar; a.deepEqual(p.ozet.siradakiler.map(x => [x.baslik, x.kapak?.url]), [['İki', undefined], ['Bir', 'https://a.b/3.png']]); a.deepEqual(p.ozet.isler.map(x => [x.id, x.ne, x.metin]).sort(), [[i.id, 'revizyon', 'büyüsün'], [k.id, 'not', 'soru']].sort()); a.equal(p.raporEksik, null);
  await c('POST', `icerik/${k.id}/durum`, { durum: 'yayinda' }); a.equal((await c('GET', 'markalar', {}, '2027-02-01T09:00:00Z')).markalar[0].raporEksik, '2027-01');
  a.equal((await c('GET', 'marka/' + m.id, {}, undefined, mus)).ozet, undefined);
});

test('pencere açıkken değişen içerik “yayında” yapılmaz; ben yanıtı kişiyi ayırır', async () => {
  const depo = bellekDepo([{ tur: 'marka', id: 'm', marka: null, veri: { id: 'm', ad: 'M' } }, { tur: 'icerik', id: 'i', marka: 'm', veri: { id: 'i', marka: 'm', ay: '2027-01', baslik: 'x', durum: 'onayli', guncel: 'g', rv: 3 } }]), E = { rol: 'ekip', ad: 'E' }, M = { rol: 'onay', ad: 'A', marka: 'm', baglanti: 'b1' };
  await istek(depo, M, 'POST', 'icerik/i/olay', { tur: 'revizyon', metin: 'dur', surum: 0, guncel: 'g' }); await a.rejects(istek(depo, E, 'POST', 'icerik/i/durum', { durum: 'yayinda', rv: 3 }), { kod: 409 }); a.equal((await depo.al('icerik', 'i')).durum, 'revizyon');
  a.equal((await istek(depo, E, 'POST', 'icerik/i/durum', { durum: 'yayinda', rv: 4 })).durum, 'yayinda'); a.equal((await istek(depo, M, 'GET', 'ben')).baglanti, 'b1');
});
