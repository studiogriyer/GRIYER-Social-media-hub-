// Rapor verisinin tek şeması. Meta, CSV ve elle giriş buraya yazar; eksik değer yazılmaz, sıfır sayılmaz.
//
// raporveri {id:'marka:ay', marka, ay, hesap:{metrik:{d,k,z,not?}}, icerikler:[...], kitle?, cekim?, uyarilar?}
//   d değer, k kaynak ('meta'|'csv'|'elle'), z alındığı an
//   reklamlar:[{id, ad, bas, bit, para, harcama, butce?, icerik?, m:{metrik:değer}, okumalar:[{tarih, m}]}]  reklam sonucu organikten ayrı durur
//   içerik {id, url, tarih, saat, tip, metin, gorsel?, gid?, z, m:{metrik:[değer, kaynak]}}
export const HESAP = {
  erisim: { ad: 'Erişim', ipucu: 'Ay içinde sizi gören hesap sayısı', tekil: true },
  goruntulenme: { ad: 'Görüntülenme', ipucu: 'İçeriklerin toplam görülme sayısı' },
  etkilesim: { ad: 'Etkileşim', ipucu: 'Beğeni, yorum, kaydetme ve paylaşım toplamı' },
  etkilesen: { ad: 'Etkileşen hesap', ipucu: 'İçeriklerinizle etkileşen hesap sayısı', tekil: true },
  begeni: { ad: 'Beğeni' }, yorum: { ad: 'Yorum' }, kaydetme: { ad: 'Kaydetme' }, paylasim: { ad: 'Paylaşım' },
  linkTik: { ad: 'Profil linkine tıklama', ipucu: 'Adres, arama, e-posta ve mesaj düğmeleri' },
  profil: { ad: 'Profil ziyareti' },
  yeniTakip: { ad: 'Yeni takip' }, birakan: { ad: 'Takibi bırakan' },
  takipci: { ad: 'Takipçi', ipucu: 'Ay sonundaki sayı', stok: true },
  disErisim: { ad: 'Takip etmeyenlerden erişim', tekil: true },
  disGor: { ad: 'Takip etmeyenlerden görüntülenme' },
  gorGonderi: { ad: 'Gönderilerden görüntülenme' }, gorReel: { ad: 'Reels görüntülenmesi' }, gorHikaye: { ad: 'Hikâye görüntülenmesi' }, gorReklam: { ad: 'Reklam görüntülenmesi' }
};
/** Reklamın sonuçları, değer sırasıyla. `birim`: birim maliyetin adı; görüntülenmede bin adet üzerinden. */
export const REKLAM = {
  mesaj: { ad: 'Mesaj', soz: 'mesaj', birim: 'mesaj başına' }, takip: { ad: 'Yeni takipçi', soz: 'yeni takipçi', birim: 'takipçi başına' }, profil: { ad: 'Profil ziyareti', soz: 'profil ziyareti', birim: 'ziyaret başına' },
  tik: { ad: 'Link tıklaması', soz: 'link tıklaması', birim: 'tıklama başına' }, erisim: { ad: 'Erişim', soz: 'hesaba ulaştı', birim: 'bin hesap başına', bin: 1 }, goruntulenme: { ad: 'Görüntülenme', soz: 'görüntülenme', birim: 'bin görüntülenme başına', bin: 1 }
};
/** Instagram'ın artık vermediği ilk günleri eksik ay: sayı gösterilir, oran kurulmaz. */
export const EKSIK_AY = 'Ayın ilk günleri eksik';
export const PARA = { USD: 'Dolar', TRY: 'Türk lirası', EUR: 'Euro' };
export const ICERIK = { erisim: 'Erişim', goruntulenme: 'Görüntülenme', etkilesim: 'Etkileşim', begeni: 'Beğeni', yorum: 'Yorum', kaydetme: 'Kaydetme', paylasim: 'Paylaşım', izlemeOrt: 'Ortalama izleme (sn)' };
export const KAYNAK = { meta: 'Meta', csv: 'CSV', elle: 'Elle girildi', icerik: 'İçeriklerin toplamı' };
export const TURLER = ['post', 'carousel', 'reel', 'story'];
export const AY = /^\d{4}-(0[1-9]|1[0-2])$/;

export const ayEkle = (ay, n) => { const [y, a] = ay.split('-').map(Number); return new Date(Date.UTC(y, a - 1 + n, 1)).toISOString().slice(0, 7); };
export const aySonu = ay => new Date(Date.parse(ayEkle(ay, 1) + '-01T00:00:00Z') - 864e5).toISOString().slice(0, 10);
export const gunSayisi = ay => +aySonu(ay).slice(8);
/** Türkiye 2016'dan beri kesintisiz UTC+3. Ay sınırı İstanbul gece yarısıdır; saniye döner. */
export const aySiniri = ay => [ay, ayEkle(ay, 1)].map(a => Date.parse(a + '-01T00:00:00+03:00') / 1000);
export const istanbul = an => { const d = new Date(new Date(an).getTime() + 3 * 36e5).toISOString(); return { tarih: d.slice(0, 10), saat: d.slice(11, 16), ay: d.slice(0, 7) }; };

