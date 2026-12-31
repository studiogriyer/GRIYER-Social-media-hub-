// Instagram API. İki yol: “Unified login” (yeni Meta uygulamaları, graph.facebook.com, hesap kimliğiyle) ve eski Instagram Login (graph.instagram.com, “me” ile). Unified login gerçek hesapla çalışıyor; eski yol yalnız testlerde. Ayrıntı: docs/RAPOR.md
import { EKSIK_AY, HESAP, PARA, ayEkle, aySiniri, aySonu, gunSayisi, hesapTemizle, icerikTemizle, igKodu, istanbul } from './sema.js';

const KOK = 'https://graph.instagram.com/', KOK_FB = 'https://graph.facebook.com/', GUN30 = 30 * 86400;
const HESAP_M = { reach: 'erisim', views: 'goruntulenme', accounts_engaged: 'etkilesen', total_interactions: 'etkilesim', likes: 'begeni', comments: 'yorum', saves: 'kaydetme', shares: 'paylasim', profile_links_taps: 'linkTik' };
const TEKIL = ['reach', 'accounts_engaged'];
const ICERIK_M = { reach: 'erisim', views: 'goruntulenme', likes: 'begeni', comments: 'yorum', saved: 'kaydetme', shares: 'paylasim', total_interactions: 'etkilesim' };
const HIKAYE_M = { reach: 'erisim', views: 'goruntulenme', shares: 'paylasim', total_interactions: 'etkilesim' };
const ALAN = 'id,caption,media_type,permalink,timestamp,thumbnail_url,media_url';

export class MetaHata extends Error { constructor(m, kod) { super(m); this.kod = kod; } }
/** Bu çalışmada yapılabilecek istek kalmadı; kalan iş sonraki çalışmaya kalır. */
export class ButceBitti extends Error {}

/** @param butce {ag:number} çalışma başına dış istek hakkı; ücretsiz Workers planında toplam 50. */
export function metaIstemcisi({ jeton, hesapId = null, fb = !!hesapId, getir = (...a) => fetch(...a), butce = { ag: 45 }, surum = 'v26.0' }) {
  return async function al(yol, p = {}, surumlu = true) {
    if (butce.ag < 1) throw new ButceBitti('İstek hakkı doldu'); butce.ag--;
    let y, v; const tam = hesapId ? yol.replace(/^me(?=\/|$)/, hesapId) : yol;
    // Adres anahtarı taşır; hata iletisine ve günlüğe hiçbir zaman yazılmaz.
    try { y = await getir((fb ? KOK_FB : KOK) + (surumlu ? surum + '/' : '') + tam + '?' + new URLSearchParams({ ...p, access_token: jeton }), { signal: AbortSignal.timeout(20000) }); v = await y.json(); }
    catch { throw new MetaHata('Instagram yanıt vermedi. Biraz sonra tekrar deneyin.', 0); }
    if (y.ok && !v.error) return v;
    const k = v.error?.code;
    throw new MetaHata(k === 190 ? 'Instagram bağlantısı geçersiz ya da süresi dolmuş. Yeni anahtarla yeniden bağlayın.' : k === 10 || (k >= 200 && k < 300) ? 'Instagram bu sayıları vermedi. Bağlantıda istatistik izni eksik olabilir ya da görüntüleyen sayısı çok az.' : [4, 17, 32, 613].includes(k) ? 'Instagram istek sınırına ulaşıldı. Bir saat sonra tekrar deneyin.' : `Instagram isteği reddetti (kod ${k ?? y.status}). Biraz sonra tekrar deneyin; sürerse hesabı yeniden bağlayın.`, k ?? y.status);
  };
}
/** Bu hatalarda tek tek denemenin anlamı yoktur. */
const ciddi = e => e instanceof ButceBitti || !(e instanceof MetaHata) || [0, 4, 17, 32, 190, 613].includes(e.kod);

