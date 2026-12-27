// Instagram anahtarı veritabanında yalnız şifreli durur (AES-GCM). Marka kimliği ek veri olarak bağlanır; şifreli metin başka markaya taşınamaz.
const enc = new TextEncoder(), yaz = b => btoa(String.fromCharCode(...new Uint8Array(b))), oku = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const sifreHazir = env => typeof env?.IG_SIFRE === 'string' && env.IG_SIFRE.length >= 24;
const anahtar = async env => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode('hub-ig:' + env.IG_SIFRE)), 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function sifrele(env, metin, marka) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv: yaz(iv), g: yaz(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(marka) }, await anahtar(env), enc.encode(metin))) };
}
export async function sifreCoz(env, s, marka) {
  try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: oku(s.iv), additionalData: enc.encode(marka) }, await anahtar(env), oku(s.g))); } catch { return null; }
}
