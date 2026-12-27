// Notion dışa aktarımını (Markdown & CSV ya da HTML, zip'i açılmış klasör) hub yedeğine çevirir.
//   node araclar/notiondan.mjs <klasör> --prova                      yalnız özet, hiçbir şey yazılmaz
//   node araclar/notiondan.mjs <klasör> --cikti ozel/tasima.json     sonra: node araclar/yedekten-sql.mjs ozel/tasima.json > ozel/tasima.sql
// Kural: okunan her satır tam bir kez hesaba girer (taşındı / yapı / gizlendi / başka marka / anlaşılamadı). Şifre değeri hiçbir yere yazılmaz.
import { readFileSync, readdirSync, writeFileSync, existsSync, statSync, chmodSync, mkdirSync } from 'node:fs';
import { join, relative, dirname, basename, extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { kimlik, gunu } from '../src/cekirdek.js';
import { baglantiCoz, guvenliUrl, topluCoz } from '../src/baglanti.js';

/* ---------- metin yardımcıları ---------- */
/** Karşılaştırma biçimi: küçük harf, Türkçe harfler sade (İ/ı/ş/ç…); Mac'in ayrık harfleri de aynı sonucu verir. */
export const sade = s => String(s ?? '').normalize('NFC').replace(/[İIı]/g, 'i').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
const bosluk = s => String(s ?? '').replace(/[\u00a0\s]+/g, ' ').trim();
const kacisSil = s => s.replace(/\\([\\`*_{}[\]()#+\-.!~|>"'$])/g, '$1');
const suslemeSil = s => bosluk(kacisSil(s).replace(/\*\*|__(?=\S)|(?<=\S)__|`/g, '').replace(/(^|\s)\*(\S[^*]*)\*(?=\s|$)/g, '$1$2'));
const ozet = (...p) => createHash('sha256').update(p.join('\u0000')).digest('base64url').slice(0, 12);
const KIMLIK = /[ _-]?([0-9a-f]{32})(_all)?$/i;
const adAyir = ad => { const m = ad.match(KIMLIK); return { ad: bosluk(m ? ad.slice(0, m.index) : ad.replace(/_all$/, '')), kimlik: m ? m[1].toLowerCase() : null, hepsi: /_all$/.test(ad) }; };
const cozUrl = u => { try { return decodeURIComponent(u); } catch { return u; } };

/* ---------- gizli bilgi ---------- */
const GIZLI = /(?<![a-z])(?:sifre|parola|password|passwd|passcode|pwd|pass(?![a-z])|kullanici ad|username|user name|user ?id|login|giris bilgi|hesap bilgi|erisim bilgi|dogrulama kod|guvenlik kod|2fa|iki asamali|yedek kod|backup code|recovery|api[ _-]?(?:key|anahtar)|access[ _]?token|gizli anahtar|credential)/;
const URLLER = /(?:https?|ftp):\/\/[^\s<>"|]+/gi;
const gizliUrl = ham => { try { const u = new URL(ham); return !!u.password || [...u.searchParams.keys()].some(k => /^(?:password|passwd|pwd|pass|sifre|token|access_token|api_?key|secret)$/i.test(k)); } catch { return false; } };
const gucluMu = t => t.length >= 8 && t.length <= 64 && /[a-z]/.test(t) && /[A-Z]/.test(t) && /\d/.test(t) && /[!@#$%^&*?+=~]/.test(t) && !/^[#@][\p{L}\w.]+$/u.test(t) && !/^[^\s@]+@[\w-]+(\.[\w-]+)+$/.test(t);
/** Satır şifre ya da hesap bilgisi gibi görünüyor mu? Yanılırsa fazla atar, az değil. */
export function gizliMi(ham) {
  const s = kacisSil(String(ham ?? '')), url = s.match(URLLER) || [];
  if (url.some(u => gizliUrl(u.replace(/[)\]]+$/, '')))) return true;
  const m = s.replace(/\]\([^)]*\)/g, ']').replace(URLLER, ' ');
  if (GIZLI.test(sade(m))) return true;
  const p = m.split(/[\s|]+/).filter(x => /[\p{L}\d]/u.test(x)), ek = p.flatMap(x => x.split(/[/:]/));
  if (p.length <= 3 && [...p, ...ek].some(gucluMu)) return true;
  return /[^\s@]+@[\w-]+\.[\w.-]+/.test(m) && ek.some(x => !x.includes('@') && x.length >= 6 && /\d/.test(x) && /\p{L}/u.test(x));
}
/** Sayfa adının içine şifre yazılmış olabilir: şüpheli addan yalnız bilinen sözcükler kalır. */
const BILINEN = /^(?:instagram|linkedin|facebook|tiktok|youtube|pinterest|sosyal|medya|social|media|hesap\w*|giris\w*|bilgi\w*|erisim\w*|accounts?|info|ve|and)$/;
const guvenliAd = ad => gizliMi(ad) ? bosluk(ad.split(/\s+/).map(x => { const y = sade(x).replace(/[^a-z]/g, ''); return /^[\p{L}'’:]+$/u.test(x) && (BILINEN.test(y) || GIZLI.test(y)) ? x.replace(/:$/, '') : '…'; }).join(' ').replace(/(?:… ?)+/g, '… ')) : ad;

/* ---------- tarih ---------- */
const AYLAR = { ocak: 1, oca: 1, january: 1, jan: 1, subat: 2, sub: 2, february: 2, feb: 2, mart: 3, mar: 3, march: 3, nisan: 4, nis: 4, april: 4, apr: 4, mayis: 5, may: 5, haziran: 6, haz: 6, june: 6, jun: 6, temmuz: 7, tem: 7, july: 7, jul: 7, agustos: 8, agu: 8, august: 8, aug: 8, eylul: 9, eyl: 9, september: 9, sept: 9, sep: 9, ekim: 10, eki: 10, october: 10, oct: 10, kasim: 11, kas: 11, november: 11, nov: 11, aralik: 12, ara: 12, december: 12, dec: 12 };
const AY_ADI = '(?:' + Object.keys(AYLAR).sort((a, b) => b.length - a.length).join('|') + ')';
const iki = n => String(n).padStart(2, '0');
const gunVar = (y, a, g) => a >= 1 && a <= 12 && g >= 1 && g <= new Date(Date.UTC(y, a, 0)).getUTCDate();
const DOLGU = /(?<![a-z])(?:teslim(?:i|at|ler|leri)?|plan(?:i|lari)?|icerik(?:ler|leri)?|ayi|takvim(?:i)?|paylasim(?:lar|lari)?|klasor(?:u)?|gonderi(?:ler|leri)?|content|monthly|calendar|delivery|social media|sosyal medya|ve|and)(?![a-z])/g;
/** Metin bütünüyle bir ay (ya da birkaç ay) adıysa çözer; cümle içinde geçen ay sayılmaz. → {aylar:[{ay,yil}]} | null */
export function ayCoz(ham) {
  let t = sade(kacisSil(String(ham ?? ''))).replace(/\p{Extended_Pictographic}|\uFE0F/gu, ' ').replace(/[*_#>`:()[\]]+/g, ' ').replace(/\s+/g, ' ').trim(), m;
  t = t.replace(DOLGU, ' ').replace(/^[\s\-–—|,]+|[\s\-–—|,]+$/g, '').replace(/\s+/g, ' ');
  if ((m = t.match(/^(0?[1-9]|1[0-2])[-./ ]?(20\d\d)$/))) return { aylar: [{ ay: +m[1], yil: +m[2] }] };
  if ((m = t.match(/^(20\d\d)[-./ ](0?[1-9]|1[0-2])$/))) return { aylar: [{ ay: +m[2], yil: +m[1] }] };
  const parca = [...t.matchAll(new RegExp(`(?<![a-z])${AY_ADI}(?![a-z])|20\\d\\d`, 'g'))].map(x => x[0]);
  if (!parca.some(x => AYLAR[x]) || t.replace(new RegExp(`(?<![a-z])${AY_ADI}(?![a-z])|20\\d\\d`, 'g'), '').replace(/[\s\-–—|,./&+]/g, '')) return null;
  const aylar = []; for (const x of parca) { if (AYLAR[x]) aylar.push({ ay: AYLAR[x], yil: null }); else if (aylar.length && !aylar.at(-1).yil) aylar.at(-1).yil = +x; else if (aylar.length) return null; else aylar.bas = +x; }
  if (aylar.bas) aylar.forEach(a => (a.yil ??= aylar.length === 1 ? aylar.bas : null));
  // "Ocak — Şubat 2026": yıl ikisine de aittir. "Aralık – Ocak 2026": Aralık'ın yılı yazmıyor, boş kalır.
  for (let i = aylar.length - 2; i >= 0; i--) if (!aylar[i].yil && aylar[i + 1].yil && aylar[i].ay < aylar[i + 1].ay) aylar[i].yil = aylar[i + 1].yil;
  return { aylar: [...aylar] };
}
const saatCoz = s => { const m = String(s ?? '').match(/(?<!\d)(\d{1,2})[:.](\d{2})(?::\d{2})?\s*([ap]m)?(?!\d)/i); if (!m) return null; let h = +m[1]; if (m[3]) h = h % 12 + (/p/i.test(m[3]) ? 12 : 0); return h < 24 && +m[2] < 60 ? iki(h) + ':' + m[2] : null; };
/** Notion tarih alanı: "December 4, 2024 8:45 AM", "4 Aralık 2024", "2024-12-04", "4.12.2024", "A → B". Belirsizse hata nedeni döner. */
export function tarihCoz(ham, { yil = null, sira = null } = {}) {
  const [a, b] = bosluk(String(ham ?? '')).replace(/@/g, '').split(/\s*(?:→|->)\s*/), tek = x => {
    const s = sade(x).replace(/\s*\((?:gmt|utc|[a-z]{2,5})[^)]*\)$/, '').replace(/,/g, ' ').replace(/\b\d+(st|nd|rd|th)\b/g, v => parseInt(v)).trim(), saat = /\d:\d\d/.test(s) ? saatCoz(s) : null;
    const d = s.replace(/[t ]*\d{1,2}:\d{2}.*$/, '').replace(/\s+/g, ' ').trim(); let m, y, ay, g;
    if ((m = d.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) [y, ay, g] = [+m[1], +m[2], +m[3]];
    else if ((m = d.match(new RegExp(`^(\\d{1,2})\\.? (${AY_ADI})\\.?(?: (\\d{4}))?(?: [a-z]+)?$`)))) [g, ay, y] = [+m[1], AYLAR[m[2]], m[3] ? +m[3] : null];
    else if ((m = d.match(new RegExp(`^(?:[a-z]+ )?(${AY_ADI})\\.? (\\d{1,2})(?: (\\d{4}))?$`)))) [ay, g, y] = [AYLAR[m[1]], +m[2], m[3] ? +m[3] : null];
    else if ((m = d.match(/^(\d{1,2})([./-])(\d{1,2})(?:\2(\d{4}))?$/))) {
      const [p, q] = [+m[1], +m[3]]; y = m[4] ? +m[4] : null;
      if (m[2] === '.' || p > 12 || p === q) [g, ay] = [p, q]; else if (q > 12) [ay, g] = [p, q];
      else if (sira) [g, ay] = sira === 'gun-ay' ? [p, q] : [q, p]; else return { neden: 'gün/ay sırası belirsiz; --tarih-sirasi gun-ay ya da ay-gun verin' };
    } else return { neden: 'tarih okunamadı' };
    const yy = y || yil; if (!yy) return { neden: 'yıl yazmıyor; --yil verin' };
    return gunVar(yy, ay, g) ? { tarih: `${yy}-${iki(ay)}-${iki(g)}`, saat, yilsiz: !y } : { neden: 'böyle bir gün yok' };
  };
  const x = tek(a || ''); if (x.neden) return x;
  if (b && !/^\d{1,2}:\d{2}/.test(b)) { const y = tek(b); if (y.neden) return { ...x, bitisNeden: y.neden }; if (y.tarih > x.tarih) x.bitis = y.tarih; else if (y.tarih < x.tarih) x.bitisNeden = 'bitiş başlangıçtan önce'; }
  return x;
}

/* ---------- dosyaları okuma ---------- */
export function csvCoz(ham) {
  const s = String(ham).replace(/^\uFEFF/, ''), satir = []; let h = '', r = [], t = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (t) { if (c === '"') { if (s[i + 1] === '"') { h += '"'; i++; } else t = false; } else h += c; }
    else if (c === '"') t = true; else if (c === ',') { r.push(h); h = ''; }
    else if (c === '\n') { r.push(h.replace(/\r$/, '')); satir.push(r); r = []; h = ''; } else h += c;
  }
  if (h || r.length) { r.push(h.replace(/\r$/, '')); satir.push(r); }
  const [bas = [], ...veri] = satir; return { basliklar: bas.map(bosluk), satirlar: veri.filter(x => x.some(y => y.trim())) };
}
const VARLIK = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const varlik = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, k) => k[0] === '#' ? String.fromCodePoint(/^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1)) : VARLIK[k.toLowerCase()] ?? m);
/** HTML gövdesini Markdown'a yakın satırlara indirir; sonrası iki biçimde de aynı yoldan geçer. */
function htmlMetin(h) {
  return varlik(h.replace(/<(style|script|svg|head)\b[\s\S]*?<\/\1>/gi, '').replace(/\r?\n/g, ' ')
    .replace(/<a\b[^>]*class="bookmark[^"]*"[^>]*>[\s\S]*?<\/a>/gi, m => { const u = m.match(/href="([^"]*)"/i)?.[1] || '', b = m.match(/bookmark-title">([\s\S]*?)<\/div>/i)?.[1] || u; return `\n[${b.replace(/<[^>]+>/g, '')}](${u})\n`; })
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, u, t) => `[${t.replace(/<[^>]+>/g, '')}](${u.replace(/\(/g, '%28').replace(/\)/g, '%29')})`)
    .replace(/<img\b[^>]*src="([^"]*)"[^>]*>/gi, (_, u) => /^data:|notion\.so\/icons/.test(u) ? '' : `![görsel](${u})`).replace(/<iframe\b[^>]*src="([^"]*)"[^>]*>/gi, '\n[Gömülü]($1)\n')
    .replace(/<h([1-6])\b[^>]*>/gi, (_, n) => '\n' + '#'.repeat(+n) + ' ').replace(/<(del|s)\b[^>]*>|<\/(del|s)>/gi, '~~')
    .replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi, (_, r) => { const d = [...r.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(x => x[1].replace(/<[^>]+>/g, ' ')); return `\n| ${d.join(' | ')} |\n` + (/<th\b[^>]*>/i.test(r) && !/<td\b/i.test(r) ? `| ${d.map(() => '---').join(' | ')} |\n` : ''); })
    .replace(/<li\b[^>]*>/gi, '\n- ').replace(/<(?:br|hr)\b[^>]*>|<\/?(?:p|div|figure|ul|ol|li|h[1-6]|table|tbody|thead|blockquote|details|summary|aside|figcaption|article|nav|pre)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ''));
}
const htmlHucre = h => { const secili = [...h.matchAll(/class="[^"]*(?:selected-value|status-value)[^"]*"[^>]*>([\s\S]*?)<\/span>/gi)].map(x => x[1]); return bosluk(varlik((secili.length ? secili.join(', ') : /checkbox-on/.test(h) ? 'Yes' : /checkbox-off/.test(h) ? 'No' : h.replace(/<a\b[^>]*href="(https?:[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '$1')).replace(/<svg[\s\S]*?<\/svg>/gi, '').replace(/<[^>]+>/g, ' '))); };
const LINK = /!?\[((?:\\.|\[[^\]]*\]|[^\]\\])*)\]\((<[^>]+>|(?:[^()\s]|\([^()]*\))+)\)/g;

export function klasorOku(kok) {
  const sayfalar = [], tablolar = [], ekler = [], zipler = [], gecilen = [];
  const gez = d => { for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
    const yol = join(d, e.name), g = relative(kok, yol).split(sep).join('/').normalize('NFC');
    if (e.name.startsWith('.') || e.name === '__MACOSX') continue;
    if (e.isDirectory()) { gez(yol); continue; } if (!e.isFile()) { gecilen.push(g); continue; }
    const uz = extname(e.name).toLowerCase(), a = adAyir(basename(g, extname(g))), ust = dirname(g) === '.' ? [] : dirname(g).split('/');
    if (uz === '.zip') { zipler.push(g); continue; }
    if (uz === '.html' && !a.kimlik && /^index$/i.test(a.ad)) { gecilen.push(g); continue; }
    if (uz === '.csv') { tablolar.push({ yol: g, ...a, ust, ...csvCoz(readFileSync(yol, 'utf8')) }); continue; }
    if (uz !== '.md' && uz !== '.html') { ekler.push({ yol: g, ad: e.name, ust }); continue; }
    const ham = readFileSync(yol, 'utf8').replace(/^\uFEFF/, ''), s = { yol: g, kimlik: a.kimlik, ad: a.ad, ust, ozellik: {}, html: uz === '.html' };
    if (s.html) {
      const T = ham.match(/<h1[^>]*class="page-title"[^>]*>([\s\S]*?)<\/h1>/i); if (T) s.ad = bosluk(varlik(T[1].replace(/<[^>]+>/g, ''))) || s.ad;
      s.kimlik ||= ham.match(/<article[^>]*id="([\da-f-]{36})"/i)?.[1].replace(/-/g, '') || null;
      const p = ham.match(/<table class="properties">([\s\S]*?)<\/table>/i);
      if (p) for (const [, r] of p[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) { const k = r.match(/<th\b[^>]*>([\s\S]*?)<\/th>/i), v = r.match(/<td\b[^>]*>([\s\S]*)<\/td>/i); if (k && v && htmlHucre(v[1])) s.ozellik[htmlHucre(k[1])] = htmlHucre(v[1]); }
      let tabloNo = 0, govde = ham.match(/<div class="page-body">([\s\S]*)<\/article>/i)?.[1];
      const aciklama = ham.match(/<p class="page-description">([\s\S]*?)<\/p>/i)?.[1]; if (govde == null) govde = ham.replace(/<header>[\s\S]*?<\/header>/i, '').replace(/^[\s\S]*?<body[^>]*>/i, '');
      // Veritabanı görünümü: satırlar tablo olarak okunur; aynı kimlikli CSV varsa o esas alınır.
      govde = govde.replace(/<table class="collection-content">([\s\S]*?)<\/table>/gi, (_, t) => {
        const R = [...t.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(x => [...x[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(y => htmlHucre(y[1])));
        if (R.length) tablolar.push({ yol: g, ad: s.ad, kimlik: s.kimlik, no: tabloNo++, klasor: g.replace(/\.html$/i, ''), hepsi: false, html: true, ust, basliklar: R[0], satirlar: R.slice(1).filter(x => x.some(Boolean)) }); return ' '; });
      s.metin = (aciklama ? htmlMetin(aciklama) + '\n' : '') + htmlMetin(govde);
    } else {
      const m = ham.match(/^# (.*)(?:\r?\n|$)/); if (m) s.ad = suslemeSil(m[1]) || s.ad;
      s.baslikli = !!m; s.metin = m ? ham.slice(m[0].length) : ham;
    }
    sayfalar.push(s);
  } };
  gez(kok); return { sayfalar, tablolar, ekler, zipler, gecilen };
}

/* ---------- sınıflama ---------- */
const TURLER = [
  ['gizli', x => GIZLI.test(x)],
  ['icerik', x => /yayin takvim|icerik takvim|content calendar|editorial|paylasim takvim|publishing/.test(x)],
  ['plan', x => /content plan|icerik plan|aylik plan|aylik icerik|monthly plan|monthly content|teslim|deliver/.test(x)],
  ['rapor', x => /rapor|report|sunum|presentation|analiz|analytics/.test(x)],
  ['etkinlik', x => /takvim|calendar|ozel gun|special day|etkinlik|event|fuar/.test(x)],
  ['sutun', x => /sutun|pillar/.test(x)], ['kitle', x => /hedef kitle|audience|persona|^kitle/.test(x)], ['ton', x => /(?<![a-z])(?:ton|tonu|tone|uslup)(?![a-z])|marka sesi|brand voice|dil ve/.test(x)],
  ['odak', x => /odak|focus|yol harita|roadmap/.test(x)], ['hesap', x => /^(?:sosyal medya )?hesap(?:lar|lari)?$|^(?:social )?accounts?$|handles/.test(x)],
  ['strateji', x => /strateji|strategy|platform/.test(x)],
  ['cekim', x => /photo|foto|film|cekim|video ars/.test(x)], ['varlik', x => /material|malzeme ars|materyal|arsiv|archive|logo|marka varlik|brand asset|kurumsal kimlik/.test(x)],
  ['gezinme', x => /navigation|gezinme|hub map|hub harita|^menu$/.test(x)]
];
const TUR_ADI = { icerik: 'yayın takvimi', plan: 'aylık plan', rapor: 'rapor/sunum', etkinlik: 'etkinlik takvimi', sutun: 'içerik sütunları', kitle: 'hedef kitle', ton: 'ton', odak: 'odak', hesap: 'hesaplar', strateji: 'strateji', cekim: 'çekim arşivi', varlik: 'marka varlıkları', gezinme: 'gezinme', dosya: 'dosya' };
const BOLUM = { rapor: 'Sunum', strateji: 'Strateji', sutun: 'Strateji', kitle: 'Strateji', ton: 'Strateji', odak: 'Strateji', hesap: 'Strateji', cekim: 'Çekim', varlik: 'Marka varlıkları', plan: 'Teslim' };
const PLATFORM = [['Instagram', /instagram|(?<![a-z])ig(?![a-z])/], ['LinkedIn', /linked ?in/], ['TikTok', /tik ?tok/], ['YouTube', /you ?tube/], ['Facebook', /facebook/], ['Pinterest', /pinterest/], ['X', /twitter|(?<![a-z])x(?![a-z])/], ['Threads', /threads/]];
const platformlar = t => PLATFORM.filter(([, r]) => r.test(sade(t))).map(x => x[0]);
const TIP = [['reel', /reel|video/], ['carousel', /carousel|karusel|kaydirmali/], ['story', /story|stories|hikaye/], ['post', /(?<![a-z])post|gonderi|gorsel|statik|static|image|foto/]];
const tipBul = t => TIP.find(([, r]) => r.test(sade(t)))?.[0] || null;
const BEKLER = /❌|⏳|❓|🚫|⛔|revizyon|askida|kaldirildi|iptal|bekliyor|onay bek|cancel|on hold|taslak|draft|hazirlan|in progress|not started|to ?do|yapilacak|devam/u, YAYINDA = /✅|yayinda|yayinlandi|paylasildi|published|posted|(?<![a-z])live(?![a-z])|tamamlandi|(?<![a-z])done(?![a-z])/u;
const SUTUN = [ // CSV başlığı → alan
  ['yayinUrl', /yayin (?:link|url)|post (?:link|url)|published (?:link|url)|paylasim link/], ['metin2', /caption.*(?:en|ing)|(?:en|ingilizce|english).*(?:caption|metin|copy)|metin en|metin 2/], ['metin', /caption|^metin|^copy$|paylasim metni|^text$|metin tr/],
  ['tarih', /^tarih|date|yayin tarih|^gun$|^when$/], ['ay', /^ay$|month|donem/], ['saat', /^saat|^time$/], ['durum', /durum|status|stage/], ['tip', /^tur|^tip|type|format/],
  ['platform', /platform|kanal|channel|mecra|^hesap/], ['sutun', /sutun|pillar|kategori|category|tema/], ['kredi', /kredi|credit|etiketlenecek/], ['sorumlu', /sorumlu|assign|owner|^kisi/], ['yer', /^yer|konum|location|mekan|venue|sehir/], ['link', /link|url|drive|dosya|file|gorsel|teslim|figma/], ['icNot', /^not|note|aciklama|description|yorum/]
];
const GECERSIZ = /^(?:created|last edited|olusturul|son duzenle|created by|id$)/;
const YER_ETIKET = /^(?:\d{0,2}[ _.-]*)?(?:plan|link|linki|drive|drive link|google drive|klasor|dosya|figma|gomulu|gorsel|video|url|tikla|tiklayin|buradan|ac|open|here|untitled|isimsiz|embed|folder)$/;
const genelEtiket = e => { const x = bosluk(sade(e).replace(/[_*]+/g, ' ')); return !x || YER_ETIKET.test(x) || /^https?:|^www\.|^drive\.google|^docs\.google/.test(x); };
const ISIMSIZ = /^(?:untitled|isimsiz|adsiz|yeni sayfa|new page|bos|-|\.)?$/;

/* ---------- dönüştürme ---------- */
/**
 * @param kaynak klasör yolu ya da klasorOku() çıktısı
 * @param s {marka?, kisi?, yil?, tarihSirasi?, digerMarkalar?:[], tur?:{ad:tür}, onceki?:yedek, anahtarlar?:{id:anahtar}, simdi?:Date, karisik?:bool}
 */
export function donustur(kaynak, s = {}) {
  const K = typeof kaynak === 'string' ? klasorOku(kaynak) : kaynak, simdi = (s.simdi || new Date()).toISOString(), bugun = gunu(simdi), buAy = bugun.slice(0, 7);
  const { sayfalar } = K, uyari = [], anlamadi = [], donusum = [], gizliYer = new Map(), say = { okunan: 0, tasinan: 0, yapi: 0, gizli: 0, diger: 0, anlasilmadi: 0 }, yilKullanim = new Set(), tipsiz = [], yazilanEk = new Set();
  if (!sayfalar.length && !K.tablolar.length) throw new Error(K.zipler.length ? `Klasörde yalnız zip var (${K.zipler.length} dosya). İçteki "…Part-1.zip" dosyasını da açıp o klasörü verin.` : 'Klasörde Notion sayfası bulunamadı (.md, .html ya da .csv).');
  const adlar = Object.fromEntries(sayfalar.filter(p => p.kimlik).map(p => [p.kimlik, p.ad])), klasorAdi = k => { const a = adAyir(k); return adlar[a.kimlik] || a.ad; };
  // "Export-<kimlik>" gibi zip sarmalayıcısı sayfa değildir.
  const derin = x => { const u = x.ust.filter(k => !/^Export[ _-]/i.test(k)); return u; };
  const enUst = Math.min(...sayfalar.map(p => derin(p).length)), kokler = sayfalar.filter(p => derin(p).length === enUst);
  if (kokler.length !== 1 && !s.karisik) throw new Error(`${kokler.length} ayrı ana sayfa bulundu: ${kokler.slice(0, 8).map(p => guvenliAd(p.ad)).join(', ')}${kokler.length > 8 ? '…' : ''}. Müşteriler karışmasın diye durdum. Yalnız tek müşterinin hub sayfasını, "alt sayfaları ekle" ve "alt sayfalar için klasör oluştur" açık olarak dışa aktarın. Hepsi aynı markaysa: --karisik`);
  const kok = kokler.length === 1 ? kokler[0] : null, kokAd = kok && bosluk(kok.ad.replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/\b(?:social media|sosyal medya)\b/giu, '').replace(/\b(?:hub|griyer)\b/giu, '').replace(/^[\s\-–—|·×x:]+|[\s\-–—|·×:]+$/g, ''));
  const markaAdi = bosluk(s.marka || kokAd || ''); if (!markaAdi || gizliMi(markaAdi)) throw new Error('Marka adı ana sayfadan çıkarılamadı. --marka "Marka Adı" ekleyin.');
  const oKayit = t => s.onceki?.kayitlar?.[t] || [], markaKok = ozet('marka', sade(markaAdi)), oMarka = oKayit('marka').find(m => sade(m.ad) === sade(markaAdi) || m.id === markaKok), M = oMarka?.id || markaKok;
  const marka = { id: M, ad: markaAdi.slice(0, 120), revizyonHakki: 2, olusturma: simdi }, C = { icerik: new Map(), teslim: new Map(), etkinlik: new Map(), donem: new Map() };

  const diger = (s.digerMarkalar || []).map(bosluk).filter(x => x && sade(x) !== sade(markaAdi)).map(ad => [ad, new RegExp(`(?<![\\p{L}\\p{N}])${sade(ad).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${sade(ad).length < 4 ? '(?![\\p{L}\\p{N}])' : ''}`, 'u')]);
  const digerVar = (...m) => diger.find(([, r]) => m.some(x => x && r.test(sade(cozUrl(String(x))))))?.[0];
  const yerAdi = (p, no) => `“${guvenliAd(p.ad) || 'isimsiz sayfa'}”${no ? ' ' + no : ''}`;
  const gizle = (p, n = 1) => { const y = yerAdi(p); gizliYer.set(y, (gizliYer.get(y) || 0) + n); say.gizli += n; };
  const anlama = (p, no, neden, metin) => { const d = digerVar(metin); anlamadi.push({ yer: yerAdi(p, no), neden: neden + (d ? `; başka marka adı geçiyor: ${d}` : ''), metin: gizliMi(metin) ? '[gizlendi]' : bosluk(metin).slice(0, 200) }); };
  const kirp = (v, n, p, ad) => { v = String(v ?? '').trim(); if (v.length > n) uyari.push(`${yerAdi(p)}: ${ad} ${v.length} karakterdi, ilk ${n} karakteri taşındı.`); return v.slice(0, n) || null; };
  const urlDuzelt = u => guvenliUrl(u)?.href || null;
  const notionMu = u => /(?:^|\.)notion\.(?:so|site|com)$|notion-static\.com$|^prod-files-secure/.test(guvenliUrl(u)?.hostname || '');

  /** Müşterinin hemen göreceği kayıtta başka marka adı geçiyorsa taşınmaz; içerik ise taslakta kalır. false → satır "başka marka" sayılır. */
  function ekle(tur, v, p, no) {
    const d = digerVar(...Object.entries(v).filter(([k]) => !['id', 'marka', 'olusturma'].includes(k)).map(x => x[1]));
    if (d && tur !== 'icerik') { uyari.push(`${yerAdi(p, no)}: başka müşterinin adı geçiyor (${d}); TAŞINMADI.`); return false; }
    if (d) { v.durum = 'taslak'; v.icNot = `DİKKAT: metinde başka müşterinin adı geçiyor (${d}).\n${v.icNot || ''}`.trim(); uyari.push(`${yerAdi(p, no)}: başka müşterinin adı geçiyor (${d}); müşteri görmesin diye taslakta bırakıldı.`); }
    const e = C[tur].get(v.id); if (e) return e;
    C[tur].set(v.id, v); return v;
  }
  function icerikEkle(v, linkler, p, no, tohum) {
    const ay = v.tarih?.slice(0, 7) || v.ay, gecmis = v.tarih ? v.tarih < bugun : ay < buAy, isaret = sade(v.durumMetni || '') + ' ' + (v.durumMetni || ''), bekler = BEKLER.test(isaret);
    const { durumMetni, tablo, ...g } = v, notlar = [g.icNot, durumMetni && bekler ? `Notion’daki durum: ${bosluk(durumMetni)}` : null];
    if (gecmis && bekler) uyari.push(`${yerAdi(p, no)}: “${v.baslik}” tarihi geçmiş ama durumu bitmemiş görünüyor; taslak yapıldı.`);
    if (!gecmis && YAYINDA.test(isaret)) uyari.push(`${yerAdi(p, no)}: “${v.baslik}” yayında yazıyor ama tarihi gelmemiş; taslak yapıldı.`);
    let id = ozet(M0, 'icerik', ...tohum); for (let n = 2; tablo && C.icerik.has(id); n++) id = ozet(M0, 'icerik', ...tohum, n); const y = { id, marka: M, tip: 'post', ...g, ay, baslik: kirp(v.baslik, 200, p, 'başlık'), metin: kirp(v.metin, 6000, p, 'metin'), metin2: kirp(v.metin2, 6000, p, 'ikinci metin'), icNot: kirp(notlar.filter(Boolean).join('\n'), 4000, p, 'iç not'), kredi: kirp(v.kredi, 1000, p, 'kredi'), durum: gecmis && !bekler ? 'yayinda' : 'taslak', olusturma: simdi, guncel: simdi };
    for (const k of Object.keys(y)) if (y[k] == null || y[k] === '') delete y[k];
    if (C.icerik.has(id)) { uyari.push(`${yerAdi(p, no)}: “${y.baslik}” aynı yerde ikinci kez geçiyor; tek kayıt yapıldı.`); teslimEkle(C.icerik.get(id), linkler, p, no); return C.icerik.get(id); }
    const es = [...C.icerik.values()].find(x => sade(x.baslik) === sade(y.baslik) && x.ay === y.ay && (x.tarih || '') === (y.tarih || '')); if (es) uyari.push(`${yerAdi(p, no)}: “${y.baslik}” Notion’da iki ayrı yerde var; iki kayıt oldu, birini silin.`);
    ekle('icerik', y, p, no); teslimEkle(y, linkler, p, no);
    donusum.push(`${yerAdi(p, no)} → içerik “${y.baslik}” (${y.tarih || y.ay}, ${y.durum === 'yayinda' ? 'yayında' : 'taslak'}${linkler.length ? `, ${linkler.length} dosya` : ''})`); return y;
  }
  const M0 = ozet('kok', sade(markaAdi));
  function teslimEkle(i, linkler, p, no) {
    let n = [...C.teslim.values()].filter(t => t.icerik === i.id).length;
    for (const u of linkler) { const url = urlDuzelt(u), id = ozet(M0, 'teslim', i.id, url); if (C.teslim.has(id)) continue; if (ekle('teslim', { id, marka: M, icerik: i.id, surum: 1, sira: n, url, olusturma: simdi }, p, no)) n++; }
  }
  function dosyaEkle(url, baslik, bolum, aciklama, p, no) {
    url = urlDuzelt(url); const id = ozet(M0, 'dosya', url), e = C.teslim.get(id);
    if (e) { uyari.push(`${yerAdi(p, no)}: aynı link “${e.baslik}” olarak zaten taşındı; ikinci kez eklenmedi (“${bosluk(baslik).slice(0, 80)}”).`); return e; }
    const y = ekle('teslim', { id, marka: M, surum: 1, url, baslik: kirp(baslik, 200, p, 'dosya adı') || baglantiCoz(url)?.ad || 'Dosya', bolum: bolum || 'Diğer', ...(aciklama ? { aciklama: kirp(aciklama, 1000, p, 'açıklama') } : {}), olusturma: simdi }, p, no);
    if (y) donusum.push(`${yerAdi(p, no)} → dosya “${y.baslik}” (${y.bolum})`); return y;
  }
  const klasorSahibi = new Map();
  function klasorEkle(ay, url, etiket, p, no) {
    url = urlDuzelt(url); const id = M + ':' + ay, e = C.donem.get(id);
    if (e) { if (e.klasor === url) return e; uyari.push(`${yerAdi(p, no)}: ${ay} için ikinci bir plan klasörü var; ilki planda, bu “Dosyalar”a eklendi.`); return dosyaEkle(url, genelEtiket(etiket) ? `${ay} · ek klasör` : `${ay} · ${etiket}`, 'Teslim', null, p, no); }
    const y = ekle('donem', { id, marka: M, ay, klasor: url }, p, no); if (!y) return false;
    const o = klasorSahibi.get(url); if (o) uyari.push(`${o} ve ${ay} aynı klasöre bağlı: link yanlış kopyalanmış olabilir, kontrol edin.`); else klasorSahibi.set(url, ay);
    if (Date.parse(ay + '-01') - Date.parse(buAy + '-01') > 95 * 864e5) uyari.push(`${yerAdi(p, no)}: ${ay} üç aydan uzak bir gelecek; yıl yanlış yazılmış olabilir.`);
    donusum.push(`${yerAdi(p, no)} → ${ay} plan klasörü`); return y;
  }
  function etkinlikEkle(v, p, no, tohum) {
    const son = v.bitis || v.tarih; if (son && Date.parse(bugun) - Date.parse(son) > 365 * 864e5) { anlama(p, no, 'bir yıldan eski etkinlik; şablondan kalmış olabilir, taşınmadı', `${v.ad} (${son})`); return null; }
    const y = ekle('etkinlik', { id: ozet(M0, 'etkinlik', ...tohum), marka: M, ...Object.fromEntries(Object.entries({ tarih: v.tarih, bitis: v.bitis, belirsiz: v.belirsiz?.slice(0, 60), ad: kirp(v.ad, 200, p, 'etkinlik adı'), yer: kirp(v.yer, 200, p, 'yer'), not: kirp(v.not, 2000, p, 'not') }).filter(x => x[1])), olusturma: simdi }, p, no);
    if (y) donusum.push(`${yerAdi(p, no)} → etkinlik “${y.ad}” (${y.tarih || y.belirsiz})`); return y;
  }
  const yilTak = (a, baglam) => { const y = a.yil || baglam || s.yil || null; if (!a.yil && !baglam && y) yilKullanim.add(iki(a.ay)); return y ? `${y}-${iki(a.ay)}` : null; };
  const tekYil = t => { const y = [...new Set(String(t).match(/(?<!\d)20[1-4]\d(?!\d)/g) || [])]; return y.length === 1 ? +y[0] : null; };
  // Yalnız "2025", "2025 Arşiv", "2024 İçerik Planı" gibi adlar yıl söyler; cümlede geçen yıl söylemez.
  const yilAdi = t => { const y = tekYil(t); return y && bosluk(sade(t)).split(' ').length <= 4 ? y : null; };

  const ozelTur = Object.fromEntries(Object.entries(s.tur || {}).map(([k, v]) => [sade(k), v]));
  const turu = ad => { const x = bosluk(sade(suslemeSil(ad)).replace(/[_]+/g, ' ')); const t = ozelTur[x] || TURLER.find(([, f]) => f(x))?.[0] || null; return t === 'varlik' && !ozelTur[x] && yilAdi(ad) && /arsiv|archive/.test(x) ? 'plan' : t; }; // "2024 Arşiv": eski ayların planları
  function sayfaBaglami(p) {
    const atalar = derin(p).map(klasorAdi).filter((a, i) => !(kok && i === enUst)), zincir = p === kok ? [] : [p.ad, ...atalar.reverse()];
    const t = zincir.map(turu), g = zincir.findIndex((a, i) => gizliMi(a) || t[i] === 'gizli'), gizli = g >= 0; let yil = null, aylar = null;
    for (const a of zincir) { if (!aylar) { const m = ayCoz(a); if (m) aylar = m.aylar; } yil ||= yilAdi(a); }
    return { tur: t.find(Boolean) || (aylar ? 'plan' : null), gizli, gizliAd: gizli ? zincir.findLast((a, i) => gizliMi(a) || t[i] === 'gizli') : null, yil, aylar, platform: zincir.map(a => platformlar(a)[0]).find(Boolean) || null };
  }

  /* --- marka alanları --- */
  const liste = { odak: [], sutunlar: [], hesaplar: [] }, uzun = { ton: [], kitle: [] };
  function markaSatiri(tur, t, b, p, no) {
    const d = digerVar(t); if (d) { uyari.push(`${yerAdi(p, no)}: strateji metninde başka müşterinin adı geçiyor (${d}); TAŞINMADI.`); return 'diger'; }
    const parca = t.split(/\s*\|\s*|\s+[—–-]\s+/).map(bosluk).filter(Boolean);
    if (tur === 'ton' || tur === 'kitle') uzun[tur].push(t);
    else if (tur === 'sutun') { const h = t.match(/%\s*(\d{1,3})|(\d{1,3})\s*%/), P = parca.map(x => bosluk(x.replace(/[(]?(?:%\s*\d{1,3}|\d{1,3}\s*%)[)]?/, ''))).filter(Boolean); if (!P.length) return null; const [ad, ...n] = P.length > 1 ? P : P[0].split(/:\s+/); liste.sutunlar.push({ ad: ad.slice(0, 80), hedef: h ? +(h[1] || h[2]) : null, not: n.join(' — ') || '' }); }
    else if (tur === 'odak') { const P = parca.length > 1 ? parca : t.split(/:\s+/), don = P.length > 1 ? P.findIndex((x, i) => i && ayDonemi(x)) : -1; liste.odak.push({ ad: P[0], donem: don > 0 ? P[don] : (b.donem || ''), not: P.filter((_, i) => i && i !== don).join(' — ') }); }
    else if (tur === 'hesap') { const pl = platformlar(t)[0] || b.platform || '', P = (parca.length > 1 ? parca : t.split(/:\s+/)).filter((x, i, l) => !(l.length > 1 && platformlar(x)[0] && sade(x).length < 12)); if (!pl && !/^@/.test(t)) return null; liste.hesaplar.push({ ad: P[0] || pl, platform: pl, not: P.slice(1).join(' — ') }); }
    else if (tur === 'strateji' && b.platform) { let h = liste.hesaplar.find(x => x.platform === b.platform); if (!h) liste.hesaplar.push(h = { ad: b.platform, platform: b.platform, not: '' }); h.not = [h.not, t].filter(Boolean).join('\n'); }
    else return null;
    donusum.push(`${yerAdi(p, no)} → marka · ${tur === 'strateji' ? b.platform + ' notu' : TUR_ADI[tur]}`); return 'tasinan';
  }
  const ayDonemi = x => !!ayCoz(x) || /butun yil|tum yil|yil boyu|ceyrek|q[1-4]|(?:ilk|yaz|kis)\w*(?: yari| sezon)?$/.test(sade(x));

  /* --- satırların ortak ön işi: bölümleme ve gizli bilgi ayıklama --- */
  function satirlar(p) {
    const L = []; let gizliAcik = false, sinir = 9, sonDuzey = 9, bosOnce = false;
    p.metin.split(/\r?\n/).forEach((ham, i) => {
      const t0 = ham.trim(); if (!t0) { bosOnce = true; return; } say.okunan++;
      const t = t0.replace(/^(?:>\s*)+/, '').replace(/^[-*+]\s+(?:\[[ xX]\]\s*)?/, '').replace(/^\d{1,2}[.)]\s+(?=\S)/, '').trim(), bas = t0.match(/^(#{1,6})\s+(.*)$/), linkler = [], yerel = [];
      const govde = (bas ? bas[2] : t).replace(LINK, (_, e, u) => { u = u.replace(/^<|>$/g, ''); e = suslemeSil(e); if (/^https?:/i.test(u)) { linkler.push({ e, u }); return ' '; } if (/^mailto:/i.test(u)) return ' ' + e + ' '; yerel.push({ e, u: cozUrl(u) }); return ' '; }).replace(/(?:https?:\/\/)[^\s<>"|]+/g, u => { linkler.push({ e: '', u: u.replace(/[.,;)]+$/, '') }); return ' '; });
      const satir = { no: p.html ? '' : 'satır ' + (i + 1 + (p.baslikli ? 1 : 0)), ara: bosOnce, ham: t0, metin: suslemeSil(govde.replace(/<\/?(?:aside|br|details|summary)[^>]*>/gi, ' ')), duzey: bas ? bas[1].length : ayCoz(govde) && !linkler.length && !yerel.length ? 9 : 0, linkler, yerel, tablo: /^\|.*\|$/.test(t0) };
      if (satir.tablo) satir.metin = bosluk(satir.metin.replace(/^\||\|$/g, ''));
      if (satir.duzey) { if (satir.duzey <= sinir) gizliAcik = false; if (!gizliAcik) sonDuzey = satir.duzey; }
      const yalnizSayfa = yerel.length && !linkler.length && !satir.metin;
      if (!yalnizSayfa && gizliMi(t0)) { // etiket ile değer ayrı satırlarda olabilir: sonraki başlığa kadar ve bir önceki satır da atılır
        const o = L.at(-1); if (!gizliAcik && o && !o.duzey && !o.linkler.length && !o.yerel.length) { L.pop(); gizle(p); }
        if (!gizliAcik) sinir = sonDuzey; gizliAcik = true; gizle(p); return;
      }
      if (gizliAcik) { gizle(p); return; }
      L.push(satir); bosOnce = false;
    });
    return L;
  }
  const yapiMi = x => !x.linkler.length && !x.yerel.length && (/^[\s|:\-–—*_>#]*$/.test(x.metin) || /^\[\/?(?:toc|içindekiler)\]?$/i.test(x.metin));
  function yerelLink(x, p) { // dışa aktarım içindeki sayfa linki yapıdır; ek dosya taşınamaz
    const ek = x.yerel.filter(y => !/\.(?:md|html|csv)(?:#.*)?$/i.test(y.u) && !/^#/.test(y.u)); for (const y of ek) { yazilanEk.add(sade(basename(y.u))); anlama(p, x.no, 'Notion’a yüklenmiş dosya; hub link ister, Drive’a yükleyip ekleyin', guvenliAd(basename(y.u))); } return ek.length;
  }

  /* --- sıradan sayfa --- */
  function sayfaIsle(p) {
    const T = sayfaBaglami(p); if (T.gizli) { const n = p.metin.split('\n').filter(x => x.trim()).length; say.okunan += n; gizle({ ad: T.gizliAd }, n); return; }
    const yigin = [], L = satirlar(p), cevir = (ad, d) => ({ duzey: d, ad, tur: turu(ad), aylar: ayCoz(ad)?.aylar || null, yil: yilAdi(ad), platform: platformlar(ad)[0] || null, donem: ayDonemi(ad) ? ad : null, is: 0 });
    const kapat = b => { if (!b.linkli && !b.is && !b.tur && !b.aylar && !b.yil && !b.platform) { say.yapi--; say.anlasilmadi++; anlama(p, b.no, 'altından hiçbir şey taşınmayan başlık', b.ad); } };
    let sonIcerik = null, sonKlasorAy = null;
    L.forEach((x, n) => {
      if (yapiMi(x)) { say.yapi++; return; }
      if (x.yerel.length && !x.linkler.length && !x.metin) { yerelLink(x, p) ? say.anlasilmadi++ : say.yapi++; return; }
      if (x.duzey) { const ad = x.metin || x.linkler[0]?.e || ''; while (yigin.length && yigin.at(-1).duzey >= x.duzey) kapat(yigin.pop()); yigin.push({ ...cevir(ad, x.duzey), no: x.no, linkli: x.linkler.length }); sonIcerik = null; if (!x.linkler.length) { say.yapi++; return; } }
      if (x.tablo && /^[\s|:-]+$/.test(L[n + 1]?.ham || '') && L[n + 1]) { say.yapi++; return; }
      const en = k => { for (let i = yigin.length - 1; i >= 0; i--) if (yigin[i][k]) return yigin[i][k]; return null; };
      const b = { tur: en('tur') || T.tur || (en('aylar') ? 'plan' : null), yil: en('yil') || T.yil, aylar: en('aylar') || T.aylar, platform: en('platform') || T.platform, donem: en('donem') };
      if (b.tur === 'gizli') { gizle(p); return; }
      const sonuc = satirIsle(x, b); if (sonuc === 'tasinan') yigin.forEach(y => y.is++); say[sonuc]++;
    });
    while (yigin.length) kapat(yigin.pop());

    function satirIsle(x, b) {
      const no = x.no, cizili = /^~~.*~~$/.test(x.metin); let t = x.metin; yerelLink(x, p);
      const red = (neden, m = x.ham) => { anlama(p, no, neden, m); return 'anlasilmadi'; };
      if (cizili) return red('üstü çizili; geçersiz sayıldı');
      const kotu = x.linkler.filter(l => notionMu(l.u) || !guvenliUrl(l.u)), iyi = x.linkler.filter(l => !kotu.includes(l));
      for (const l of kotu) anlama(p, no, 'Notion linki; müşteri açamaz, dosyanın asıl linkini ekleyin', l.e || l.u);
      if (kotu.length && !iyi.length) { if (t && !genelEtiket(t)) return red('linki taşınamayan satır'); return 'anlasilmadi'; }
      const etiket = iyi.map(l => l.e).find(e => !genelEtiket(e)) || '';

      // Satırın ya da linkin kendisi ay adıysa: "Ağustos 2026: [05_Plan](…)" 
      const satirAyi = (t && ayCoz(t)) || (etiket && ayCoz(etiket)); const aylar = satirAyi?.aylar || b.aylar;
      if (b.tur === 'plan' || (satirAyi && iyi.length && (!b.tur || b.tur === 'gezinme'))) {
        const ayK = (aylar || []).map(a => yilTak(a, b.yil)), eksik = ayK.some(a => !a), ay = ayK.find(Boolean) || null;
        if (iyi.length === 0) {
          const c = topluCoz(t)[0]; if (c && c.baslik && ay && ayK.length === 1 && (c.tarih || c.tip)) return planIcerik(c, [], ay);
          return red(ay ? 'tarih ya da tür yazmayan plan satırı' : 'hangi aya ait olduğu belli olmayan plan satırı');
        }
        if (!aylar) { if (b.tur === 'plan') { let n = 0; for (const l of iyi) n += !!dosyaEkle(l.u, etiket || t || p.ad, 'Teslim', null, p, no); uyari.push(`${yerAdi(p, no)}: ay yazmıyor; plan klasörü değil “Dosyalar · Teslim” olarak geldi.`); return n ? 'tasinan' : 'diger'; } }
        else if (eksik && !ay) return red('ayın yılı yazmıyor; --yil verin', x.ham);
        else {
          if (eksik) anlama(p, no, 'bu ayın yılı yazmıyor, yalnız diğer ay taşındı; --yil verin ya da Notion’da yılı ekleyin', aylar.filter((_, i) => !ayK[i]).map(a => `${iki(a.ay)}. ay`).join(', ') + ' ← ' + (satirAyi ? t || etiket : yigin.findLast(q => q.aylar)?.ad || p.ad));
          const ayAdiMi = m => !!ayCoz(m), dosyaVar = iyi.filter(l => baglantiCoz(l.u)?.tur !== 'drive-klasor'), c = topluCoz([t && !ayAdiMi(t) ? t : '', etiket && !ayAdiMi(etiket) ? etiket : ''].filter(Boolean).join(' '))[0];
          const planMi = l => baglantiCoz(l.u)?.tur === 'drive-klasor' || /plan/.test(sade(l.e + ' ' + t));
          if (c && c.baslik && (c.tarih || c.tip || (dosyaVar.length && !/plan/.test(sade(t + ' ' + etiket)))) && ayK.length === 1 && !iyi.every(l => planMi(l) && !c.tarih && !c.tip)) return planIcerik(c, iyi.map(l => l.u), ay);
          if (sonIcerik && (!t || genelEtiket(t)) && !etiket && sonIcerik.sira === L.indexOf(x) - 1) { teslimEkle(sonIcerik.i, iyi.map(l => l.u), p, no); sonIcerik.sira++; donusum.push(`${yerAdi(p, no)} → “${sonIcerik.i.baslik}” dosyası`); return 'tasinan'; }
          let ok = 0; for (const l of iyi) { if (planMi(l) || !C.donem.has(M + ':' + ay) && iyi.length === 1 && !c?.baslik) for (const a of ayK.filter(Boolean)) ok += !!klasorEkle(a, l.u, l.e || t, p, no); else ok += !!dosyaEkle(l.u, genelEtiket(l.e) ? `${ay} · ${!t || genelEtiket(t) || ayAdiMi(t) ? 'dosya' : t}` : `${ay} · ${l.e}`, 'Teslim', null, p, no); }
          if (ok && c?.baslik && t && !genelEtiket(t) && !ayAdiMi(t) && etiket) anlama(p, no, 'linki taşındı, yanındaki metin taşınmadı', t);
          return ok ? 'tasinan' : 'diger';
        }
      }
      if (iyi.length) { // strateji, rapor, arşiv ve diğer sayfalardaki linkler → Dosyalar
        const ust = yigin.at(-1)?.ad; let ok = 0;
        for (const l of iyi) ok += !!dosyaEkle(l.u, !genelEtiket(l.e) ? (ayCoz(l.e) ? `${p.ad} · ${l.e}` : l.e) : t && !genelEtiket(t) ? t : ust && ayCoz(ust) ? `${p.ad} · ${ust}` : ust || p.ad, BOLUM[b.tur] || 'Diğer', !genelEtiket(l.e) && t && !genelEtiket(t) ? t : null, p, no);
        return ok ? 'tasinan' : 'diger';
      }
      if (b.tur === 'etkinlik') {
        const yilB = b.yil || s.yil || null, ayB = b.aylar?.length === 1 ? b.aylar[0] : null, y0 = ayB?.yil || yilB;
        const ar = t.match(/^(\d{1,2})\s*[-–—]\s*(\d{1,2})\s+(\p{L}+)(?:\s+(20\d\d))?[\s:,–—-]+(.+)$/u);
        let ad, tr = null, bt = null, neden = null;
        if (ar && AYLAR[sade(ar[3])]) { const a = tarihCoz(`${ar[1]} ${ar[3]} ${ar[4] || ''}`, { yil: y0 }), e = tarihCoz(`${ar[2]} ${ar[3]} ${ar[4] || ''}`, { yil: y0 }); ad = ar[5]; if (a.neden || e.neden || e.tarih < a.tarih) neden = a.neden || e.neden || 'bitiş başlangıçtan önce'; else [tr, bt] = [a.tarih, e.tarih]; if (!ar[4]) yilNotu(b.yil || ayB?.yil, ar[3]); }
        else { const c = topluCoz(t.replace(/\s\|\s/g, ' '))[0]; if (!c?.baslik) return red('etkinlik adı yok'); ad = c.baslik; if (c.tarih) { const y = c.tarih.yil || y0; if (!y) neden = 'yıl yazmıyor; --yil verin'; else if (gunVar(y, c.tarih.ay, c.tarih.gun)) tr = `${y}-${iki(c.tarih.ay)}-${iki(c.tarih.gun)}`; else neden = 'böyle bir gün yok'; if (!c.tarih.yil) yilNotu(b.yil || ayB?.yil, iki(c.tarih.ay)); } }
        if (neden) return red(neden);
        if (!tr && !b.aylar) return red('tarihi olmayan takvim satırı');
        const v = { ad, tarih: tr, bitis: bt, belirsiz: tr ? null : yigin.findLast?.(q => q.aylar)?.ad || b.aylar.map(a => iki(a.ay) + (a.yil ? '.' + a.yil : '')).join('–') };
        const eskiU = anlamadi.length, e = etkinlikEkle(v, p, no, [p.kimlik || p.yol, sade(ad), tr || v.belirsiz]); return e ? 'tasinan' : anlamadi.length > eskiU ? 'anlasilmadi' : 'diger';
      }
      if (['ton', 'kitle', 'sutun', 'odak', 'hesap', 'strateji'].includes(b.tur)) { const r = markaSatiri(b.tur, t, b, p, no); if (r) return r; return red(b.tur === 'strateji' ? 'hangi strateji alanına ait olduğu belli değil' : `${TUR_ADI[b.tur]} satırı çözülemedi`); }
      return red(b.tur ? `${TUR_ADI[b.tur] || b.tur} sayfasında linksiz metin` : 'yeni sistemde karşılığı bulunamayan metin');

      function planIcerik(c, linkler, ay) {
        let tarih = null, icNot = null; const ayYil = +ay.slice(0, 4), ayNo = +ay.slice(5);
        if (c.tarih) { const y = c.tarih.yil || (c.tarih.ay === ayNo ? ayYil : null); if (y && gunVar(y, c.tarih.ay, c.tarih.gun)) tarih = `${y}-${iki(c.tarih.ay)}-${iki(c.tarih.gun)}`; else { icNot = `Notion’da yazan tarih: ${c.tarih.gun}.${iki(c.tarih.ay)} (yılı belli değil)`; uyari.push(`${yerAdi(p, no)}: “${c.baslik}” başka bir ayın tarihini taşıyor ve yılı yazmıyor; tarihsiz geldi.`); } }
        const v = { ay, tarih, saat: c.saat, tip: c.tip || 'post', baslik: c.baslik, icNot, durumMetni: t }, i = icerikEkle(v, linkler, p, no, [p.kimlik || p.yol, ay, sade(c.baslik), tarih || '']);
        sonIcerik = { i, sira: L.indexOf(x) }; return 'tasinan';
      }
    }
  }
  const yilNotu = (baglam, ay) => { if (!baglam && s.yil) yilKullanim.add(/^\d/.test(ay) ? ay : iki(AYLAR[sade(ay)])); };

  /* --- veritabanları --- */
  const tabloAnahtar = t => t.kimlik || t.ust.join('/') + '/' + sade(t.ad), secilen = new Map();
  for (const t of K.tablolar) { if (t.html && K.tablolar.some(c => !c.html && (c.kimlik === t.kimlik || ((c.ust.join('/') + '/').startsWith(t.klasor + '/') && t.satirlar.every(r => c.satirlar.some(q => q.some(h => bosluk(h) === bosluk(r[0])))))))) continue; const k = tabloAnahtar(t) + (t.no ? '#' + t.no : ''), e = secilen.get(k), puan = x => (x.html ? 0 : 1) + (x.hepsi ? 2 : 0); if (!e || puan(t) > puan(e)) secilen.set(k, t); }
  const tabloSayfasi = new Map(); // sayfa → tablo
  for (const p of sayfalar) { const son = p.ust.at(-1); if (!son) continue; const a = adAyir(son); for (const t of secilen.values()) { const ayni = a.kimlik ? t.kimlik === a.kimlik : sade(t.ad) === sade(a.ad) && t.ust.join('/') === p.ust.slice(0, -1).join('/'); if (ayni) tabloSayfasi.set(p, t); } }
  // Markdown'da özellikler başlığın altında "Alan: değer" satırlarıdır; yalnız veritabanı sayfalarında ve yalnız tablo sütunu adlarıyla okunur.
  for (const [p, t] of tabloSayfasi) if (!p.html) {
    const B = new Set(t.basliklar.map(sade)), l = p.metin.split(/\r?\n/); let i = 0; while (i < l.length && !l[i].trim()) i++;
    for (let ad = null; i < l.length && l[i].trim(); i++) { const m = l[i].match(/^([^:]{1,80}):\s?(.*)$/); if (m && B.has(sade(m[1].trim()))) p.ozellik[ad = bosluk(m[1])] = m[2].trim(); else if (ad) p.ozellik[ad] += '\n' + l[i]; else break; l[i] = ''; }
    p.metin = l.join('\n');
  }
  const islenen = new Set();
  for (const t of secilen.values()) {
    const p = { ad: t.ad || 'Adsız tablo', ust: t.ust, yol: t.yol, kimlik: t.kimlik }, T = sayfaBaglami(p), sayfalari = sayfalar.filter(x => tabloSayfasi.get(x) === t), n = t.satirlar.length;
    say.okunan += n;
    if (T.gizli || t.basliklar.some(h => GIZLI.test(sade(h)))) { const g = T.gizliAd ? { ad: T.gizliAd } : p; gizle(g, n); for (const x of sayfalari) { islenen.add(x); const m = x.metin.split('\n').filter(y => y.trim()).length; say.okunan += m; gizle(g, m); } continue; }
    const ilk = t.basliklar.findIndex(h => /^(?:name|ad|adi|baslik|isim|title|konu)$/.test(sade(h))), bi = ilk < 0 ? 0 : ilk;
    const alan = t.basliklar.map((h, i) => i === bi ? 'baslik' : GECERSIZ.test(sade(h)) ? 'gec' : SUTUN.find(([, r]) => r.test(sade(h)))?.[0] || null);
    let tur = T.tur; if (tur === 'plan' || (!tur && alan.includes('tarih') && (alan.includes('metin') || alan.includes('durum')))) tur = 'icerik';
    const fazla = new Set();
    // Satırı sayfasıyla eşle: ad aynı olmalı; aynı adlı birkaç sayfa varsa özellikleri de tutan seçilir.
    const satirSayfa = t.satirlar.map(r => { const ad = sade(bosluk(r[bi])), aday = sayfalari.filter(x => !islenen.has(x) && (sade(bosluk(x.ad)) === ad || (!ad && ISIMSIZ.test(sade(x.ad))))), uyum = x => t.basliklar.reduce((q, h, i) => q + (i !== bi && r[i] && bosluk(x.ozellik[h]) === bosluk(r[i]) ? 1 : 0), 0); const sec = aday.sort((a, b) => uyum(b) - uyum(a))[0] || null; if (sec) islenen.add(sec); return sec; });
    const isler = t.satirlar.map((r, i) => ({ r, sayfa: satirSayfa[i], no: 'kayıt ' + (i + 1) }));
    for (const x of sayfalari) if (!islenen.has(x)) { islenen.add(x); say.okunan++; isler.push({ r: t.basliklar.map((h, i) => i === bi ? x.ad : x.ozellik[h] || ''), sayfa: x, no: 'CSV’de olmayan sayfa' }); }
    for (const { r, sayfa, no } of isler) {
      const ad = bosluk(r[bi]);
      if (r.some(h => String(h ?? '').split('\n').some(gizliMi)) || (sayfa && gizliMi(sayfa.ad))) { gizle(p); if (sayfa) { const m = sayfa.metin.split('\n').filter(y => y.trim()).length; say.okunan += m; gizle(p, m); } continue; }
      const V = { linkler: [], kalan: [] };
      r.forEach((h, i) => { h = String(h ?? '').trim(); if (!h || i === bi) return; const a = alan[i]; if (a === 'gec') return void fazla.add(t.basliklar[i]);
        const url = (h.match(/https?:\/\/[^\s<>"]+/g) || []).map(u => u.replace(/[,;)]+$/, ''));
        if (a === 'yayinUrl' && url[0]) V.yayinUrl = url[0]; else if (a === 'link' && (url.length || /\.\w{2,5}(?:,|$)/.test(h))) { if (url.length) V.linkler.push(...url); else anlama(p, no, `“${t.basliklar[i]}”: Notion’a yüklenmiş dosya; Drive’a yükleyip link ekleyin`, guvenliAd(basename(cozUrl(h)))); if (!url.length) yazilanEk.add(sade(basename(cozUrl(h)))); }
        else if (a && a !== 'link' && !V[a]) V[a] = h; else V.kalan.push(`${t.basliklar[i]}: ${h}`); });
      if (tur === 'icerik' && ayCoz(ad)) { // satırın kendisi bir ay: "Ağustos 2026"
        const a = ayCoz(ad).aylar.map(x => yilTak(x, T.yil)); let is = 0; for (const u of V.linkler) for (const y of a.filter(Boolean)) if (!notionMu(u) && guvenliUrl(u)) is += !!klasorEkle(y, u, '', p, no);
        if (sayfa) sayfaIsle(sayfa); if (is) say.tasinan++; else if (sayfa) say.yapi++; else { say.anlasilmadi++; anlama(p, no, a.every(Boolean) ? 'ayın klasör linki yok' : 'ayın yılı yazmıyor; --yil verin', ad); }
        const kalan = Object.entries(V).flatMap(([k, v]) => k === 'linkler' ? [] : v); if (kalan.length) anlama(p, no, 'kaydın bu alanları taşınmadı', [ad, ...kalan].join(' · '));
        continue;
      }
      if (tur === 'icerik') { say[icerikSatiri(V, ad, sayfa, no)]++; continue; }
      if (tur === 'etkinlik') { say[etkinlikSatiri(V, ad, sayfa, no)]++; continue; }
      // Gezinme, rapor, arşiv, strateji tabloları: sayfası varsa sıradan sayfa gibi işlenir, linki varsa dosya olur.
      let is = 0; const T2 = sayfaBaglami({ ad, ust: t.ust }).tur || tur;
      for (const u of V.linkler) if (notionMu(u) || !guvenliUrl(u)) anlama(p, no, 'Notion linki; müşteri açamaz', ad); else is += !!dosyaEkle(u, ad || p.ad, BOLUM[T2] || 'Diğer', null, p, no);
      if (!is && ['sutun', 'odak', 'hesap', 'ton', 'kitle'].includes(tur) && ad) is = markaSatiri(tur, [ad, ...r.filter((h, i) => i !== bi && h && alan[i] !== 'gec').map((h, i) => tur === 'sutun' && /^\d{1,3}$/.test(h.trim()) ? '%' + h : h)].join(' | '), {}, p, no) === 'tasinan';
const markaTablosu = is === true, kalan = markaTablosu ? [] : Object.entries(V).flatMap(([k, v]) => k === 'linkler' ? [] : k === 'kalan' ? v : [v]);
      if (sayfa) { sayfaIsle(sayfa); say.yapi++; } else if (is) say.tasinan++; else { say.anlasilmadi++; anlama(p, no, tur ? `${TUR_ADI[tur] || tur} tablosunda taşınacak linki olmayan kayıt` : 'ne tablosu olduğu anlaşılamadı; --tur "Tablo adı=icerik" ile söyleyebilirsiniz', [ad, ...kalan].join(' · ')); }
      if ((sayfa || is) && kalan.length) anlama(p, no, 'kaydın bu alanları taşınmadı', [ad, ...kalan].join(' · '));
    }
    if (fazla.size) uyari.push(`${yerAdi(p)}: şu sütunlar taşınmadı (Notion’un kendi bilgisi): ${[...fazla].join(', ')}.`);

    function govde(sayfa) { // içerik sayfasının gövdesi: metin, ikinci dil, iç not ve linkler
      const g = { metin: [], metin2: [], icNot: [], linkler: [] }; if (!sayfa) return g; let k = 'metin';
      for (const x of satirlar(sayfa)) {
        if (yapiMi(x)) { say.yapi++; continue; }
        const bas = sade(x.metin).replace(/[:*]+$/, '').trim();
        const et = /^(?:caption|metin|tr|turkce|caption tr|metin tr)$/.test(bas) ? 'metin' : /^(?:en|english|ingilizce|caption en|metin en)$/.test(bas) ? 'metin2' : /^(?:not|notlar|ic not|notes|revizyon|revizyonlar|brief|referans|referanslar)$/.test(bas) ? 'icNot' : null;
        if (et && !x.linkler.length) { k = et; say.yapi++; continue; }
        const kotu = x.linkler.filter(l => notionMu(l.u) || !guvenliUrl(l.u)); for (const l of kotu) anlama(sayfa, x.no, 'Notion linki; müşteri açamaz, asıl linki ekleyin', l.e || l.u);
        const iyi = x.linkler.filter(l => !kotu.includes(l)), ek = yerelLink(x, sayfa);
        if (k === 'icNot') for (const l of iyi) g.icNot.push(`${l.e || 'Link'}: ${l.u}`); else g.linkler.push(...iyi.map(l => l.u));
        const cizili = (x.metin.match(/~~.+?~~/g) || []).map(c => c.slice(2, -2)), m = bosluk(x.metin.replace(/~~.+?~~/g, ' ')); if (cizili.length) g.icNot.push('Notion’da üstü çizili: ' + cizili.join(' / '));
        const e = x.linkler.map(l => l.e).filter(l => !genelEtiket(l)); if (e.length && k !== 'icNot') g.icNot.push('Dosya adı: ' + e.join(', '));
        if (m && !(iyi.length && genelEtiket(m))) g[k].push((x.ara && g[k].length ? '\n' : '') + m);
        say[(kotu.length || ek) && !iyi.length && !m ? 'anlasilmadi' : iyi.length || m || cizili.length ? 'tasinan' : 'yapi']++;
      }
      return g;
    }
    function icerikSatiri(V, ad, sayfa, no) {
      const p2 = sayfa || p; if (/yayin yok|paylasim yok/.test(sade(ad))) { anlama(p, no, '“yayın yok” notu; içerik değil', `${ad} · ${V.tarih || ''}`); if (sayfa) bosaSay(sayfa); return 'anlasilmadi'; }
      const baslik = bosluk(ad.replace(/^\s*[❌⏳❓🚫⛔]\uFE0F?\s*(?:revizyon|askıda)(?=\s+\S)[\s:–-]*/iu, '').replace(/[❌⏳❓✅🚫⛔]\uFE0F?/gu, ' ').replace(/\((?:kaldırıldı|iptal|askıda|revizyon)\)/giu, ' ').replace(/^\s*(?:revizyon|askıda)\s*[-–:]\s*/iu, ''));
      if (ISIMSIZ.test(sade(baslik))) { anlama(p, no, 'adı olmayan kayıt', [ad, V.tarih, V.metin, ...V.linkler, ...V.kalan].filter(Boolean).join(' · ') || 'boş'); if (sayfa) bosaSay(sayfa); return 'anlasilmadi'; }
      const d = V.tarih ? tarihCoz(V.tarih, { yil: T.yil || s.yil, sira: s.tarihSirasi }) : {}, a = ayCoz(V.ay || '')?.aylar || T.aylar; if (d.yilsiz) yilNotu(T.yil, d.tarih.slice(5, 7));
      const ay = d.tarih?.slice(0, 7) || (a?.length === 1 ? yilTak(a[0], T.yil) : null);
      if (!ay) { anlama(p, no, d.neden || 'tarihi ve ayı yok; içerik bir aya bağlı olmalı', [ad, V.tarih, V.metin, ...V.linkler, ...V.kalan].filter(Boolean).join(' · ')); if (sayfa) bosaSay(sayfa); return 'anlasilmadi'; }
      const g = govde(sayfa), tip = tipBul(V.tip || '') || tipBul(ad), hepsi = [...V.linkler, ...g.linkler], kotu = V.linkler.filter(u => notionMu(u) || !guvenliUrl(u)), pl = platformlar(V.platform || '');
      for (const u of kotu) anlama(p, no, 'Notion linki; müşteri açamaz', `${ad} · ${u}`);
      const metin = V.metin || g.metin.join('\n'), not = [V.icNot, ...g.icNot, V.metin && g.metin.length && bosluk(V.metin) !== bosluk(g.metin.join(' ')) ? 'Sayfadaki metin: ' + g.metin.join('\n') : null, ...V.kalan, V.yer && 'Yer: ' + V.yer, d.neden && `Notion’daki tarih: ${V.tarih} (${d.neden})`, d.bitis && `Bitiş: ${d.bitis}`, d.bitisNeden && `Tarih alanı: ${V.tarih}`, V.tip && !tipBul(V.tip) && 'Tür: ' + V.tip, V.platform && !pl.length && 'Platform: ' + V.platform, V.ay && !ayCoz(V.ay) && 'Ay: ' + V.ay, V.yayinUrl && !guvenliUrl(V.yayinUrl) && 'Yayın linki: ' + V.yayinUrl, V.saat && !saatCoz(V.saat) && 'Saat: ' + V.saat].filter(Boolean).join('\n');
      const yayin = V.yayinUrl && guvenliUrl(V.yayinUrl) ? V.yayinUrl : null;
      icerikEkle({ ay, tarih: d.tarih, saat: d.saat || saatCoz(V.saat), tip: tip || 'post', baslik: suslemeSil(baslik), metin, metin2: V.metin2 || g.metin2.join('\n'), platform: pl.length ? pl : null, sutun: V.sutun?.slice(0, 80), icNot: not, kredi: V.kredi, sorumlu: V.sorumlu?.slice(0, 80), yayinUrl: yayin, durumMetni: [V.durum, ad].filter(Boolean).join(' · '), tablo: true }, hepsi.filter(u => !kotu.includes(u)), p2, no, [sayfa?.kimlik || [t.kimlik || t.yol, sade(baslik), V.tarih || ay].join('|')]);
      if (!tip) tipsiz.push(baslik); return 'tasinan';
    }
    function etkinlikSatiri(V, ad, sayfa, no) {
      if (ISIMSIZ.test(sade(ad))) { anlama(p, no, 'adı olmayan takvim kaydı; şablondan kalmış olabilir', [V.tarih, ...V.kalan].filter(Boolean).join(' · ') || 'boş'); if (sayfa) bosaSay(sayfa); return 'anlasilmadi'; }
      const d = V.tarih ? tarihCoz(V.tarih, { yil: T.yil || s.yil, sira: s.tarihSirasi }) : {}, a = V.ay ? ayCoz(V.ay) : null; if (d.yilsiz) yilNotu(T.yil, d.tarih.slice(5, 7));
      if (!d.tarih && !a) { anlama(p, no, d.neden || 'tarihi yok', [ad, V.tarih].filter(Boolean).join(' · ')); if (sayfa) bosaSay(sayfa); return 'anlasilmadi'; }
      if (d.bitisNeden) anlama(p, no, `bitiş tarihi taşınmadı: ${d.bitisNeden}`, `${ad} · ${V.tarih}`);
      const once = anlamadi.length, e = etkinlikEkle({ ad, tarih: d.tarih, bitis: d.bitis, belirsiz: d.tarih ? null : V.ay, yer: V.yer }, p, no, [sayfa?.kimlik || [t.kimlik || t.yol, sade(ad), V.tarih || V.ay].join('|')]);
      // Etkinlik notu müşteriye görünür: iç not olabilecek alanlar kendiliğinden taşınmaz.
      const kalan = Object.entries(V).flatMap(([a, v]) => ['tarih', 'yer', ...(d.tarih ? [] : ['ay'])].includes(a) ? [] : v); if (e && kalan.length) anlama(p, no, 'etkinlik taşındı, bu alanları taşınmadı (müşteri görür; gerekirse elle ekleyin)', [ad, ...kalan].join(' · '));
      if (sayfa) bosaSay(sayfa); return e ? 'tasinan' : anlamadi.length > once ? 'anlasilmadi' : 'diger';
    }
    function bosaSay(sayfa) { for (const x of satirlar(sayfa)) if (yapiMi(x)) say.yapi++; else { say.anlasilmadi++; anlama(sayfa, x.no, 'kaydın sayfasındaki metin taşınmadı', x.ham); } }
  }
  for (const p of sayfalar) if (!islenen.has(p)) sayfaIsle(p);
  for (const e of K.ekler) if (sayfaBaglami({ ad: '', ust: e.ust }).gizli) gizle({ ad: sayfaBaglami({ ad: '', ust: e.ust }).gizliAd }, 0); else if (!yazilanEk.has(sade(cozUrl(e.ad)))) anlamadi.push({ yer: `“${guvenliAd(klasorAdi(e.ust.at(-1) || ''))}”`, neden: 'Notion’a yüklenmiş dosya; hub link ister, Drive’a yükleyip linkini ekleyin', metin: guvenliAd(e.ad) });
  for (const z of K.zipler) uyari.push(`İçeride açılmamış zip var: ${guvenliAd(basename(z))}. Onu da açıp yeniden çalıştırın; içindekiler okunmadı.`);

  /* --- marka kaydı ve son denetim --- */
  const tekil = (l, k) => [...new Map(l.map(x => [sade(k(x)), x])).values()], sig = (l, ad) => { while (JSON.stringify(l).length >= 20000) { const x = l.pop(); uyari.push(`${ad} listesi sınıra takıldı; taşınmadı: ${x.ad}`); } return l; };
  for (const [k, l] of Object.entries(liste)) if (l.length) marka[k] = sig(tekil(l, x => x.ad + '|' + (x.platform || x.donem || '')), k);
  for (const [k, l] of Object.entries(uzun)) if (l.length) marka[k] = kirp(l.join('\n'), 2000, { ad: 'Marka' }, TUR_ADI[k]);
  if (s.kisi) marka.kisi = String(s.kisi).slice(0, 120);

  const kayitlar = { marka: [], icerik: [], teslim: [], etkinlik: [], donem: [], baglanti: [] }; let atlanan = 0;
  const birles = (yeni, eski) => { const y = { ...eski }; let n = 0; for (const [k, v] of Object.entries(yeni)) if (v != null && (y[k] == null || y[k] === '' || (Array.isArray(y[k]) && !y[k].length))) { y[k] = v; n++; } return n ? y : null; };
  // Hub'daki kayıt her zaman üstündür: marka ve ayın yalnız boş alanları dolar, diğer kayıtlara dokunulmaz.
  const koy = (tur, v) => { const e = tur === 'marka' ? oMarka : oKayit(tur).find(x => x.id === v.id); if (!e) return void kayitlar[tur].push(v); atlanan++; if (tur === 'donem' && e.klasor && v.klasor !== e.klasor) uyari.push(`${v.ay}: hub’daki plan klasörü Notion’dakinden farklı; hub’daki kaldı.`); if (tur === 'marka' || tur === 'donem') { const y = birles(v, e); if (y) kayitlar[tur].push(y); } };
  koy('marka', marka); for (const [tur, m] of Object.entries(C)) for (const v of m.values()) koy(tur, v);
  const oLink = oKayit('baglanti').some(b => b.marka === M), lid = ozet(M0, 'baglanti', 'onay');
  if (!oLink) kayitlar.baglanti.push({ id: lid, marka: M, ad: marka.kisi || 'Onaylayan', rol: 'onay', anahtar: /^[\w-]{32}$/.test(s.anahtarlar?.[lid] || '') ? s.anahtarlar[lid] : kimlik(24), olusturma: simdi });
  // Son kapı: hiçbir alan şifre gibi görünmemeli. Buraya takılan kayıt yazılmaz.
  const alanGizli = v => typeof v === 'string' ? v.split('\n').some(gizliMi) : Array.isArray(v) ? v.some(alanGizli) : v && typeof v === 'object' ? Object.values(v).some(alanGizli) : false;
  for (const tur of ['icerik', 'teslim', 'etkinlik', 'donem']) kayitlar[tur] = kayitlar[tur].filter(v => { if (!alanGizli({ ...v, id: '', marka: '', icerik: '' }) || oKayit(tur).some(x => x.id === v.id)) return true; gizle({ ad: v.baslik || v.ad || v.ay }, 0); uyari.push(`Son denetimde şifreye benzeyen bir kayıt yazılmadı: ${guvenliAd(v.baslik || v.ad || v.ay)}`); return false; });
  const kalanI = new Set([...kayitlar.icerik, ...oKayit('icerik')].map(i => i.id)); kayitlar.teslim = kayitlar.teslim.filter(t => !t.icerik || kalanI.has(t.icerik));

  const denge = say.okunan - say.tasinan - say.yapi - say.gizli - say.diger - say.anlasilmadi; if (denge) uyari.push(`İÇ DENETİM: ${Math.abs(denge)} satırın hesabı tutmadı. Bu bir araç hatasıdır; taşımadan önce bildirin.`);
  if (tipsiz.length) uyari.push(`${tipsiz.length} içeriğin türü yazmıyordu, “post” sayıldı: ${tipsiz.slice(0, 12).join(', ')}${tipsiz.length > 12 ? '…' : ''}`);
  if (yilKullanim.size) uyari.push(`Yılı yazmayan aylar --yil ${s.yil} sayıldı: ${[...yilKullanim].sort().join(', ')}. Farklı yıla ait olan varsa taşımayın, önce Notion’da yıl ekleyin.`);
  if (!s.digerMarkalar?.length) uyari.push('Başka müşteri adı aranmadı. Taşımadan önce --diger-markalar "A,B,C" ile bir kez daha çalıştırın.');
  const rapor = { marka: markaAdi, say, denge, uyari, anlamadi, donusum, gizli: [...gizliYer].map(([yer, satir]) => ({ yer, satir })), atlanan, yeniLink: !oLink, bulunan: { sayfa: sayfalar.length, tablo: secilen.size, ek: K.ekler.length } };
  return { yedek: { surum: 1, zaman: simdi, kayitlar }, rapor, ozet: ozetYaz(rapor, kayitlar) };
}

function ozetYaz(r, k) {
  const o = [], B = (b, l) => { o.push('', b, ...l.map(x => '  - ' + x)); }, ic = d => k.icerik.filter(i => i.durum === d).length;
  o.push(`TAŞIMA ÖZETİ · ${r.marka}`, '', `Bulunan: ${r.bulunan.sayfa} sayfa, ${r.bulunan.tablo} tablo, ${r.bulunan.ek} yüklenmiş dosya.`,
    `Okunan ${r.say.okunan} satır: ${r.say.tasinan} taşındı, ${r.say.yapi} başlık/ayraç/sayfa linki, ${r.say.gizli} şifre şüphesiyle atıldı, ${r.say.diger} başka marka adı yüzünden taşınmadı, ${r.say.anlasilmadi} anlaşılamadı.`);
  B('YAZILACAK KAYITLAR', [`${k.marka.length} marka, ${k.donem.length} ay (plan klasörüyle)`, `${k.icerik.length} içerik: ${ic('taslak')} taslak, ${ic('yayinda')} yayında`, `${k.teslim.filter(t => t.icerik).length} içerik dosyası, ${k.teslim.filter(t => !t.icerik).length} genel dosya`, `${k.etkinlik.length} etkinlik`, r.yeniLink ? 'müşteri linki hazırlandı; müşteriye gönderilmedi' : 'müşterinin linki hub’da zaten var; değişmedi', ...(r.atlanan ? [`${r.atlanan} kayıt hub’da zaten var; üstüne yazılmadı`] : [])]);
  B('MÜŞTERİ LİNKİ AÇARSA HEMEN GÖRECEKLERİ (taslaklar hariç)', [`${ic('yayinda')} yayında içerik, ${k.donem.length} plan klasörü, ${k.teslim.filter(t => !t.icerik).length} genel dosya, ${k.etkinlik.length} etkinlik, strateji metinleri. Onaya açılan içerik yok.`]);
  if (r.gizli.length) B('ŞİFRE / HESAP BİLGİSİ', r.gizli.map(g => `şifre bulundu, taşınmadı: ${g.yer}${g.satir ? ` (${g.satir} satır atıldı; arada taşınması gereken varsa elle ekleyin)` : ''}`));
  if (r.uyari.length) B(`DİKKAT (${r.uyari.length})`, r.uyari);
  B(`ANLAŞILAMAYANLAR (${r.anlamadi.length}) — hiçbiri taşınmadı, tek tek bakın`, r.anlamadi.length ? r.anlamadi.map(a => `${a.yer}: ${a.metin}  [${a.neden}]`) : ['yok']);
  B(`NE NEYE DÖNÜŞTÜ (${r.donusum.length})`, r.donusum);
  return o.join('\n') + '\n';
}

/* ---------- komut satırı ---------- */
function repoyaSizar(yol) {
  const kok = resolve(dirname(fileURLToPath(import.meta.url)), '..'), tam = resolve(yol); if (!tam.startsWith(kok + sep)) return false;
  return spawnSync('git', ['-C', kok, 'check-ignore', '-q', tam]).status !== 0;
}
function calistir(arg) {
  const s = {}, yer = [], deger = { '--marka': 'marka', '--kisi': 'kisi', '--yil': 'yil', '--diger-markalar': 'digerMarkalar', '--cikti': 'cikti', '--onceki': 'oncekiYol', '--tarih-sirasi': 'tarihSirasi', '--tur': 'tur' };
  for (let i = 0; i < arg.length; i++) { const a = arg[i]; if (a === '--prova') s.prova = true; else if (a === '--karisik') s.karisik = true; else if (deger[a]) { const v = arg[++i]; if (v == null || v.startsWith('--')) throw new Error(`${a} bir değer ister.`); if (a === '--tur') { const [k, t] = v.split(/=(?=[^=]*$)/); if (!TUR_ADI[t]) throw new Error(`--tur "Ad=tür"; türler: ${Object.keys(TUR_ADI).join(', ')}`); (s.tur ||= {})[k.trim()] = t; } else s[deger[a]] = v; } else if (a.startsWith('--')) throw new Error(`Bilinmeyen seçenek: ${a}`); else yer.push(a); }
  if (yer.length !== 1) throw new Error('Kullanım: node araclar/notiondan.mjs <dışa aktarım klasörü> [--prova] [--cikti ozel/tasima.json] [--marka "Ad"] [--kisi "Onaylayan"] [--yil 2026] [--diger-markalar "A,B"] [--onceki yedek.json] [--tarih-sirasi gun-ay|ay-gun] [--tur "Tablo adı=icerik"] [--karisik]');
  if (!existsSync(yer[0]) || !statSync(yer[0]).isDirectory()) throw new Error('Klasör bulunamadı. Zip ise önce açın, sonra klasörün yolunu verin.');
  if (s.yil != null) { if (!/^20\d\d$/.test(s.yil)) throw new Error('--yil dört haneli olmalı, örneğin 2026.'); s.yil = +s.yil; }
  if (s.tarihSirasi && !['gun-ay', 'ay-gun'].includes(s.tarihSirasi)) throw new Error('--tarih-sirasi gun-ay ya da ay-gun olmalı.');
  s.digerMarkalar = (s.digerMarkalar || '').split(',').map(x => x.trim()).filter(Boolean);
  if (!s.prova && !s.cikti) throw new Error('Önce --prova ile özete bakın; yazmak için --cikti ozel/tasima.json ekleyin.');
  if (!s.prova && repoyaSizar(s.cikti)) throw new Error('Çıktı müşteri verisi ve link anahtarı içerir, bu repo ise herkese açık. Dosyayı ozel/ altına ya da repo dışına yazın.');
  const json = y => { try { return JSON.parse(readFileSync(y, 'utf8')); } catch { throw new Error(`${y} okunamadı; geçerli bir yedek dosyası değil.`); } };
  if (s.oncekiYol) { s.onceki = json(s.oncekiYol); if (!s.onceki.kayitlar?.marka) throw new Error('--onceki hub’dan alınmış yedek dosyası olmalı.'); }
  // Aynı çıktı yeniden üretilirken müşterinin linki değişmesin.
  if (s.cikti && existsSync(s.cikti)) s.anahtarlar = Object.fromEntries((json(s.cikti).kayitlar?.baglanti || []).map(b => [b.id, b.anahtar]));
  const { yedek, ozet: metin } = donustur(yer[0], s); process.stdout.write(metin);
  if (s.prova) return console.log('\nPROVA: hiçbir dosya yazılmadı.');
  mkdirSync(dirname(resolve(s.cikti)), { recursive: true }); writeFileSync(s.cikti, JSON.stringify(yedek, null, 1), { mode: 0o600 }); chmodSync(s.cikti, 0o600);
  console.log(`\nYazıldı: ${s.cikti} (müşteri linkinin anahtarı içindedir; paylaşmayın, silmeyin)\nSonraki adım: node araclar/yedekten-sql.mjs ${s.cikti} > ${s.cikti.replace(/\.json$/, '')}.sql`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) { try { calistir(process.argv.slice(2)); } catch (e) { console.error('Durdu: ' + e.message); process.exitCode = 1; } }
