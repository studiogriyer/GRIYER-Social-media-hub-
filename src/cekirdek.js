// Hub'ın bütün iş kuralları. Depodan ve ortamdan bağımsızdır; Worker da demo da bunu çağırır.
import { baglantiCoz, guvenliUrl } from './baglanti.js';

export const DURUMLAR = ['taslak', 'onayda', 'revizyon', 'onayli', 'yayinda'];
export const TIPLER = ['post', 'carousel', 'reel', 'story'];
const EKIP_TURLERI = {
  marka: { ad: 120, hesap: 60, kisi: 120, dil: 5, revizyonHakki: 'sayi', aylikHedef: 'nesne', odak: 'nesne', sutunlar: 'nesne', ton: 2000, kitle: 2000, hesaplar: 'nesne', arsiv: 'mantik', raporAyar: 'nesne' },
  icerik: { ay: 7, tarih: 10, saat: 5, tip: 12, baslik: 200, metin: 6000, metin2: 6000, platform: 'nesne', sutun: 80, icNot: 4000, kredi: 1000, yayinUrl: 'url', sorumlu: 80, sira: 'sayi' },
  teslim: { icerik: 40, surum: 'sayi', sira: 'sayi', url: 'url', baslik: 200, bolum: 60, erisim: 20, aciklama: 1000, kapak: 'url' },
  etkinlik: { tarih: 10, bitis: 10, belirsiz: 60, ad: 200, yer: 200, not: 2000 },
  baglanti: { ad: 120, rol: 10 }
};

export class Hata extends Error { constructor(kod, mesaj) { super(mesaj); this.kod = kod; } }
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
    else if (t === 'sayi') { c[k] = Number(v); yok(Number.isFinite(c[k]), k + ' sayı olmalı'); }
    else if (t === 'mantik') c[k] = !!v;
    else if (t === 'url') { const u = guvenliUrl(v); yok(u, 'Geçerli bir bağlantı yapıştırın (https://…)'); c[k] = u.href; }
    else { yok(JSON.stringify(v).length < 20000, k + ' çok uzun'); c[k] = v; }
  }
  if (c.ay) yok(/^\d{4}-(0[1-9]|1[0-2])$/.test(c.ay), 'Ay YYYY-AA biçiminde olmalı');
  for (const k of ['tarih', 'bitis']) if (c[k]) yok(/^\d{4}-\d{2}-\d{2}$/.test(c[k]) && !isNaN(Date.parse(c[k])), 'Tarih geçersiz');
  if (c.tip) yok(TIPLER.includes(c.tip), 'Bilinmeyen içerik türü');
  if (c.rol) yok(['onay', 'izle'].includes(c.rol), 'Bilinmeyen rol');
  return c;
}

export const guncelSurum = (teslimler, icerikId) => teslimler.reduce((m, t) => (t.icerik === icerikId && (t.surum || 1) > m ? t.surum || 1 : m), 0);

/** Ekip panosu ve müşteri "Şimdi" ekranı aynı özeti kullanır. */
export function markaOzeti(b, bugun) {
  const say = d => b.icerikler.filter(i => i.durum === d).length;
  const onayda = b.icerikler.filter(i => i.durum === 'onayda');
  const enEski = onayda.map(i => i.gonderim).filter(Boolean).sort()[0] || null;
  return {
    taslak: say('taslak'), onayda: onayda.length, revizyon: say('revizyon'), onayli: say('onayli'), yayinda: say('yayinda'),
    geciken: b.icerikler.filter(i => i.tarih && i.tarih < bugun && i.durum !== 'yayinda').length,
    enEski,
    siradaki: b.icerikler.filter(i => i.tarih && i.tarih >= bugun && i.durum !== 'yayinda').sort((a, c) => a.tarih.localeCompare(c.tarih))[0]?.tarih || null,
    kirik: b.teslimler.filter(t => t.kirik || t.erisim === 'kapali').length
  };
}

