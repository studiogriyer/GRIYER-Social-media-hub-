// Rapor motoru: hesap doğruluğu, eksik veri, Instagram çekimi (sahte yanıtlarla), gizlilik ve günlük iş.
import test from 'node:test'; import a from 'node:assert/strict';
import { bellekDepo } from '../src/depo.js'; import { istek } from '../src/cekirdek.js'; import { igYolu, uzantilar, zamanli } from '../src/sunucu-ek.js'; import { imzala } from '../src/rapor/baglan.js'; import worker from '../src/worker.js'; import { d1, varliklar } from '../araclar/yerel.mjs';
import { raporHazirla, konusmaNotlari, yuzdesi, uygula, yayinKopyasi, kisaOzet, degistiMi, degisim, medyan, eslestir } from '../src/rapor/analiz.js'; import { birlestirVeri, hesapTemizle, icerikTemizle, ayEkle, aySiniri, istanbul, igKodu } from '../src/rapor/sema.js';
import { baytCoz, tabloCoz, sayiCoz, icerikOku, gunlukOku, eslemeBul, tarihSutunu } from '../src/rapor/csv.js'; import { gorselAl, hesapCek, MetaHata } from '../src/rapor/meta.js'; import { sifrele, sifreCoz } from '../src/rapor/sifre.js'; import { sahteInstagram } from '../src/demo/demo-ek.js'; import { ornekVeri } from '../src/demo/ornek.js';
const Z = '2026-12-03T03:00:00.000Z', marka = { id: 'm', ad: 'M', hesap: 'm' }, slayt = (r, id) => r.slaytlar.find(s => s.id === id), metin = r => JSON.stringify(r.slaytlar);
const ic = (n, g, tip, m, ek = {}) => icerikTemizle({ id: 'i' + n, tarih: `2026-11-${String(g).padStart(2, '0')}`, saat: '16:00', tip, metin: 'Gönderi ' + n, m, ...ek }, 'meta', Z), veri = (ay, h, icerikler = []) => ({ id: 'm:' + ay, marka: 'm', ay, hesap: hesapTemizle(h, 'meta', ayEkle(ay, 1) + '-03T03:00:00.000Z'), icerikler });
const hazir = (v, ek = {}) => raporHazirla({ marka, ay: '2026-11', veri: v, simdi: Z, ...ek });

test('hesaplar elle doğrulanan değerlerle aynı', () => {
  a.equal(degisim(120, 100), .2); a.equal(degisim(5, 0), null); a.equal(degisim(null, 5), null); a.equal(degisim(0, 5), -1); a.equal(medyan([3, 1, 10, 2]), 2.5); a.equal(medyan([]), null);
  const r = hazir(veri('2026-11', { erisim: 1200, takipci: 510 }), { gecmis: [veri('2026-10', { erisim: 1000, takipci: 500 }), veri('2026-09', { erisim: 800 }), veri('2026-08', { erisim: 900 })] }), o = slayt(r, 'ozet');
  a.match(o.cumleler[0].metin, /Kasımda erişim ekime göre %20 arttı ve son 4 ayın en yüksek/); a.equal(o.sayilar[0].ort3, 900); a.ok(o.cumleler.some(c => /ortalamasından %33 yüksek/.test(c.metin))); a.ok(o.cumleler.some(c => c.metin === 'Takipçi sayısı 10 kişi arttı.'));
});
test('ilk ay: kıyas uydurulmaz; eksik veri sıfır sayılmaz', () => {
  const r = hazir(veri('2026-11', { erisim: 900 })), o = slayt(r, 'ozet'); a.match(o.cumleler[0].metin, /ilk raporumuz/); a.equal(o.sayilar.length, 1); a.equal(o.sayilar[0].degisim, null); a.ok(!/NaN|Infinity|undefined/.test(metin(r)));
  a.ok(!slayt(r, 'egilim') && !slayt(r, 'format') && !slayt(r, 'iyiler')); const s = slayt(hazir(veri('2026-11', { erisim: 0 }), { gecmis: [veri('2026-10', { erisim: 10 })] }), 'ozet'); a.equal(s.sayilar[0].d, 0); a.equal(s.sayilar[0].degisim, -1);
});
test('araya boş ay girerse önceki ay kıyası yapılmaz', () => { const o = slayt(hazir(veri('2026-11', { erisim: 900 }), { gecmis: [veri('2026-09', { erisim: 100 })] }), 'ozet'); a.equal(o.sayilar[0].degisim, null); a.ok(!/ilk raporumuz/.test(o.cumleler[0].metin)); });
test('sayısal hedef yalnız tanımlıysa ve doğru oranla yazılır', () => { const o = ay => slayt(hazir(veri('2026-11', { erisim: 850 }), { marka: { ...marka, raporAyar: ay } }), 'ozet').cumleler.find(c => c.id === 'ozet.hedef'); a.match(o({ hedef: 'erisim', hedefSayi: 1000 }).metin, /%85/); a.equal(o({}), undefined); });
test('zayıf ay açıkça yazılır; üçten az içerikli grup kıyasa girmez', () => {
  const I = [ic(1, 2, 'post', { erisim: 300 }), ic(2, 5, 'post', { erisim: 310 }), ic(3, 9, 'post', { erisim: 320 }), ic(4, 12, 'reel', { erisim: 5000 }), ic(5, 15, 'carousel', { erisim: 200 }), ic(6, 16, 'carousel', { erisim: 210 }), ic(7, 17, 'carousel', { erisim: 100 })];
  const r = hazir(veri('2026-11', { erisim: 400 }, I), { gecmis: [veri('2026-10', { erisim: 800 })] }); a.match(slayt(r, 'ozet').cumleler[0].metin, /%50 azaldı/);
  const f = slayt(r, 'format'); a.match(f.cumleler[0].metin, /^Tekli gönderilerin erişimi kaydırmalı gönderilerden yüksek\.$/); a.match(f.cumleler[1].metin, /Reels daha yüksek görünüyor ama yalnız 1 içerik/); a.ok(f.satirlar.find(x => x.tip === 'reel').az); a.equal(slayt(r, 'iyiler').icerikler[0].id, 'i4'); a.equal(slayt(r, 'iyiler').zayif, null); a.match(slayt(r, 'ogrendik').cumleler.find(c => c.id === 'ogren.zayif').metin, /Erişimi en düşük kalan: .*“Gönderi 7”/);
});
test('hub içeriğiyle eşleşme: link, sonra tarih ve metin', () => {
  const h = [{ id: 'a', tarih: '2026-11-02', tip: 'post', baslik: 'Kütüphane, Eskişehir', yayinUrl: 'https://www.instagram.com/p/ABC/?x=1' }, { id: 'b', tarih: '2026-11-06', tip: 'reel', baslik: 'Atölyede bir gün' }], m = [{ id: '1', url: 'https://instagram.com/hesap/p/ABC/', tarih: '2026-11-20', tip: 'post', metin: '' }, { id: '2', tarih: '2026-11-07', tip: 'reel', metin: 'Atölyede bir gün.\nSabah.' }, { id: '3', tarih: '2026-11-07', tip: 'post', metin: 'İlgisiz' }];
  const E = eslestir(m, h); a.equal(E.get('1').id, 'a'); a.equal(E.get('2').id, 'b'); a.equal(E.has('3'), false); a.equal(igKodu('https://www.instagram.com/reel/X-y_1/'), 'X-y_1');
});
test('düzenleme yeniden hesaplamada korunur; yayın kopyası donar', () => {
  const S = hazir(veri('2026-11', { erisim: 900, takipci: 10 }), { gecmis: [veri('2026-10', { erisim: 800, takipci: 9 }), veri('2026-09', { erisim: 700 })] }), d = { cumle: { 'ozet.ana': { metin: 'BENİM', asil: 'x' }, 'ozet.takipci': { gizli: true } }, gizli: { egilim: true }, yorum: { ozet: 'Yorum' }, sira: ['gelecek', 'ozet'] }, r = { id: 'm:2026-11', marka: 'm', sonuc: S, duzen: d, icNot: 'İÇ' };
  const u = uygula(S, d); a.equal(u[0].id, 'kapak'); a.equal(u.some(s => s.id === 'egilim'), false); a.equal(u.find(s => s.id === 'ozet').cumleler[0].metin, 'BENİM'); a.ok(!JSON.stringify(u).includes('Takipçi sayısı 1'));
  r.yayin = yayinKopyasi(r, Z); a.ok(!JSON.stringify(r.yayin).includes('İÇ') && !('sonuc' in r.yayin) && !JSON.stringify(r.yayin).includes('uyarilar')); a.equal(degistiMi(r), false); r.duzen = { ...d, yorum: {} }; a.equal(degistiMi(r), true);
});
test('sayı, kodlama ve tarih okuma', () => {
  for (const [g, b] of [['1.234', 1234], ['1,234', 1234], ['1.234,5', 1234.5], ['12,5', 12.5], ['1,2 B', 1200], ['0', 0], ['', null], ['-', null], ['N/A', null], ['abc', null]]) a.equal(sayiCoz(g), b, g);
  const u16 = Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from('Tarih;Erişim\n', 'utf16le')]); a.equal(tabloCoz(baytCoz(u16))[0][1], 'Erişim'); a.deepEqual(tabloCoz('a,"b ""c"", d\ne"\n1,2'), [['a', 'b "c", d\ne'], ['1', '2']]);
  a.equal(tarihSutunu(['11/03/2026', '11/25/2026']).tarihler[0].tarih, '2026-11-03'); a.equal(tarihSutunu(['25/11/2026', '03/11/2026']).tarihler[1].tarih, '2026-11-03'); a.equal(tarihSutunu(['31.02.2026']).tarihler[0], null);
});
test('Meta CSV: içerik satırları, eksik değer ve Facebook satırı', () => {
  const y = icerikOku(tabloCoz('Post ID,Description,Publish time,Permalink,Post type,Views,Reach,Likes,Shares,Comments,Saves\n17841,"Bir, iki",11/03/2026 06:30,https://www.instagram.com/reel/AAA/,IG reel,"1,500",900,50,3,2,\n17842,x,11/20/2026 06:30,https://www.facebook.com/1,Post,1,1,1,1,1,1\n17843,y,bozuk,https://www.instagram.com/p/B/,IG image,1,1,1,1,1,1'), { ay: '2026-11' });
  a.equal(y.icerikler.length, 1); a.deepEqual(y.atlanan, { tarihsiz: 1, facebook: 1 }); const i = y.icerikler[0]; a.equal(i.tip, 'reel'); a.equal(i.m.goruntulenme, 1500); a.equal('kaydetme' in i.m, false); a.equal(i.tarih, '2026-11-03');
  a.deepEqual(eslemeBul(['Yayınlanma zamanı', 'Kaydedilenler', 'Tuhaf'], { tuhaf: 'erisim' }), { erisim: 2, tarih: 0, kaydetme: 1 });
  const g = gunlukOku(tabloCoz('sep=,\nViews\nDate,Primary\n2026-11-01T00:00:00,10\n2026-11-02T00:00:00,20\n2026-12-01T00:00:00,99\n\nReach\nDate,Primary\n2026-11-01T00:00:00,5'), '2026-11'); a.deepEqual(g, { hesap: { goruntulenme: 30 }, atlanan: ['Reach'] });
});
test('elle girilen değeri Meta ezmez; ay sınırı İstanbul gece yarısı', () => {
  const v = birlestirVeri({ hesap: hesapTemizle({ erisim: 5 }, 'elle', Z), icerikler: [] }, { hesap: hesapTemizle({ erisim: 9, begeni: 1 }, 'meta', Z) }); a.equal(v.hesap.erisim.d, 5); a.equal(v.hesap.begeni.d, 1);
  a.equal(new Date(aySiniri('2026-11')[0] * 1000).toISOString(), '2026-10-31T21:00:00.000Z'); a.equal(istanbul('2026-10-31T22:30:00+0000').ay, '2026-11');
});

