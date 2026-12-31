// Video akışı: sahte Drive ve elle kurulmuş küçük MP4 dosyalarıyla.
import test from 'node:test'; import a from 'node:assert/strict';
import worker from '../src/worker.js'; import { d1, varliklar } from '../araclar/yerel.mjs'; import { aralik, moovKaydir, moovOku, parcala } from '../src/video.js';

const u32 = (...n) => Buffer.concat(n.map(x => { const b = Buffer.alloc(4); b.writeInt32BE(x | 0); return b; })), kutu = (t, ...p) => { const g = Buffer.concat(p); return Buffer.concat([u32(g.length + 8), Buffer.from(t, 'latin1'), g]); }, bos = n => Buffer.alloc(n);
const iz = (cins, kod, w, h, matris, adresler) => kutu('trak', kutu('tkhd', bos(40), u32(...matris), u32(w << 16, h << 16)), kutu('mdia', kutu('hdlr', bos(8), Buffer.from(cins), bos(12)), kutu('minf', kutu('stbl', kutu('stsd', u32(0, 1), kutu(kod, bos(8))), kutu('stco', u32(0, adresler.length, ...adresler))))));
const DUZ = [65536, 0, 0, 0, 65536, 0, 0, 0, 1 << 30], YAN = [0, 65536, 0, -65536, 0, 0, 0, 0, 1 << 30];
const moov = (adr, o = {}) => kutu('moov', kutu('mvhd', bos(12), u32(1000, 12500), bos(80)), iz('vide', o.v || 'avc1', o.w || 1080, o.h || 1350, o.m || DUZ, adr), iz('soun', o.s || 'mp4a', 0, 0, DUZ, []));
const ftyp = kutu('ftyp', Buffer.from('isom'), bos(4)), veri = Buffer.from(Array.from({ length: 3e5 }, (_, i) => i % 251)), mdat = kutu('mdat', veri);
const SONDA = Buffer.concat([ftyp, mdat, moov([ftyp.length + 8, ftyp.length + 1008]), kutu('free', bos(20))]), ONDE = (() => { const n = moov([0, 0]).length; return Buffer.concat([ftyp, moov([ftyp.length + n + 8, ftyp.length + n + 1008]), mdat]); })();
const ID = x => x.padEnd(28, '0'), D = { [ID('sonda')]: ['a.mp4', SONDA], [ID('onde')]: ['b.mov', ONDE], [ID('resim')]: ['c.jpg', bos(50)], [ID('yatik')]: ['d.mp4', Buffer.concat([ftyp, moov([0], { w: 1920, h: 1080, m: YAN, v: 'hvc1', s: 'lpcm' }), mdat])] };
const env = { DB: d1(), ASSETS: varliklar, EKIP_SIFRE: 'cok-gizli-ekip-sifresi' }, asil = globalThis.fetch; let istekler = [], cerez, M, T, surum = 'Thu, 26 Mar 2026 11:05:37 GMT';
test.before(async () => {
  globalThis.fetch = async (u, o) => {
    const id = new URL(u).searchParams.get('id'), x = D[id]; if (String(u).includes('/thumbnail')) return new Response('', { headers: { 'content-type': 'image/jpeg' } }); if (!x) return new Response('<html>izin yok</html>', { headers: { 'content-type': 'text/html' } });
    const m = /bytes=(\d+)-(\d*)/.exec(o.headers.range), b = +m[1], s = Math.min(m[2] ? +m[2] : 1e9, x[1].length - 1); istekler.push([b, s]);
    return new Response(x[1].subarray(b, s + 1), { status: 206, headers: { 'content-disposition': `attachment; filename="${x[0]}"`, 'content-type': /mp4/.test(x[0]) ? 'video/mp4' : /jpg/.test(x[0]) ? 'image/jpeg' : 'application/octet-stream', 'content-range': `bytes ${b}-${s}/${x[1].length}`, 'last-modified': surum } });
  };
  cerez = (await worker.fetch(new Request('https://hub.test/api/giris', { method: 'POST', headers: { 'x-hub': '1' }, body: JSON.stringify({ sifre: env.EKIP_SIFRE }) }), env, {})).headers.get('set-cookie').split(';')[0];
  M = await api('POST', 'marka', { ad: 'V' }); T = (await api('POST', `marka/${M.id}/toplu`, { satirlar: [{ ay: '2027-01', baslik: 'Video', linkler: [...Object.keys(D), ID('kapali')].map(i => `https://drive.google.com/file/d/${i}/view`) }] })).teslimler;
});
test.after(() => { globalThis.fetch = asil; });
const api = async (y, yol, g) => (await worker.fetch(new Request('https://hub.test/api/' + yol, { method: y, headers: { 'x-hub': '1', cookie: cerez }, body: y === 'GET' ? undefined : JSON.stringify(g || {}) }), env, {})).json();
const yolu = ad => { const t = T.find(x => x.url.includes('/' + ID(ad))); return `https://hub.test/v/${t.id}/${ID(ad)}`; }, al = async (u, range, ek = {}) => { const y = await worker.fetch(new Request(u, { headers: { ...(range ? { range } : {}), ...ek }, method: ek.yontem || 'GET' }), env, {}); return { kod: y.status, h: y.headers, b: y.body ? Buffer.from(await y.arrayBuffer()) : null }; };

