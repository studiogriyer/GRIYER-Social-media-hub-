// “Instagram ile bağlan”. Meta, Ekim 2026 sonundan beri açılan uygulamalarda yalnız “Unified login”i veriyor: izinler adreste değil, Meta'daki yapılandırmada (config_id) durur.
// Yapılandırma numarası girilmediyse eski Instagram Login akışı çalışır. Unified login gerçek uygulamayla çalışıyor; eski yol yalnız testlerde. Ayrıntı: docs/RAPOR.md
import { MetaHata } from './meta.js';
import { sifreCoz } from './sifre.js';

export const UYGULAMA = '_uygulama', DONUS = '/ig/donus';
const IZIN = ['instagram_business_basic', 'instagram_business_manage_insights'];
const enc = new TextEncoder(), b64y = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

/** Uygulama kimliği: önce Worker değişkenleri, yoksa hub'dan girilip şifreli saklanan. Yoksa null. */
export async function uygulamaAl(env, depo) {
  if (env.IG_APP_ID && env.IG_APP_SECRET) return { kimlik: String(env.IG_APP_ID), gizli: String(env.IG_APP_SECRET), ayar: env.IG_CONFIG_ID ? String(env.IG_CONFIG_ID) : null };
  const u = await depo.al('iganahtar', UYGULAMA), gizli = u && await sifreCoz(env, u.sifreli, UYGULAMA); return gizli ? { kimlik: u.kimlik, gizli, ayar: u.ayar || null } : null;
}

/* Davet ve dönüş belgesi: imzalı ve süreli. Yalnız hangi markanın bağlanacağını söyler; hiçbir veriye erişim vermez. */
const anahtar = env => crypto.subtle.importKey('raw', enc.encode('hub-ig-baglan:' + env.IG_SIFRE), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
export async function imzala(env, veri) { const g = b64y(enc.encode(JSON.stringify(veri))); return g + '.' + b64y(await crypto.subtle.sign('HMAC', await anahtar(env), enc.encode(g))); }
export async function imzaCoz(env, s, tur, simdi) {
  try { const [g, i] = String(s || '').split('.'); if (!await crypto.subtle.verify('HMAC', await anahtar(env), b64(i), enc.encode(g))) return null; const v = JSON.parse(new TextDecoder().decode(b64(g))); return v.tur === tur && v.son > simdi ? v : null; } catch { return null; }
}

const FB_SURUM = 'v26.0';
export const izinAdresi = ({ kimlik, ayar }, donus, durum, surum = FB_SURUM) => ayar
  // prompt=login: Meta hem Instagram hem Facebook ile giriş düğmesini gösterir; tarayıcıda açık kalmış başka hesapla sessizce bağlanılmaz.
  ? `https://www.facebook.com/${surum}/dialog/oauth?` + new URLSearchParams({ client_id: kimlik, config_id: ayar, redirect_uri: donus, response_type: 'code', override_default_response_type: 'true', prompt: 'login', state: durum })
  : 'https://www.instagram.com/oauth/authorize?' + new URLSearchParams({ client_id: kimlik, redirect_uri: donus, response_type: 'code', scope: IZIN.join(','), state: durum });

const YANLIS_GIZLI = 'App secret yanlış. Meta’da App settings → Basic sayfasında Show’a basıp App secret’ı yeniden kopyalayın, hub’da Diğer → Meta uygulaması alanına girin.';
/** Kaydederken App ID ile App secret'ı Meta'ya sorar; dönen anahtar kullanılmaz. Yalnız kesin yanlışta ileti döner, Meta yanıt vermezse null. */
export async function gizliDene({ kimlik, gizli, getir, surum = FB_SURUM }) {
  try {
    const y = await getir(`https://graph.facebook.com/${surum}/oauth/access_token?` + new URLSearchParams({ client_id: kimlik, client_secret: gizli, grant_type: 'client_credentials' }), { signal: AbortSignal.timeout(10000) }), no = (await y.json()).error?.code;
    return no === 1 ? YANLIS_GIZLI : no === 101 ? 'App ID yanlış. Meta’da App settings → Basic sayfasındaki App ID’yi kopyalayın.' : null;
  } catch { return null; }
}

/** Tek kullanımlık kodu 60 günlük anahtara çevirir. Hata iletisinde kod, gizli anahtar ya da adres geçmez. */
export async function koduCevir({ kimlik, gizli, ayar, kod, donus, simdi, getir, surum = FB_SURUM }) {
  const al = async (adres, o) => {
    let y, v; try { y = await getir(adres, { ...o, signal: AbortSignal.timeout(20000) }); v = await y.json(); } catch { throw new MetaHata('Instagram yanıt vermedi. Biraz sonra tekrar deneyin.', 0); }
    if (!y.ok || v.error || v.error_type) { const no = v.error?.code ?? v.code ?? y.status; if (ayar && no === 1) throw new MetaHata(YANLIS_GIZLI + ' (kod 1)', no); throw new MetaHata(`Instagram bağlantıyı tamamlamadı. Meta uygulamasının kimliğini, gizli anahtarını ve dönüş adresini kontrol edip tekrar deneyin. (kod ${Number(no) || 0})`, no); } return v;
  };
  if (ayar) {
    // Dönen anahtar işletmenin sistem kullanıcısınındır; süresi yoksa bitiş boş kalır ve yenilenmez.
    const f = await al(`https://graph.facebook.com/${surum}/oauth/access_token?` + new URLSearchParams({ client_id: kimlik, client_secret: gizli, redirect_uri: donus, code: String(kod).replace(/#_$/, '') }));
    if (!f.access_token) throw new MetaHata('Instagram bağlantıyı tamamlamadı. Tekrar deneyin.', 0);
    return { jeton: f.access_token, fb: true, bitis: f.expires_in ? new Date(Date.parse(simdi) + f.expires_in * 1000).toISOString() : null };
  }
  const k = await al('https://api.instagram.com/oauth/access_token', { method: 'POST', body: new URLSearchParams({ client_id: kimlik, client_secret: gizli, grant_type: 'authorization_code', redirect_uri: donus, code: String(kod).replace(/#_$/, '') }) }), b = Array.isArray(k.data) ? k.data[0] : k, izin = b?.permissions && [].concat(b.permissions).join(',');
  if (izin && !IZIN.every(x => izin.includes(x))) throw new MetaHata('İstatistik izni verilmedi. Yeniden bağlanıp bütün izinleri açık bırakın.', 10);
  const u = await al('https://graph.instagram.com/access_token?' + new URLSearchParams({ grant_type: 'ig_exchange_token', client_secret: gizli, access_token: b?.access_token || '' }));
  if (!u.access_token) throw new MetaHata('Instagram bağlantıyı tamamlamadı. Tekrar deneyin.', 0);
  return { jeton: u.access_token, bitis: new Date(Date.parse(simdi) + (u.expires_in || 60 * 86400) * 1000).toISOString() };
}
