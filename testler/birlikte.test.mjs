// İki kişi aynı anda çalışırken: alan alan birleşme, eski istemci ve eski kayıt, toplu sorumlu ataması. İki depo da aynı davranır.
import test from 'node:test'; import a from 'node:assert/strict';
import { istek, isListesi } from '../src/cekirdek.js'; import { bellekDepo, d1Depo } from '../src/depo.js'; import { ekipSimdi } from '../src/arayuz/ekranlar.js';
import worker from '../src/worker.js'; import { d1, varliklar } from '../araclar/yerel.mjs';
const EKIP = { rol: 'ekip', ad: 'Ece' }, EKIP2 = { rol: 'ekip', ad: 'Can' }, K = 'https://drive.google.com/drive/folders/', MUS = { rol: 'onay', ad: 'Defne', marka: 'm' }, AY = '2027-02', D = 'donem/m/' + AY, c409 = { kod: 409 };
for (const [ad, yeni] of [['bellek', () => bellekDepo()], ['D1', () => d1Depo(d1())]]) {
  test(`${ad}: ayın odağında aynı alan sorulur, farklı alan birleşir, eski istemci yazabilir`, async () => {
    const depo = yeni(); await depo.yaz('marka', { id: 'm', ad: 'M' }); const oku = () => depo.al('donem', 'm:' + AY);
    // İkisi de boş görürken yazıyor: ilk kayıt da korunur.
    await istek(depo, EKIP, 'PUT', D, { odak: 'fuar', rv: 0, gorulen: { odak: null } }); await a.rejects(istek(depo, EKIP2, 'PUT', D, { odak: 'lansman', rv: 0, gorulen: { odak: null } }), c409); a.equal((await oku()).odak, 'fuar');
    await istek(depo, EKIP, 'PUT', D, { klasor: K + 'a' }); const y = await istek(depo, EKIP2, 'PUT', D, { odak: 'lansman', rv: 1, gorulen: { odak: 'fuar' } }); a.equal(y.klasor, K + 'a'); a.equal(y.odak, 'lansman');
    await a.rejects(istek(depo, EKIP2, 'PUT', D, { odak: 'x', rv: 1 }), c409); await istek(depo, EKIP2, 'PUT', D, { odak: 'eski istemci' }); a.equal((await oku()).odak, 'eski istemci'); a.equal((await oku()).klasor, K + 'a');
    // Aynı anda gelen iki farklı alan, kayıt hiç yokken de birleşir.
    await Promise.all([istek(depo, EKIP, 'PUT', 'donem/m/2027-03', { odak: 'o' }), istek(depo, EKIP2, 'PUT', 'donem/m/2027-03', { klasor: K + 'b' })]); const e = await depo.al('donem', 'm:2027-03'); a.equal(e.odak + e.klasor, 'o' + K + 'b');
    await depo.yaz('donem', { id: 'm:2027-04', marka: 'm', ay: '2027-04', odak: 'rv yok', brief: 'eski not' }); a.equal((await istek(depo, EKIP, 'PUT', 'donem/m/2027-04', { odak: 'tamam', rv: 0, gorulen: { odak: 'rv yok' } })).odak, 'tamam');
    // Müşteri dönem kaydına yazamaz; eskiden kalan not da ona gitmez.
    await a.rejects(istek(depo, MUS, 'PUT', D, { odak: 'x' }), { kod: 403 }); a.ok(!JSON.stringify(await istek(depo, MUS, 'GET', 'marka/m')).includes('eski not'));
  });
  test(`${ad}: strateji alanları birleşir, silinen marka geri gelmez, müşteriye iç alan gitmez`, async () => {
    const depo = yeni(); await depo.yaz('marka', { id: 'm', ad: 'M', ton: 'sıcak', odak: [{ ad: 'A' }] });
    await istek(depo, EKIP, 'PUT', 'marka/m', { odak: [{ ad: 'A' }, { ad: 'B' }] }); const y = await istek(depo, EKIP, 'PUT', 'marka/m', { ton: 'sakin', rv: 0, gorulen: { ton: 'sıcak' } }); a.equal(y.odak.length, 2); a.equal(y.ton, 'sakin');
    await a.rejects(istek(depo, EKIP, 'PUT', 'marka/m', { odak: [{ ad: 'C' }], kitle: 'k', rv: 0, gorulen: { odak: [{ ad: 'A' }], kitle: null } }), c409); a.equal((await depo.al('marka', 'm')).kitle, undefined);
    // Boş, null ve hiç yazılmamış aynı sayılır; iki kişi aynı şeyi yazdıysa sorulmaz.
    await istek(depo, EKIP, 'PUT', 'marka/m', { kitle: 'k', ton: 'sakin', rv: 0, gorulen: { kitle: '', ton: 'sıcak' } }); a.ok(!('rv' in (await istek(depo, MUS, 'GET', 'marka/m')).marka)); await a.rejects(istek(depo, EKIP, 'PUT', 'marka/yok', { ton: 'x' }), { kod: 404 });
  });
  test(`${ad}: sürüklenen içerikte tarih değişmediyse metinle birleşir, değiştiyse sorulur`, async () => {
    const depo = yeni(); await depo.yaz('marka', { id: 'm', ad: 'M' }); await depo.yaz('icerik', { id: 'i', marka: 'm', ay: '2027-01', tarih: '2027-01-05', baslik: 'b', metin: 'm', durum: 'taslak' });
    await istek(depo, EKIP, 'PUT', 'icerik/i', { metin: 'yeni metin', rv: 0 }); const y = await istek(depo, EKIP, 'PUT', 'icerik/i', { tarih: '2027-01-09', rv: 0, gorulen: { tarih: '2027-01-05' } }); a.equal(y.metin, 'yeni metin'); a.equal(y.tarih, '2027-01-09');
    await a.rejects(istek(depo, EKIP, 'PUT', 'icerik/i', { tarih: '2027-01-12', rv: 0, gorulen: { tarih: '2027-01-05' } }), c409); await a.rejects(istek(depo, EKIP, 'PUT', 'icerik/i', { tarih: '2027-01-12', rv: 0 }), c409); a.equal((await istek(depo, EKIP, 'PUT', 'icerik/i', { tarih: '2027-01-12' })).tarih, '2027-01-12');
  });
  test(`${ad}: toplu sorumlu yalnız boş olanlara ve yalnız bu markaya yazılır; başka hiçbir alan değişmez`, async () => {
    const depo = yeni(), ic = (id, ek) => ({ id, marka: 'm', ay: AY, baslik: id, metin: 'Işıl’ın "metni"\n🌿', platform: ['Instagram'], sira: 0, durum: 'onayli', guncel: 'g', karar: 'g', ...ek }), L = [ic('bos'), ic('bosluk', { sorumlu: ' ', rv: 3 }), ic('null', { sorumlu: null, durum: 'yayinda' }), ic('dolu', { sorumlu: 'Ada' }), ic('secilmedi')];
    for (const m of ['m', 'n']) await depo.yaz('marka', { id: m, ad: m }); for (const i of L) await depo.yaz('icerik', i); await depo.yaz('icerik', ic('oteki', { marka: 'n' })); const once = await istek(depo, MUS, 'GET', 'marka/m');
    const y = await istek(depo, EKIP, 'POST', 'marka/m/sorumlu', { sorumlu: '  Işıl  Su ', idler: ['bos', 'bosluk', 'null', 'dolu', 'oteki', 'yok'] }); a.deepEqual(y, { sayi: 3 });
    for (const i of L) { const s = await depo.al('icerik', i.id); a.equal(s.sorumlu, { dolu: 'Ada', secilmedi: undefined }[i.id] ?? (i.id === 'secilmedi' ? undefined : 'Işıl Su')); a.deepEqual({ ...s, sorumlu: 0, rv: 0 }, { ...i, sorumlu: 0, rv: 0 }); } a.equal((await depo.al('icerik', 'oteki')).sorumlu, undefined); a.equal((await depo.al('icerik', 'bosluk')).rv, 4);
    const son = await istek(depo, MUS, 'GET', 'marka/m'), rvsiz = p => ({ ...p, icerikler: p.icerikler.map(({ rv, ...i }) => i) }); a.deepEqual(rvsiz(son), rvsiz(once)); a.ok(!/Işıl Su|sorumlu/.test(JSON.stringify(son)));
    await a.rejects(istek(depo, MUS, 'POST', 'marka/m/sorumlu', { sorumlu: 'x', idler: ['secilmedi'] }), { kod: 404 }); await a.rejects(istek(depo, EKIP, 'POST', 'marka/m/sorumlu', { sorumlu: ' ', idler: ['secilmedi'] }), { kod: 400 });
  });
}
test('toplu sorumlu 300 içerikte de birkaç sorgudur', async () => {
  const db = d1(), env = { DB: { ...db, prepare: q => { n++; return db.prepare(q); } }, ASSETS: varliklar, EKIP_SIFRE: 'cok-gizli-ekip-sifresi' }, depo = d1Depo(db); let n = 0;
  await depo.yaz('marka', { id: 'm', ad: 'M' }); const L = Array.from({ length: 300 }, (_, k) => ({ id: 'i' + k, marka: 'm', ay: AY, durum: 'taslak' })); await depo.yazToplu(L.map(i => ['icerik', i]));
  const cagir = (yol, g, h) => worker.fetch(new Request('https://hub.test/api/' + yol, { method: 'POST', headers: { 'x-hub': '1', ...h }, body: JSON.stringify(g) }), env, {}), cookie = (await cagir('giris', { ad: 'E', sifre: env.EKIP_SIFRE })).headers.get('set-cookie').split(';')[0];
  n = 0; const r = await cagir('marka/m/sorumlu', { sorumlu: 'Ada', idler: L.map(i => i.id) }, { cookie }); a.deepEqual(await r.json(), { sayi: 300 }); a.ok(n < 10, n + ' sorgu');
});
test('eski sürümün paylaşımı kapalı dosyası iş üretmez; son sürümünki üretir', () => {
  const GUN = '2027-01-10', i = { id: 'i', marka: 'm', ay: '2027-02', tarih: '2027-02-20', baslik: 'b', metin: 'm', durum: 'onayli', tip: 'post' }, t = (id, surum, ek) => ({ id, icerik: 'i', surum, url: 'https://a.b/' + id, ...ek });
  const is = teslimler => isListesi({ icerikler: [i], teslimler, olaylar: [] }, GUN).map(x => x.ne), ekran = teslimler => ekipSimdi({ marka: { id: 'm', ad: 'M' }, ben: EKIP, ekip: true, bugun: GUN, ay: i.ay, yol: [], icerikler: [i], teslimler, olaylar: [], donemler: [], baglantilar: [], etkinlikler: [], raporlar: [] }).s.includes('Paylaşımı kontrol et');
  for (const [T, v] of [[[t('a', 1, { erisim: 'kapali' }), t('b', 2)], false], [[t('a', undefined, { kirik: 'z' }), t('b', 2)], false], [[t('a', 1), t('b', 2, { erisim: 'kapali' })], true], [[t('a', undefined, { erisim: 'kapali' })], true], [[t('a', 1), t('b', 2), t('c', 2, { kirik: 'z' })], true]]) { a.deepEqual(is(T), v ? ['paylasim'] : []); a.equal(ekran(T), v); }
});
