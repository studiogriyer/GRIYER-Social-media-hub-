// Uydurma rapor verisi. Sayılar rastgele görünür ama her açılışta aynıdır; gerçek hiçbir hesaba ait değildir.
import { ayEkle, gunSayisi, hesapTemizle, icerikTemizle, reklamTemizle } from '../rapor/sema.js';
import { raporHazirla, yayinKopyasi } from '../rapor/analiz.js';
import { cizim } from './ornek.js';

export const rast = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }; };
const BASLIK = [['Sırın altındaki doku', 'Malzeme', 'carousel'], ['Banyo, tek malzeme', 'Proje', 'post'], ['Plaka nasıl kesilir?', 'Süreç', 'reel'], ['Kum, kil, su', 'Malzeme', 'carousel'], ['Avluda öğleden sonra', 'Proje', 'post'], ['Ustanın elleri', 'Süreç', 'reel'], ['Doğru derz rengi', 'Malzeme', 'carousel'], ['Kafe tezgâhı, Moda', 'Proje', 'post'], ['Renk kartelası', 'Malzeme', 'post'], ['Mimarın notları', 'Proje', 'reel'], ['Koleksiyon günlüğü', 'Duyuru', 'post'], ['Taş mı, seramik mi?', 'Malzeme', 'carousel']];
/** Bir gönderinin uydurma metrikleri; tür ve taban erişime göre. */
export function sahteMetrik(r, tip, taban) {
  const e = Math.round(taban * { post: .8, carousel: 1, reel: 1.7, story: .32 }[tip] * (.65 + r() * .75)), k = Math.round(e * { post: .009, carousel: .034, reel: .012, story: 0 }[tip] * (.6 + r() * .9)), p = Math.round(e * { post: .005, carousel: .012, reel: .016, story: .002 }[tip] * (.6 + r())), b = Math.round(e * (.04 + r() * .03)), y = Math.round(e * .002 * (.5 + r() * 2));
  return { erisim: e, goruntulenme: Math.round(e * (tip === 'reel' ? 1.7 : 1.3)), begeni: b, yorum: y, kaydetme: k, paylasim: p, etkilesim: b + y + k + p };
}
const topla = (l, k) => l.reduce((a, i) => a + (i.m[k]?.[0] || 0), 0);

