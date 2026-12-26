import test from 'node:test'; import a from 'node:assert/strict';
import { baglantiCoz as c, topluCoz } from '../src/baglanti.js';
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
