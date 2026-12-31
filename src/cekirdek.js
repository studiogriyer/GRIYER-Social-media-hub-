// Hub'ın bütün iş kuralları. Depodan ve ortamdan bağımsızdır; Worker da demo da bunu çağırır.
import { baglantiCoz, guvenliUrl } from './baglanti.js';

export const DURUMLAR = ['taslak', 'onayda', 'revizyon', 'onayli', 'yayinda'];
export const TIPLER = ['post', 'carousel', 'reel', 'story'];
const EKIP_TURLERI = {
  marka: { ad: 120, hesap: 60, kisi: 120, dil: 5, revizyonHakki: 'sayi', aylikHedef: 'nesne', odak: 'nesne', sutunlar: 'nesne', ton: 2000, kitle: 2000, hesaplar: 'nesne', arsiv: 'mantik', raporAyar: 'nesne', planlar: 'nesne', logo: 'url', kapak: 'url' },
  icerik: { ay: 7, tarih: 10, saat: 5, tip: 12, baslik: 200, metin: 6000, metin2: 6000, platform: 'nesne', sutun: 80, icNot: 4000, kredi: 1000, yayinUrl: 'url', sorumlu: 80, sira: 'sayi', no: 'sayi', iz: 600 },
  teslim: { icerik: 40, surum: 'sayi', sira: 'sayi', url: 'url', baslik: 200, bolum: 60, erisim: 20, aciklama: 1000, kapak: 'url', video: 'mantik' },
  etkinlik: { tarih: 10, bitis: 10, belirsiz: 60, ad: 200, yer: 200, not: 2000 },
  baglanti: { ad: 120, rol: 10 }
};

/** Gün her yerde Türkiye saatine göre döner. */
export const gunu = z => new Date(z).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

export class Hata extends Error { constructor(kod, mesaj) { super(mesaj); this.kod = kod; } }
const TAZELE = 'Bu işlem yapılamadı. Sayfayı yenileyip tekrar deneyin.', LINK_YOK = 'Geçerli bir link yapıştırın (https://…)', AY_YOK = 'Ayı 2026-11 gibi yazın', ICERIK_YOK = 'İçerik bulunamadı; geri çekilmiş ya da silinmiş olabilir.', IZLEYEN = 'Bu linkle yalnız bakabilirsiniz. Karar ve not için GRIYER’e yazın.';
const KILITLI = 'Bu içerik onaylandı, yayına girecek. Değişmesi gerekiyorsa bize yazın.', NOTLU = 'Not varken onaylanmaz. “Değişiklik iste”ye basın ya da notu kaldırın.';
const PAKET_BIZDE = 'Bu ayın paketi şu an GRIYER’de. Yeni notlarınızı bir sonraki pakette iletebilirsiniz.';
const LISTE = ['platform', 'odak', 'sutunlar', 'hesaplar', 'planlar'];
const yok = (k, m, kod = 400) => { if (!k) throw new Hata(kod, m); };