/* ---- sunucu ---- */
const env = { IG_SIFRE: 'test-icin-uzun-bir-sifreleme-metni' }, JETON = 'IGtest_anahtar_0123456789_GIZLI', ekipK = { rol: 'ekip', ad: 'E' }, SIMDI = '2026-12-04T03:00:00.000Z';
function kur(getir = sahteInstagram({ hesap: 'markaa', simdi: () => new Date(SIMDI) }), simdi = SIMDI) {
  const depo = bellekDepo(['a', 'b'].map(id => ({ tur: 'marka', id, marka: null, veri: { id, ad: id } }))), say = { n: 0 }, G = (...x) => { say.n++; return getir(...x); };
  return { depo, say, G, cagir: (kim, y, yol, g) => istek(depo, kim, y, yol, g || {}, { simdi: () => new Date(simdi), uzantilar: uzantilar(env, null, { getir: G }) }) };
}
test('şifreleme: açık metin saklanmaz, başka markada açılmaz', async () => { const s = await sifrele(env, JETON, 'a'); a.ok(!JSON.stringify(s).includes(JETON)); a.equal(await sifreCoz(env, s, 'a'), JETON); a.equal(await sifreCoz(env, s, 'b'), null); a.equal(await sifreCoz({ IG_SIFRE: 'x'.repeat(30) }, s, 'a'), null); });
test('bağla, çek, üret, yayımla; müşteri yalnız yayın kopyasını görür', async () => {
  const { depo, cagir, say } = kur(), mus = { rol: 'onay', ad: 'M', marka: 'a' }, mb = { rol: 'onay', ad: 'N', marka: 'b' };
  await a.rejects(cagir(mus, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON }), { kod: 404 }); const y1 = await cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON }); a.equal(y1.hesap, 'markaa');
  const cek = await cagir(ekipK, 'POST', 'rapor/cek', { marka: 'a', ay: '2026-11' }); a.equal(cek.bitti, true); a.ok(cek.icerik >= 8); a.ok(say.n <= 12, 'istek ' + say.n);
  const v = await depo.al('raporveri', 'a:2026-11'); a.equal(v.hesap.takipci.not, '04.12.2026 sayısı'); a.ok(v.icerikler.every(i => i.tarih.startsWith('2026-11'))); a.equal(v.kitle.sehir[0].ad, 'Istanbul');
  const r = await cagir(ekipK, 'POST', 'rapor/uret', { marka: 'a', ay: '2026-11' }); await cagir(ekipK, 'PUT', 'rapor/' + r.id, { icNot: 'İÇ-NOT', yorum: { ozet: 'Açık yorum' } });
  a.equal((await cagir(mus, 'GET', 'marka/a')).raporlar.length, 0); await a.rejects(cagir(mus, 'GET', `rapor/${r.id}/gorseller`), { kod: 404 });
  await cagir(ekipK, 'POST', `rapor/${r.id}/yayimla`); const p = JSON.stringify(await cagir(mus, 'GET', 'marka/a')); a.ok(p.includes('Açık yorum')); for (const x of ['İÇ-NOT', JETON, 'sifreli', '"sonuc"', '"duzen"', 'uyarilar']) a.ok(!p.includes(x), x);
  await a.rejects(cagir(mb, 'GET', `rapor/${r.id}/gorseller`), { kod: 404 }); for (const [y, yol] of [['PUT', 'rapor/' + r.id], ['POST', `rapor/${r.id}/yayimla`], ['GET', 'rapor/kaynak/a'], ['POST', 'rapor/veri'], ['POST', 'rapor/uret'], ['DELETE', 'rapor/' + r.id]]) await a.rejects(cagir(mus, y, yol, { marka: 'a', ay: '2026-11' }), { kod: 404 }, yol);
  const hepsi = JSON.stringify([await cagir(ekipK, 'GET', 'yedek'), await cagir(ekipK, 'GET', 'rapor/kaynak/a'), await cagir(ekipK, 'GET', 'marka/a'), y1, cek]); a.ok(!hepsi.includes(JETON) && !hepsi.includes('sifreli'));
  await cagir(ekipK, 'POST', `rapor/${r.id}/geri`); a.equal((await cagir(mus, 'GET', 'marka/a')).raporlar.length, 0);
});
test('31 günlük ay 30 günü aşmadan istenir; toplanabilen toplanır, erişim toplanmaz', async () => {
  const P = [], getir = async u => { const q = new URL(u), p = q.searchParams; if (q.pathname.endsWith('me/insights')) { const g = (p.get('until') - p.get('since')) / 86400; a.ok(g <= 30); P.push(g); if (p.get('breakdown') || /demog/.test(p.get('metric'))) return Response.json({ data: [] }); return Response.json({ data: p.get('metric').split(',').map(name => ({ name, total_value: { value: g === 30 ? 100 : 7 } })) }); } return Response.json(q.pathname.endsWith('/me') ? { username: 'x', followers_count: 1 } : { data: [] }); };
  const { depo, cagir } = kur(getir, '2027-01-04T03:00:00.000Z'); await cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON }); await cagir(ekipK, 'POST', 'rapor/cek', { marka: 'a', ay: '2026-12' });
  const h = (await depo.al('raporveri', 'a:2026-12')).hesap; a.equal(h.goruntulenme.d, 107); a.equal(h.erisim.d, 100); a.equal(h.erisim.not, 'Ayın ilk 30 günü'); a.equal('disErisim' in h, false); a.ok(P.includes(30) && P.includes(1));
});
test('toplu metrik reddedilirse tek tek alınır, iş kaldığı yerden sürer; hatalar anahtarı sızdırmaz', async () => {
  const asil = sahteInstagram({ hesap: 'markaa', simdi: () => new Date(SIMDI) }), L = Array.from({ length: 60 }, (_, k) => ({ id: '8' + k, caption: 'g' + k, media_type: 'IMAGE', permalink: `https://www.instagram.com/p/z${k}/`, timestamp: `2026-11-${String(1 + k % 30).padStart(2, '0')}T10:00:00+0000` }));
  const getir = async u => { const q = new URL(u), y = q.pathname; if (y.endsWith('/me/media')) return /insights/.test(q.searchParams.get('fields')) ? Response.json({ error: { code: 100 } }, { status: 400 }) : Response.json({ data: q.searchParams.get('after') ? L.slice(50) : L.slice(0, 50), paging: q.searchParams.get('after') ? {} : { next: 'x', cursors: { after: '50' } } }); if (/\/8\d+\/insights/.test(y)) return Response.json({ data: [{ name: 'reach', values: [{ value: 5 }] }] }); return asil(u); };
  const { depo, cagir, say } = kur(getir); await cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON }); let y, n = 0; do { say.n = 0; y = await cagir(ekipK, 'POST', 'rapor/cek', { marka: 'a', ay: '2026-11' }); a.ok(say.n <= 45); n++; } while (!y.bitti && n < 6);
  a.equal(y.bitti, true); a.equal(n, 2); a.equal((await depo.al('raporveri', 'a:2026-11')).icerikler.length, 60);
  const k = kur(async () => Response.json({ error: { code: 190, message: 'token ' + JETON } }, { status: 400 })); await a.rejects(k.cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON }), e => e.kod === 400 && !e.message.includes(JETON) && /geçersiz/.test(e.message));
});
test('elle ve CSV girişi: aya dağılır, boşaltılan elle değer kalkar', async () => {
  const { depo, cagir } = kur(); const y = await cagir(ekipK, 'POST', 'rapor/veri', { marka: 'a', ay: '2026-11', k: 'csv', icerikler: [{ tarih: '2026-11-02', m: { erisim: 5 } }, { tarih: '2026-10-02', m: { erisim: 6 } }, { tarih: '2027-05-01', m: { erisim: 6 } }, { tarih: 'bozuk' }] }); a.deepEqual(y, { aylar: ['2026-10', '2026-11'], icerik: 2 });
  await cagir(ekipK, 'POST', 'rapor/veri', { marka: 'a', ay: '2026-11', hesap: { erisim: 0, takipci: 9 } }); a.equal((await depo.al('raporveri', 'a:2026-11')).hesap.erisim.d, 0); await cagir(ekipK, 'POST', 'rapor/veri', { marka: 'a', ay: '2026-11', hesap: { erisim: null } }); const h = (await depo.al('raporveri', 'a:2026-11')).hesap; a.equal('erisim' in h, false); a.equal(h.takipci.d, 9);
  await a.rejects(cagir(ekipK, 'POST', 'rapor/veri', { marka: 'a', ay: '2027-01', hesap: { erisim: 1 } }), { kod: 400 }); await a.rejects(cagir(ekipK, 'POST', 'rapor/uret', { marka: 'b', ay: '2026-11' }), { kod: 400 });
});
test('günlük iş: hikâye toplar, anahtarı yeniler, taslak üretir, yayımlanana dokunmaz', async () => {
  const asil = sahteInstagram({ hesap: 'markaa', simdi: () => new Date(SIMDI) }), H = []; const getir = async u => { const q = new URL(u); H.push(q.pathname); if (q.pathname.endsWith('/me/stories')) return Response.json({ data: [{ id: '71', media_type: 'IMAGE', permalink: 'https://www.instagram.com/stories/x/71', timestamp: '2026-12-03T15:00:00+0000' }, { id: '72', media_type: 'IMAGE', timestamp: '2026-12-03T16:00:00+0000' }] }); if (q.pathname.endsWith('/71/insights')) return Response.json({ data: [{ name: 'reach', values: [{ value: 88 }] }] }); if (q.pathname.endsWith('/72/insights')) return Response.json({ error: { code: 10 } }, { status: 400 }); return asil(u); };
  const { depo, cagir } = kur(getir); await cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON }); const b = await depo.al('iganahtar', 'a'); await depo.yaz('iganahtar', { ...b, bitis: '2026-12-10T00:00:00.000Z', yenilendi: '2026-10-11T00:00:00.000Z', gecmis: [] });
  let s = await zamanli(env, { depo, getir, simdi: SIMDI }); a.deepEqual(s.rapor, ['a']); a.deepEqual(s.hata, []); const y = await depo.al('iganahtar', 'a'); a.ok(y.bitis > '2027-01'); a.equal(await sifreCoz(env, y.sifreli, 'a'), 'yenilenen-demo-anahtari-0001');
  const v = await depo.al('raporveri', 'a:2026-12'); a.equal(v.icerikler.length, 2); a.equal(v.icerikler[0].m.erisim[0], 88); a.deepEqual(v.icerikler[1].m, {}); a.equal((await depo.al('rapor', 'a:2026-11')).durum, 'taslak');
  H.length = 0; s = await zamanli(env, { depo, getir, simdi: '2026-12-04T04:00:00.000Z' }); a.deepEqual([s.rapor, H.length], [[], 0]);
  a.deepEqual(await zamanli({}, { depo }), { atlandi: 'IG_SIFRE yok' });
});
test('günlük iş çok markada istek ve sorgu sınırını aşmaz, sonunda hepsini bitirir', async () => {
  const asil = sahteInstagram({ simdi: () => new Date(SIMDI) }), kayit = []; for (let n = 0; n < 9; n++) { const id = 'x' + n; kayit.push({ tur: 'marka', id, marka: null, veri: { id, ad: id } }, { tur: 'iganahtar', id, marka: id, veri: { id, marka: id, sifreli: await sifrele(env, JETON, id), bitis: '2027-02-01T00:00:00.000Z', yenilendi: SIMDI } }); }
  const ham = bellekDepo(kayit); let db = 0, ag = 0; const depo = Object.fromEntries(Object.entries(ham).map(([k, f]) => [k, (...x) => { db += k === 'yazToplu' ? x[0].length : 1; return f.apply(ham, x); }])), bitti = new Set(); let tur = 0;
  for (; tur < 12 && bitti.size < 9; tur++) { db = ag = 0; const s = await zamanli(env, { depo, getir: u => { ag++; return asil(u); }, simdi: new Date(Date.parse(SIMDI) + tur * 36e5).toISOString() }); s.rapor.forEach(x => bitti.add(x)); a.ok(db <= 50, 'sorgu ' + db); a.ok(ag <= 50, 'istek ' + ag); a.deepEqual(s.hata, []); }
  a.equal(bitti.size, 9); console.log('# 9 marka', tur, 'çalışmada bitti');
});
test('gerçek Worker üzerinden: yayımlanmamış rapor müşteri linkinden alınamaz', async () => {
  const e = { DB: d1(), ASSETS: varliklar, EKIP_SIFRE: 'cok-gizli-ekip-sifresi', ...env }; for (const k of ornekVeri('2026-12-27')) { if (k.tur === 'baglanti') k.veri.anahtar = (k.veri.anahtar + '-'.repeat(32)).slice(0, 32); await e.DB.prepare('INSERT INTO kayit VALUES(?,?,?,?,?)').bind(k.tur, k.id, k.marka, JSON.stringify(k.veri), '').run(); }
  const h = { 'x-hub': '1', 'x-hub-anahtar': ('demo-nova-onay' + '-'.repeat(32)).slice(0, 32) }, al = async yol => { const r = await worker.fetch(new Request('https://h.t/api/' + yol, { headers: h }), e, {}); return { kod: r.status, v: await r.json() }; };
  const p = await al('marka/nova'); a.deepEqual(p.v.raporlar.map(r => r.ay).sort(), ['2026-09', '2026-10']); a.ok(!JSON.stringify(p.v).includes('lansman tarihini müşteriyle')); a.equal((await al('rapor/nova:2026-10/gorseller')).kod, 200); a.equal((await al('rapor/nova:2026-11/gorseller')).kod, 404); a.equal((await al('rapor/kiyi:2026-11/gorseller')).kod, 404); a.equal((await al('rapor/kaynak/nova')).kod, 404);
});