test('oran, süre ve kodek dosyanın kendisinden okunur; döndürülmüş telefon videosu dikey çıkar', () => {
  a.deepEqual(moovOku(moov([1])), { sure: 12.5, oran: '1080/1350', kod: '' }); a.deepEqual(moovOku(moov([1], { w: 1920, h: 1080, m: YAN, v: 'hvc1', s: 'lpcm' })), { sure: 12.5, oran: '1080/1920', kod: 'hevc+pcm' });
  a.equal(moovOku(moov([1], { v: 'apch' })).kod, 'yok'); a.deepEqual(moovOku(bos(40)), {});
});
test('ekip markayı açınca dosyalar ölçülür; kapalı dosya aynı gün yeniden denenmez', async () => {
  const ilk = await api('POST', 'video/hazirla', { marka: M.id }); a.equal(ilk.kalan, 1); a.equal(ilk.teslimler.length, 4); a.deepEqual(await api('POST', 'video/hazirla', { marka: M.id }), { kalan: 0, teslimler: [] });
  const L = (await api('GET', 'marka/' + M.id)).teslimler, b = ad => L.find(t => t.url.includes(ID(ad))); a.deepEqual([b('sonda').oran, b('sonda').cins, b('sonda').sure], ['1080/1350', 'video', 12.5]); a.equal(b('resim').cins, 'gorsel'); a.equal(b('yatik').oran, '1080/1920'); a.equal(b('kapali').cins, undefined);
  const n = istekler.length; a.equal((await api('POST', 'video/hazirla', { marka: M.id })).kalan, 0); a.equal(istekler.length, n);
});
test('başlangıç bilgisi sonda olan video başta gibi akar, adresleri doğru veriyi gösterir', async () => {
  const { kod, b, h } = await al(yolu('sonda')); a.equal(kod, 200); a.equal(b.length, SONDA.length); a.equal(+h.get('content-length'), SONDA.length); a.equal(h.get('content-type'), 'video/mp4');
  const n = b.indexOf('moov') - 4, m = b.subarray(n, n + b.readUInt32BE(n)), s = m.indexOf('stco') + 12; a.equal(n, ftyp.length); a.equal(b.readUInt32BE(n + s), n + m.length + 8); a.deepEqual(b.subarray(b.readUInt32BE(n + s), b.readUInt32BE(n + s) + 3e5), veri);
  for (const [x, y] of [[0, 1], [0, 99], [ftyp.length + 5, 3000], [n + m.length, 4000], [299000, SONDA.length - 1], [SONDA.length - 5, SONDA.length - 1]]) { const p = await al(yolu('sonda'), `bytes=${x}-${y}`); a.equal(p.kod, 206); a.equal(p.h.get('content-range'), `bytes ${x}-${y}/${SONDA.length}`); a.deepEqual(p.b, b.subarray(x, y + 1), `${x}-${y}`); }
  a.deepEqual((await al(yolu('sonda'), 'bytes=-7')).b, b.subarray(-7)); a.deepEqual((await al(yolu('sonda'), 'bytes=40-')).b, b.subarray(40)); a.equal((await al(yolu('sonda'), `bytes=${SONDA.length}-`)).kod, 416); a.deepEqual((await al(yolu('onde'))).b, ONDE);
});
test('başlangıç Drive beklenmeden verilir; yanlış sürümün parçası karışmaz', async () => {
  istekler = []; const r = await al(yolu('sonda'), 'bytes=0-1'); a.equal(istekler.length, 0); const e = r.h.get('etag'); a.equal((await al(yolu('sonda'), null, { 'if-none-match': e })).kod, 304); a.equal((await al(yolu('sonda'), 'bytes=5-9', { 'if-range': '"eski"' })).kod, 200); a.equal((await al(yolu('sonda'), 'bytes=5-9', { 'if-range': e })).kod, 206);
  // Drive'da dosyanın üstüne yenisi yüklenir: eski künye bırakılır, sonraki istek yeni dosyayı okur.
  surum = 'Fri, 27 Mar 2026 11:05:37 GMT'; a.equal((await al(yolu('sonda'), 'bytes=4000-4100')).kod, 502); const y = await al(yolu('sonda'), 'bytes=4000-4100'); a.equal(y.kod, 206); a.notEqual(y.h.get('etag'), e);
});
test('açık aktarıcı değildir: yalnız o teslimin videosu akar', async () => {
  a.equal((await al(yolu('sonda').replace(ID('sonda'), ID('onde')))).kod, 404); a.equal((await al(`https://hub.test/v/yok/${ID('sonda')}`)).kod, 404); a.equal((await al(yolu('resim'))).kod, 415); a.equal((await al(yolu('kapali'))).kod, 502); a.equal((await al(yolu('sonda'), null, { yontem: 'POST' })).kod, 405);
  const h = (await al(yolu('sonda'), 'bytes=0-1')).h; a.equal(h.get('x-content-type-options'), 'nosniff'); a.match(h.get('content-security-policy'), /default-src 'none'/); a.match((await al('https://hub.test/')).h.get('content-security-policy'), /media-src 'self'/);
});
test('link değişince eski dosyanın oranı kalmaz, denetim yenisini okur', async () => {
  const t = T.find(x => x.url.includes(ID('onde'))); let y = await api('PUT', 'teslim/' + t.id, { url: `https://drive.google.com/file/d/${ID('yatik')}/view` }); a.equal(y.oran, null); a.equal(y.cins, null); y = await api('POST', `teslim/${t.id}/denetle`); a.equal(y.oran, '1080/1920'); a.equal(y.kod, 'hevc+pcm'); a.equal((await al(`https://hub.test/v/${t.id}/${ID('yatik')}`, 'bytes=0-1')).kod, 206);
});
test('aralık ve parça hesabı', () => {
  a.deepEqual(aralik('bytes=0-', 10), [0, 9]); a.deepEqual(aralik('bytes=2-99', 10), [2, 9]); a.equal(aralik('bytes=10-', 10), false); a.equal(aralik('x', 10), null); a.equal(aralik('bytes=-', 10), null);
  a.deepEqual(parcala({ kay: [10, 70, 20], boy: 100 }, 30, 0, 99), [{ bas: [0, 29] }, { uzak: [10, 69] }, { uzak: [90, 99] }]); a.deepEqual(parcala({ boy: 100 }, 30, 25, 99), [{ bas: [25, 29] }, { uzak: [30, 99] }]);
  const m = moov([100, 5000]), y = moovKaydir(m, 50, 200, 7), s = m.indexOf('stco') + 12; a.deepEqual([Buffer.from(y).readUInt32BE(s), Buffer.from(y).readUInt32BE(s + 4)], [107, 5000]);
});