const TOPLULUK = ['icerik', 'teslim', 'olay', 'etkinlik', 'rapor', 'baglanti', 'donem'];
async function paket(depo, marka) {
  const [icerikler, teslimler, olaylar, etkinlikler, raporlar, baglantilar, donemler] = await Promise.all(TOPLULUK.map(t => depo.liste(t, { marka })));
  return { icerikler, teslimler, olaylar, etkinlikler, raporlar, baglantilar, donemler };
}

/** Müşteriye giden paket: taslak, iç not, anahtar ve yayımlanmamış rapor asla çıkmaz. */
function musteriPaketi(b) {
  const gorunen = b.icerikler.filter(i => i.durum !== 'taslak');
  const idler = new Set(gorunen.map(i => i.id));
  return {
    icerikler: gorunen.map(({ icNot, sorumlu, ...i }) => i),
    teslimler: b.teslimler.filter(t => !t.icerik || idler.has(t.icerik)).map(({ erisim, kirik, ...t }) => t),
    olaylar: b.olaylar.filter(o => !o.ic && (!o.icerik || idler.has(o.icerik))),
    etkinlikler: b.etkinlikler,
    raporlar: b.raporlar.filter(r => r.durum === 'yayinda').map(r => r.yayin || r),
    donemler: b.donemler,
    baglantilar: []
  };
}
const musteriMarkasi = ({ raporAyar, arsiv, ...m }) => m;

/**
 * @param kim {rol:'ekip'|'onay'|'izle', ad, marka?, baglanti?}
 * @param ek  {simdi?:()=>Date, erisimDene?:(url)=>Promise<string>, uzantilar?:[]}
 */