/* ---- anlatım: başlık, plan, öneri zinciri ---- */
test('özet başlığı en belirgin değişimi seçer, ters yöndekini aynı cümlede söyler', () => {
  const b = (y, e, ek) => slayt(hazir(veri('2026-11', y), { gecmis: [veri('2026-10', e)], ...ek }), 'ozet');
  let o = b({ erisim: 19700, etkilesim: 2711 }, { erisim: 20600, etkilesim: 1955 }); a.equal(o.cumleler[0].metin, 'Kasımda etkileşim ekime göre %39 arttı; erişim %4,4 azaldı.'); a.match(o.cumleler[0].dayanak, /2\.711; önceki ay 1\.955\. Erişim: 19\.700; önceki ay 20\.600/); a.equal(o.one, 'etkilesim');
  o = b({ erisim: 660, etkilesim: 700 }, { erisim: 1000, etkilesim: 1000 }); a.equal(o.cumleler[0].metin, 'Kasımda erişim ekime göre %34 azaldı.');
  o = b({ erisim: 1300, etkilesim: 800 }, { erisim: 1000, etkilesim: 1000 }); a.equal(o.cumleler[0].metin, 'Kasımda erişim ekime göre %30 arttı; etkileşim %20 azaldı.');
  o = b({ erisim: 1010, etkilesim: 700 }, { erisim: 1000, etkilesim: 1000 }); a.equal(o.cumleler[0].metin, 'Kasımda etkileşim ekime göre %30 azaldı; erişim aynı seviyede kaldı.');
  o = b({ erisim: 1010, etkilesim: 9 }, { erisim: 1000, etkilesim: 3 }); a.match(o.cumleler[0].metin, /aynı seviyede kaldı: 1\.010/);
});
const yay = (id, g, tip, ek = {}) => ({ id, ay: '2026-11', tarih: `2026-11-${String(g).padStart(2, '0')}`, tip, baslik: id, metin: id, durum: 'yayinda', ...ek });
test('plan cümlesi çelişmez: sayı tutup dağılım değiştiyse öyle yazılır; doğrulanmış gönderisiz ay söylenir', () => {
  const m = { ...marka, aylikHedef: { post: 2, reel: 2 } }, k = I => slayt(hazir(veri('2026-11', { erisim: 9 }), { marka: m, icerikler: I }), 'kapsam');
  let s = k([yay('a', 2, 'post'), yay('b', 3, 'post'), yay('c', 4, 'post'), yay('d', 5, 'reel')]); a.match(s.cumleler[0].metin, /Planlanan sayı tutuldu: 4 içerik\. Türlerin dağılımı değişti/); a.equal(s.cumleler[1].metin, 'Plana göre 1 reels eksik, 1 tekli gönderi fazla.');
  s = k([yay('a', 2, 'post')]); a.match(s.cumleler[0].metin, /^4 içerik planlandı, 1 içerik yayımlandı/); a.equal(k([]), undefined);
  const v = { ...veri('2026-11', { erisim: 9 }), cekim: { basla: Z, bitti: true } }; a.equal(slayt(hazir(v), 'kapsam').cumleler[0].metin, 'Kasımda içerik yayımlanmadı.');
});
test('öneri plana dönüşür; sonraki ay yalnız yayımlanmış önerinin sonucuna bakılır', () => {
  const I = [1, 2, 3, 4, 5, 6].map(n => ic(n, n * 3, n < 4 ? 'post' : 'reel', { erisim: 1000, kaydetme: n === 5 ? 80 : n > 3 ? 30 : 5, paylasim: 5 }, { metin: n === 5 ? 'Derz rengi seçimi' : 'Gönderi ' + n })), r1 = hazir(veri('2026-11', { erisim: 5000 }, I)), g = slayt(r1, 'gelecek');
  a.match(g.cumleler[0].metin, /“Derz rengi seçimi” konusuna yeni bir reels ile devam edelim/); a.equal(g.cumleler[0].plan[0].tip, 'reel'); for (const c of g.cumleler) for (const p of c.plan) a.ok(p.tarih.startsWith('2026-12') && ![0, 6].includes(new Date(p.tarih).getUTCDay()));
  const yayinli = { ay: '2026-11', durum: 'yayinda', sonuc: r1, duzen: { plan: { 'oneri.devam': ['x1'] } } }; yayinli.yayin = yayinKopyasi({ ...yayinli, id: 'm:2026-11', marka: 'm' }, Z);
  a.ok(!JSON.stringify(yayinli.yayin).includes('x1'));
  const D = '2027-01-03T03:00:00.000Z', v = { ay: '2026-12', hesap: hesapTemizle({ erisim: 1 }, 'meta', D), icerikler: [icerikTemizle({ id: 'q', tarih: '2026-12-08', tip: 'reel', metin: 'Yeni', m: { erisim: 777 } }, 'meta', D)] }, bak = (rapor, durum = 'yayinda') => slayt(raporHazirla({ marka, ay: '2026-12', veri: v, simdi: D, oncekiRapor: rapor, icerikler: [{ id: 'x1', ay: '2026-12', tarih: '2026-12-08', tip: 'reel', baslik: 'GİZLİ TASLAK', durum }] }), 'takip');
  const t = bak(yayinli); a.equal(t.satirlar[0].durum, 'yapildi'); a.match(t.satirlar[0].sonuc, /777 erişim/); const b = bak(yayinli, 'taslak'); a.equal(b.satirlar[0].durum, 'bekliyor'); a.ok(!JSON.stringify(b).includes('GİZLİ')); a.equal(bak({ ...yayinli, durum: 'taslak' }), undefined); a.equal(bak(null), undefined);
});
test('kısa özet gizlenen cümleyi taşımaz, en çok beş satırdır', () => {
  const S = hazir(veri('2026-11', { erisim: 900, takipci: 10 }), { gecmis: [veri('2026-10', { erisim: 800 }), veri('2026-09', { erisim: 700 }), veri('2026-08', { erisim: 700 })] }); let L = kisaOzet(uygula(S)); a.ok(L.length >= 2 && L.length <= 5); a.match(L[0], /erişim/); L = kisaOzet(uygula(S, { cumle: { 'ozet.ana': { gizli: true } } })); a.ok(!L.some(x => /ekime göre/.test(x))); a.deepEqual(kisaOzet([]), []);
});
test('saklı başlayan slayt müşteriye gitmez, ekip açarsa gider; eski yayın kopyası değişmiş sayılmaz', () => {
  const S = { ay: '2026-11', slaytlar: [{ id: 'kapak' }, { id: 'gun', sakli: true, cumleler: [] }], tablo: { aylar: [{ ay: '2026-10' }, { ay: '2026-11' }], icerikler: [{ id: '1', sutun: 'S', kp: 1, m: {} }] } }; a.equal(uygula(S).length, 1); a.equal(uygula(S, { gizli: { gun: false } }).length, 2); a.equal(uygula(S, {}, { gizliler: true })[1].gizli, true);
  a.equal(degistiMi({ sonuc: S, duzen: {}, yayin: { slaytlar: uygula(S), tablo: S.tablo } }), false);
});

