import test from 'node:test'; import a from 'node:assert/strict';
import { baglantiCoz as c, topluCoz } from '../src/baglanti.js'; import w, { erisimDene } from '../src/worker.js'; import { bellekDepo } from '../src/depo.js'; import { istek } from '../src/cekirdek.js';
test('Drive dosya, klasör, open?id', () => {
  a.equal(c('https://drive.google.com/file/d/AbC-1_2/view?usp=sharing').cerceve, 'https://drive.google.com/file/d/AbC-1_2/preview');
  a.equal(c('https://drive.google.com/drive/u/0/folders/XyZ?usp=x').tur, 'drive-klasor');
  a.equal(c('https://drive.google.com/open?id=abc').id, 'abc');
});
test('Google Docs/Slides, Figma, YouTube, Vimeo', () => {
  a.match(c('https://docs.google.com/presentation/d/AAA/edit#slide=1').cerceve, /AAA\/embed/);
  const f = c('https://www.figma.com/design/KEY123/Ad?node-id=12-34&t=zz'); a.equal(f.tur, 'figma'); a.match(f.cerceve, /^https:\/\/embed\.figma\.com\/design\/KEY123\/hub\?.*node-id=12-34/);
  a.match(c('https://www.figma.com/proto/KEY123/Ad?node-id=1-2').cerceve, /\/proto\/KEY123/);
  a.equal(c('https://youtu.be/dQw4w9WgXcQ?si=1').id, 'dQw4w9WgXcQ'); a.equal(c('https://www.youtube.com/shorts/dQw4w9WgXcQ').oran, '9/16');
  a.match(c('https://vimeo.com/123456/abcdef1234').cerceve, /123456\?h=abcdef1234/);
});
test('Drive: her biçim aynı dosyaya çözülür, resourcekey düşmez', () => {
  for (const u of ['https://drive.google.com/uc?export=view&id=Ab_1', 'https://drive.google.com/file/u/0/d/Ab_1/view', 'https://drive.usercontent.google.com/download?id=Ab_1&export=download']) a.equal(c(u).cerceve, 'https://drive.google.com/file/d/Ab_1/preview');
  const r = c('https://drive.google.com/file/d/Ab_1/view?usp=sharing&resourcekey=0-x_Y'); a.equal(r.cerceve, 'https://drive.google.com/file/d/Ab_1/preview?resourcekey=0-x_Y'); a.match(r.kucuk, /resourcekey=0-x_Y/);
  for (const u of ['https://drive.google.com/drive/folders/K1?resourcekey=0-k', 'https://drive.google.com/folderview?id=K1&resourcekey=0-k']) a.equal(c(u).cerceve, 'https://drive.google.com/embeddedfolderview?id=K1&resourcekey=0-k#grid');
  a.ok(!/kotu/.test(c('https://drive.google.com/file/d/A/view?resourcekey=x"kotu').cerceve)); a.equal(c('https://drive.google.com/drive/my-drive').cerceve, undefined);
});
test('Google belgeleri: hesap numaralı ve web’de yayımlanmış adresler', () => {
  a.equal(c('https://docs.google.com/document/u/1/d/D1/edit?tab=t.0').cerceve, 'https://docs.google.com/document/d/D1/preview'); a.equal(c('https://docs.google.com/spreadsheets/d/S1/edit#gid=5').cerceve, 'https://docs.google.com/spreadsheets/d/S1/preview');
  a.equal(c('https://docs.google.com/presentation/d/e/2PACX-1v/pub?start=true').cerceve, 'https://docs.google.com/presentation/d/e/2PACX-1v/embed?start=false&loop=false'); a.equal(c('https://docs.google.com/document/d/e/2PACX-1v/pub').kucuk, undefined);
  a.ok(!/rm=minimal/.test(c('https://docs.google.com/presentation/d/P1/edit').cerceve), 'sayfa çubuğu gizlenmez');
});
test('Figma: dal, prototip başlangıcı, deck, FigJam', () => {
  const d = c('https://www.figma.com/design/ANA/branch/DAL/Lansman-Sunumu?node-id=3-4'); a.match(d.cerceve, /\/design\/ANA\/branch\/DAL\/hub\?embed-host=griyer&node-id=3-4/); a.equal(d.id, 'DAL'); a.equal(d.oneri, 'Lansman Sunumu');
  const p = new URL(c('https://www.figma.com/proto/K/A?node-id=1-2&starting-point-node-id=5%3A6&scaling=scale-down-width').cerceve).searchParams; a.deepEqual([p.get('starting-point-node-id'), p.get('scaling'), p.get('hide-ui'), p.get('footer')], ['5:6', 'scale-down-width', null, 'false']);
  a.deepEqual(['deck', 'slides', 'board', 'design'].map(x => c(`https://www.figma.com/${x}/K/A`).oran), ['16/9', '16/9', undefined, undefined]); a.equal(c('https://www.figma.com/make/K/A').cerceve, undefined);
});
test('Vimeo: vitrin numarası video sanılmaz; gömülemeyen kaynak nedenini söyler', () => {
  a.equal(c('https://vimeo.com/showcase/11/video/456').id, '456'); a.equal(c('https://vimeo.com/manage/videos/789').id, '789'); a.equal(c('https://vimeo.com/channels/staffpicks/321').id, '321');
  for (const u of ['https://vimeo.com/showcase/11', 'https://vimeo.com/user5/review/99/abcdef12', 'https://vimeo.com/event/7']) { a.equal(c(u).cerceve, undefined); a.ok(c(u).neden && c(u).not); }
  for (const [u, ad] of [['https://f.io/x1', 'Frame.io'], ['https://next.frame.io/share/x', 'Frame.io'], ['https://we.tl/t-1', 'WeTransfer'], ['https://firma.sharepoint.com/x', 'OneDrive'], ['https://www.dropbox.com/scl/fo/a/b?rlkey=k', 'Dropbox klasörü']]) { const y = c(u); a.equal(y.ad, ad); a.equal(y.cerceve, undefined); a.ok(y.neden && y.not); }
  a.match(c('https://www.dropbox.com/scl/fi/a/Kapak.png?rlkey=k&dl=0').gorsel, /rlkey=k&raw=1$/); a.equal(c('https://instagram.com/marka/reels/Ab1/').cerceve, 'https://www.instagram.com/reel/Ab1/embed'); a.match(c('https://youtu.be/dQw4w9WgXcQ?t=42s').cerceve, /&start=42$/);
  a.equal(c('https://kotuframe.io/x').ad, 'kotuframe.io'); a.equal(c('https://evilyoutube.com/watch?v=dQw4w9WgXcQ').cerceve, undefined);
});
test('kötü niyetli adresler gömülmez', () => {
  for (const k of ['javascript:alert(1)', 'data:text/html,x', 'x', '', null, 'file:///etc/passwd']) a.equal(c(k), null);
  a.equal(c('https://drive.google.com.kotu.com/file/d/A/view').cerceve, undefined);
  a.equal(c('https://kotu.com/?https://www.figma.com/design/K/x').cerceve, undefined);
  a.equal(c('https://drive.google.com/open?id="><script>').cerceve, undefined);
  a.equal(c('https://evilyoutube.com.tr/watch?v=dQw4w9WgXcQ').cerceve, undefined);
});
test('toplu yapıştırma', () => {
  const [x, y, z] = topluCoz('05.12 reels Showroom turu https://drive.google.com/file/d/a/view\nYeni koleksiyon https://a.com/1.jpg https://a.com/2.jpg\n\n12.01.2027 | story | Fuar');
  a.deepEqual([x.baslik, x.tip, x.tarih.gun, x.linkler.length], ['Showroom turu', 'reel', 5, 1]); a.equal(y.linkler.length, 2); a.equal(y.baslik, 'Yeni koleksiyon'); a.deepEqual([z.baslik, z.tip, z.tarih.yil], ['Fuar', 'story', 2027]);
  a.equal(topluCoz('45.99 ölçü detayı')[0].tarih, null);
});