export const hesapBilgisi = al => al('me', { fields: 'username,followers_count,profile_picture_url' });
/** Unified login anahtarının gördüğü Instagram hesapları. İstatistik izni ve hesap ataması burada denetlenir; eksiği ekip Meta'daki yapılandırmada giderir. */
export async function fbHesaplari(al) {
  const izin = (await al('me/permissions')).data || [], var_ = ad => izin.some(x => x.permission === ad && x.status === 'granted');
  const eksik = izin.length ? ['instagram_basic', 'instagram_manage_insights'].filter(x => !var_(x)) : [];
  if (eksik.length) throw new MetaHata(`Meta’daki yapılandırmada şu izin eksik ya da verilmedi: ${eksik.join(', ')}. Ekleyip yeniden bağlanın.`, 10);
  let L; const NOT = 'Meta hangi Instagram hesabının seçildiğini vermedi. Yapılandırmaya business_management iznini ekleyip yeniden bağlanın ve izin ekranında hesabı işaretleyin.';
  try { L = (await al('me/assigned_instagram_accounts', { fields: 'id,username', limit: 100 })).data || []; } catch (e) { if (!(e instanceof MetaHata) || ![10, 100].includes(e.kod) && !(e.kod >= 200 && e.kod < 300)) throw e; throw new MetaHata(`${NOT} (kod ${e.kod})`, e.kod); }
  if (!L.length) throw new MetaHata(NOT, 100); return L;
}
/** Bağlanırken seçilen reklam hesapları. Seçmek isteğe bağlıdır; izin ya da hesap yoksa boş döner. */
export async function reklamHesaplari(al) { for (const y of ['me/assigned_ad_accounts', 'me/adaccounts']) try { const L = (await al(y, { fields: 'id,currency', limit: 10 })).data || []; if (L.length) return L.slice(0, 3).map(x => ({ id: String(x.id), para: x.currency || null })); } catch { /* reklam olmadan da bağlanılır */ } return []; }
/** Bir ayda para harcanan reklamlar, en çok harcanandan aza. Yalnız bu Instagram hesabının reklamları; ajans hesabındaki başka marka karışmaz. */
export async function reklamCek(al, hesaplar, igId, ay, simdi) {
  const L = [], uyari = [], bugun = istanbul(simdi).tarih, son = aySonu(ay) < bugun ? aySonu(ay) : bugun;
  for (const h of hesaplar) try {
    const R = (await al(h.id + '/insights', { level: 'ad', fields: 'ad_id,ad_name,spend,reach,impressions,inline_link_clicks,actions,account_currency', time_range: JSON.stringify({ since: ay + '-01', until: son }), sort: 'spend_descending', limit: 50 })).data || []; if (!R.length) continue;
    const kim = await al('', { ids: R.map(r => r.ad_id).join(','), fields: 'created_time,creative{instagram_user_id}' });
    for (const r of R) {
      const a = kim[r.ad_id], ig = a?.creative?.instagram_user_id, para = r.account_currency || h.para; if (!(+r.spend > 0) || (ig && String(ig) !== String(igId))) continue;
      if (!PARA[para]) { uyari.push(`${para} ile ödenen reklamlar alınmadı; elle ekleyin.`); continue; }
      const acildi = a?.created_time ? istanbul(a.created_time).tarih : null, n = x => x == null ? undefined : Number(x), mesaj = r.actions?.find(x => x.action_type === 'onsite_conversion.messaging_conversation_started_7d')?.value;
      L.push({ id: 'm' + r.ad_id, k: 'meta', ad: r.ad_name, para, harcama: +r.spend, bas: acildi > ay + '-01' && acildi <= son ? acildi : ay + '-01', bit: son, m: { erisim: n(r.reach), goruntulenme: n(r.impressions), tik: n(r.inline_link_clicks), mesaj: n(mesaj) } });
    }
  } catch (e) { if (!(e instanceof MetaHata) || [0, 4, 17, 32, 190, 613].includes(e.kod)) throw e; uyari.push(`Reklam verisi alınamadı (kod ${e.kod}). Meta’daki yapılandırmada ads_read izni ve reklam hesabı seçimi gerekir.`); }
  return { reklamlar: L.sort((a, b) => b.harcama - a.harcama).slice(0, 20), uyari: [...new Set(uyari)] };
}
export async function jetonYenile(al, simdi) { const y = await al('refresh_access_token', { grant_type: 'ig_refresh_token' }, false); return y.access_token ? { jeton: y.access_token, bitis: new Date(Date.parse(simdi) + (y.expires_in || 60 * 86400) * 1000).toISOString() } : null; }

