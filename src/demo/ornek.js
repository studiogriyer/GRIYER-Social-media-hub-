// Demo verisi: markalar, kişiler ve içerikler uydurmadır. Görseller kodla çizilir.
import { ayKay } from '../arayuz/yardimci.js'; import { ornekRapor } from './ornek-rapor.js';
const P = [['#d8cfc2', '#a9583a', '#f3ede4', '#3c2b22'], ['#b9c4c1', '#2f4a48', '#eef0ea', '#d7a86e'], ['#e6ddcf', '#6f7d63', '#fbf8f1', '#33392c'], ['#c9ced4', '#4b5a6b', '#f2f3f4', '#c96f4a'], ['#ddc9b6', '#7e3f2c', '#f7efe6', '#22201d'], ['#cfd3c4', '#8c8f6a', '#f6f5ec', '#4a3a2c']];
const C = [
  ([a, b, c, d]) => `<rect width="400" height="500" fill="${a}"/><path d="M60 500V230a90 90 0 01180 0v270z" fill="${d}"/><path d="M95 500V240a70 70 0 01140 0v260z" fill="${b}"/><path d="M235 500l105-60V190l-105 40z" fill="${c}" opacity=".55"/><rect y="470" width="400" height="30" fill="${c}"/>`,
  ([a, b, c, d]) => `<rect width="400" height="500" fill="${c}"/>${Array.from({ length: 7 }, (_, i) => `<rect x="${i * 50}" y="${430 - i * 55}" width="${400 - i * 50}" height="${70 + i * 55}" fill="${i % 2 ? a : b}" opacity="${.55 + i * .06}"/>`).join('')}<circle cx="90" cy="110" r="46" fill="${d}"/>`,
  ([a, b, c, d]) => `<rect width="400" height="500" fill="${b}"/>${Array.from({ length: 20 }, (_, i) => `<g transform="translate(${(i % 4) * 100} ${Math.floor(i / 4) * 100})"><rect x="3" y="3" width="94" height="94" fill="${[a, c, a, d][(i * 7) % 4]}"/><path d="${i % 2 ? 'M3 97A94 94 0 0197 3V97z' : 'M97 97A94 94 0 003 3V97z'}" fill="${b}" opacity=".8"/></g>`).join('')}`,
  ([a, b, c, d]) => `<rect width="400" height="500" fill="${a}"/><rect y="360" width="400" height="140" fill="${b}"/><path d="M150 40h170v240H150z" fill="${c}"/><path d="M150 40h170L230 280h-80z" fill="#fff" opacity=".4"/><path d="M60 360l40-110h60l-24 110z" fill="${d}"/><ellipse cx="130" cy="250" rx="30" ry="7" fill="${c}"/><path d="M0 500l240-140h110L160 500z" fill="${c}" opacity=".28"/>`,
  ([a, b, c, d]) => `<rect width="400" height="500" fill="${d}"/><path d="M0 500V160L200 40l200 120v340z" fill="${a}"/><path d="M200 40l200 120v340H200z" fill="${b}"/>${[0, 1, 2].map(i => `<rect x="${40 + i * 48}" y="230" width="30" height="190" fill="${c}"/>`).join('')}<rect x="250" y="260" width="100" height="240" fill="${c}" opacity=".85"/>`,
  ([a, b, c, d]) => `<rect width="400" height="500" fill="${c}"/><path d="M140 400c-40-60-30-150 20-180V150h80v70c50 30 60 120 20 180z" fill="${b}"/><path d="M200 400c30-60 30-150 0-180V150h40v70c50 30 60 120 20 180z" fill="${d}" opacity=".35"/><rect y="400" width="400" height="100" fill="${a}"/><path d="M180 150c-30-60-60-60-80-90M210 150c0-70 20-90 60-110" stroke="${d}" stroke-width="6" fill="none"/>`];