/* ---- yarışlar ve yarım ay ---- */
const cekli = async (ay = '2026-11', simdi = SIMDI) => { const k = kur(undefined, simdi); await k.cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON }); return k; };
test('ay ortasında alınan veri tam ay sayılmaz: uyarır, kıyaslamaz, ay kapanınca yeniden çekilir', async () => {
  const orta = '2026-11-15T09:00:00.000Z', { depo, cagir, G } = await cekli('2026-11', orta); await cagir(ekipK, 'POST', 'rapor/cek', { marka: 'a', ay: '2026-11' }); const v = await depo.al('raporveri', 'a:2026-11'); a.equal(v.cekim.bitti, true);
  const r = raporHazirla({ marka: { id: 'a', ad: 'a' }, ay: '2026-11', veri: v, simdi: SIMDI, gecmis: [{ ...veri('2026-10', { erisim: 50 }), marka: 'a' }] }); a.equal(r.kismi, true); a.match(slayt(r, 'ozet').cumleler[0].metin, /henüz tamamlanmadı/); a.ok(r.uyarilar.some(u => /bitmeden alınmış/.test(u))); a.equal(slayt(r, 'ozet').sayilar[0].degisim, null);
  const s = slayt(raporHazirla({ marka: { id: 'a', ad: 'a' }, ay: '2026-12', veri: { ...veri('2026-12', { erisim: 900 }) }, gecmis: [v], simdi: '2027-01-04T03:00:00.000Z' }), 'ozet'); a.equal(s.sayilar[0].degisim, null);
  const y = await zamanli(env, { depo, getir: G, simdi: SIMDI }); a.deepEqual(y.rapor, ['a']); const son = await depo.al('raporveri', 'a:2026-11'); a.equal(son.cekim.basla, SIMDI); a.equal(son.hesap.erisim.z, SIMDI); a.equal((await depo.al('rapor', 'a:2026-11')).sonuc.kismi, false);
});
test('çekim sürerken elle girilen değer silinmez', async () => {
  let elle; const asil = sahteInstagram({ hesap: 'markaa', simdi: () => new Date(SIMDI) }), k = kur(async u => { if (/me\/media/.test(u) && elle) { const f = elle; elle = null; await f(); } return asil(u); }); await k.cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON });
  for (let n = 0; n < 2; n++) { elle = () => k.cagir(ekipK, 'POST', 'rapor/veri', { marka: 'a', ay: '2026-11', hesap: { erisim: 123 + n } }); if (!n) await k.depo.yaz('raporveri', { id: 'a:2026-11', marka: 'a', ay: '2026-11', hesap: {}, icerikler: [] }); await k.cagir(ekipK, 'POST', 'rapor/cek', { marka: 'a', ay: '2026-11' }); const v = await k.depo.al('raporveri', 'a:2026-11'); a.deepEqual([v.hesap.erisim.d, v.hesap.erisim.k], [123 + n, 'elle']); a.ok(v.icerikler.length); }
});
test('görsel inerken yazılan düzenleme, not ve yayın kaybolmaz', async () => {
  let is; const asil = sahteInstagram({ hesap: 'markaa', simdi: () => new Date(SIMDI) }), P = new Uint8Array([1, 2, 3]), say = { g: 0 }, k = kur(async (u, o) => { if (/cdninstagram/.test(u)) { say.g++; a.equal(o.redirect, 'manual'); if (is) { const f = is; is = null; await f(); } return new Response(P, { headers: { 'content-type': 'image/jpeg' } }); } return asil(u); });
  const V = { id: 'a:2026-11', marka: 'a', ay: '2026-11', hesap: hesapTemizle({ erisim: 900 }, 'meta', Z), icerikler: [1, 2, 3].map(n => ic(n, n, 'post', { erisim: n * 10 }, { gorsel: `https://scontent.cdninstagram.com/${n}.jpg` })) }; await k.depo.yaz('raporveri', V);
  const r = await k.cagir(ekipK, 'POST', 'rapor/uret', { marka: 'a', ay: '2026-11' }); a.equal(say.g, 3); a.ok(slayt(r.sonuc, 'iyiler').icerikler.every(i => i.g.gid)); await k.depo.yaz('raporveri', V);
  is = async () => { await k.cagir(ekipK, 'PUT', 'rapor/a:2026-11', { icNot: 'NOT', yorum: { ozet: 'YORUM' } }); await k.cagir(ekipK, 'POST', 'rapor/a:2026-11/yayimla'); }; await k.cagir(ekipK, 'POST', 'rapor/uret', { marka: 'a', ay: '2026-11' });
  const s = await k.depo.al('rapor', 'a:2026-11'); a.equal(s.icNot, 'NOT'); a.equal(s.duzen.yorum.ozet, 'YORUM'); a.equal(s.durum, 'yayinda'); a.equal(s.yayin.surum, 1);
});
test('bağlantı yarışları: yenilenen anahtar korunur, kaldırılan geri gelmez, yeni bağlanan ezilmez', async () => {
  const asil = sahteInstagram({ hesap: 'markaa', simdi: () => new Date(SIMDI) }), kos = async (is) => { let k; const getir = async u => (await is(u, k)) || asil(u); k = kur(getir); await k.cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON }); await k.depo.yaz('iganahtar', { ...await k.depo.al('iganahtar', 'a'), bitis: '2026-12-10T00:00:00.000Z', yenilendi: '2026-10-11T00:00:00.000Z' }); await zamanli(env, { depo: k.depo, getir, simdi: SIMDI }); return k.depo.al('iganahtar', 'a'); };
  let ilk = 0; let y = await kos(async u => /me\?/.test(u) && ilk++ ? Response.json({ error: { code: 4 } }, { status: 400 }) : null); a.equal(await sifreCoz(env, y.sifreli, 'a'), 'yenilenen-demo-anahtari-0001'); a.match(y.hata, /sınırına/);
  a.equal(await kos(async (u, k) => { if (/me\/stories/.test(u)) await k.cagir(ekipK, 'POST', 'rapor/ayir', { marka: 'a' }); }), null);
  const YENI = 'IGyeni_anahtar_9876543210_BASKA'; let bir = 0; y = await kos(async (u, k) => { if (/me\/stories/.test(u) && !bir++) await k.cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: YENI }); }); a.equal(await sifreCoz(env, y.sifreli, 'a'), YENI);
});
test('müşteri tablosu: yayımlanmamış ayın sayısı gitmez, ekip tabloyu kapatabilir', async () => {
  const { cagir } = kur(), mus = { rol: 'onay', ad: 'M', marka: 'a' }; for (const [ay, e] of [['2026-09', 90909], ['2026-10', 80808], ['2026-11', 70707]]) await cagir(ekipK, 'POST', 'rapor/veri', { marka: 'a', ay, hesap: { erisim: e, begeni: 12345 }, k: 'csv' }); for (const ay of ['2026-09', '2026-11']) { await cagir(ekipK, 'POST', 'rapor/uret', { marka: 'a', ay }); await cagir(ekipK, 'POST', `rapor/a:${ay}/yayimla`); }
  let m = (await cagir(mus, 'GET', 'marka/a')).raporlar.find(r => r.ay === '2026-11'); a.deepEqual(m.tablo.aylar.map(x => x.ay), ['2026-09', '2026-11']); let r = await cagir(ekipK, 'PUT', 'rapor/a:2026-11', { tabloGizli: true }); a.equal(degistiMi(r), true); r = await cagir(ekipK, 'POST', 'rapor/a:2026-11/yayimla'); a.equal(degistiMi(r), false); m = (await cagir(mus, 'GET', 'marka/a')).raporlar.find(x => x.ay === '2026-11'); a.equal(m.tablo, null);
});
test('ayda 500 gönderi sınırı ve büyük görselin gövdesi okunmadan reddi', async () => {
  const { cagir, depo } = kur(), L = n => Array.from({ length: n }, (_, k) => ({ id: 'c' + k, tarih: '2026-11-02', m: { erisim: 1 } })); await a.rejects(cagir(ekipK, 'POST', 'rapor/veri', { marka: 'a', ay: '2026-11', k: 'csv', icerikler: L(501) }), { kod: 400 }); a.equal(await depo.al('raporveri', 'a:2026-11'), null); await cagir(ekipK, 'POST', 'rapor/veri', { marka: 'a', ay: '2026-11', k: 'csv', icerikler: L(500) });
  let okundu = false; const y = await gorselAl('https://x.cdninstagram.com/a.jpg', async () => ({ ok: true, headers: new Headers({ 'content-type': 'image/jpeg', 'content-length': '5000000' }), arrayBuffer: async () => { okundu = true; return new ArrayBuffer(1); } }), { ag: 5 }); a.equal(y, null); a.equal(okundu, false); a.equal(await gorselAl('https://x.cdninstagram.com/a.jpg', async () => new Response(null, { status: 302, headers: { location: 'http://10.0.0.1/' } }), { ag: 5 }), null);
});
test('bir ile altı marka: görsellerle birlikte çalışma başına sorgu 50’yi aşmaz', async () => {
  const asil = sahteInstagram({ simdi: () => new Date(SIMDI) }), J = Object.fromEntries(await Promise.all([0, 1, 2, 3, 4, 5].map(async n => ['x' + n, await sifrele(env, JETON, 'x' + n)])));
  const getir = async u => { if (/cdninstagram/.test(u)) return new Response(new Uint8Array(9), { headers: { 'content-type': 'image/jpeg' } }); const y = await asil(u); if (!/me\/media/.test(u)) return y; const v = await y.json(); for (const g of v.data || []) { g.media_url = `https://s.cdninstagram.com/${g.id}.jpg`; g.thumbnail_url = g.media_url; } return Response.json(v); }, olcum = [];
  for (let m = 1; m <= 6; m++) {
    const ham = bellekDepo(Object.keys(J).slice(0, m).flatMap(id => [{ tur: 'marka', id, marka: null, veri: { id, ad: id } }, { tur: 'iganahtar', id, marka: id, veri: { id, marka: id, sifreli: J[id], bitis: '2027-02-01T00:00:00.000Z', yenilendi: SIMDI } }])); let db = 0, ag = 0, enb = 0, tur = 0; const bitti = new Set(), depo = Object.fromEntries(Object.entries(ham).map(([k, f]) => [k, (...x) => { db += k === 'yazToplu' ? x[0].length : 1; return f.apply(ham, x); }]));
    for (; tur < 10 && bitti.size < m; tur++) { db = ag = 0; const s = await zamanli(env, { depo, getir: (...x) => { ag++; return getir(...x); }, simdi: new Date(Date.parse(SIMDI) + tur * 36e5).toISOString() }); s.rapor.forEach(x => bitti.add(x)); a.deepEqual(s.hata, []); a.ok(db <= 48, `${m} marka ${db} sorgu`); a.ok(ag <= 46, 'istek ' + ag); enb = Math.max(enb, db); } a.equal(bitti.size, m); olcum.push(`${m} marka: ${tur} çalışma, en çok ${enb} sorgu, ${(await ham.liste('raporgorsel')).length} görsel`);
  }
  console.log('# ' + olcum.join(' | '));
});