const toplam = d => d?.total_value?.value ?? null;
const kirilim = d => Object.fromEntries((d?.total_value?.breakdowns?.[0]?.results || []).map(r => [r.dimension_values?.[0], r.value]));
/** Desteklenmeyen tek bir metrik bütün isteği düşürür; o zaman ikiye bölünerek denenir. */
async function metrikler(al, yol, adlar, p, uyari) {
  try { return (await al(yol, { ...p, metric: adlar.join(',') })).data || []; }
  catch (e) { if (ciddi(e)) throw e; if (adlar.length === 1) { uyari.push(`Instagram “${HESAP[HESAP_M[adlar[0]] || ICERIK_M[adlar[0]]]?.ad || adlar[0]}” sayısını vermedi.`); return []; } const n = adlar.length >> 1; return [...await metrikler(al, yol, adlar.slice(0, n), p, uyari), ...await metrikler(al, yol, adlar.slice(n), p, uyari)]; }
}

/** Hesap toplamları. Tek istek en çok 30 gün kapsar; 31 günlük ayda toplanabilenler eklenir, tekil olanlar ilk 30 günden okunur. */
/** Instagram'ın 90 günlük sınırına takılıp artık sorulamayan ilk günlerin sayısı. */
export const dusenGun = (ay, simdi) => Math.max(0, Math.ceil((Date.parse(simdi) / 1000 - 90 * 86400 - aySiniri(ay)[0]) / 86400));
export async function hesapCek(al, ay, simdi) {
  let [bas, son] = aySiniri(ay); const bit = Math.min(son, Math.floor(Date.parse(simdi) / 1000)), uyari = [], h = {}, p = { period: 'day', metric_type: 'total_value' };
  // Hesap toplamları 90 gün saklanır. Daha eskisi yarım ay gibi görüneceği için hiç sorulmaz; gönderiler yine gelir.
  // En çok üç günü düşmüş ay yine alınır: ilk aylarda grafik boş kalmasın. Notu taşır, oranla kıyaslanmaz.
  const dusen = dusenGun(ay, simdi); bas += dusen * 86400;
  if (dusen > 3) return { hesap: {}, uyari: ['Bu ayın hesap toplamları Instagram’da artık durmuyor; yalnız gönderiler alındı.'] };
  const ilk = { ...p, since: bas, until: Math.min(bit, bas + GUN30) }, ek = bit > bas + GUN30;
  const eksik = dusen ? `${EKSIK_AY}, ${dusen + 1}. günden sayıldı` : null, not = ek && gunSayisi(ay) > 30 ? 'Ayın ilk 30 günü' : null, koy = (ad, d, n) => { if (d != null) h[ad] = { d, ...(eksik || n ? { not: eksik || n } : {}) }; };
  for (const d of await metrikler(al, 'me/insights', Object.keys(HESAP_M), ilk, uyari)) if (HESAP_M[d.name]) koy(HESAP_M[d.name], toplam(d), TEKIL.includes(d.name) && not);
  if (ek) {
    const g = Object.fromEntries((await metrikler(al, 'me/insights', Object.keys(HESAP_M).filter(m => !TEKIL.includes(m)), { ...p, since: bas + GUN30, until: bit }, uyari)).map(d => [HESAP_M[d.name], toplam(d)]));
    // Son günü alınamayan toplam eksiktir; tam ay gibi gösterilmez.
    for (const [m, ad] of Object.entries(HESAP_M)) if (h[ad] && !TEKIL.includes(m)) { if (g[ad] != null) h[ad].d += g[ad]; else h[ad].not = 'Ayın ilk 30 günü'; }
  }
  const dis = await metrikler(al, 'me/insights', ['reach'], { ...ilk, breakdown: 'follow_type' }, uyari); koy('disErisim', kirilim(dis[0]).NON_FOLLOWER, not);
  // Görüntülenmenin kimden ve nereden geldiği. Yan bilgidir: Instagram vermezse rapor o slaytsız hazırlanır, uyarı yazılmaz.
  const parca = async q => { const T = {}; for (const a of ek ? [{ since: bas, until: bas + GUN30 }, { since: bas + GUN30, until: bit }] : [{ since: bas, until: ilk.until }]) { const y = await al('me/insights', { ...p, ...a, ...q }), k = q.breakdown ? kirilim(y.data?.[0]) : { hepsi: toplam(y.data?.[0] || {}) }; for (const [ad, d] of Object.entries(k)) if (typeof d === 'number') T[ad] = (T[ad] || 0) + d; } return T; };
  const dene = async q => { try { return await parca(q); } catch (e) { if (ciddi(e)) throw e; return {}; } };
  if (h.goruntulenme) {
    const kim = await dene({ metric: 'views', breakdown: 'follow_type' }), tur = await dene({ metric: 'views', breakdown: 'media_product_type' }), yer = { gorReklam: /^AD/, gorReel: /REEL/, gorHikaye: /STORY/, gorGonderi: /FEED|POST|CAROUSEL/ };
    if (kim.NON_FOLLOWER != null && kim.FOLLOWER != null) koy('disGor', kim.NON_FOLLOWER);
    for (const [ad, d] of Object.entries(tur)) { const k = Object.keys(yer).find(y => yer[y].test(ad)); if (k) h[k] = { d: (h[k]?.d || 0) + d, ...(eksik ? { not: eksik } : {}) }; }
  }
  if (!h.profil) koy('profil', (await dene({ metric: 'profile_views' })).hepsi);
  return { hesap: h, uyari };
}
/** Yaş ve şehir yalnız "şu an" için vardır; geçmiş ayın kitlesi sonradan alınamaz. */
export async function kitleCek(al, simdi) {
  const o = {};
  for (const [b, ad] of [['age', 'yas'], ['city', 'sehir']]) {
    try { const y = await al('me/insights', { metric: 'follower_demographics', period: 'lifetime', timeframe: 'this_month', metric_type: 'total_value', breakdown: b }), l = Object.entries(kirilim(y.data?.[0])).map(([a, d]) => ({ ad: a.split(',')[0], d })).filter(x => x.d > 0); if (l.length) o[ad] = b === 'age' ? l.sort((a, c) => a.ad.localeCompare(c.ad)) : l.sort((a, c) => c.d - a.d).slice(0, 10); }
    catch (e) { if (ciddi(e)) throw e; }
  }
  return Object.keys(o).length ? { ...o, z: simdi } : null;
}