test('ekibin gerçek listeleri: tarih, saat, tür, başlık artığı', () => {
  const b = x => { const [y] = topluCoz(x); return [y.baslik, y.tip, y.tarih && `${y.tarih.yil || ''}-${y.tarih.ay}-${y.tarih.gun}`, y.saat]; };
  a.deepEqual(b('7 Ocak Perşembe reels Fırın'), ['Fırın', 'reel', '-1-7', null]);
  a.deepEqual(b('22 Oca - Mat yüzey - post'), ['Mat yüzey', 'post', '-1-22', null]);
  a.deepEqual(b('12.01.27 17:00 Yeni seri'), ['Yeni seri', null, '2027-1-12', '17:00']);
  a.deepEqual(b('2027-01-16 | story | Fuar'), ['Fuar', 'story', '2027-1-16', null]);
  a.deepEqual(b('18.1. Duyuru'), ['Duyuru', null, '-1-18', null]);
  a.deepEqual(b('Köşe detayı (25.01)'), ['Köşe detayı', null, '-1-25', null]);
  a.deepEqual(b('🎬 Reels: Showroom turu'), ['Showroom turu', 'reel', null, null]);
  a.deepEqual(b('- [ ] post | Malzeme detayları'), ['Malzeme detayları', 'post', null, null]);
  a.deepEqual(b('1) 05.01 **Otel lobisi**'), ['Otel lobisi', null, '-1-5', null]);
  a.deepEqual(b('05.01 Hikaye anlatan evler post'), ['Hikaye anlatan evler', 'post', '-1-5', null]);
  a.deepEqual(b('[12.12.2026 14:32] Ayşe: Derz nasıl kaybolur'), ['Derz nasıl kaybolur', null, null, null]);
  a.deepEqual(b('Masa 2.5 metre uzunluğunda'), ['Masa 2.5 metre uzunluğunda', null, null, null]);
  a.deepEqual(b('Pazar kahvaltısı'), ['Pazar kahvaltısı', null, null, null]);
});
test('alt satırdaki link öncekine bağlanır, ay başlığı içerik sayılmaz', () => {
  const l = topluCoz('OCAK İÇERİKLERİ\n05.01 Lobi\nhttps://a.com/1.jpg\ndrive.google.com/file/d/abc/view\n[Showroom](https://a.com/2.jpg)');
  a.deepEqual(l.map(x => [x.baslik, x.linkler.length]), [['Lobi', 2], ['Showroom', 1]]); a.equal(l[0].linkler[1], 'https://drive.google.com/file/d/abc/view');
});
test('yoklama: Vimeo’dan oran, kapak ve ad alınır; giriş sayfası kapalı sayılır', async () => {
  const asil = globalThis.fetch, dene = async (url, yanit) => { let u; globalThis.fetch = async x => { u = x; return yanit; }; try { return [await erisimDene(c(url)), u]; } finally { globalThis.fetch = asil; } };
  const j = v => new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json' } });
  const [v, u] = await dene('https://vimeo.com/1/abcdef12', j({ title: 'Atölye', width: 720, height: 1280, thumbnail_url: 'https://i.vimeocdn.com/a.jpg' })); a.deepEqual(v, { erisim: 'acik', baslik: 'Atölye', onKapak: 'https://i.vimeocdn.com/a.jpg', oran: '720/1280' }); a.match(u, /^https:\/\/vimeo\.com\/api\/oembed\.json/);
  a.equal((await dene('https://www.figma.com/design/K/A', j({ thumbnail_url: 'javascript:alert(1)' })))[0].onKapak, undefined); a.equal((await dene('https://drive.google.com/drive/folders/K', new Response(null, { status: 302, headers: { location: 'https://accounts.google.com/ServiceLogin' } })))[0].erisim, 'kapali');
  a.equal((await dene('https://f.io/x', null))[1], undefined, 'bilinmeyen kaynağa istek gitmez');
});
test('gömülen her kaynak güvenlik başlığındaki listede', async () => {
  const csp = (await w.fetch(new Request('https://h/'), { ASSETS: { fetch: async () => new Response('') } }, {})).headers.get('content-security-policy').match(/frame-src ([^;]+)/)[1].split(' ');
  for (const u of ['https://drive.google.com/file/d/A/view', 'https://drive.google.com/drive/folders/A', 'https://docs.google.com/document/d/A/edit', 'https://www.figma.com/proto/A/b', 'https://youtu.be/dQw4w9WgXcQ', 'https://vimeo.com/12', 'https://www.instagram.com/p/A/']) a.ok(csp.includes(new URL(c(u).cerceve).origin), u);
});
test('yoklama sonucu dosyaya yazılır; elle girilen kapağı ezmez, link değişince silinir, yarıda değişen linke yazılmaz', async () => {
  const depo = bellekDepo([{ tur: 'marka', id: 'a', marka: null, veri: { id: 'a', ad: 'A' } }]), kim = { rol: 'ekip', ad: 'E' }; let ara; const ek = { erisimDene: async () => { await ara?.(); return { erisim: 'acik', onKapak: 'https://i.vimeocdn.com/a.jpg', oran: '9/16' }; } };
  const cagir = (y, yol, g = {}) => istek(depo, kim, y, yol, g, ek), { teslimler: [t] } = await cagir('POST', 'teslim', { marka: 'a', url: 'https://vimeo.com/1', baslik: 'V', kapak: 'https://a.com/k.jpg', oran: 'x;}', onKapak: 'https://kotu.com' }); a.equal(t.oran, undefined); a.equal(t.onKapak, undefined);
  let y = await cagir('POST', `teslim/${t.id}/denetle`); a.deepEqual([y.erisim, y.onKapak, y.oran, y.kapak], ['acik', 'https://i.vimeocdn.com/a.jpg', '9/16', 'https://a.com/k.jpg']);
  y = await cagir('PUT', 'teslim/' + t.id, { url: 'https://vimeo.com/1', baslik: 'V2' }); a.equal(y.oran, '9/16'); y = await cagir('PUT', 'teslim/' + t.id, { url: 'https://vimeo.com/2' }); a.deepEqual([y.oran, y.onKapak], [null, null]);
  ara = () => { ara = null; return cagir('PUT', 'teslim/' + t.id, { url: 'https://vimeo.com/3' }); }; y = await cagir('POST', `teslim/${t.id}/denetle`); a.deepEqual([y.url, y.oran], ['https://vimeo.com/3', null]);
});
