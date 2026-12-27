// Rapor motoru: hesap doğruluğu, eksik veri, Instagram çekimi (sahte yanıtlarla), gizlilik ve günlük iş.
import test from 'node:test'; import a from 'node:assert/strict';
import { bellekDepo } from '../src/depo.js'; import { istek } from '../src/cekirdek.js'; import { uzantilar, zamanli } from '../src/sunucu-ek.js'; import worker from '../src/worker.js'; import { d1, varliklar } from '../araclar/yerel.mjs';
import { raporHazirla, uygula, yayinKopyasi, degistiMi, degisim, medyan, eslestir } from '../src/rapor/analiz.js'; import { birlestirVeri, hesapTemizle, icerikTemizle, aySiniri, istanbul, igKodu } from '../src/rapor/sema.js';
import { baytCoz, tabloCoz, sayiCoz, icerikOku, gunlukOku, eslemeBul, tarihSutunu } from '../src/rapor/csv.js'; import { sifrele, sifreCoz } from '../src/rapor/sifre.js'; import { sahteInstagram } from '../src/demo/demo-ek.js'; import { ornekVeri } from '../src/demo/ornek.js';
const Z = '2026-12-03T03:00:00.000Z', marka = { id: 'm', ad: 'M', hesap: 'm' }, slayt = (r, id) => r.slaytlar.find(s => s.id === id), metin = r => JSON.stringify(r.slaytlar);
const ic = (n, g, tip, m, ek = {}) => icerikTemizle({ id: 'i' + n, tarih: `2026-11-${String(g).padStart(2, '0')}`, saat: '16:00', tip, metin: 'Gönderi ' + n, m, ...ek }, 'meta', Z), veri = (ay, h, icerikler = []) => ({ id: 'm:' + ay, marka: 'm', ay, hesap: hesapTemizle(h, 'meta', ay === '2026-11' ? Z : ay + '-28T00:00:00.000Z'), icerikler });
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
  const f = slayt(r, 'format'); a.match(f.cumleler[0].metin, /En az üç içeriği olan türler içinde erişim en yüksek tekli gönderiler/); a.ok(f.satirlar.find(x => x.tip === 'reel').az); a.equal(slayt(r, 'iyiler').icerikler[0].id, 'i4'); a.equal(slayt(r, 'iyiler').zayif.id, 'i7');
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
  const { depo, cagir } = kur(getir); await cagir(ekipK, 'POST', 'rapor/bagla', { marka: 'a', anahtar: JETON }); const b = await depo.al('iganahtar', 'a'); await depo.yaz('iganahtar', { ...b, bitis: '2026-12-10T00:00:00.000Z', yenilendi: '2026-10-11T00:00:00.000Z' });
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