const degerler = (liste, harita) => { const m = {}; for (const d of liste || []) { const v = d.total_value?.value ?? d.values?.[0]?.value; if (harita[d.name] && typeof v === 'number') m[harita[d.name]] = v; } return m; };
const tipi = g => /\/reels?\//.test(g.permalink || '') || g.media_type === 'VIDEO' ? 'reel' : g.media_type === 'CAROUSEL_ALBUM' ? 'carousel' : 'post';
const satir = (g, m, tip, z) => { const t = istanbul(g.timestamp); return { ay: t.ay, i: icerikTemizle({ id: g.id, url: g.permalink, tarih: t.tarih, saat: t.saat, tip: tip || tipi(g), metin: g.caption, gorsel: g.thumbnail_url || (g.media_type === 'VIDEO' ? null : g.media_url), m }, 'meta', z) }; };

/** Ayın gönderileri, yeniden eskiye. Metrikler listeyle birlikte istenir; Meta bunu reddederse gönderi başına sorulur. */
export async function icerikCek(al, ay, simdi, atla = new Set()) {
  const L = [], uyari = [], sinir = aySiniri(ay)[0] * 1000, m = Object.keys(ICERIK_M).join(','); let ic = true, sonra, sayfa = 0;
  do {
    const p = { limit: ic ? 25 : 50, ...(sonra ? { after: sonra } : {}) }; let y;
    try { y = await al('me/media', { ...p, fields: ALAN + (ic ? `,insights.metric(${m})` : '') }); } catch (e) { if (ciddi(e) || !ic) throw e; ic = false; continue; }
    for (const g of y.data || []) if (istanbul(g.timestamp).ay === ay) L.push(g);
    const d = y.data || []; sonra = d.length && d.every(g => Date.parse(g.timestamp) < sinir) ? null : y.paging?.next ? y.paging.cursors?.after : null;
  } while ((sonra || (!ic && !sayfa)) && ++sayfa < 12);
  const icerikler = []; let kalan = 0;
  for (const g of L) {
    let v = degerler(g.insights?.data, ICERIK_M);
    if (!Object.keys(v).length) {
      if (atla.has(g.id) || atla.has(igKodu(g.permalink))) continue;
      try { v = degerler(await metrikler(al, g.id + '/insights', Object.keys(ICERIK_M), {}, uyari), ICERIK_M); } catch (e) { if (e instanceof ButceBitti) { kalan++; continue; } if (ciddi(e)) throw e; }
    }
    const s = satir(g, v, null, simdi).i; if (s) icerikler.push(s);
  }
  return { icerikler, kalan, uyari: [...new Set(uyari)] };
}
/** Hikâye metrikleri 24 saat sonra kaybolur; açık olanlar her çalışmada yeniden okunur. */
export async function hikayeCek(al, simdi) {
  const O = {};
  for (const g of (await al('me/stories', { fields: ALAN })).data || []) {
    let v = {}; try { v = degerler((await al(g.id + '/insights', { metric: Object.keys(HIKAYE_M).join(',') })).data, HIKAYE_M); } catch (e) { if (e instanceof ButceBitti) break; if (ciddi(e)) throw e; }
    // 5'ten az görüntüleyende Meta hata döner: hikâye sayılır, değeri "veri yok" kalır.
    const s = satir(g, v, 'story', simdi); if (s.i) (O[s.ay] ||= []).push(s.i);
  }
  return O;
}
export const hesapSemasi = (h, z) => hesapTemizle(h, 'meta', z);

