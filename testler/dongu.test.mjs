// Ay döngüsü: teslim gününden çıkan tarihler, sıra kimde, takip izi, toplantı, dizme ve takvim linki.
import test from 'node:test'; import a from 'node:assert/strict';
import { tarihler, toplantiGunu, donusSonu, isGunuEkle, acilanAylar, dongu, olculer } from '../src/dongu.js';
import { revizyonHazir } from '../src/cekirdek.js'; import worker from '../src/worker.js'; import { d1, varliklar } from '../araclar/yerel.mjs';
import { sonTarihler, icsYaz } from '../src/ics.js';

const M = { id: 'm', ad: 'Marka', teslimGunu: 15 };
test('teslim gününden bütün tarihler çıkar; tatil ve hafta sonuna son gün konmaz', () => {
  const t = tarihler(M, '2027-02'); a.deepEqual(t, { iste: '2026-12-31', hatirlat: '2027-01-06', kilit: '2027-01-07', ic: '2027-01-12', teslim: '2027-01-15' });
  a.equal(tarihler({ ...M, teslimGunu: 31 }, '2027-03').teslim, '2027-03-01'); a.equal(tarihler({ ...M, teslimAy: 'ayni' }, '2027-02').teslim, '2027-02-15');
  a.equal(tarihler({}, '2027-02'), null); a.equal(tarihler(M, '2027-02', { teslim: '2027-01-20' }).teslim, '2027-01-20');
});
test('düzen, teslim gününün yazıldığı günden başlar: eski aylar gecikmiş görünmez', () => {
  const m = { ...M, teslimBas: '2026-12-31' }; a.equal(tarihler(m, '2027-01'), null); a.equal(tarihler(m, '2027-02').teslim, '2027-01-15'); a.deepEqual(acilanAylar(m, [], '2026-12-31'), ['2027-02']);
});
test('müşterinin süresi gerçek gönderimden başlar: bizim gecikmemiz ondan düşülmez', () => {
  a.equal(donusSonu(M, '2027-01-15T10:00:00.000Z'), '2027-01-20'); a.equal(donusSonu({ donusGun: 1 }, '2027-01-22T10:00:00.000Z'), '2027-01-25'); a.equal(isGunuEkle('2026-12-31', 1), '2027-01-04');
});
test('sıra kimde: not iste, not bekle, hazırlık, onay', () => {
  const p = { ay: '2027-02', hal: 'hazirlik', toplam: 0 }, d = (bugun, donem, q = p) => { const x = dongu(q, { marka: M, donem, bugun }); return [x.adim, x.kimde, x.son]; };
  a.deepEqual(d('2026-12-31'), ['not', 'ekip', '2026-12-31']); a.deepEqual(d('2027-01-04', { istendi: { zaman: 'x' } }), ['kilit', 'musteri', '2027-01-07']);
  a.deepEqual(d('2027-01-08'), ['hazirlik', 'ekip', '2027-01-12']); a.deepEqual(d('2027-01-14'), ['hazirlik', 'ekip', '2027-01-15']);
  a.deepEqual(d('2027-01-16', null, { ...p, hal: 'onay', bas: '2027-01-15T10:00:00.000Z' }), ['onay', 'musteri', '2027-01-20']);
  a.deepEqual(acilanAylar(M, [], '2026-12-31'), ['2027-01', '2027-02']); a.deepEqual(acilanAylar(M, [], '2027-01-04'), ['2027-02']); a.deepEqual(acilanAylar({}, [], '2026-12-31'), []);
});
test('aylık toplantı ayın ilk Pazartesi’sidir; geçtiyse sonraki ay', () => {
  a.equal(toplantiGunu('2026-12-31'), '2027-01-04'); a.equal(toplantiGunu('2027-01-04'), '2027-01-04'); a.equal(toplantiGunu('2027-01-05'), '2027-02-01'); a.equal(toplantiGunu('2028-04-30'), '2028-05-02');
});
test('ölçüler yalnız kaydı olan aydan çıkar', () => {
  const D = [{ ay: '2027-02', turlar: [{ gonderim: '2027-01-18T09:00:00.000Z', karar: '2027-01-20T09:00:00.000Z', rev: true }, { gonderim: '2027-01-21T09:00:00.000Z', karar: '2027-01-22T09:00:00.000Z' }] }, { ay: '2027-01' }];
  a.deepEqual(olculer(M, D), [{ ay: '2027-02', gec: 3, donus: 1.5, tur: 1 }]);
});
test('takvim dosyası: müşteriye iç bitiş yazılmaz, metin kaçışlıdır', () => {
  const b = { marka: { ...M, ad: 'A, B' }, icerikler: [], donemler: [], bulusmalar: [{ id: 'b', tur: 'toplanti', ad: 'Hizalama; iki ay', tarih: '2027-01-09', saat: '11:00' }], etkinlikler: [], teslimler: [], olaylar: [] };
  const oku = ekip => icsYaz('GRIYER', sonTarihler(b, '2026-12-31', ekip), new Date('2026-12-31')), e = oku(true), m = oku(false);
  a.match(e, /^BEGIN:VCALENDAR\r\n/); a.match(e, /iç bitiş/i); a.doesNotMatch(m, /iç bitiş/i); a.match(e.replace(/\r\n /g, ''), /Hizalama\\; iki ay/); a.doesNotMatch(e, /[^\r]\n/);
});

