// Meta Business Suite dışa aktarımı ve benzeri tablolar. Tarayıcıda çalışır; sunucuya yalnız şemaya uygun satırlar gider.
import { igKodu } from './sema.js';

export function baytCoz(bayt) {
  const b = new Uint8Array(bayt);
  if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(b);
  // İmzasız UTF-16: baştaki baytların yarısı sıfırdır.
  const ilk = b.slice(0, 400), sifir = p => ilk.filter((x, n) => n % 2 === p && x === 0).length;
  if (ilk.length > 8 && sifir(1) > ilk.length * .35) return new TextDecoder('utf-16le').decode(b);
  if (ilk.length > 8 && sifir(0) > ilk.length * .35) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1254').decode(b); }
}

/** Tırnak içindeki ayırıcı ve satır sonları metne aittir. */
export function tabloCoz(metin) {
  let t = metin.replace(/^\uFEFF/, ''), ayir;
  const sep = t.match(/^"?sep=(.)"?\r?\n/i); if (sep) { ayir = sep[1]; t = t.slice(sep[0].length); }
  if (!ayir) {
    const say = { ',': 0, ';': 0, '\t': 0 }; let tirnak = false, dolu = false;
    for (const c of t) { if (c === '"') tirnak = !tirnak; else if (!tirnak && c in say) say[c]++; else if (!tirnak && c === '\n') { if (dolu && Object.values(say).some(Boolean)) break; } if (c.trim()) dolu = true; }
    ayir = Object.entries(say).sort((a, b) => b[1] - a[1])[0][0];
  }
  const S = []; let s = [], h = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { h += '"'; i++; } else q = false; } else h += c; }
    else if (c === '"' && !h.trim()) { q = true; h = ''; }
    else if (c === ayir) { s.push(h); h = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; s.push(h); S.push(s); s = []; h = ''; }
    else h += c;
  }
  if (h || s.length) { s.push(h); S.push(s); }
  return S.map(x => x.map(y => y.trim())).filter(x => x.some(Boolean));
}

