// Aylık plan: Drive klasörü + plan PDF'i -> içerik listesi. Tarayıcıdan ve ağdan bağımsız mantık; okuma işi arayuz/plan.js'te.
const AYLAR = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
const cozHtml = s => s.replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
/** Harf farklarını (ş/s, ı/i, birleşik ve ayrık yazım) yok sayan sade hâl. */
export const duz = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ıİ]/g, 'i').toLowerCase();

/** Drive'ın herkese açık klasör görünümünü listeye çevirir; klasör okunamadıysa null. */
export function klasorCoz(h) {
  if (!/flip-entries|class="flip-/.test(h)) return null;
  const l = [];
  for (const b of h.split('<div class="flip-entry"').slice(1)) {
    const id = (b.match(/id="entry-([\w-]+)"/) || [])[1], ad = (b.match(/flip-entry-title">([\s\S]*?)<\/div>/) || [])[1];
    if (id && ad) l.push({ id, ad: cozHtml(ad).normalize('NFC'), klasor: /drive\/folders\//.test((b.match(/href="([^"]+)"/) || [])[1] || '') });
  }
  return { ad: cozHtml((h.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || ''), l };
}
const uzanti = ad => (ad.match(/\.(\w{2,5})\s*$/) || [])[1]?.toLowerCase() || '';
export const cinsi = ad => { const u = uzanti(ad); return /^(mp4|mov|m4v|webm|avi)$/.test(u) ? 'video' : /^(jpe?g|png|webp|gif|heic|tiff?)$/.test(u) ? 'gorsel' : u === 'pdf' ? 'pdf' : 'diger'; };
/** Birden çok PDF varsa adında “plan”, ay ya da sürüm geçen en yeni sürüm. */
export function planSec(l) {
  const puan = f => { const a = duz(f.ad), v = +(a.match(/v\s*_?(\d+)/) || [])[1] || 0; return (/plan|icerik/.test(a) ? 100 : 0) + (AYLAR.some(x => a.includes(duz(x))) ? 50 : 0) + v; };
  return l.filter(f => !f.klasor && cinsi(f.ad) === 'pdf').sort((a, b) => puan(b) - puan(a))[0] || null;
}
/** “Marka_Ekim_2026_v2.pdf” -> 2026-10 */
export function ayBul(metin) {
  const a = duz(metin), n = AYLAR.findIndex(x => new RegExp(`(^|[^a-z])${duz(x)}([^a-z]|$)`).test(a)), y = (a.match(/(?:^|\D)(20\d\d)(?:\D|$)/) || [])[1];
  return n >= 0 && y ? `${y}-${String(n + 1).padStart(2, '0')}` : null;
}

/* ---- görseller ---- */
/** Zeminden ayrılan büyük dikdörtgenler. p: RGBA, küçültülmüş sayfa. Yazı satırları boyuna takılır, elenir. */
export function kutular(p, w, h, { enAz = [.05, .08], esik = 22 } = {}) {
  const z = [p[0], p[1], p[2]], dolu = new Uint8Array(w * h), g = new Uint8Array(w * h);
  for (let i = 0, k = 0; i < w * h; i++, k += 4) if (Math.max(Math.abs(p[k] - z[0]), Math.abs(p[k + 1] - z[1]), Math.abs(p[k + 2] - z[2])) > esik) dolu[i] = 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (dolu[y * w + x]) for (let b = Math.max(0, y - 1); b <= Math.min(h - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(w - 1, x + 1); a++) g[b * w + a] = 1;
  let K = []; const yigin = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (g[i] !== 1) continue; let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; yigin[n++] = i; g[i] = 2;
    while (n) { const j = yigin[--n], x = j % w, y = (j - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x && g[j - 1] === 1) { g[j - 1] = 2; yigin[n++] = j - 1; } if (x < w - 1 && g[j + 1] === 1) { g[j + 1] = 2; yigin[n++] = j + 1; } if (y && g[j - w] === 1) { g[j - w] = 2; yigin[n++] = j - w; } if (y < h - 1 && g[j + w] === 1) { g[j + w] = 2; yigin[n++] = j + w; } }
    if (x1 - x0 > 8 && y1 - y0 > 8) K.push({ x0, y0, x1: x1 + 1, y1: y1 + 1 });
  }
  // Görselin içindeki ayrık parçalar büyük kutuya katılır.
  for (let d = true; d;) { d = false; for (let i = 0; i < K.length && !d; i++) for (let j = i + 1; j < K.length; j++) { const a = K[i], b = K[j]; if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) { K[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }; K.splice(j, 1); d = true; break; } } }
  K = K.filter(k => k.x1 - k.x0 >= w * enAz[0] && k.y1 - k.y0 >= h * enAz[1]);
  // Okuma sırası: satır satır, soldan sağa.
  const s = [], L = K.sort((a, b) => a.y0 - b.y0);
  for (const k of L) { const r = s.find(r => k.y0 < r[0].y0 + (r[0].y1 - r[0].y0) / 2); if (r) r.push(k); else s.push([k]); }
  return s.flatMap(r => r.sort((a, b) => a.x0 - b.x0));
}

/* ---- metin ---- */
const OZEL = /[ışğçöüİŞĞÇÖÜ]/g, say = s => (s.match(OZEL) || []).length;
const yakin = (a, b) => { const x = duz(a), y = duz(b); if (x === y) return true; if (x.length !== y.length || x.length < 5) return false; let f = 0; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) f++; return f <= 1; };
/** İki okumayı sözcük sözcük birleştirir: ana okuma yabancı adlarda, yalnız Türkçe okuma ş, ı, ğ, ç harflerinde iyidir. */
export function birlestir(ana, tr) {
  return ana.map(l => {
    const e = tr.find(t => Math.min(t.y1, l.y1) - Math.max(t.y0, l.y0) > (l.y1 - l.y0) / 2); if (!e) return l;
    const a = l.text.trim().split(/\s+/), b = e.text.trim().split(/\s+/); if (a.length !== b.length) return l;
    return { ...l, text: a.map((s, n) => !/ñ|^[#@]/.test(s) && s !== s.toUpperCase() && say(b[n]) > say(s) && yakin(s, b[n]) ? b[n] : s).join(' ') };
  });
}
const BASLIK = /^\W*(\d{1,2})[\s_.:-]*(?:[iıİI1l|]{0,2}[çcg]erik|content)\s*(?:metni?|g[öo]rseli?|text|visual)?/iu;
/** Satırları (text, y0, y1, conf) numaraya, paragraflı metne ve ekip notuna ayırır. */
const tani = t => {
  t = t.replace(/^[([{]?[OA0Q©]?(?<=^[([{][OA0Q©]|^©)(?=[a-z][\w.]{3,}$)/, '@');
  if (/#\p{L}/u.test(t)) t = t.split(' ').map(s => s.replace(/^[H+4#](?=\p{Lu})|^#0(?=\p{Ll})/u, m => (m === '#0' ? '#O' : '#')).replace(/İ/g, 'I')).join(' ');
  return t.replace(/\b(uni|techni|anti|bouti|mysti|criti|physi)gue(s?)\b/gi, '$1que$2').replace(/GRİYER/g, 'GRIYER');
};
/** Aynı ad etikette ya da başka yerde doğru okunduysa oradan düzeltilir (Vasguez/Vasquez). */
const quDuzelt = m => { const q = new Set((duz(m).match(/[a-z]*qu[a-z]*/g) || [])); m = m.replace(/\p{Lu}*İ\p{Lu}*/gu, s => (s.length > 1 && new RegExp('#' + s.replace(/İ/g, 'I') + '(?![\\p{L}])', 'u').test(m) ? s.replace(/İ/g, 'I') : s)); return q.size ? m.replace(/\p{L}*gu\p{L}*/gu, s => { const k = duz(s).replace('gu', 'qu'); return [...q].some(x => x === k || x.endsWith(k) && k.length > 5) ? s.replace('gu', 'qu') : s; }) : m; };
export function metinCoz(satirlar) {
  let no = null, once = null, metin = ''; const L = satirlar.map(l => ({ ...l, text: l.text.replace(/\s+/g, ' ').trim() })).filter(l => l.text).sort((a, b) => a.y0 - b.y0);
  const boy = L.map(l => l.y1 - l.y0).sort((a, b) => a - b)[L.length >> 1] || 1, temiz = [];
  for (const l of L) {
    const m = l.text.match(BASLIK); if (m) { no ??= +m[1]; continue; }
    if (/^[iıİI]çeri[ğg]in devam/iu.test(l.text) || /^video$/i.test(l.text)) continue;
    if (l.conf !== undefined && (l.conf < 40 || (l.text.length < 5 && l.conf < 80 && !/^[•*]$/.test(l.text)))) continue;
    temiz.push(l);
  }
  for (const l of temiz) {
    let t = l.text; if (l.conf !== undefined) t = tani(t).replace(/^(?:[*«»°·+¢]\s*|e\s+(?=\p{Lu})|e(?=\p{Lu}\p{Ll}))/u, '• '); t = t.replace(/^•\s*/, '• ');
    // Boşluk bırakılmadan inen satır aynı paragraftır; etiket ve hesap satırları ayrı kalır.
    const bitisik = once && l.y0 - once.y1 < boy * .75;
    metin += !once ? t : once.tek ? t : !bitisik ? '\n\n' + t : /^(?:[#•]|@\S+$)/.test(t) || /^[@#]\S+$/.test(once.t) ? '\n' + t : ' ' + t; once = { y1: l.y1, t, tek: t.trim() === '•' };
  }
  const notlar = [], P = metin.split('\n\n').map(p => p.trim()).filter(p => { const n = /^not\s*:/i.test(p); if (n) notlar.push(p.replace(/^not\s*:\s*/i, '')); return p && !n; });
  return { no, metin: L.some(l => l.conf !== undefined) ? quDuzelt(P.join('\n\n')) : P.join('\n\n'), not: notlar.join('\n') };
}
export const baslikBul = metin => { const p = metin.split('\n').find(x => x.trim() && !/^[#@]/.test(x.trim())) || ''; const b = p.replace(/^•\s*/, '').replace(/[.…]+$/, '').trim(); return b.length > 90 ? b.slice(0, 87).replace(/\s+\S*$/, '') + '…' : b; };

/* ---- eşleştirme ---- */
const numara = ad => { const m = ad.trim().match(/^(\d{1,2})(?=[\s_.-]|$)(?!\.\d)/); return m ? +m[1] : null; };
/**
 * plan: [{no, metin, not, gorseller}] · dosyalar: [{id, ad, yer}] (yer: alt klasör adı)
 * Numara tutarsa eşleşir; numarasız dosya, adındaki sözcük tek bir içeriğin metninde geçiyorsa önerilir.
 */
export function eslestir(plan, dosyalar) {
  const D = dosyalar.filter(f => ['video', 'gorsel'].includes(cinsi(f.ad))).sort((a, b) => a.ad.localeCompare(b.ad, 'tr', { numeric: true })), kalan = [];
  const L = plan.map(p => ({ ...p, dosyalar: [], oneri: [] })), hikaye = {};
  for (const f of D) {
    const yer = f.yer || '', hik = /story|stories|hikaye/.test(duz(yer + ' ' + f.ad)), no = numara(f.ad) ?? (hik ? null : numara(yer));
    if (hik && !(numara(f.ad) && L.some(p => p.no === no) && !/story|stories|hikaye/.test(duz(yer)))) { (hikaye[/story|stories|hikaye/.test(duz(yer)) ? yer : f.ad.replace(/\.\w+\s*$/, '')] ||= []).push(f); continue; }
    const p = no && L.find(x => x.no === no); if (p) { p.dosyalar.push(f); continue; }
    const sozler = duz(f.ad.replace(/\.\w+\s*$/, '')).split(/[^a-z0-9]+/).filter(x => x.length > 3 && !/^(reels?|video|carousel|final|post|gorsel|icerik)$/.test(x)), aday = L.filter(x => sozler.some(s => duz(x.metin).replace(/[^a-z0-9]/g, '').includes(s)));
    if (aday.length === 1) { aday[0].dosyalar.push(f); aday[0].oneri.push(f.id); } else kalan.push(f);
  }
  for (const p of L) {
    const video = p.dosyalar.filter(f => cinsi(f.ad) === 'video'), gorsel = p.dosyalar.filter(f => cinsi(f.ad) === 'gorsel'), adet = gorsel.length || p.gorseller.length;
    p.tip = adet > 1 ? 'carousel' : video.length || /reels/i.test(p.not) ? 'reel' : 'post';
    p.uyari = [!video.length && /reels|video/i.test(p.not) ? 'Notta video yazıyor ama klasörde bu numarayla video yok' : '', p.oneri.length ? 'Numarasız video, adından eşleştirildi: ' + video.filter(f => p.oneri.includes(f.id)).map(f => f.ad).join(', ') : '', !p.metin ? 'Metin okunamadı' : '', !adet && !video.length ? 'Görsel bulunamadı' : ''].filter(Boolean);
  }
  return { icerikler: L, hikayeler: Object.entries(hikaye).map(([ad, dosyalar]) => ({ ad: ad.replace(/_/g, ' ').trim(), dosyalar, tarih: gunBul(ad) })), kalan };
}
/** “29 Ekim Story” -> {gun: 29, ay: 10} */
export function gunBul(s) { const m = duz(s).match(/(?:^|\D)(\d{1,2})\s+([a-z]+)/), n = m ? AYLAR.findIndex(x => duz(x) === m[2]) : -1; return n >= 0 && +m[1] >= 1 && +m[1] <= 31 ? { gun: +m[1], ay: n + 1 } : null; }

/** Seçilen hafta günlerine sayıyı aya eşit yayar. gunler: 1 (pzt) … 7 (paz); ilk: en erken gün. */
export function yay(ay, gunler, sayi, ilk = '') {
  const [y, a] = ay.split('-').map(Number), G = [];
  for (let g = 1; g <= new Date(Date.UTC(y, a, 0)).getUTCDate(); g++) { const t = `${ay}-${String(g).padStart(2, '0')}`; if (t >= ilk && gunler.includes(new Date(t).getUTCDay() || 7)) G.push(t); }
  return Array.from({ length: sayi }, (_, k) => (G.length >= sayi ? G[Math.floor(k * G.length / sayi)] : G[k]) || null);
}
/** Görselin 64 bitlik izi: plan yeniden okununca hangi içeriğin değiştiğini söyler. p: 9×8 gri. */
export const izi = p => { let s = ''; for (let y = 0; y < 8; y++) { let b = 0; for (let x = 0; x < 8; x++) b = b * 2 + (p[y * 9 + x] > p[y * 9 + x + 1] + 2 ? 1 : 0); s += b.toString(16).padStart(2, '0'); } return s; };
/** Metnin kısa izi: PDF'teki metin mi değişti, yoksa ekip mi hub'da düzeltti, ayırt eder. */
export const metinIzi = s => { let h = 5381; for (const c of String(s || '').replace(/\s+/g, ' ').trim()) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(16); };
export const ayniIz = (a, b) => { const x = String(a || '').split('.'), y = String(b || '').split('.'); return x.length === y.length && x.every((s, n) => { let f = 0; for (let i = 0; i < 16; i += 2) { let d = parseInt(s.slice(i, i + 2), 16) ^ parseInt(y[n].slice(i, i + 2), 16); while (d) { f += d & 1; d >>= 1; } } return f <= 8; }); };