export function ornekRapor(K, bugun) {
  const buAy = bugun.slice(0, 7), koy = (tur, v) => { K.push({ tur, id: v.id, marka: v.marka, veri: v }); return v; }, hepsi = (tur, m) => K.filter(k => k.tur === tur && (k.marka === m || k.id === m)).map(k => k.veri), z = a => ayEkle(a, 1) + '-03T03:00:00.000Z';
  const yaz = (marka, ay, icerikler, h, kitle) => koy('raporveri', { id: marka + ':' + ay, marka, ay, hesap: hesapTemizle(h, 'meta', z(ay)), icerikler, ...(kitle ? { kitle } : {}), cekim: { basla: z(ay), zaman: z(ay), bitti: true, hesap: true, kalan: 0, taslak: true } });

  // Nova: yedi aylık geçmiş. Son üç ayın içerikleri hub'da da var, böylece sütunlarla eşleşir.
  let tk = 11240; const TABAN = [1500, 1620, 1580, 1760, 1900, 1840, 2210], HE = [15400, 16900, 16200, 18800, 20600, 19700, 24300];
  for (let n = 7; n >= 1; n--) {
    const ay = ayEkle(buAy, -n), r = rast('nova' + n), taban = TABAN[7 - n], I = [];
    const hub = n <= 3 ? hepsi('icerik', 'nova').filter(i => i.ay === ay && i.durum === 'yayinda' && i.tip !== 'story') : [], dolu = new Set(hub.map(i => i.tarih));
    for (let k = 0; hub.length < 11 && k < 14; k++) {
      const g = 2 + Math.round(k * 2.4), t = `${ay}-${String(g).padStart(2, '0')}`; if (g > gunSayisi(ay) || dolu.has(t)) continue; const [baslik, sutun, tip] = BASLIK[(k + n * 5) % BASLIK.length];
      const i = { id: `r${n}-${k}`, marka: 'nova', ay, tarih: t, saat: k % 3 ? '16:30' : '11:00', tip, baslik, metin: baslik + '. Ayrıntılar kaydırınca.', durum: 'yayinda', sutun, platform: ['Instagram'], olusturma: ay + '-01T09:00:00.000Z', guncel: t + 'T14:00:00.000Z' }; hub.push(i);
      if (n <= 3) { koy('icerik', i); koy('teslim', { id: i.id + '-d', marka: 'nova', icerik: i.id, surum: 1, sira: 0, url: 'https://drive.google.com/file/d/ornekR' + n + k + '/view', kapak: cizim(k * 3 + n), olusturma: i.olusturma }); }
    }
    for (const i of hub) I.push(icerikTemizle({ id: 'ig-' + i.id, tarih: i.tarih, saat: i.saat, tip: i.tip, metin: i.metin, m: sahteMetrik(r, i.tip, taban) }, 'meta', z(ay)));
    if (n <= 2) for (let k = 0; k < 4; k++) I.push(icerikTemizle({ id: `ig-h${n}-${k}`, tarih: `${ay}-${String(5 + k * 6).padStart(2, '0')}`, saat: '18:00', tip: 'story', metin: '', m: sahteMetrik(r, 'story', taban) }, 'meta', z(ay)));
    I.sort((a, b) => a.tarih.localeCompare(b.tarih)); const G = I.filter(i => i.tip !== 'story'), e = HE[7 - n]; tk += Math.round(90 + r() * 160 + (n === 1 ? 110 : 0));
    yaz('nova', ay, I, { erisim: e, goruntulenme: Math.round(e * (2.45 + rast('gn' + n)() * .3)), etkilesim: Math.round(topla(G, 'etkilesim') * 1.08), etkilesen: Math.round(e * .055), begeni: topla(G, 'begeni'), yorum: topla(G, 'yorum'), kaydetme: topla(G, 'kaydetme'), paylasim: topla(G, 'paylasim'), linkTik: Math.round(e * .008), takipci: tk, disErisim: Math.round(e * (.46 + r() * .1)), profil: Math.round(e * (.07 + rast('p' + n)() * .02)), disGor: Math.round(e * (1.35 + rast('d' + n)() * .15)), gorGonderi: Math.round(e * 1.3), gorReel: Math.round(e * .9), gorHikaye: Math.round(e * .2) },
      n <= 3 ? { yas: [['18-24', 9], ['25-34', 38], ['35-44', 31], ['45-54', 14], ['55-64', 6]].map(([ad, p]) => ({ ad, d: Math.round(tk * p / 100) })), sehir: [['İstanbul', 41], ['İzmir', 14], ['Ankara', 11], ['Bursa', 6], ['Muğla', 4]].map(([ad, p]) => ({ ad, d: Math.round(tk * p / 100) })) } : null);
  }
  // Uydurma reklamlar: son ayda iki, önceki ayda bir. Birim maliyet kıyası böyle görünür.
  for (const [n, L] of [[2, [['Yeni koleksiyon', 6, 12, 1800, 42600, 610, 96]]], [1, [['Renk kartelası', 5, 11, 2200, 58200, 905, 143], ['Showroom daveti', 18, 22, 1200, 26400, 388, 41]]]]) {
    const ay = ayEkle(buAy, -n), v = K.find(k => k.tur === 'raporveri' && k.id === 'nova:' + ay).veri, gun = g => `${ay}-${String(g).padStart(2, '0')}`;
    v.reklamlar = L.map(([ad, bas, bit, harcama, goruntulenme, profil, takip], x) => reklamTemizle({ id: `d${n}${x}`, ad, bas: gun(bas), bit: gun(bit), para: 'TRY', harcama, butce: harcama, m: { goruntulenme, profil, takip } }));
  }
  // Kıyı: az içerik, düşen ay. Rapor bunu yumuşatmadan ama sakin söyler.
  const KB = [['Maket masası', 'post'], ['Taş duvar, yeni kapı', 'carousel'], ['Köy evi, ilk eskiz', 'post'], ['Şantiyede pazartesi', 'reel'], ['Pencere kararı', 'post'], ['Kesit üzerine', 'carousel'], ['Bir avlu denemesi', 'post'], ['Ahşap kepenk', 'post']];
  [[3, 9, 640, 6900], [2, 8, 610, 6500], [1, 6, 430, 4300]].forEach(([n, adet, taban, e], x) => {
    const ay = ayEkle(buAy, -n), r = rast('kiyi' + n), I = KB.slice(0, adet).map(([metin, tip], k) => icerikTemizle({ id: `ig-k${n}-${k}`, tarih: `${ay}-${String(3 + k * 3).padStart(2, '0')}`, saat: '17:00', tip, metin, m: sahteMetrik(r, tip, taban) }, 'meta', z(ay)));
    yaz('kiyi', ay, I, { erisim: e, goruntulenme: Math.round(e * (1.95 + rast('gk' + n)() * .3)), etkilesim: topla(I, 'etkilesim'), kaydetme: topla(I, 'kaydetme'), paylasim: topla(I, 'paylasim'), begeni: topla(I, 'begeni'), yorum: topla(I, 'yorum'), takipci: [3412, 3420, 3409][x] });
  });
  const rapor = (m, n, yayin, ek = {}) => {
    const ay = ayEkle(buAy, -n), V = hepsi('raporveri', m), simdi = z(ay), sonuc = raporHazirla({ marka: hepsi('marka', m)[0], ay, veri: V.find(v => v.ay === ay), gecmis: V.filter(v => v.ay < ay), icerikler: hepsi('icerik', m), teslimler: hepsi('teslim', m), etkinlikler: hepsi('etkinlik', m), donemler: hepsi('donem', m), oncekiRapor: hepsi('rapor', m).find(r => r.ay === ayEkle(ay, -1)), simdi }); delete sonuc.gorselGerek;
    const r = { id: m + ':' + ay, marka: m, ay, durum: 'taslak', duzen: {}, sonuc, olusturma: simdi, guncel: simdi, rv: 1, ...ek }; if (ek.sec) { delete r.sec; const K = sonuc.slaytlar.find(x => x.id === 'kapsam').icerikler; r.duzen = { ...r.duzen, secim: ek.sec.map(([n, neden]) => ({ id: K[n].id, neden })) }; } if (yayin) { r.yayin = yayinKopyasi(r, ayEkle(ay, 1) + '-04T08:30:00.000Z', hepsi('rapor', m).filter(x => x.durum === 'yayinda').map(x => x.ay)); r.durum = 'yayinda'; r.yayimlayan = 'Eslem'; } koy('rapor', r);
  };
  rapor('nova', 3, true); rapor('nova', 2, true, { sec: [[3, 'Işık tek pencereden geliyor; malzeme kendini anlatıyor.'], [6, 'Süreci göstermenin en sade hâli.'], [1, 'Bu seriyi sürdürmek istiyoruz.']], duzen: { yorum: { ozet: 'Malzeme içeriklerini ayın ilk yarısına topladık; soruların çoğu derz ve renk üzerineydi.' } } });
  rapor('nova', 1, false, { icNot: 'Yayımlamadan önce lansman tarihini müşteriyle teyit et.' }); rapor('kiyi', 1, false);
}
