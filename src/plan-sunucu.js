// Plan alma uçları (yalnız ekip): Drive klasörünü listeler, plan PDF'ini tarayıcıya geçirir, kesilen görselleri saklar.
// Drive'a yalnız herkese açık paylaşımla ve yalnız bu iki adresten bakılır; Google girişi ya da anahtar gerekmez.
import { klasorCoz } from './plan.js';
import { Hata, kimlik } from './cekirdek.js';

const ID = /^[\w-]{15,100}$/, KAPALI = 'Klasör açılamadı. Drive’da paylaşımı “Bağlantıya sahip olan herkes, görüntüleyebilir” yapıp tekrar deneyin.';
async function klasor(id) {
  let y; try { y = await fetch(`https://drive.google.com/embeddedfolderview?id=${id}`, { redirect: 'manual', headers: { 'accept-language': 'tr' }, signal: AbortSignal.timeout(12000) }); } catch { throw new Hata(502, 'Drive yanıt vermedi. Biraz sonra tekrar deneyin.'); }
  const k = y.ok ? klasorCoz(await y.text()) : null; if (!k) throw new Hata(y.status >= 500 || y.status === 429 ? 502 : 400, y.status >= 500 || y.status === 429 ? 'Drive yanıt vermedi. Biraz sonra tekrar deneyin.' : KAPALI); return k;
}
// Drive dosya adını başlıkta ham UTF-8 yollar; tek tek bayt olarak okunur.
const utf8 = s => { try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, c => c.charCodeAt(0))).normalize('NFC'); } catch { return s; } };
/** PDF'i parça parça (Range) geçirir: 400 MB'lık planda bile yalnız gereken sayfalar iner. */
async function pdf(id, parca) {
  let y; try { y = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, { headers: /^bytes=\d+-\d*$/.test(parca || '') ? { range: parca } : {}, signal: AbortSignal.timeout(90000) }); } catch { throw new Hata(502, 'Plan dosyası Drive’dan indirilemedi. Tekrar deneyin.'); }
  const ad = y.headers.get('content-disposition') || ''; if (!y.ok || !ad) { await y.body?.cancel(); throw new Hata(400, 'Plan dosyası açılamadı. Paylaşımının “Bağlantıya sahip olan herkes” olduğunu kontrol edin.'); }
  if (!/\.pdf"?\s*(;|$)/i.test(ad)) { await y.body?.cancel(); throw new Hata(400, 'Plan dosyası PDF olmalı.'); }
  const gec = Object.fromEntries(['content-length', 'content-range', 'accept-ranges'].filter(k => y.headers.get(k)).map(k => [k, y.headers.get(k)]));
  return new Response(y.body, { status: y.status === 206 ? 206 : 200, headers: { ...gec, 'content-type': 'application/octet-stream', 'content-disposition': 'attachment', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-ad': encodeURIComponent(utf8((ad.match(/filename="([^"]+)"/) || [])[1] || '')) } });
}

/** Tanımadığı yolda null döner. */
export async function planApi(env, kim, yontem, yol, govde, url, depo, parca) {
  if (!/^(plan\/(klasor|pdf)|gorsel)$/.test(yol)) return null;
  if (kim.rol !== 'ekip') throw new Hata(404, 'Aradığınız kayıt bulunamadı. Sayfayı yenileyin.');
  if (yol === 'gorsel') {
    if (yontem !== 'POST') return null; if (!await depo.al('marka', govde.marka)) throw new Hata(404, 'Marka bulunamadı.');
    const v = String(govde.veri || ''); if (!/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(v)) throw new Hata(400, 'Yalnız JPEG görsel yüklenebilir.'); if (v.length > 18e5) throw new Hata(413, 'Görsel çok büyük.');
    const id = kimlik(24); await env.DB.prepare('INSERT INTO gorsel(id,marka,veri,guncel) VALUES(?,?,?,?)').bind(id, govde.marka, v, new Date().toISOString()).run();
    return { url: `${url.origin}/g/${id}.jpg` };
  }
  const id = url.searchParams.get('id') || ''; if (yontem !== 'GET' || !ID.test(id)) throw new Hata(400, 'Drive linki okunamadı.');
  return yol === 'plan/klasor' ? klasor(id) : pdf(id, parca);
}
const coz = v => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(v); const s = atob(v), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b; };
/** Saklanan görsel. Adresi tahmin edilemez; Drive'ın “bağlantıya sahip olan” paylaşımı gibi çalışır. */
export async function gorselVer(env, id) {
  const s = await env.DB?.prepare('SELECT veri FROM gorsel WHERE id=?').bind(id).first().catch(() => null); if (!s) return new Response('Görsel bulunamadı', { status: 404 });
  const b = coz(s.veri);
  return new Response(b, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'content-security-policy': "default-src 'none'" } });
}
