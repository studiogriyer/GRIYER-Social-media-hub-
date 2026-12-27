// Sorumlu alanı ve ekibin iş listesi: sıra, ad eşleşmesi ve müşteriden gizlilik.
import test from 'node:test'; import a from 'node:assert/strict';
import { isListesi, isSirala, sorumluMu, istek } from '../src/cekirdek.js'; import { ekipAdlari, pano } from '../src/arayuz/ekranlar.js'; import { bellek } from '../src/arayuz/yardimci.js';
import { bellekDepo } from '../src/depo.js'; import { ornekVeri } from '../src/demo/ornek.js'; import { donustur } from '../araclar/notiondan.mjs';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os';
import worker from '../src/worker.js'; import { d1, varliklar } from '../araclar/yerel.mjs';
const GUN = '2027-01-10', gz = g => g + 'T09:00:00.000Z', SIR = 'SORUMLU-GİZLİ-7';
const ic = (id, durum, tarih, ek = {}) => ({ id, marka: 'm', baslik: id, tip: 'post', metin: 'm', durum, tarih, ay: '2027-01', ...ek }), dosya = (icerik, ek = {}) => ({ id: 'd' + icerik, icerik, url: 'https://a.b/1.png', ...ek });
const liste = (icerikler, dosyasiz = [], olaylar = [], ek = []) => isSirala(isListesi({ icerikler, teslimler: [...icerikler.filter(i => !dosyasiz.includes(i.id)).map(i => dosya(i.id)), ...ek], olaylar }, GUN));

test('iş listesi: geciken, revizyon, eksik, müşteride bekleyen sırası; içerik başına tek satır', () => {
  const l = liste([ic('bekleyen', 'onayda', '2027-01-20', { gonderim: gz('2027-01-05') }), ic('eksik', 'taslak', '2027-01-13', { metin: '' }), ic('rev', 'revizyon', '2027-01-25'), ic('gec', 'onayli', '2027-01-08'), ic('bugun', 'onayli', GUN)], ['eksik'],
    [{ id: 'o', icerik: 'rev', tur: 'revizyon', rol: 'musteri', kim: 'D', metin: 'kısalsın', zaman: gz('2027-01-09') }]);
  a.deepEqual(l.map(x => [x.id, x.ne]), [['gec', 'yayin'], ['bugun', 'yayin'], ['rev', 'revizyon'], ['eksik', 'eksik'], ['bekleyen', 'onay']]);
  a.equal(l[2].metin, 'kısalsın'); a.deepEqual(l[3].eksik, ['görsel yok', 'metin yok']); a.equal(l[4].bekler, 5);
});
test('iş listesi: acelesi olmayan görünmez; yakın ama hazır taslak, yakın onay ve kapalı dosya görünür', () => {
  const l = liste([ic('uzak', 'taslak', '2027-02-20', { metin: '' }), ic('yeni', 'onayda', '2027-01-20', { gonderim: gz('2027-01-09') }), ic('hazir', 'onayli', '2027-01-12'), ic('eski', 'yayinda', '2027-01-01'), ic('tarihsiz', 'taslak', null), ic('hikaye', 'onayli', '2027-01-12', { tip: 'story', metin: '' }),
    ic('gonder', 'taslak', '2027-01-14'), ic('acil', 'onayda', '2027-01-11', { gonderim: gz(GUN) }), ic('kapali', 'onayli', '2027-02-01')], [], [], [dosya('kapali', { id: 'k', erisim: 'kapali' })]);
  a.deepEqual(l.map(x => [x.id, x.ne]), [['gonder', 'gonder'], ['kapali', 'paylasim'], ['acil', 'onay']]);
});
test('yayımlanmış içerikteki yanıtsız not kaybolmaz', () => a.deepEqual(liste([ic('y', 'yayinda', '2027-01-02')], [], [{ id: 'o', icerik: 'y', tur: 'yorum', rol: 'musteri', kim: 'D', metin: 'link?', zaman: gz('2027-01-03') }]).map(x => x.ne), ['not']));
test('ad eşleşmesi Türkçe harfe, boşluğa ve çoklu ada dayanıklı', () => {
  for (const [x, y] of [['IŞIL', 'ışıl'], ['İLKER', 'ilker'], ['Ilker', 'İlker'], [' ece  naz ', 'Ece Naz'], ['Ada, Ece', 'ECE'], ['I\u0307lker', 'İlker']]) a.ok(sorumluMu(x, y), x + '=' + y);
  for (const [x, y] of [['Ece', 'Ecem'], [null, 'Ece'], ['', ''], ['Ece', '']]) a.ok(!sorumluMu(x, y));
  a.deepEqual(ekipAdlari({ ben: { ad: 'Ece' }, icerikler: [{ sorumlu: 'ECE' }, { sorumlu: 'Ada' }, {}], markalar: [{ ozet: { sorumlular: ['ada', 'Işıl'] } }] }), ['Ece', 'Ada', 'Işıl']);
});
test('pano: “Benim işlerim” süzer, sorumlusuzların sayısı kalır, yazılan ad kaçışlanır', async () => {
  const depo = bellekDepo(ornekVeri(GUN)), ben = { rol: 'ekip', ad: 'ESLEM' }, ek = { simdi: () => new Date(gz(GUN)) };
  await istek(depo, ben, 'PUT', 'icerik/k3', { sorumlu: '<b>Mert' });
  const s = { ben, ekip: true, ...await istek(depo, ben, 'GET', 'markalar', {}, ek) }, hepsi = pano(s).s; a.match(hepsi, /&lt;b&gt;Mert/); a.ok(!hepsi.includes('<b>Mert')); a.match(hepsi, /\d+ içerik · \d+ sorumlusuz/); a.match(hepsi, /Ofisten bir köşe/);
  bellek.setItem('hub.isler', 'benim'); const b = pano(s).s; bellek.removeItem('hub.isler');
  a.ok(!b.includes('Yayımlandıysa işaretleyin')); a.match(b, /Yeni yıl mesajı/); a.match(b, /Görseli ve metni ekleyin/); a.match(b, /Sorumlusu olmayan \d+ içerik/);
});