/* ---- ikinci bağımsız inceleme ---- */
test('günlük iş: 15 markada hep hata verenler sırayı tıkamaz; çok hikâyeli hesaplar raporu durdurmaz', async () => {
  const ID = Array.from({ length: 15 }, (_, n) => 'x' + String(n).padStart(2, '0')), KAYIT = (await Promise.all(ID.map(async id => [{ tur: 'marka', id, marka: null, veri: { id, ad: id } }, { tur: 'iganahtar', id, marka: id, veri: { id, marka: id, sifreli: await sifrele(env, 'IGtest_anahtar_0123456789_' + id, id), bitis: '2027-02-20T00:00:00.000Z', yenilendi: '2026-12-01T00:00:00.000Z' } }]))).flat(), E = (code, status = 400) => Response.json({ error: { code } }, { status });
  // İlk ikisi her metriği tek tek reddettirip sonra düşer (en pahalı hata), üçüncünün anahtarı geçersizdir.
  const pahali = (y, q) => y.endsWith('/me/media') ? E(4) : y.endsWith('/me/insights') && !/demogr/.test(q.get('metric')) ? E(100) : null, SENARYO = [[{ x00: pahali, x01: pahali, x02: () => E(190) }, 2, 12], [{}, 10, 15]];
  for (const [bozuk, hikaye, beklenen] of SENARYO) {
    const ham = bellekDepo(structuredClone(KAYIT)), bitti = new Set(); let db = 0, ag = 0, simdi; const depo = Object.fromEntries(Object.entries(ham).map(([k, f]) => [k, (...x) => { db += k === 'yazToplu' ? x[0].length : 1; return f.apply(ham, x); }]));
    const getir = async u => { ag++; const q = new URL(u), y = q.pathname, r = bozuk[(q.searchParams.get('access_token') || '').slice(-3)]?.(y, q.searchParams); if (r) return r; if (y.endsWith('/me/stories')) return Response.json({ data: Array.from({ length: hikaye }, (_, k) => ({ id: '7' + k, media_type: 'IMAGE', timestamp: new Date(Date.parse(simdi) - 36e5 * (k + 1)).toISOString() })) }); if (/\/7\d+\/insights/.test(y)) return Response.json({ data: [{ name: 'reach', values: [{ value: 50 }] }] }); return sahteInstagram({ simdi: () => new Date(simdi) })(u); };
    for (let g = 3; g <= 12; g++) for (const s of [3, 4, 5, 6, 19]) { simdi = `2026-12-${String(g).padStart(2, '0')}T${String(s).padStart(2, '0')}:00:00.000Z`; db = ag = 0; (await zamanli(env, { depo, getir, simdi })).rapor.forEach(x => bitti.add(x)); a.ok(db <= 50, 'sorgu ' + db); a.ok(ag <= 50, 'istek ' + ag); }
    a.deepEqual([...bitti].sort(), ID.filter(x => !bozuk[x])); a.equal(bitti.size, beklenen); if (bozuk.x02) a.match((await ham.al('iganahtar', 'x02')).hata, /geçersiz/);
  }
});
test('eğilim ve “en yüksek” sözü sayımı değişen ya da arası boş ayları karşılaştırmaz', () => {
  const v = (ay, k, d, z = Z) => ({ ay, hesap: hesapTemizle({ [k]: d }, 'meta', z), icerikler: [] }), yap = (L, ay, simdi, raporAyar) => raporHazirla({ marka: { ...marka, raporAyar }, ay, veri: L.at(-1), gecmis: L.slice(0, -1), simdi });
  let r = yap([v('2026-09', 'etkilesim', 91, '2026-10-03'), v('2026-08', 'etkilesim', 90, '2026-09-03'), v('2026-10', 'etkilesim', 92, '2026-11-03'), v('2026-11', 'etkilesim', 93, '2026-12-03'), v('2026-12', 'etkilesim', 400, '2027-01-03'), v('2027-01', 'etkilesim', 620, '2027-02-03')], '2027-01', '2027-02-05T00:00:00Z', { hedef: 'etkilesim' });
  a.equal(slayt(r, 'ozet').cumleler[0].metin, 'Ocakta etkileşim aralığa göre %55 arttı.'); a.ok(!slayt(r, 'egilim').cumleler.some(c => c.id === 'egilim.uc')); a.equal(slayt(r, 'egilim').cumleler[0].dayanak, '2 ay karşılaştırıldı');
  const A = L => L.map(([ay, d]) => v(ay, 'erisim', d)), uc = L => slayt(yap(A(L), '2026-11', '2026-12-05T00:00:00Z'), 'egilim').cumleler.find(c => c.id === 'egilim.uc');
  a.equal(uc([['2026-01', 100], ['2026-02', 100], ['2026-03', 100], ['2026-07', 200], ['2026-08', 200], ['2026-11', 200]]), undefined); a.match(uc([['2026-06', 100], ['2026-07', 100], ['2026-08', 100], ['2026-09', 200], ['2026-10', 200], ['2026-11', 200]]).metin, /%100 arttı/);
  r = yap(A([['2025-11', 200], ['2026-10', 150], ['2026-11', 200]]), '2026-11', '2026-12-05T00:00:00Z', { hedef: 'erisim', hedefSayi: 200.5 }); a.equal(slayt(r, 'ozet').cumleler.find(c => c.id === 'ozet.yil').metin, 'Erişim geçen yılın aynı ayıyla aynı seviyede.'); a.match(slayt(r, 'ozet').cumleler.find(c => c.id === 'ozet.hedef').metin, /%99’una/);
});

/* ---- ikinci iyileştirme turu ---- */
test('yüzde eki okunuşa uyar', () => { for (const [o, b] of [[.42, '%42’si'], [.46, '%46’sı'], [.055, '%5,5’i'], [.4, '%40’ı'], [.3, '%30’u'], [.2, '%20’si'], [.5, '%50’si'], [1, '%100’ü'], [.33, '%33’ü'], [.09, '%9’u'], [.7, '%70’i'], [.9, '%90’ı'], [.6, '%60’ı']]) a.equal(yuzdesi(o), b); });
test('düşen aylar açıkça yazılır; içerik sayısı neden diye sunulmaz', () => {
  const I = (m, L) => L.map((e, n) => ({ ...ic(m + '-' + n, n + 2, 'post', { erisim: e }) })), v = (ay, d, i) => ({ ...veri(ay, { erisim: d, goruntulenme: d * 2, etkilesim: 90, takipci: 50 }), icerikler: i }), r = hazir(v('2026-11', 4300, I('k', [300, 400, 500])), { gecmis: [v('2026-10', 6500, I('e', [500, 600, 700, 800])), v('2026-09', 6900, [])] });
  const e = slayt(r, 'egilim').cumleler; a.equal(e[0].metin, 'Erişim iki aydır art arda azalıyor.'); a.equal(e[0].dayanak, 'Eylül 6.900, ekim 6.500, kasım 4.300'); const o = slayt(r, 'ozet').cumleler.find(c => c.id === 'ozet.icerik'); a.equal(o.metin, 'Tipik bir içeriğin erişimi ekime göre %38 azaldı.'); a.equal(o.dayanak, 'Bu ay 400 (3 içerik), ekimde 650 (4 içerik)');
  a.ok(!/yüzünden|nedeniyle|sayesinde|ortadaki değer|Yeterli örne/.test(metin(r)));
  // Arada boş ay varsa seri kurulmaz.
  const b = hazir(v('2026-11', 4300, []), { gecmis: [v('2026-09', 6500, []), v('2026-08', 6900, [])] }); a.ok(!slayt(b, 'egilim').cumleler.some(c => c.id === 'egilim.seri'));
});
test('aynı öneri iki kez yazılmaz; yayın günü ayrı slayt tutmaz', () => {
  const I = [1, 2, 3, 4, 5, 6].map(n => ic(n, n * 2, n < 4 ? 'post' : 'reel', { erisim: n < 4 ? 300 : 900 })), g = hedef => slayt(hazir(veri('2026-11', { erisim: 5000 }, I), { marka: { ...marka, aylikHedef: hedef } }), 'gelecek').cumleler.map(c => c.id); a.deepEqual(g({ post: 3, reel: 4 }), ['oneri.format']); a.deepEqual(g({ post: 5, reel: 3 }), ['oneri.format', 'oneri.kapsam']);
  const H = Array.from({ length: 21 }, (_, n) => ic('g' + n, n + 1, 'post', { erisim: [0, 6].includes(new Date(`2026-11-${String(n + 1).padStart(2, '0')}`).getUTCDay()) ? 100 : 900 })), r = hazir(veri('2026-11', { erisim: 9000 }, H)); a.equal(slayt(r, 'gun').sakli, true); a.ok(slayt(r, 'ogrendik').cumleler.some(c => c.id === 'ogren.gun' && /nedenini göstermez/.test(c.dayanak)));
});
test('konuşma notu yalnız ekranda üretilir: sonuçta, yayın kopyasında ve müşteri yanıtında yoktur', async () => {
  const { cagir, depo } = await cekli(), mus = { rol: 'onay', ad: 'M', marka: 'a' }; await cagir(ekipK, 'POST', 'rapor/cek', { marka: 'a', ay: '2026-11' }); const r = await cagir(ekipK, 'POST', 'rapor/uret', { marka: 'a', ay: '2026-11' }); await cagir(ekipK, 'POST', `rapor/${r.id}/yayimla`);
  const S = uygula(r.sonuc), N = konusmaNotlari(S); for (const s of S) a.ok(N[s.id]?.soyle, s.id);
  const kayit = JSON.stringify(await depo.al('rapor', r.id)), giden = JSON.stringify([await cagir(mus, 'GET', 'marka/a'), await cagir(mus, 'GET', `rapor/${r.id}/gorseller`)]); a.ok(giden.includes('ilk raporumuz')); for (const n of Object.values(N)) for (const t of [n.soyle, n.soru].filter(Boolean)) { a.ok(!kayit.includes(t), t); a.ok(!giden.includes(t), t); } a.ok(!/soyle|Sorulursa/i.test(giden));
  // Gizlenen slaydın notu, gizlenen cümlenin bilgisi yoktur.
  a.equal(konusmaNotlari(uygula(r.sonuc, { gizli: { ozet: true } })).ozet, undefined);
});
test('önceki turda yayımlanmış kopya değişmeden kalır ve not üretimi onu bozmaz', () => {
  const eski = { kapak: { id: 'kapak', marka: 'M', ay: '2026-10' }, ozet: { id: 'ozet', cumleler: [{ id: 'ozet.ana', metin: 'Eski cümle.', dayanak: 'Erişim: 5; önceki ay 4' }], sayilar: [{ ad: 'erisim', etiket: 'Erişim', d: 5, k: 'meta', degisim: .25, ort3: 4 }] }, format: { id: 'format', olcu: 'Erişim', satirlar: [{ ad: 'Reels', n: 1, medyan: 3, kp: null, az: true, tip: 'reel' }], cumleler: [{ id: 'format.olcu', metin: 'x', dayanak: 'ortadaki değer 3' }] }, gun: { id: 'gun', satirlar: [], cumleler: [] } }, L = Object.values(eski), once = JSON.stringify(L);
  const N = konusmaNotlari(L); a.ok(N.ozet.soyle && N.format.soyle && N.gun.soyle); a.equal(JSON.stringify(L), once); a.ok(kisaOzet(L).length);
});
test('yüzde, ay adı ve sıralama ekleri doğru yazılır', () => {
  const AY = ['ocağa|ocakta', 'şubata|şubatta', 'marta|martta', 'nisana|nisanda', 'mayısa|mayısta', 'hazirana|haziranda', 'temmuza|temmuzda', 'ağustosa|ağustosta', 'eylüle|eylülde', 'ekime|ekimde', 'kasıma|kasımda', 'aralığa|aralıkta'];
  for (let n = 1; n <= 12; n++) {
    const ay = `2026-${String(n).padStart(2, '0')}`, once = n === 1 ? '2025-12' : `2026-${String(n - 1).padStart(2, '0')}`;
    const r = raporHazirla({ marka: { id: 'm', ad: 'M', aylikHedef: {}, sutunlar: [], raporAyar: {} }, ay, veri: { ...veri(ay, { erisim: 15000 }), ay }, gecmis: [{ ...veri(once, { erisim: 10000 }), ay: once }], icerikler: [], simdi: '2027-02-04T00:00:00Z' });
    const c = slayt(r, 'ozet').cumleler[0].metin, [e, d] = [AY[(n + 10) % 12].split('|')[0], AY[n - 1].split('|')[1]];
    a.ok(c.toLocaleLowerCase('tr').startsWith(d + ' ') && c.includes(` ${e} göre `), c);
  }
  for (const [d, s] of [[850, '%85’ine'], [400, '%40’ına'], [230, '%23’üne'], [220, '%22’sine'], [660, '%66’sına'], [900, '%90’ına'], [700, '%70’ine']]) {
    const r = raporHazirla({ marka: { id: 'm', ad: 'M', aylikHedef: {}, sutunlar: [], raporAyar: { hedef: 'erisim', hedefSayi: 1000 } }, ay: '2026-11', veri: { ...veri('2026-11', { erisim: d }), ay: '2026-11' }, gecmis: [], icerikler: [], simdi: '2026-12-05T00:00:00Z' });
    a.equal(slayt(r, 'ozet').cumleler.find(c => c.id === 'ozet.hedef').metin, `Aylık erişim hedefinin ${s} ulaşıldı.`);
  }
});
test('yalnız takipçi girilen markada eğilim slaydı aynı grafiği iki kez çizmez', () => {
  const v = (ay, d) => ({ id: 'm:' + ay, marka: 'm', ay, hesap: { takipci: { d, k: 'elle', z: '2027-01-02T00:00:00Z' } }, icerikler: [] });
  const r = raporHazirla({ marka: { id: 'm', ad: 'M' }, ay: '2026-12', veri: v('2026-12', 1300), gecmis: [v('2026-10', 1000), v('2026-11', 1100)], simdi: '2027-01-05T09:00:00Z' });
  a.deepEqual(r.slaytlar.find(s => s.id === 'egilim').seriler.map(x => x.ad), ['takipci']);
});