export const cizim = n => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="1200" height="1500">${C[n % 6](P[(n * 5 + Math.floor(n / 6)) % 6])}</svg>`);

export function ornekVeri(bugun) {
  const K = [], ay = bugun.slice(0, 7), koy = (tur, v) => { K.push({ tur, id: v.id, marka: v.marka || null, veri: v }); return v; };
  const gun = n => { const d = new Date(bugun + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }, an = (n, s = '10:20') => gun(n) + 'T' + s + ':00.000Z';
  const marka = (id, ad, ek) => koy('marka', { id, ad, revizyonHakki: 2, olusturma: an(-200), ...ek });
  marka('nova', 'Nova Seramik', { hesap: 'novaseramik', kisi: 'Defne', aylikSayi: 8,
    teslimGunu: +gun(12).slice(8), teslimAy: 'onceki', donusGun: 3, yayinGun: [1, 3], yayinSaat: '16:30', muhatap: 'Ece, merhaba@example.com',
    sutunlar: [{ ad: 'Malzeme', hedef: 35, not: 'Doku, renk, üretim' }, { ad: 'Proje', hedef: 35, not: 'Tamamlanan mekânlar' }, { ad: 'Süreç', hedef: 20, not: 'Atölye ve ekip' }, { ad: 'Duyuru', hedef: 10, not: 'Fuar, lansman, özel gün' }] });
  marka('kiyi', 'Kıyı Mimarlık', { teslimGunu: +gun(6).slice(8), hesap: 'kiyimimarlik', kisi: 'Baran', aylikSayi: 8 });
  marka('lumen', 'Lumen Aydınlatma', { teslimBas: gun(0), teslimGunu: +gun(-3).slice(8), teslimAy: 'ayni', hesap: 'lumenaydinlatma', kisi: 'Ece', aylikSayi: 6 });
  for (const [m, ad, rol, g, n] of [['nova', 'Defne', 'onay', -1, 14], ['nova', 'Yönetim', 'izle', -9, 3], ['kiyi', 'Baran', 'onay', -4, 6], ['lumen', 'Ece', 'onay', null, 0]]) koy('baglanti', { id: m + '-' + rol, marka: m, ad, rol, anahtar: 'demo-' + m + '-' + rol, sonGiris: g == null ? null : an(g), gun: n });
  let no = 0;
  const isaret = (tur, metin) => ({ tur, surum: 1, guncel: an(-3), zaman: an(-1), kim: 'Defne', rol: 'musteri', notlar: metin ? [{ id: 'not1', kim: 'Can', sahip: 'nova-can', metin, zaman: an(-1, '09:40') }] : [] });
  const ic = (marka, id, g, tip, baslik, durum, sutun, metin, gorsel, ek = {}) => {
    const t = gun(g); koy('icerik', { id, marka, ay: t.slice(0, 7), tarih: t, saat: '16:30', tip, baslik, metin, durum, sutun, platform: sutun === 'Proje' ? ['Instagram', 'LinkedIn'] : ['Instagram'], olusturma: an(-20), guncel: an(-3), gonderim: durum === 'taslak' ? null : an(-3), ...ek });
    gorsel.forEach((n, k) => koy('teslim', { id: `${id}-d${k}`, marka, icerik: id, surum: ek.surumler?.[k] || 1, sira: k, url: tip === 'reel' ? 'https://vimeo.com/76979871' : `https://drive.google.com/file/d/ornek${++no}/view`, kapak: cizim(n), olusturma: an(-4) }));
    if (durum !== 'taslak') koy('olay', { id: id + '-o', marka, icerik: id, tur: 'gonderim', metin: '', kim: 'Eslem', rol: 'ekip', zaman: an(-3, '09:10') });
  };
  ic('nova', 'n1', 2, 'carousel', 'Toprak koleksiyonu: altı renk', 'onayda', 'Malzeme', 'Toprak koleksiyonunun altı rengi, altı ayrı ocaktan geliyor.\n\nSırlamadan önce her plaka üç hafta dinleniyor. Renk farkı bir kusur değil, toprağın imzası.\n\n#seramik #malzeme #mimari', [2, 8, 14, 20], { sorumlu: 'Eslem', metin2: 'Six colours of the Toprak collection come from six different quarries.', surumler: [1, 1, 1, 1] });
  ic('nova', 'n2', 4, 'reel', 'Atölyede bir gün', 'onayda', 'Süreç', 'Sabah 07.40, fırın açılıyor.\nBir plakanın çamurdan showroom’a uzanan yolu, 32 saniyede.', [3]);
  ic('nova', 'n3', 6, 'post', 'Avlulu ev, Urla', 'onayda', 'Proje', 'Avlu, bu evde en çok kullanılan oda.\n\nZeminde tek malzeme, içeride ve dışarıda aynı derzle devam ediyor.', [0], { kredi: 'Fotoğraf ve mimari kredi bilgisi buraya yazılır.' });
  ic('nova', 'n4', 9, 'carousel', 'Derz nasıl kaybolur?', 'onayda', 'Malzeme', 'Üç adımda, derzi görünmez kılan uygulama detayı. Kaydedin, şantiyede lazım olacak.', [1, 7, 13]);
  ic('nova', 'n5', 11, 'post', 'Yeni yıl mesajı', 'onayda', 'Duyuru', 'Yeni yılda da toprağın izinde.', [5], { sorumlu: 'Eslem', isaret: isaret('revizyon', 'Görsel güzel ama yeni koleksiyondan bir ürün görünsün. Metni de biraz kısaltabilir miyiz?') });
  ic('nova', 'n6', 1, 'post', 'Showroom’da sabah ışığı', 'onayda', 'Malzeme', 'Işık saat dokuzda bu duvara değiyor.', [9], { isaret: isaret('onay', '') });
  ic('nova', 'n7', 36, 'reel', 'Mimarla birlikte: 1. bölüm', 'taslak', 'Proje', 'Bir mimarla malzeme seçimi üzerine.', [4], { icNot: 'Altyazı bekleniyor.' });
  ic('nova', 'n8', 38, 'story', 'Fuar geri sayımı', 'taslak', 'Duyuru', '', []);
  const gecmis = [['Mat yüzeyin sırrı', 'Malzeme', 'post'], ['Otel lobisi, Bodrum', 'Proje', 'carousel'], ['Fırından çıkan ilk seri', 'Süreç', 'reel'], ['Köşe detayı', 'Malzeme', 'carousel'], ['Kütüphane, Eskişehir', 'Proje', 'post'], ['Renk numuneleri', 'Malzeme', 'post'], ['Restoran, Karaköy', 'Proje', 'reel'], ['El işçiliği', 'Süreç', 'post'], ['Merdiven, taş ve ışık', 'Proje', 'carousel']];
  gecmis.forEach(([b, s, t], k) => ic('nova', 'g' + k, -3 - k * 4, t, b, 'yayinda', s, b + '. Ayrıntılar kaydırınca.', [k + 6]));
  ic('kiyi', 'k1', 1, 'post', 'Taş evin yeni cephesi', 'revizyon', null, 'Eski duvar yerinde kaldı; yeni olan yalnız gölgesi.', [10], { gonderim: an(-5), karar: an(-2), kararSurum: 1, guncel: an(-1), sorumlu: 'Mert' });
  koy('olay', { id: 'k1-r', marka: 'kiyi', icerik: 'k1', tur: 'revizyon', surum: 1, metin: 'Cepheyi gün batımında gösterelim.', kim: 'Baran', rol: 'musteri', zaman: an(-2) });
  ic('kiyi', 'k2', 5, 'reel', 'Maketten yapıya', 'revizyon', null, 'İki yıl, tek plan.', [16], { gonderim: an(-5), karar: an(-2), kararSurum: 1, sorumlu: 'Mert' });
  koy('olay', { id: 'k2-r', marka: 'kiyi', icerik: 'k2', tur: 'revizyon', surum: 1, metin: 'İlk üç saniyede bina görünsün.', kim: 'Baran', rol: 'musteri', zaman: an(-2) });
  koy('donem', { id: 'kiyi:' + gun(1).slice(0, 7), marka: 'kiyi', ay: gun(1).slice(0, 7), revizyon: 1, turlar: [{ gonderim: an(-5), karar: an(-2), rev: true }] });
  ic('kiyi', 'k3', -2, 'post', 'Ofisten bir köşe', 'onayli', null, 'Çalışma masasından.', [11], { sorumlu: 'Mert' });
  ic('lumen', 'l1', 8, 'reel', 'Işığın sıcaklığı', 'taslak', null, '2700K ile 4000K arasında bir oda.', [15]);
  ic('lumen', 'l2', 3, 'post', 'Yeni yıl vitrini', 'taslak', null, '', [], { sorumlu: 'Eslem' });
  const dosya = (id, bolum, baslik, url, n, aciklama, g) => koy('teslim', { id, marka: 'nova', bolum, baslik, url, kapak: cizim(n), aciklama, olusturma: an(g) });
  dosya('d1', 'Sunum', 'Yıllık içerik planı sunumu', 'https://www.figma.com/design/ornekAnahtar/Plan?node-id=1-2', 12, '24 sayfa', -6); dosya('d2', 'Marka varlıkları', 'Logo ve renk paketi', 'https://drive.google.com/drive/folders/ornekKlasor', 17, 'SVG, PNG ve PDF', -40); dosya('d3', 'Çekim', 'Showroom çekimi, seçilenler', 'https://drive.google.com/drive/folders/ornekKlasor2', 9, '86 fotoğraf', -12); dosya('d4', 'Strateji', 'Rakip ve ton analizi', 'https://docs.google.com/presentation/d/ornekSunum/edit', 19, 'Google Slides', -30);
  const etk = (id, g, ad, ek = {}) => koy('etkinlik', { id, marka: 'nova', tarih: g == null ? null : gun(g), ad, ...ek });
  etk('e1', 6, 'Yılbaşı'); etk('e2', 18, 'Tasarım fuarı', { bitis: gun(21), yer: 'İstanbul' }); etk('e3', 25, 'Koleksiyon lansmanı', { yer: 'Showroom' }); etk('e4', null, 'Mimar buluşması', { belirsiz: 'Son çeyrek', yer: 'Ankara' }); etk('e5', null, 'Fabrika ziyareti', { belirsiz: 'Mart, gün belli değil' });
  for (const [n, gec, don, rev] of [[1, 2, 2, true], [2, 0, 3, true], [3, 4, 1, false]]) { const a = ayKay(gun(4).slice(0, 7), -n), t = `${ayKay(a, -1)}-${String(Math.min(28, +gun(12).slice(8) + gec)).padStart(2, '0')}`, g = m => new Date(Date.parse(t) + m * 864e5).toISOString().slice(0, 10) + 'T10:20:00.000Z'; koy('donem', { id: 'nova:' + a, marka: 'nova', ay: a, revizyon: rev ? 1 : 0, turlar: rev ? [{ gonderim: g(0), karar: g(don), rev: true }, { gonderim: g(don + 3), karar: g(don + 4), rev: false }] : [{ gonderim: g(0), karar: g(don), rev: false }] }); }
  const bul = (id, g, tur, ad, karar, ek = {}) => koy('bulusma', { id, marka: 'nova', tur, ad, tarih: gun(g), karar, ...ek });
  bul('b1', -78, 'workshop', 'Marka yönü atölyesi', 'Önce mimara konuşuyoruz, ev sahibi ikinci sırada\nÜrün değil, malzemenin hikâyesi öne çıkıyor'); bul('b2', -64, 'sunum', 'İlk altı ayın yönü', 'Ayda bir proje filmi\nHer pakette en az bir atölye içeriği\nAlıntı kartı kullanmıyoruz', { url: 'https://www.figma.com/design/ornekAnahtar/Yon?node-id=3-4' }); bul('b4', 6, 'cekim', 'Atölye, yeni koleksiyon', '', { saat: '09:30' }); bul('b3', 9, 'toplanti', 'İki aylık hizalama', '', { saat: '11:00' });
  const pay = gun(4).slice(0, 7); koy('donem', { id: 'nova:' + pay, marka: 'nova', ay: pay, teslim: gun(-4), sonuc: null, yon: 'Lansmana kadar yalnız malzeme: doku, renk, el. Ürün adı yok.', odak: 'Lansmandan önce malzemeyi tanıtıyoruz: renk, doku ve üretim. Ürün adı ayın son haftasına kadar geçmiyor.', turlar: [{ gonderim: an(-3) }] });
  koy('donem', { id: 'nova:' + ayKay(pay, 1), marka: 'nova', ay: ayKay(pay, 1), odak: 'Toprak koleksiyonu lansmanı ayın ikinci haftası.\nTasarım fuarı için geri sayım.', yon: 'Geçen ayın en iyi işi atölye videosuydu; bir tane daha. Lansmanda ürün adı ilk karede.' });
  ornekRapor(K, bugun);
  return K;
}
