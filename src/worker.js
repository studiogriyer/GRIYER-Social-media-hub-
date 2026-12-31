// Cloudflare girişi: kimlik doğrulama + API + statik dosyalar. Pages (_worker.js) ve Workers (assets + cron) ile çalışır.
import { istek, Hata } from './cekirdek.js';
import { guvenliUrl } from './baglanti.js';
import { d1Depo } from './depo.js';
import { igYolu, uzantilar, zamanli } from './sunucu-ek.js';
import { gunEkle, toplantiGunu } from './dongu.js';
import { sonTarihler, icsYaz } from './ics.js';
import { gunu } from './cekirdek.js';
import { planApi, gorselVer } from './plan-sunucu.js';
import { videoVer, hazirla, olc, alanlar } from './video.js';

const json = (v, durum = 200, ek = {}) => new Response(JSON.stringify(v), { status: durum, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...ek } });
const enc = new TextEncoder();
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const b64y = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const cerez = (r, ad) => (r.headers.get('cookie') || '').split(/;\s*/).map(x => x.split('=')).find(x => x[0] === ad)?.[1];

let jwks = { zaman: 0, takim: '', keys: [] };
async function anahtarlar(kok, kid) {
  const yas = Date.now() - jwks.zaman, ayni = jwks.takim === kok;
  // Tanınmayan anahtar en çok dakikada bir yeniden çektirir; bozuk yanıt eldekini silmez.
  if (!ayni || yas > 36e5 || (yas > 6e4 && !jwks.keys.some(k => k.kid === kid))) { const y = await (await fetch(kok + '/cdn-cgi/access/certs')).json(); if (Array.isArray(y.keys)) jwks = { zaman: Date.now(), takim: kok, keys: y.keys }; }
  return jwks.takim === kok ? jwks.keys : [];
}
async function accessKimligi(r, env) {
  const jeton = r.headers.get('cf-access-jwt-assertion') || cerez(r, 'CF_Authorization');
  if (!jeton || !env.ACCESS_TAKIM || !env.ACCESS_AUD) return null;
  try {
    const [h, g, i] = jeton.split('.'), baslik = JSON.parse(new TextDecoder().decode(b64(h))), veri = JSON.parse(new TextDecoder().decode(b64(g)));
    const kok = `https://${env.ACCESS_TAKIM}.cloudflareaccess.com`;
    if (baslik.alg !== 'RS256' || veri.iss !== kok || ![].concat(veri.aud).includes(env.ACCESS_AUD) || !(veri.exp * 1000 > Date.now())) return null;
    const k = (await anahtarlar(kok, baslik.kid)).find(x => x.kid === baslik.kid); if (!k) return null;
    const anahtar = await crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', anahtar, b64(i), enc.encode(h + '.' + g))) return null;
    const ad = String(veri.email || 'Ekip').split('@')[0];
    return { rol: 'ekip', ad: ad.charAt(0).toLocaleUpperCase('tr') + ad.slice(1) };
  } catch { return null; }
}