/* ---- Instagram ile bağlan ---- */
const META = (hesap = 'markaa', ek = {}) => { const ig = sahteInstagram({ hesap, simdi: () => new Date(SIMDI) }), L = []; return { L, getir: async (u, o) => { L.push([String(u), o?.body && String(o.body)]); if (/api\.instagram\.com\/oauth/.test(u)) return ek.kod ? Response.json(ek.kod, { status: ek.kod.error_type ? 400 : 200 }) : Response.json({ data: [{ access_token: 'KISA_anahtar_0123456789', user_id: '1', permissions: 'instagram_business_basic,instagram_business_manage_insights' }] }); if (/graph\.instagram\.com\/access_token/.test(u)) return Response.json({ access_token: JETON, token_type: 'bearer', expires_in: 5184000 }); return ig(u, o); } }; };
const akis = async (ek = {}) => {
  const M = META(ek.hesap, ek), k = kur(M.getir); if (ek.marka) await k.depo.yaz('marka', { id: 'a', ad: 'a', ...ek.marka }); await k.cagir(ekipK, 'POST', 'rapor/uygulama', { kimlik: '123456789', gizli: 'gizli-uygulama-anahtari-1' });
  const git = (yol, cerez, simdi = SIMDI) => igYolu({ env, depo: k.depo, url: new URL(yol, 'https://h.t'), cerez, simdi, getir: M.getir }), davet = async musteri => (await k.cagir(ekipK, 'POST', 'rapor/davet', { marka: 'a', musteri })).yol; return { ...k, M, git, davet };
};
test('Instagram ile bağlan: izin ekranı, dönüş, 60 günlük anahtar ve geçmiş aylar', async () => {
  const { depo, cagir, git, davet, M } = await akis(), y = await git(await davet()), u = new URL(y.git); a.equal(u.origin + u.pathname, 'https://www.instagram.com/oauth/authorize'); a.equal(u.searchParams.get('redirect_uri'), 'https://h.t/ig/donus'); a.match(u.searchParams.get('scope'), /manage_insights/);
  const s = await git('/ig/donus?code=KOD123%23_&state=' + u.searchParams.get('state'), y.cerez); a.equal(s.tamam, true, s.mesaj); a.equal(s.ekip, 'E'); a.match(M.L.find(x => /oauth\/access_token/.test(x[0]))[1], /code=KOD123$|code=KOD123&/);
  const b = await depo.al('iganahtar', 'a'); a.equal(await sifreCoz(env, b.sifreli, 'a'), JETON); a.deepEqual(b.gecmis, ['2026-11', '2026-10', '2026-09']); a.equal((await depo.al('marka', 'a')).hesap, 'markaa');
  await cagir(ekipK, 'POST', 'rapor/cek', { marka: 'a', ay: '2026-11' }); const K = await cagir(ekipK, 'GET', 'rapor/kaynak/a'); a.deepEqual(K.bag.gecmis, ['2026-10', '2026-09']); a.equal(K.uygulama, true); const hepsi = JSON.stringify([K, s, await cagir(ekipK, 'GET', 'yedek')]); for (const x of [JETON, 'gizli-uygulama', 'sifreli', 'KISA_']) a.ok(!hepsi.includes(x), x);
  // Aynı davet ikinci kez bir şey değiştirmez.
  a.match((await git('/ig/donus?code=X&state=' + u.searchParams.get('state'), y.cerez)).mesaj, /Yapılacak başka/);
});
test('Instagram ile bağlan: başka tarayıcı, süresi geçen ya da oynanmış link, yanlış hesap ve ret bağlamaz', async () => {
  const { depo, git, davet, cagir } = await akis({ marka: { hesap: 'baska' } }), d = await davet(true), y = await git(d), st = new URL(y.git).searchParams.get('state'), sonuc = (yol, c, z) => git(yol, c, z);
  for (const [s, m] of [[await sonuc('/ig/donus?code=X&state=' + st, 'baska'), /tarayıcıda/], [await sonuc('/ig/donus?code=X&state=' + st), /tarayıcıda/], [await sonuc('/ig/donus?error=access_denied&state=' + st, y.cerez), /İzin verilmedi/], [await sonuc('/ig/donus?code=X&state=' + st, y.cerez), /@markaa; markada @baska/], [await sonuc(d.slice(0, -3) + 'AAA'), /süresi/], [await sonuc(d.replace('/ig/bagla?d=', '/ig/donus?code=X&state='), y.cerez), /süresi/], [await sonuc(d, null, '2026-12-12T03:00:00.000Z'), /süresi/]]) { a.equal(s.tamam, false); a.match(s.mesaj, m); }
  a.equal(await depo.al('iganahtar', 'a'), null); for (const yol of ['rapor/uygulama', 'rapor/davet']) await a.rejects(cagir({ rol: 'onay', ad: 'M', marka: 'a' }, 'POST', yol, { marka: 'a' }), { kod: 404 });
  for (const kod of [{ error_type: 'OAuthException', code: 400, error_message: 'gizli-uygulama-anahtari-1' }, { data: [{ access_token: 'x', permissions: 'instagram_business_basic' }] }]) { const k = await akis({ kod }), z = await k.git(await k.davet()), s = await k.git('/ig/donus?code=X&state=' + new URL(z.git).searchParams.get('state'), z.cerez); a.equal(s.tamam, false); a.ok(!s.mesaj.includes('gizli-uygulama')); a.equal(await k.depo.al('iganahtar', 'a'), null); }
});
test('Worker: bağlan adresleri çerez kurar, kaçışlı sayfa döner; geçmiş aylar zamanlayıcıyla da tamamlanır', async () => {
  const e = { DB: d1(), ASSETS: varliklar, EKIP_SIFRE: 'cok-gizli-ekip-sifresi', IG_APP_ID: '123456', IG_APP_SECRET: 'x'.repeat(32), ...env }; await e.DB.prepare('INSERT INTO kayit VALUES(?,?,?,?,?)').bind('marka', 'a', null, JSON.stringify({ id: 'a', ad: 'a' }), '').run();
  const al = (yol, h) => worker.fetch(new Request('https://h.t' + yol, { headers: h, redirect: 'manual' }), e, {}), d = await imzala(env, { tur: 'davet', m: 'a', z: 1, son: Date.now() + 1e5, e: 'E' }), r = await al('/ig/bagla?d=' + d); a.equal(r.status, 302); a.match(r.headers.get('set-cookie'), /^hub_ig=[\w-]{36}; Path=\/ig; HttpOnly; Secure; SameSite=Lax/); const k = await al('/ig/donus?state=<b>&code=1'); a.equal(k.status, 400); a.ok(!(await k.text()).includes('<b>'));
  const { depo, cagir, G } = kur(); await cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON }); for (let n = 0; n < 6; n++) await zamanli(env, { depo, getir: G, simdi: new Date(Date.parse('2026-12-20T03:00:00.000Z') + n * 36e5).toISOString() }); a.deepEqual((await depo.al('iganahtar', 'a')).gecmis, []); a.equal((await depo.al('rapor', 'a:2026-11')).durum, 'taslak'); a.deepEqual((await depo.al('raporveri', 'a:2026-09')).hesap, {});
});
test('kısa düzen: müşteri en çok on üç slayt görür, çözümleme saklı durur; seçim sayı taşımaz ve üçle sınırlıdır', async () => {
  // Sahte yanıta görsel adresi eklenir; görselin kendisi küçük bir JPEG'dir.
  const ig = sahteInstagram({ hesap: 'markaa', simdi: () => new Date(SIMDI) }), { depo, cagir } = kur(async (u, o) => { if (/cdn/.test(u)) return new Response(new Uint8Array([255, 216, 255, 1]), { headers: { 'content-type': 'image/jpeg' } }); const y = await ig(u, o); if (!/me\/media/.test(u)) return y; const v = await y.json(); for (const m of v.data) { m.media_url = m.thumbnail_url = 'https://scontent.cdninstagram.com/' + m.id + '.jpg'; } return Response.json(v); }); await cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON }); await cagir(ekipK, 'POST', 'rapor/cek', { marka: 'a', ay: '2026-11' }); const r = await cagir(ekipK, 'POST', 'rapor/uret', { marka: 'a', ay: '2026-11' }), K = r.sonuc.slaytlar.find(x => x.id === 'kapsam').icerikler;
  const L = uygula(r.sonuc, {}).map(x => x.id); a.ok(L.length <= 13); for (const x of ['egilim', 'format', 'sutun', 'secim']) a.ok(!L.includes(x), x); a.ok(uygula(r.sonuc, { gizli: { format: false } }).some(x => x.id === 'format') || !r.sonuc.slaytlar.some(x => x.id === 'format'));
  const y = await cagir(ekipK, 'PUT', 'rapor/' + r.id, { secim: [...K.slice(0, 4).map(i => ({ id: i.id, neden: 'n'.repeat(300) })), { id: 'yok' }] }); a.equal(y.duzen.secim.length, 3); a.equal(y.duzen.secim[0].neden.length, 160); await cagir(ekipK, 'POST', `rapor/${r.id}/yayimla`, {});
  const s = (await depo.al('rapor', r.id)).yayin.slaytlar.find(x => x.id === 'secim'); a.equal(s.icerikler.length, 3); a.ok(s.icerikler.every(i => !('m' in i) && !('kp' in i))); const o = (await depo.al('rapor', r.id)).yayin.slaytlar.find(x => x.id === 'ozet'); a.ok(o.uc.length <= 3 && o.cumleler[0].oz.length < 70);
});

