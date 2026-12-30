// Demo: rapor uçlarının tamamı ağ olmadan çalışır. Instagram'ın yerine aynı biçimde uydurma yanıt veren bir işlev geçer.
import { uzantilar } from '../sunucu-ek.js';
import { rast, sahteMetrik } from './ornek-rapor.js';

const env = { IG_SIFRE: 'demo-icin-uydurma-sifreleme-metni' }, KONU = ['Işığın sıcaklığı', 'Bir masa, üç lamba', 'Atölyeden: gövde dökümü', 'Koridorda gölge', 'Doğru yükseklik kaç cm?', 'Otel odası, akşam', 'Kumaş kablo', 'Montaj günü', 'Dim ayarı ne işe yarar?', 'Müze vitrini'], TUR = ['VIDEO', 'CAROUSEL_ALBUM', 'IMAGE'];
const AD = { reach: 'erisim', views: 'goruntulenme', likes: 'begeni', comments: 'yorum', saved: 'kaydetme', saves: 'kaydetme', shares: 'paylasim', total_interactions: 'etkilesim' };
/** Meta yanıtlarının biçimini taklit eder; testler de bunu kullanır. */
export function sahteInstagram({ hesap = 'ornekhesap', simdi = () => new Date(), icerik = true } = {}) {
  return async adres => {
    const u = new URL(adres), yol = u.pathname.replace(/^\/v[\d.]+\//, '').replace(/^\//, ''), p = u.searchParams, yanit = (v, durum = 200) => new Response(JSON.stringify(v), { status: durum, headers: { 'content-type': 'application/json' } }), S = simdi().getTime();
    if (yol === 'refresh_access_token') return yanit({ access_token: 'yenilenen-demo-anahtari-0001', expires_in: 5184000 });
    if (yol === 'me') return yanit({ user_id: '1', username: hesap, account_type: 'BUSINESS', followers_count: 5210 });
    if (yol === 'me/stories') return yanit({ data: [] });
    if (yol === 'me/insights') {
      if (p.get('metric') === 'follower_demographics') return yanit({ data: [{ name: 'follower_demographics', total_value: { breakdowns: [{ results: (p.get('breakdown') === 'age' ? [['25-34', 2100], ['35-44', 1700], ['45-54', 760], ['18-24', 420]] : [['Istanbul, Istanbul Province', 2300], ['Ankara, Ankara Province', 610], ['Izmir, Izmir Province', 540]]).map(([a, value]) => ({ dimension_values: [a], value })) }] } }] });
      const gun = (p.get('until') - p.get('since')) / 86400, r = rast(p.get('since')); if (gun > 30) return yanit({ error: { code: 100, message: 'range' } }, 400);
      if (p.get('breakdown')) return yanit({ data: [{ name: 'reach', total_value: { value: Math.round(310 * gun), breakdowns: [{ results: [{ dimension_values: ['FOLLOWER'], value: Math.round(180 * gun) }, { dimension_values: ['NON_FOLLOWER'], value: Math.round(130 * gun) }] }] } }] });
      const T = { reach: 310, views: 820, accounts_engaged: 21, total_interactions: 34, likes: 24, comments: 1.2, saves: 5, shares: 3.8, profile_links_taps: 2 }; return yanit({ data: p.get('metric').split(',').map(name => ({ name, period: 'day', total_value: { value: Math.round(T[name] * gun * (.9 + r() * .2)) } })) });
    }
    if (yol === 'me/media') {
      if (!icerik) return yanit({ data: [] });
      const n0 = +(p.get('after') || 0), L = Array.from({ length: +p.get('limit') }, (_, k) => k + n0).filter(k => k < 60).map(k => { const t = new Date(S - (1.4 + k * 2.7) * 864e5), v = k % 3 === 0; return { id: '9' + k, caption: KONU[k % KONU.length] + '\nUydurma açıklama.', media_type: TUR[k % 3], permalink: `https://www.instagram.com/${v ? 'reel' : 'p'}/demo${k}/`, timestamp: t.toISOString().replace('.000Z', '+0000').replace(/\.\d+Z$/, '+0000'), ...(/insights/.test(p.get('fields')) ? { insights: { data: Object.entries(AD).filter(([x]) => x !== 'saves').map(([name, a]) => ({ name, values: [{ value: sahteMetrik(rast('ig' + k), v ? 'reel' : k % 3 === 1 ? 'carousel' : 'post', 760)[a] }] })) } } : {}) }; });
      return yanit({ data: L, paging: n0 + L.length < 60 ? { next: 'x', cursors: { after: String(n0 + L.length) } } : {} });
    }
    return yanit({ error: { code: 100 } }, 400);
  };
}
let hesap = 'ornekhesap'; const asil = uzantilar(env, null, { getir: (...a) => sahteInstagram({ hesap })(...a) })[0];
export const demoUzantilar = [async o => {
  if (o.p[0] === 'rapor' && o.govde?.marka) hesap = (await o.depo.al('marka', o.govde.marka))?.hesap || hesap;
  // Demoda herhangi bir metin anahtar yerine geçer.
  if (o.p[1] === 'bagla') o.govde.anahtar = String(o.govde.anahtar || 'x').replace(/[^\w-]/g, '').padEnd(32, 'x');
  // Demoda Instagram'ın izin ekranı yoktur; bağlan tuşu hesabı hemen bağlar.
  if (o.p[1] === 'uygulama') return { uygulama: true };
  if (o.p[1] === 'davet') { if (o.govde.musteri) return { yol: '/ig/bagla?d=ornek' }; const b = await asil({ ...o, p: ['rapor', 'bagla'], govde: { marka: o.govde.marka, anahtar: 'x'.repeat(32) } }); return { bagli: b.hesap }; }
  const y = await asil(o); return o.p[1] === 'kaynak' && y ? { ...y, uygulama: true } : y;
}];
