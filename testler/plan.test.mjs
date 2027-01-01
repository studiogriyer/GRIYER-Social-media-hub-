// Drive'dan plan alma. Bütün metin ve adlar uydurmadır.
import test from 'node:test'; import a from 'node:assert/strict';
import { spawn, execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { once } from 'node:events'; import { existsSync } from 'node:fs';
import { sutunBasi, yazisiz, kapakAyi, yilsizAy, linkleriCoz, aylariBul, yarila, bol, esle, kareler, klasorCoz, planSec, ayBul, kutular, metinCoz, birlestir, baslikBul, eslestir, gunBul, yay, ayniIz, metinIzi } from '../src/plan.js';
import worker from '../src/worker.js'; import { d1, varliklar } from '../araclar/yerel.mjs';

const giris = (id, ad, klasor) => `<div class="flip-entry" id="entry-${id}" tabindex="0"><a href="https://drive.google.com/${klasor ? 'drive/folders/' + id : 'file/d/' + id + '/view'}" target="_blank"><div class="flip-entry-title">${ad}</div></a></div>`;
const klasorHtml = (ad, l) => `<title>${ad}</title><div class="flip-entries">${l.join('')}</div>`;
const satir = (...t) => t.map((x, i) => (typeof x === 'string' ? { text: x, y0: i * 100, y1: i * 100 + 30, conf: 95 } : x));

test('klasör listesi: ad, klasör ayrımı, özel karakter; okunamayan sayfa null', () => {
  const k = klasorCoz(klasorHtml('Kasım', [giris('A1', 'Ek &amp; Dosya', 1), giris('B2', '01_a.mp4')])); a.deepEqual(k, { ad: 'Kasım', l: [{ id: 'A1', ad: 'Ek & Dosya', klasor: true }, { id: 'B2', ad: '01_a.mp4', klasor: false }] });
  a.equal(klasorCoz('<html>Oturum açın</html>'), null); a.deepEqual(klasorCoz(klasorHtml('Boş', [])).l, []);
});
test('plan PDF’i ve ayı: en yeni sürüm seçilir', () => {
  a.equal(planSec([{ ad: 'Fatura.pdf' }, { ad: 'Nova_Kasım_2026_v2.pdf' }, { ad: 'Nova_Kasım_2026_v3.pdf' }, { ad: 'a.mp4' }]).ad, 'Nova_Kasım_2026_v3.pdf'); a.equal(planSec([{ ad: 'a.mp4' }]), null);
  a.equal(planSec([{ ad: 'Plan - 1.pdf', yer: '01_Carousel' }, { ad: 'Nova_Aralık 2026.pdf', yer: '' }, { ad: 'Nova_Aralık 2026_v3.pdf', yer: 'Revizyon_v3' }]).yer, 'Revizyon_v3'); a.equal(planSec([{ ad: 'Nova_Kalan içerikler_v2.pdf', yer: 'Kalan' }, { ad: 'Nova_Şubat 2026.pdf', yer: '' }]).yer, ''); a.equal(planSec([{ ad: 'Nova_Aralık İçerikleri Materyal İhtiyaçları.pdf', yer: '' }, { ad: 'Nova_Aralık 2025.pdf', yer: '' }]).ad, 'Nova_Aralık 2025.pdf'); a.equal(ayBul('Nova_November_2026_V3.pdf'), '2026-11');
  a.equal(ayBul('Nova_Ekim_2026_ v2.pdf'), '2026-10'); a.equal(ayBul('AĞUSTOS 2027'), '2027-08'); a.equal(ayBul('Nova v2.pdf'), null); a.deepEqual(gunBul('29 Ekim Story'), { gun: 29, ay: 10 });
});
test('metin: paragraf, sarma, ekip notu ve tanıma hataları', () => {
  const r = metinCoz([{ text: '08_İçerik Metni', y0: 0, y1: 30, conf: 90 }, { text: 'Uzun cümle ikinci', y0: 100, y1: 130, conf: 95 }, { text: 'satıra taşar.', y0: 140, y1: 170, conf: 95 }, { text: '* Türkçe metin.', y0: 240, y1: 270, conf: 95 }, { text: '(Onovaseramik', y0: 340, y1: 370, conf: 90 }, { text: '@ikincihesap', y0: 380, y1: 410, conf: 90 }, { text: '#Nova HSeramik +Isik #0rta #LUMİ', y0: 480, y1: 510, conf: 90 }, { text: 'Not: İçerik Reels.', y0: 580, y1: 610, conf: 90 }, { text: 'xq', y0: 700, y1: 730, conf: 30 }]);
  a.deepEqual(r, { no: 8, ic: false, platform: [], metin: 'Uzun cümle ikinci satıra taşar.\n\n• Türkçe metin.\n\n@novaseramik\n@ikincihesap\n\n#Nova #Seramik #Isik #Orta #LUMI', not: 'İçerik Reels.' });
  a.equal(metinCoz(satir('Mina Vasguezo', '#MinaVasquezo')).metin, 'Mina Vasquezo\n\n#MinaVasquezo'); a.equal(metinCoz(satir('İletişim için yazın', 'İÇERİK güzel')).metin, 'İletişim için yazın\n\nİÇERİK güzel');
  a.equal(birlestir(satir('aksam isigi Señora', 'NOVA art'), satir('akşam ışığı Sefora', 'NOVA art'))[0].text, 'akşam ışığı Señora'); a.equal(baslikBul('#etiket\n• Bir başlık.\ndevam'), 'Bir başlık');
});
test('metin: iç sayfa, etiket ve platform satırı, tireyle bölünen sözcük', () => {
  const r = metinCoz(satir('Birinci.', 'Etiketlenecek kişiler burada.', 'Etiket: @nova @mina', 'Paylaşılacak Platformlar: Instagram, Linkedin')); a.deepEqual(r.platform, ['Instagram', 'LinkedIn']); a.equal(r.not, 'Etiketlenecek: @nova @mina');
  a.equal(metinCoz(satir('03_İçerik İç Metni', 'Yazı')).ic, true); a.equal(metinCoz([{ text: 'uzun çalış-', y0: 0, y1: 30 }, { text: 'ma alanı', y0: 36, y1: 66 }]).metin, 'uzun çalışma alanı');
});
test('ay: sayılı başlık, kapaktaki güncelleme tarihi, yılı yazmayan plan', () => {
  a.equal(ayBul('032026'), '2026-03'); a.equal(ayBul('Ocak_2026'), '2026-01'); a.equal(kapakAyi('Nova\nAralık Ayı\n05.01.2026'), '2025-12'); a.equal(kapakAyi('Ocak Ayı 02.02.2026'), '2026-01'); a.equal(kapakAyi('Ocak Ayı 20.12.2025'), '2026-01');
  a.equal(yilsizAy('Kasım', '2026-12-30'), '2026-11'); a.equal(yilsizAy('Ocak', '2026-12-30'), '2027-01'); a.equal(yilsizAy('Aralık', '2027-01-04'), '2026-12'); a.equal(yilsizAy('Plan', '2026-12-30'), null);
});
test('yapıştırılan liste: ay başlığı altındaki linke gider, aynı link bir kez, başka adres alınmaz', () => {
  const A = 'a'.repeat(20), B = 'b'.repeat(20), C = 'c'.repeat(20); a.deepEqual(linkleriCoz(`Monthly Content Plans\n032026\n05_Plan https://drive.google.com/open?id=${A}&usp=drive_fs\nŞubat 2026\nhttps://drive.google.com/drive/folders/${B}?usp=sharing\nhttps://drive.google.com/drive/folders/${B}\nhttps://evil.test/folders/${C}\nhttps://drive.google.com/file/d/${C}/view`),
    [{ id: A, ay: '2026-03', cins: 'belirsiz' }, { id: B, ay: '2026-02', cins: 'klasor' }, { id: C, ay: '2026-02', cins: 'dosya' }]); a.deepEqual(linkleriCoz('merhaba'), []);
});
test('marka klasöründen bütün aylar bulunur; eski ve kapalı klasör ayrı bildirilir', async () => {
  const K = (id, ad) => ({ id, ad, klasor: true }), F = (id, ad) => ({ id, ad, klasor: false }), A = { kok: { ad: 'Nova', l: [K('m', 'Marka kimliği'), K('y', '2026')] }, y: { ad: '2026', l: [K('e', '01_Ekim'), K('k', '02_Kasım')] }, e: { ad: '01_Ekim', l: [K('ep', '05_Plan')] }, ep: { ad: '05_Plan', l: [F('p1', 'Nova_Ekim_2026.pdf'), F('v1', '01_a.mp4'), K('r', 'Revizyon'), K('x', 'x'), K('kap', 'Story')] }, r: { ad: 'Revizyon', l: [F('p2', 'Nova_Ekim_2026_v2.pdf')] }, k: { ad: '02_Kasım', l: [F('p3', 'Nova_Kasım_2026.pdf')] } }, bakilan = [];
  const l = await aylariBul(async id => { bakilan.push(id); if (!A[id]) throw new Error('kapalı'); return A[id]; }, 'kok'); a.deepEqual(l.map(x => [x.id, x.ay, x.plan.id]).sort(), [['ep', '2026-10', 'p2'], ['k', '2026-11', 'p3']]);
  const e = l.find(x => x.id === 'ep'); a.deepEqual([e.atlanan, e.acilmayan], [['x'], ['Story']]); a.ok(!bakilan.includes('x') && !bakilan.includes('m')); await a.rejects(aylariBul(async () => ({ ad: 'k', l: Array.from({ length: 9 }, (_, i) => K('z' + i, 'a')) }), 'k', { enCok: 30 }), /çok büyük/);
});
test('kareler: bitişik dizilen bölünür, video yazısı ayrılır, dar bulunan komşusuna oturur, ince çerçeve silinmez', () => {
  const k = (x0, y0, w, h) => ({ x0, y0, x1: x0 + w, y1: y0 + h }), en = l => l.map(x => x.x1 - x.x0); a.equal(bol([k(0, 0, 160, 200), k(0, 300, 560, 100)]).length, 8); a.equal(bol([k(0, 0, 160, 200), k(0, 300, 200, 100)]).length, 2);
  const v = bol([k(0, 0, 160, 200), k(0, 300, 80, 100), k(90, 300, 80, 108), k(180, 300, 80, 100)]); a.ok(v[2].etiketli); a.equal(v[2].y1, 400); a.deepEqual(en(esle([k(0, 0, 160, 200), k(0, 300, 80, 100), k(95, 310, 60, 70), k(180, 300, 80, 100)])), [160, 80, 80, 80]);
  const p = new Uint8ClampedArray(8 * 8 * 4).fill(255); for (let y = 0; y < 8; y++) p.set([200, 200, 200], (y * 8 + 3) * 4); a.equal(yarila(p, 8, 8).p[4], 200);
});
test('görsel kutuları: büyük görseller bulunur, yazı elenir, sıra korunur', () => {
  const w = 1000, h = 560, p = new Uint8ClampedArray(w * h * 4).fill(255), boya = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.set([40, 90, 60], (y * w + x) * 4); };
  boya(30, 40, 230, 290); boya(160, 382, 270, 520); boya(30, 380, 140, 520); boya(400, 50, 800, 62); a.deepEqual(kutular(p, w, h).map(k => k.x0 + 1), [30, 30, 160]);
});
test('eşleştirme: numara, addan öneri, hikâye klasörü, artan dosya, uyarı', () => {
  const P = (no, metin, not = '', n = 1) => ({ no, metin, not, gorseller: Array(n).fill({}) }), D = (id, ad, yer = '') => ({ id, ad, yer });
  const r = eslestir([P(1, 'Bir', 'İçerik Reels olarak iletilmiştir.'), P(2, 'Lumina ile ışık', '', 4), P(3, 'Üç'), P(4, 'Dört', '2. kare videodur', 3)], [D('a', '01_Reels.mov'), D('b', 'LUMINA_Carousel.mp4'), D('c', 'rastgele.mp4'), D('d', '03.jpg'), D('e', '01.mp4', '29 Ekim Story'), D('f', '2026 fikir.mp4')]);
  a.deepEqual(r.icerikler.map(i => [i.tip, i.dosyalar.map(d => d.id).join('')]), [['reel', 'a'], ['carousel', 'b'], ['post', 'd'], ['carousel', '']]); a.match(r.icerikler[1].uyari[0], /Numarasız/); a.match(r.icerikler[3].uyari[0], /video yok/);
  a.deepEqual(r.hikayeler.map(x => [x.ad, x.tarih.gun, x.dosyalar.length]), [['29 Ekim Story', 29, 1]]); a.deepEqual(r.kalan.flatMap(x => x.dosyalar.map(f => f.id)).sort(), ['c', 'f']);
});
test('eşleştirme: diller, sürüm, takım klasörü, kaydırmalıdaki yer, özel gün, fuar günü', () => {
  const P = (no, n = 1, ek = {}) => ({ no, metin: 'Metin ' + no, not: '', gorseller: Array.from({ length: n }, () => ({})), ...ek }), D = (id, ad, yer = '') => ({ id, ad, yer });
  const r = eslestir([P(1), P(2, 0), P(3, 4), P(4, 3)], [D('tr', '01_Reels_TR_v2.mp4'), D('es', '01_Reels_TR.mp4'), D('en', '01_Reels_EN.mp4'), D('ge', '01_Reels_GER.mp4'), D('t1', '1.jpg', '02_Carousel_Nova'), D('t2', '2.mp4', '02_Carousel_Nova'), D('k', '03_Carousel-2.mp4'), D('o', '22 Haziran Gunu_v5.mp4'), D('s1', '1.mp4', 'Story / Nova'), D('s2', '1.mp4', 'Story / Nova / EN'), D('g', '3.jpg', '2. Gün'), D('b', '04_a.mp4')]), ids = l => l.map(f => f.id).join(' '), [i1, i2, i3, i4] = r.icerikler;
  a.equal(ids(i1.dosyalar), 'tr'); a.equal(i1.bilgi, 'Öteki diller eklenmedi: EN, DE'); a.equal(ids(i2.takim), 't1 t2'); a.equal(i2.tip, 'carousel'); a.deepEqual(kareler(i3).l.map(x => [x.g, x.f?.id]), [[0, undefined], [1, 'k'], [2, undefined], [3, undefined]]); a.match(i4.uyari.join(), /yeri yazmıyor/); a.equal(kareler(P(4, 3, { gorseller: [{}, { video: 1 }, {}], dosyalar: i4.dosyalar }), 'carousel').l[1].f.id, 'b');
  a.deepEqual(r.hikayeler.map(h => [h.tip, ids(h.dosyalar)]), [['story', 's1'], ['reel', 'o']]); a.deepEqual(r.kalan.map(x => [x.ad, ids(x.dosyalar)]), [['2. Gün', 'g']]);
});
test('tarih dağıtma ve değişiklik izi', () => {
  a.deepEqual(yay('2026-11', [1], 3), ['2026-11-02', '2026-11-09', '2026-11-23']); a.deepEqual(yay('2026-11', [7], 2, '2026-11-20'), ['2026-11-22', '2026-11-29']); a.deepEqual(yay('2026-11', [7], 2, '2026-11-25'), ['2026-11-29', null]);
  a.ok(ayniIz('00ff00ff00ff00ff', '00ff00ff00ff00fe')); a.ok(!ayniIz('00ff00ff00ff00ff', 'ff00ff00ff00ff00')); a.ok(!ayniIz('00ff00ff00ff00ff.00ff00ff00ff00ff', '00ff00ff00ff00ff')); a.equal(metinIzi('a  b\n'), metinIzi('a b')); a.notEqual(metinIzi('a'), metinIzi('b'));
});