export function kimlik(bayt = 9) {
  const b = crypto.getRandomValues(new Uint8Array(bayt));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function temizle(tur, g) {
  const s = EKIP_TURLERI[tur], c = {};
  for (const [k, t] of Object.entries(s)) {
    if (!(k in g)) continue;
    const v = g[k];
    if (v === null || v === '') { c[k] = null; continue; }
    if (typeof t === 'number') c[k] = String(v).slice(0, t);
    else if (t === 'sayi') { c[k] = Number(v); yok(Number.isFinite(c[k]), 'Bu alana yalnız sayı yazın'); }
    else if (t === 'mantik') c[k] = !!v;
    else if (t === 'url') { const u = guvenliUrl(v); yok(u, LINK_YOK); c[k] = u.href; }
    else { yok(!LISTE.includes(k) || Array.isArray(v), TAZELE); yok(JSON.stringify(v).length < 20000, 'Yazdıklarınız çok uzun. Kısaltıp tekrar deneyin.'); c[k] = v; }
  }
  if (c.sorumlu) c.sorumlu = c.sorumlu.trim().replace(/\s+/g, ' ') || null;
  if (c.ay) yok(/^\d{4}-(0[1-9]|1[0-2])$/.test(c.ay), AY_YOK);
  for (const k of ['tarih', 'bitis']) if (c[k]) yok(/^\d{4}-\d{2}-\d{2}$/.test(c[k]) && !isNaN(Date.parse(c[k])) && new Date(c[k] + 'T00:00:00Z').toISOString().startsWith(c[k]), 'Böyle bir tarih yok. Tarihi kontrol edin.');
  if (c.tip) yok(TIPLER.includes(c.tip), TAZELE);
  if (c.rol) yok(['onay', 'izle'].includes(c.rol), TAZELE);
  return c;
}

/** Link düz yazı ya da kapağıyla birlikte {url, kapak, video} olabilir. */
const linkCoz = (x, sira) => temizle('teslim', { ...(x && typeof x === 'object' ? { url: x.url, ...(x.kapak ? { kapak: x.kapak } : {}), ...(x.video ? { video: true } : {}) } : { url: x }), ...(sira === undefined ? {} : { sira }) });

export const guncelSurum = (teslimler, icerikId) => teslimler.reduce((m, t) => (t.icerik === icerikId && (t.surum || 1) > m ? t.surum || 1 : m), 0);

/** Müşterinin açamadığı dosyası olan içerikler. Yalnız son sürüme bakılır: eski sürümün paylaşımı kimseyi bekletmez. */
export const acilmayanlar = teslimler => new Set(teslimler.filter(t => t.icerik && (t.kirik || t.erisim === 'kapali') && (t.surum || 1) === guncelSurum(teslimler, t.icerik)).map(t => t.icerik));

/** Müşterinin son notundan sonra ekip yanıtı, yeni sürüm ya da "çözüldü" yoksa not yanıt bekliyordur. */
export function yanitBekleyen(olaylar) {
  const son = {};
  for (const o of [...olaylar].sort((a, c) => a.zaman.localeCompare(c.zaman))) {
    if (!o.icerik) continue;
    if (o.rol === 'musteri' && (o.tur === 'yorum' || (o.tur === 'onay' && o.metin))) son[o.icerik] = o;
    else if (o.rol === 'ekip' && ((o.tur === 'yorum' && !o.ic) || ['cozuldu', 'surum', 'gonderim'].includes(o.tur))) delete son[o.icerik];
  }
  return Object.values(son);
}

/** Müşterinin bu içeriğe bıraktığı, paket gönderilene dek taslak kalan karar. İçerik o günden beri değiştiyse geçersizdir. */
export const isareti = i => i.durum === 'onayda' && i.isaret?.tur && i.isaret.guncel === i.guncel ? i.isaret : null;
/** Müşterinin onayladığı içerik yayına girer: kararı ve notu artık değişmez. İçerik değişirse ya da ekip paketi geri açarsa (`acik`) kilit kalkar. */
export const kilitli = i => { const k = isareti(i); return k?.tur === 'onay' && !k.acik; };
/** Paket gönderilene dek biriken notlar: müşteri ekibinden herkesin kendi notu ayrı durur, kimse başkasınınkini ezmez. */
export const notlari = i => (i.durum === 'onayda' && i.isaret?.notlar) || [];
const notMetni = (N, karar) => N.length > 1 || (N[0] && N[0].kim !== karar) ? N.map(n => `${n.kim}: ${n.metin}`).join('\n') : N[0]?.metin || '';
/** Revizyondaki içeriğe karar geldikten sonra dokunuldu mu? */
export const revizyonHazir = i => i.durum === 'revizyon' && !!i.karar && i.guncel > i.karar;
const enAz = l => l.filter(Boolean).sort()[0] || null, enCok = l => l.filter(Boolean).sort().pop() || null;
/**
 * Karar birimi içerik değil, ayın paketidir. Her ayın nerede olduğu içeriklerinden hesaplanır; ayrıca saklanmaz.
 * hal: hazirlik → onay (müşteride) → revizyon (ekipte) → onay … → onayli → yayin → tamam
 */
export function paketler({ icerikler, donemler = [], hazirlanan = [] }, bugun) {
  const aylar = [...new Set([...icerikler.map(i => i.ay), ...hazirlanan])].filter(Boolean).sort();
  return aylar.map(ay => {
    const I = icerikler.filter(i => i.ay === ay), D = d => I.filter(i => i.durum === d), O = D('onayda'), R = D('revizyon'), Y = D('yayinda'), A = D('onayli'), T = D('taslak'), acik = I.length - T.length;
    const hal = O.length ? 'onay' : R.length ? 'revizyon' : !acik ? 'hazirlik' : Y.length === I.length ? 'tamam' : Y.length ? 'yayin' : 'onayli', is = O.map(isareti).filter(Boolean);
    // En son kim, ne zaman uğradı: aynı ekipten bir sonraki kişi kaldığı yeri görsün.
    const son = O.flatMap(i => [i.isaret?.tur && i.isaret, ...notlari(i)]).filter(Boolean).sort((a, c) => a.zaman.localeCompare(c.zaman)).pop();
    const bas = hal === 'onay' ? enAz(O.map(i => i.gonderim)) : hal === 'revizyon' ? enCok(R.map(i => i.karar)) : hal === 'onayli' ? enCok(A.map(i => i.karar)) : null;
    return { ay, hal, toplam: I.length, acik, onayda: O.length, bakilan: is.length, degisiklik: is.filter(x => x.tur === 'revizyon').length, revizyon: R.length, hazir: R.filter(revizyonHazir).length, onayli: A.length, yayinda: Y.length, taslak: T.length,
      son: son ? { kim: son.adina || son.kim, zaman: son.zaman } : null, bas, gun: bas ? Math.max(0, Math.round((Date.parse(bugun) - Date.parse(gunu(bas))) / 864e5)) : 0, kullanilan: donemler.find(d => d.ay === ay)?.revizyon || 0, siradaki: enAz(A.map(i => i.tarih).filter(t => t >= bugun)), geciken: A.filter(i => i.tarih && i.tarih < bugun).length };
  });
}
/** Gündemde yer alan aylar: bitenler ve yayını geçmiş eski aylar düşer; sırası gelen önce. */
export const gundem = (b, bugun) => paketler(b, bugun).filter(p => p.hal !== 'tamam' && (p.ay >= bugun.slice(0, 7) || ['onay', 'revizyon'].includes(p.hal) || p.geciken));

/** Müşteriye gitmeden önce tamamlanması gerekenler. */
export const eksikler = (i, teslimler) => { const T = teslimler.filter(t => t.icerik === i.id); return [!T.length && 'görsel yok', !i.metin && i.tip !== 'story' && 'metin yok', !i.tarih && 'tarih yok', T.some(t => t.erisim === 'kapali') && 'paylaşıma kapalı'].filter(Boolean); };

/** Ad karşılaştırması: büyük/küçük harf, i/ı ve fazla boşluk fark etmez. */
export const sadeAd = x => String(x || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr').replace(/ı/g, 'i');
/** Notion'dan “Ada, Ece” gibi birden çok ad gelebilir. */
// E-postayla girende ad “ayse.yilmaz” olur; “Ayşe” ve “Ayşe Yılmaz” da aynı kişidir. Tek sözcük, ilk adla eşleşir.
const adSozleri = x => sadeAd(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').split(/[^a-z0-9]+/).filter(Boolean);
export const sorumluMu = (sorumlu, ad) => { const b = adSozleri(ad); return !!b.length && String(sorumlu || '').split(/[,;&]/).some(x => { const a = adSozleri(x); return !!a.length && (a.join(' ') === b.join(' ') || (a.length === 1 || b.length === 1) && a[0] === b[0]); }); };

/**
 * Ekibin iş listesi: içerik başına en çok bir satır, o an yapılacak işle.
 * sira 0: yayın günü geçen ya da bugün olan, 1: müşterinin istediği, 2: bir hafta içinde yayımlanacak ama hazır olmayan, 3: müşteride bekleyen.
 */
export function isListesi(b, bugun) {
  const sonra = n => new Date(Date.parse(bugun) + n * 864e5).toISOString().slice(0, 10), O = b.olaylar || [];
  const not = Object.fromEntries(yanitBekleyen(O).map(o => [o.icerik, o])), kirik = acilmayanlar(b.teslimler);
  const revNotu = i => O.filter(o => o.icerik === i.id && o.tur === 'revizyon').sort((a, c) => a.zaman.localeCompare(c.zaman)).pop();
  return b.icerikler.flatMap(i => {
    const d = i.durum, acik = d !== 'yayinda', rev = d === 'revizyon', n = rev ? revNotu(i) : d === 'onayda' ? null : not[i.id], once = g => acik && !!i.tarih && i.tarih <= sonra(g);
    const eksik = acik && !rev && once(7) ? eksikler(i, b.teslimler).filter(x => x === 'görsel yok' || x === 'metin yok') : [];
    const bekler = d === 'onayda' && i.gonderim ? Math.round((Date.parse(bugun) - Date.parse(gunu(i.gonderim))) / 864e5) : 0;
    const ne = d === 'onayli' && (once(-1) || (once(0) && !eksik.length)) ? 'yayin' : rev ? 'revizyon' : n ? 'not' : kirik.has(i.id) ? 'paylasim' : eksik.length ? 'eksik'
      : d === 'taslak' && once(7) ? 'gonder' : d === 'onayda' && (bekler >= 3 || once(2)) ? 'onay' : null;
    if (!ne) return [];
    return [{ id: i.id, ay: i.ay, baslik: i.baslik, tarih: i.tarih, saat: i.saat, sorumlu: i.sorumlu || null, ne, sira: once(0) ? 0 : rev || n ? 1 : ne === 'onay' ? 3 : 2, eksik, bekler, metin: (n?.metin || '').slice(0, 240), kim: n ? n.adina || n.kim : null }];
  });
}
/** Müşterinin beklediği önce, sonra yayın günü yakın olan. */
export const isSirala = l => [...l].sort((a, c) => a.sira - c.sira || (a.tarih || '9999').localeCompare(c.tarih || '9999') || (a.saat || '').localeCompare(c.saat || ''));

/** Ekip panosunun marka özeti; müşteriye gitmez. */
export function markaOzeti(b, bugun) {
  const say = d => b.icerikler.filter(i => i.durum === d).length;
  const kisa = i => ({ id: i.id, baslik: i.baslik, tarih: i.tarih, saat: i.saat });
  const acik = b.icerikler.filter(i => i.tarih && i.tarih >= bugun && i.durum !== 'yayinda').sort((a, c) => (a.tarih + (a.saat || '')).localeCompare(c.tarih + (c.saat || '')));
  // Panodaki küçük görsel: son sürümün ilk dosyası.
  const kapak = i => { const v = guncelSurum(b.teslimler, i.id), t = b.teslimler.filter(x => x.icerik === i.id && (x.surum || 1) === v).sort((a, c) => (a.sira || 0) - (c.sira || 0))[0]; return t ? { url: t.url, kapak: t.kapak || t.onKapak || null } : null; };
  return {
    isler: isListesi(b, bugun), paketler: gundem(b, bugun),
    sorumlular: [...new Set(b.icerikler.map(i => i.sorumlu).filter(Boolean))],
    taslak: say('taslak'), onayda: say('onayda'), revizyon: say('revizyon'), onayli: say('onayli'), yayinda: say('yayinda'),
    siradaki: acik[0]?.tarih || null,
    siradakiler: acik.slice(0, 6).map(i => ({ ...kisa(i), tip: i.tip, durum: i.durum, kapak: kapak(i) })),
    // İçeriğe bağlı olanlar iş listesindedir.
    kirik: b.teslimler.filter(t => !t.icerik && (t.kirik || t.erisim === 'kapali')).length
  };
}

const TOPLULUK = ['icerik', 'teslim', 'olay', 'etkinlik', 'rapor', 'baglanti', 'donem'];
async function paket(depo, marka) {
  const [icerikler, teslimler, olaylar, etkinlikler, raporlar, baglantilar, donemler] = await Promise.all(TOPLULUK.map(t => depo.liste(t, { marka })));
  return { icerikler, teslimler, olaylar, etkinlikler, raporlar, baglantilar, donemler };
}

/** Müşteriye giden paket: taslak, iç not, anahtar ve yayımlanmamış rapor asla çıkmaz. */
function musteriPaketi(b, kim) {
  const gorunen = b.icerikler.filter(i => i.durum !== 'taslak');
  const idler = new Set(gorunen.map(i => i.id));
  // Revizyon sürerken eklenen ara sürüm, paket gönderilene dek müşteriye görünmez.
  const ara = Object.fromEntries(gorunen.filter(i => i.durum === 'revizyon' && i.kararSurum != null).map(i => [i.id, i])), gizli = o => ara[o.icerik] && o.tur === 'surum' && o.zaman > ara[o.icerik].karar;
  return {
    hazirlanan: [...new Set(b.icerikler.map(i => i.ay))].filter(ay => ay && b.icerikler.every(i => i.ay !== ay || i.durum === 'taslak')),
    icerikler: gorunen.map(i => musteriIcerigi(i, kim)),
    teslimler: b.teslimler.filter(t => !t.icerik || idler.has(t.icerik) && !(ara[t.icerik] && (t.surum || 1) > ara[t.icerik].kararSurum)).map(({ erisim, kirik, ...t }) => t),
    olaylar: b.olaylar.filter(o => !o.ic && !gizli(o) && (!o.icerik || idler.has(o.icerik))).map(musteriOlayi),
    etkinlikler: b.etkinlikler,
    raporlar: b.raporlar.filter(r => r.durum === 'yayinda' && r.yayin).map(r => r.yayin),
    donemler: b.donemler.map(({ brief, briefKim, briefRol, briefZaman, sonKarar, ...d }) => d),
    baglantilar: []
  };
}
/** Notun sahibi link kimliğiyle bulunur; kimlik müşteriye gitmez, yalnız “benim” işareti gider. */
const sahibi = kim => kim.baglanti || kim.ad;
const musteriIcerigi = ({ icNot, sorumlu, no, iz, sonIsaret, isaret, ...i }, kim) => {
  if (!isaret) return i;
  const { bag, notlar = [], ...x } = isaret; return { ...i, isaret: { ...x, notlar: notlar.map(({ sahip, bag: _, ...n }) => (kim && sahip === sahibi(kim) ? { ...n, benim: true } : n)) } };
};
const musteriOlayi = ({ bag, ...o }) => o;
const musteriMarkasi = ({ raporAyar, arsiv, rv, planlar, ...m }) => m;
const ayni = (a, b) => { const d = x => (x === '' || x == null || (Array.isArray(x) && !x.length) ? null : JSON.stringify(x)); return d(a) === d(b); };

/**
 * @param kim {rol:'ekip'|'onay'|'izle', ad, marka?, baglanti?}
 * @param ek  {simdi?:()=>Date, erisimDene?:(baglanti)=>Promise<{erisim,baslik?,onKapak?,oran?}>, uzantilar?:[]}
 */
export async function istek(depo, kim, yontem, yol, govde = {}, ek = {}) {
  const simdi = (ek.simdi ? ek.simdi() : new Date()).toISOString(), bugun = gunu(simdi);
  const p = yol.split('/').filter(Boolean), ekip = kim.rol === 'ekip';
  govde = govde && typeof govde === 'object' ? govde : {};
  const olay = o => ({ id: kimlik(), zaman: simdi, kim: kim.ad, rol: ekip ? 'ekip' : 'musteri', ...(kim.baglanti ? { bag: kim.baglanti } : {}), ...o });
  const olayYaz = async o => { const y = await depo.yaz('olay', olay(o)); return ekip ? y : musteriOlayi(y); };
  const sun = i => (ekip ? i : musteriIcerigi(i, kim));
  // İçerik yalnız okunduğu hâlin üstüne yazılır; arada başkası yazdıysa hiçbir şey kaybolmaz, 409 döner.
  const icerikYaz = async (e, y) => { const v = { ...y, rv: (e.rv || 0) + 1 }; yok(await depo.yazKosullu('icerik', v, e.rv), 'Bu içerik az önce değişti. Son hâlini görüp tekrar deneyin.', 409); return v; };
  // İstemci değiştirdiği alanların ekranda gördüğü hâlini (gorulen) de yollar. Kayıt arada değişse bile bu alanlar aynıysa birleşir; rv yollamayan eski istemci eskisi gibi yazar.
  const cakismaz = (e, v) => govde.rv === undefined || (govde.rv || 0) === (e?.rv || 0) || (!!govde.gorulen && Object.keys(v).every(k => ayni(e?.[k], govde.gorulen[k]) || ayni(e?.[k], v[k])));
  const alanYaz = async (tur, id, ilk, v, ek) => {
    for (let n = 0; n < 4; n++) {
      const e = await depo.al(tur, id); yok(e || ilk, 'Kayıt bulunamadı; silinmiş olabilir. Sayfayı yenileyin.', 404); yok(cakismaz(e, v), 'Siz yazarken başkası da bunu değiştirdi. Son hâlini görüp tekrar deneyin.', 409);
      const y = { ...(e || ilk), ...v, ...ek, rv: (e?.rv || 0) + 1 }; if (e ? await depo.yazKosullu(tur, y, e.rv) : await depo.yazYeni(tur, y)) return y;
    }
    throw new Hata(409, 'Bu kayıt az önce değişti. Tekrar deneyin.');
  };
  yok(!kim.onizleme || yontem === 'GET', 'Önizlemedesiniz: ekip oturumu açıkken müşteri adına işlem yapılamaz.', 403);
  const markaDenetle = async id => { yok(ekip || kim.marka === id, 'Bu markaya erişiminiz yok', 403); const m = await depo.al('marka', id); yok(m, 'Marka bulunamadı; silinmiş olabilir.', 404); return m; };

  for (const u of ek.uzantilar || []) { const s = await u({ depo, kim, yontem, p, govde, simdi, bugun, ekip, markaDenetle, olayYaz, paket }); if (s !== undefined) return s; }

  if (yontem === 'GET' && p[0] === 'ben') return { rol: kim.rol, ad: kim.ad, marka: kim.marka || null, baglanti: kim.baglanti || null, onizleme: !!kim.onizleme };

  if (yontem === 'GET' && p[0] === 'marka' && p[1]) {
    const marka = await markaDenetle(p[1]), b = await paket(depo, p[1]);
    if (ekip) return { marka, ...b, ozet: markaOzeti(b, bugun), bugun };
    if (kim.baglanti && !kim.onizleme) {
      const k = await depo.al('baglanti', kim.baglanti);
      if (k && (!k.sonGiris || gunu(k.sonGiris) !== bugun)) await depo.girisYaz(k.id, k.anahtar, simdi, (k.gun || 0) + 1);
    }
    return { marka: musteriMarkasi(marka), ...musteriPaketi(b, kim), bugun };
  }

  if (yontem === 'POST' && p[0] === 'icerik' && p[2] === 'olay') {
    const i = await depo.al('icerik', p[1]); yok(i, ICERIK_YOK, 404);
    await markaDenetle(i.marka);
    yok(ekip || i.durum !== 'taslak', ICERIK_YOK, 404);
    const { tur } = govde, metin = String(govde.metin || '').trim().slice(0, 4000);
    const teslimler = (await depo.liste('teslim', { marka: i.marka })), surum = guncelSurum(teslimler, i.id);
    if (tur === 'yorum') {
      yok(kim.rol !== 'izle', IZLEYEN, 403);
      yok(metin, 'Önce notunuzu yazın');
      yok(ekip || i.durum === 'onayda', PAKET_BIZDE, 409); yok(ekip || !kilitli(i), KILITLI, 409);
      let nokta; if (govde.nokta) {
        const n = govde.nokta, sayi = x => typeof x === 'number' && x >= 0 && x <= 100;
        yok(sayi(n.x) && sayi(n.y) && teslimler.some(t => t.icerik === i.id && t.id === n.t && (t.surum || 1) === surum), 'Siz bakarken görsel değişti. Yeni sürümde işaretleyin.', 409);
        nokta = { t: n.t, x: n.x, y: n.y };
      }
      return { olay: await olayYaz({ marka: i.marka, icerik: i.id, tur, metin, surum, ic: ekip && !!govde.ic, ...(nokta ? { nokta } : {}) }), icerik: sun(i) };
    }
    if (tur === 'cozuldu' && ekip) return { olay: await olayYaz({ marka: i.marka, icerik: i.id, tur, metin: '', surum, ic: true }), icerik: i };
    yok(['onay', 'revizyon', 'not', 'notSil', 'isaretSil'].includes(tur), TAZELE);
    yok(kim.rol !== 'izle', IZLEYEN, 403);
    // Değişiklik isteği paket gönderilene dek düzenlenir; onay ise verildiği an kilitlenir.
    yok(i.durum === 'onayda', ekip ? 'Bu içerik şu an müşteride değil. Sayfayı yenileyip son hâline bakın.' : PAKET_BIZDE, 409);
    // Not ve karar birleşebilir işlemlerdir: aynı anda yazan iki kişiden biri hata almaz, ikisininki de kalır.
    const birlestir = async f => { for (let n = 0; ; n++) { const e = n ? await depo.al('icerik', i.id) : i; yok(e?.durum === 'onayda', PAKET_BIZDE, 409); if (!ekip) yok(!kilitli(e), KILITLI, 409); try { return { icerik: sun(await icerikYaz(e, { ...e, isaret: f(e) })) }; } catch (x) { if (x.kod !== 409 || n > 4 || x.son) throw x; } } };
    const adina = ekip ? String(govde.adina || '').slice(0, 120) || 'Müşteri' : null, sahip = ekip ? 'ekip:' + adina : sahibi(kim), yazan = adina || kim.ad;
    /** Kişinin içerikte tek notu vardır; yazdıkça güncellenir, boşaltınca kalkar. Aynı linki iki kişi kullanıyorsa biri ötekinin yazısını görmeden ezemez. */
    const notYaz = (e, m) => {
      const N = e.isaret?.notlar || [], benim = N.find(x => x.sahip === sahip);
      if ('once' in govde && (benim?.metin || '') !== String(govde.once || '') && (benim?.metin || '') !== m) throw Object.assign(new Hata(409, 'Bu linkle başka biri de not yazdı. Son hâlini görüp tekrar deneyin.'), { son: true });
      if (benim?.metin === m || (!benim && !m)) return N;
      return m ? benim ? N.map(x => (x === benim ? { ...x, metin: m, zaman: simdi } : x)) : [...N, { id: kimlik(), kim: yazan, sahip, metin: m, zaman: simdi }] : N.filter(x => x !== benim);
    };
    // Nedeni kalmayan değişiklik isteği karar sayılmaz.
    let noktalar = (await depo.liste('olay', { marka: i.marka })).filter(o => o.icerik === i.id && o.nokta && o.rol === 'musteri' && o.zaman > (i.karar || ''));
    if (tur === 'isaretSil') { yok(ekip || !kilitli(i), KILITLI, 409); const o = noktalar.find(x => x.id === govde.not); yok(o, 'İşaret bulunamadı. Sayfayı yenileyin.', 404); await depo.sil('olay', o.id); noktalar = noktalar.filter(x => x !== o); }
    const isaretli = noktalar.length > 0;
    // Notu olan onay da karar sayılmaz: onay “olduğu gibi yayına girsin” demektir.
    const topla = (e, notlar) => { const x = { ...e.isaret, notlar }; return (x.tur === 'revizyon' && !notlar.length && !isaretli) || (x.tur === 'onay' && notlar.length) ? { notlar } : x; };
    if (tur === 'isaretSil') return birlestir(e => topla(e, e.isaret?.notlar || []));
    if (tur === 'not') return birlestir(e => topla(e, notYaz(e, metin)));
    if (tur === 'notSil') return birlestir(e => topla(e, (e.isaret?.notlar || []).filter(x => x.id !== govde.not)));
    if (tur === 'revizyon') yok(metin || isaretli || i.isaret?.notlar?.length, 'Neyin değişmesini istediğinizi kısaca yazın');
    // Karar, ekranda görülen sürüme aittir.
    yok(Number(govde.surum || 0) === surum, 'Siz bakarken yeni bir sürüm eklendi. Yenisini görüp tekrar karar verin.', 409);
    yok((ekip && !govde.guncel) || govde.guncel === i.guncel, 'Siz bakarken içerik güncellendi. Son hâlini görüp tekrar karar verin.', 409);
    return birlestir(e => {
      yok(e.guncel === i.guncel, 'Siz bakarken içerik güncellendi. Son hâlini görüp tekrar karar verin.', 409);
      if (tur === 'onay' && !ekip && (metin || e.isaret?.notlar?.length || noktalar.some(o => o.surum === surum))) throw Object.assign(new Hata(409, NOTLU), { son: true });
      return { tur, surum, guncel: e.guncel, zaman: simdi, kim: kim.ad, rol: ekip ? 'ekip' : 'musteri', ...(kim.baglanti ? { bag: kim.baglanti } : {}), ...(adina ? { adina } : {}), notlar: metin || 'once' in govde ? notYaz(e, metin) : e.isaret?.notlar || [] };
    });
  }

  // Paketi kapatır: ayın bütün kararları tek seferde kesinleşir, iş ekibe geçer.
  if (yontem === 'POST' && p[0] === 'donem' && p[3] === 'karar') {
    const [marka, ay] = [p[1], p[2]]; await markaDenetle(marka); yok(kim.rol !== 'izle', IZLEYEN, 403);
    const [I, T, d, L] = await Promise.all([depo.liste('icerik', { marka }), depo.liste('teslim', { marka }), depo.al('donem', marka + ':' + ay), depo.liste('olay', { marka })]), O = I.filter(i => i.ay === ay && i.durum === 'onayda');
    yok(O.length, PAKET_BIZDE, 409);
    const adina = ekip ? { adina: String(govde.adina || '').slice(0, 120) || 'Müşteri' } : {}, kalanOnay = ekip && govde.kalan === 'onay';
    const K = O.map(i => [i, isareti(i) || (kalanOnay ? { tur: 'onay', surum: guncelSurum(T, i.id), kim: kim.ad, rol: 'ekip', notlar: notlari(i), ...adina } : null)]), eksik = K.filter(([, k]) => !k).length;
    yok(!eksik, `${eksik} içeriğe henüz karar verilmedi. Paket, hepsine bakılınca gönderilir.`, 409);
    const rev = K.some(([, k]) => k.tur === 'revizyon'), yeni = K.map(([i, k]) => ({ ...i, durum: k.tur === 'onay' ? 'onayli' : 'revizyon', karar: simdi, kararSurum: guncelSurum(T, i.id), guncel: simdi, isaret: null, sonIsaret: k, rv: (i.rv || 0) + 1 }));
    const donem = { ...(d || { id: marka + ':' + ay, marka, ay }), revizyon: (d?.revizyon || 0) + (rev ? 1 : 0), sonKarar: { zaman: simdi, rev }, rv: (d?.rv || 0) + 1 };
    await depo.yazToplu([...yeni.map(i => ['icerik', i]), ['donem', donem], ...K.map(([i, { tur, notlar = [], surum, kim: ad, rol, bag, adina: ad2 }]) => ['olay', { ...olay({ marka, icerik: i.id, tur, metin: [notMetni(notlar, ad2 || ad), ...(tur === 'revizyon' ? L.filter(o => o.icerik === i.id && o.nokta && o.rol === 'musteri' && o.zaman > (i.karar || '')).map(o => `Görselde: ${o.metin}`) : [])].filter(Boolean).join('\n'), surum }), kim: ad, rol, bag, ...(ad2 ? { adina: ad2 } : {}) }])]);
    return { onay: K.length - yeni.filter(i => i.durum === 'revizyon').length, revizyon: yeni.filter(i => i.durum === 'revizyon').length };
  }

  // Ayın odağı ve plan klasörü: toplantıda konuşulanı ekip yazar.
  if (yontem === 'PUT' && p[0] === 'donem' && p[1]) {
    const [marka, ay] = [p[1], p[2]]; await markaDenetle(marka); yok(/^\d{4}-(0[1-9]|1[0-2])$/.test(ay || ''), AY_YOK);
    yok(ekip, TAZELE, 403);
    const id = marka + ':' + ay, y = {};
    if ('odak' in govde) y.odak = String(govde.odak || '').slice(0, 1000);
    if ('klasor' in govde) { const u = govde.klasor ? guvenliUrl(govde.klasor) : null; yok(!govde.klasor || u, LINK_YOK); y.klasor = u ? u.href : null; }
    return alanYaz('donem', id, { id, marka, ay }, y);
  }

  // Müşteri "önizleme açılmıyor" der; ekip ekranında işaretlenir.
  if (yontem === 'POST' && p[0] === 'teslim' && p[2] === 'kirik') {
    const t = await depo.al('teslim', p[1]); yok(t, 'Dosya bulunamadı; silinmiş olabilir.', 404); await markaDenetle(t.marka);
    if (t.icerik && !ekip) yok((await depo.al('icerik', t.icerik))?.durum !== 'taslak', 'Dosya bulunamadı; silinmiş olabilir.', 404);
    await depo.yaz('teslim', { ...t, kirik: simdi }); return { tamam: true };
  }

  // ---- buradan sonrası yalnız ekip ----
  yok(ekip, 'Aradığınız kayıt bulunamadı. Sayfayı yenileyin.', 404);

  if (yontem === 'GET' && p[0] === 'markalar') {
    const gecenAy = new Date(Date.UTC(+bugun.slice(0, 4), +bugun.slice(5, 7) - 2, 1)).toISOString().slice(0, 7);
    const [markalar, ...t] = await Promise.all([depo.liste('marka'), ...TOPLULUK.map(x => depo.liste(x))]);
    const [ic, te, ol, , ra, ba, don] = t, b = (l, m) => l.filter(x => x.marka === m.id);
    return { bugun, markalar: markalar.map(m => ({
      ...m, ozet: markaOzeti({ icerikler: b(ic, m), teslimler: b(te, m), olaylar: b(ol, m), donemler: b(don, m) }, bugun),
      sonGiris: ba.filter(x => x.marka === m.id).map(x => x.sonGiris).filter(Boolean).sort().pop() || null,
      raporTaslak: ra.filter(x => x.marka === m.id && x.durum !== 'yayinda').length,
      raporEksik: ic.some(x => x.marka === m.id && x.ay === gecenAy && x.durum === 'yayinda') && !ra.some(x => x.marka === m.id && x.ay === gecenAy) ? gecenAy : null
    })) };
  }
  if (yontem === 'GET' && p[0] === 'yedek') return { surum: 1, zaman: simdi, kayitlar: Object.fromEntries(await Promise.all(['marka', ...TOPLULUK, 'raporveri'].map(async t => [t, await depo.liste(t)]))) };

  if (yontem === 'POST' && p[0] === 'erisim') {
    const c = baglantiCoz(govde.url); yok(c, LINK_YOK);
    return ek.erisimDene ? ek.erisimDene(c) : { erisim: 'bilinmiyor' };
  }

  if (yontem === 'POST' && p[0] === 'marka' && !p[1]) {
    const v = temizle('marka', govde); yok(v.ad, 'Marka adını yazın');
    const m = await depo.yaz('marka', { id: kimlik(), revizyonHakki: 2, ...v, olusturma: simdi });
    await depo.yaz('baglanti', { id: kimlik(), marka: m.id, ad: v.kisi || 'Onaylayan', rol: 'onay', anahtar: kimlik(24), olusturma: simdi });
    return m;
  }
  if (yontem === 'PUT' && p[0] === 'marka' && p[1]) { const m = await markaDenetle(p[1]), v = temizle('marka', govde); yok(!('ad' in v) || v.ad, 'Marka adını yazın'); return alanYaz('marka', m.id, null, v); }
  if (yontem === 'DELETE' && p[0] === 'marka' && p[1]) {
    const m = await markaDenetle(p[1]); yok(govde.onay === m.ad, 'Silmek için marka adını yazın');
    await depo.markaSil(m.id); await depo.sil('marka', m.id); return { tamam: true };
  }

  // Yanlışlıkla ya da eksik gönderilen paketi, müşterinin kararları yerinde durarak ona geri açar.
  if (yontem === 'POST' && p[0] === 'donem' && p[3] === 'geriAc') {
    const [marka, ay] = [p[1], p[2]]; await markaDenetle(marka); const d = await depo.al('donem', marka + ':' + ay), z = d?.sonKarar?.zaman;
    const l = (await depo.liste('icerik', { marka })).filter(i => i.ay === ay && z && i.karar === z && ['onayli', 'revizyon'].includes(i.durum)); yok(l.length, 'Geri açılacak paket yok.', 409);
    await depo.yazToplu([...l.map(i => ['icerik', { ...i, durum: 'onayda', isaret: i.guncel === z ? { ...i.sonIsaret, guncel: simdi, ...(i.sonIsaret?.tur === 'onay' ? { acik: true } : {}) } : { notlar: i.sonIsaret?.notlar || [] }, karar: null, guncel: simdi, rv: (i.rv || 0) + 1 }]), ['donem', { ...d, revizyon: Math.max(0, (d.revizyon || 0) - (d.sonKarar.rev ? 1 : 0)), sonKarar: null, rv: (d.rv || 0) + 1 }], ...l.map(i => ['olay', olay({ marka, icerik: i.id, tur: 'durum', metin: 'onayda' })])]);
    return { sayi: l.length };
  }
  // Seçilenleri tek seferde müşteriye açar. Revizyon parça parça gitmez: ayın revizyondaki bütün içerikleri aynı pakettedir.
  if (yontem === 'POST' && p[0] === 'marka' && p[2] === 'gonder') {
    await markaDenetle(p[1]); const idler = new Set([].concat(govde.idler || []));
    const I = await depo.liste('icerik', { marka: p[1] }), sec = I.filter(i => idler.has(i.id) && (i.durum === 'taslak' || i.durum === 'revizyon')), aylar = new Set(sec.map(i => i.ay)), disarida = I.filter(i => i.durum === 'revizyon' && aylar.has(i.ay) && !idler.has(i.id)).length;
    yok(!disarida, `Revizyondaki ${disarida} içerik daha var. Revizyon tek paket olarak, hepsi birlikte gönderilir.`, 409);
    const l = sec.map(i => ({ ...i, durum: 'onayda', isaret: null, gonderim: simdi, guncel: simdi, rv: (i.rv || 0) + 1 }));
    await depo.yazToplu(l.flatMap(i => [['icerik', i], ['olay', olay({ marka: p[1], icerik: i.id, tur: 'gonderim', metin: '' })]]));
    return { icerikler: l };
  }
  // Ay tablosundaki sorumlusuz içeriklere tek seferde ad yazar. Durum, metin ve müşterinin gördüğü değişmez.
  if (yontem === 'POST' && p[0] === 'marka' && p[2] === 'sorumlu') {
    await markaDenetle(p[1]); const { sorumlu } = temizle('icerik', { sorumlu: govde.sorumlu }), idler = [].concat(govde.idler || []).map(String).slice(0, 500);
    yok(sorumlu, 'Sorumlunun adını yazın'); return { sayi: await depo.sorumluYaz(p[1], idler, sorumlu) };
  }
  // Bir ayı toplu kurar: satır başına bir içerik, varsa linkleriyle.
  if (yontem === 'POST' && p[0] === 'marka' && p[2] === 'toplu') {
    await markaDenetle(p[1]); const s = [], t = [];
    const satirlar = [].concat(govde.satirlar || []); yok(satirlar.length && satirlar.length <= 100, 'Bir seferde 1 ile 100 arasında satır ekleyebilirsiniz');
    const hazir = satirlar.map((x, n) => ({ v: temizle('icerik', { ...x, ...(x.tarih ? { ay: String(x.tarih).slice(0, 7) } : {}), sira: x.sira ?? n }), l: [].concat(x.linkler || []).slice(0, 20).map((x, k) => linkCoz(x, k)) }));
    for (const { v, l } of hazir) {
      yok(v.ay, 'Ayı seçin');
      const i = { id: kimlik(), marka: p[1], tip: 'post', ...v, durum: govde.yayinlandi === true ? 'yayinda' : 'taslak', olusturma: simdi, guncel: simdi }; s.push(i);
      for (const k of l) t.push({ id: kimlik(), marka: p[1], ...k, icerik: i.id, surum: 1, olusturma: simdi });
    }
    await depo.yazToplu([...s.map(x => ['icerik', x]), ...t.map(x => ['teslim', x])]);
    return { icerikler: s, teslimler: t };
  }

  if (yontem === 'POST' && p[0] === 'icerik' && p[2] === 'durum') {
    const i = await depo.al('icerik', p[1]); yok(i, ICERIK_YOK, 404); yok(DURUMLAR.includes(govde.durum), TAZELE);
    yok(govde.durum !== 'onayli', 'Müşterinin onayını “Dışarıdan gelen kararı kaydet” ile, kimin verdiğini yazarak kaydedin');
    if (govde.durum === i.durum) return i;
    yok(!(i.durum === 'revizyon' && govde.durum === 'onayda'), 'Revizyondaki içerik, ayın paketiyle birlikte gönderilir.', 409);
    yok(govde.rv === undefined || (govde.rv || 0) === (i.rv || 0), 'Bu içerik az önce değişti. Son hâlini görüp tekrar deneyin.', 409);
    const y = await icerikYaz(i, { ...i, durum: govde.durum, isaret: null, guncel: simdi, ...(govde.durum === 'onayda' ? { gonderim: simdi } : {}) });
    await olayYaz({ marka: i.marka, icerik: i.id, tur: 'durum', metin: govde.durum, ic: govde.durum === 'taslak' });
    return y;
  }

  const tur = p[0];
  if (['icerik', 'teslim', 'etkinlik', 'baglanti'].includes(tur)) {
    if (yontem === 'POST' && !p[1]) {
      await markaDenetle(govde.marka); const v = temizle(tur, govde);
      let yeni = { id: kimlik(), marka: govde.marka, ...v, olusturma: simdi };
      if (tur === 'icerik') { yok(v.ay, 'Ayı seçin'); yok(v.baslik, 'Başlığı yazın'); yeni = { tip: 'post', ...yeni, durum: 'taslak', guncel: simdi }; }
      if (tur === 'etkinlik') yok(v.ad && (v.tarih || v.belirsiz), 'Adını ve tarihini yazın. Tarih belli değilse yaklaşık zamanı yazın.');
      if (tur === 'baglanti') { yok(v.ad, 'Kişinin adını yazın'); yeni = { rol: 'onay', ...yeni, anahtar: kimlik(24) }; }
      if (tur === 'teslim') {
        const L = [].concat(govde.linkler || []).slice(0, 20).map(u => linkCoz(u)); if (L.length) Object.assign(yeni, L[0]);
        yok(yeni.url, 'Linki yapıştırın');
        if (v.icerik) {
          const i = await depo.al('icerik', v.icerik); yok(i && i.marka === govde.marka, ICERIK_YOK, 404);
          const T = await depo.liste('teslim', { marka: i.marka }), mevcut = guncelSurum(T, i.id);
          yeni.surum = govde.yeniSurum ? mevcut + 1 : Math.max(mevcut, 1);
          const bas = T.filter(x => x.icerik === i.id && (x.surum || 1) === yeni.surum).length;
          // Bir seferde eklenen bütün dosyalar birlikte yazılır; müşteri yarım set görmez.
          const hepsi = (L.length ? L : [{ url: yeni.url }]).map((x, n) => ({ ...yeni, id: kimlik(), ...(n ? { kapak: null, erisim: null, video: null } : {}), ...x, sira: bas + n }));
          await depo.yazToplu(hepsi.map(x => ['teslim', x]));
          await icerikDegisti(depo, icerikYaz, olayYaz, i, simdi, govde.yeniSurum && mevcut ? `v${yeni.surum}` : null);
          return { teslimler: hepsi };
        }
        await depo.yaz('teslim', yeni); return { teslimler: [yeni] };
      }
      return depo.yaz(tur, yeni);
    }
    const e = p[1] && await depo.al(tur, p[1]); yok(e, 'Kayıt bulunamadı; silinmiş olabilir. Sayfayı yenileyin.', 404);
    // Müşterinin bu dosyayı açıp açamadığına yeniden bakar.
    if (yontem === 'POST' && tur === 'teslim' && p[2] === 'denetle') {
      const { erisim, onKapak, oran } = ek.erisimDene ? await ek.erisimDene(baglantiCoz(e.url)) : { erisim: 'bilinmiyor' }, son = await depo.al(tur, e.id);
      // Yoklama sürerken link değiştiyse sonuç eskidir; kayda dokunulmaz.
      yok(son, 'Kayıt bulunamadı; silinmiş olabilir. Sayfayı yenileyin.', 404); if (son.url !== e.url) return son;
      return depo.yaz(tur, { ...son, erisim, ...(onKapak ? { onKapak } : {}), ...(oran ? { oran } : {}), ...(erisim === 'acik' ? { kirik: null } : {}) });
    }
    if (yontem === 'PUT') {
      const v = temizle(tur, govde); if (tur === 'teslim') { delete v.icerik; delete v.surum; if ('url' in v) { yok(v.url, 'Linki yapıştırın'); v.kirik = null; if (v.url !== e.url) { v.onKapak = null; v.oran = null; } } }
      if (tur === 'icerik') {
        yok(cakismaz(e, v), 'Siz düzenlerken bu içerik değişti. Pencereyi kapatıp son hâlini açın; yazdıklarınızı önce kopyalayın.', 409);
        yok(!('baslik' in v) || v.baslik, 'Başlığı yazın'); yok(!('ay' in v) || v.ay, 'Ayı seçin');
        // Onaylanmış metin sessizce değişmez: değişirse yeniden onaya döner.
        const metinDegisti = ['metin', 'metin2'].some(k => k in v && (v[k] || '') !== (e[k] || ''));
        // Tarih başka aya taşınırsa içerik de o ayın planına geçer.
        if (v.tarih && !('ay' in v) && (!e.tarih || e.tarih.slice(0, 7) === e.ay)) v.ay = v.tarih.slice(0, 7);
        // Müşterinin görmediği alanlar değişince onun ekranı eskimiş sayılmaz.
        const gorunur = Object.keys(v).some(k => !['icNot', 'sorumlu', 'sira', 'no', 'iz'].includes(k) && JSON.stringify(v[k] ?? null) !== JSON.stringify(e[k] ?? null));
        const y = { ...e, ...v, ...(gorunur ? { guncel: simdi } : {}) };
        const donus = metinDegisti && e.durum === 'onayli'; if (donus) Object.assign(y, await yenidenAc(depo, e, simdi));
        const son = await icerikYaz(e, y);
        if ('tarih' in v && v.tarih !== e.tarih && ['onayda', 'onayli'].includes(e.durum)) await olayYaz({ marka: e.marka, icerik: e.id, tur: 'tarih', metin: `${e.tarih || ''}>${v.tarih || ''}` });
        if (donus) await olayYaz({ marka: e.marka, icerik: e.id, tur: 'yenidenOnay', metin: 'Onaydan sonra metin değişti' });
        return son;
      }
      if (tur === 'teslim' && e.icerik && ['url', 'kapak', 'sira'].some(k => k in v && (v[k] ?? null) !== (e[k] ?? null))) { const i = await depo.al('icerik', e.icerik); if (i) await icerikDegisti(depo, icerikYaz, olayYaz, i, simdi, null); }
      return depo.yaz(tur, { ...e, ...v });
    }
    if (yontem === 'POST' && tur === 'baglanti' && p[2] === 'yenile') return depo.yaz(tur, { ...e, anahtar: kimlik(24) });
    if (yontem === 'DELETE') {
      if (tur === 'icerik') { await depo.icerikSil(e.id); return { tamam: true }; }
      await depo.sil(tur, e.id);
      if (tur === 'teslim' && e.icerik) { const i = await depo.al('icerik', e.icerik); if (i) await icerikDegisti(depo, icerikYaz, olayYaz, i, simdi, null); }
      return { tamam: true };
    }
  }
  throw new Hata(404, 'Aradığınız kayıt bulunamadı. Sayfayı yenileyin.');
}

/** Onaylı içerik değişince yeniden onaya döner. Ay revizyondaysa tek başına gitmez, paketi bekler. */
async function yenidenAc(depo, i, simdi) {
  const rev = (await depo.liste('icerik', { marka: i.marka })).some(x => x.ay === i.ay && x.durum === 'revizyon');
  return rev ? { durum: 'revizyon' } : { durum: 'onayda', gonderim: simdi, isaret: null };
}
/** Görsel değişince eski onay geçersizdir. Revizyondaki içerik ise paket gönderilene dek ekipte kalır. */
async function icerikDegisti(depo, icerikYaz, olayYaz, i, simdi, surum) {
  const y = { ...i, guncel: simdi, ...(i.durum === 'onayli' ? await yenidenAc(depo, i, simdi) : {}) };
  await icerikYaz(i, y);
  if (surum || y.durum !== i.durum) await olayYaz({ marka: i.marka, icerik: i.id, tur: surum ? 'surum' : 'yenidenOnay', metin: surum || 'Onaydan sonra dosyalar değişti', ic: i.durum === 'taslak' });
}