/** 1.234 ve 1,234 bin iki yüz otuz dört; 12,5 on iki buçuk. Boş, "-" ve "N/A" veri yok demektir. */
export function sayiCoz(v) {
  let t = String(v ?? '').trim().replace(/[\s\u00A0\u202F'’]/g, ''); if (!t || /^(-+|–|—|n\/?a|yok|null)$/i.test(t)) return null;
  const c = t.match(/^%?([\d.,]+)(k|b|bin|m|mn|milyon)?%?$/i); if (!c) return null;
  let n = c[1]; const kat = { k: 1e3, b: 1e3, bin: 1e3, m: 1e6, mn: 1e6, milyon: 1e6 }[(c[2] || '').toLowerCase()] || 1;
  const nokta = n.lastIndexOf('.'), virgul = n.lastIndexOf(',');
  if (nokta >= 0 && virgul >= 0) { const on = nokta > virgul ? '.' : ','; n = n.split(on === '.' ? ',' : '.').join('').replace(on, '.'); }
  else if (nokta >= 0 || virgul >= 0) {
    const a = nokta >= 0 ? '.' : ',', p = n.split(a);
    n = kat === 1 && p[0] !== '0' && p[0].length <= 3 && p.slice(1).every(x => x.length === 3) ? p.join('') : p.length === 2 ? p.join('.') : NaN;
  }
  const s = Number(n) * kat; return Number.isFinite(s) ? Math.round(s * 1000) / 1000 : null;
}

const TR_AY = { oca: 1, sub: 2, mar: 3, nis: 4, may: 5, haz: 6, tem: 7, agu: 8, eyl: 9, eki: 10, kas: 11, ara: 12, jan: 1, feb: 2, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
export const sade = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function tarihParca(v) {
  const t = String(v || '').trim(); let c;
  const sa = t.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap]\.?m\.?|öö|ös)?/i); let saat = null;
  if (sa) { let h = +sa[1]; const e = (sa[3] || '').toLowerCase(); if (/^(p|ös)/.test(e) && h < 12) h += 12; if (/^(a|öö)/.test(e) && h === 12) h = 0; if (h < 24) saat = String(h).padStart(2, '0') + ':' + sa[2]; }
  if ((c = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return { y: +c[1], a: +c[2], g: +c[3], saat };
  if ((c = t.match(/^(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})/))) return { bir: +c[1], iki: +c[3], y: +c[4] < 100 ? 2000 + +c[4] : +c[4], nokta: c[2] === '.', saat };
  const s = sade(t); 
  if ((c = s.match(/^(\d{1,2}) ([a-z]{3})[a-z]* (\d{4})/)) && TR_AY[c[2]]) return { y: +c[3], a: TR_AY[c[2]], g: +c[1], saat };
  if ((c = s.match(/^([a-z]{3})[a-z]* (\d{1,2}) (\d{4})/)) && TR_AY[c[1]]) return { y: +c[3], a: TR_AY[c[1]], g: +c[2], saat };
  return null;
}
/** 03/04/2026 iki anlama gelir. Sıra sütunun tamamından çıkarılır; çıkmazsa seçilen aya daha çok satır düşüren sıra seçilir. */
export function tarihSutunu(degerler, { ay, ingilizce } = {}) {
  const P = degerler.map(tarihParca), B = P.filter(p => p?.bir != null);
  let gunOnce = null;
  if (B.some(p => p.nokta) || B.some(p => p.bir > 12)) gunOnce = true; else if (B.some(p => p.iki > 12)) gunOnce = false;
  let belirsiz = false;
  if (gunOnce === null && B.length) {
    const say = g => B.filter(p => `${p.y}-${String(g ? p.iki : p.bir).padStart(2, '0')}` === ay).length, d = say(true), m = say(false);
    belirsiz = d === m; gunOnce = d === m ? !ingilizce : d > m;
  }
  return { gunOnce, belirsiz, tarihler: P.map(p => {
    if (!p) return null; const a = p.a ?? (gunOnce ? p.iki : p.bir), g = p.g ?? (gunOnce ? p.bir : p.iki), t = `${p.y}-${String(a).padStart(2, '0')}-${String(g).padStart(2, '0')}`, d = new Date(t + 'T00:00:00Z');
    return !isNaN(d) && d.toISOString().slice(0, 10) === t ? { tarih: t, saat: p.saat } : null;
  }) };
}

export const ALANLAR = { tarih: 'Yayın zamanı', metin: 'Metin', url: 'Gönderi linki', id: 'Gönderi kimliği', tip: 'Tür', erisim: 'Erişim', goruntulenme: 'Görüntülenme', begeni: 'Beğeni', yorum: 'Yorum', kaydetme: 'Kaydetme', paylasim: 'Paylaşım', etkilesim: 'Etkileşim toplamı' };
const ES = {
  tarih: ['publish time', 'published', 'post time', 'date published', 'created time', 'yayinlanma zamani', 'yayinlanma tarihi', 'yayin tarihi', 'yayin zamani', 'yayimlanma zamani', 'olusturulma tarihi', 'paylasim tarihi', 'paylasilma zamani'],
  metin: ['description', 'caption', 'title', 'post message', 'aciklama', 'aciklama metni', 'baslik', 'metin', 'gonderi metni'],
  url: ['permalink', 'post url', 'link', 'url', 'kalici baglanti', 'sabit baglanti', 'baglanti', 'gonderi baglantisi', 'gonderi linki'],
  id: ['post id', 'media id', 'gonderi kimligi', 'gonderi no', 'gonderi id'],
  tip: ['post type', 'media type', 'type', 'content type', 'gonderi turu', 'icerik turu', 'tur', 'medya turu'],
  erisim: ['reach', 'accounts reached', 'erisim', 'erisilen hesaplar', 'erisilen hesap', 'post reach', 'erisim sayisi'],
  goruntulenme: ['views', 'impressions', 'plays', 'goruntulenme', 'goruntulemeler', 'goruntuleme', 'goruntulenmeler', 'goruntulenme sayisi', 'goruntuleme sayisi', 'izlenme', 'gosterimler'],
  begeni: ['likes', 'reactions', 'like count', 'begeni', 'begeniler', 'begenmeler', 'begenme sayisi', 'begeni sayisi', 'ifadeler'],
  yorum: ['comments', 'comment count', 'yorum', 'yorumlar', 'yorum sayisi'],
  kaydetme: ['saves', 'saved', 'kaydetme', 'kaydetmeler', 'kaydedilenler', 'kaydedilme', 'kaydetme sayisi', 'kaydedilme sayisi', 'kayitlar'],
  paylasim: ['shares', 'share count', 'paylasim', 'paylasimlar', 'paylasma sayisi', 'paylasim sayisi', 'paylasmalar'],
  etkilesim: ['interactions', 'total interactions', 'engagement', 'content interactions', 'etkilesim', 'etkilesimler', 'toplam etkilesim', 'icerik etkilesimleri']
};
/** @param hatirlanan {sadeBaşlık: alan} markada saklı elle eşleme; 'yok' = kullanma */
export function eslemeBul(basliklar, hatirlanan = {}) {
  const e = {};
  basliklar.forEach((b, n) => { const h = hatirlanan[sade(b)]; if (h && h in ALANLAR && !(h in e)) e[h] = n; });
  for (const [alan, adlar] of Object.entries(ES)) if (!(alan in e)) for (const a of adlar) { const n = basliklar.findIndex(b => sade(b) === a && !hatirlanan[a]); if (n >= 0) { e[alan] = n; break; } }
  return e;
}
const tipCoz = (v, url) => { const t = sade(v); return /story|hikaye/.test(t) ? 'story' : /reel|video/.test(t) || /\/reels?\//.test(url || '') ? 'reel' : /carousel|album|kaydirmali|dongu/.test(t) ? 'carousel' : 'post'; };

/** Tablodan içerik satırları. Okunamayan satır sessizce düşmez, sayılır. */
export function icerikOku(tablo, { ay, hatirlanan, esleme } = {}) {
  // Başlık satırı: ilk 10 satırda en çok alan tanınan.
  const skor = tablo.slice(0, 10).map(s => Object.keys(eslemeBul(s, hatirlanan)).length), bas = Math.max(0, skor.indexOf(Math.max(...skor, 0)));
  const basliklar = tablo[bas] || [], S = tablo.slice(bas + 1), e = esleme || eslemeBul(basliklar, hatirlanan), al = (s, a) => (a in e ? s[e[a]] ?? '' : '');
  const T = tarihSutunu(S.map(s => al(s, 'tarih')), { ay, ingilizce: basliklar.some(b => /^(publish time|reach|permalink|post type)$/i.test(b)) });
  const icerikler = [], atlanan = { tarihsiz: 0, facebook: 0 };
  S.forEach((s, n) => {
    const url = al(s, 'url'); if (/facebook\.com|fb\.watch/.test(url)) { atlanan.facebook++; return; }
    if (!T.tarihler[n]) { atlanan.tarihsiz++; return; }
    const m = {}; for (const k of ['erisim', 'goruntulenme', 'begeni', 'yorum', 'kaydetme', 'paylasim', 'etkilesim']) { const v = sayiCoz(al(s, k)); if (v != null) m[k] = v; }
    // Excel uzun kimlikleri 1,78E+16 biçimine çevirir; böyle bir kimlik ayırt edici değildir.
    const id = al(s, 'id'); icerikler.push({ id: igKodu(url) || (/^\d{6,}$/.test(id) ? id : null), url: url || null, ...T.tarihler[n], tip: tipCoz(al(s, 'tip'), url), metin: al(s, 'metin'), m });
  });
  const kullanilan = new Set(Object.values(e));
  return { basliklar, esleme: e, icerikler, atlanan, tarihBelirsiz: T.belirsiz, gunOnce: T.gunOnce, tanimayan: basliklar.map((b, n) => ({ b, n })).filter(x => x.b && !kullanilan.has(x.n) && S.some(s => sayiCoz(s[x.n]) != null)).map(x => x.b), eksik: Object.keys(ALANLAR).filter(a => !(a in e)) };
}

const GUNLUK = { views: 'goruntulenme', goruntulemeler: 'goruntulenme', goruntulenme: 'goruntulenme', 'instagram profile visits': 'profil', 'profile visits': 'profil', visits: 'profil', ziyaretler: 'profil', 'instagram profil ziyaretleri': 'profil', follows: 'yeniTakip', 'instagram follows': 'yeniTakip', 'new followers': 'yeniTakip', takipler: 'yeniTakip', 'yeni takipciler': 'yeniTakip', interactions: 'etkilesim', 'content interactions': 'etkilesim', etkilesimler: 'etkilesim', 'icerik etkilesimleri': 'etkilesim', 'link clicks': 'linkTik', 'baglanti tiklamalari': 'linkTik' };
/** Genel bakış dışa aktarımı: başlık + tarih/değer blokları. Günlük erişim toplanamaz (aynı kişi iki kez sayılır), o yüzden alınmaz. */
export function gunlukOku(tablo, ay) {
  const hesap = {}, atlanan = []; let ad = null;
  for (let n = 0; n < tablo.length; n++) {
    const dolu = tablo[n].filter(Boolean);
    if (dolu.length === 1 && !tarihParca(dolu[0])) { ad = dolu[0]; continue; }
    if (!ad || !/^(date|tarih)$/.test(sade(tablo[n][0]))) continue;
    const S = []; while (tablo[n + 1] && tarihParca(tablo[n + 1][0])) S.push(tablo[++n]);
    const T = tarihSutunu(S.map(s => s[0]), { ay }), alan = GUNLUK[sade(ad)]; if (!alan) { atlanan.push(ad); ad = null; continue; }
    const v = S.filter((_, i) => T.tarihler[i]?.tarih.startsWith(ay)).map(s => sayiCoz(s[1])).filter(x => x != null);
    if (v.length) hesap[alan] = v.reduce((a, b) => a + b, 0); ad = null;
  }
  return { hesap, atlanan };
}
