// Kural tabanlı aylık okuma. Her cümle dayandığı sayıyı taşır; örnek azsa cümle kurulmaz; neden iddiası yoktur.
import { HESAP, ICERIK, ayEkle, aySonu, igKodu, istanbul } from './sema.js';

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DA = ['Ocakta', 'Şubatta', 'Martta', 'Nisanda', 'Mayısta', 'Haziranda', 'Temmuzda', 'Ağustosta', 'Eylülde', 'Ekimde', 'Kasımda', 'Aralıkta'];
const YA = ['ocağa', 'şubata', 'marta', 'nisana', 'mayısa', 'hazirana', 'temmuza', 'ağustosa', 'eylüle', 'ekime', 'kasıma', 'aralığa'];
const LA = ['ocakla', 'şubatla', 'martla', 'nisanla', 'mayısla', 'haziranla', 'temmuzla', 'ağustosla', 'eylülle', 'ekimle', 'kasımla', 'aralıkla'];
const no = ay => +ay.slice(5) - 1;
export const ayaDogru = ay => YA[no(ay)];
export const BICIM = { post: 'Tekli gönderi', carousel: 'Kaydırmalı gönderi', reel: 'Reels', story: 'Hikâye' };
const COK = { post: 'tekli gönderiler', carousel: 'kaydırmalı gönderiler', reel: 'reels videoları', story: 'hikâyeler' };
const bas = s => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

