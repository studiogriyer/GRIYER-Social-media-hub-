// Kural tabanlı aylık okuma. Her cümle dayandığı sayıyı taşır; örnek azsa cümle kurulmaz; neden iddiası yoktur.
import { baglantiCoz } from '../baglanti.js';
import { EKSIK_AY, HESAP, ICERIK, REKLAM, ayEkle, aySonu, igKodu, istanbul, kesinlesir, yarimMi, yarimiAt } from './sema.js';

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DA = ['Ocakta', 'Şubatta', 'Martta', 'Nisanda', 'Mayısta', 'Haziranda', 'Temmuzda', 'Ağustosta', 'Eylülde', 'Ekimde', 'Kasımda', 'Aralıkta'];
const YA = ['ocağa', 'şubata', 'marta', 'nisana', 'mayısa', 'hazirana', 'temmuza', 'ağustosa', 'eylüle', 'ekime', 'kasıma', 'aralığa'];
const LA = ['ocakla', 'şubatla', 'martla', 'nisanla', 'mayısla', 'haziranla', 'temmuzla', 'ağustosla', 'eylülle', 'ekimle', 'kasımla', 'aralıkla'];
const no = ay => +ay.slice(5) - 1;
export const ayaDogru = ay => YA[no(ay)];
export const BICIM = { post: 'Tekli gönderi', carousel: 'Kaydırmalı gönderi', reel: 'Reels', story: 'Hikâye' };
const COK = { post: 'tekli gönderiler', carousel: 'kaydırmalı gönderiler', reel: 'reels videoları', story: 'hikâyeler' };
const TUR = t => BICIM[t].toLocaleLowerCase('tr');
const IN = { post: ['tekli gönderilerin', 'tekli gönderilerden'], carousel: ['kaydırmalı gönderilerin', 'kaydırmalı gönderilerden'], reel: ['reels videolarının', 'reels videolarından'], story: ['hikâyelerin', 'hikâyelerden'] };
const YI = { erisim: 'erişimi', goruntulenme: 'görüntülenmeyi', etkilesim: 'etkileşimi', begeni: 'beğeniyi' }, SI = { erisim: 'erişimi', goruntulenme: 'görüntülenmesi', etkilesim: 'etkileşimi', begeni: 'beğenisi' };
/** Instagram şehir adlarını Türkçe harfsiz verir. */
const SEHIR = Object.fromEntries('İstanbul İzmir Muğla Aydın Eskişehir Diyarbakır Balıkesir Tekirdağ Çanakkale Şanlıurfa Kütahya Elazığ Çorum Iğdır Nevşehir Niğde Kırklareli Muş Ağrı Uşak'.split(' ').map(x => [x.normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i'), x]));
/** "Tipik içerik": içerikler sıralandığında tam ortada kalan (ortanca). Çok yayılan tek bir içerik onu oynatmaz. */
const EN = { erisim: 'en çok kişiye ulaşan', goruntulenme: 'en çok görüntülenen', etkilesim: 'en çok etkileşim alan', begeni: 'en çok beğenilen' };
const SOZ = { erisim: 'hesaba ulaştık', goruntulenme: 'kez görüntülendi', etkilesim: 'etkileşim', kayit: 'kez kaydedildi ya da paylaşıldı', takipci: 'takipçi', medErisim: 'hesap, tipik içerik', begeni: 'beğeni', profil: 'profil ziyareti' };
/** Birim maliyet küçüktür: kuruş her zaman yazılır. */
export const para = (n, p = 'USD') => n.toLocaleString('tr-TR', { style: 'currency', currency: p, minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
const bas = s => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

export const sayi = n => Math.round(n).toLocaleString('tr-TR');
export const kisa = n => n >= 1e6 ? (n / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' mn' : n >= 1e5 ? sayi(n / 1e3) + ' bin' : sayi(n);
export const yuzde = o => '%' + (Math.abs(o) < .1 && o !== 0 ? (o * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : sayi(o * 100));
/** Yüzdeye okunuşuna uygun ek: %5,5’i, %46’sı. */
export const yuzdesi = o => { const y = yuzde(o), n = y.match(/(\d)(0?)$/), on = n[2] && n[1] !== '0'; return y + '’' + (/^%100$/.test(y) ? 'ü' : on ? { 1: 'u', 2: 'si', 3: 'u', 4: 'ı', 5: 'si', 6: 'ı', 7: 'i', 8: 'i', 9: 'ı' }[n[1]] : { 0: 'ı', 1: 'i', 2: 'si', 3: 'ü', 4: 'ü', 5: 'i', 6: 'sı', 7: 'si', 8: 'i', 9: 'u' }[y.at(-1)]); };
/** Yönelme hâli: %85’ine, %40’ına, %23’üne. */
const yuzdesine = o => { const y = yuzdesi(o); return y + (/[ıu]$/.test(y) ? 'na' : 'ne'); };
/** “A, B ve C” */
const vele = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ve ${l.at(-1)}`;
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
  if (!TOPLANIR.includes(ad) || v.yarim) return null;
  const I = akis(v), l = I.map(i => al(i, ad)); return I.length && l.every(x => x != null) ? { d: l.reduce((a, b) => a + b, 0), k: 'icerik', n: I.length } : null;
}
const GELDI = { meta: 'Instagram’dan', csv: 'CSV dosyasından', elle: 'elle girişten' };
/** Hesap ya da metin kuralı değişince artırılır: eski kuralla hazırlanmış taslak, ekip açınca yeniden hesaplanır. */
export const MOTOR = 3;
const YENI_SAYIM = '2026-12-14';
/** İki ay aynı tanımla ölçülmediyse kıyas yapılmaz. */
export function kiyas(a, b, ad) {
  if (!a || !b) return { o: null };
  if ([a, b].some(x => x.not?.startsWith(EKSIK_AY))) return { o: null, neden: 'Bir ayın ilk günleri eksik' };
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
 * @param g {marka, ay, veri, gecmis:[raporveri], icerikler, teslimler, etkinlikler, donemler, oncekiRapor?, simdi}
 * @returns {slaytlar, tablo, uyarilar, kismi} ; uyarilar yalnız ekip içindir.
 */
export function raporHazirla({ marka, ay, veri, gecmis = [], icerikler = [], teslimler = [], etkinlikler = [], donemler = [], oncekiRapor = null, simdi }) {
  const ayar = marka.raporAyar || {}, suruyor = istanbul(simdi).ay <= ay, yarim = !suruyor && yarimMi(veri, ay), kismi = suruyor || yarim, A = new Map(gecmis.map(v => [v.ay, yarimiAt(v)])); A.set(ay, veri);
  const V = a => A.get(a), onceki = V(ayEkle(ay, -1)), gecenYil = V(ayEkle(ay, -12)), uyarilar = [], S = [];
  const c = (id, metin, dayanak = '') => ({ id, metin, dayanak });
  const hub = icerikler.filter(i => i.ay === ay && i.durum !== 'taslak'), E = eslestir(akis(veri), icerikler.filter(i => i.tip !== 'story' && i.durum === 'yayinda'));
  const M = akis(veri).map(i => ({ ...i, hub: E.get(i.id), kp: kpOran(i) })), kes = s => String(s || '').split('\n')[0].trim().replace(/^(.{44}\S*)\s.*$/, '$1…'), baslik = i => kes(i.hub?.baslik) || kes(i.metin) || BICIM[i.tip];
  // Ölçü: seçilen metrik içeriklerde yoksa var olan ilkine düşülür.
  const olcu = [ayar.hedef, 'erisim', 'goruntulenme', 'etkilesim', 'begeni'].find(k => k && k in ICERIK && M.filter(i => al(i, k) != null).length >= Math.min(3, M.length || 1)) || 'erisim', olcuAd = ICERIK[olcu].toLocaleLowerCase('tr');
  const deger = i => al(i, olcu), olculen = M.filter(i => deger(i) != null), med = medyan(olculen.map(deger));

  S.push({ id: 'kapak', marka: marka.ad, ay, hesap: marka.hesap || null, kismi });

  // Reklamın getirdiği görüntülenme: toplamlar onu da içerir; payı büyükse başlıkta söylenir.
  const rk = hesapDegeri(veri, 'gorReklam')?.d, rt = hesapDegeri(veri, 'goruntulenme')?.d, reklamPay = rk && rt && rk <= rt ? rk / rt : 0, reklamSozu = reklamPay ? `Görüntülenmelerin ${yuzdesi(reklamPay)} reklamdan.` : '';
  if (reklamPay >= .05 && !veri.reklamlar?.length) uyarilar.push(`${reklamSozu} Harcamayı ve sonucu “Reklam” bölümünden ekleyin ya da Instagram’ı yeniden bağlarken reklam hesabını da seçin.`);

  /* ---- ayın özeti ---- */
  const secili = [...new Set([...(ayar.one || []), ...VARSAYILAN])].map(ad => ({ ad, v: hesapDegeri(veri, ad) })).filter(x => x.v).slice(0, 4);
  const sayilar = secili.map(({ ad, v }) => {
    const o = hesapDegeri(onceki, ad), k = kismi ? { o: null } : kiyas(v, o, ad);
    if (o && v.k !== o.k && k.o != null) uyarilar.push(`${metrikAdi(ad)} bu ay ${GELDI[v.k]}, geçen ay ${GELDI[o.k]} alındı. İkisi aynı şeyi sayıyorsa kıyas geçerlidir.`);
    return { ad, etiket: metrikAdi(ad), d: v.d, k: v.k, z: v.z || null, onceki: kismi ? null : o?.d ?? null, degisim: k.o, ort3: kismi ? null : ucAyOrt(V, ay, ad, v), not: k.neden || v.not || (v.k === 'icerik' ? (ad === 'medErisim' ? `${v.n} içerik üzerinden` : `${v.n} içeriğin toplamı`) : null) };
  });
  let one = null; const ozet = [], ana = [ayar.hedef, 'erisim', 'goruntulenme', 'etkilesim', 'medErisim'].filter(Boolean).map(ad => ({ ad, v: hesapDegeri(veri, ad) })).find(x => x.v) || secili.find(x => x.ad !== 'takipci') || secili[0];
  if (ana) {
    const { ad, v } = ana, a = metrikAdi(ad).toLocaleLowerCase('tr'), o = hesapDegeri(onceki, ad), k = kiyas(v, o, ad);
    const D = `${metrikAdi(ad)}: ${sayi(v.d)}${o ? `; önceki ay ${sayi(o.d)}` : ''}`;
    // Kesintisiz geriye giden aylar içinde en yüksek mi?
    const ilkAy = !onceki && !gecmis.some(x => x.ay < ay); let n = 0, ust = true; for (let i = 1; i < 12; i++) { const x = hesapDegeri(V(ayEkle(ay, -i)), ad); if (!x || kiyas(v, x, ad).neden) break; n++; if (x.d >= v.d) { ust = false; break; } }
    if (yarim) ozet.push(c('ozet.ana', `${AYLAR[no(ay)]} verisi henüz tamamlanmadı: ${a} okunabilen günlerde ${sayi(v.d)}.`, `${istanbul(v.z || simdi).tarih.split('-').reverse().join('.')} tarihine kadar okundu. Eksik ay önceki ayla kıyaslanmaz.`));
    else if (kismi) ozet.push(c('ozet.ana', `${AYLAR[no(ay)]} sürüyor: ${a} şimdiye kadar ${sayi(v.d)}.`, `${istanbul(simdi).tarih.split('-').reverse().join('.')} itibarıyla. Ay bitmeden önceki ayla kıyaslanmaz.`));
    else if (k.o == null) ozet.push(c('ozet.ana', ilkAy ? `Bu ilk raporumuz: ${DA[no(ay)].toLocaleLowerCase('tr')} ${a} ${sayi(v.d)}.` : `${DA[no(ay)]} ${a} ${sayi(v.d)} oldu.`, k.neden ? `${D}. ${k.neden}, bu yüzden oran verilmedi.` : ilkAy ? 'Kıyas gelecek ay bu sayılarla başlar.' : o ? D : 'Önceki ayın verisi yok; kıyas yapılmadı.'));
    else {
      // Başlık: ana ölçü az oynadıysa en belirgin değişim öne geçer; ters yöndeki değişim aynı cümlede söylenir.
      const soz = (x, tam) => `${metrikAdi(x.ad).toLocaleLowerCase('tr')} ${tam ? YA[no(ayEkle(ay, -1))] + ' göre ' : ''}${yuzde(Math.abs(x.o))} ${x.o > 0 ? 'arttı' : 'azaldı'}`, sabit = x => Math.abs(x.o) < .03;
      const ben = { ad, o: k.o, v, e: o }, L = ['erisim', 'goruntulenme', 'etkilesim'].filter(x => x !== ad).map(x => { const y = hesapDegeri(veri, x), e = hesapDegeri(onceki, x); return { ad: x, v: y, e, o: kiyas(y, e, x).o }; }).filter(x => x.o != null && x.e.d >= 30).sort((x, y) => Math.abs(y.o) - Math.abs(x.o));
      const bas1 = L[0] && Math.abs(k.o) < .1 && Math.abs(L[0].o) >= .1 && Math.abs(L[0].o) >= Math.abs(k.o) * 2 ? L[0] : ben, ters = L.find(x => x !== bas1 && (bas1.o > 0 ? x.o <= -.03 : x.o >= .1)), iki = bas1 === ben ? (sabit(ben) ? null : ters) : ben;
      one = bas1.ad;
      const D2 = [bas1, iki].filter(Boolean).map(x => `${metrikAdi(x.ad)}: ${sayi(x.v.d)}; önceki ay ${sayi(x.e.d)}`).join('. ');
      const metin = bas1 === ben && sabit(ben) ? `${DA[no(ay)]} ${a} ${LA[no(ayEkle(ay, -1))]} aynı seviyede kaldı: ${sayi(v.d)}`
        : `${DA[no(ay)]} ${soz(bas1, true)}${bas1 === ben && k.o > 0 && ust && n >= 3 ? ` ve son ${n + 1} ayın en yüksek değerine ulaştı` : ''}${iki ? '; ' + (sabit(iki) ? `${metrikAdi(iki.ad).toLocaleLowerCase('tr')} aynı seviyede kaldı` : soz(iki)) : ''}`;
      ozet.push(c('ozet.ana', metin + '.', D2));
    }
    const hd = Number(ayar.hedefSayi); if (ad === ayar.hedef && hd > 0 && !kismi) ozet.push(c('ozet.hedef', v.d >= hd ? `Aylık ${a} hedefine ulaşıldı.` : `Aylık ${a} hedefinin ${yuzdesine(Math.min(.99, v.d / hd))} ulaşıldı.`, `Hedef ${sayi(hd)}, gerçekleşen ${sayi(v.d)}`));
    const o3 = kismi || k.o == null ? null : ucAyOrt(V, ay, ad, v), f3 = degisim(v.d, o3);
    if (f3 != null) ozet.push(c('ozet.ort', `${metrikAdi(ad)} önceki üç ayın ortalaması${Math.abs(f3) < .03 ? 'yla aynı seviyede' : `ndan ${yuzde(Math.abs(f3))} ${f3 > 0 ? 'yüksek' : 'düşük'}`}.`, `Ortalama ${sayi(o3)}, bu ay ${sayi(v.d)}`));
    // Toplam değişirken tek tek içerikler ne yaptı? İçerik sayısı dayanakta durur; ikisi arasında neden kurulmaz.
    const me = hesapDegeri(veri, 'medErisim'), me0 = hesapDegeri(onceki, 'medErisim'), mk = kismi ? null : kiyas(me, me0, 'medErisim').o, gA = ayEkle(ay, -1);
    if (mk != null && !secili.some(x => x.ad === 'medErisim')) ozet.push(c('ozet.icerik', Math.abs(mk) < .03 ? `Tipik bir içeriğin erişimi ${LA[no(gA)]} aynı seviyede.` : `Tipik bir içeriğin erişimi ${YA[no(gA)]} göre ${yuzde(Math.abs(mk))} ${mk > 0 ? 'arttı' : 'azaldı'}.`, `Bu ay ${sayi(me.d)} (${me.n} içerik), ${DA[no(gA)].toLocaleLowerCase('tr')} ${sayi(me0.d)} (${me0.n} içerik)`));
    const gy = hesapDegeri(gecenYil, ad), kg = kiyas(v, gy, ad);
    if (!kismi && kg.o != null) ozet.push(c('ozet.yil', Math.abs(kg.o) < .03 ? `${metrikAdi(ad)} geçen yılın aynı ayıyla aynı seviyede.` : `Geçen yılın aynı ayına göre ${a} ${yuzde(Math.abs(kg.o))} ${kg.o > 0 ? 'daha yüksek' : 'daha düşük'}.`, `${AYLAR[no(ay)]} ${ay.slice(0, 4) - 1}: ${sayi(gy.d)}`));
  }
  const T = hesapDegeri(veri, 'takipci'), T0 = hesapDegeri(onceki, 'takipci');
  if (T && T0 && !kismi) { const f = T.d - T0.d; ozet.push(c('ozet.takipci', f === 0 ? 'Takipçi sayısı değişmedi.' : `Takipçi sayısı ${sayi(Math.abs(f))} kişi ${f > 0 ? 'arttı' : 'azaldı'}.`, `${sayi(T0.d)} → ${sayi(T.d)}`)); }
  const dis = hesapDegeri(veri, 'disErisim'), er = hesapDegeri(veri, 'erisim');
  const etk = hesapDegeri(veri, 'etkilesen'); if (etk && er?.d && etk.d <= er.d) ozet.push(c('ozet.etkilesen', `Erişilen hesapların ${yuzdesi(etk.d / er.d)} bir içerikle etkileşime geçti.`, `${sayi(etk.d)} / ${sayi(er.d)} hesap`));
  if (dis && er?.d && dis.d <= er.d) ozet.push(c('ozet.dis', `Erişilen hesapların ${yuzdesi(dis.d / er.d)} sizi takip etmiyor.`, `${sayi(dis.d)} / ${sayi(er.d)} hesap`));
  /* Slaytta görünen kısa hâl: üç sayı ve yalnız onlardan yazılan tek başlık. Uzun cümleler kısa özet mesajında ve ekipte kalır. */
  const topKayit = v => { const k = hesapDegeri(v, 'kaydetme'), p = hesapDegeri(v, 'paylasim'); return k && p ? { d: k.d + p.d, k: k.k === p.k ? k.k : 'karisik', z: k.z, ...(k.not || p.not ? { not: k.not || p.not } : {}) } : null; };
  const degerli = [ana?.ad !== 'takipci' && ana?.ad, 'kayit', 'takipci', 'erisim', 'goruntulenme', 'etkilesim', 'profil'].filter((x, n, l) => x && l.indexOf(x) === n).map(ad => {
    const v = ad === 'kayit' ? topKayit(veri) : hesapDegeri(veri, ad), e = ad === 'kayit' ? topKayit(onceki) : hesapDegeri(onceki, ad); if (!v || (ad === 'kayit' && !v.d)) return null;
    return { ad, soz: SOZ[ad], d: v.d, ...(kismi || !e ? {} : ad === 'takipci' ? { fark: v.d - e.d } : (k => k.neden || v.k === 'karisik' || v.k !== e.k ? {} : { o: k.o, once: e.d })(kiyas(v, e, ad))), ...(v.not ? { not: v.not } : {}) };
  }).filter(Boolean).slice(0, 3);
  if (ozet[0]?.id === 'ozet.ana' && !kismi && degerli.length) {
    const AD = { ...Object.fromEntries(['erisim', 'goruntulenme', 'etkilesim'].map(k => [k, metrikAdi(k)])), kayit: 'Kaydetme ve paylaşma' }, D = degerli.filter(x => x.o != null && AD[x.ad] && x.once >= 30), b = D.find(x => x.ad === ana.ad), en = [...D].sort((x, y) => Math.abs(y.o) - Math.abs(x.o))[0], x1 = b && (Math.abs(b.o) >= .1 || en === b || Math.abs(en.o) < .1 || Math.abs(en.o) < Math.abs(b.o) * 2) ? b : en;
    const soz = (x, k) => `${k ? AD[x.ad].toLocaleLowerCase('tr') : AD[x.ad]} ${Math.abs(x.o) < .03 ? 'aynı seviyede' : `${yuzde(Math.abs(x.o))} ${x.o > 0 ? 'arttı' : 'azaldı'}`}`, ters = x1 && D.find(x => x !== x1 && (x1.o > 0 ? x.o <= -.03 : x.o >= .1)), rekor = x1 === b && b?.o > 0 && ozet[0].metin.match(/son (\d+) ayın en yüksek/);
    ozet[0].oz = !x1 ? (!onceki && !gecmis.some(x => x.ay < ay) ? 'İlk raporumuz.' : `${reklamPay >= .5 && degerli[0].ad === 'erisim' ? 'Reklamla birlikte ' : ''}${sayi(degerli[0].d)} ${SOZ[degerli[0].ad]}.`) : ters ? `${soz(x1)}, ${soz(ters, 1)}.` : rekor ? `Son ${rekor[1]} ayın en yüksek ${SI[b.ad]}.` : `${soz(x1)}.`;
  }
  const kaydi = (ay2 => { const L = []; if (ana) { for (let i = 11; i >= 0; i--) { const v = hesapDegeri(V(ayEkle(ay2, -i)), ana.ad); L.push({ ay: ayEkle(ay2, -i), d: v?.d ?? null, kismi: i === 0 && kismi }); } while (L.length && L[0].d == null) L.shift(); } return L; })(ay);
  if (sayilar.length) S.push({ id: 'ozet', y: 2, uc: degerli, ...(kaydi.filter(x => x.d != null).length >= 3 ? { egri: { ad: ana.ad, etiket: metrikAdi(ana.ad), cizgi: ana.ad === 'takipci', noktalar: kaydi } } : {}), one: sayilar.some(x => x.ad === one) ? one : sayilar[0].ad, cumleler: ozet, sayilar, not: reklamPay >= .05 ? `Toplamlar reklamı da içerir. ${reklamSozu}` : ayar.reklam === 'var' || veri.reklamlar?.length ? 'Toplamlar reklamla gelenleri de içerebilir.' : null });

  /* ---- görmekten harekete: hesapların kaçı bir adım attı ---- */
  const hd2 = ad => hesapDegeri(veri, ad)?.d ?? null, pr = hd2('profil'), lt = hd2('linkTik'), es = hd2('etkilesen'), gr = hd2('goruntulenme');
  if (er?.d && (pr || es)) {
    const adim = (ad, soz) => { const v = hesapDegeri(veri, ad), e = hesapDegeri(onceki, ad), e0 = hesapDegeri(onceki, 'erisim'); if (!v || v.d > er.d) return null; const eo = e && e0?.d && !kismi && !kiyas(v, e, ad).neden ? e.d / e0.d : null; return { ad, soz, d: v.d, oran: v.d / er.d, ...(eo != null && ad !== 'erisim' ? { once: eo } : {}) }; };
    const L = [adim('erisim', 'hesap içerikleri gördü'), !pr && adim('etkilesen', 'hesap etkileşime geçti'), adim('profil', 'kez profile bakıldı'), adim('linkTik', 'kez linke tıklandı')].filter(Boolean), yuz = x => (x * 100).toLocaleString('tr-TR', { maximumFractionDigits: x < .01 ? 1 : 0 });
    if (L.length >= 2) S.push({ id: 'yol', y: 2, adimlar: L, ...(gr ? { siklik: gr / er.d } : {}), cumleler: [c('yol.ana', pr && pr <= er.d ? `Gören her 100 hesaba ${yuz(pr / er.d)} profil ziyareti düştü.` : `Gören her 100 hesaptan ${yuz(es / er.d)} tanesi etkileşime geçti.`, pr && lt && lt <= pr ? lt / pr < .01 ? `${sayi(pr)} profil ziyaretinden ${sayi(lt)} link tıklaması geldi.` : `Profil ziyaretlerinin ${yuzdesi(lt / pr)} link tıklamasına döndü.` : '')] });
  }
  /* ---- görüntülenme kimden ve nereden geldi ---- */
  const dg = hd2('disGor'), TG = [['gorGonderi', 'Gönderiler'], ['gorReel', 'Reels'], ['gorHikaye', 'Hikâyeler'], ['gorReklam', 'Reklam']].map(([k, ad]) => ({ k, ad, d: hd2(k) })).filter(x => x.d), tg = TG.reduce((a, x) => a + x.d, 0);
  const kimde = gr && dg != null && dg <= gr ? { olcu: 'Görüntülenme', dis: dg / gr } : dis && er?.d && dis.d <= er.d ? { olcu: 'Erişim', dis: dis.d / er.d } : null;
  if (kimde || TG.length > 1) {
    const eg = kimde?.olcu === 'Görüntülenme' && !kismi ? (o => { const a = hesapDegeri(o, 'disGor'), b = hesapDegeri(o, 'goruntulenme'); return a && b?.d ? a.d / b.d : null; })(onceki) : null, t0 = [...TG].sort((a, b) => b.d - a.d)[0], KIM = kimde?.olcu === 'Erişim' ? 'Erişilen hesapların' : 'Görüntülenmelerin';
    S.push({ id: 'kaynak', y: 2, ...(kimde ? { kim: { ...kimde, ...(eg != null ? { once: eg } : {}) } } : {}), turler: TG.length > 1 ? TG.map(x => ({ ad: x.ad, d: x.d, pay: x.d / tg })) : [], cumleler: [...(reklamPay >= .5 ? [c('kaynak.reklam', reklamSozu, `Reklam dışında ${sayi(rt - rk)} görüntülenme.`)] : []), kimde ? c('kaynak.kim', kimde.dis >= .5 ? `${KIM} ${yuzdesi(kimde.dis)} sizi henüz takip etmeyenlerden.` : `${KIM} ${yuzdesi(1 - kimde.dis)} takipçilerinizden.`) : c('kaynak.tur', `Görüntülenmelerin ${yuzdesi(t0.d / tg)} ${{ gorGonderi: 'gönderilerden', gorReel: 'reels videolarından', gorHikaye: 'hikâyelerden', gorReklam: 'reklamdan' }[t0.k]}.`)] });
  }

  /* ---- eğilim: son 12 aya kadar, eksik ay boşluk olarak kalır ---- */
  const seri = ad => { const L = []; for (let i = 11; i >= 0; i--) { const a = ayEkle(ay, -i), v = hesapDegeri(V(a), ad); L.push({ ay: a, d: v?.d ?? null, kismi: a === ay && kismi }); } while (L.length && L[0].d == null) L.shift(); return L; };
  const egAd = ana?.ad, sa = egAd ? seri(egAd) : [], st = seri('takipci'), dolu = l => l.filter(x => x.d != null).length;
  if (dolu(sa) >= 3) {
    // Cümleler yalnız son ayla aynı tanımla ölçülen ayları karşılaştırır; üç aylık kıyas için altı ay da kesintisiz olmalı.
    const tam = sa.filter(x => !x.kismi), sonAy = tam.findLast(x => x.d != null), denk = x => x.d != null && !kiyas(hesapDegeri(V(sonAy.ay), egAd), hesapDegeri(V(x.ay), egAd), egAd).neden;
    const kap = tam.filter(denk), ust = kap.reduce((a, b) => b.d > a.d ? b : a), C = [], alti = tam.slice(-6), son3 = alti.slice(-3), once3 = alti.slice(0, -3);
    const ustC = c('egilim.ust', `En yüksek ${metrikAdi(egAd).toLocaleLowerCase('tr')} ${AYLAR[no(ust.ay)].toLocaleLowerCase('tr')} ayında: ${sayi(ust.d)}.`, `${kap.length} ay karşılaştırıldı`);
    if (alti.length === 6 && alti.every(denk)) { const or3 = l => l.reduce((t, x) => t + x.d, 0) / 3, o = degisim(or3(son3), or3(once3)); if (o != null) C.push(c('egilim.uc', Math.abs(o) < .03 ? `${metrikAdi(egAd)} son üç ayda önceki üç ayla aynı seviyede.` : `${metrikAdi(egAd)} son üç ayda önceki üç aya göre ${yuzde(Math.abs(o))} ${o > 0 ? 'arttı' : 'azaldı'}.`, `Üç aylık ortalama: ${sayi(or3(once3))} → ${sayi(or3(son3))}`)); }
    // Art arda aynı yöne giden aylar: düşüş de artış gibi açıkça yazılır.
    let sn = 0, yon = 0; for (let n = tam.length - 1; n > 0 && denk(tam[n]) && denk(tam[n - 1]); n--) { const o = degisim(tam[n].d, tam[n - 1].d), y = o == null || Math.abs(o) < .03 ? 0 : Math.sign(o); if (!y || (yon && y !== yon)) break; yon = y; sn++; }
    if (sn >= 2 && !C.some(x => x.id === 'egilim.uc' && (/arttı/.test(x.metin) ? yon > 0 : yon < 0))) C.push(c('egilim.seri', `${metrikAdi(egAd)} ${{ 2: 'iki', 3: 'üç', 4: 'dört' }[sn] || sn} aydır art arda ${yon > 0 ? 'artıyor' : 'azalıyor'}.`, tam.slice(-Math.min(4, sn + 1)).map((x, n) => `${n ? AYLAR[no(x.ay)].toLocaleLowerCase('tr') : AYLAR[no(x.ay)]} ${sayi(x.d)}`).join(', ')));
    const soylendi = C.length && ust.ay === ay && /en yüksek değerine/.test(ozet[0]?.metin);
    const duz = ust.d - Math.min(...kap.map(x => x.d)) < ust.d * .03; if (kap.length > 1 && !soylendi) C.push(duz ? c('egilim.ust', `${metrikAdi(egAd)} bu dönemde aynı seviyede.`, `${kap.length} ay karşılaştırıldı`) : ustC); const te = st.filter(x => x.d != null), tf = te.length ? te.at(-1).d - te[0].d : 0, DAN = te.length ? DA[no(te[0].ay)].toLocaleLowerCase('tr') + 'n' : '';
    if (te.length >= 3) C.push(c('egilim.takipci', te.at(-1).d === te[0].d ? `Takipçi sayısı ${DAN} bu yana değişmedi.` : Math.abs(tf) < te[0].d * .005 ? `Takipçi sayısı ${DAN} bu yana aynı seviyede.` : `Takipçi sayısı ${DAN} bu yana ${sayi(Math.abs(tf))} kişi ${tf > 0 ? 'arttı' : 'azaldı'}.`, `${sayi(te[0].d)} → ${sayi(te.at(-1).d)}`));
    S.push({ id: 'egilim', seriler: [{ ad: egAd, etiket: metrikAdi(egAd), noktalar: sa }, ...(egAd !== 'takipci' && dolu(st) >= 3 ? [{ ad: 'takipci', etiket: 'Takipçi', cizgi: true, noktalar: st }] : [])], cumleler: C });
  }

  /* ---- grup karşılaştırması: 3'ten az içerikli grup iddiaya girmez ---- */
  const oneriler = [], ogren = [];
  const satirYap = (ad, l, ek = {}) => ({ ad, n: l.length, medyan: medyan(l.map(deger)), kp: l.filter(i => i.kp != null).length ? medyan(l.map(i => i.kp)) : null, az: l.filter(i => deger(i) != null).length < 3, ...ek });
  const karsilastir = (R, on, cogul, ekli) => {
    const Y = R.filter(r => !r.az && r.medyan != null).sort((a, b) => b.medyan - a.medyan), az = R.filter(r => r.az && r.n), C = [];
    if (Y.length >= 2) {
      const [a, b] = Y, ustte = az.filter(r => r.medyan > a.medyan).sort((x, y) => y.medyan - x.medyan)[0], gizliUst = !!ustte;
      // Sayılar yandaki tabloda; burada yalnız tablodan okunmayan söylenir: kim kıyasa girmedi.
      const disi = az.filter(r => r !== ustte), D = disi.length ? `Üçten az içeriği olduğu için kıyasa girmeyen: ${vele(disi.map(r => on === 'format' ? r.ad : `“${r.ad}”`))}.` : '';
      C.push(a.medyan >= b.medyan * 1.15 ? c(on + '.olcu', gizliUst ? `${bas(ekli(a)[0])} ${SI[olcu]} ${ekli(b)[1]} yüksek.` : `İçerik başına en çok ${YI[olcu]} ${cogul(a)}${on === 'format' ? '' : ' içerikleri'} aldı: ${sayi(a.medyan)}.`, D) : c(on + '.olcu', `${bas(cogul(a))} ile ${cogul(b)} arasında içerik başına ${olcuAd} farkı belirgin değil.`, D));
      if (gizliUst) { const e = ustte; C.push(c(on + '.erken', `${on === 'format' ? e.ad : `“${e.ad}”`} daha yüksek görünüyor ama yalnız ${e.n} içerik var; sonuç çıkarmak için erken.`)); }
      const K = Y.filter(r => r.kp != null).sort((x, y) => y.kp - x.kp);
      if (K.length >= 2 && K[0].kp >= K[1].kp * 1.15) { C.push(c(on + '.kp', `Kaydetme ve paylaşma oranında ${cogul(K[0])} önde: ${yuzde(K[0].kp)}.`)); return { C, bulgu: true, onde: a.medyan >= b.medyan * 1.15 ? a : null, kpOnde: K[0] }; }
      return { C, bulgu: a.medyan >= b.medyan * 1.15 || gizliUst, onde: a.medyan >= b.medyan * 1.15 ? a : null };
    }
    if (Y[0]) C.push(c(on + '.az', `Bu ay ${on === 'format' ? 'türleri' : 'sütunları'} karşılaştıracak kadar içerik yok.`, 'Kıyas için iki grupta da en az üç içerik gerekir.'));
    else if (R.length) C.push(c(on + '.az', `Bu ay ${on === 'format' ? 'türleri' : 'sütunları'} karşılaştıracak kadar içerik yok.`, 'Her grupta üçten az içerik var.'));
    return { C };
  };

  const F = [...grupla(M, i => i.tip)].map(([t, l]) => satirYap(BICIM[t], l, { tip: t })).filter(r => r.medyan != null).sort((a, b) => b.medyan - a.medyan);
  if (F.length >= 2) {
    const { C, kpOnde, onde, bulgu } = karsilastir(F, 'format', r => COK[r.tip], r => IN[r.tip]);
    S.push({ id: 'format', olcu: ICERIK[olcu], satirlar: F, cumleler: C, ...(bulgu ? {} : { sakli: true }) });
    const x = kpOnde || onde; if (x) oneriler.push([2, c('oneri.format', `${BICIM[x.tip]} sayısını artıralım: bu ay ${x.n}, gelecek ay ${x.n + 1}.`, kpOnde ? `Kaydetme ve paylaşma oranı en yüksek tür: ${yuzde(kpOnde.kp)}` : `İçerik başına ${olcuAd}: ${sayi(x.medyan)}`), { kur: { tur: 'tip', hedef: { [x.tip]: x.n + 1 } }, plan: [{ baslik: BICIM[x.tip] + ', konu seçilecek', tip: x.tip }] }]);
  }

  /* ---- içerik sütunları: hub içerikleriyle eşleşenler ---- */
  const istenen = ayar.sutunlar?.length ? new Set(ayar.sutunlar) : null, P = M.filter(i => i.hub?.sutun && (!istenen || istenen.has(i.hub.sutun)));
  if (M.length && hub.length && E.size < M.length) uyarilar.push(`${M.length} gönderiden ${M.length - E.size} tanesinin takvimdeki karşılığı bulunamadı: ${M.filter(i => !i.hub).slice(0, 3).map(i => `“${baslik(i)}”`).join(', ')}${M.length - E.size > 3 ? ' ve diğerleri' : ''}. Bunlar “İçerik sütunları” slaydına girmez; eklemek için takvimdeki içeriğe gönderi linkini yazın.`);
  if (P.length >= 3) {
    const h = Object.fromEntries((marka.sutunlar || []).map(x => [x.ad, x.hedef])), R = [...grupla(P, i => i.hub.sutun)].map(([ad, l]) => satirYap(ad, l, { pay: l.length / P.length, hedef: h[ad] ? h[ad] / 100 : null }));
    if (P.length >= 6) for (const x of marka.sutunlar || []) if (x.hedef && !R.some(r => r.ad === x.ad) && (!istenen || istenen.has(x.ad))) R.push({ ad: x.ad, n: 0, medyan: null, kp: null, az: true, pay: 0, hedef: x.hedef / 100 });
    R.sort((a, b) => b.pay - a.pay);
    const { C, bulgu } = karsilastir(R, 'sutun', r => `“${r.ad}”`, r => [`“${r.ad}” içeriklerinin`, `“${r.ad}” içeriklerinden`]);
    // Tek içerikle kapanabilecek fark sapma sayılmaz.
    const sap = R.filter(r => r.hedef && !istenen && Math.abs(r.pay - r.hedef) >= Math.max(.08, 1 / P.length)).sort((a, b) => (a.pay - a.hedef) - (b.pay - b.hedef));
    if (sap[0] && sap[0].pay < sap[0].hedef) {
      const r = sap[0]; C.push(c('sutun.pay', `“${r.ad}” içerikleri hedeflediğimiz payın altında kaldı.`, `Pay ${yuzde(r.pay)}, hedef ${yuzde(r.hedef)} (${P.length} içerikte ${r.n})`));
      oneriler.push([1, c('oneri.sutun', `“${r.ad}” sütununa en az ${Math.max(r.n + 1, Math.round(r.hedef * P.length))} içerik ayıralım.`, `Bu ay ${r.n} içerik; hedef pay ${yuzde(r.hedef)}`), { kur: { tur: 'sutun', ad: r.ad, n: Math.max(r.n + 1, Math.round(r.hedef * P.length)) }, plan: Array.from({ length: Math.min(4, Math.max(r.n + 1, Math.round(r.hedef * P.length)) - r.n) }, () => ({ baslik: r.ad + ' içeriği, konu seçilecek', tip: 'post', sutun: r.ad })) }]);
    }
    S.push({ id: 'sutun', olcu: ICERIK[olcu], satirlar: R, cumleler: C, not: P.length < M.length ? `${M.length} gönderinin ${P.length} tanesi bir sütunla eşleşti.` : null, ...(bulgu || C.some(x => x.id === 'sutun.pay') ? {} : { sakli: true }) });
  }

  /* ---- kitle ---- */
  const kt = veri.kitle; if (kt && (kt.yas?.length || kt.sehir?.length)) {
    const p = l => { const t = l.reduce((a, x) => a + x.d, 0); return l.map(x => ({ ad: x.ad, d: x.d, pay: t ? x.d / t : 0 })); }, y = p(kt.yas || []), s = [...(kt.sehir || [])].sort((a, b) => b.d - a.d).slice(0, 5).map(x => ({ ...x, ad: SEHIR[x.ad] || x.ad })), C = [];
    if (y.length) { const b = [...y].sort((a, x) => x.pay - a.pay)[0]; C.push(c('kitle.yas', `Takipçilerin ${yuzdesi(b.pay)} ${/\+$/.test(b.ad) ? parseInt(b.ad) + ' yaş ve üzerinde' : b.ad.replace('-', '\u2060-\u2060') + ' yaşında'}.`, 'Yaşı bilinen takipçiler içinde en kalabalık grup')); }
    if (s.length) C.push(c('kitle.sehir', `En kalabalık şehir ${s[0].ad}.`, `${sayi(s[0].d)} takipçi`));
    S.push({ id: 'kitle', y: 2, yas: y, sehir: s, okundu: kt.z ? istanbul(kt.z).tarih : null, cumleler: C });
  }

  // Yeni yayımlanan içerik henüz birikmediği için zayıf sayılmaz.
  const okunan = i => (Date.parse(i.z || simdi) - Date.parse(i.tarih)) / 864e5 >= 7;
  /* ---- en iyi içerikler ve ortak yanları ---- */
  const gorsel = i => { if (i.gid) return { gid: i.gid }; const l = i.hub ? teslimler.filter(t => t.icerik === i.hub.id) : [], s = Math.max(0, ...l.map(t => t.surum || 1)), t = l.filter(t => (t.surum || 1) === s).sort((a, b) => (a.sira || 0) - (b.sira || 0))[0]; return t ? { url: t.url, kapak: t.kapak || (/vimeocdn/.test(t.onKapak || '') ? t.onKapak : null) } : null; };
  const hubGorseli = i => { const g = i && gorsel({ ...i, gid: null }); return !!g && !!(g.kapak || baglantiCoz(g.url)?.kucuk); };
  const kart = i => ({ id: i.id, baslik: baslik(i), tarih: i.tarih, tip: i.tip, sutun: i.hub?.sutun || null, url: i.url, g: gorsel(i), m: Object.fromEntries(Object.entries(i.m).map(([k, v]) => [k, v[0]])), kp: i.kp });
  const sirali = [...olculen].sort((a, b) => deger(b) - deger(a)), nIyi = Math.min(5, Math.max(3, Math.floor(olculen.length / 3)));
  let iyi = [];
  if (olculen.length >= 3) {
    iyi = sirali.slice(0, nIyi); const C = [], ust = iyi[0];
    C.push(c('iyi.ilk', `Ayın ${EN[olcu]} içeriği: “${baslik(ust)}”.`, `${sayi(deger(ust))} ${olcuAd}${olculen.length >= 5 && med ? `; ayın tipik içeriğinde ${sayi(med)} ${olcuAd}` : ''}`));
    // Ortak yan: öne çıkanlardaki pay, ayın genelindeki paydan belirgin yüksek olmalı.
    if (olculen.length >= 6) for (const [ad, f, soz] of [['tip', i => i.tip, TUR], ['sutun', i => i.hub?.sutun, x => `“${x}” sütunundan`]]) {
      const [k, l] = [...grupla(iyi, f)].sort((a, b) => b[1].length - a[1].length)[0] || []; if (!k) continue; const genel = olculen.filter(i => f(i) === k).length / olculen.length, pay = l.length / iyi.length;
      if (l.length >= 2 && pay >= 2 / 3 - 1e-9 && pay - genel >= .2) { C.push(c('iyi.ortak', `Öne çıkan ${iyi.length} içeriğin ${l.length === iyi.length ? 'hepsi' : l.length + ' tanesi'} ${soz(k)}.`, `Ayın genelinde payı ${yuzde(genel)}`)); break; }
    }
    // Tipik değerin belirgin altında kalan içerik “Ne öğrendik”te anılır; iki yerde yazılmaz.
    const son = olculen.length >= 6 && sirali.at(-1), zayif = son && okunan(son) && deger(son) < deger(ust) && !(med && deger(son) < med * .6) ? kart(son) : null;
    // Üç içerik, üç ayrı karşılık: ulaşma, saklanma, konuşulma. Aynı içerik ikisinde de öndeyse iki sözü birlikte taşır.
    const kay = i => { const k = al(i, 'kaydetme'), p = al(i, 'paylasim'); return k != null && p != null ? k + p : null; }, uc = [];
    for (const [ad, f, enAz, soz] of [[bas(EN[olcu]), deger, 1, olcu === 'erisim' ? 'hesap' : olcuAd], ['En çok kaydedilip paylaşılan', kay, 5, 'kaydetme ve paylaşma'], ['En çok konuşulan', i => al(i, 'yorum'), 3, 'yorum']]) {
      const e = M.filter(i => f(i) != null).sort((x, y) => f(y) - f(x))[0]; if (!e || f(e) < enAz) continue; const var_ = uc.find(x => x.id === e.id), s = { ad, d: f(e), soz }; if (var_) var_.neler.push(s); else uc.push({ id: e.id, neler: [s] });
    }
    for (const i of sirali) { if (uc.length >= 3) break; if (!uc.some(x => x.id === i.id)) uc.push({ id: i.id, neler: [{ ad: null, d: deger(i), soz: olcu === 'erisim' ? 'hesap' : olcuAd }] }); }
    iyi = [...new Set([...iyi, ...uc.map(x => M.find(i => i.id === x.id))])]; C[0].oz = 'En çok karşılık bulanlar';
    S.push({ id: 'iyiler', y: 2, uc, olcu, olcuAd: ICERIK[olcu], icerikler: iyi.map(kart), zayif, cumleler: C });
  }

  /* ---- gönderi gönderi: ayın bütün işleri aynı ölçüyle yan yana ---- */
  if (olculen.length >= 3) {
    const L = (M.length <= 12 ? M : M.filter(i => sirali.slice(0, 12).includes(i))).map(i => ({ id: i.id, d: deger(i), etk: olcu === 'etkilesim' ? null : al(i, 'etkilesim') })), u = sirali[0], f = med ? deger(u) / med - 1 : 0, u2 = degisim(deger(u), deger(sirali[1])), ne = f >= 1 ? `${(f + 1).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} katı` : `${yuzde(f)} üstünde`;
    const b = f < .15 ? `Gönderiler birbirine yakın: tipik ${olcuAd} ${sayi(med)}.` : u2 >= .15 ? `“${baslik(u)}” tipik gönderinin ${ne}.` : `En yüksek ${olcuAd} tipik gönderinin ${ne}.`;
    S.push({ id: 'gonderiler', y: 2, olcuAd: ICERIK[olcu], med, satirlar: L, dahasi: M.length - L.length, icerikler: L.map(x => { const { m: _, kp: __, ...y } = kart(M.find(i => i.id === x.id)); return y; }), cumleler: [c('gonderi.ana', b)] });
  }

  /* ---- tepkiler: beğeni kolaydır; kaydetme ve paylaşma işin değerini söyler ---- */
  const TP = ['begeni', 'kaydetme', 'paylasim', 'yorum'].map(k => ({ k, ad: ICERIK[k], d: hesapDegeri(veri, k)?.d })), tpT = TP.reduce((a, x) => a + (x.d || 0), 0);
  if (TP.every(x => x.d != null) && tpT >= 20) S.push({ id: 'tepki', y: 2, toplam: tpT, tepkiler: TP.map(x => ({ ...x, pay: x.d / tpT })), cumleler: [c('tepki.ana', `Tepkilerin ${yuzdesi((TP[1].d + TP[2].d) / tpT)} kaydetme ya da paylaşma.`)] });

  /* ---- en çok saklananlar: erişimden bağımsız, görenlere oranla ---- */
  const sk = M.filter(i => i.kp != null).sort((a, b) => b.kp - a.kp), skN = i => al(i, 'kaydetme') + al(i, 'paylasim');
  if (sk.length >= 3 && sk.reduce((a, i) => a + skN(i), 0) >= 10) S.push({ id: 'saklanan', y: 2, satirlar: sk.slice(0, 5).map(i => ({ id: i.id, oran: i.kp, d: skN(i) })), dahasi: Math.max(0, sk.length - 5), icerikler: sk.slice(0, 5).map(i => { const { m: _, kp: __, ...y } = kart(i); return y; }), cumleler: [c('saklanan.ana', degisim(sk[0].kp, sk[1].kp) >= .1 ? `Görenlerin en çok sakladığı iş: “${baslik(sk[0])}”.` : 'En çok saklanan işler birbirine yakın.')] });

  /* ---- reklam: harcanan para ve karşılığı; organik sayılarla toplanmaz ---- */
  const RL = (veri.reklamlar || []).filter(r => r.harcama > 0), pb = RL.length ? [...grupla(RL, r => r.para)].sort((a, b) => b[1].length - a[1].length)[0][0] : null, R1 = RL.filter(r => r.para === pb);
  if (R1.length) {
    const top = (L, f) => L.reduce((a, r) => a + (f(r) || 0), 0), birim = (L, k) => { const T = L.filter(r => r.m[k]), d = top(T, r => r.m[k]); return d ? { d, b: top(T, r => r.harcama) / d * (REKLAM[k].bin ? 1000 : 1) } : null; };
    const h = top(R1, r => r.harcama), RO = kismi ? [] : (onceki?.reklamlar || []).filter(r => r.para === pb && r.harcama > 0), son = Object.keys(REKLAM).map(k => { const x = birim(R1, k), e = birim(RO, k); return x && { k, d: x.d, birim: x.b, soz: REKLAM[k].soz, ad: REKLAM[k].birim, ...(e ? { once: e.b } : {}) }; }).filter(Boolean);
    // Başlıkta en değerli iki sonuç; sayfada en çok dört. Görüntülenme varken erişim yer tutmaz.
    const is = son.filter(x => !REKLAM[x.k].bin), one = (is.length ? is : son).slice(0, 2), goster = [...is.slice(0, 3), ...son.filter(x => x.k === 'goruntulenme' || (x.k === 'erisim' && !son.some(y => y.k === 'goruntulenme')))], but = top(R1, r => r.butce);
    const tek = R1.length === 1 ? R1[0] : null, ek = tek && ['takip', 'mesaj', 'profil', 'tik', 'goruntulenme'].find(k => tek.okumalar.filter(o => o.m[k] != null).length >= 3), hi = tek?.icerik && icerikler.find(i => i.id === tek.icerik), g = hi && gorsel({ hub: hi });
    S.push({ id: 'reklam', y: 2, para: pb, harcama: h, ...(but && R1.every(r => r.butce) ? { butce: but } : {}), bas: R1.map(r => r.bas).sort()[0], bit: R1.map(r => r.bit || r.bas).sort().at(-1), sonuclar: goster, ...(ek ? { okuma: { k: ek, ad: REKLAM[ek].ad, noktalar: tek.okumalar.filter(o => o.m[ek] != null).map(o => ({ tarih: o.tarih, d: o.m[ek] })) } } : {}), ...(g ? { icerikler: [{ id: 'hub-' + hi.id, baslik: kes(hi.baslik), tarih: hi.tarih || null, tip: hi.tip, g }] } : {}),
      satirlar: tek ? [] : R1.map(r => { const k = Object.keys(REKLAM).find(k => r.m[k]); return { ad: r.ad, bas: r.bas, bit: r.bit, harcama: r.harcama, ...(k ? { k, d: r.m[k], soz: REKLAM[k].soz, birimAd: REKLAM[k].birim, birim: r.harcama / r.m[k] * (REKLAM[k].bin ? 1000 : 1) } : {}) }; }).sort((a, b) => b.harcama - a.harcama).slice(0, 5), ...(R1.length > 5 ? { dahasi: R1.length } : {}),
      cumleler: [c('reklam.ana', one.length ? `${para(h, pb)} harcandı; ${vele(one.map(x => x.k === 'erisim' ? `${sayi(x.d)} hesaba ulaşıldı` : `${sayi(x.d)} ${x.soz}`))}${one[0].k === 'erisim' ? '' : ' geldi'}.` : `Reklama ${para(h, pb)} harcandı.`)] });
    if (R1.length < RL.length) uyarilar.push('Reklamlar farklı para birimlerinde girilmiş; slaytta yalnız en çok kullanılan birim toplanır.');
    const disi = R1.filter(r => r.bas > aySonu(ay)); if (disi.length) uyarilar.push(`${vele(disi.map(r => `“${r.ad}”`))} bu ay bittikten sonra başlamış. Slaytta kendi tarihiyle görünür.`);
  }

  /* ---- ne öğrendik ---- */
  const kpL = M.filter(i => i.kp != null), kpMed = medyan(kpL.map(i => i.kp)), oL = akis(onceki).map(kpOran).filter(x => x != null), anilan = new Map(), an = (x, i) => { anilan.set(i.id, kart(i)); return { ...x, ic: i.id }; };
  if (kpL.length >= 3) {
    const e = [...kpL].sort((a, b) => b.kp - a.kp)[0];
    if (kpL.length >= 5 && kpMed && e.kp >= kpMed * 1.6 && al(e, 'kaydetme') + al(e, 'paylasim') >= 10) {
      const D = `Kaydetme ve paylaşma oranı ${yuzde(e.kp)}; ayın tipik içeriğinde ${yuzde(kpMed)}`;
      ogren.push(an(c('ogren.kayit', `En çok kaydedilip paylaşılan konu: “${baslik(e)}”.`, D), e));
      oneriler.push([0, c('oneri.devam', `“${baslik(e)}” konusuna yeni bir ${TUR(e.tip)} ile devam edelim.`, D), { kur: { tur: 'konu', konu: baslik(e) }, plan: [{ baslik: baslik(e).slice(0, 160) + ': devamı', tip: e.tip, sutun: e.hub?.sutun || null }] }]);
    }
    const o = oL.length >= 3 && !kismi ? medyan(oL) : null, f = degisim(kpMed, o), yuz = (kpMed * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
    ogren.push(c('ogren.kp', f == null ? `Erişilen her 100 hesaba ${yuz} kaydetme ya da paylaşma düşüyor.` : Math.abs(f) < .1 ? `Kaydetme ve paylaşma oranı geçen ayla aynı seviyede: ${yuzde(kpMed)}.` : `Kaydetme ve paylaşma oranı geçen ay ${yuzde(o)}, bu ay ${yuzde(kpMed)}.`, `Tipik içeriğin oranı. Bu ay ${kpL.length} içerik${f == null ? '' : `, geçen ay ${oL.length} içerik`}`));
  }
  if (olculen.length >= 5 && med) {
    const z = sirali.filter(i => okunan(i) && deger(i) < med * .6).slice(-2).reverse();
    if (z.length) ogren.push(an(c('ogren.zayif', `${bas(SI[olcu])} en düşük kalan: ${z.map(i => `“${baslik(i)}”`).join(' ve ')}.`, `${z.map(i => sayi(deger(i))).join(' ve ')} ${olcuAd}; ayın tipik içeriği ${sayi(med)}`), z[0]));
  }
  // Gün ve saat: üç aylık örnek, grup başına en az 4 içerik.
  const gunC = [];
  const uc = [0, -1, -2].flatMap(n => akis(V(ayEkle(ay, n)))).filter(i => al(i, olcu) != null);
  if (uc.length >= 12) for (const [f, ad] of [[i => [0, 6].includes(new Date(i.tarih).getUTCDay()) ? 'Hafta sonu' : 'Hafta içi', 'gün'], [i => !i.saat ? null : i.saat < '12:00' ? 'Öğleden önce' : i.saat < '17:00' ? 'Öğleden sonra' : 'Akşam', 'saat']]) {
    const G = [...grupla(uc, f)].filter(([, l]) => l.length >= 4).map(([k, l]) => ({ k, n: l.length, m: medyan(l.map(i => al(i, olcu))) })).sort((a, b) => b.m - a.m);
    if (G.length >= 2 && G[0].m >= G[1].m * 1.25) {
      gunC.push(c('gun.' + ad, `${G[0].k} yayımlanan içeriklerde ${olcuAd} daha yüksek.`, G.map((g, n) => `${n ? g.k.toLocaleLowerCase('tr') : g.k} ${sayi(g.m)} (${g.n} içerik)`).join(', ') + '. Son üç ayın gözlemi; nedenini göstermez.'));
      oneriler.push([4, c('oneri.zaman', `Gelecek ay da ${G[0].k.toLocaleLowerCase('tr')} yayın yapıp farkı izleyelim.`, `Son üç ayın tipik içeriği: ${G[0].k.toLocaleLowerCase('tr')} ${sayi(G[0].m)}, ${G[1].k.toLocaleLowerCase('tr')} ${sayi(G[1].m)} ${olcuAd}`)]); break;
    }
  }
  if (uc.length >= 12) {
    const G = grupla(uc, i => (new Date(i.tarih).getUTCDay() + 6) % 7), R = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'].map((ad, n) => ({ ad, n: G.get(n)?.length || 0, medyan: medyan((G.get(n) || []).map(i => al(i, olcu))), az: (G.get(n)?.length || 0) < 3 }));
    const farkli = gunC.length > 0; if (!farkli) gunC.push(c('gun.yok', 'Hafta içi ile hafta sonu, sabah ile akşam arasında belirgin bir fark yok.', `Son üç ay, ${uc.length} içerik`));
    if (R.filter(r => !r.az).length >= 2) S.push({ id: 'gun', olcu: ICERIK[olcu], satirlar: R, cumleler: gunC, not: `Son üç ayın ${uc.length} içeriği. Üçten az içerik olan günler soluk.`, sakli: true });
    // Tek cümlelik gözlem ayrı slayt tutmaz; gün gün dökümü isteyen ekip slaydı açar.
    if (farkli) ogren.push(c('ogren.gun', gunC[0].metin, gunC[0].dayanak));
  }
  const hik = (veri.icerikler || []).filter(i => i.tip === 'story' && al(i, 'erisim') != null);
  if (hik.length >= 3 && ogren.length < 4) ogren.push(c('ogren.hikaye', `Tipik bir hikâye ${sayi(medyan(hik.map(i => al(i, 'erisim'))))} hesaba ulaştı.`, `${hik.length} hikâye. Günlük kayıttan; son saatler eksik olabilir`));

  /* ---- kapsam: hub'daki plan ve yayın ---- */
  const H = marka.aylikSayi ? {} : marka.aylikHedef || {}, yay = hub.filter(i => i.durum === 'yayinda'), igden = !yay.length && M.length > 0, say = t => igden ? (veri.icerikler || []).filter(i => i.tip === t).length : Math.max(yay.filter(i => i.tip === t).length, t === 'story' ? (veri.icerikler || []).filter(i => i.tip === t).length : 0);
  const hedefVar = Object.values(H).some(Boolean), K = Object.keys(BICIM).map(t => ({ tip: t, ad: BICIM[t], hedef: hedefVar ? H[t] || 0 : hub.filter(i => i.tip === t).length, yayin: say(t) })).filter(r => (r.hedef || r.yayin) && !(igden && r.tip === 'story' && !r.yayin));
  const sifir = !!veri.cekim?.bitti && !(veri.icerikler || []).length && !yay.length;
  // Ayın ızgarası: görseli olan en çok 15 gönderi, yayın sırasıyla. Öne çıkanlar mutlaka içindedir.
  const adayI = [...iyi, ...M.filter(i => !iyi.includes(i))].filter(i => i.gorsel || gorsel(i)).slice(0, 15), izgara = M.filter(i => adayI.includes(i));
  let kapsam = null;
  if ((K.length && K.some(r => r.yayin)) || sifir) {
    const h = K.reduce((a, r) => a + r.hedef, 0), y = K.reduce((a, r) => a + r.yayin, 0), eks = K.filter(r => r.yayin < r.hedef), faz = K.filter(r => r.hedef && r.yayin > r.hedef || (h && !r.hedef && r.yayin)), C = [], D = sifir || igden ? 'Instagram verisinden sayıldı' : 'Yayımlandı olarak işaretlenen içerikler sayıldı';
    const say2 = (l, f) => l.map(r => `${Math.abs(f(r))} ${TUR(r.tip)}`).join(', ').replace(/, ([^,]*)$/, ' ve $1'), eksS = say2(eks, r => r.hedef - r.yayin), fazS = say2(faz, r => r.yayin - r.hedef), tane = igden && !K.some(r => r.tip === 'story') ? 'gönderi' : 'içerik';
    if (sifir) C.push(c('kapsam.toplam', `${DA[no(ay)]} ${kismi ? 'şimdiye kadar ' : ''}içerik yayımlanmadı.`, h ? `Planda ${h} içerik vardı. ${D}` : D));
    else if (!h) C.push(c('kapsam.toplam', `${DA[no(ay)]} ${kismi ? 'şimdiye kadar ' : ''}${y} ${tane} yayımlandı.`, D));
    else if (kismi) C.push(c('kapsam.toplam', `${h} içerik planlandı, şimdiye kadar ${y} içerik yayımlandı.`, D));
    else if (!eks.length) C.push(c('kapsam.toplam', `${h === 1 ? 'Planlanan içerik' : `Planlanan ${h} içeriğin tamamı`} yayımlandı${y > h ? `, ${y - h} içerik de eklendi` : ''}.`, D));
    else {
      C.push(c('kapsam.toplam', y === h ? `Planlanan sayı tutuldu: ${h} içerik. Türlerin dağılımı değişti.` : `${h} içerik planlandı, ${y} içerik yayımlandı.`, D));
      C.push(c('kapsam.eksik', `Plana göre ${eksS} eksik${fazS ? `, ${fazS} fazla` : ''}.`));
    }
    if (eks.length && !kismi) oneriler.push([3, c('oneri.kapsam', sifir ? `Plandaki ${h} içeriği gelecek ayın takvimine yerleştirelim.` : `Eksik kalan ${eksS} için gelecek ayın planında yer açalım.`, eks.map(r => `${r.ad}: ${r.yayin} / ${r.hedef}`).join('; ')), { kur: { tur: 'tip', hedef: Object.fromEntries(eks.map(r => [r.tip, r.hedef])) }, plan: eks.flatMap(r => Array.from({ length: r.hedef - r.yayin }, () => ({ baslik: r.ad + ', konu seçilecek', tip: r.tip }))).slice(0, 12) }]);
    C[0].oz = sifir ? undefined : h > y ? `${h} içerikten ${y} tanesi yayımlandı.` : `${y} ${tane} yayımlandı.`; if (kismi || sifir) delete C[0].oz;
    // Sonuç, eğilimdeki yeri, sonra işin kendisi: yayımlananlar, öne çıkanlar, türler.
    kapsam = { id: 'kapsam', y: 2, satirlar: K, hedef: h, yayin: y, cumleler: C, ...(izgara.length ? { icerikler: izgara.map(i => { const { m: _, kp: __, ...x } = kart(i); return x; }), dahasi: M.length - izgara.length } : {}) };
    S.splice(1 + S.findIndex(s => s.id === (['egilim', 'ozet', 'kapak'].find(d => S.some(x => x.id === d)))), 0, kapsam);
    const iy = S.findIndex(s => s.id === 'iyiler'); if (iy > 0) S.splice(S.indexOf(kapsam) + 1, 0, ...S.splice(iy, 1));
  }

  // Stüdyonun seçimi sayıya bakmaz: ekip en çok üç içerik seçer ve nedenini yazar. Seçilene kadar slayt yoktur.
  if (izgara.length) S.push({ id: 'secim', cumleler: [] });

  /* ---- geçen ayın önerileri: yalnız müşterinin gördüğü (yayımlanmış) öneriler ---- */
  const once = !kismi && oncekiRapor?.durum === 'yayinda' && oncekiRapor.ay === ayEkle(ay, -1) ? (oncekiRapor.yayin?.slaytlar || []).find(s => s.id === 'gelecek')?.cumleler || [] : [], planli = oncekiRapor?.duzen?.plan || {}, takip = [];
  const sonucu = i => { const m = M.find(x => x.hub?.id === i.id); return m && deger(m) != null ? `“${baslik(m)}”: ${sayi(deger(m))} ${olcuAd}${med && olculen.length >= 5 ? `; ayın tipik içeriği ${sayi(med)}` : ''}` : `“${i.baslik}” yayımlandı`; };
  for (const x of once) {
    const bagli = (planli[x.id] || []).map(id => icerikler.find(i => i.id === id)).filter(Boolean), cikan = bagli.filter(i => i.durum === 'yayinda');
    if (bagli.length) { takip.push({ metin: x.metin, durum: cikan.length === bagli.length ? 'yapildi' : cikan.length ? 'kismen' : 'bekliyor', sonuc: cikan.length ? cikan.slice(0, 2).map(sonucu).join('. ') : 'Planda, henüz yayımlanmadı' }); continue; }
    const k = x.kur; if (!k || (!M.length && !yay.length)) continue;
    if (k.tur === 'konu') { const w = [...kelime(k.konu)], m = w.length ? M.find(i => { const s = kelime(baslik(i) + ' ' + i.metin); return w.every(y => s.has(y)); }) : null; if (m) takip.push({ metin: x.metin, durum: 'yapildi', sonuc: `“${baslik(m)}”: ${deger(m) == null ? 'yayımlandı' : `${sayi(deger(m))} ${olcuAd}`}${deger(m) != null && med && olculen.length >= 5 ? `; ayın tipik içeriği ${sayi(med)}` : ''}` }); }
    if (k.tur === 'tip') { const L = Object.entries(k.hedef).filter(([t]) => BICIM[t]), tam = L.filter(([t, n]) => say(t) >= n).length; if (L.length) takip.push({ metin: x.metin, durum: tam === L.length ? 'yapildi' : tam ? 'kismen' : 'yapilmadi', sonuc: L.map(([t, n]) => `${BICIM[t]}: hedef ${n}, yayımlanan ${say(t)}`).join('; ') }); }
    if (k.tur === 'sutun' && P.length) { const n = P.filter(i => i.hub.sutun === k.ad).length; takip.push({ metin: x.metin, durum: n >= k.n ? 'yapildi' : 'yapilmadi', sonuc: `“${k.ad}”: hedef ${k.n}, yayımlanan ${n}` }); }
  }
  if (takip.length) { const n = takip.filter(x => x.durum === 'yapildi').length; S.push({ id: 'takip', satirlar: takip, cumleler: [c('takip.ana', n === takip.length ? (n === 1 ? 'Geçen ayki önerimiz uygulandı.' : `Geçen ayki ${n} önerinin tamamı uygulandı.`) : n ? `Geçen ayki ${takip.length} önerinin ${n} tanesi uygulandı.` : takip.length === 1 ? 'Geçen ayki önerimiz bu ay uygulanamadı.' : `Geçen ayki ${takip.length} öneri bu ay tam uygulanamadı.`, once.length > takip.length ? `${once.length - takip.length} önerinin sonucu veriden okunamadı` : '')] }); }
  if (ogren.length) S.push({ id: 'ogrendik', cumleler: ogren, icerikler: [...anilan.values()] });

  /* ---- gelecek ay ---- */
  const g = ayEkle(ay, 1), tk = etkinlikler.filter(e => e.tarih && e.tarih <= aySonu(g) && (e.bitis || e.tarih) >= g + '-01').sort((a, b) => a.tarih.localeCompare(b.tarih)).slice(0, 6).map(({ tarih, bitis, ad, yer }) => ({ tarih, bitis: bitis || null, ad, yer: yer || null })), odak = donemler.find(d => d.ay === g)?.odak || null;
  // Önerinin önerdiği gün: gelecek ayın boş bir hafta içi günü.
  const doluGun = new Set(icerikler.filter(i => i.ay === g).map(i => i.tarih)); let sonGun = 6;
  const bosGun = () => { for (let n = sonGun; n <= 28; n++) { const t = `${g}-${String(n).padStart(2, '0')}`; if (![0, 6].includes(new Date(t).getUTCDay()) && !doluGun.has(t)) { doluGun.add(t); sonGun = n + 4; return t; } } return null; };
  // Tür önerisi eksik kalan türü zaten kapatıyorsa aynı şey ikinci kez önerilmez.
  const tipH = oneriler.find(x => x[1].id === 'oneri.format')?.[2].kur.hedef || {}, ks = oneriler.findIndex(x => x[1].id === 'oneri.kapsam'); if (ks >= 0 && Object.entries(oneriler[ks][2].kur.hedef).every(([t, n]) => tipH[t] >= n)) oneriler.splice(ks, 1);
  const oneri = oneriler.sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, x, e]) => ({ ...x, ...(e ? { kur: e.kur, plan: e.plan.map(p => ({ ...p, tarih: bosGun() })) } : {}) }));
  const OZ = { 'oneri.devam': k => `“${k.konu}” konusuna devam`, 'oneri.format': k => Object.entries(k.hedef).map(([t]) => `Bir ${TUR(t)} daha`)[0], 'oneri.sutun': k => `“${k.ad}” için en az ${k.n} içerik`, 'oneri.kapsam': () => 'Bu ay eksik kalanları tamamlamak', 'oneri.zaman': () => null };
  for (const x of oneri) { const z = x.kur && OZ[x.id]?.(x.kur); if (z) x.oz = z; }
  // Gelecek ayın müşteriye açılmış işleri: taslak burada görünmez.
  const gelen = icerikler.filter(i => i.ay === g && i.durum !== 'taslak' && i.tip !== 'story').sort((a, b) => (a.tarih || '9999').localeCompare(b.tarih || '9999')).map(i => ({ id: 'hub-' + i.id, baslik: kes(i.baslik), tarih: i.tarih || null, tip: i.tip, g: gorsel({ hub: i }) })).filter(i => i.g).slice(0, 4);
  // Öneri çıkmadıysa slayt saklı durur; ekip kendi önerisini yorum olarak yazınca açılır.
  const bosG = !(oneri.length || tk.length || odak || gelen.length); S.push({ id: 'gelecek', y: 2, ...(gelen.length ? { icerikler: gelen } : {}), ay: g, cumleler: oneri, takvim: tk, odak, ...(bosG ? { sakli: true } : {}) });
  if (bosG) uyarilar.push('Bu veriden öneri çıkmadı. “Gelecek ay” slaydına kendi önerinizi yazarsanız sunuma eklenir.');

  // Müşteri özeti, performans slaytlarını ve işleri görür; öteki çözümleme slaytları hazırdır ama ekip ekleyene kadar saklıdır.
  const SIRA = ['kapak', 'ozet', 'yol', 'kaynak', 'kitle', 'egilim', 'kapsam', 'iyiler', 'gonderiler', 'tepki', 'saklanan', 'secim', 'reklam', 'format', 'sutun', 'gun', 'takip', 'ogrendik', 'gelecek']; S.sort((a, b) => SIRA.indexOf(a.id) - SIRA.indexOf(b.id));
  for (const s of S) if (['egilim', 'format', 'sutun', 'gun', 'takip', 'ogrendik'].includes(s.id)) s.sakli = true;

  if (yarim) uyarilar.push(`Instagram verisi ${AYLAR[no(ay)].toLocaleLowerCase('tr')} ayı bitmeden alınmış; ay eksik. Yayımlamadan önce “Yeniden al” deyin.`);
  else if (!suruyor && veri.cekim && Date.parse(veri.cekim.basla) < kesinlesir(ay)) uyarilar.push('Instagram verisi ayın son günleri kesinleşmeden alınmış. Ayın 3’ünden sonra yeniden alın.');
  if (suruyor) uyarilar.push('Ay henüz bitmedi. Sayılar ay kapanınca yeniden alınmalı.');
  if (!hesapDegeri(veri, 'erisim')) uyarilar.push('Hesap erişimi yok. Aynı kişi birden çok içeriği görebildiği için gönderilerden toplanamaz; sayıyı elle girebilirsiniz.');
  uyarilar.push(...(veri.uyarilar || []));
  const AD = ['erisim', 'goruntulenme', 'etkilesim', 'takipci', 'begeni', 'yorum', 'kaydetme', 'paylasim'], aylar = [];
  for (let i = 11; i >= 0; i--) { const a = ayEkle(ay, -i); if (V(a)) aylar.push({ ay: a, ...Object.fromEntries(AD.map(k => [k, hesapDegeri(V(a), k)?.d ?? null])) }); }
  return { ay, uretim: simdi, motor: MOTOR, kismi, slaytlar: S, uyarilar: [...new Set(uyarilar)], tablo: { aylar, icerikler: [...M].reverse().map(i => { const { g: _, ...k } = kart(i); return k; }) }, gorselGerek: [...new Set([...iyi, ...sk.slice(0, 5), ...[...anilan.keys()].map(id => M.find(i => i.id === id)), ...izgara].filter(i => !i.gid && i.gorsel && !hubGorseli(i)).map(i => i.id))] };
}

/** Kuralların yazdığı ile ekibin düzenlemesi ayrı durur; yeniden hesaplama düzenlemeyi silmez. */
export function uygula(sonuc, duzen = {}, { gizliler = false } = {}) {
  const C = duzen.cumle || {}, G = duzen.gizli || {}, Y = duzen.yorum || {};
  const sira = duzen.sira || [], yer = (s, n) => s.id === 'kapak' ? -1 : sira.includes(s.id) ? sira.indexOf(s.id) : sira.length + n;
  const L = sonuc.slaytlar.map((s, n) => [yer(s, n), s]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  // Söyleyecek yeni sözü olmayan slayt saklı başlar; ekibin seçimi (true/false) her zaman üstündür.
  const kaynak = new Map(sonuc.slaytlar.filter(s => ['kapsam', 'iyiler'].includes(s.id)).flatMap(s => s.icerikler || []).map(i => [i.id, i])), secim = (duzen.secim || []).filter(x => kaynak.has(x.id)).map(x => { const { m, kp, ...i } = kaynak.get(x.id); return { ...i, neden: x.neden || '' }; });
  const kapali = s => G[s.id] ?? (s.id === 'secim' ? !secim.length : !!s.sakli && !Y[s.id]);
  return L.filter(s => gizliler || (!kapali(s) && (s.id !== 'secim' || secim.length))).map(({ sakli, ...s }) => {
    const y = { ...s, ...(kapali({ ...s, sakli }) ? { gizli: true, ...(G[s.id] == null ? { sakli: true } : {}) } : {}), ...(Y[s.id] ? { yorum: Y[s.id] } : {}), ...(duzen.baslik?.[s.id] ? { baslik: duzen.baslik[s.id] } : {}) };
    if (s.id === 'secim') y.icerikler = secim;
    if (s.cumleler) y.cumleler = s.cumleler.map(x => { const d = C[x.id]; return d ? { ...x, ...(d.metin != null && x.oz ? { oz: undefined } : {}), metin: d.metin ?? x.metin, ...(d.metin != null && x.kur ? { kur: null } : {}), ...(d.gizli ? { gizli: true } : {}), ...(gizliler && d.metin != null ? { duzenli: true, ...(d.asil !== (x.oz || x.metin) ? { yeni: x.oz || x.metin } : {}) } : {}) } : x; }).filter(x => gizliler || !x.gizli);
    return y;
  });
}
/** Müşteriye giden tablo: yalnız verilen aylar; slaytta gizlenebilen sütun ve oran bilgisi taşınmaz. Ekip bütünüyle kapatabilir. */
const musteriTablosu = (t, duzen, ayIcin) => !t || duzen?.tabloGizli ? null : { aylar: t.aylar.filter(x => ayIcin(x.ay)), icerikler: t.icerikler.map(({ sutun, kp, ...i }) => i) };
/** Müşteriye giden donmuş kopya: iç uyarı, ham veri ve düzenleme kaydı taşımaz. @param aylar raporu yayında olan aylar */
export function yayinKopyasi(r, simdi, aylar = []) {
  const { ay, kismi, tablo } = r.sonuc, acik = new Set([...aylar, ay]);
  return { id: r.id, marka: r.marka, ay, durum: 'yayinda', kismi: !!kismi, surum: (r.yayin?.surum || 0) + 1, yayinTarihi: simdi, slaytlar: uygula(r.sonuc, r.duzen), tablo: musteriTablosu(tablo, r.duzen, a => acik.has(a)) };
}
/** Yayımdan sonra değişen bir şey var mı? Başka bir ayın yayımlanması değişiklik sayılmaz. */
export function degistiMi(r) {
  if (!r.yayin) return false; const y = r.yayin.tablo, A = new Set((y?.aylar || []).map(x => x.ay));
  return JSON.stringify([uygula(r.sonuc, r.duzen), musteriTablosu(r.sonuc.tablo, r.duzen, a => A.has(a))]) !== JSON.stringify([r.yayin.slaytlar, musteriTablosu(y, null, () => true)]);
}
/** Toplantı olmadığında gönderilecek dört beş satır. Yalnız verilen slaytlardan yazılır; gizlenen cümle girmez. */
export function kisaOzet(slaytlar) {
  const b = (id, n = 0) => slaytlar.find(s => s.id === id)?.cumleler?.[n]?.metin, S = [(c => c?.oz || c?.metin)(slaytlar.find(s => s.id === 'ozet')?.cumleler?.[0]), slaytlar.find(s => s.id === 'ozet')?.cumleler?.find(x => /^ozet\.(hedef|ort)$/.test(x.id))?.metin, b('iyiler') || b('kapsam'), b('ogrendik')].filter(Boolean);
  const O = slaytlar.find(s => s.id === 'gelecek')?.cumleler?.[0]?.metin; if (O) S.push('Önerimiz: ' + O);
  return [...new Set(S)].slice(0, 5);
}

/**
 * Sunan kişi için kısa not. Ekranda anlık üretilir: rapora yazılmaz, yayın kopyasına ve müşteri yanıtına girmez.
 * @param slaytlar uygula() çıktısı @returns {Object<string,{soyle:string, soru?:string}>} slayt kimliğine göre
 */
export function konusmaNotlari(slaytlar) {
  const N = {}, L = slaytlar.filter(s => !s.gizli);
  for (const s of L) {
    const C = s.cumleler || [], b = id => C.find(x => x.id === id && !x.gizli), m = s.sayilar?.find(x => x.ad === s.one) || s.sayilar?.[0], d = m?.degisim;
    const n = {
      kapak: () => ({ soyle: `${L.length} slayt var. Sırayı baştan söyleyin: önce ayın sonucu, sonra yayımlananlar${L.some(x => x.id === 'gelecek') ? ', en son gelecek ay için kararlar' : ''}.` }),
      ozet: () => {
        const ic = b('ozet.icerik'), neden = `Sayılar nedenini göstermez; tahmininiz varsa tahmin olduğunu söyleyin.${ic ? ` Yanına koyabileceğiniz bilgi, tipik içeriğin erişimi: ${ic.dayanak.charAt(0).toLocaleLowerCase('tr') + ic.dayanak.slice(1)}.` : ''}`;
        if (d == null) return { soyle: 'Bu ay kıyas yok. İlk sayıyı söyleyin ve gelecek ay neyle karşılaştıracağınızı anlatın.', soru: '“Bu iyi mi?” Tek ayla söylenemez; hedef belirlemek için iyi bir an.' };
        return d <= -.03 ? { soyle: 'Düşüşü ilk siz söyleyin, yumuşatmayın. Sonra ne yapacağınızı son slaytta göstereceğinizi belirtin.', soru: `“Neden düştü?” ${neden}` } : d >= .03 ? { soyle: 'Başlığı okuyun, ilk sayıda durun. Ötekileri tek tek okumayın.', soru: `“Neden arttı?” ${neden}` } : { soyle: 'Sonucun değişmediğini açıkça söyleyin; küçük oynamaları başarı gibi anlatmayın.', soru: `“Neden aynı?” ${neden}` };
      },
      egilim: () => ({ soyle: 'Tek aya değil, sütunların genel gidişine baktırın. Siyah sütun bu ay.', ...(s.seriler?.some(x => x.noktalar.some(p => p.d == null)) ? { soru: '“Boş ay neden boş?” O ayın verisi yok; sıfır demek değil.' } : {}) }),
      secim: () => ({ soyle: 'Burada sayı konuşmayın. İşi açın, neden seçtiğinizi kendi sözünüzle anlatın.' }),
      kapsam: () => ({ soyle: s.hedef > s.yayin ? `${s.hedef - s.yayin} içerik eksik kaldı. Kimin yüzünden olduğunu tartışmadan gelecek ayın planına bağlayın.` : 'Kısa geçin; işin kendisi bir sonraki slaytta.' }),
      iyiler: () => ({ soyle: `“${s.icerikler[0].baslik}” içeriğini açıp gösterin; üç içeriğin üç ayrı karşılığı var, birbirleriyle yarıştırmayın.`, soru: '“Hep bundan yapalım mı?” Tek ayın sonucu; gelecek ay bir kez daha deneyip bakılır.' }),
      format: () => ({ soyle: `Başlığı anlatın, tabloyu satır satır okumayın.${s.satirlar.some(r => r.az) ? ' Soluk satırlarda üçten az içerik var; sonuç çıkarmayın.' : ''}`, ...(s.satirlar.some(r => r.kp != null) && !(s.id === 'sutun' && N.format) ? { soru: '“Oran nedir?” İçeriği kaydeden ve paylaşanların, içeriğe erişen hesaplara oranı.' } : {}) }),
      yol: () => ({ soyle: 'Gören, bakan, tıklayan: yukarıdan aşağı okuyun. Oranı söyleyin, sayıyı okumayın.', soru: '“Tıklama neden az?” Instagram’da link yalnız profilde ve hikâyede durur; profil ziyareti daha anlamlı bir işarettir.' }),
      kaynak: () => ({ soyle: 'Takip etmeyenlerin payı yeni insanlara ulaşıldığını gösterir. Reklam verildiyse bu payı büyütür, söyleyin.' }),
      gonderiler: () => ({ soyle: 'Düşük kalanı savunmayın. Her işin görevi çok görülmek değil; hangisi neden yapıldı, onu anlatın.' }),
      reklam: () => ({ soyle: `Önce harcanan parayı, sonra ne getirdiğini söyleyin. Organik sayılarla toplamayın.`, soru: `“Pahalı mı?” ${s.sonuclar?.some(x => x.once != null) ? 'Geçen ayın birim maliyeti yanında yazıyor.' : 'Tek ayla söylenemez; gelecek ayın reklamı bu birim maliyetle karşılaştırılır.'}` }),
      kitle: () => ({ soyle: 'Müşteriye sorun: hedeflediğiniz kitle bu mu?' }),
      tepki: () => ({ soyle: 'Beğenide oyalanmayın. Kaydeden geri dönmek, paylaşan başkasına göstermek istemiştir; bunu anlatın.' }),
      saklanan: () => ({ soyle: 'Az kişinin görüp çoğunun sakladığı iş burada öne çıkar; en çok görülenle aynı olmayabilir.' }),
      gun: () => ({ soyle: 'Bunun bir gözlem olduğunu, neden göstermediğini söyleyin.' }),
      takip: () => ({ soyle: s.satirlar.every(x => x.durum === 'yapildi') ? 'Her önerinin sonucunu tek cümleyle söyleyin.' : 'Uygulanmayanı atlamayın: hâlâ gerekli mi, birlikte karar verin.' }),
      ogrendik: () => ({ soyle: `Başlıkta durun; gelecek ayın önerileri buradan çıkıyor.${b('ogren.zayif') ? ' Zayıf kalan içeriği savunmayın, sayıyı söyleyip geçin.' : ''}` }),
      gelecek: () => ({ soyle: C.length ? `Toplantıdan ${C.length > 1 ? 'her öneri için' : 'öneri için'} “evet” ya da “hayır” ile çıkın. Kabul edileni aynı gün plana ekleyin.` : 'Takvimdeki tarihleri birlikte doğrulayın.' })
    };
    n.sutun = n.format; if (n[s.id]) N[s.id] = n[s.id]();
  }
  return N;
}
