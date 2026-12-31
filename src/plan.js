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
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const ayAra = s => { const a = duz(s), b = L => L.findIndex(x => new RegExp(`(^|[^a-z])${duz(x)}([^a-z]|$)`).test(a)), n = b(AYLAR); return n >= 0 ? n : b(MONTHS); }, yilAra = s => (String(s).match(/(?:^|\D)(20\d\d)(?:\D|$)/) || [])[1], ayYaz = (y, n) => `${y}-${String(n + 1).padStart(2, '0')}`;
/** “Marka_Ekim_2026_v2.pdf”, “Şubat 2026”, “032026” -> 2026-10 … Yıl yoksa null. */
export function ayBul(metin) {
  const r = String(metin || '').match(/(?:^|\D)(0[1-9]|1[0-2])[ ._/-]?(20\d\d)(?:\D|$)/), n = ayAra(metin), y = yilAra(metin);
  return n >= 0 && y ? ayYaz(y, n) : r ? `${r[2]}-${r[1]}` : null;
}
/** Kapak: “Aralık Ayı …” ve “05.01.2026”. Plan çoğu kez ay bittikten sonra güncellenir; yıl, tarihe en yakın olandır. */
export function kapakAyi(metin) {
  const n = ayAra(metin), t = String(metin).match(/(\d{1,2})\s*[.,]\s*(\d{1,2})\s*[.,]\s*(20\d\d)/); if (n < 0 || !t) return ayBul(metin);
  const f = n - (+t[2] - 1); return ayYaz(+t[3] + (f > 6 ? -1 : f < -6 ? 1 : 0), n);
}
/** Yılı hiçbir yerde yazmayan ay: bugüne en yakın geçmişteki (ya da gelecek ayki) hâli. */
export function yilsizAy(metin, bugun) { const n = ayAra(metin); if (n < 0) return null; const y = +bugun.slice(0, 4), a = +bugun.slice(5, 7) - 1; return ayYaz(n > a + 1 ? y - 1 : a === 11 && n === 0 ? y + 1 : y, n); }
/** Yapıştırılan metindeki (ör. Notion'dan kopyalanan liste) Drive linkleri ve üstlerindeki ay başlığı. */
export function linkleriCoz(metin) {
  const l = [], var_ = new Set(); let ay = null;
  for (const s of String(metin || '').split(/\n/)) {
    const U = [...s.matchAll(/https?:\/\/(?:drive|docs)\.google\.com\/[^\s<>"')\]]+/g)].map(x => x[0]), ad = s.replace(/https?:\S+/g, ' '); ay = ayBul(ad) || (ad.trim() && ayAra(ad) >= 0 ? null : ay);
    for (const u of U) { const f = u.match(/\/folders\/([\w-]{15,})/), d = u.match(/\/file\/d\/([\w-]{15,})/) || u.match(/[?&]id=([\w-]{15,})/), id = (f || d || [])[1]; if (id && !var_.has(id)) { var_.add(id); l.push({ id, ay, cins: f ? 'klasor' : /\/file\/d\//.test(u) ? 'dosya' : 'belirsiz' }); } }
  }
  return l;
}

/* ---- klasör gezme ---- */
const surumu = ad => +(duz(ad).match(/(?:^|[_\s-])v\s*_?(\d+)/) || [])[1] || 0;
const YAN = /kalan|materyal|material|ihtiyac|ceviri|translation|moodboard|low ?size|metin\.pdf$|[_\s]ek\.pdf$/;
const planPuani = f => { if (cinsi(f.ad) !== 'pdf') return -1; const a = duz(f.ad), rev = /revizyon|revision/.test(duz(f.yer)); return Math.max(0, (ayAra(f.ad) >= 0 ? 100 : 0) + (/plan|icerik/.test(a) ? 20 : 0) + (rev ? .5 : f.yer ? -60 : 0) - (YAN.test(a) ? 40 : 0) + surumu(f.ad)); };
/** Birden çok PDF varsa adında ay geçen en yeni sürüm. */
export const planSec = l => l.filter(f => planPuani(f) >= 0).sort((a, b) => planPuani(b) - planPuani(a))[0] || null;
const ESKI = /^(x+|old|eski.*|ars[i]v.*|archive|alternatif.*|.*[_\s]alternatif(ler)?|iptal.*)$/;
/**
 * Linkten ay klasörlerini bulur. İçinde plan PDF'i olan klasör bir aydır; yoksa (marka ya da yıl klasörü) altına iner.
 * listele(id): {ad, l:[{id, ad, klasor}]}, açılmazsa hata atar.
 */
export async function aylariBul(listele, id, { enCok = 150 } = {}) {
  let say = 0; const bak = i => { if (++say > enCok) throw new Error('Bu klasör çok büyük. Ay klasörlerinin linklerini tek tek yapıştırın.'); return listele(i); }, aylar = [];
  async function topla(k, yer, kat, son) {
    const alt = k.l.filter(x => x.klasor); son.dosyalar.push(...k.l.filter(x => !x.klasor).map(x => ({ id: x.id, ad: x.ad, yer, cins: cinsi(x.ad) })));
    if (kat >= 4) return; await Promise.all(alt.map(async a => { if (ESKI.test(duz(a.ad.trim()))) return void son.atlanan.push(a.ad); const y = yer ? yer + ' / ' + a.ad : a.ad; let c; try { c = await bak(a.id); } catch (e) { if (/çok büyük/.test(e.message)) throw e; return void son.acilmayan.push(y); } await topla(c, y, kat + 1, son); }));
  }
  async function gez(k, id, yol, kat) {
    const P = k.l.filter(x => !x.klasor && cinsi(x.ad) === 'pdf'), alt = k.l.filter(x => x.klasor);
    if (P.some(x => planPuani(x) >= 20) || (P.length && (/plan/.test(duz(k.ad)) || !alt.length))) { const s = { id, ad: [...yol, k.ad].join(' / '), dosyalar: [], acilmayan: [], atlanan: [] }; await topla(k, '', 0, s); s.dosyalar.sort((a, b) => a.yer.localeCompare(b.yer, 'tr', { numeric: true })); s.plan = planSec(s.dosyalar); if (s.plan) aylar.push(s); return; }
    if (kat >= 4) return; const p = alt.filter(x => /plan/.test(duz(x.ad))), z = p.length ? p : alt.filter(x => ayAra(x.ad) >= 0 || /\d{4}|^\d{1,2}([^\d]|$)|sosyal|social|teslim/.test(duz(x.ad)));
    await Promise.all((z.length ? z : alt).filter(x => !ESKI.test(duz(x.ad.trim()))).map(async a => { let c; try { c = await bak(a.id); } catch (e) { if (/çok büyük/.test(e.message)) throw e; return; } await gez(c, a.id, [...yol, k.ad], kat + 1); }));
  }
  await gez(await bak(id), id, [], 0); return aylar.map(a => ({ ...a, ay: ayBul(a.plan.ad) || ayBul(a.ad) }));
}

/* ---- görseller ---- */
/** Zeminden ayrılan büyük dikdörtgenler. p: RGBA, küçültülmüş sayfa. Yazı satırları boyuna takılır, elenir. */
export function kutular(p, w, h, { enAz = [.05, .08], esik = 12 } = {}) {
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

/** Büyük puntolu yazı bloğu mu: zemin geniş, kalan noktalar tek mürekkep rengiyle zemin arasında. Fotoğraf ve çizim böyle değildir. */
export function yaziMi(p, w, k) {
  const z = [p[0], p[1], p[2]], N = []; let bos = 0, n = 0, en = 0, m = z;
  for (let y = k.y0; y < k.y1; y += 2) for (let x = k.x0; x < k.x1; x += 2) { const i = (y * w + x) * 4, d = [p[i] - z[0], p[i + 1] - z[1], p[i + 2] - z[2]], u = Math.hypot(...d); n++; if (u < 24) bos++; else { N.push(d); if (u > en) { en = u; m = d; } } }
  if (!N.length || bos / n < .4 || en < 150) return false; const e = m.map(v => v / en); let uyan = 0, dolu = 0;
  for (const d of N) { const t = d[0] * e[0] + d[1] * e[1] + d[2] * e[2]; if (Math.hypot(d[0] - t * e[0], d[1] - t * e[1], d[2] - t * e[2]) < 30) uyan++; if (t > en * .8) dolu++; }
  return uyan / N.length > .97 && dolu / N.length > .5;
}
/** Yazı blokları görsel sayılmaz; ana görselle aynı orandaki kare (yazılı tasarım) kalır. */
export function yazisiz(K, p, w) {
  const Y = new Set(K.filter(k => yaziMi(p, w, k))), alan = k => (k.x1 - k.x0) * (k.y1 - k.y0), oran = k => (k.x1 - k.x0) / (k.y1 - k.y0), ana = K.filter(k => !Y.has(k)).sort((a, b) => alan(b) - alan(a))[0];
  return Y.size && ana ? K.filter(k => !Y.has(k) || Math.abs(oran(k) / oran(ana) - 1) < .03) : K;
}

/** Metin sütununun başı. Beklenen yer yazının ortasına düşüyorsa sütun daha solda başlıyordur; ilk görselin hizasında aranır. */
export function sutunBasi(p, w, h, K, beklenen = .425) {
  const a = K[0], son = Math.round(w * beklenen); if (!a || a.x1 >= son) return a ? a.x1 : 0;
  const dolu = (x, y) => { const i = (y * w + x) * 4; return Math.max(Math.abs(p[i] - p[0]), Math.abs(p[i + 1] - p[1]), Math.abs(p[i + 2] - p[2])) > 60 && !K.some(k => x >= k.x0 - 4 && x <= k.x1 + 4 && y >= k.y0 - 4 && y <= k.y1 + 4); };
  const ilk = Math.round(a.x1 + w * .01), y0 = Math.max(0, Math.round(a.y0)), y1 = Math.min(h, Math.round(a.y1)); let gecen = 0;
  for (let y = y0; y < y1; y++) for (let x = Math.round(son - w * .01); x < son + w * .01; x++) if (dolu(x, y)) { gecen++; break; }
  if (gecen < (y1 - y0) * .03) return son;
  for (let x = ilk; x < son; x++) { let n = 0; for (let y = y0; y < y1; y++) if (dolu(x, y) && ++n > 3) return Math.max(a.x1, x - Math.round(w * .006)); }
  return son;
}
/** Yarıya indirirken her dört noktanın zemine en uzağını tutar; ince çerçeveler silinmez. */
export function yarila(p, w, h) {
  const W = w >> 1, H = h >> 1, y = new Uint8ClampedArray(W * H * 4), z = [p[0], p[1], p[2]];
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { let en = -1, i = 0; for (const [q, r] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = ((b * 2 + r) * w + a * 2 + q) * 4, f = Math.max(Math.abs(p[k] - z[0]), Math.abs(p[k + 1] - z[1]), Math.abs(p[k + 2] - z[2])); if (f > en) { en = f; i = k; } } const o = (b * W + a) * 4; y[o] = p[i]; y[o + 1] = p[i + 1]; y[o + 2] = p[i + 2]; y[o + 3] = 255; }
  return { p: y, w: W, h: H };
}
/** Bitişik dizilmiş kaydırmalı kareleri ayırır: kareler ana görselle aynı orandadır. */
export function bol(K) {
  if (K.length < 2) return K; const [a, ...l] = K, r = (a.x1 - a.x0) / (a.y1 - a.y0);
  const taban = l.map(k => k.y0).sort((p, q) => p - q)[l.length >> 1];
  return [a, ...l.flatMap(k => { const w = k.x1 - k.x0, h = k.y1 - k.y0, fazla = h / (w / r); // Kareye değen “*video” yazısı kareden ayrılır.
    if (l.length > 1 && fazla > 1.02 && fazla < 1.16) { const b = Math.round(w / r), alt = Math.abs(k.y0 - taban) < h * .02; return [{ ...k, ...(alt ? { y1: k.y0 + b } : { y0: k.y1 - b }), bolundu: true, etiketli: true }]; }
    const n = Math.round(w / h / r); if (n < 2 || n > 20 || Math.abs(w / h / r / n - 1) > .03) return [k]; const e = w / n, p = e * .006; return Array.from({ length: n }, (_, i) => ({ x0: Math.round(k.x0 + i * e + (i ? p : 0)), x1: Math.round(k.x0 + (i + 1) * e - (i < n - 1 ? p : 0)), y0: k.y0, y1: k.y1, bolundu: true })); })];
}

/** Sıradaki kareler eş boydadır: beyaz zemini yüzünden dar bulunan kare, tam bulunan komşularının ızgarasına oturtulur. */
export function esle(K) {
  if (K.length < 4) return K; const [a, ...l] = K, r = (a.x1 - a.x0) / (a.y1 - a.y0), en = k => k.x1 - k.x0, boy = k => k.y1 - k.y0, H = Math.max(...l.map(boy)), W = H * r;
  const tam = l.filter(k => Math.abs(en(k) / W - 1) < .015 && Math.abs(boy(k) / H - 1) < .015); if (tam.length < 2 || tam.length === l.length || tam.some(k => Math.abs(k.y0 - tam[0].y0) > H * .02)) return K;
  const X = tam.map(k => k.x0).sort((p, q) => p - q), adim = Math.min(...X.slice(1).map((x, i) => (x - X[i]) / Math.max(1, Math.floor((x - X[i]) / W)))); if (adim > W * 1.25) return K;
  return [a, ...l.map(k => { if (tam.includes(k)) return k; const x = X[0] + Math.round((k.x0 + en(k) / 2 - W / 2 - X[0]) / adim) * adim, p = W * .02; return k.x0 >= x - p && k.x1 <= x + W + p && k.y0 >= tam[0].y0 - p && k.y1 <= tam[0].y1 + p ? { x0: Math.round(x), x1: Math.round(x + W), y0: tam[0].y0, y1: tam[0].y1, bolundu: true } : k; })];
}

/* ---- metin ---- */
const OZEL = /[ışğçöüİŞĞÇÖÜ]/g, say = s => (s.match(OZEL) || []).length;
const yakin = (a, b) => { const x = duz(a), y = duz(b); if (x === y) return true; if (x.length !== y.length || x.length < 5) return false; let f = 0; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) f++; return f <= 1; };
/** İki okumayı sözcük sözcük birleştirir: ana okuma yabancı adlarda, yalnız Türkçe okuma ş, ı, ğ, ç harflerinde iyidir. */
export function birlestir(ana, tr) {
  return ana.map(l => {
    const e = tr.find(t => Math.min(t.y1, l.y1) - Math.max(t.y0, l.y0) > (l.y1 - l.y0) / 2); if (!e) return l;
    const a = l.text.trim().split(/\s+/), b = e.text.trim().split(/\s+/); if (a.length !== b.length) return l; const trSatir = /[ışğçöüŞĞÇÖÜ]/.test(e.text);
    return { ...l, text: a.map((s, n) => !/ñ|^[#@]/.test(s) && s !== s.toUpperCase() && say(b[n].replace(/İ/g, /^I/.test(s) && trSatir ? 'İ' : 'I')) > say(s) && yakin(s, b[n]) ? b[n] : s).join(' ') };
  });
}
const BASLIK = /^\W*(\d{1,2})[\s_.:-]*(?:[iıİI1l|]{0,2}[çcg]erik|content|(?:reels?|post|story|carousel)(?=\s+(?:metn|kapa|g[öo]rs|text|cover)))\s*([iıİI1l|]{1,2}[çcg]\s)?\s*(?:metni?|g[öo]rsel(?:i|leri)?|kapa[ğg][ıi]|text|visual|cover)?/iu;
/** Satırları (text, y0, y1, conf) numaraya, paragraflı metne ve ekip notuna ayırır. */
const tani = t => {
  t = t.replace(/^[([{]?[OA0Q©]?(?<=^[([{][OA0Q©]|^©)(?=[a-z][\w.]{3,}$)/, '@');
  if (/#\p{L}/u.test(t)) t = t.split(' ').map(s => s.replace(/^[H+4#](?=\p{Lu})|^#0(?=\p{Ll})/u, m => (m === '#0' ? '#O' : '#')).replace(/İ/g, 'I')).join(' ');
  t = t.replace(/(^|\s)4100(?=\s(?:geri|doğal|yenilenebilir|recycled|renewable))/g, '$1%100').replace(/\s+[&©®¢]+$/, ''); if (!/[ışğçöü]/.test(t)) t = t.replace(/(?<=\p{Ll}[,;]? )İ(?=\p{Ll})/gu, 'i').replace(/İ(?=(?:t|n|s|ts|f|nto)\b)/g, 'I');
  return t.replace(/\b(uni|techni|anti|bouti|mysti|criti|physi)gue(s?)\b/gi, '$1que$2').replace(/GRİYER/g, 'GRIYER');
};
/** Aynı ad etikette ya da başka yerde doğru okunduysa oradan düzeltilir (Vasguez/Vasquez). */
const quDuzelt = m => { const q = new Set((duz(m).match(/[a-z]*qu[a-z]*/g) || [])); m = m.replace(/\p{Lu}*İ\p{Lu}*/gu, s => (s.length > 1 && new RegExp('#' + s.replace(/İ/g, 'I') + '(?![\\p{L}])', 'u').test(m) ? s.replace(/İ/g, 'I') : s)); return q.size ? m.replace(/\p{L}*gu\p{L}*/gu, s => { const k = duz(s).replace('gu', 'qu'); return [...q].some(x => x === k || x.endsWith(k) && k.length > 5) ? s.replace('gu', 'qu') : s; }) : m; };
export function metinCoz(satirlar) {
  let no = null, once = null, metin = '', ic = false, numarasiz = false; const L = satirlar.map(l => ({ ...l, text: l.text.replace(/\s+/g, ' ').trim() })).filter(l => l.text).sort((a, b) => a.y0 - b.y0);
  const boy = L.map(l => l.y1 - l.y0).sort((a, b) => a - b)[L.length >> 1] || 1, temiz = [];
  for (const l of L) {
    const m = l.text.match(BASLIK); if (m) { no ??= +m[1]; if (m[2]) ic = true; continue; }
    if (/^\W*(?:[iıİI][çcg]erik|reels?) (?:metni|kapa[ğg][ıi]|g[öo]rsel(?:i|leri))\s*:?\s*$/iu.test(l.text)) { numarasiz = true; continue; }
    if (/^[iıİI][çcg]eri[ğg]in (devam|g[öo]rsel)/iu.test(l.text) || /^\W*(video|reels?)\W*$/i.test(l.text)) continue;
    if (l.conf !== undefined && (l.conf < 40 || (l.text.length < 5 && l.conf < 80 && !/^[•*]$/.test(l.text)))) continue;
    temiz.push(l);
  }
  for (const l of temiz) {
    let t = l.text; if (l.conf !== undefined) t = tani(t).replace(/^(?:[*«»°·+¢]\s*|e\s+(?=\p{Lu})|e(?=\p{Lu}\p{Ll}))/u, '• '); t = t.replace(/^•\s*/, '• ');
    // Boşluk bırakılmadan inen satır aynı paragraftır; etiket ve hesap satırları ayrı kalır.
    const bitisik = once && l.y0 - once.y1 < boy * .75;
    metin += !once ? t : once.tek ? t : !bitisik ? '\n\n' + t : /^(?:[#•]|@\S+$)/.test(t) || /^[@#]\S+$/.test(once.t) ? '\n' + t : /\p{Ll}-$/u.test(once.t) && /^\p{Ll}/u.test(t) ? '\b' + t : ' ' + t; once = { y1: l.y1, t, tek: t.trim() === '•' };
  }
  metin = metin.replace(/-\x08/g, '');
  const notlar = [], platform = [], P = [];
  for (const p of metin.split('\n\n').map(p => p.trim()).filter(Boolean)) {
    const n = p.match(/^not\s*:\s*([\s\S]*)/i), e = p.match(/^etiket(?:ler)?\s*:\s*([\s\S]*)/i), f = p.match(/^payla[şs][ıi]lacak platform\w*\s*:\s*([\s\S]*)/iu);
    if (n) { if (n[1]) notlar.push(n[1]); } else if (e) { if (e[1]) notlar.push('Etiketlenecek: ' + e[1].replace(/\n/g, ' ')); } else if (f) platform.push(...['Instagram', 'Facebook', 'LinkedIn', 'TikTok', 'YouTube', 'Pinterest'].filter(x => duz(f[1]).includes(duz(x)))); else P.push(p);
  }
  const son = P.join('\n\n'); return { no, ic, ...(numarasiz || platform.length ? { numarasiz: true } : {}), metin: L.some(l => l.conf !== undefined) ? quDuzelt(son) : son, not: notlar.join('\n'), platform };
}
export const baslikBul = metin => { const p = metin.split('\n').find(x => x.trim() && !/^[#@]/.test(x.trim())) || ''; const b = p.replace(/^•\s*/, '').replace(/[.…]+$/, '').trim(); return b.length > 90 ? b.slice(0, 87).replace(/\s+\S*$/, '') + '…' : b; };

/* ---- eşleştirme ---- */
const numara = ad => { const m = ad.trim().match(/^(\d{1,2})(?=[\s_.-]|$)(?!\.\d)/); return m && +m[1] ? +m[1] : null; };
// “02_Kaydırmalı” içerik numarasıdır; “2. Gün” ve “05-09_Fuar” değildir.
const klasorNumara = y => { const a = duz(sonKlasor(y)); return /^\d{1,2}\s*-\s*\d|^\d{1,2}[.\s_]*(gun|day)/.test(a) ? null : numara(a); };
const HIKAYE = /story|stories|hikaye/, DIL = /[\s_(-]+(tr|en|eng|fr|de|ger|es|ru)\)?$/, sonKlasor = y => (y || '').split(' / ').pop();
/** Dosya adının anlattıkları: numara, dil, sürüm, kapak mı, kaydırmalıdaki yeri. */
export function adCoz(f) {
  let k = duz(f.ad.replace(/\.\w{2,5}\s*$/, '')).trim(), dil = '', surum = 0; const yer = duz(sonKlasor(f.yer));
  for (let m; (m = k.match(/[\s_-]+v\s*_?(\d+)$/)) || (m = k.match(DIL));) { if (/v\s*_?\d+$/.test(m[0])) surum ||= +m[1]; else dil ||= m[1]; k = k.slice(0, m.index).trim(); }
  dil ||= (yer.match(/^(en|eng|fr|de|ger|es|ru)$/) || yer.match(DIL) || [])[1] || ''; const sira = k.match(/(?:kaydirmali|carousel)[\s_-]*(\d{1,2})$/);
  return { ...f, cins: f.cins || cinsi(f.ad), kok: k.replace(/[\s_-]+/g, ' '), dil: dil === 'tr' ? '' : dil, surum, no: gunBul(f.ad, true) ? null : numara(f.ad), ciplak: /^\d{1,3}$/.test(k), kapak: /(kapak|cover)( kopya)?$/.test(k.replace(/[\s_-]+/g, ' ')), konum: sira ? +sira[1] : null, ornek: /ornek|referansi?(\s|$)/.test(k.replace(/[_-]+/g, ' ') + ' ' + yer) };
}
/** Aynı işin eski sürümü, kopyası ve öteki dilleri ayrılır; geriye tek dosya kalır. */
function tekle(D) {
  const G = new Map(), diger = []; for (const f of D) { const k = [f.cins, f.kok, f.ciplak ? f.yer : ''].join('|'); G.has(k) ? G.get(k).push(f) : G.set(k, [f]); }
  // “EN” klasöründeki 1.mp4, 2.mp4 … aynı işin öteki dilidir.
  if (D.some(f => !f.dil)) for (const [k, g] of G) if (g[0].ciplak && g[0].dil) { G.delete(k); diger.push(...g); }
  const l = [...G.values()].map(g => { const dil = g.some(f => !f.dil) ? '' : g.some(f => /^en/.test(f.dil)) ? 'en' : g[0].dil, a = g.filter(f => (dil === 'en' ? /^en/.test(f.dil) : f.dil === dil)).sort((x, y) => y.surum - x.surum || (/revizyon/.test(duz(y.yer)) - /revizyon/.test(duz(x.yer))) || x.yer.length - y.yer.length)[0]; diger.push(...g.filter(f => f.dil && f.dil !== a.dil && !f.ciplak)); return a; });
  return { l, diger };
}
/**
 * plan: [{no, metin, not, gorseller}] · dosyalar: [{id, ad, yer}] (yer: “Klasör / Alt klasör”)
 * Numara tutarsa eşleşir; numarasız dosya, adındaki sözcük tek bir içeriğin metninde geçiyorsa önerilir.
 */
export function eslestir(plan, dosyalar) {
  const D = dosyalar.map(f => adCoz({ ...f, yer: f.yer || '' })).filter(f => ['video', 'gorsel'].includes(f.cins)).sort((a, b) => a.ad.localeCompare(b.ad, 'tr', { numeric: true })), { l: T, diger } = tekle(D);
  const L = plan.map(p => ({ ...p, dosyalar: [], oneri: [] })), hikaye = new Map(), gun = new Map(), kalan = new Map(), koy = (m, k, f) => (m.has(k) ? m.get(k).push(f) : m.set(k, [f])), bul = no => no && L.find(x => x.no === no);
  for (const f of T) {
    const klasorNo = f.yer ? klasorNumara(f.yer) : null, hik = HIKAYE.test(duz(f.yer)) || (HIKAYE.test(f.kok) && !bul(f.no)), ozel = gunBul(f.ad, true);
    if (hik) koy(hikaye, f.yer || f.ad.replace(/\.\w+\s*$/, ''), f);
    else if (ozel) koy(gun, `${ozel.gun}.${ozel.ay}`, f);
    else if (f.yer && f.ciplak && bul(klasorNo)) { const p = bul(klasorNo); (p.takim ||= []).push(f); p.dosyalar.push(f); }
    else if (!(f.yer && f.ciplak) && bul(f.no)) bul(f.no).dosyalar.push(f);
    else if (f.yer && !f.no && bul(klasorNo)) bul(klasorNo).dosyalar.push(f);
    else koy(kalan, f.yer || f.id, f);
  }
  for (const [k, F] of kalan) {
    const ad = duz(F[0].yer ? sonKlasor(F[0].yer) : F[0].kok), sozler = ad.split(/[^a-z0-9]+/).filter(x => x.length > 3 && !/^(reels?|video\w*|carousel|kaydirmali|final|post|gorsel|icerik|hazir|marka|bayiler|icin|revizyon|cekim|reklam|global)$/.test(x));
    const ara = s => L.filter(x => duz(x.metin).replace(/[^a-z0-9]/g, '').includes(s)), aday = F[0].ornek ? [] : [...new Set(sozler.map(ara).filter(l => l.length === 1).flat())];
    if (aday.length === 1 && !aday[0].dosyalar.some(f => f.cins === 'video') && F.length < 6) { aday[0].dosyalar.push(...F); aday[0].oneri.push(...F.map(f => f.id)); kalan.delete(k); }
  }
  for (const p of L) {
    // Asıl dosya geldiyse çekim referansı ve örnek kullanılmaz; kapak görseli PDF'te zaten vardır.
    if (p.dosyalar.some(f => f.cins === 'video' && !f.ornek)) p.dosyalar = p.dosyalar.filter(f => !f.ornek); if (p.gorseller.length || p.dosyalar.some(f => f.cins === 'video')) p.dosyalar = p.dosyalar.filter(f => !(f.kapak && f.cins === 'gorsel'));
    const V = p.dosyalar.filter(f => f.cins === 'video'), G = p.dosyalar.filter(f => f.cins === 'gorsel'), az = !p.takim && G.length && G.length + V.length < p.gorseller.length; if (az) p.dosyalar = V;
    const adet = p.takim ? p.takim.length : (az ? 0 : G.length) || p.gorseller.length, reels = p.reel || /reels/i.test(p.not || ''); p.tip = adet > 1 ? 'carousel' : V.length || reels ? 'reel' : 'post';
    const baska = diger.filter(f => f.no === p.no && f.cins === 'video').map(f => (f.dil === 'ger' ? 'DE' : f.dil.slice(0, 2).toUpperCase()));
    p.uyari = [!V.length && (reels || /video/i.test(p.not || '')) ? 'Planda video yazıyor ama klasörde bu numarayla video yok' : '', p.oneri.length ? 'Numarasız dosya, adından eşleştirildi: ' + p.dosyalar.filter(f => p.oneri.includes(f.id)).map(f => f.ad).join(', ') : '', V.length && V.every(f => f.ornek) ? 'Video adında “örnek” ya da “referans” geçiyor; asıl dosya olmayabilir' : '', kareler(p).belirsiz ? 'Videonun kaydırmalıdaki yeri yazmıyor; sona kondu, sırasını kontrol edin' : '', az ? `Klasörde ${G.length} görsel var, planda ${p.gorseller.length}; plandakiler kullanıldı` : '', !p.metin ? 'Metin yok ya da okunamadı' : '', !adet && !V.length ? 'Görsel bulunamadı' : '', p.numaraUyari || ''].filter(Boolean);
    p.bilgi = baska.length ? `Öteki diller eklenmedi: ${[...new Set(baska)].join(', ')}` : '';
  }
  const paket = (ad, F, ek) => ({ ad: ad.replace(/_/g, ' ').replace(/\s+/g, ' ').trim(), dosyalar: F, tarih: gunBul(ad), ...ek }), sade = f => f.ad.replace(/\.\w+\s*$/, '').replace(/([\s_-]+(v\d+|tr|en|post))+$/i, '');
  return { icerikler: L, hikayeler: [...[...hikaye].map(([ad, F]) => paket(sonKlasor(ad), F, { tip: 'story' })), ...[...gun.values()].map(F => paket(sade(F[0]), F, { tarih: gunBul(F[0].ad, true), tip: F.some(f => f.cins === 'video') ? 'reel' : F.length > 1 ? 'carousel' : 'post' }))], kalan: [...kalan.values()].map(F => ({ ad: F[0].yer || F[0].ad, dosyalar: F })) };
}
/** İçeriğin kare sırası: {g: PDF'teki görselin sırası} ya da {f: dosya, g: kapağı}. Videonun yeri dosya adından (“Carousel-2”) ya da PDF'teki “video” yazısından bulunur. */
export function kareler(p, tip = p.tip || (p.gorseller.length > 1 ? 'carousel' : ''), D = p.dosyalar) {
  const V = D.filter(f => f.cins === 'video'), G = D.filter(f => f.cins === 'gorsel'), kes = p.gorseller.map((_, g) => ({ g }));
  if (p.takim?.length && D === p.dosyalar) return { l: p.takim.map(f => ({ f })) };
  if (tip !== 'carousel' && V.length) return { l: V.map((f, k) => (k === 0 && kes[0] ? { f, g: 0 } : { f })) };
  const l = G.length ? G.map(f => ({ f })) : kes, kal = []; if (tip !== 'carousel' && !V.length) return { l };
  for (const f of V) { const n = f.konum || (f.kapak ? 1 : 0); if (n && n <= l.length && l[n - 1].f?.cins !== 'video') l[n - 1] = { f, ...(l[n - 1].g === undefined ? {} : { g: l[n - 1].g }) }; else kal.push(f); }
  const yer = l.map((x, n) => (x.f === undefined && p.gorseller[x.g]?.video ? n : -1)).filter(n => n >= 0); if (kal.length && kal.length === yer.length) { yer.forEach((n, k) => { l[n] = { f: kal[k], g: l[n].g }; }); return { l }; }
  return { l: [...l, ...kal.map(f => ({ f }))], belirsiz: !!kal.length && !!l.length };
}
/** “29 Ekim Story” -> {gun: 29, ay: 10} */
export function gunBul(s, basta) { const m = duz(s).match(basta ? /^\s*(\d{1,2})[\s_]+([a-z]+)/ : /(?:^|\D)(\d{1,2})\s+([a-z]+)/), n = m ? AYLAR.findIndex(x => duz(x) === m[2]) : -1; return n >= 0 && +m[1] >= 1 && +m[1] <= 31 ? { gun: +m[1], ay: n + 1 } : null; }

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