test('ilk ay: geçmiş yokken özet, elde olan sayılardan üçe tamamlanır', () => {
  const z = '2026-09-03T03:00:00.000Z', veri = { id: 'x:2026-08', marka: 'x', ay: '2026-08', icerikler: [], hesap: hesapTemizle({ goruntulenme: 40100, erisim: 7100, takipci: 11200, profil: 700 }, 'elle', z) };
  const uc = ek => raporHazirla({ marka: { id: 'x', ad: 'Örnek', raporAyar: { hedef: 'goruntulenme' } }, ay: '2026-08', veri: { ...veri, ...ek }, simdi: z }).slaytlar.find(s => s.id === 'ozet');
  const s = uc({}); a.deepEqual(s.uc.map(x => x.ad), ['goruntulenme', 'takipci', 'erisim']); a.equal(s.egri, undefined);
  const { erisim: _, ...hesap } = veri.hesap; a.deepEqual(uc({ hesap }).uc.map(x => x.soz), ['kez görüntülendi', 'takipçi', 'profil ziyareti']);
});

test('performans slaytları: oranlar doğru, eksik kırılım slayt açmaz', () => {
  const z = '2026-12-03T03:00:00.000Z', h = { goruntulenme: 40000, erisim: 8000, profil: 800, linkTik: 60, disGor: 30000, gorGonderi: 30000, gorReel: 10000 }, I = [100, 100, 110, 200].map((g, n) => icerikTemizle({ id: 'g' + n, tarih: `2026-11-0${n + 2}`, tip: 'post', metin: 'İş ' + n, m: { goruntulenme: g } }, 'elle', z));
  const yap = (hesap, ek = {}) => raporHazirla({ marka: { id: 'm', ad: 'M', raporAyar: { hedef: 'goruntulenme' } }, ay: '2026-11', veri: { id: 'm:2026-11', marka: 'm', ay: '2026-11', hesap: hesapTemizle(hesap, 'elle', z), icerikler: I, ...ek }, simdi: z }), r = yap(h);
  const y = slayt(r, 'yol'); a.deepEqual(y.adimlar.map(x => [x.ad, x.oran]), [['erisim', 1], ['profil', .1], ['linkTik', .0075]]); a.equal(y.siklik, 5); a.match(y.cumleler[0].metin, /100 hesaba 10 profil/); a.match(y.cumleler[0].dayanak, /%7,5/);
  const k = slayt(r, 'kaynak'); a.equal(k.kim.dis, .75); a.deepEqual(k.turler.map(x => x.pay), [.75, .25]); a.match(k.cumleler[0].metin, /%75’i sizi henüz/);
  const g = slayt(r, 'gonderiler'); a.equal(g.med, 105); a.match(g.cumleler[0].metin, /“İş 3” tipik gönderinin %90 üstünde/);
  a.ok(!slayt(r, 'tepki') && !slayt(r, 'saklanan') && !slayt(r, 'kitle'));
  const T = { begeni: 60, kaydetme: 25, paylasim: 10, yorum: 5 }, t = yap({ ...h, ...T }, { kitle: { yas: [{ ad: '18-24', d: 30 }, { ad: '25-34', d: 70 }], sehir: [{ ad: 'Izmir', d: 4 }, { ad: 'Istanbul', d: 9 }], z }, icerikler: [[1000, 10, 5], [200, 8, 4], [500, 2, 1]].map(([erisim, kaydetme, paylasim], n) => icerikTemizle({ id: 's' + n, tarih: `2026-11-0${n + 2}`, tip: 'post', metin: 'İş ' + n, m: { erisim, kaydetme, paylasim } }, 'elle', z)) });
  const tp = slayt(t, 'tepki'); a.deepEqual(tp.tepkiler.map(x => x.pay), [.6, .25, .1, .05]); a.match(tp.cumleler[0].metin, /%35’i kaydetme ya da paylaşma/);
  const sk = slayt(t, 'saklanan'); a.deepEqual(sk.satirlar.map(x => [x.id, x.oran, x.d]), [['s1', .06, 12], ['s0', .015, 15], ['s2', .006, 3]]); a.match(sk.cumleler[0].metin, /“İş 1”/);
  const kt = slayt(t, 'kitle'); a.ok(!kt.sakli); a.equal(kt.sehir[0].ad, 'İstanbul'); a.equal(kt.okundu, '2026-12-03');
  const b = yap({ goruntulenme: 40000, erisim: 8000 }); a.ok(!slayt(b, 'yol') && !slayt(b, 'kaynak') && !slayt(b, 'reklam'));
});
test('reklam: birim maliyet, geçen ay kıyası, gün gün okuma; para birimleri toplanmaz, müşteri kopyasında ham kayıt yoktur', async () => {
  const { depo, cagir } = kur(); await cagir(ekipK, 'POST', 'rapor/veri', { marka: 'a', ay: '2026-11', k: 'elle', hesap: { erisim: 5000 } });
  const R = (ay, reklam) => cagir(ekipK, 'POST', 'rapor/reklam', { marka: 'a', ay, reklam }); await a.rejects(R('2026-11', { ad: 'x', bas: '2026-11-01' })); await a.rejects(cagir({ rol: 'onay', ad: 'M', marka: 'a' }, 'POST', 'rapor/reklam', { marka: 'a', ay: '2026-11', reklam: { bas: '2026-11-01', harcama: 5 } }));
  await R('2026-10', { ad: 'Eski', bas: '2026-10-03', harcama: 60, m: { takip: 100 } });
  const { reklamlar: [x] } = await R('2026-11', { ad: 'Yeni', bas: '2026-11-03', bit: '2026-11-08', harcama: 50, butce: 50, m: { takip: 125, profil: 500, goruntulenme: 25000 }, okumalar: [['04', 40], ['06', 90], ['09', 125]].map(([g, takip]) => ({ tarih: '2026-11-' + g, m: { takip } })) });
  let r = await cagir(ekipK, 'POST', 'rapor/uret', { marka: 'a', ay: '2026-11' }), s = r.sonuc.slaytlar.find(y => y.id === 'reklam'); a.deepEqual(s.sonuclar.map(y => [y.k, y.birim, y.once]), [['takip', .4, .6], ['profil', .1, undefined], ['goruntulenme', 2, undefined]]); a.equal(s.cumleler[0].metin, '$50 harcandı; 125 yeni takipçi ve 500 profil ziyareti geldi.'); a.deepEqual(s.okuma.noktalar.map(n => n.d), [40, 90, 125]);
  // Aynı kayıt güncellenince eski okumalar kalır, bugünkü eklenir; yeni reklam açılmaz.
  const y2 = await R('2026-11', { id: x.id, ad: 'Yeni', bas: x.bas, harcama: 55, m: { takip: 130 } }); a.equal(y2.reklamlar.length, 1); a.equal(y2.reklamlar[0].okumalar.length, 4);
  await R('2026-11', { ad: 'Liralı', bas: '2026-11-10', harcama: 900, para: 'TRY', m: { takip: 9 } }); await R('2026-11', { ad: 'İkinci', bas: '2026-11-12', harcama: 45, m: { takip: 70 } });
  r = await cagir(ekipK, 'POST', 'rapor/uret', { marka: 'a', ay: '2026-11' }); s = r.sonuc.slaytlar.find(y => y.id === 'reklam'); a.equal(s.harcama, 100); a.equal(s.sonuclar[0].birim, .5); a.equal(s.satirlar.length, 2); a.ok(!s.okuma); a.ok(r.sonuc.uyarilar.some(u => /para biriml/.test(u)));
  await cagir(ekipK, 'POST', `rapor/${r.id}/yayimla`, {}); a.ok(!JSON.stringify((await depo.al('rapor', r.id)).yayin).includes('okumalar'));
  a.equal((await cagir(ekipK, 'POST', 'rapor/reklam', { marka: 'a', ay: '2026-11', sil: x.id })).reklamlar.length, 2);
});
test('Instagram: görüntülenmenin kimden ve nereden geldiği 31 günde iki parçadan toplanır; verilmezse çekim bozulmaz', async () => {
  const al = kir => async (yol, p) => { if (p.metric === 'views' && p.breakdown) { if (!kir) throw new MetaHata('desteklenmiyor', 100); return { data: [{ name: 'views', total_value: { breakdowns: [{ results: (p.breakdown === 'follow_type' ? [['FOLLOWER', 30], ['NON_FOLLOWER', 70]] : [['POST', 40], ['CAROUSEL_CONTAINER', 20], ['REEL', 30], ['AD', 10]]).map(([k, value]) => ({ dimension_values: [k], value })) }] } }] }; } if (p.metric === 'profile_views') throw new MetaHata('yok', 100); return { data: String(p.metric).split(',').map(name => ({ name, total_value: { value: 100 } })) }; };
  const { hesap: h, uyari } = await hesapCek(al(true), '2026-10', '2026-11-03T03:00:00Z'); a.equal(h.disGor.d, 140); a.equal(h.gorGonderi.d, 120); a.equal(h.gorReel.d, 60); a.equal(h.gorReklam.d, 20); a.ok(!h.profil); a.deepEqual(uyari, []);
  const b = await hesapCek(al(false), '2026-10', '2026-11-03T03:00:00Z'); a.equal(b.hesap.goruntulenme.d, 200); a.ok(!b.hesap.disGor); a.deepEqual(b.uyari, []);
});

