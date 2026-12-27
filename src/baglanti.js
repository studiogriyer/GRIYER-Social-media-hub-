// Teslim linkini tanır ve rahat bir önizlemeye çevirir. Hem tarayıcıda hem sunucuda çalışır.
const SAYI = /^\d+$/, ANAHTAR = /^[\w-]+$/;

export function guvenliUrl(ham) {
  try {
    const u = new URL(String(ham || '').trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u : null;
  } catch { return null; }
}
const adindan = s => { try { return decodeURIComponent(s || '').replace(/\.\w{2,4}$/, '').replace(/[-_+]+/g, ' ').trim(); } catch { return ''; } };

/** Sayfa içinde açılmayan ama stüdyoda sık gelen kaynaklar. neden: herkese; not: yalnız ekibe. */
const KART = [
  [['frame.io', 'f.io'], 'Frame.io', 'Video, Frame.io’da izleniyor ve notlar orada kalıyor.', 'Kapak görseli eklerseniz müşteri burada ne olduğunu görür. Onay videosu için Vimeo ya da Drive linki sayfanın içinde oynar.'],
  [['wetransfer.com', 'we.tl'], 'WeTransfer', 'Dosyalar WeTransfer’dan indiriliyor; link bir süre sonra kapanır.', 'WeTransfer linki kısa sürede kapanır (ücretsiz planda en çok 3 gün). Kalıcı olması için dosyayı Drive’a koyun.'],
  [['onedrive.live.com', '1drv.ms', 'sharepoint.com'], 'OneDrive', 'Dosya kurum hesabıyla OneDrive’da açılıyor.', 'Kapak görseli eklerseniz dosyayı açamayan da burada ne olduğunu görür.'],
  [['canva.com', 'canva.link'], 'Canva', 'Tasarım Canva’da açılıyor.', 'Sayfanın içinde görünmesi için PDF ya da görsel olarak Drive’a koyun.']];

/**
 * cerceve: gömülecek adres · oran: biliniyorsa en/boy · kaydirir: içinde gezinilen kaynak (telefonda ayrı pencerede açılır)
 * oneri: linkin içinden okunan ad
 * @returns {null|{tur,ad,cerceve?,gorsel?,kucuk?,id?,oran?,kaydirir?,oneri?,neden?,not?,url}}
 */
export function baglantiCoz(ham) {
  const u = guvenliUrl(ham);
  if (!u) return null;
  const ev = u.hostname.replace(/^www\./, ''), yol = u.pathname, url = u.href, p = yol.split('/').filter(Boolean);
  const ait = d => ev === d || ev.endsWith('.' + d), al = (k, r = ANAHTAR) => { const v = u.searchParams.get(k) || ''; return r.test(v) ? v : ''; };
  let m;

  if (ev === 'drive.google.com' || ev === 'drive.usercontent.google.com') {
    // Eski dosyaların linkindeki resourcekey düşerse Drive “erişim yok” der; bütün adreslere taşınır.
    const rk = al('resourcekey'), r = rk ? '&resourcekey=' + rk : '';
    const klasor = (yol.match(/\/folders\/([\w-]+)/) || [])[1] || (/folderview$/.test(yol) && al('id'));
    if (klasor) return { tur: 'drive-klasor', ad: 'Drive klasörü', id: klasor, url, kaydirir: true, cerceve: `https://drive.google.com/embeddedfolderview?id=${klasor}${r}#grid` };
    const id = (yol.match(/\/d\/([\w-]+)/) || [])[1] || al('id');
    if (id) return {
      tur: 'drive', ad: 'Drive', id, url, kaydirir: true,
      cerceve: `https://drive.google.com/file/d/${id}/preview${rk ? '?resourcekey=' + rk : ''}`,
      gorsel: `https://drive.google.com/thumbnail?id=${id}&sz=w2000${r}`,
      kucuk: `https://drive.google.com/thumbnail?id=${id}&sz=w600${r}`
    };
  }
  if (ev === 'docs.google.com' && (m = yol.match(/^\/(document|presentation|spreadsheets)(?:\/u\/\d+)?\/d\/(e\/)?([\w-]+)/)) && m[3] !== 'e') {
    const [, tip, yayinli, id] = m, kok = `https://docs.google.com/${tip}/d/${yayinli || ''}${id}/`, rk = al('resourcekey'), sunum = tip === 'presentation';
    // Sunumda alt çubuk açık kalır: ileri, geri ve sayfa seçimi oradadır (oran çubuğu da sayar).
    return { tur: 'google-' + tip, ad: { document: 'Google Docs', presentation: 'Google Slides', spreadsheets: 'Google Sheets' }[tip], id, url, kaydirir: true, oran: sunum ? '960/569' : undefined,
      cerceve: kok + (sunum ? 'embed?start=false&loop=false' : yayinli ? (tip === 'document' ? 'pub?embedded=true' : 'pubhtml?widget=true') : 'preview' + (rk ? '?' : '')) + (rk ? (sunum || yayinli ? '&' : '') + 'resourcekey=' + rk : ''),
      ...(yayinli ? {} : { kucuk: `https://drive.google.com/thumbnail?id=${id}&sz=w600${rk ? '&resourcekey=' + rk : ''}` }) };
  }
  if ((ev === 'figma.com' || ev === 'embed.figma.com') && (m = yol.match(/^\/(design|file|proto|board|slides|deck)\/(\w+)(?:\/branch\/(\w+))?(?:\/([^/]+))?/))) {
    const tip = m[1] === 'file' ? 'design' : m[1], q = new URLSearchParams({ 'embed-host': 'griyer' });
    for (const k of ['node-id', 'page-id', 'starting-point-node-id', 'scaling', 'content-scaling', 'hotspot-hints']) if (u.searchParams.get(k)) q.set(k, u.searchParams.get(k));
    if (tip === 'proto' && !q.has('scaling')) q.set('scaling', 'contain');
    // Alt bilgi kapanır, ileri/geri okları kalır: tıklanacak yeri olmayan prototipte de ekranlar gezilebilir.
    q.set('footer', 'false');
    return { tur: 'figma', ad: { proto: 'Figma prototip', board: 'FigJam', slides: 'Figma Slides', deck: 'Figma Slides' }[tip] || 'Figma', id: m[3] || m[2], url, kaydirir: true, oneri: adindan(m[4]), oran: tip === 'slides' || tip === 'deck' ? '16/9' : undefined,
      cerceve: `https://embed.figma.com/${tip}/${m[2]}${m[3] ? '/branch/' + m[3] : ''}/hub?${q}` };
  }
  const yt = ev === 'youtu.be' ? p[0] : ait('youtube.com') || ait('youtube-nocookie.com') ? (u.searchParams.get('v') || (yol.match(/^\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1]) : null;
  if (yt && /^[\w-]{6,}$/.test(yt)) {
    const b = al('t', /^\d+s?$/) || al('start', SAYI);
    return { tur: 'youtube', ad: 'YouTube', id: yt, url, oran: yol.startsWith('/shorts') ? '9/16' : '16/9',
      cerceve: `https://www.youtube-nocookie.com/embed/${yt}?rel=0${b ? '&start=' + parseInt(b) : ''}`, kucuk: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` };
  }
  if (ait('vimeo.com')) {
    // Vitrin ve inceleme adreslerindeki ilk sayı video değildir; yalnız gerçek video kimliği gömülür.
    const v = p.lastIndexOf('video') >= 0 ? p.lastIndexOf('video') : p.lastIndexOf('videos'), i = v >= 0 && SAYI.test(p[v + 1] || '') ? v + 1 : /^(showcase|album|event|user\d*|folder)$/.test(p[0] || '') || p.includes('review') ? -1 : p.findIndex(x => SAYI.test(x));
    if (i >= 0) {
      const h = al('h', /^[\da-z]+$/i) || (/^[\da-f]{6,}$/.test(p[i + 1] || '') ? p[i + 1] : '');
      return { tur: 'vimeo', ad: 'Vimeo', id: p[i], url, oran: '16/9', cerceve: `https://player.vimeo.com/video/${p[i]}?${h ? 'h=' + h + '&' : ''}title=0&byline=0&portrait=0` };
    }
    return { tur: 'baglanti', ad: 'Vimeo', url, neden: 'Bu Vimeo sayfası ayrı sekmede açılıyor.', not: 'Bu bir vitrin, etkinlik ya da inceleme sayfası. Burada oynaması için videonun kendi linkini yapıştırın.' };
  }
  if (ait('instagram.com') && (m = yol.match(/\/(p|reels?|tv)\/([\w-]+)/)))
    return { tur: 'instagram', ad: 'Instagram', id: m[2], url, cerceve: `https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/embed` };
  if (ait('dropbox.com')) {
    const d = new URL(url); d.searchParams.delete('dl'); d.searchParams.set('raw', '1'); const oneri = /\.\w{2,4}$/.test(yol) ? adindan(p.at(-1)) : '';
    if (/\.(png|jpe?g|webp|gif)$/i.test(yol)) return { tur: 'gorsel', ad: 'Dropbox', url, oneri, gorsel: d.href, kucuk: d.href };
    if (/\.(mp4|mov|webm)$/i.test(yol)) return { tur: 'video', ad: 'Dropbox', url, oneri, video: d.href };
    return { tur: 'baglanti', ad: /^\/(sh|scl\/fo)\//.test(yol) ? 'Dropbox klasörü' : 'Dropbox', url, oneri, neden: 'Dropbox bu dosyayı kendi sayfasında açıyor.', not: 'Dropbox’tan yalnız görsel ve videolar sayfanın içinde açılır. PDF ve klasör için Drive linki kullanın.' };
  }
  for (const [adresler, ad, neden, not] of KART) if (adresler.some(ait)) return { tur: 'baglanti', ad, url, neden, not };
  const oneri = adindan(p.at(-1));
  if (/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(yol)) return { tur: 'gorsel', ad: 'Görsel', url, oneri, gorsel: url, kucuk: url };
  if (/\.(mp4|webm|mov)$/i.test(yol)) return { tur: 'video', ad: 'Video', url, oneri, video: url };
  if (/\.pdf$/i.test(yol)) return { tur: 'pdf', ad: 'PDF', url, oneri, neden: 'PDF ayrı sekmede açılıyor.', not: 'PDF’in sayfanın içinde açılması için Drive linki kullanın.' };
  return { tur: 'baglanti', ad: ev, url, neden: 'Bu link sayfanın içinde açılmıyor. Kaynağında açıp bakın.' };
}

const AY = ['oca', 'şub', 'mar', 'nis', 'may', 'haz', 'tem', 'ağu', 'eyl', 'eki', 'kas', 'ara'];
const AY_AD = '(?:ocak|oca|şubat|şub|mart|mar|nisan|nis|mayıs|may|haziran|haz|temmuz|tem|ağustos|ağu|eylül|eyl|ekim|eki|kasım|kas|aralık|ara)';
const GUN = '(?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar|pzt|sal|çar|per|cum|cmt|paz)';
const TUR = { reel: 'reels?|video', carousel: 'carousel|kaydırmalı', story: 'story|hikâye|hikaye', post: 'post|tekli gönderi|tek görsel' };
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
      .replace(/(^|[\s(])((?:(?:drive|docs)\.google\.com|(?:www\.)?(?:figma|youtube|vimeo|dropbox|instagram|wetransfer)\.com|(?:app\.|next\.)?frame\.io|f\.io|we\.tl|youtu\.be)\/)/gi, '$1https://$2');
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
