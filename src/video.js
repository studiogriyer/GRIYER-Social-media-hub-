// Drive videolarını hub'ın kendi oynatıcısına akıtır. Drive'ın çerçevesi video oranını bilmez, kenarda siyah boşluk bırakır.
// Her videonun künyesi bir kez okunur: oran, süre, kodek ve başlangıç bilgisi (moov). Başlangıç bilgisi veritabanından hemen verilir;
// dosyanın sonundaysa başa alınmış gibi sunulur, böylece oynatıcı dosyanın sonunu beklemez. Dosyanın kendisi Drive'da kalır, buradan yalnız akar.
import { baglantiCoz } from './baglanti.js';

const ILK = 262144, SON = 4e6, BAS_SINIR = 1.3e6, yazi = new TextDecoder('latin1');
const adres = (id, rk) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t${rk ? '&resourcekey=' + rk : ''}`;
const b64 = b => { if (b.toBase64) return b.toBase64(); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const coz = v => (Uint8Array.fromBase64 ? Uint8Array.fromBase64(v) : Uint8Array.from(atob(v), c => c.charCodeAt(0)));
const goru = b => new DataView(b.buffer, b.byteOffset, b.byteLength);

/** Bir aralıktaki MP4 kutuları: {tur, bas, ic, son}. Aralık yarımsa son kutu dışarı taşar. */
function* kutular(b, p, son, toplam = son) {
  const g = goru(b);
  while (p + 8 <= Math.min(son, b.length)) {
    let n = g.getUint32(p), ic = p + 8; if (n === 1) { if (p + 16 > b.length) return; n = Number(g.getBigUint64(p + 8)); ic = p + 16; } else if (n === 0) n = toplam - p;
    if (n < ic - p) return; yield { tur: yazi.decode(b.subarray(p + 4, p + 8)), bas: p, ic, son: p + n }; p += n;
  }
}
const bul = (b, k, ...yol) => yol.reduce((x, t) => { if (x) for (const y of kutular(b, x.ic, x.son)) if (y.tur === t) return y; return null; }, k);

/** Başlangıç bilgisinden oran, süre ve kodek. Döndürülmüş telefon videosunda en ve boy yer değiştirir. */
export function moovOku(m) {
  const g = goru(m), kok = [...kutular(m, 0, m.length)][0], y = {}; if (kok?.tur !== 'moov') return y; let gk = '', sk = '';
  for (const k of kutular(m, kok.ic, kok.son)) {
    if (k.tur === 'mvhd') { const v = m[k.ic], o = g.getUint32(k.ic + (v ? 20 : 12)), s = v ? Number(g.getBigUint64(k.ic + 24)) : g.getUint32(k.ic + 16); if (o && s) y.sure = Math.round(s / o * 10) / 10; }
    if (k.tur !== 'trak') continue;
    const h = bul(m, k, 'mdia', 'hdlr'), t = bul(m, k, 'tkhd'), d = bul(m, k, 'mdia', 'minf', 'stbl', 'stsd'); if (!h || !d) continue;
    const cins = yazi.decode(m.subarray(h.ic + 8, h.ic + 12)), kod = yazi.decode(m.subarray(d.ic + 12, d.ic + 16));
    if (cins === 'soun') sk ||= kod;
    if (cins === 'vide' && t && !gk) { gk = kod; const q = t.ic + (m[t.ic] ? 52 : 40), w = g.getUint32(q + 36) >>> 16, b = g.getUint32(q + 40) >>> 16, yan = g.getInt32(q) === 0 && g.getInt32(q + 4) !== 0; if (w && b) y.oran = yan ? `${b}/${w}` : `${w}/${b}`; }
  }
  // Boş kalırsa her tarayıcı oynatır. hevc’i bazı bilgisayarlar, pcm’i Firefox oynatmaz; “yok” hiçbirinde açılmaz.
  y.kod = [/^(avc[13]|av01|vp0[89])$/.test(gk) ? '' : /^(hvc1|hev1)$/.test(gk) ? 'hevc' : 'yok', !sk || /^(mp4a|\.mp3|Opus)$/.test(sk) ? '' : 'pcm'].filter(Boolean).join('+'); return y;
}
/** Başlangıç bilgisi öne alınınca, önüne geçtiği görüntü verisinin adresleri kadar kaydırılır. */
export function moovKaydir(m, bas, son, kay) {
  const y = m.slice(), g = goru(y), gez = k => { for (const x of kutular(y, k.ic, k.son)) {
    if (['trak', 'mdia', 'minf', 'stbl'].includes(x.tur)) gez(x);
    else if (x.tur === 'stco' || x.tur === 'co64') { const uz = x.tur === 'co64', n = g.getUint32(x.ic + 4); for (let i = 0, p = x.ic + 8; i < n; i++, p += uz ? 8 : 4) { const v = uz ? Number(g.getBigUint64(p)) : g.getUint32(p); if (v >= bas && v < son) uz ? g.setBigUint64(p, BigInt(v + kay)) : g.setUint32(p, v + kay); } }
  } }; gez([...kutular(y, 0, y.length)][0]); return y;
}

async function parca(getir, id, rk, a, b) {
  const y = await getir(adres(id, rk), { headers: { range: `bytes=${a}-${b ?? ''}` }, redirect: 'follow' }), ad = y.headers.get('content-disposition') || '', boy = +(y.headers.get('content-range')?.split('/')[1] || 0);
  if (!y.ok || !ad) { await y.body?.cancel(); return null; } // Kapalı paylaşım ve kota uyarısı dosya değil, sayfa döner.
  return { y, boy, ad, tip: y.headers.get('content-type') || '', son: y.headers.get('last-modified') || '' };
}
/** Dosyanın künyesi. En çok üç istek; açılamayan dosyada null. */
export async function kunyeCikar(getir, id, rk) {
  const p = await parca(getir, id, rk, 0, ILK - 1); if (!p) return null;
  const uz = (p.ad.match(/\.(\w{2,5})"?\s*(?:;|$)/) || [])[1]?.toLowerCase() || '', k = { id, boy: p.boy, son: p.son };
  k.cins = /^video\//.test(p.tip) || /^(mp4|mov|m4v|webm)$/.test(uz) ? 'video' : /^image\//.test(p.tip) || /^(jpe?g|png|webp|gif|heic)$/.test(uz) ? 'gorsel' : 'diger';
  if (k.cins !== 'video' || p.y.status !== 206 || !p.boy) { await p.y.body?.cancel(); return k; }
  let b = new Uint8Array(await p.y.arrayBuffer()), taban = 0, x = null, ftyp = 0, yer = 0;
  if (yazi.decode(b.subarray(4, 8)) !== 'ftyp') return { ...k, kod: uz === 'webm' ? '' : 'yok' };
  for (let n = 0; n < 2 && !x; n++) {
    for (const q of kutular(b, 0, p.boy - taban)) { if (q.tur === 'ftyp') ftyp = q.son; yer = taban + q.son; if (q.tur === 'moov') { x = q; break; } }
    if (x || yer >= p.boy) break;
    const s = await parca(getir, id, rk, yer, Math.min(p.boy, yer + SON) - 1); if (!s) return k; b = new Uint8Array(await s.y.arrayBuffer()); taban = yer;
  }
  if (!x) return k;
  const bas = taban + x.bas, n = x.son - x.bas; let m = b.subarray(x.bas, x.son);
  if (m.length < n) { if (n > BAS_SINIR) return { ...k, ...moovOku(m) }; const s = await parca(getir, id, rk, bas, bas + n - 1); if (!s) return k; m = new Uint8Array(await s.y.arrayBuffer()); if (m.length !== n) return k; }
  Object.assign(k, moovOku(m)); if (n > BAS_SINIR || ftyp > ILK) return k;
  if (taban) { const f = new Uint8Array(await (await parca(getir, id, rk, 0, ftyp - 1)).y.arrayBuffer()), y = new Uint8Array(ftyp + n); y.set(f); y.set(moovKaydir(m, ftyp, bas, n), ftyp); return { ...k, kay: [ftyp, bas, n], bas: b64(y) }; }
  return { ...k, bas: b64(b.subarray(0, x.son)) };
}

/** İstenen aralığın nereden geleceği: baştaki bölüm bizden, kalanı Drive'dan. */
export function parcala(k, H, a, b) {
  const [f, m, n] = k.kay || [H, k.boy, 0], y = [], ekle = (x, s, t, fark) => { const p = Math.max(a, s), q = Math.min(b, t - 1); if (p <= q) y.push({ [x]: [p - fark, q - fark] }); };
  ekle('bas', 0, H, 0); ekle('uzak', H, m + n, n); if (n) ekle('uzak', m + n, k.boy, 0); return y;
}
export function aralik(h, boy) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(h || ''); if (!m || (!m[1] && !m[2])) return null;
  const a = m[1] ? +m[1] : Math.max(0, boy - m[2]), b = m[1] && m[2] ? Math.min(+m[2], boy - 1) : boy - 1; return a > b || a >= boy ? false : [a, b];
}

const bellek = new Map(), DK = 6e5, sakla = (k, v) => { bellek.delete(k); bellek.set(k, { v, t: Date.now() }); if (bellek.size > 60) bellek.delete(bellek.keys().next().value); return v; }, al = k => { const x = bellek.get(k); return x && Date.now() - x.t < DK ? x.v : null; };
export const alanlar = k => ({ cins: k.cins, oran: k.oran || null, sure: k.sure || null, kod: k.kod || null, hiz: k.sure ? Math.round(k.boy * 8e-6 / k.sure) || 1 : null });
/** Ölçer ve saklar; aynı dosyayı gösteren bütün teslimler oranı öğrenir. */
export async function olc(env, depo, getir, url, marka) {
  const c = baglantiCoz(url); if (c?.tur !== 'drive') return null;
  const k = await kunyeCikar(getir, c.id, rkOf(url)).catch(() => null), a = k && alanlar(k);
  if (k?.cins === 'video') await depo.yaz('video', { ...k, marka });
  await env.DB.prepare("UPDATE kayit SET veri=json_patch(veri,?) WHERE tur='teslim' AND json_extract(veri,'$.url')=?").bind(JSON.stringify(a ? { ...a, olcum: null } : { olcum: new Date().toISOString() }), url).run();
  bellek.clear(); return k;
}
const rkOf = u => { try { const v = new URL(u).searchParams.get('resourcekey') || ''; return /^[\w-]+$/.test(v) ? v : ''; } catch { return ''; } };
/** Ekip markayı açtıkça ölçülmemiş dosyalar küçük kümelerle ölçülür. */
export async function hazirla(env, depo, getir, marka) {
  const dun = new Date(Date.now() - 864e5).toISOString(), T = (await depo.liste('teslim', { marka })).filter(t => !t.cins && !(t.olcum > dun) && baglantiCoz(t.url)?.tur === 'drive'), U = [...new Set(T.map(t => t.url))], S = U.slice(0, 4);
  const K = new Map(await Promise.all(S.map(async u => [u, await olc(env, depo, getir, u, marka)])));
  return { kalan: U.length - S.length, teslimler: T.filter(t => K.get(t.url)).map(t => ({ id: t.id, ...alanlar(K.get(t.url)) })) };
}

/** /v/{teslim}/{dosya}: teslim numarası tahmin edilemez ve yalnız o teslimin dosyası akar; açık bir aktarıcı değildir. */
export async function videoVer(env, depo, r, ctx, teslim, dosya, getir = (...a) => fetch(...a)) {
  const ek = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' }, red = (kod, s) => new Response(s, { status: kod, headers: ek });
  if (!env.DB || !['GET', 'HEAD'].includes(r.method)) return red(405, 'Desteklenmiyor');
  const uyar = x => x && baglantiCoz(x.url)?.id === dosya; let t = al('t' + teslim); if (!uyar(t)) t = sakla('t' + teslim, await depo.al('teslim', teslim)); if (!uyar(t)) { bellek.delete('t' + teslim); return red(404, 'Video bulunamadı'); }
  const yukle = v => v && sakla('v' + dosya, { ...v, bas: v.bas ? coz(v.bas) : new Uint8Array() });
  let k = al('v' + dosya) || yukle(await depo.al('video', dosya)); if (!k) { const y = await olc(env, depo, getir, t.url, t.marka); if (!y) return red(502, 'Drive videoyu vermedi'); if (y.cins !== 'video' || !y.boy) return red(415, 'Bu dosya video değil'); k = yukle(y); }
  const surum = `"${dosya.slice(0, 12)}-${k.boy}-${Date.parse(k.son) || 0}"`, ist = r.headers.get('if-range') && r.headers.get('if-range') !== surum ? null : aralik(r.headers.get('range'), k.boy);
  const bas = { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', etag: surum, 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'cross-origin-resource-policy': 'same-origin', 'content-security-policy': "default-src 'none'" };
  if (ist === false) return new Response(null, { status: 416, headers: { ...ek, 'content-range': `bytes */${k.boy}` } });
  if (!ist && r.headers.get('if-none-match') === surum) return new Response(null, { status: 304, headers: bas });
  const [a, b] = ist || [0, k.boy - 1], n = b - a + 1, durum = { status: ist ? 206 : 200, headers: { ...bas, 'content-length': String(n), ...(ist ? { 'content-range': `bytes ${a}-${b}/${k.boy}` } : {}) } };
  if (r.method === 'HEAD') return new Response(null, durum);
  const P = parcala(k, k.bas.length, a, b), uzak = async ([x, y]) => { const p = await parca(getir, dosya, rkOf(t.url), x, y); if (p && p.y.status === 206 && p.boy === k.boy && p.son === k.son) return p.y.body; await p?.y.body?.cancel(); if (p) { await depo.sil('video', dosya); bellek.delete('v' + dosya); } return null; }; // Drive'da dosyanın üstüne yenisi yüklenmişse künye yeniden okunur.
  if (P.length === 1) { if (P[0].bas) return new Response(k.bas.slice(P[0].bas[0], P[0].bas[1] + 1), durum); const g = await uzak(P[0].uzak); return g ? new Response(g, durum) : red(502, 'Drive videoyu vermedi'); }
  const { readable, writable } = globalThis.FixedLengthStream ? new FixedLengthStream(n) : new TransformStream(), ilk = P.find(x => x.uzak), govde = uzak(ilk.uzak); govde.catch(() => {});
  const akit = (async () => {
    try {
      for (const x of P) {
        if (x.bas) { const w = writable.getWriter(); await w.write(k.bas.slice(x.bas[0], x.bas[1] + 1)); w.releaseLock(); continue; }
        const g = await (x === ilk ? govde : uzak(x.uzak)); if (!g) throw new Error('Drive'); await g.pipeTo(writable, { preventClose: true, preventAbort: true });
      }
      await writable.close();
    } catch (e) { govde.then(g => g && !g.locked && g.cancel()).catch(() => {}); await writable.abort(e).catch(() => {}); }
  })(); ctx?.waitUntil?.(akit); return new Response(readable, durum);
}