test('Unified login: yapılandırma numarasıyla bağlanır, hesap kimliğiyle okur, süresiz anahtar yenilenmez; eksik izin ve hesap açıkça söylenir', async () => {
  const UZUN = 'EAAuydurma0123456789anahtar', ig = sahteInstagram({ hesap: 'markaa', simdi: () => new Date(SIMDI) }), kos = async (ek = {}) => {
    const L = [], getir = async (u, o) => {
      const q = new URL(u); if (q.searchParams.get('grant_type') === 'client_credentials') return ek.gizli ? Response.json({ error: { code: ek.gizli } }, { status: 400 }) : Response.json({ access_token: 'x' }); L.push(q); if (q.hostname !== 'graph.facebook.com') throw new Error('beklenmeyen adres ' + q.hostname); const y = q.pathname.replace(/^\/v[\d.]+\//, '');
      if (y === 'oauth/access_token') return ek.takas ? Response.json({ error: { code: 1, message: 'gizli-uygulama-anahtari-1' } }, { status: 400 }) : Response.json({ access_token: UZUN, token_type: 'bearer' });
      if (y === 'me/permissions') return Response.json({ data: (ek.izin || ['instagram_basic', 'instagram_manage_insights', 'business_management']).map(permission => ({ permission, status: 'granted' })) });
      if (y === 'me/assigned_instagram_accounts') return Response.json({ data: ek.hesaplar || [{ id: '17841400000000001', username: 'markaa' }] });
      a.match(y, /^17841400000000001(\/|$)/, 'hesap kimliği yerine me kullanıldı: ' + y); q.pathname = q.pathname.replace('17841400000000001', 'me'); return ig(q.href, o);
    }, k = kur(getir); if (ek.marka) await k.depo.yaz('marka', { id: 'a', ad: 'a', ...ek.marka }); await k.cagir(ekipK, 'POST', 'rapor/uygulama', { kimlik: '123456789', gizli: 'gizli-uygulama-anahtari-1', ayar: '987654321' });
    const git = (yol, cerez) => igYolu({ env, depo: k.depo, url: new URL(yol, 'https://h.t'), cerez, simdi: SIMDI, getir }), z = await git((await k.cagir(ekipK, 'POST', 'rapor/davet', { marka: 'a' })).yol), u = new URL(z.git);
    return { ...k, L, u, getir, s: await git('/ig/donus?code=KOD&state=' + u.searchParams.get('state'), z.cerez) };
  };
  const k = await kos(); a.match(k.u.href, /^https:\/\/www\.facebook\.com\/v[\d.]+\/dialog\/oauth\?/); a.equal(k.u.searchParams.get('config_id'), '987654321'); a.equal(k.u.searchParams.get('override_default_response_type'), 'true'); a.equal(k.u.searchParams.has('scope'), false);
  a.equal(k.s.tamam, true, k.s.mesaj); a.equal(k.L[0].searchParams.get('redirect_uri'), 'https://h.t/ig/donus'); const b = await k.depo.al('iganahtar', 'a'); a.equal(b.bitis, null); a.equal(b.igId, '17841400000000001');
  await k.cagir(ekipK, 'POST', 'rapor/cek', { marka: 'a', ay: '2026-11' }); a.ok((await k.depo.al('raporveri', 'a:2026-11')).icerikler.length); a.ok(!JSON.stringify(await k.cagir(ekipK, 'GET', 'rapor/kaynak/a')).includes(UZUN));
  await k.depo.yaz('iganahtar', { ...b, yenilendi: '2026-01-01T00:00:00.000Z' }); const g = await zamanli(env, { depo: k.depo, getir: k.getir, simdi: SIMDI }); a.deepEqual(g.hata, []); a.ok(!k.L.some(x => /refresh/.test(x.pathname)));
  // Meta sayfasında üretilen anahtar yapıştırılınca da aynı yoldan gider.
  const e = await k.cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'b', anahtar: UZUN }); a.equal(e.hesap, 'markaa');
  for (const [ek, m] of [[{ takas: 1 }, /App secret yanlış.*kod 1/], [{ izin: ['instagram_basic'] }, /instagram_manage_insights/], [{ hesaplar: [] }, /business_management/], [{ hesaplar: [{ id: '1', username: 'bir' }, { id: '2', username: 'iki' }] }, /@bir, @iki/]]) { const x = await kos(ek); a.equal(x.s.tamam, false); a.match(x.s.mesaj, m); a.ok(!x.s.mesaj.includes('gizli-uygulama')); a.equal(await x.depo.al('iganahtar', 'a'), null); }
  await a.rejects(kos({ gizli: 1 }), /App secret yanlış/); await a.rejects(kos({ gizli: 101 }), /App ID yanlış/); a.equal((await kos({ gizli: 2 })).s.tamam, true, 'Meta yanıt vermezse kayıt engellenmez');
  a.equal((await kos({ marka: { hesap: '@MarkaA' }, hesaplar: [{ id: '2', username: 'iki' }, { id: '17841400000000001', username: 'markaa' }] })).s.tamam, true);
});

test('reklam ağırlıklı ay: başlık reklamı söyler, farklı yoldan ölçülen geçen ay sayısı verilmez, tek tıklama yüzdeye çevrilmez', () => {
  const v = veri('2026-11', { erisim: 50000, goruntulenme: 100000, gorReklam: 60000, disGor: 70000, kaydetme: 80, paylasim: 20, profil: 2400, linkTik: 1, takipci: 5000 }, [ic(1, 3, 'post', { erisim: 900, kaydetme: 5, paylasim: 1 }), ic(2, 9, 'post', { erisim: 800, kaydetme: 4, paylasim: 2 }), ic(3, 19, 'reel', { erisim: 700, kaydetme: 3, paylasim: 1 })]);
  const o = { ...veri('2026-10', {}, [ic(8, 3, 'post', { kaydetme: 60, paylasim: 7 })]) }, r = hazir(v, { gecmis: [o] }), s = slayt(r, 'ozet'), k = s.uc.find(x => x.ad === 'kayit');
  a.match(s.cumleler[0].oz, /^Reklamla birlikte 50\.000/); a.match(s.not, /%60.* reklamdan/); a.equal(k.once, undefined); a.equal(k.o, undefined); a.match(slayt(r, 'kaynak').cumleler[0].metin, /reklamdan/); a.ok(r.uyarilar.some(x => /reklam hesabını/.test(x)));
  a.match(metin(r), /2\.400 profil ziyaretinden 1 link tıklaması geldi/); a.match(slayt(r, 'kapsam').cumleler[0].oz, /3 gönderi yayımlandı/);
});
test('90 gün sınırına birkaç gün takılan ay notuyla alınır, oranla kıyaslanmaz, tamken alınmış sayıyı ezmez', async () => {
  const P = [], al = async (y, p) => { if (p.since) P.push(p.since); return { data: String(p.metric).split(',').map(name => ({ name, total_value: { value: 50 } })) }; };
  const y = await hesapCek(al, '2026-10', '2026-12-31T09:00:00Z'); a.match(y.hesap.erisim.not, /ilk günleri eksik, 3\. günden/); a.ok(P.every(x => x * 1000 >= Date.parse('2026-12-31T09:00:00Z') - 90 * 864e5)); a.deepEqual((await hesapCek(al, '2026-10', '2027-01-04T09:00:00Z')).hesap, {});
  const r = hazir(veri('2026-11', { erisim: 100, kaydetme: 9, paylasim: 9 }), { gecmis: [{ ...veri('2026-10', {}), hesap: hesapTemizle(y.hesap, 'meta', Z) }] }), s = slayt(r, 'ozet'); a.ok(s.uc.every(x => x.o === undefined && x.once === undefined));
  const S = '2026-12-31T09:00:00.000Z', k = kur(sahteInstagram({ hesap: 'markaa', simdi: () => new Date(S) }), S); await k.cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON });
  await k.depo.yaz('raporveri', { ...veri('2026-10', { erisim: 777 }), id: 'a:2026-10', marka: 'a' }); await k.cagir(ekipK, 'POST', 'rapor/cek', { marka: 'a', ay: '2026-10' }); a.equal((await k.depo.al('raporveri', 'a:2026-10')).hesap.erisim.d, 777);
  // Eski kuralla boş kapanmış ay kendiliğinden sıraya girer, yeni denemeden sonra çıkar.
  await k.depo.yaz('raporveri', { ...veri('2026-10', { takipci: 5 }), id: 'a:2026-10', marka: 'a', cekim: { basla: Z, zaman: Z, bitti: true } }); const b = await k.depo.al('iganahtar', 'a'); await k.depo.yaz('iganahtar', { ...b, gecmis: [] });
  a.deepEqual((await k.cagir(ekipK, 'GET', 'rapor/kaynak/a')).bag.gecmis, ['2026-10']); const z = await zamanli(env, { depo: k.depo, getir: k.G, simdi: S }); a.deepEqual(z.hata, []); a.ok((await k.depo.al('raporveri', 'a:2026-10')).hesap.erisim.d); a.deepEqual((await k.cagir(ekipK, 'GET', 'rapor/kaynak/a')).bag.gecmis, []);
});
test('Meta reklamları: yalnız bu hesabın reklamı alınır, elle girilen ezilmez, ekibin eklediği sonuç korunur; hesap seçilmediyse bağlantı bozulmaz', async () => {
  const UZUN = 'EAAuydurma0123456789anahtar', IG = '17841400000000001', ig = sahteInstagram({ hesap: 'markaa', simdi: () => new Date(SIMDI) }), D = { hesap: [{ id: 'act_9', currency: 'TRY' }], harcama: '1200.50', izin: true };
  const getir = async (u, o) => { const q = new URL(u), y = q.pathname.replace(/^\/v[\d.]+\//, '');
    if (y === 'me/permissions') return Response.json({ data: ['instagram_basic', 'instagram_manage_insights'].map(permission => ({ permission, status: 'granted' })) }); if (y === 'me/assigned_instagram_accounts') return Response.json({ data: [{ id: IG, username: 'markaa' }] });
    if (/adaccounts|assigned_ad/.test(y)) return D.hesap ? Response.json({ data: D.hesap }) : Response.json({ error: { code: 200 } }, { status: 400 });
    if (y === 'act_9/insights') { a.deepEqual(JSON.parse(q.searchParams.get('time_range')), { since: '2026-11-01', until: '2026-11-30' }); if (!D.izin) return Response.json({ error: { code: 200 } }, { status: 400 }); return Response.json({ data: [{ ad_id: '1', ad_name: 'Bizim', spend: D.harcama, reach: '900', impressions: '4000', inline_link_clicks: '30', account_currency: 'TRY', actions: [{ action_type: 'onsite_conversion.messaging_conversation_started_7d', value: '4' }] }, { ad_id: '2', ad_name: 'Başka marka', spend: '50', account_currency: 'TRY' }] }); }
    if (q.searchParams.get('ids')) return Response.json({ 1: { created_time: '2026-11-05T10:00:00+0000', creative: { instagram_user_id: IG } }, 2: { created_time: '2026-10-05T10:00:00+0000', creative: { instagram_user_id: '555' } } });
    q.pathname = q.pathname.replace(IG, 'me'); return ig(q.href, o); };
  const k = kur(getir), al = async () => { await k.cagir(ekipK, 'POST', 'rapor/cek', { marka: 'a', ay: '2026-11' }); return k.depo.al('raporveri', 'a:2026-11'); }; a.equal((await k.cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: UZUN })).reklam, true);
  let v = await al(); a.equal(v.reklamlar.length, 1); let r = v.reklamlar[0]; a.equal(r.harcama, 1200.5); a.equal(r.bas, '2026-11-05'); a.deepEqual(r.m, { mesaj: 4, tik: 30, erisim: 900, goruntulenme: 4000 }); a.equal(r.para, 'TRY');
  await k.cagir(ekipK, 'POST', 'rapor/reklam', { marka: 'a', ay: '2026-11', reklam: { ...r, m: { ...r.m, takip: 12 } } }); D.harcama = '1300'; v = await al(); r = v.reklamlar[0]; a.equal(v.reklamlar.length, 1); a.equal(r.harcama, 1300); a.equal(r.m.takip, 12);
  D.izin = false; v = await al(); a.equal(v.cekim.bitti, true); a.ok(v.uyarilar.some(x => /ads_read/.test(x)));
  D.hesap = null; a.equal((await k.cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'b', anahtar: UZUN })).reklam, false);
});
test('küçültülen görsel yalnız var olan ve daha büyük kaydın yerine geçer', async () => {
  const k = kur(), g = n => 'data:image/jpeg;base64,' + 'A'.repeat(n), yolla = (gid, x, kim = ekipK) => k.cagir(kim, 'POST', 'rapor/gorsel', { marka: 'a', gid, g: x }); await k.depo.yaz('raporgorsel', { id: 'a:1', marka: 'a', gid: '1', g: g(4000) });
  await yolla('1', g(400)); a.equal((await k.depo.al('raporgorsel', 'a:1')).g, g(400)); await a.rejects(yolla('1', g(800)), { kod: 400 }); await a.rejects(yolla('2', g(4)), { kod: 400 }); await a.rejects(yolla('1', 'data:image/svg+xml;base64,AAAA'), { kod: 400 }); await a.rejects(yolla('1', g(4), { rol: 'onay', ad: 'M', marka: 'a' }), { kod: 404 });
});