/** Instagram verisi 48 saate kadar gecikir: ayın çekimi ancak ay kapandıktan iki gün sonra başladıysa kesindir. */
export const kesinlesir = ay => aySiniri(ay)[1] * 1000 + 48 * 36e5;
export const cekimKesin = (c, ay) => !!c?.bitti && Date.parse(c.basla) >= kesinlesir(ay);
const DONEM = ['erisim', 'goruntulenme', 'etkilesim', 'etkilesen', 'begeni', 'yorum', 'kaydetme', 'paylasim', 'linkTik', 'disErisim', 'profil', 'disGor', 'gorGonderi', 'gorReel', 'gorHikaye', 'gorReklam'];
/** Ay bitmeden okunan Instagram toplamı ayın toplamı değildir. */
export const yarimMi = (v, ay = v?.ay) => !!v && ((v.cekim?.basla && Date.parse(v.cekim.basla) < aySiniri(ay)[1] * 1000 && Object.keys(v.hesap).every(k => k === 'takipci' || v.hesap[k].k === 'meta')) || DONEM.some(k => v.hesap[k]?.k === 'meta' && Date.parse(v.hesap[k].z) < aySiniri(ay)[1] * 1000));
/** Yarım okunan ay kıyasa giremez: Instagram'dan gelen dönem toplamları düşer, elle ve CSV girilenler kalır. */
export const yarimiAt = v => yarimMi(v) ? { ...v, yarim: true, hesap: Object.fromEntries(Object.entries(v.hesap).filter(([k, x]) => !DONEM.includes(k) || x.k !== 'meta' || Date.parse(x.z) >= aySiniri(v.ay)[1] * 1000)) } : v;

/** Instagram gönderisinin kalıcı kodu: instagram.com/p/KOD, /reel/KOD, /hesap/p/KOD */
export const igKodu = u => (String(u || '').match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/([\w-]+)/i) || [])[1] || null;

const sayiMi = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
/** Gelen veriyi şemaya indirger; tanınmayan alan ve geçersiz sayı düşer. */
export function hesapTemizle(h, k, z) {
  const c = {};
  for (const ad of Object.keys(HESAP)) {
    const v = h?.[ad]; if (v == null || v === '') continue;
    const d = typeof v === 'object' ? v.d : Number(v); if (sayiMi(d)) c[ad] = { d, k, z, ...(v.not ? { not: String(v.not).slice(0, 120) } : {}) };
  }
  return c;
}
const gunMu = t => /^\d{4}-\d{2}-\d{2}$/.test(t || '') && !isNaN(Date.parse(t)), olculer = m => Object.fromEntries(Object.keys(REKLAM).filter(k => sayiMi(m?.[k])).map(k => [k, m[k]]));
/** Reklam kaydı. Harcaması ve başlangıcı olmayan reklam kaydedilmez. */
export function reklamTemizle(r) {
  if (!gunMu(r?.bas) || !sayiMi(r.harcama) || !r.harcama) return null;
  const okumalar = (Array.isArray(r.okumalar) ? r.okumalar : []).filter(o => gunMu(o?.tarih)).map(o => ({ tarih: o.tarih, m: olculer(o.m) })).sort((a, b) => a.tarih.localeCompare(b.tarih)).slice(-31);
  return { id: String(r.id).slice(0, 40), ad: String(r.ad || 'Reklam').trim().slice(0, 80), bas: r.bas, bit: gunMu(r.bit) && r.bit >= r.bas ? r.bit : null, para: PARA[r.para] ? r.para : 'USD', harcama: r.harcama, ...(sayiMi(r.butce) && r.butce ? { butce: r.butce } : {}), ...(r.icerik ? { icerik: String(r.icerik).slice(0, 80) } : {}), m: olculer(r.m), okumalar, ...(r.k === 'meta' ? { k: 'meta' } : {}) };
}
const guvenli = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; } };
export function icerikTemizle(i, k, z) {
  const m = {};
  for (const ad of Object.keys(ICERIK)) { const v = i?.m?.[ad]; if (sayiMi(v)) m[ad] = [v, k]; }
  const tarih = /^\d{4}-\d{2}-\d{2}$/.test(i?.tarih || '') && !isNaN(Date.parse(i.tarih)) ? i.tarih : null;
  if (!tarih) return null;
  const url = guvenli(i.url);
  return { id: String(i.id || igKodu(url) || `${tarih}-${i.saat || ''}-${String(i.metin || '').slice(0, 24)}`).slice(0, 80), url, tarih, saat: /^\d{2}:\d{2}$/.test(i.saat || '') ? i.saat : null, tip: TURLER.includes(i.tip) ? i.tip : 'post', metin: String(i.metin || '').slice(0, 400), ...(guvenli(i.gorsel) ? { gorsel: i.gorsel } : {}), z, m };
}

/** Yeni gelen, eskiyi yalnız getirdiği alanlarda değiştirir. Elle girilen değeri yalnız elle giriş değiştirir. */
export function birlestirVeri(eski, { hesap = {}, icerikler = [], ...ek }) {
  const v = { ...eski, ...ek, hesap: { ...eski.hesap }, icerikler: [...(eski.icerikler || [])] };
  for (const [ad, y] of Object.entries(hesap)) if (y.k === 'elle' || v.hesap[ad]?.k !== 'elle') v.hesap[ad] = y;
  for (const y of icerikler) {
    const kod = igKodu(y.url), n = v.icerikler.findIndex(e => e.id === y.id || (kod && igKodu(e.url) === kod));
    if (n < 0) { v.icerikler.push(y); continue; }
    const e = v.icerikler[n], dolu = Object.fromEntries(Object.entries(y).filter(([, x]) => x != null && x !== ''));
    v.icerikler[n] = { ...e, ...dolu, id: e.id, m: { ...e.m, ...y.m } };
  }
  v.icerikler.sort((a, b) => (a.tarih + (a.saat || '')).localeCompare(b.tarih + (b.saat || '')));
  return v;
}
