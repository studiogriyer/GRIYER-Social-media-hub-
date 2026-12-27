// Teslim linkini tanır ve rahat bir önizlemeye çevirir. Hem tarayıcıda hem sunucuda çalışır.
const SAYI = /^\d+$/;

export function guvenliUrl(ham) {
  try {
    const u = new URL(String(ham || '').trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u : null;
  } catch { return null; }
}

/** @returns {null|{tur,ad,cerceve?,gorsel?,kucuk?,indir?,id?,oran?,url}} */
export function baglantiCoz(ham) {
  const u = guvenliUrl(ham);
  if (!u) return null;
  const ev = u.hostname.replace(/^www\./, ''), yol = u.pathname, url = u.href;
  let m;

  if (ev === 'drive.google.com') {
    if ((m = yol.match(/\/folders\/([\w-]+)/)))
      return { tur: 'drive-klasor', ad: 'Drive klasörü', id: m[1], url, cerceve: `https://drive.google.com/embeddedfolderview?id=${m[1]}#grid` };
    const id = (yol.match(/\/d\/([\w-]+)/) || [])[1] || (/^[\w-]+$/.test(u.searchParams.get('id') || '') ? u.searchParams.get('id') : null);
    if (id) return {
      tur: 'drive', ad: 'Drive', id, url,
      cerceve: `https://drive.google.com/file/d/${id}/preview`,
      gorsel: `https://drive.google.com/thumbnail?id=${id}&sz=w2000`,
      kucuk: `https://drive.google.com/thumbnail?id=${id}&sz=w600`,
      indir: `https://drive.google.com/uc?export=download&id=${id}`
    };
  }
  if (ev === 'docs.google.com' && (m = yol.match(/^\/(document|presentation|spreadsheets)\/d\/([\w-]+)/)) && m[2] !== 'e') {
    const ad = { document: 'Google Docs', presentation: 'Google Slides', spreadsheets: 'Google Sheets' }[m[1]];
    return { tur: 'google-' + m[1], ad, id: m[2], url, oran: m[1] === 'presentation' ? '16/9' : undefined,
      cerceve: `https://docs.google.com/${m[1]}/d/${m[2]}/${m[1] === 'presentation' ? 'embed?rm=minimal' : 'preview'}`,
      kucuk: `https://drive.google.com/thumbnail?id=${m[2]}&sz=w600` };
  }
  if (ev === 'figma.com' && (m = yol.match(/^\/(design|file|proto|board|slides|deck)\/([\w]+)/))) {
    const tip = m[1] === 'file' ? 'design' : m[1];
    const q = new URLSearchParams({ 'embed-host': 'griyer' });
    for (const k of ['node-id', 'page-id', 'starting-point-node-id', 'scaling', 'content-scaling']) if (u.searchParams.get(k)) q.set(k, u.searchParams.get(k));
    if (tip === 'proto') { q.set('hide-ui', '1'); if (!q.has('scaling')) q.set('scaling', 'contain'); } else q.set('footer', 'false');
    return { tur: 'figma', ad: tip === 'proto' ? 'Figma prototip' : 'Figma', id: m[2], url, cerceve: `https://embed.figma.com/${tip}/${m[2]}/hub?${q}` };
  }
  const yt = ev === 'youtu.be' ? yol.slice(1).split('/')[0]
    : ev.endsWith('youtube.com') ? (u.searchParams.get('v') || (yol.match(/^\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1]) : null;
  if (yt && /^[\w-]{6,}$/.test(yt)) {
    return { tur: 'youtube', ad: 'YouTube', id: yt, url, oran: yol.startsWith('/shorts') ? '9/16' : '16/9',
      cerceve: `https://www.youtube-nocookie.com/embed/${yt}?rel=0`, kucuk: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` };
  }
  if (ev === 'vimeo.com' || ev === 'player.vimeo.com') {
    const p = yol.split('/').filter(Boolean), i = p.findIndex(x => SAYI.test(x));
    if (i >= 0) {
      const h = u.searchParams.get('h') || (/^[\da-f]{6,}$/.test(p[i + 1] || '') ? p[i + 1] : '');
      return { tur: 'vimeo', ad: 'Vimeo', id: p[i], url, oran: '16/9', cerceve: `https://player.vimeo.com/video/${p[i]}${h ? '?h=' + encodeURIComponent(h) : ''}` };
    }
  }
  if (ev === 'instagram.com' && (m = yol.match(/\/(p|reel|tv)\/([\w-]+)/)))
    return { tur: 'instagram', ad: 'Instagram', id: m[2], url, cerceve: `https://www.instagram.com/${m[1]}/${m[2]}/embed` };
  if (ev === 'dropbox.com') {
    const d = new URL(url); d.searchParams.delete('dl'); d.searchParams.set('raw', '1');
    if (/\.(png|jpe?g|webp|gif)$/i.test(yol)) return { tur: 'gorsel', ad: 'Dropbox', url, gorsel: d.href, kucuk: d.href };
    if (/\.(mp4|mov|webm)$/i.test(yol)) return { tur: 'video', ad: 'Dropbox', url, video: d.href };
    return { tur: 'baglanti', ad: 'Dropbox', url };
  }
  if (/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(yol)) return { tur: 'gorsel', ad: 'Görsel', url, gorsel: url, kucuk: url };
  if (/\.(mp4|webm|mov)$/i.test(yol)) return { tur: 'video', ad: 'Video', url, video: url };
  if (/\.pdf$/i.test(yol)) return { tur: 'pdf', ad: 'PDF', url };
  return { tur: 'baglanti', ad: ev, url };
}

const AY = ['oca', 'şub', 'mar', 'nis', 'may', 'haz', 'tem', 'ağu', 'eyl', 'eki', 'kas', 'ara'];
const AY_AD = '(?:ocak|oca|şubat|şub|mart|mar|nisan|nis|mayıs|may|haziran|haz|temmuz|tem|ağustos|ağu|eylül|eyl|ekim|eki|kasım|kas|aralık|ara)';
const GUN = '(?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar|pzt|sal|çar|per|cum|cmt|paz)';
const TUR = { reel: 'reels?|video', carousel: 'carousel|kaydırmalı', story: 'story|hikâye|hikaye', post: 'post|tek görsel' };
const SON = '(?=$|[\\s,;:|)\\]–-])', ON = '(?:^|(?<=[\\s,;:|(\\[–-]))';
const TARIH = `(?:${GUN}[\\s,]+)?(?:(?<y1>\\d{4})-(?<a1>\\d{2})-(?<g1>\\d{2})|(?<g2>\\d{1,2})[./](?<a2>\\d{1,2})(?:[./](?<y2>\\d{4}|\\d{2}))?\\.?|(?<g3>\\d{1,2})\\s+(?<ad>${AY_AD})(?:\\s+(?<y3>\\d{4}))?)(?:[\\s,]+${GUN})?`;
const kalip = (s, uc) => new RegExp(uc === 'bas' ? `^[(\\[]?(?:${s})[)\\]]?${SON}` : `${ON}[(\\[]?(?:${s})[)\\]]?$`, 'iu');
const KALIP = Object.fromEntries(['bas', 'son'].map(u => [u, { tarih: kalip(TARIH, u), saat: kalip('(?:saat\\s+)?(?<sa>[01]?\\d|2[0-3]):(?<dk>[0-5]\\d)', u), tur: Object.entries(TUR).map(([k, v]) => [k, kalip(v, u)]) }]));
const BASLIK = new RegExp(`^(?:${AY_AD}\\s*(?:\\d{4})?\\s*(?:(?:ayı\\s+)?(?:içerik|plan|takvim|paylaşım)\\p{L}*)*)\\s*:?$`, 'iu');
const SUS_BAS = /^(?:[\s\-–—|:;,•*_#>.]+|\[[ xX]?\]|\d{1,2}[).](?=\s)|\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)/u, SUS_SON = /(?:[\s\-–—|:;,•*_]+|\p{Extended_Pictographic}\u{FE0F}?)$/u;

/** Yapıştırılan serbest metni içeriklere ayırır: tarih, saat, tür ve başlık satırın başından ve sonundan soyulur; yalnız linkten oluşan satır öncekine eklenir. */
export function topluCoz(metin) {
  const cikti = [];
  for (let s of String(metin || '').split(/\r?\n/)) {
    s = s.trim().replace(/^\[?\d{1,2}[./]\d{1,2}[./]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\]?\s*[-–]?\s*[^:\d]{1,40}:\s*/, '').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '$1 $2')
      .replace(/(^|[\s(])((?:(?:drive|docs)\.google\.com|(?:www\.)?(?:figma|youtube|vimeo|dropbox)\.com|youtu\.be)\/)/gi, '$1https://$2');
    const linkler = (s.match(/https?:\/\/[^\s,;<>"]+/g) || []).filter(guvenliUrl);
    let t = s; for (const l of linkler) t = t.replace(l, ' '); t = t.trim();
    if (!t && !linkler.length) continue;
    if (!linkler.length && BASLIK.test(t.toLocaleLowerCase('tr').replace(/[*_#]/g, '').trim())) continue;
    let tarih = null, saat = null, tip = null;
    for (const uc of ['son', 'bas']) for (let eski; eski !== t;) {
      eski = t; t = t.replace(uc === 'bas' ? SUS_BAS : SUS_SON, m => uc === 'bas' && /^\d/.test(m) && KALIP.bas.tarih.test(t) ? m : '').trim();
      const k = KALIP[uc]; let m;
      if (!tarih && (m = t.match(k.tarih))) {
        const q = m.groups, gun = +(q.g1 || q.g2 || q.g3), ay = q.ad ? AY.indexOf(q.ad.toLocaleLowerCase('tr').slice(0, 3)) + 1 : +(q.a1 || q.a2), y = q.y1 || q.y2 || q.y3;
        if (gun >= 1 && ay >= 1 && ay <= 12 && gun <= new Date(Date.UTC(y ? +y : 2028, ay, 0)).getUTCDate()) { tarih = { gun, ay, yil: y ? (y.length === 2 ? 2000 + +y : +y) : null }; t = t.replace(m[0], '').trim(); continue; }
      }
      if (!saat && (m = t.match(k.saat))) { saat = m.groups.sa.padStart(2, '0') + ':' + m.groups.dk; t = t.replace(k.saat, '').trim(); continue; }
      if (!tip) for (const [ad, r] of k.tur) if (r.test(t)) { tip = ad; t = t.replace(r, '').trim(); break; }
    }
    const baslik = t.replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();
    if (!baslik && !tarih && !tip && cikti.length) { cikti.at(-1).linkler.push(...linkler); continue; }
    cikti.push({ baslik, linkler, tarih, saat, tip });
  }
  return cikti;
}