export const sayi = n => Math.round(n).toLocaleString('tr-TR');
export const kisa = n => n >= 1e6 ? (n / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' mn' : n >= 1e5 ? sayi(n / 1e3) + ' bin' : sayi(n);
export const yuzde = o => '%' + (Math.abs(o) < .1 && o !== 0 ? (o * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : sayi(o * 100));
export function medyan(l) { const d = l.filter(x => x != null).sort((a, b) => a - b), n = d.length; return n ? (d[(n - 1) >> 1] + d[n >> 1]) / 2 : null; }
/** Paydası sıfır ya da eksik olan değişim yoktur; %∞ ya da %0 yazılmaz. */
export const degisim = (yeni, eski) => yeni == null || !eski ? null : (yeni - eski) / eski;

const TOPLANIR = ['begeni', 'yorum', 'kaydetme', 'paylasim', 'etkilesim', 'goruntulenme'];
const al = (i, ad) => i.m?.[ad]?.[0] ?? null;
const akis = v => (v?.icerikler || []).filter(i => i.tip !== 'story');
/** Önceki üç ayın ortalaması; üçü de aynı yoldan ölçülmediyse yoktur. */
export function ucAyOrt(V, ay, ad, v) {
  const l = [1, 2, 3].map(n => hesapDegeri(V(ayEkle(ay, -n)), ad)); if (!v || l.some(x => !x || kiyas(v, x, ad).neden)) return null;
  return l.reduce((a, x) => a + x.d, 0) / 3;
}
/** Kaydetme + paylaşma, erişime oranla. Üçü de bilinmiyorsa oran yoktur. */
export const kpOran = i => { const e = al(i, 'erisim'), k = al(i, 'kaydetme'), p = al(i, 'paylasim'); return e && k != null && p != null ? (k + p) / e : null; };

/** Hesap değeri; yoksa toplanabilir metrikte içeriklerin toplamı (kaynağı öyle yazılır). Erişim tekildir, toplanmaz. */
export function hesapDegeri(v, ad) {
  if (!v) return null;
  if (ad === 'medErisim') { const l = akis(v).map(i => al(i, 'erisim')).filter(x => x != null); return l.length >= 3 ? { d: medyan(l), k: 'icerik', n: l.length } : null; }
  if (v.hesap?.[ad]) return v.hesap[ad];
  if (!TOPLANIR.includes(ad)) return null;
  const I = akis(v), l = I.map(i => al(i, ad)); return I.length && l.every(x => x != null) ? { d: l.reduce((a, b) => a + b, 0), k: 'icerik', n: I.length } : null;
}
const YENI_SAYIM = '2026-12-14';
/** İki ay aynı tanımla ölçülmediyse kıyas yapılmaz. */
export function kiyas(a, b, ad) {
  if (!a || !b) return { o: null };
  if ((a.k === 'icerik') !== (b.k === 'icerik')) return { o: null, neden: 'İki ay farklı yoldan ölçüldü' };
  if (ad === 'etkilesim' && a.k === 'meta' && b.k === 'meta' && (a.z >= YENI_SAYIM) !== (b.z >= YENI_SAYIM)) return { o: null, neden: 'Meta sayım yöntemini değiştirdi' };
  return { o: degisim(a.d, b.d) };
}

const sadelestir = s => String(s || '').toLocaleLowerCase('tr').replace(/https?:\S+|[#@]\S+/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const kelime = s => new Set(sadelestir(s).split(' ').filter(x => x.length > 2));
/** Instagram gönderisi ile hub içeriği: önce link, sonra yakın tarih + metin benzerliği, en son günün tek adayı. */
export function eslestir(medya, icerikler) {
  const bos = new Set(icerikler), E = new Map(), yaz = (m, i) => { E.set(m.id, i); bos.delete(i); };
  for (const m of medya) { const k = igKodu(m.url), i = k && icerikler.find(x => igKodu(x.yayinUrl) === k); if (i && bos.has(i)) yaz(m, i); }
  const fark = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5, aday = [];
  for (const m of medya) if (!E.has(m.id)) for (const i of bos) {
    if (!i.tarih || fark(m.tarih, i.tarih) > 4 || igKodu(i.yayinUrl)) continue;
    const a = kelime(m.metin), p = b => { const k = kelime(b); return k.size ? [...k].filter(x => a.has(x)).length / k.size : 0; }, puan = Math.max(p(i.baslik), p(String(i.metin || '').slice(0, 200)));
    if (puan >= .6) aday.push([puan - fark(m.tarih, i.tarih) / 100, m, i]);
  }
  for (const [, m, i] of aday.sort((a, b) => b[0] - a[0])) if (!E.has(m.id) && bos.has(i)) yaz(m, i);
  for (const m of medya) if (!E.has(m.id)) {
    const l = [...bos].filter(i => i.tarih === m.tarih && i.tip === m.tip && !igKodu(i.yayinUrl)), k = medya.filter(x => !E.has(x.id) && x.tarih === m.tarih && x.tip === m.tip);
    if (l.length === 1 && k.length === 1) yaz(m, l[0]);
  }
  return E;
}

const VARSAYILAN = ['erisim', 'goruntulenme', 'etkilesim', 'takipci', 'medErisim', 'kaydetme', 'paylasim', 'begeni', 'yorum'];
export const metrikAdi = ad => ad === 'medErisim' ? 'İçerik başına erişim' : HESAP[ad]?.ad || ad;
const grupla = (l, f) => { const g = new Map(); for (const x of l) { const k = f(x); if (k != null) g.set(k, [...(g.get(k) || []), x]); } return g; };

/**
 * @param g {marka, ay, veri, gecmis:[raporveri], icerikler, teslimler, etkinlikler, donemler, simdi}
 * @returns {slaytlar, tablo, uyarilar, kismi} ; uyarilar yalnız ekip içindir.
 */
export function raporHazirla({ marka, ay, veri, gecmis = [], icerikler = [], teslimler = [], etkinlikler = [], donemler = [], simdi }) {
  const ayar = marka.raporAyar || {}, kismi = istanbul(simdi).ay <= ay, A = new Map(gecmis.map(v => [v.ay, v])); A.set(ay, veri);
  const V = a => A.get(a), onceki = V(ayEkle(ay, -1)), gecenYil = V(ayEkle(ay, -12)), uyarilar = [], S = [];
  const c = (id, metin, dayanak = '') => ({ id, metin, dayanak });
  const hub = icerikler.filter(i => i.ay === ay && i.durum !== 'taslak'), E = eslestir(akis(veri), icerikler.filter(i => i.tip !== 'story' && i.durum === 'yayinda'));
  const M = akis(veri).map(i => ({ ...i, hub: E.get(i.id), kp: kpOran(i) })), baslik = i => i.hub?.baslik || (i.metin.split('\n')[0].trim().replace(/^(.{52}\S*)\s.*$/, '$1…') || BICIM[i.tip]);
  // Ölçü: seçilen metrik içeriklerde yoksa var olan ilkine düşülür.
  const olcu = [ayar.hedef, 'erisim', 'goruntulenme', 'etkilesim', 'begeni'].find(k => k && k in ICERIK && M.filter(i => al(i, k) != null).length >= Math.min(3, M.length || 1)) || 'erisim', olcuAd = ICERIK[olcu].toLocaleLowerCase('tr');
  const deger = i => al(i, olcu), olculen = M.filter(i => deger(i) != null), med = medyan(olculen.map(deger));

  S.push({ id: 'kapak', marka: marka.ad, ay, hesap: marka.hesap || null, kismi });

  /* ---- ayın özeti ---- */
  const secili = [...new Set([...(ayar.one || []), ...VARSAYILAN])].map(ad => ({ ad, v: hesapDegeri(veri, ad) })).filter(x => x.v).slice(0, 4);
  const sayilar = secili.map(({ ad, v }) => {
    const o = hesapDegeri(onceki, ad), k = kismi ? { o: null } : kiyas(v, o, ad);
    if (o && v.k !== o.k && k.o != null) uyarilar.push(`${metrikAdi(ad)} bu ay ${v.k}, geçen ay ${o.k} kaynağından. Tanımlar aynıysa kıyas geçerlidir.`);
    return { ad, etiket: metrikAdi(ad), d: v.d, k: v.k, z: v.z || null, onceki: kismi ? null : o?.d ?? null, degisim: k.o, ort3: kismi ? null : ucAyOrt(V, ay, ad, v), not: k.neden || v.not || (v.k === 'icerik' ? (ad === 'medErisim' ? `${v.n} içeriğin medyanı` : `${v.n} içeriğin toplamı`) : null) };
  });
  const ozet = [], ana = [ayar.hedef, 'erisim', 'goruntulenme', 'etkilesim', 'medErisim'].filter(Boolean).map(ad => ({ ad, v: hesapDegeri(veri, ad) })).find(x => x.v) || secili.find(x => x.ad !== 'takipci') || secili[0];
  if (ana) {
    const { ad, v } = ana, a = metrikAdi(ad).toLocaleLowerCase('tr'), o = hesapDegeri(onceki, ad), k = kiyas(v, o, ad);
    const D = `${metrikAdi(ad)}: ${sayi(v.d)}${o ? `; önceki ay ${sayi(o.d)}` : ''}`;
    // Kesintisiz geriye giden aylar içinde en yüksek mi?
    let n = 0, ust = true; for (let i = 1; i < 12; i++) { const x = hesapDegeri(V(ayEkle(ay, -i)), ad); if (!x) break; n++; if (x.d >= v.d) { ust = false; break; } }
    if (kismi) ozet.push(c('ozet.ana', `${AYLAR[no(ay)]} sürüyor: ${a} şimdiye kadar ${sayi(v.d)}.`, `${istanbul(simdi).tarih.split('-').reverse().join('.')} itibarıyla. Ay bitmeden önceki ayla kıyaslanmaz.`));
    else if (k.o == null) ozet.push(c('ozet.ana', `${DA[no(ay)]} ${a} ${sayi(v.d)} oldu.${!onceki && !gecmis.some(x => x.ay < ay) ? ' Bu ilk raporumuz; kıyas gelecek ay başlıyor.' : ''}`, k.neden ? `${D}. ${k.neden}, bu yüzden oran verilmedi.` : D));
    else if (Math.abs(k.o) < .03) ozet.push(c('ozet.ana', `${DA[no(ay)]} ${a} ${LA[no(ayEkle(ay, -1))]} aynı seviyede kaldı: ${sayi(v.d)}.`, D));
    else ozet.push(c('ozet.ana', `${DA[no(ay)]} ${a} ${YA[no(ayEkle(ay, -1))]} göre ${yuzde(Math.abs(k.o))} ${k.o > 0 ? 'arttı' : 'azaldı'}${k.o > 0 && ust && n >= 3 ? ` ve son ${n + 1} ayın en yüksek değerine ulaştı` : ''}.`, D));
    const o3 = kismi || k.o == null ? null : ucAyOrt(V, ay, ad, v), f3 = degisim(v.d, o3);
    if (f3 != null) ozet.push(c('ozet.ort', Math.abs(f3) < .03 ? `Önceki üç ayın ortalamasıyla aynı seviyede.` : `Önceki üç ayın ortalamasından ${yuzde(Math.abs(f3))} ${f3 > 0 ? 'yüksek' : 'düşük'}.`, `Ortalama ${sayi(o3)}`));
    const hd = Number(ayar.hedefSayi); if (ad === ayar.hedef && hd > 0 && !kismi) ozet.push(c('ozet.hedef', v.d >= hd ? `Aylık ${a} hedefine ulaşıldı.` : `Aylık ${a} hedefinin ${yuzde(v.d / hd)} kadarına ulaşıldı.`, `Hedef ${sayi(hd)}, gerçekleşen ${sayi(v.d)}`));
    const gy = hesapDegeri(gecenYil, ad), kg = kiyas(v, gy, ad);
    if (!kismi && kg.o != null) ozet.push(c('ozet.yil', `Geçen yılın aynı ayına göre ${a} ${yuzde(Math.abs(kg.o))} ${kg.o >= 0 ? 'daha yüksek' : 'daha düşük'}.`, `${AYLAR[no(ay)]} ${ay.slice(0, 4) - 1}: ${sayi(gy.d)}`));
  }
  const T = hesapDegeri(veri, 'takipci'), T0 = hesapDegeri(onceki, 'takipci');
  if (T && T0 && !kismi) { const f = T.d - T0.d; ozet.push(c('ozet.takipci', f === 0 ? 'Takipçi sayısı değişmedi.' : `Takipçi sayısı ${sayi(Math.abs(f))} kişi ${f > 0 ? 'arttı' : 'azaldı'}.`, `${sayi(T0.d)} → ${sayi(T.d)}`)); }
  const dis = hesapDegeri(veri, 'disErisim'), er = hesapDegeri(veri, 'erisim');
  if (dis && er?.d && dis.d <= er.d) ozet.push(c('ozet.dis', `Erişilen hesapların ${yuzde(dis.d / er.d)} kadarı sizi takip etmiyor.`, `${sayi(dis.d)} / ${sayi(er.d)} hesap`));
  if (sayilar.length) S.push({ id: 'ozet', cumleler: ozet, sayilar, not: ayar.reklam === 'var' ? 'Bu ay reklam verilen içerikler var; sayılar reklamla gelen sonuçları da içerebilir.' : null });

  /* ---- eğilim: son 12 aya kadar, eksik ay boşluk olarak kalır ---- */
  const seri = ad => { const L = []; for (let i = 11; i >= 0; i--) { const a = ayEkle(ay, -i), v = hesapDegeri(V(a), ad); L.push({ ay: a, d: v?.d ?? null, kismi: a === ay && kismi }); } while (L.length && L[0].d == null) L.shift(); return L; };
  const egAd = ana?.ad, sa = egAd ? seri(egAd) : [], st = seri('takipci'), dolu = l => l.filter(x => x.d != null).length;
  if (dolu(sa) >= 3) {
    const kap = sa.filter(x => x.d != null && !x.kismi), ust = kap.reduce((a, b) => b.d > a.d ? b : a), C = [], son3 = kap.slice(-3), once3 = kap.slice(-6, -3);
    C.push(c('egilim.ust', `Bu dönemin en yüksek ${metrikAdi(egAd).toLocaleLowerCase('tr')} değeri ${AYLAR[no(ust.ay)].toLocaleLowerCase('tr')} ayında: ${sayi(ust.d)}.`, `${kap.length} ay karşılaştırıldı`));
    if (once3.length === 3) { const o = degisim(medyan(son3.map(x => x.d)), medyan(once3.map(x => x.d))); if (o != null) C.push(c('egilim.uc', Math.abs(o) < .03 ? 'Son üç ay, önceki üç ayla aynı seviyede.' : `Son üç ay, önceki üç aydan ${yuzde(Math.abs(o))} ${o > 0 ? 'yüksek' : 'düşük'}.`, `Üç aylık medyanlar: ${sayi(medyan(once3.map(x => x.d)))} → ${sayi(medyan(son3.map(x => x.d)))}`)); }
    const te = st.filter(x => x.d != null);
    if (te.length >= 3) C.push(c('egilim.takipci', `Takipçi sayısı bu dönemde ${sayi(te[0].d)} seviyesinden ${sayi(te.at(-1).d)} seviyesine ${te.at(-1).d >= te[0].d ? 'çıktı' : 'indi'}.`, `${AYLAR[no(te[0].ay)]} ${te[0].ay.slice(0, 4)} – ${AYLAR[no(te.at(-1).ay)]} ${te.at(-1).ay.slice(0, 4)}`));
    S.push({ id: 'egilim', seriler: [{ ad: egAd, etiket: metrikAdi(egAd), noktalar: sa }, ...(dolu(st) >= 3 ? [{ ad: 'takipci', etiket: 'Takipçi', cizgi: true, noktalar: st }] : [])], cumleler: C });
  }

  /* ---- grup karşılaştırması: 3'ten az içerikli grup iddiaya girmez ---- */
  const oneriler = [], ogren = [];
  const satirYap = (ad, l, ek = {}) => ({ ad, n: l.length, medyan: medyan(l.map(deger)), kp: l.filter(i => i.kp != null).length ? medyan(l.map(i => i.kp)) : null, az: l.filter(i => deger(i) != null).length < 3, ...ek });
  const karsilastir = (R, on, cogul, tekSoz) => {
    const Y = R.filter(r => !r.az && r.medyan != null).sort((a, b) => b.medyan - a.medyan), az = R.filter(r => r.az && r.n), C = [];
    const dis = az.length ? ` ${az.map(r => r.ad).join(', ')} üçten az içerik olduğu için kıyasa girmedi.` : '', D = Y.map(r => `${r.ad} ${r.n} içerik, medyan ${sayi(r.medyan)}`).join('; ') + '.' + dis;
    if (Y.length >= 2) {
      const [a, b] = Y, gizliUst = az.some(r => r.medyan > a.medyan);
      C.push(a.medyan >= b.medyan * 1.15 ? c(on + '.olcu', gizliUst ? `En az üç içeriği olan ${on === 'format' ? 'türler' : 'sütunlar'} içinde ${olcuAd} en yüksek ${cogul(a)}: ${sayi(a.medyan)}.` : `İçerik başına ${olcuAd} en çok ${cogul(a)} ${tekSoz}: ${sayi(a.medyan)}.`, D) : c(on + '.olcu', `İçerik başına ${olcuAd} açısından ${cogul(a)} ile ${cogul(b)} arasında belirgin fark yok.`, D));
      const K = Y.filter(r => r.kp != null).sort((x, y) => y.kp - x.kp);
      if (K.length >= 2 && K[0].kp >= K[1].kp * 1.15) { C.push(c(on + '.kp', `Kaydetme ve paylaşma oranında ${cogul(K[0])} önde: ${yuzde(K[0].kp)}.`, K.map(r => `${r.ad} ${yuzde(r.kp)}`).join('; ') + ' (erişime göre medyan)')); return { C, onde: a.medyan >= b.medyan * 1.15 ? a : null, kpOnde: K[0], ikinci: K[1] }; }
      return { C, onde: a.medyan >= b.medyan * 1.15 ? a : null };
    }
    if (Y[0]) C.push(c(on + '.az', `Bu ay ${on === 'format' ? 'türleri' : 'sütunları'} karşılaştıracak kadar içerik yok.`, 'Kıyas için iki grupta da en az üç içerik gerekir.'));
    else if (R.length) C.push(c(on + '.az', `Bu ay ${on === 'format' ? 'türleri' : 'sütunları'} karşılaştıracak kadar içerik yok.`, 'Her grupta üçten az içerik var.'));
    return { C };
  };

  const F = [...grupla(M, i => i.tip)].map(([t, l]) => satirYap(BICIM[t], l, { tip: t })).filter(r => r.medyan != null).sort((a, b) => b.medyan - a.medyan);
  if (F.length >= 2) {
    const { C, kpOnde, onde } = karsilastir(F, 'format', r => COK[r.tip], 'aldı');
    S.push({ id: 'format', olcu: ICERIK[olcu], satirlar: F, cumleler: C });
    const x = kpOnde || onde; if (x) oneriler.push([2, c('oneri.format', `Bir ${BICIM[x.tip].toLocaleLowerCase('tr')} daha deneyelim.`, kpOnde ? `Kaydetme ve paylaşma oranı en yüksek biçim: ${yuzde(kpOnde.kp)}` : `İçerik başına ${olcuAd}: ${sayi(x.medyan)}`)]);
  }

  /* ---- içerik sütunları: hub içerikleriyle eşleşenler ---- */
  const istenen = ayar.sutunlar?.length ? new Set(ayar.sutunlar) : null, P = M.filter(i => i.hub?.sutun && (!istenen || istenen.has(i.hub.sutun)));
  if (M.length && hub.length && E.size < M.length) uyarilar.push(`${M.length} gönderiden ${M.filter(i => i.hub).length} tanesi hub içeriğiyle eşleşti. Eşleşmeyenler sütun sayfasına girmez; içeriğe gönderi linkini ekleyince eşleşir.`);
  if (P.length >= 3) {
    const h = Object.fromEntries((marka.sutunlar || []).map(x => [x.ad, x.hedef])), R = [...grupla(P, i => i.hub.sutun)].map(([ad, l]) => satirYap(ad, l, { pay: l.length / P.length, hedef: h[ad] ? h[ad] / 100 : null }));
    if (P.length >= 6) for (const x of marka.sutunlar || []) if (x.hedef && !R.some(r => r.ad === x.ad) && (!istenen || istenen.has(x.ad))) R.push({ ad: x.ad, n: 0, medyan: null, kp: null, az: true, pay: 0, hedef: x.hedef / 100 });
    R.sort((a, b) => b.pay - a.pay);
    const { C } = karsilastir(R, 'sutun', r => `“${r.ad}”`, 'içeriklerinde');
    // Tek içerikle kapanabilecek fark sapma sayılmaz.
    const sap = R.filter(r => r.hedef && !istenen && Math.abs(r.pay - r.hedef) >= Math.max(.08, 1 / P.length)).sort((a, b) => (a.pay - a.hedef) - (b.pay - b.hedef));
    if (sap[0] && sap[0].pay < sap[0].hedef) {
      const r = sap[0]; C.push(c('sutun.pay', `“${r.ad}” içerikleri hedeflediğimiz payın altında kaldı.`, `Pay ${yuzde(r.pay)}, hedef ${yuzde(r.hedef)} (${P.length} içerikte ${r.n})`));
      oneriler.push([1, c('oneri.sutun', `“${r.ad}” sütununa en az ${Math.max(r.n + 1, Math.round(r.hedef * P.length))} içerik ayıralım.`, `Bu ay ${r.n} içerik; hedef pay ${yuzde(r.hedef)}`)]);
    }
    S.push({ id: 'sutun', olcu: ICERIK[olcu], satirlar: R, cumleler: C, not: P.length < M.length ? `${M.length} gönderinin ${P.length} tanesi bir sütunla eşleşti.` : null });
  }

  /* ---- kitle ---- */
  const kt = veri.kitle; if (kt && (kt.yas?.length || kt.sehir?.length)) {
    const p = l => { const t = l.reduce((a, x) => a + x.d, 0); return l.map(x => ({ ad: x.ad, d: x.d, pay: t ? x.d / t : 0 })); }, y = p(kt.yas || []), s = [...(kt.sehir || [])].sort((a, b) => b.d - a.d).slice(0, 5), C = [];
    if (y.length) { const b = [...y].sort((a, x) => x.pay - a.pay)[0]; C.push(c('kitle.yas', `En kalabalık yaş grubu ${b.ad}: takipçilerin ${yuzde(b.pay)} kadarı.`, 'Yaşı bilinen takipçiler içinde')); }
    if (s.length) C.push(c('kitle.sehir', `Takipçilerin en çok bulunduğu şehir ${s[0].ad}.`, `${sayi(s[0].d)} takipçi`));
    S.push({ id: 'kitle', yas: y, sehir: s, cumleler: C });
  }

  // Yeni yayımlanan içerik henüz birikmediği için zayıf sayılmaz.
  const okunan = i => (Date.parse(i.z || simdi) - Date.parse(i.tarih)) / 864e5 >= 7;
  /* ---- en iyi içerikler ve ortak yanları ---- */
  const gorsel = i => { if (i.gid) return { gid: i.gid }; const l = i.hub ? teslimler.filter(t => t.icerik === i.hub.id) : [], s = Math.max(0, ...l.map(t => t.surum || 1)), t = l.filter(t => (t.surum || 1) === s).sort((a, b) => (a.sira || 0) - (b.sira || 0))[0]; return t ? { url: t.url, kapak: t.kapak || null } : null; };
  const kart = i => ({ id: i.id, baslik: baslik(i), tarih: i.tarih, tip: i.tip, sutun: i.hub?.sutun || null, url: i.url, g: gorsel(i), m: Object.fromEntries(Object.entries(i.m).map(([k, v]) => [k, v[0]])), kp: i.kp });
  const sirali = [...olculen].sort((a, b) => deger(b) - deger(a)), nIyi = Math.min(5, Math.max(3, Math.floor(olculen.length / 3)));
  let iyi = [];
  if (olculen.length >= 3) {
    iyi = sirali.slice(0, nIyi); const C = [], ust = iyi[0];
    C.push(c('iyi.ilk', `Ayın en yüksek ${olcuAd} değeri: “${baslik(ust)}”.`, `${sayi(deger(ust))} ${olcuAd}${olculen.length >= 5 && med ? `; ayın medyanı ${sayi(med)}` : ''}`));
    // Ortak yan: öne çıkanlardaki pay, ayın genelindeki paydan belirgin yüksek olmalı.
    if (olculen.length >= 6) for (const [ad, f, soz] of [['tip', i => i.tip, x => COK[x]], ['sutun', i => i.hub?.sutun, x => `“${x}” içerikleri`]]) {
      const [k, l] = [...grupla(iyi, f)].sort((a, b) => b[1].length - a[1].length)[0] || []; if (!k) continue; const genel = olculen.filter(i => f(i) === k).length / olculen.length, pay = l.length / iyi.length;
      if (l.length >= 2 && pay >= 2 / 3 - 1e-9 && pay - genel >= .2) { C.push(c('iyi.ortak', `Öne çıkanların çoğu ${soz(k)}.`, `${iyi.length} içeriğin ${l.length} tanesi; ayın genelinde payı ${yuzde(genel)}`)); break; }
    }
    const son = olculen.length >= 6 && sirali.at(-1), zayif = son && okunan(son) && deger(son) < deger(ust) ? kart(son) : null;
    S.push({ id: 'iyiler', olcu, olcuAd: ICERIK[olcu], icerikler: iyi.map(kart), zayif, cumleler: C });
  }

  /* ---- ne öğrendik ---- */
  const kpL = M.filter(i => i.kp != null), kpMed = medyan(kpL.map(i => i.kp)), oL = akis(onceki).map(kpOran).filter(x => x != null);
  if (kpL.length >= 3) {
    const o = oL.length >= 3 && !kismi ? medyan(oL) : null, f = degisim(kpMed, o);
    ogren.push(c('ogren.kp', f == null ? `İçerikleri görenlerin ${yuzde(kpMed)} kadarı kaydetti ya da paylaştı.` : Math.abs(f) < .1 ? `Kaydetme ve paylaşma oranı geçen ayla aynı seviyede: ${yuzde(kpMed)}.` : `Kaydetme ve paylaşma oranı ${yuzde(o)} iken ${yuzde(kpMed)} oldu.`, `${kpL.length} içeriğin medyanı${f == null ? '' : `; önceki ay ${oL.length} içerik`}`));
    const e = [...kpL].sort((a, b) => b.kp - a.kp)[0];
    if (kpL.length >= 5 && kpMed && e.kp >= kpMed * 1.6 && al(e, 'kaydetme') + al(e, 'paylasim') >= 10) {
      ogren.push(c('ogren.kayit', `En çok kaydedilip paylaşılan konu: “${baslik(e)}”.`, `Oranı ${yuzde(e.kp)}, ayın medyanı ${yuzde(kpMed)}`));
      oneriler.push([0, c('oneri.devam', `“${baslik(e)}” konusuna bir devam içeriği hazırlayalım.`, `Kaydetme ve paylaşma oranı ${yuzde(e.kp)}, ayın medyanı ${yuzde(kpMed)}`)]);
    }
  }
  if (olculen.length >= 5 && med) {
    const z = sirali.filter(i => okunan(i) && deger(i) < med * .6).slice(-2).reverse();
    if (z.length) ogren.push(c('ogren.zayif', `Beklediğimizin altında kalan: ${z.map(i => `“${baslik(i)}”`).join(' ve ')}.`, `${z.map(i => sayi(deger(i))).join(' ve ')} ${olcuAd}; ayın medyanı ${sayi(med)}`));
  }
  // Gün ve saat: üç aylık örnek, grup başına en az 4 içerik.
  const gunC = [];
  const uc = [0, -1, -2].flatMap(n => akis(V(ayEkle(ay, n)))).filter(i => al(i, olcu) != null);
  if (uc.length >= 12) for (const [f, ad] of [[i => [0, 6].includes(new Date(i.tarih).getUTCDay()) ? 'Hafta sonu' : 'Hafta içi', 'gün'], [i => !i.saat ? null : i.saat < '12:00' ? 'Öğleden önce' : i.saat < '17:00' ? 'Öğleden sonra' : 'Akşam', 'saat']]) {
    const G = [...grupla(uc, f)].filter(([, l]) => l.length >= 4).map(([k, l]) => ({ k, n: l.length, m: medyan(l.map(i => al(i, olcu))) })).sort((a, b) => b.m - a.m);
    if (G.length >= 2 && G[0].m >= G[1].m * 1.25) {
      gunC.push(c('gun.' + ad, `${G[0].k} yayımlanan içeriklerin medyan ${olcuAd} değeri daha yüksek.`, G.map(g => `${g.k}: ${g.n} içerik, ${sayi(g.m)}`).join('; ') + '. Son üç ay; neden değil, gözlem.'));
      oneriler.push([4, c('oneri.zaman', `${G[0].k} yayınlarını gelecek ay da deneyip farkı izleyelim.`, `Son üç ayda medyan ${sayi(G[0].m)}, ${G[1].k.toLocaleLowerCase('tr')} ${sayi(G[1].m)}`)]); break;
    }
  }
  if (uc.length >= 12) {
    const G = grupla(uc, i => (new Date(i.tarih).getUTCDay() + 6) % 7), R = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'].map((ad, n) => ({ ad, n: G.get(n)?.length || 0, medyan: medyan((G.get(n) || []).map(i => al(i, olcu))), az: (G.get(n)?.length || 0) < 3 }));
    if (!gunC.length) gunC.push(c('gun.yok', 'Hafta içi ile hafta sonu, sabah ile akşam arasında belirgin bir fark yok.', `Son üç ay, ${uc.length} içerik`));
    if (R.filter(r => !r.az).length >= 2) S.push({ id: 'gun', olcu: ICERIK[olcu], satirlar: R, cumleler: gunC, not: `Son üç ayın ${uc.length} içeriği. Üçten az içerik olan günler soluk.` });
  }
  const hik = (veri.icerikler || []).filter(i => i.tip === 'story' && al(i, 'erisim') != null);
  if (hik.length >= 3) ogren.push(c('ogren.hikaye', `${hik.length} hikâyenin medyan erişimi ${sayi(medyan(hik.map(i => al(i, 'erisim'))))}.`, 'Günlük kayıttan; son saatler eksik olabilir'));
  if (ogren.length) S.push({ id: 'ogrendik', cumleler: ogren });

  /* ---- kapsam: hub'daki plan ve yayın ---- */
  const H = marka.aylikHedef || {}, yay = hub.filter(i => i.durum === 'yayinda'), igden = !yay.length && M.length > 0, say = t => igden ? (veri.icerikler || []).filter(i => i.tip === t).length : Math.max(yay.filter(i => i.tip === t).length, t === 'story' ? (veri.icerikler || []).filter(i => i.tip === t).length : 0);
  const hedefVar = Object.values(H).some(Boolean), K = Object.keys(BICIM).map(t => ({ tip: t, ad: BICIM[t], hedef: hedefVar ? H[t] || 0 : hub.filter(i => i.tip === t).length, yayin: say(t) })).filter(r => (r.hedef || r.yayin) && !(igden && r.tip === 'story' && !r.yayin));
  if (K.length && K.some(r => r.yayin)) {
    const h = K.reduce((a, r) => a + r.hedef, 0), y = K.reduce((a, r) => a + r.yayin, 0), eks = K.filter(r => r.yayin < r.hedef), C = [], D = igden ? 'Instagram verisinden sayıldı' : 'Hub’daki yayımlanmış içerikler';
    if (h) C.push(c('kapsam.toplam', kismi ? `Planlanan ${h} içerikten şimdiye kadar ${y} tanesi yayımlandı.` : y >= h && !eks.length ? `Planlanan ${h} içeriğin tamamı yayımlandı${y > h ? `, ${y - h} içerik de eklendi` : ''}.` : `Planlanan ${h} içeriğe karşılık ${y} içerik yayımlandı.`, D));
    if (eks.length && !kismi) { C.push(c('kapsam.eksik', `Eksik kalan: ${eks.map(r => `${r.hedef - r.yayin} ${r.ad.toLocaleLowerCase('tr')}`).join(', ')}.`, 'Aylık plana göre')); oneriler.push([3, c('oneri.kapsam', 'Eksik kalan içerikleri ayın ilk haftasında takvime yerleştirelim.', eks.map(r => `${r.ad}: ${r.yayin} / ${r.hedef}`).join('; '))]); }
    S.push({ id: 'kapsam', satirlar: K, hedef: h, yayin: y, cumleler: C });
  }

  /* ---- gelecek ay ---- */
  const g = ayEkle(ay, 1), tk = etkinlikler.filter(e => e.tarih && e.tarih <= aySonu(g) && (e.bitis || e.tarih) >= g + '-01').sort((a, b) => a.tarih.localeCompare(b.tarih)).slice(0, 6).map(({ tarih, bitis, ad, yer }) => ({ tarih, bitis: bitis || null, ad, yer: yer || null })), odak = donemler.find(d => d.ay === g)?.odak || null;
  const one = oneriler.sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
  if (one.length || tk.length || odak) S.push({ id: 'gelecek', ay: g, cumleler: one, takvim: tk, odak });

  if (kismi) uyarilar.push('Ay henüz bitmedi. Sayılar ay kapanınca yeniden alınmalı.');
  if (!hesapDegeri(veri, 'erisim')) uyarilar.push('Hesap erişimi yok. Erişim tekil olduğu için içeriklerden toplanamaz; elle girebilirsiniz.');
  uyarilar.push(...(veri.uyarilar || []));
  const AD = ['erisim', 'goruntulenme', 'etkilesim', 'takipci', 'begeni', 'yorum', 'kaydetme', 'paylasim'], aylar = [];
  for (let i = 11; i >= 0; i--) { const a = ayEkle(ay, -i); if (V(a)) aylar.push({ ay: a, ...Object.fromEntries(AD.map(k => [k, hesapDegeri(V(a), k)?.d ?? null])) }); }
  return { ay, uretim: simdi, kismi, slaytlar: S, uyarilar: [...new Set(uyarilar)], tablo: { aylar, icerikler: [...M].reverse().map(i => { const { g: _, ...k } = kart(i); return k; }) }, gorselGerek: iyi.map(i => i.id) };
}

/** Kuralların yazdığı ile ekibin düzenlemesi ayrı durur; yeniden hesaplama düzenlemeyi silmez. */
export function uygula(sonuc, duzen = {}, { gizliler = false } = {}) {
  const C = duzen.cumle || {}, G = duzen.gizli || {}, Y = duzen.yorum || {};
  const sira = duzen.sira || [], yer = (s, n) => s.id === 'kapak' ? -1 : sira.includes(s.id) ? sira.indexOf(s.id) : sira.length + n;
  const L = sonuc.slaytlar.map((s, n) => [yer(s, n), s]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return L.filter(s => gizliler || !G[s.id]).map(s => {
    const y = { ...s, ...(G[s.id] ? { gizli: true } : {}), ...(Y[s.id] ? { yorum: Y[s.id] } : {}), ...(duzen.baslik?.[s.id] ? { baslik: duzen.baslik[s.id] } : {}) };
    if (s.cumleler) y.cumleler = s.cumleler.map(x => { const d = C[x.id]; return d ? { ...x, metin: d.metin ?? x.metin, ...(d.gizli ? { gizli: true } : {}), ...(gizliler && d.metin != null ? { duzenli: true, ...(d.asil !== x.metin ? { yeni: x.metin } : {}) } : {}) } : x; }).filter(x => gizliler || !x.gizli);
    return y;
  });
}
/** Müşteriye giden donmuş kopya: iç uyarı, ham veri ve düzenleme kaydı taşımaz. */
export function yayinKopyasi(r, simdi) {
  const { ay, kismi, tablo } = r.sonuc;
  return { id: r.id, marka: r.marka, ay, durum: 'yayinda', kismi: !!kismi, surum: (r.yayin?.surum || 0) + 1, yayinTarihi: simdi, slaytlar: uygula(r.sonuc, r.duzen), tablo };
}
/** Yayımdan sonra değişen bir şey var mı? */
export const degistiMi = r => !!r.yayin && JSON.stringify([uygula(r.sonuc, r.duzen), r.sonuc.tablo]) !== JSON.stringify([r.yayin.slaytlar, r.yayin.tablo]);