test('sunucu: yalnız ekip, yalnız Drive, yalnız PDF ve JPEG; görsel adresi çalışır, marka silinince gider', async t => {
  const env = { DB: d1(), ASSETS: varliklar, EKIP_SIFRE: 'cok-gizli-ekip-sifresi' }, asil = globalThis.fetch, gidilen = []; t.after(() => { globalThis.fetch = asil; });
  const KOK = 'k'.repeat(25), ALT = 's'.repeat(25), KAP = 'z'.repeat(25), PDF = 'p'.repeat(25);
  const parca = []; globalThis.fetch = async (u, o) => { u = String(u); gidilen.push(u); parca.push(o?.headers?.range); const id = new URL(u).searchParams.get('id'); if (u.includes('embeddedfolderview')) return id === KOK ? new Response(klasorHtml('Kasım 2026', [giris(ALT, '29 Ekim Story', 1), giris(KAP, 'Kapalı', 1), giris(PDF, 'Plan.pdf'), giris('v'.repeat(25), '01.mp4')])) : id === ALT ? new Response(klasorHtml('s', [giris('o'.repeat(25), 'Opsiyon_01.mp4')])) : new Response('Oturum açın', { status: 200 }); const r = o?.headers?.range; return new Response('%PDF-1', { status: r ? 206 : 200, headers: { ...(r ? { 'content-range': 'bytes 0-5/900' } : {}), 'content-disposition': `attachment; filename="${id === PDF ? Buffer.from('Plan_Aralık.pdf').toString('latin1') : 'a.html'}"` } }); };
  const c = (y, yol, g, h) => worker.fetch(new Request('https://hub.test/' + yol, { method: y, headers: { 'x-hub': '1', ...h }, body: g && JSON.stringify(g) }), env, { waitUntil() {} });
  const cerez = { cookie: (await c('POST', 'api/giris', { ad: 'T', sifre: env.EKIP_SIFRE })).headers.get('set-cookie').split(';')[0] }, m = await (await c('POST', 'api/marka', { ad: 'Nova' }, cerez)).json(), oku = async y => ({ kod: y.status, v: await y.json() });
  const anahtar = { 'x-hub-anahtar': (await (await c('GET', 'api/marka/' + m.id, null, cerez)).json()).baglantilar[0].anahtar };
  for (const [y, yol, g] of [['GET', 'api/plan/klasor?id=' + KOK], ['GET', 'api/plan/pdf?id=' + PDF], ['POST', 'api/gorsel', { marka: m.id, veri: '/9j/AAAA' }]]) { a.equal((await c(y, yol, g, anahtar)).status, 404); a.equal((await c(y, yol, g)).status, 401); } a.equal(gidilen.length, 0);
  const k = await oku(await c('GET', 'api/plan/klasor?id=' + KOK, null, cerez)); a.equal(k.v.ad, 'Kasım 2026'); a.deepEqual(k.v.l.map(d => [d.id, d.ad, d.klasor]), [[ALT, '29 Ekim Story', true], [KAP, 'Kapalı', true], [PDF, 'Plan.pdf', false], ['v'.repeat(25), '01.mp4', false]]);
  a.equal((await c('GET', 'api/plan/klasor?id=' + KAP, null, cerez)).status, 400); const n = gidilen.length; for (const kotu of ['x', '../../a', encodeURIComponent('https://evil.test/aaaaaaaaaaaa'), KOK + '%26a=b']) a.equal((await c('GET', 'api/plan/klasor?id=' + kotu, null, cerez)).status, 400); a.equal(gidilen.length, n); a.ok(gidilen.every(u => /^https:\/\/drive(\.usercontent)?\.google\.com\//.test(u)));
  const p = await c('GET', 'api/plan/pdf?id=' + PDF, null, cerez); a.equal(await p.text(), '%PDF-1'); a.equal(decodeURIComponent(p.headers.get('x-ad')), 'Plan_Aralık.pdf'); a.equal((await c('GET', 'api/plan/pdf?id=' + ALT, null, cerez)).status, 400);
  const y = await c('GET', 'api/plan/pdf?id=' + PDF, null, { ...cerez, range: 'bytes=0-5' }); a.equal(y.status, 206); a.equal(y.headers.get('content-range'), 'bytes 0-5/900'); a.equal(parca.at(-1), 'bytes=0-5'); await c('GET', 'api/plan/pdf?id=' + PDF, null, { ...cerez, range: 'bytes=0-5,9-99' }); a.equal(parca.at(-1), undefined);
  // Plan linkleri ekipte kalır; arşive eklenen ay müşteriye yayımlanmış görünür.
  a.equal((await c('PUT', 'api/marka/' + m.id, { planlar: [{ id: KOK, ay: '2026-01', ad: 'PLAN-GIZLI' }] }, cerez)).status, 200); await c('POST', `api/marka/${m.id}/toplu`, { yayinlandi: true, satirlar: [{ ay: '2026-01', baslik: 'Eski ay', tip: 'post' }] }, cerez); const mv = JSON.stringify((await oku(await c('GET', 'api/marka/' + m.id, null, anahtar))).v); a.ok(mv.includes('Eski ay') && !mv.includes('PLAN-GIZLI') && !mv.includes(KOK));
  a.equal((await c('POST', 'api/gorsel', { marka: m.id, veri: btoa('<svg onload=x>') }, cerez)).status, 400); a.equal((await c('POST', 'api/gorsel', { marka: 'yok', veri: '/9j/AAAA' }, cerez)).status, 404); a.equal((await c('POST', 'api/gorsel', { marka: m.id, veri: '/9j/' + 'A'.repeat(19e5) }, cerez)).status, 413);
  const g = await oku(await c('POST', 'api/gorsel', { marka: m.id, veri: '/9j/AAAA' }, cerez)), yol = new URL(g.v.url).pathname.slice(1); a.match(yol, /^g\/[\w-]{32}\.jpg$/);
  const r = await c('GET', yol); a.equal(r.headers.get('content-type'), 'image/jpeg'); a.deepEqual([...new Uint8Array(await r.arrayBuffer())], [255, 216, 255, 0, 0, 0]);
  // Kapaklı ve videolu linkler toplu ekten geçer; ekip bilgisi müşteriye gitmez.
  const T = (await oku(await c('POST', `api/marka/${m.id}/toplu`, { satirlar: [{ ay: '2026-11', baslik: 'Bir', tip: 'carousel', no: 5, iz: 'IZ-GIZLI', linkler: [{ url: g.v.url }, { url: 'https://drive.google.com/file/d/' + 'v'.repeat(25) + '/view', kapak: g.v.url, video: true }, 'https://a.com/1.jpg'] }] }, cerez))).v;
  a.deepEqual(T.teslimler.map(x => [x.sira, !!x.kapak, !!x.video]), [[0, false, false], [1, true, true], [2, false, false]]); await c('POST', `api/marka/${m.id}/gonder`, { idler: [T.icerikler[0].id] }, cerez); const mus = JSON.stringify((await oku(await c('GET', 'api/marka/' + m.id, null, anahtar))).v); a.ok(mus.includes('"Bir"') && !mus.includes('IZ-GIZLI') && !mus.includes('"no":'));
  a.equal((await c('DELETE', 'api/marka/' + m.id, { onay: 'Nova', ad: 'Nova' }, cerez)).status, 200); a.equal((await c('GET', yol)).status, 404);
});

/* ---- gerçek tarayıcı, gerçek PDF: yazısı olan ve tek resme düzleştirilmiş hâliyle ---- */
let tarayici, neden = existsSync('yayin/arac/pdf.js') ? false : 'önce npm run derle';
if (!neden) try { let pw; try { pw = await import('playwright'); } catch { pw = createRequire(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() + '/')('playwright'); } tarayici = await (pw.chromium || pw.default.chromium).launch(); } catch { neden = 'Playwright yok'; }
const PORT = 41000 + process.pid % 20000, KOK = `http://localhost:${PORT}`, SIFRE = 'yerel-deneme-sifresi'; let sunucu;
if (tarayici) { sunucu = spawn(process.execPath, ['--no-warnings', 'araclar/yerel.mjs'], { env: { ...process.env, PORT, DB: ':memory:', BOS: '1', EKIP_SIFRE: SIFRE } }); await once(sunucu.stdout, 'data'); }
test.after(async () => { await tarayici?.close(); sunucu?.kill(); });

async function pdfYap(duzlestir, ikinci = 'Çok görselli içerik.') {
  const p = await tarayici.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: duzlestir ? 3 : 1 }), kutu = (r, x, y, w, h) => `<i style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:linear-gradient(135deg,${r},#222)"></i>`;
  const s = (n, m, d) => `<section><b style="left:60px;top:50px">${n}_İçerik Görseli</b>${kutu(n % 2 ? '#a53' : '#357', 60, 110, 360, 450)}<b style="left:900px;top:50px">${n}_İçerik Metni</b><div style="left:900px;top:110px;width:900px">${m.map(x => `<p>${x}</p>`).join('')}</div>${d ? `<b style="left:60px;top:640px">İçeriğin Devamı:</b>${kutu('#592', 60, 730, 240, 300)}<b style="left:400px;top:685px">video</b>${kutu('#925', 320, 730, 240, 300)}` : ''}</section>`;
  const html = `<style>@page{size:1920px 1080px;margin:0}*{margin:0}section{position:relative;width:1920px;height:1080px;overflow:hidden;break-after:page;background:#fff;font:26px/1.3 Arial,sans-serif}section>*{position:absolute}p{margin-bottom:26px}img{display:block;width:1920px;height:1080px}</style>`;
  const govde = `<section style="background:#0b0c07"><b style="color:#fff">Kasım Ayı Planı</b></section>` + s('01', ['Işığın peşinde bir sonbahar, uzun bir cümleyle ikinci satıra taşan ve tek paragraf olarak birleşmesi gereken metin burada.', '@novaseramik', '#Nova #Seramik', 'Not: İçerik Reels olarak iletilmiştir.']) + s('02', [ikinci, 'İkinci paragraf.'], 1);
  await p.setContent(html + govde); if (duzlestir) { const l = []; for (const x of await p.$$('section')) l.push((await x.screenshot({ type: 'jpeg', quality: 92 })).toString('base64')); await p.setContent(html + l.map(b => `<img src="data:image/jpeg;base64,${b}">`).join('')); }
  const b = await p.pdf({ width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true }); await p.close(); return b;
}
async function oturum(pdf) {
  const c = await tarayici.newContext({ viewport: { width: 1300, height: 900 } }), h = { 'x-hub': '1' }, f = (ad, x) => ({ id: x.repeat(25), ad, klasor: false }); await c.request.post(KOK + '/api/giris', { headers: h, data: { ad: 'T', sifre: SIFRE } }); const m = await (await c.request.post(KOK + '/api/marka', { headers: h, data: { ad: 'Nova' + Math.random() } })).json(), d = { pdf };
  await c.route(u => u.origin !== KOK, r => r.abort()); await c.route('**/denetle', r => r.fulfill({ json: { id: 'yok', marka: m.id } }));
  const K = { k: { ad: 'Kasım', l: [f('Nova_Kasim_2026_plan.pdf', 'p'), f('01_Reels.mp4', 'a'), f('02_film.mp4', 'b'), { ...f('10 Kasım Story', 's'), klasor: true }] }, s: { ad: 's', l: [f('Opsiyon.mp4', 'c')] }, e: { ad: 'Ekim', l: [f('Nova_Ekim_2026_plan.pdf', 'p')] }, u: { ad: 'Nova', l: [{ ...f('Kasım', 'k'), klasor: true }, { ...f('Ekim', 'e'), klasor: true }] } };
  await c.route('**/api/plan/klasor*', r => { const k = K[new URL(r.request().url()).searchParams.get('id')[0]]; return r.fulfill(k ? { json: k } : { status: 400, json: { hata: 'Klasör açılamadı.' } }); }); await c.route('**/api/plan/pdf*', r => r.fulfill({ body: d.pdf, headers: { 'x-ad': 'Nova_Kasim_2026_plan.pdf' } }));
  const p = await c.newPage(); return { p, d, veri: async () => (await c.request.get(`${KOK}/api/marka/${m.id}`)).json(), koy: (id, data) => c.request.put(`${KOK}/api/icerik/${id}`, { headers: h, data }), async oku() { await p.goto('about:blank'); await p.goto(`${KOK}/ekip#${m.id}.icerik`); await p.click('.menu summary'); await p.locator('[data-is=planAl]').first().click(); if (await p.locator('.plan-ay').count()) await p.locator('[data-oku]').first().click(); else { await p.fill('[name=linkler]', 'https://drive.google.com/drive/folders/' + 'k'.repeat(25)); await p.click('.plan .ana'); } await p.waitForSelector('.plan-satir', { timeout: 60000 }); }, async ekle() { await p.click('.plan .ana'); await p.waitForSelector('dialog.plan-pencere', { state: 'detached' }); } };
}
for (const duz of [false, true]) test(duz ? 'düzleştirilmiş plan resimden okunur' : 'yazısı olan plan okunur; yeniden alınınca yalnız değişen güncellenir', { skip: neden, timeout: 110000 }, async () => {
  const { p, d, oku, ekle, veri, koy } = await oturum(await pdfYap(duz)); await oku(); a.equal(await p.inputValue('[name=ay]'), '2026-11'); await p.check('[name=gun][value="1"]', { force: true }); await ekle();
  let v = await veri(); const i = n => v.icerikler.find(x => x.no === n), t = n => v.teslimler.filter(x => x.icerik === i(n).id).sort((x, y) => x.surum - y.surum || x.sira - y.sira); a.equal(v.icerikler.length, 3);
  a.equal(i(1).tip, 'reel'); a.match(i(1).metin, /^Işığın peşinde bir sonbahar, uzun bir cümleyle ikinci satıra taşan ve tek paragraf olarak birleşmesi gereken metin burada\.\n\n@novaseramik\n\n#Nova #Seramik$/); a.match(i(1).icNot, /Reels/); a.equal(i(1).tarih, '2026-11-02'); a.ok(t(1)[0].kapak && t(1)[0].video);
  a.equal(i(2).tip, 'carousel'); a.deepEqual(t(2).map(x => [!!x.video, !!x.kapak]), [[false, false], [false, false], [true, true]]); a.equal(v.icerikler.find(x => x.tip === 'story').tarih, '2026-11-10');
  if (duz) return p.context().close();
  const secim = () => p.$$eval('.plan-satir[data-a] header select', l => l.map(x => x.value)); await koy(i(1).id, { metin: 'Ekip düzeltti' }); await oku(); a.deepEqual(await secim(), ['atla', 'atla', 'atla']); a.ok(await p.locator('.plan .ana').isDisabled());
  d.pdf = await pdfYap(false, 'Metni değişti.'); await oku(); a.deepEqual(await secim(), ['atla', 'yeni', 'atla']); await ekle(); v = await veri(); a.equal(v.icerikler.length, 3); a.equal(i(1).metin, 'Ekip düzeltti'); a.match(i(2).metin, /^Metni değişti/); a.equal(t(2).length, 3, 'görsel değişmedi, yeni sürüm açılmaz'); await p.context().close();
});
test('çok ay: yapıştırılan listeden aylar çıkar, biri eklenince sıradakine geçilir', { skip: neden, timeout: 60000 }, async () => {
  const { p, veri, oku } = await oturum(await pdfYap(false)); await oku().catch(() => {}); await p.click('[data-geri]'); await p.click('[data-yeni]'); const L = x => 'https://drive.google.com/drive/folders/' + x.repeat(25);
  await p.fill('[name=linkler]', `Kasım 2026\n05_Plan ${L('k')}\nMart 2026\n${L('z')}\nTümü\n${L('u')}`); await p.click('.plan .ana'); await p.waitForFunction(() => document.querySelectorAll('.plan-ay').length === 2);
  a.ok(await p.locator('.plan footer .ana').isHidden() && await p.locator('[data-geri]').isHidden());
  a.deepEqual(await p.$$eval('.plan-ay b', l => l.map(x => x.textContent)), ['Kasım 2026', 'Ekim 2026']); a.match(await p.textContent('.form-hata'), /Mart 2026/); await p.locator('[data-oku]').nth(1).click(); await p.waitForSelector('.plan-satir', { timeout: 30000 }); a.equal(await p.inputValue('[name=ay]'), '2026-10'); await p.check('[name=yayinlandi]'); await p.click('.plan .ana'); await p.waitForSelector('.plan-ay');
  const v = await veri(); a.deepEqual([...new Set(v.icerikler.map(i => i.ay + i.durum))], ['2026-10yayinda']); a.equal(v.marka.planlar.length, 3); a.match(await p.textContent('.plan-ay:nth-child(2)'), /2 içerik hub’da/); await p.click('[data-tazele]'); await p.waitForFunction(() => /Yeni ay yok/.test(document.querySelector('.plan-durum').textContent)); await p.context().close();
});

test('büyük puntolu yazı bloğu görsel sayılmaz', () => {
  const w = 200, h = 100, p = new Uint8ClampedArray(w * h * 4).fill(255), boya = (x, y, c) => { const i = (y * w + x) * 4; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; };
  for (let y = 10; y < 90; y++) for (let x = 10; x < 70; x++) boya(x, y, [x * 3, y * 2, 90]);
  for (let y = 10; y < 40; y++) for (let x = 90; x < 190; x++) if (x % 10 < 4) boya(x, y, [230, 0, 0]);
  const foto = { x0: 10, y0: 10, x1: 70, y1: 90 }, yazi = { x0: 90, y0: 10, x1: 190, y1: 40 };
  a.deepEqual(yazisiz([foto, yazi], p, w), [foto]); a.deepEqual(yazisiz([yazi], p, w), [yazi]);
});

test('metin sütunu beklenenden solda başlıyorsa başı kesilmez', () => {
  const w = 400, h = 100, yap = x0 => { const p = new Uint8ClampedArray(w * h * 4).fill(255); for (let y = 10; y < 80; y++) if (y % 10 < 5) for (let x = x0; x < 380; x++) if (x % 5 < 4) { const i = (y * w + x) * 4; p[i] = p[i + 1] = p[i + 2] = 0; } return p; };
  const foto = { x0: 10, y0: 10, x1: 80, y1: 80 }; const s = sutunBasi(yap(120), w, h, [foto]); a.ok(s > 80 && s <= 120, String(s)); a.equal(sutunBasi(yap(200), w, h, [foto]), 170);
});

test('numarasız başlıklı eski plan sayfası tanınır', () => {
  const s = metinCoz(['İçerik Metni:', 'Her yerde müzik.', '#Nova', 'Paylaşılacak Platformlar: Instagram, Facebook'].map((text, n) => ({ text, y0: n * 60, y1: n * 60 + 20 })));
  a.equal(s.no, null); a.equal(s.numarasiz, true); a.equal(s.metin, 'Her yerde müzik.\n\n#Nova'); a.deepEqual(s.platform, ['Instagram', 'Facebook']); a.equal(metinCoz([{ text: '03_İçerik Metni:', y0: 0, y1: 20 }]).no, 3);
});