/* ---- sunucu üzerinden ---- */
const env = { DB: d1(), ASSETS: varliklar, EKIP_SIFRE: 'cok-gizli-ekip-sifresi' }; let cerez = '', A, ma, I;
const cagir = async (y, yol, g, h = {}) => { const r = await worker.fetch(new Request('https://hub.test/api/' + yol, { method: y, headers: { 'x-hub': '1', ...h }, body: y === 'GET' ? undefined : JSON.stringify(g || {}) }), env, {}); return { kod: r.status, v: await r.json(), h: r.headers }; };
const ekip = (y, yol, g) => cagir(y, yol, g, { cookie: cerez }), paket = async () => (await ekip('GET', 'marka/' + A.id)).v, ic = async id => (await paket()).icerikler.find(x => x.id === id);
test('hazırlık: marka, ayın içerikleri', async () => {
  cerez = (await cagir('POST', 'giris', { ad: 'Test', sifre: env.EKIP_SIFRE })).h.get('set-cookie').split(';')[0]; A = (await ekip('POST', 'marka', { ad: 'A', kisi: 'Ayşe', teslimGunu: 15, yayinGun: [1, 3] })).v;
  const k = (await paket()).baglantilar[0].anahtar; ma = (y, yol, g) => cagir(y, yol, g, { 'x-hub-anahtar': k });
  I = (await ekip('POST', `marka/${A.id}/toplu`, { satirlar: [1, 2, 3].map(n => ({ ay: '2031-02', tarih: `2031-02-0${n}`, baslik: 'İ' + n, metin: 'm', linkler: ['https://a.com/1.jpg'] })) })).v.icerikler; a.equal(I.length, 3);
});
test('teslim günü ilk yazıldığında başlangıcı kendiliğinden işlenir; sonra değişince başa dönmez', async () => {
  const b = (await ekip('POST', 'marka', { ad: 'Gün' })).v; a.equal(b.teslimBas, undefined); const y = (await ekip('PUT', 'marka/' + b.id, { teslimGunu: 5 })).v; a.match(y.teslimBas, /^\d{4}-\d\d-\d\d$/); a.equal((await ekip('PUT', 'marka/' + b.id, { teslimGunu: 9 })).v.teslimBas, y.teslimBas); a.equal((await ekip('PUT', 'marka/' + b.id, { teslimGunu: 40 })).kod, 400); await ekip('DELETE', 'marka/' + b.id, { onay: 'Gün' });
});
test('kayan yayın kendi paketinde kalır; dizme de ayı değiştirmez, yayımlanana dokunmaz', async () => {
  await ekip('PUT', 'icerik/' + I[0].id, { tarih: '2031-03-04' }); a.equal((await ic(I[0].id)).ay, '2031-02');
  const r = await ekip('POST', `marka/${A.id}/diz`, { satirlar: [{ id: I[1].id, tarih: '2031-03-06', saat: '16:30' }] }); a.equal(r.v.sayi, 1); const x = await ic(I[1].id); a.deepEqual([x.ay, x.tarih, x.saat], ['2031-02', '2031-03-06', '16:30']);
  a.equal((await ma('POST', `marka/${A.id}/diz`, { satirlar: [] })).kod, 404);
});
test('kreatif yön, sonuç, takip izi ve kontrol imzası müşteriye çıkmaz; gündemi çıkar', async () => {
  await ekip('PUT', `donem/${A.id}/2031-02`, { odak: 'Fuar var', yon: 'GİZLİ-YÖN', sonuc: 'olmadi', kontrol: true }); await ekip('POST', `donem/${A.id}/2031-02/iz`, { ne: 'istendi' }); await ekip('POST', `marka/${A.id}/gonder`, { idler: I.map(i => i.id) });
  const m = (await ma('GET', 'marka/' + A.id)).v, d = m.donemler[0]; a.equal(d.odak, 'Fuar var'); a.deepEqual(['yon', 'sonuc', 'kontrol', 'turlar', 'hatirlatma'].filter(k => k in d), []); a.equal(d.istendi, true); a.doesNotMatch(JSON.stringify(m), /GİZLİ-YÖN|olmadi/);
  a.equal((await ma('POST', `donem/${A.id}/2031-02/iz`, { ne: 'istendi' })).kod, 403); a.equal((await ekip('POST', `donem/${A.id}/2031-02/iz`, { ne: 'yon' })).kod, 400); a.equal((await ekip('PUT', `donem/${A.id}/2031-02`, { sonuc: 'saçma' })).v.sonuc, null);
});
test('küçük yazım düzeltmesi onayı düşürmez ama kayda geçer; öteki metin değişikliği düşürür', async () => {
  await ekip('POST', `donem/${A.id}/2031-02/karar`, { kalan: 'onay', adina: 'Ayşe' }); await ekip('PUT', 'icerik/' + I[0].id, { metin: 'm.', kucuk: true }); a.equal((await ic(I[0].id)).durum, 'onayli'); a.equal((await paket()).olaylar.filter(o => o.tur === 'duzeltme').length, 1);
  await ekip('PUT', 'icerik/' + I[1].id, { metin: 'bambaşka' }); a.notEqual((await ic(I[1].id)).durum, 'onayli');
});
test('buluşmayı müşteri görür, yazamaz; kararı toplantı ekranına gelir', async () => {
  const b = (await ekip('POST', 'bulusma', { marka: A.id, tur: 'workshop', ad: 'Yön', tarih: '2020-01-01', karar: '- Bir\n\nİki' })).v; a.equal((await ma('GET', 'marka/' + A.id)).v.bulusmalar[0].ad, 'Yön'); a.notEqual((await ma('PUT', 'bulusma/' + b.id, { ad: 'x' })).kod, 200);
  a.deepEqual((await ekip('GET', 'markalar')).v.markalar[0].ozet.toplanti.kararlar, ['Bir', 'İki']);
});
test('takvim linki: onay anahtarından ayrıdır, yanlış anahtar 404, müşteri dosyasında ekip tarihi yok', async () => {
  const k = (await ma('POST', 'takvim')).v.anahtar, e = (await ekip('POST', 'ayar/takvim')).v.anahtar, al = x => worker.fetch(new Request(`https://hub.test/takvim/${x}.ics`), env, {}); a.notEqual(k, (await paket()).baglantilar[0].anahtar); a.equal((await ma('POST', 'takvim')).v.anahtar, k);
  const m = await al(k), t = await m.text(); a.equal(m.status, 200); a.match(m.headers.get('content-type'), /text\/calendar/); a.doesNotMatch(t, /iç bitiş|notlarını isteyin/); a.equal((await al(e)).status, 200); a.equal((await al('x'.repeat(32))).status, 404);
});
test('yapıldı: dosyası Drive’da değişen revizyon hazır sayılır; müşteri bu olayı görmez', async () => {
  await ekip('POST', 'bulusma', { marka: A.id, tur: 'cekim', ad: 'Showroom', tarih: '2020-02-01', karar: 'KARAR-DEĞİL' }); a.ok(!(await ekip('GET', 'markalar')).v.markalar[0].ozet.toplanti.kararlar.includes('KARAR-DEĞİL')); const [y] = (await ekip('POST', `marka/${A.id}/toplu`, { satirlar: [{ ay: '2031-05', baslik: 'R', metin: 'm', linkler: ['https://a.com/1.jpg'] }] })).v.icerikler; await ekip('POST', `marka/${A.id}/gonder`, { idler: [y.id] }); await ma('POST', `icerik/${y.id}/olay`, { tur: 'revizyon', metin: 'logo küçülsün', surum: 1, guncel: (await ic(y.id)).guncel }); await ma('POST', `donem/${A.id}/2031-05/karar`);
  a.equal((await ic(y.id)).durum, 'revizyon'); a.equal(revizyonHazir(await ic(y.id)), false); await new Promise(r => setTimeout(r, 5)); await ekip('POST', `icerik/${y.id}/olay`, { tur: 'yapildi' }); a.equal(revizyonHazir(await ic(y.id)), true); a.ok(!(await ma('GET', 'marka/' + A.id)).v.olaylar.some(o => o.tur === 'yapildi'));
});