// Access kurulmadan önce kullanılabilen ekip şifresi: imzalı, 30 günlük çerez.
const hmac = async (env, ne) => crypto.subtle.importKey('raw', enc.encode('hub-oturum:' + env.EKIP_SIFRE), { name: 'HMAC', hash: 'SHA-256' }, false, [ne]);
async function oturumYap(env, ad) {
  const g = b64y(enc.encode(JSON.stringify({ ad, son: Date.now() + 30 * 864e5 })));
  return g + '.' + b64y(await crypto.subtle.sign('HMAC', await hmac(env, 'sign'), enc.encode(g)));
}
async function oturumOku(r, env) {
  const c = cerez(r, 'hub_ekip'); if (!c || !sifreVar(env)) return null;
  try {
    const [g, i] = c.split('.');
    if (!await crypto.subtle.verify('HMAC', await hmac(env, 'verify'), b64(i), enc.encode(g))) return null;
    const v = JSON.parse(new TextDecoder().decode(b64(g)));
    return v.son > Date.now() ? { rol: 'ekip', ad: v.ad } : null;
  } catch { return null; }
}
const sifreVar = env => typeof env.EKIP_SIFRE === 'string' && env.EKIP_SIFRE.length >= 12;
async function esitMi(a, b) {
  const [x, y] = (await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', enc.encode(s))))).map(z => new Uint8Array(z));
  let f = 0; for (let i = 0; i < 32; i++) f |= x[i] ^ y[i]; return f === 0;
}

async function musteriKimligi(r, depo, env) {
  const a = r.headers.get('x-hub-anahtar'); if (!a || !/^[\w-]{32}$/.test(a)) return null;
  const s = await env.DB.prepare("SELECT veri FROM kayit WHERE tur='baglanti' AND json_extract(veri,'$.anahtar')=?").bind(a).first();
  if (!s) return null;
  const k = JSON.parse(s.veri), m = await depo.al('marka', k.marka);
  return m && !m.arsiv ? { rol: k.rol, ad: k.ad, marka: k.marka, baglanti: k.id } : null;
}

/** Linki müşterinin göreceği gibi, oturumsuz yoklar; Vimeo, YouTube ve Figma'dan ad, kapak ve oranı da alır. Yalnız bilinen adreslere gider. */
export async function erisimDene(c) {
  const o = (kok, u) => `${kok}?format=json&url=${encodeURIComponent(u)}`, bilinmiyor = { erisim: 'bilinmiyor' };
  const hedef = c.tur === 'drive' || c.tur === 'drive-klasor' || c.tur.startsWith('google-') ? c.kucuk || c.cerceve : { youtube: o('https://www.youtube.com/oembed', 'https://www.youtube.com/watch?v=' + c.id), vimeo: o('https://vimeo.com/api/oembed.json', c.url) + '&width=1280', figma: o('https://www.figma.com/api/oembed', c.url) }[c.tur];
  if (!hedef) return bilinmiyor;
  try {
    const y = await fetch(hedef, { redirect: 'manual', signal: AbortSignal.timeout(6000) });
    if (y.status >= 300 && y.status < 400) return { erisim: /accounts\.google|ServiceLogin|\/login/.test(y.headers.get('location') || '') ? 'kapali' : 'acik' };
    if (!y.ok) return [401, 403, 404].includes(y.status) ? { erisim: 'kapali' } : bilinmiyor;
    const v = /json/.test(y.headers.get('content-type') || '') ? await y.json().catch(() => null) : null, k = guvenliUrl(v?.thumbnail_url);
    return { erisim: 'acik', ...(v?.title ? { baslik: String(v.title).slice(0, 200) } : {}), ...(k?.protocol === 'https:' && k.href.length < 1500 ? { onKapak: k.href } : {}), ...(c.tur === 'vimeo' && v?.width > 0 && v?.height > 0 ? { oran: `${Math.round(v.width)}/${Math.round(v.height)}` } : {}) };
  } catch { return bilinmiyor; }
}

const CERCEVE = 'https://drive.google.com https://docs.google.com https://embed.figma.com https://www.figma.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.instagram.com';
const GUVENLIK = {
  'content-security-policy': `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' https:; font-src 'self'; connect-src 'self'; frame-src ${CERCEVE}; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
  'referrer-policy': 'strict-origin-when-cross-origin', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex, nofollow', 'x-frame-options': 'DENY'
};

async function api(r, env, url, ctx) {
  if (!env.DB) return json({ hata: 'Veritabanı bağlı değil. Kurulum belgesindeki D1 adımını tamamlayın.' }, 503);
  const depo = d1Depo(env.DB), yol = url.pathname.slice(5);
  if (r.method !== 'GET' && r.headers.get('x-hub') !== '1') return json({ hata: 'Bu işlem yapılamadı. Sayfayı yenileyip tekrar deneyin.' }, 403);
  if (Number(r.headers.get('content-length') || 0) > 6e6) return json({ hata: 'Dosya çok büyük. Bölerek yükleyin.' }, 413);
  let govde = {};
  if (r.method !== 'GET') { try { govde = JSON.parse(await r.text() || '{}'); } catch { return json({ hata: 'Bu işlem yapılamadı. Sayfayı yenileyip tekrar deneyin.' }, 400); } if (!govde || typeof govde !== 'object') govde = {}; }

  if (yol === 'giris' && r.method === 'POST') {
    if (!sifreVar(env)) return json({ hata: 'Şifreyle giriş kapalı.' }, 403);
    if (!await esitMi(String(govde.sifre || ''), env.EKIP_SIFRE)) { await new Promise(t => setTimeout(t, 700)); return json({ hata: 'Şifre yanlış. Tekrar deneyin.' }, 401); }
    const ad = String(govde.ad || '').trim().slice(0, 40) || 'Ekip';
    return json({ rol: 'ekip', ad }, 200, { 'set-cookie': `hub_ekip=${await oturumYap(env, ad)}; Path=/; HttpOnly; ${url.protocol === 'https:' ? 'Secure; ' : ''}SameSite=Lax; Max-Age=2592000` });
  }
  if (yol === 'cikis' && r.method === 'POST') return json({ tamam: true, git: cerez(r, 'CF_Authorization') ? '/cdn-cgi/access/logout' : null }, 200, { 'set-cookie': 'hub_ekip=; Path=/; HttpOnly; Max-Age=0' });

  const linkli = r.headers.has('x-hub-anahtar'); let kim;
  try {
    const ekipKim = (await accessKimligi(r, env)) || (await oturumOku(r, env));
    // Müşteri linki varsa her zaman müşterinin gördüğü döner; ekip oturumu açıksa yalnız önizlemedir, giriş sayılmaz.
    kim = linkli ? await musteriKimligi(r, depo, env) : ekipKim;
    if (linkli && kim && ekipKim) kim.onizleme = true;
  } catch (e) { console.error(e); return json({ hata: 'Veritabanı okunamadı. Kurulum belgesindeki tablo adımını kontrol edin.' }, 503); }
  if (!kim) return json({ hata: linkli ? 'Bu link artık geçerli değil. GRIYER’den yeni link isteyin.' : 'Bu sayfa GRIYER ekibi içindir. Müşteriyseniz size gönderilen linki açın.', sifreyle: sifreVar(env), access: !!(env.ACCESS_TAKIM && env.ACCESS_AUD) }, 401);
  try {
    const p = await planApi(env, kim, r.method, yol, govde, url, depo, r.headers.get('range')); if (p) return p instanceof Response ? p : json(p);
    const getir = (...a) => fetch(...a);
    if (yol === 'video/hazirla' && r.method === 'POST' && kim.rol === 'ekip') return json(await hazirla(env, depo, getir, String(govde.marka || '')));
    // Yeni eklenen Drive dosyasının oranı ve kodeği, paylaşım denetimiyle birlikte okunur.
    const dene = async (c, t) => { const y = await erisimDene(c); if (!t?.url || c.tur !== 'drive' || y.erisim !== 'acik') return y; const k = await olc(env, depo, getir, t.url, t.marka); return k ? { ...y, ...alanlar(k) } : y; };
    return json(await istek(depo, kim, r.method, yol, govde, { erisimDene: dene, uzantilar: uzantilar(env, ctx) }));
  } catch (e) {
    if (e instanceof Hata) return json({ hata: e.message }, e.kod);
    console.error(e); return json({ hata: 'Beklenmeyen bir sorun oldu. Tekrar deneyin.' }, 500);
  }
}

/** Takvim aboneliği: takvim uygulamaları çerez taşımaz, linkin anahtarı kimliktir. Onay linkinin anahtarından ayrıdır; takvimi gören onay veremez. */
async function takvimVer(env, anahtar, url) {
  const yok = () => new Response('Takvim bulunamadı', { status: 404, headers: { 'cache-control': 'no-store' } }); if (!env.DB) return yok();
  const depo = d1Depo(env.DB), T = ['icerik', 'donem', 'bulusma', 'etkinlik'], simdi = new Date(), bugun = gunu(simdi);
  const s = await env.DB.prepare("SELECT tur, veri FROM kayit WHERE (tur='baglanti' AND json_extract(veri,'$.takvim')=?1) OR (tur='ayar' AND id='takvim' AND json_extract(veri,'$.anahtar')=?1)").bind(anahtar).first(); if (!s) return yok();
  const ekip = s.tur === 'ayar', k = JSON.parse(s.veri), M = (ekip ? await depo.liste('marka') : [await depo.al('marka', k.marka)]).filter(m => m && !m.arsiv); if (!M.length && !ekip) return yok();
  const V = await Promise.all(T.map(t => depo.liste(t, ekip ? {} : { marka: k.marka }))), al = (n, m) => V[n].filter(x => x.marka === m.id);
  const L = M.flatMap(m => sonTarihler({ marka: m, icerikler: al(0, m), donemler: al(1, m), bulusmalar: al(2, m), etkinlikler: al(3, m) }, bugun, ekip));
  if (ekip) for (let n = 0, t = bugun; n < 3; n++) { const tarih = toplantiGunu(t); L.push({ id: 'aylik-' + tarih, tarih, ad: 'Aylık toplantı: bütün markalar', not: url + '/ekip#toplanti' }); t = gunEkle(tarih, 7); }
  return new Response(icsYaz(ekip ? 'GRIYER sosyal medya' : `GRIYER, ${M[0].ad}`, L, simdi), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'private, max-age=900', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' } });
}

/** Instagram izin akışının sayfası. Uygulama yüklenmez; müşteri de linkle açabilir. */
const kacis = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function instagram(r, env, url) {
  const guvenli = { ...GUVENLIK, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }, y = env.DB ? await igYolu({ env, depo: d1Depo(env.DB), url, cerez: cerez(r, 'hub_ig') }).catch(e => { console.error(e.name); return { mesaj: 'Bağlantı şu anda açılamadı. Biraz sonra tekrar deneyin.' }; }) : { mesaj: 'Veritabanı bağlı değil.' }, son = `Path=/ig; HttpOnly; ${url.protocol === 'https:' ? 'Secure; ' : ''}SameSite=Lax`;
  if (y.git) return new Response(null, { status: 302, headers: { ...guvenli, location: y.git, 'set-cookie': `hub_ig=${y.cerez}; ${son}; Max-Age=3600` } });
  return new Response(`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Instagram · GRIYER</title><link rel="stylesheet" href="/stil.css"></head><body><main><div class="karsila sakin"><div><p class="buyuk">${y.tamam ? 'Instagram bağlandı' : 'Instagram bağlanmadı'}</p><p>${kacis(y.mesaj)}</p>${y.ekip && y.marka ? `<a class="dugme ana iri" href="/ekip#${kacis(encodeURIComponent(y.marka))}.raporlar">Raporlara dön</a>` : y.tamam ? '<p>Bu sayfayı kapatabilirsiniz.</p>' : ''}</div></div></main></body></html>`, { status: y.tamam ? 200 : 400, headers: { ...guvenli, 'content-type': 'text/html; charset=utf-8', 'set-cookie': `hub_ig=; ${son}; Max-Age=0` } });
}

export default {
  async fetch(r, env, ctx) {
    const url = new URL(r.url);
    if (url.pathname.startsWith('/api/')) return api(r, env, url, ctx);
    if (r.method === 'GET' && (url.pathname === '/ig/bagla' || url.pathname === '/ig/donus')) return instagram(r, env, url);
    const tk = r.method === 'GET' && url.pathname.match(/^\/takvim\/([\w-]{32})\.ics$/); if (tk) return takvimVer(env, tk[1], url.origin);
    const g = url.pathname.match(/^\/g\/([\w-]{32})\.jpg$/); if (g) return gorselVer(env, g[1]);
    const v = url.pathname.match(/^\/v\/([\w-]{1,40})\/([\w-]{15,100})$/); if (v) return videoVer(env, env.DB && d1Depo(env.DB), r, ctx, v[1], v[2]);
    let y = await env.ASSETS.fetch(r);
    // Uygulama yolları (/ekip, /m/...) tek sayfaya düşer.
    if (y.status === 404 && ['GET', 'HEAD'].includes(r.method) && !/\.\w+$/.test(url.pathname)) y = await env.ASSETS.fetch(new Request(new URL('/', url), { method: r.method, headers: r.headers }));
    y = new Response(y.body, y);
    for (const [k, v] of Object.entries(GUVENLIK)) y.headers.set(k, v);
    return y;
  },
  async scheduled(olay, env, ctx) { ctx.waitUntil(zamanli(env)); }
};