/** Veritabanında bir kayıt en çok 2 MB; metne çevrilen görsel üçte bir büyür. Ekip raporu açınca tarayıcı büyükleri küçültüp geri yazar. */
const GORSEL_BOY = 14e5;
const GORSEL = /(^|\.)(cdninstagram\.com|fbcdn\.net)$/;
/** Instagram görsel adresleri birkaç günde kapanır; rapora girecek olanların küçük kopyası saklanır. */
export async function gorselAl(url, getir, butce) {
  let u; try { u = new URL(url); } catch { return null; } if (u.protocol !== 'https:' || !GORSEL.test(u.hostname) || butce.ag < 1) return null; butce.ag--;
  try {
    const y = await getir(u.href, { redirect: 'manual', signal: AbortSignal.timeout(10000) }), t = (y.headers.get('content-type') || '').split(';')[0]; if (!y.ok || !/^image\/(jpeg|png|webp)$/.test(t) || Number(y.headers.get('content-length') || 0) > GORSEL_BOY) { await y.body?.cancel().catch(() => {}); return null; }
    const b = new Uint8Array(await y.arrayBuffer()); if (b.length > GORSEL_BOY) return null; if (b.toBase64) return `data:${t};base64,${b.toBase64()}`;
    let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
    return `data:${t};base64,${btoa(s)}`;
  } catch { return null; }
}
export const oncekiAy = simdi => ayEkle(istanbul(simdi).ay, -1);
