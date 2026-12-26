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
  if (/\.pdf$/i.test(yol)) return { tur: 'pdf', ad: 'PDF', url, cerceve: url };
  return { tur: 'baglanti', ad: ev, url };
}

/** Yapıştırılan serbest metinden "başlık + link" satırları çıkarır. */
export function topluCoz(metin) {
  return String(metin || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(s => {
    const linkler = (s.match(/https?:\/\/[^\s,;<>"]+/g) || []).filter(guvenliUrl);
    let t = s; for (const l of linkler) t = t.replace(l, ' ');
    let tarih = null;
    t = t.replace(/(?:^|\s)(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?(?=\s|$)/, (_, g, a, y) => {
      if (+g < 1 || +g > 31 || +a < 1 || +a > 12) return _;
      tarih = { gun: +g, ay: +a, yil: y ? +y : null }; return ' ';
    });
    let tip = null;
    t = t.replace(/(?:^|\s)(reels?|video|carousel|kaydırmalı|story|hikâye|hikaye|post|tek görsel)(?=\s|$|[-–|:])/i, (_, x) => {
      x = x.toLocaleLowerCase('tr');
      tip = /reel|video/.test(x) ? 'reel' : /carousel|kaydır/.test(x) ? 'carousel' : /story|hik/.test(x) ? 'story' : 'post'; return ' ';
    });
    return { baslik: t.replace(/\s+/g, ' ').replace(/^[\s\-–|:•*]+|[\s\-–|:]+$/g, '').trim(), linkler, tarih, tip };
  }).filter(x => x.baslik || x.linkler.length);
}