test('sorumlu müşterinin hiçbir yanıtına girmez; ekipte, yedekte ve toplu eklemede durur', async () => {
  const env = { DB: d1(), ASSETS: varliklar, EKIP_SIFRE: 'cok-gizli-ekip-sifresi' };
  const cagir = async (y, yol, g, h) => { const r = await worker.fetch(new Request('https://hub.test/api/' + yol, { method: y, headers: { 'x-hub': '1', ...h }, body: y === 'GET' ? undefined : JSON.stringify(g || {}) }), env, {}); return { kod: r.status, ham: await r.clone().text(), v: await r.json(), h: r.headers }; };
  const cookie = (await cagir('POST', 'giris', { ad: 'E', sifre: env.EKIP_SIFRE })).h.get('set-cookie').split(';')[0], ekip = (y, yol, g) => cagir(y, yol, g, { cookie });
  const m = (await ekip('POST', 'marka', { ad: 'M', kisi: 'D' })).v, ay = '2026-11', { icerikler: [i, yay] } = (await ekip('POST', `marka/${m.id}/toplu`, { satirlar: ['Bir', 'Yayında'].map(baslik => ({ ay, tarih: ay + '-05', baslik, metin: 'm', sorumlu: `  ${SIR} `, linkler: ['https://a.b/1.png'] })) })).v; a.equal(i.sorumlu, SIR);
  await ekip('POST', `marka/${m.id}/gonder`, { idler: [i.id, yay.id] }); await ekip('POST', `icerik/${yay.id}/durum`, { durum: 'yayinda' });
  const izle = (await ekip('POST', 'baglanti', { marka: m.id, ad: 'İ', rol: 'izle' })).v, onay = (await ekip('GET', 'marka/' + m.id)).v.baglantilar[0];
  const r = await ekip('POST', 'rapor/veri', { marka: m.id, ay, hesap: { erisim: 1200, takipci: 500 } }); a.equal(r.kod, 200, r.ham); const rp = await ekip('POST', 'rapor/uret', { marka: m.id, ay }); a.equal(rp.kod, 200, rp.ham); const yp = await ekip('POST', `rapor/${m.id}:${ay}/yayimla`); a.equal(yp.kod, 200, yp.ham);
  const gizli = (y, ad) => { a.equal(y.kod, 200, ad + y.ham); a.ok(!y.ham.includes(SIR) && !y.ham.includes('sorumlu') && !y.ham.includes('"isler"'), ad); return y.v; };
  const M = (y, yol, g, k = onay) => cagir(y, yol, g, { 'x-hub-anahtar': k.anahtar }), paket = async () => gizli(await M('GET', 'marka/' + m.id), 'paket'), P = await paket(); a.equal(P.icerikler.length, 2); a.equal(P.raporlar.length, 1);
  gizli(await M('GET', 'marka/' + m.id, null, izle), 'izleyen'); gizli(await cagir('GET', 'marka/' + m.id, null, { cookie, 'x-hub-anahtar': onay.anahtar }), 'ekip önizlemesi'); gizli(await M('GET', 'ben'), 'ben');
  const karar = async (tur, metin) => gizli(await M('POST', `icerik/${i.id}/olay`, { tur, metin, surum: 1, guncel: (await paket()).icerikler.find(x => x.id === i.id).guncel }), tur);
  await karar('yorum', 'x'); await karar('revizyon', 'x'); await karar('geriAl'); await karar('onay'); gizli(await M('PUT', `donem/${m.id}/2027-02`, { brief: 'x' }), 'brief');
  for (const [y, yol] of [['GET', 'markalar'], ['GET', 'yedek'], ['PUT', 'icerik/' + i.id]]) { const z = await M(y, yol, { sorumlu: 'y' }); a.equal(z.kod, 404); a.ok(!z.ham.includes(SIR)); }
  // Atama müşterinin gördüğünü değiştirmez, iz bırakmaz; bayat sürümle yazılamaz.
  const once = JSON.stringify(await paket()), e = (await ekip('GET', 'marka/' + m.id)).v.icerikler.find(x => x.id === i.id);
  a.equal((await ekip('PUT', 'icerik/' + i.id, { sorumlu: 'Ada', rv: e.rv })).kod, 200); a.equal((await ekip('PUT', 'icerik/' + i.id, { sorumlu: 'Ece', rv: e.rv })).kod, 409);
  const s = JSON.parse(JSON.stringify(await paket())), rvsiz = x => JSON.stringify(x.icerikler.map(({ rv, ...k }) => k)); a.equal(rvsiz(s), rvsiz(JSON.parse(once))); a.equal(JSON.stringify(s.olaylar), JSON.stringify(JSON.parse(once).olaylar));
  a.equal((await ekip('GET', 'yedek')).v.kayitlar.icerik.find(x => x.id === i.id).sorumlu, 'Ada'); a.equal((await ekip('PUT', 'icerik/' + i.id, { sorumlu: '  ' })).v.sorumlu, null);
});
test('Notion’dan gelen sorumlu ekibe taşınır, müşteriye gitmez', async () => {
  const d = mkdtempSync(tmpdir() + '/sorumlu-'); mkdirSync(d + '/Uydurma Marka'); writeFileSync(d + '/Uydurma Marka 2234567890abcdef1234567890abcdef.md', '# Uydurma Marka\n'); writeFileSync(d + '/Uydurma Marka/Plan 1234567890abcdef1234567890abcdef.csv', 'Ad,Tarih,Sorumlu,Metin\nBir,2027-01-12,"Ada, Ece",Merhaba\n'); const y = donustur(d, { simdi: new Date(gz(GUN)) }); rmSync(d, { recursive: true });
  const k = y.yedek.kayitlar, i = k.icerik[0]; a.equal(i.sorumlu, 'Ada, Ece'); a.ok(sorumluMu(i.sorumlu, 'ece'));
  const depo = bellekDepo(Object.entries(k).flatMap(([tur, l]) => l.map(v => ({ tur, id: v.id, marka: v.marka || null, veri: { ...v, ...(tur === 'icerik' ? { durum: 'onayda' } : {}) } })))), p = await istek(depo, { rol: 'onay', ad: 'D', marka: i.marka }, 'GET', 'marka/' + i.marka); a.equal(p.icerikler.length, 1); a.ok(!JSON.stringify(p).includes('Ada, Ece'));
});

test('sorumlu adı e-posta biçimindeki oturum adıyla da eşleşir', () => {
  for (const [s, ad, y] of [['Ayşe', 'ayse.yilmaz', true], ['Ayşe Yılmaz', 'ayse.yilmaz', true], ['Mert, Işıl', 'isil', true], ['İPEK', 'ipek', true], ['Ayşe Demir', 'ayse.yilmaz', false], ['Mert', 'ayse', false], ['', 'ayse', false], ['Mert', '', false]]) a.equal(sorumluMu(s, ad), y, s + ' / ' + ad);
});