export async function istek(depo, kim, yontem, yol, govde = {}, ek = {}) {
  const simdi = (ek.simdi ? ek.simdi() : new Date()).toISOString(), bugun = simdi.slice(0, 10);
  const p = yol.split('/').filter(Boolean), ekip = kim.rol === 'ekip';
  govde = govde && typeof govde === 'object' ? govde : {};
  const olayYaz = o => depo.yaz('olay', { id: kimlik(), zaman: simdi, kim: kim.ad, rol: ekip ? 'ekip' : 'musteri', ...o });
  const markaDenetle = async id => { yok(ekip || kim.marka === id, 'Bu markaya erişiminiz yok', 403); const m = await depo.al('marka', id); yok(m, 'Marka bulunamadı', 404); return m; };

  for (const u of ek.uzantilar || []) { const s = await u({ depo, kim, yontem, p, govde, simdi, bugun, ekip, markaDenetle, olayYaz, paket }); if (s !== undefined) return s; }

  if (yontem === 'GET' && p[0] === 'ben') return { rol: kim.rol, ad: kim.ad, marka: kim.marka || null };

  if (yontem === 'GET' && p[0] === 'marka' && p[1]) {
    const marka = await markaDenetle(p[1]), b = await paket(depo, p[1]);
    if (ekip) return { marka, ...b, ozet: markaOzeti(b, bugun), bugun };
    if (kim.baglanti) {
      const k = await depo.al('baglanti', kim.baglanti);
      if (k && (k.sonGiris || '').slice(0, 10) !== bugun) await depo.yaz('baglanti', { ...k, sonGiris: simdi, gun: (k.gun || 0) + 1 });
    }
    return { marka: musteriMarkasi(marka), ...musteriPaketi(b), bugun };
  }

  if (yontem === 'POST' && p[0] === 'icerik' && p[2] === 'olay') {
    const i = await depo.al('icerik', p[1]); yok(i, 'İçerik bulunamadı', 404);
    await markaDenetle(i.marka);
    yok(ekip || i.durum !== 'taslak', 'İçerik bulunamadı', 404);
    const { tur } = govde, metin = String(govde.metin || '').trim().slice(0, 4000);
    const teslimler = (await depo.liste('teslim', { marka: i.marka })), surum = guncelSurum(teslimler, i.id);
    if (tur === 'yorum') {
      yok(metin, 'Not boş olamaz');
      return { olay: await olayYaz({ marka: i.marka, icerik: i.id, tur, metin, surum, ic: ekip && !!govde.ic }), icerik: i };
    }
    yok(tur === 'onay' || tur === 'revizyon', 'Bilinmeyen işlem');
    yok(kim.rol !== 'izle', 'Bu link yalnız görüntüleme içindir', 403);
    yok(['onayda', 'onayli', 'revizyon'].includes(i.durum), 'Bu içerik karar beklemiyor', 409);
    // Karar, ekranda görülen sürüme aittir.
    yok(Number(govde.surum || 0) === surum, 'Siz bakarken yeni bir sürüm eklendi. Yenisini görüp tekrar karar verin.', 409);
    yok(!govde.guncel || govde.guncel === i.guncel, 'Siz bakarken içerik güncellendi. Son hâlini görüp tekrar karar verin.', 409);
    if (tur === 'revizyon') yok(metin, 'Neyin değişmesini istediğinizi kısaca yazın');
    const o = { marka: i.marka, icerik: i.id, tur, metin, surum };
    if (ekip) o.adina = String(govde.adina || '').slice(0, 120) || 'Müşteri';
    const olay = await olayYaz(o);
    const y = { ...i, durum: tur === 'onay' ? 'onayli' : 'revizyon', karar: simdi };
    if (tur === 'revizyon') y.revizyonSayisi = (i.revizyonSayisi || 0) + 1;
    return { olay, icerik: await depo.yaz('icerik', y) };
  }

  // Ayın briefi: müşteri yazar; odak ve plan klasörü ekiptedir.
  if (yontem === 'PUT' && p[0] === 'donem' && p[1]) {
    const [marka, ay] = [p[1], p[2]]; await markaDenetle(marka); yok(/^\d{4}-(0[1-9]|1[0-2])$/.test(ay || ''), 'Ay geçersiz');
    yok(kim.rol !== 'izle', 'Bu link yalnız görüntüleme içindir', 403);
    const id = marka + ':' + ay, e = (await depo.al('donem', id)) || { id, marka, ay }, y = { ...e };
    if ('brief' in govde) { y.brief = String(govde.brief || '').slice(0, 6000); y.briefKim = kim.ad; y.briefZaman = simdi; }
    if (ekip && 'odak' in govde) y.odak = String(govde.odak || '').slice(0, 1000);
    if (ekip && 'klasor' in govde) { const u = govde.klasor ? guvenliUrl(govde.klasor) : null; yok(!govde.klasor || u, 'Geçerli bir bağlantı yapıştırın (https://…)'); y.klasor = u ? u.href : null; }
    return depo.yaz('donem', y);
  }

  // Müşteri "önizleme açılmıyor" der; ekip ekranında işaretlenir.
  if (yontem === 'POST' && p[0] === 'teslim' && p[2] === 'kirik') {
    const t = await depo.al('teslim', p[1]); yok(t, 'Teslim bulunamadı', 404); await markaDenetle(t.marka);
    if (t.icerik && !ekip) yok((await depo.al('icerik', t.icerik))?.durum !== 'taslak', 'Teslim bulunamadı', 404);
    await depo.yaz('teslim', { ...t, kirik: simdi }); return { tamam: true };
  }

  // ---- buradan sonrası yalnız ekip ----
  yok(ekip, 'Bulunamadı', 404);

  if (yontem === 'GET' && p[0] === 'markalar') {
    const [markalar, ...t] = await Promise.all([depo.liste('marka'), ...TOPLULUK.map(x => depo.liste(x))]);
    const [ic, te, , , ra, ba] = t;
    return { bugun, markalar: markalar.map(m => ({
      ...m, ozet: markaOzeti({ icerikler: ic.filter(x => x.marka === m.id), teslimler: te.filter(x => x.marka === m.id) }, bugun),
      sonGiris: ba.filter(x => x.marka === m.id).map(x => x.sonGiris).filter(Boolean).sort().pop() || null,
      raporTaslak: ra.filter(x => x.marka === m.id && x.durum !== 'yayinda').length
    })) };
  }
  if (yontem === 'GET' && p[0] === 'yedek') return { surum: 1, zaman: simdi, kayitlar: Object.fromEntries(await Promise.all(['marka', ...TOPLULUK].map(async t => [t, await depo.liste(t)]))) };

  if (yontem === 'POST' && p[0] === 'erisim') {
    const c = baglantiCoz(govde.url); yok(c, 'Geçerli bir bağlantı yapıştırın (https://…)');
    return { erisim: ek.erisimDene ? await ek.erisimDene(c) : 'bilinmiyor' };
  }

  if (yontem === 'POST' && p[0] === 'marka' && !p[1]) {
    const v = temizle('marka', govde); yok(v.ad, 'Marka adı gerekli');
    const m = await depo.yaz('marka', { id: kimlik(), revizyonHakki: 2, ...v, olusturma: simdi });
    await depo.yaz('baglanti', { id: kimlik(), marka: m.id, ad: v.kisi || 'Onaylayan', rol: 'onay', anahtar: kimlik(24), olusturma: simdi });
    return m;
  }
  if (yontem === 'PUT' && p[0] === 'marka' && p[1]) { const m = await markaDenetle(p[1]), v = temizle('marka', govde); yok(!('ad' in v) || v.ad, 'Marka adı gerekli'); return depo.yaz('marka', { ...m, ...v }); }
  if (yontem === 'DELETE' && p[0] === 'marka' && p[1]) {
    const m = await markaDenetle(p[1]); yok(govde.onay === m.ad, 'Silmek için marka adını yazın');
    await depo.markaSil(m.id); await depo.sil('marka', m.id); return { tamam: true };
  }

  // Seçilen taslakları tek seferde müşteriye açar.
  if (yontem === 'POST' && p[0] === 'marka' && p[2] === 'gonder') {
    await markaDenetle(p[1]); const sonuc = [];
    for (const id of [].concat(govde.idler || []).slice(0, 200)) {
      const i = await depo.al('icerik', id);
      if (i && i.marka === p[1] && (i.durum === 'taslak' || i.durum === 'revizyon')) { await olayYaz({ marka: p[1], icerik: id, tur: 'gonderim', metin: '' }); sonuc.push(await depo.yaz('icerik', { ...i, durum: 'onayda', gonderim: simdi, guncel: simdi })); }
    }
    return { icerikler: sonuc };
  }
  // Bir ayı toplu kurar: satır başına bir içerik, varsa linkleriyle.
  if (yontem === 'POST' && p[0] === 'marka' && p[2] === 'toplu') {
    await markaDenetle(p[1]); const s = [], t = [];
    const satirlar = [].concat(govde.satirlar || []); yok(satirlar.length && satirlar.length <= 100, '1–100 satır ekleyebilirsiniz');
    const hazir = satirlar.map((x, n) => ({ v: temizle('icerik', { ...x, sira: x.sira ?? n }), l: [].concat(x.linkler || []).slice(0, 20).map((url, k) => temizle('teslim', { url, sira: k })) }));
    for (const { v, l } of hazir) {
      yok(v.ay, 'Ay gerekli');
      const i = await depo.yaz('icerik', { id: kimlik(), marka: p[1], tip: 'post', ...v, durum: 'taslak', olusturma: simdi, guncel: simdi }); s.push(i);
      for (const k of l) t.push(await depo.yaz('teslim', { id: kimlik(), marka: p[1], ...k, icerik: i.id, surum: 1, olusturma: simdi }));
    }
    return { icerikler: s, teslimler: t };
  }

  if (yontem === 'POST' && p[0] === 'icerik' && p[2] === 'durum') {
    const i = await depo.al('icerik', p[1]); yok(i, 'İçerik bulunamadı', 404); yok(DURUMLAR.includes(govde.durum), 'Bilinmeyen durum');
    yok(govde.durum !== 'onayli', 'Onay, "Onayı kaydet" ile kimin verdiği yazılarak işlenir');
    if (govde.durum === i.durum) return i;
    await olayYaz({ marka: i.marka, icerik: i.id, tur: 'durum', metin: govde.durum, ic: govde.durum === 'taslak' });
    return depo.yaz('icerik', { ...i, durum: govde.durum, guncel: simdi, ...(govde.durum === 'onayda' ? { gonderim: simdi } : {}) });
  }

  const tur = p[0];
  if (['icerik', 'teslim', 'etkinlik', 'baglanti'].includes(tur)) {
    if (yontem === 'POST' && !p[1]) {
      await markaDenetle(govde.marka); const v = temizle(tur, govde);
      let yeni = { id: kimlik(), marka: govde.marka, ...v, olusturma: simdi };
      if (tur === 'icerik') { yok(v.ay, 'Ay gerekli'); yok(v.baslik, 'Başlık gerekli'); yeni = { tip: 'post', ...yeni, durum: 'taslak', guncel: simdi }; }
      if (tur === 'etkinlik') yok(v.ad && (v.tarih || v.belirsiz), 'Ad ve tarih (ya da "tahmini zaman") gerekli');
      if (tur === 'baglanti') { yok(v.ad, 'Kişi adı gerekli'); yeni = { rol: 'onay', ...yeni, anahtar: kimlik(24) }; }
      if (tur === 'teslim') {
        yok(v.url, 'Bağlantı gerekli');
        if (v.icerik) {
          const i = await depo.al('icerik', v.icerik); yok(i && i.marka === govde.marka, 'İçerik bulunamadı', 404);
          const mevcut = guncelSurum(await depo.liste('teslim', { marka: i.marka }), i.id);
          yeni.surum = govde.yeniSurum ? mevcut + 1 : Math.max(mevcut, 1);
          await icerikDegisti(depo, olayYaz, i, simdi, govde.yeniSurum && mevcut ? `v${yeni.surum}` : null);
        }
      }
      return depo.yaz(tur, yeni);
    }
    const e = p[1] && await depo.al(tur, p[1]); yok(e, 'Kayıt bulunamadı', 404);
    if (yontem === 'PUT') {
      const v = temizle(tur, govde); if (tur === 'teslim') { delete v.icerik; delete v.surum; if ('url' in v) { yok(v.url, 'Bağlantı gerekli'); v.kirik = null; } }
      if (tur === 'icerik') {
        yok(!('baslik' in v) || v.baslik, 'Başlık gerekli'); yok(!('ay' in v) || v.ay, 'Ay gerekli');
        // Onaylanmış metin sessizce değişmez: değişirse yeniden onaya döner.
        const metinDegisti = ['metin', 'metin2'].some(k => k in v && (v[k] || '') !== (e[k] || ''));
        const y = { ...e, ...v, guncel: simdi };
        if (metinDegisti && e.durum === 'onayli') { y.durum = 'onayda'; y.gonderim = simdi; await olayYaz({ marka: e.marka, icerik: e.id, tur: 'yenidenOnay', metin: 'Onaydan sonra metin değişti' }); }
        return depo.yaz(tur, y);
      }
      if (tur === 'teslim' && v.url && v.url !== e.url && e.icerik) { const i = await depo.al('icerik', e.icerik); if (i) await icerikDegisti(depo, olayYaz, i, simdi, null); }
      return depo.yaz(tur, { ...e, ...v });
    }
    if (yontem === 'POST' && tur === 'baglanti' && p[2] === 'yenile') return depo.yaz(tur, { ...e, anahtar: kimlik(24), sonGiris: null });
    if (yontem === 'DELETE') {
      await depo.sil(tur, e.id);
      if (tur === 'icerik') for (const t of ['teslim', 'olay']) for (const k of await depo.liste(t, { marka: e.marka })) if (k.icerik === e.id) await depo.sil(t, k.id);
      return { tamam: true };
    }
  }
  throw new Hata(404, 'Bulunamadı');
}

/** Görsel değişince eski onay geçersizdir; revizyon da kendiliğinden yeniden onaya döner. */
async function icerikDegisti(depo, olayYaz, i, simdi, surum) {
  const y = { ...i, guncel: simdi };
  if (i.durum === 'onayli' || (i.durum === 'revizyon' && surum)) { y.durum = 'onayda'; y.gonderim = simdi; }
  if (surum || y.durum !== i.durum) await olayYaz({ marka: i.marka, icerik: i.id, tur: surum ? 'surum' : 'yenidenOnay', metin: surum || 'Onaydan sonra görsel değişti', ic: i.durum === 'taslak' });
  await depo.yaz('icerik', y);
}
