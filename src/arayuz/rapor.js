// Aylık rapor ekranı: solda liste, veri kaynağı ve düzenleme; sağda slaytlar. Aynı slaytlar tam ekranda sunulur ve PDF'e basılır.
import { slaytGir, slaytlariIzle } from './hareket.js';
import { html, ham, bildir, geriYeri, pencere, kopyala, tarih, kisaTarih, ayAdi, ayKay, AYLAR, TIP } from './yardimci.js';
import { bolum, geri, kapali } from './ekranlar.js';
import { baglantiCoz } from '../baglanti.js';
import { HESAP, ICERIK, KAYNAK, PARA, REKLAM, istanbul } from '../rapor/sema.js';
import { MOTOR, ayaDogru, uygula, degistiMi, kisaOzet, konusmaNotlari, metrikAdi, sayi, kisa, para, yuzde } from '../rapor/analiz.js';
import { ALANLAR, baytCoz, eslemeBul, gunlukOku, icerikOku, sade, sayiCoz, tabloCoz } from '../rapor/csv.js';

for (const b of ['Ay ay sayılar', 'Bütün gönderiler', 'Önerileri plana ekle', 'Gelen sayılar', 'Eklenebilir slaytlar', 'Diğer']) kapali.add(b);
const SLAYT = { kapak: 'Kapak', ozet: 'Ayın özeti', egilim: 'Eğilim', format: 'İçerik türleri', sutun: 'İçerik sütunları', kitle: 'Takipçiler', tepki: 'Tepkiler', saklanan: 'En çok saklananlar', iyiler: 'Öne çıkanlar', gun: 'Yayın günü', takip: 'Geçen ayın önerileri', ogrendik: 'Ne öğrendik', kapsam: 'Bu ay yayımlananlar', secim: 'Stüdyonun seçimi', yol: 'Görmekten harekete', kaynak: 'Kim gördü', gonderiler: 'Gönderi gönderi', reklam: 'Reklam', gelecek: 'Gelecek ay' };
/** Kartta sayının ne anlattığı. */
const ACIK = { erisim: 'Sizi en az bir kez gören hesap sayısı', goruntulenme: 'Toplam görülme; aynı kişi yeniden sayılır', etkilesim: 'Beğeni, yorum, kaydetme ve paylaşım', takipci: 'Ay sonundaki takipçi sayısı', medErisim: 'Ayın tipik içeriğine ulaşan hesap sayısı', kaydetme: 'İçeriği sonra bakmak için saklayanlar', paylasim: 'İçeriği başkasına gönderenler' };
const PAY = ['disGor', 'gorGonderi', 'gorReel', 'gorHikaye'];
const ORTA = 'Değerler tipik içeriğindir: sıralamada tam ortada kalan. Çok yayılan tek bir içerik bunu değiştirmez.';
/** Sayı yanındaki sözcükten, ok iki yanındaki sayıdan kopmaz; son sözcük tek başına satıra düşmez. */
const tut = t => String(t ?? '').replace(/ → /g, '\u00a0→\u00a0').replace(/(^|[\s(])([%\d][\d.,]*) (?=\p{L})/gu, '$1$2\u00a0').replace(/(bu|geçen|gelecek) ay (?=[%\d])/gi, '$1\u00a0ay\u00a0').replace(/^(.{18,}\s\S{1,10}) (\S{1,10})$/s, '$1\u00a0$2');
const kisaAy = ay => AYLAR[+ay.slice(5) - 1].slice(0, 3);
const git = (s, ...p) => '#' + (s.ekip ? [s.marka.id, ...p] : p).join('.');

/* ---- grafikler: tek vurgu siyah, gerisi gri; değer yazıyla da okunur ---- */
/** Oran çubuğu. Yüzdeyle çizildiği için her genişlikte doğrudur. */
const cubuk = (o, { hedef, soluk } = {}) => html`<svg class="rp-cubuk ${soluk ? 'soluk' : ''}" aria-hidden="true"><rect class="ray" width="100%" height="100%" rx="4"/>${o > 0 ? html`<rect class="dolu" width="${Math.max(1, Math.min(100, o * 100)).toFixed(1)}%" height="100%" rx="4"/>` : ''}${hedef != null ? html`<rect class="hedef" x="${Math.min(99.4, hedef * 100).toFixed(1)}%" width="3" height="100%"/>` : ''}</svg>`;
/** Aylık sütun ya da çizgi. Verisi olmayan ay boşluk kalır; çizgi o ayda kopar. Çizginin ölçeği en az %8 açıktır: birkaç kişilik oynama uçurum gibi görünmez. */
function egilimSvg(sr, G, Y, sinif) {
  const N = sr.noktalar, V = N.map(x => x.d).filter(x => x != null), tepeD = Math.max(...V), dip = Math.min(...V), bosluk = sr.cizgi ? Math.max(0, tepeD * .08 - (tepeD - dip)) / 2 : 0, ust = tepeD + bosluk, alt = sr.cizgi ? dip - bosluk : 0, pay = 32, tab = 30, h = Y - pay - tab, en = G / N.length;
  const x = n => en * n + en / 2, y = d => pay + h - (ust === alt ? h / 2 : (d - alt) / (ust - alt) * h * (sr.cizgi ? .8 : 1) + (sr.cizgi ? h * .1 : 0)), son = N.length - 1, tepe = N.findIndex(p => p.d === tepeD);
  // Sık aylarda yalnız son, en yüksek ve ilk değer yazılır; komşu etiketler çakışmasın diye tepe sona bitişikse yalnız son yazılır.
  const yaz = n => N[n].d != null && (en > 72 || n === son || (n === tepe && son - n > 1) || (n === 0 && tepe > 1)), kol = Math.min(en - 10, en * .9);
  const cap = n => n === son && en < 72 ? 'end' : n === 0 && en < 72 ? 'start' : 'middle', cx = n => n === son && en < 72 ? G : n === 0 && en < 72 ? 0 : x(n);
  const isaret = sr.cizgi
    ? html`<path d="${N.map((p, n) => p.d == null ? '' : `${n && N[n - 1].d != null ? 'L' : 'M'}${x(n).toFixed(1)} ${y(p.d).toFixed(1)}`).join('')}" class="cizgi"/>${N.map((p, n) => p.d == null ? '' : html`<circle cx="${x(n)}" cy="${y(p.d)}" r="${n === son ? 5 : 3.5}" class="${n === son ? 'rp-nokta son' : 'rp-nokta'}"/>`)}`
    : N.map((p, n) => p.d == null ? '' : html`<path d="M${x(n) - kol / 2} ${pay + h}V${Math.min(pay + h - 1, y(p.d))}h${kol}V${pay + h}z" class="${n === son ? 'sutun son' : 'sutun'} ${p.kismi ? 'kismi' : ''}"/>`);
  return html`<svg class="rp-egri ${sinif}" viewBox="0 0 ${G} ${Y}" role="img" aria-label="${sr.etiket}: ${N.map(p => `${ayAdi(p.ay)} ${p.d == null ? 'veri yok' : sayi(p.d)}`).join(', ')}"><line x1="0" x2="${G}" y1="${pay + h}" y2="${pay + h}" class="taban"/>${isaret}
    ${N.map((p, n) => html`<g><title>${ayAdi(p.ay)}: ${p.d == null ? 'veri yok' : sayi(p.d)}</title><rect x="${en * n}" width="${en}" height="${Y}" fill="transparent"/>${yaz(n) ? html`<text x="${cx(n)}" y="${y(p.d) - (sr.cizgi ? 13 : 10)}" text-anchor="${cap(n)}" class="deg">${kisa(p.d)}</text>` : ''}${en > 46 || (son - n) % 2 === 0 ? html`<text x="${x(n)}" y="${Y - 8}" text-anchor="middle" class="${n === son ? 'ay son' : 'ay'}">${kisaAy(p.ay)}</text>` : ''}${p.d == null ? html`<text x="${x(n)}" y="${pay + h - 8}" text-anchor="middle" class="ay">–</text>` : ''}</g>`)}</svg>`;
}
const egri = (sr, yarim) => html`<figure class="rp-grafik"><figcaption>${sr.etiket}, aylara göre</figcaption>${egilimSvg(sr, 640, yarim ? 200 : 380, 'genis')}${egilimSvg(sr, 330, yarim ? 130 : 200, 'dar')}</figure>`;

/* ---- slaytlar ---- */
const fark = (o, ay) => o == null ? '' : html`<span class="rp-fark">${o === 0 ? 'değişmedi' : `${o > 0 ? '↑' : '↓'} ${yuzde(Math.abs(o))}`}<i>${ayaDogru(ayKay(ay, -1))} göre</i></span>`;
const kanit = t => t ? html`<p class="rp-kanit">${tut(t)}</p>` : '';
/** Başlığın dayanağı; aynı sayı slaytta zaten yanında duruyorsa ikinci kez yazılmaz. */
function dayanagi(s, c, resimli) {
  const t = c?.dayanak || '';
  if (s.id === 'ozet') { const N = [...t.matchAll(/önceki ay ([\d.]*\d)/g)].map(x => x[1]); return N.length && N.every(n => s.sayilar.some(x => x.degisim != null && sayi(x.onceki) === n)) ? '' : t; }
  if (s.id === 'iyiler' && !resimli) return t.replace(/^[\d.]+ [^;]+(; |$)/, '').replace(/^./, x => x.toLocaleUpperCase('tr'));
  return t;
}
const kartlar = (L, sinif = '') => L.length ? html`<ul class="rp-notlar ${sinif}">${L.map(c => html`<li><b>${tut(c.metin)}</b>${c.dayanak ? html`<small>${tut(c.dayanak)}</small>` : ''}</li>`)}</ul>` : '';
const yorum = s => s.yorum ? html`<p class="rp-yorum">${s.yorum}</p>` : '';
/** Görselin adresi; büyük yerde kaynağın büyük hâli. Yoksa null. */
const adres = (i, G, buyuk) => { if (!i?.g) return null; if (i.g.gid) return G?.[i.g.gid] || null; const c = baglantiCoz(i.g.url); return i.g.kapak || (buyuk && c?.gorsel) || c?.kucuk || null; };
const gorselKutu = (i, G, buyuk) => { const a = adres(i, G, buyuk); return html`<span class="kucuk"><b>${TIP[i.tip]}</b>${a ? html`<img src="${a}" alt="${buyuk ? i.baslik : ''}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</span>`; };
/** 4:5 karoların verilen alana en büyük sığdığı sütun sayısı ve karo eni (slayt eninin yüzdesi). */
function izgaraOlcu(n, G = 55, Y = 44, a = .9) { let en = [1, 0]; for (let c = 1; c <= Math.min(n, 8); c++) { const s = Math.ceil(n / c), w = Math.min((G - (c - 1) * a) / c, (Y - (s - 1) * a) / s * .8); if (w > en[1]) en = [c, w]; } return en; }
/** Geniş ızgara: iki sıra; boşluk kalıyorsa bir iki iş iki kat büyür. Tek sıra daha dolu duruyorsa tek sıra. [sütun, en, büyük sayısı, sıra] */
function mozaik(n, G = 92.8, Y = 38, a = .9) {
  let en = [n, 0, 0, 1], puan = 0; for (const s of [1, 2]) for (let b = 0; b <= (s === 2 ? Math.min(2, n - 1) : 0); b++) { const c = Math.ceil((n + 3 * b) / s); if (b && (n + 3 * b) % 2) continue; const w = Math.min((G - (c - 1) * a) / c, (Y - (s - 1) * a) / s * .8), p = (n + 3 * b) * w * w * (c * w + (c - 1) * a) / G; if (p > puan) { puan = p; en = [c, w, b, s]; } } return en; }
const kunye = i => [TIP[i.tip], kisaTarih(i.tarih), i.kp != null && `kaydetme ve paylaşma ${yuzde(i.kp)}`].filter(Boolean).join(' · ');

function grupTablosu(s) {
  const enb = Math.max(...s.satirlar.map(r => r.medyan || 0), 1), kp = s.satirlar.some(r => r.kp != null), alt = r => [r.n ? `${r.n} içerik` : 'içerik yok', r.az && r.n && 'örnek az', r.pay != null && r.hedef && `pay ${yuzde(r.pay)}, hedef ${yuzde(r.hedef)}`].filter(Boolean).join(' · ');
  return html`<div class="rp-tablo ${kp ? 'uc' : ''}"><p class="rp-tablo-ad"><span></span>${kp ? html`<span>Kaydetme ve<br>paylaşma oranı</span>` : ''}<span>İçerik başına<br>${s.olcu.toLocaleLowerCase('tr')}</span></p>${s.satirlar.map(r => html`<div class="rp-sira ${r.az ? 'az' : ''}"><span class="ad">${r.ad}<small>${alt(r)}</small></span>${kp ? html`<b class="ikincil">${r.kp == null ? '–' : yuzde(r.kp)}</b>` : ''}<b>${r.medyan == null ? '–' : sayi(r.medyan)}</b>${cubuk((r.medyan || 0) / enb, { soluk: r.az })}</div>`)}</div><p class="rp-dip">${ORTA}${kp ? ' Oran, erişime göredir.' : ''}</p>`;
}
const oneriYeri = c => { const P = c.plan || []; return P.length ? html`<em><span>${P.length > 1 ? `${P.length} içerik` : TIP[P[0].tip]}</span>${P[0].tarih ? html` <span>${kisaTarih(P[0].tarih)}${P.length > 1 ? ' ve sonrası' : ''}</span>` : ''}</em>` : ''; };
const DURUMU = { yapildi: 'Uygulandı', kismen: 'Kısmen', bekliyor: 'Planda', yapilmadi: 'Uygulanmadı' };
const GOVDE = {
  ozet: s => html`<div class="rp-sayilar">${s.sayilar.map((x, n) => html`<div class="${(s.one ? x.ad === s.one : !n) ? 'kara' : ''}"><span>${x.etiket}</span><strong>${kisa(x.d)}</strong>${fark(x.degisim, s.ay)}${x.degisim != null && x.onceki != null ? html`<small class="once">${AYLAR[+ayKay(s.ay, -1).slice(5) - 1]}: ${sayi(x.onceki)}</small>` : ''}<small class="acik">${/^[\d.]+ sayısı$/.test(x.not || '') ? x.not.replace(' sayısı', ' tarihinde okundu') : html`${ACIK[x.ad] || ''}${x.not ? html`<br>${x.not}` : ''}`}</small></div>`)}</div>${kartlar(s.alt, 'satirda')}${s.not ? html`<p class="rp-dip">${s.not}</p>` : ''}`,
  egilim: s => html`<div class="rp-grafikler">${s.seriler.map(x => egri(x, s.seriler.length > 1))}</div>`,
  format: grupTablosu, sutun: s => html`${grupTablosu(s)}${s.not ? html`<p class="rp-dip">${s.not}</p>` : ''}`,
  gun: s => html`${grupTablosu(s)}<p class="rp-dip">${s.not}</p>`,
  kitle: s => html`<div class="rp-cift">${[['Yaş', s.yas], ['Şehir', s.sehir]].filter(x => x[1].length).map(([ad, l]) => { const e = Math.max(...l.map(x => x.d)); return html`<div class="rp-tablo"><p class="rp-tablo-ad">${ad}</p>${l.map(x => html`<div class="rp-sira"><span class="ad">${x.ad}</span><b>${ad === 'Yaş' ? yuzde(x.pay) : sayi(x.d)}</b>${cubuk(x.d / e)}</div>`)}</div>`; })}</div>`,
  iyiler: (s, G) => { const L = s.icerikler.slice(1), var_ = L.some(i => adres(i, G)); return html`<ol class="rp-iyiler n${L.length} ${var_ ? '' : 'yazili'}">${L.map(i => { const g = html`${var_ ? gorselKutu(i, G, true) : ''}<span class="yazi"><b>${i.baslik}</b><strong>${sayi(i.m[s.olcu])}<i>${s.olcuAd.toLocaleLowerCase('tr')}</i></strong><small>${TIP[i.tip]} · ${kisaTarih(i.tarih)}</small></span>`; return html`<li>${i.url ? html`<a href="${i.url}" target="_blank" rel="noopener">${g}</a>` : g}</li>`; })}</ol>${s.zayif ? html`<p class="rp-dip">En az karşılık alan: <b>${s.zayif.baslik}</b>, ${sayi(s.zayif.m[s.olcu])} ${s.olcuAd.toLocaleLowerCase('tr')}.</p>` : ''}`; },
  ogrendik: (s, G) => html`${s.alt.length ? html`<ul class="rp-notlar izgara n${Math.min(4, s.alt.length)}">${s.alt.map(c => { const i = c.ic && c.ic !== s.cumleler[0]?.ic && s.icerikler?.find(x => x.id === c.ic); return html`<li>${i && adres(i, G) ? gorselKutu(i, G) : ''}<b>${tut(c.metin)}</b><small>${tut(c.dayanak)}</small></li>`; })}</ul>` : ''}${s.cumleler.some(c => /^ogren\.(kp|kayit)$/.test(c.id)) ? html`<p class="rp-dip">Kaydetme ve paylaşma: içeriği yeniden bakmak için saklayanlar ve başkasına gönderenler.</p>` : ''}`,
  takip: s => html`<ul class="rp-takip">${s.satirlar.map(x => html`<li><span class="rp-durum ${x.durum}">${DURUMU[x.durum]}</span><b>${tut(x.metin)}</b><small>${tut(x.sonuc)}</small></li>`)}</ul>`,
  kapsam: (s, G) => { const L = (s.icerikler || []).filter(i => adres(i, G)); if (L.length) { const [c, w] = izgaraOlcu(L.length); return html`<div class="rp-ay" style="--c:${c};--w:${w.toFixed(2)}">${L.map(i => gorselKutu(i, G, w > 14))}</div>${s.dahasi ? html`<p class="rp-dip saga">ve ${s.dahasi} içerik daha</p>` : ''}`; }
    return s.satirlar.length ? html`<div class="rp-kapsam"><div class="kara"><strong>${s.yayin}</strong><span>${s.hedef ? `/ ${s.hedef} içerik` : 'içerik'}</span></div><div class="rp-tablo">${s.satirlar.map(r => html`<div class="rp-sira"><span class="ad">${r.ad}</span><b>${r.yayin}${r.hedef ? ` / ${r.hedef}` : ''}</b>${cubuk(r.hedef ? r.yayin / r.hedef : 1)}</div>`)}</div></div>` : ''; },
  gelecek: s => html`<div class="rp-gelecek">${s.hepsi.length ? html`<ol class="rp-adimlar">${s.hepsi.map((c, n) => html`<li><i>${n + 1}</i><span><b>${tut(c.metin)}</b><small>${tut(c.dayanak)}</small></span>${oneriYeri(c)}</li>`)}</ol>` : ''}${s.odak || s.takvim.length ? html`<div class="rp-takvim">${s.odak ? html`<div><span>Ayın odağı</span><p>${s.odak}</p></div>` : ''}${s.takvim.length ? html`<div><span>Takvimde</span>${s.takvim.map(t => html`<p><b>${t.ad}</b> ${kisaTarih(t.tarih)}${t.bitis ? ' – ' + kisaTarih(t.bitis) : ''}${t.yer ? ', ' + t.yer : ''}</p>`)}</div>` : ''}</div>` : ''}</div>`
};
/* Yeni düzen (y: 2): görsel önde, slayt başına bir söz. Eski yayın kopyaları yukarıdaki düzenle açılmaya devam eder. */
const DE = ['Ocakta', 'Şubatta', 'Martta', 'Nisanda', 'Mayısta', 'Haziranda', 'Temmuzda', 'Ağustosta', 'Eylülde', 'Ekimde', 'Kasımda', 'Aralıkta'];
/** Sunum etiketi: çizginin üstünde, küçük ve parantezli. */
const et = x => x ? html`<p class="rp-et">↓ (${x})</p>` : '';
/** İki çizginin arasını dolduran blok; ray yoktur, değer ucunda yazar. */
const blok = o => html`<i class="blok" style="--o:${Math.max(0, Math.min(1, o || 0)).toFixed(4)}"></i>`;
const oranYaz = o => o > 0 && o < .001 ? '%0,1’den az' : o < .01 ? '%' + (o * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : yuzde(o);
const isKarti = (i, G, ust, alt) => html`<figure class="rp-is">${et(ust)}${gorselKutu(i, G, true)}<figcaption>${alt}</figcaption></figure>`;
const YENI = {
  ozet: s => { const dip = [s.cumleler.find(c => c.id === 'ozet.hedef')?.metin, s.not].filter(Boolean).join(' · '), kiyasli = s.uc.some(x => x.o != null || x.fark != null);
    return html`<ul class="rp-uc">${s.uc.map(x => html`<li>${et(x.soz)}<strong>${kisa(x.d)}</strong>${x.o != null ? html`<b class="${x.o > 0 ? 'arti' : ''}">${Math.abs(x.o) < .005 ? 'değişmedi' : `${x.o > 0 ? '↑' : '↓'} ${yuzde(Math.abs(x.o))}`}</b>` : x.fark != null ? html`<b class="${x.fark > 0 ? 'arti' : ''}">${x.fark === 0 ? 'değişmedi' : `${x.fark > 0 ? '+' : '−'}${sayi(Math.abs(x.fark))}`}</b>` : ''}${x.not ? html`<small>${x.not}</small>` : ''}</li>`)}</ul>${s.egri ? html`<div class="rp-tek">${egilimSvg(s.egri, 1000, 230, 'genis')}${egilimSvg(s.egri, 330, 180, 'dar')}</div>` : ''}${kiyasli || dip ? html`<p class="rp-dip">${[kiyasli && `Değişim ${ayaDogru(ayKay(s.ay, -1))} göre`, s.egri && `Grafik: aylık ${s.egri.etiket.toLocaleLowerCase('tr')}`, dip].filter(Boolean).join(' · ')}</p>` : ''}`; },
  kapsam: (s, G) => { const L = (s.icerikler || []).filter(i => adres(i, G)); if (!L.length) return GOVDE.kapsam(s, G); const [c, w, b, n] = mozaik(L.length, 96.8), B = new Set([...(s.once || []), ...L.map(i => i.id)].filter(id => L.some(i => i.id === id)).filter((x, k, l) => l.indexOf(x) === k).slice(0, b)); return html`<div class="rp-ay rp-mozaik" style="--c:${c};--w:${w.toFixed(2)};--n:${n}">${L.map(i => html`<span class="${B.has(i.id) ? 'iri' : ''}">${gorselKutu(i, G, w > 14 || B.has(i.id))}</span>`)}</div>`; },
  kitle: s => { const e = Math.max(...s.yas.map(x => x.pay), .01), m = Math.max(...s.sehir.map(x => x.d), 1); return html`<div class="rp-kaynak ${s.yas.length && s.sehir.length ? '' : 'tekli'}">${s.yas.length ? html`<div class="rp-yas">${et('yaş')}<div>${s.yas.map(x => html`<div class="${x.pay === e ? 'tepe' : ''}"><b>${x.pay < .01 ? '%1’den az' : yuzde(x.pay)}</b><i style="--o:${(x.pay / e).toFixed(4)}"></i><span>${x.ad.replace('-', '–')}</span></div>`)}</div></div>` : ''}${s.sehir.length ? html`<div class="rp-pay">${et('takipçi, şehre göre')}${s.sehir.map(x => html`<div><b>${x.ad}</b><div>${blok(x.d / m)}</div><strong>${sayi(x.d)}</strong></div>`)}</div>` : ''}</div>${s.okundu ? html`<p class="rp-dip">Takipçilerin ${tarih(s.okundu)} günkü dağılımı.</p>` : ''}`; },
  tepki: s => html`<div class="rp-tepki"><div class="bant" aria-hidden="true">${s.tepkiler.map(x => html`<i class="${x.k}" style="flex:${x.pay}"></i>`)}</div><ul class="rp-uc n4">${s.tepkiler.map(x => html`<li class="${x.k}">${et(x.ad)}<strong>${kisa(x.d)}</strong><b>${yuzde(x.pay)}</b></li>`)}</ul></div><p class="rp-dip">Bu ay gelen ${sayi(s.toplam)} tepkinin dağılımı.</p>`,
  saklanan: (s, G) => { const e = Math.max(...s.satirlar.map(x => x.oran), 1e-6), I = new Map(s.icerikler.map(i => [i.id, i])), var_ = s.icerikler.some(i => adres(i, G)); return html`<ol class="rp-sakla ${var_ ? '' : 'yazili'}">${s.satirlar.map(x => { const i = I.get(x.id); return html`<li>${var_ ? gorselKutu(i, G) : ''}<span><b>${i.baslik}</b><small>${TIP[i.tip]}, ${kisaTarih(i.tarih)}</small></span><div>${blok(x.oran / e)}<strong>${oranYaz(x.oran)}<small>${sayi(x.d)} kez</small></strong></div></li>`; })}</ol><p class="rp-dip">Oran: kaydetme ve paylaşma sayısının, gönderiyi gören hesap sayısına bölümü.${s.dahasi ? ` En yüksek ${s.satirlar.length} gönderi gösteriliyor.` : ''}</p>`; },
  yol: s => html`<div class="rp-yol">${s.adimlar.map((x, n) => html`<div><span>${x.soz}</span><strong>${kisa(x.d)}</strong><div>${blok(n ? x.oran : 1)}${n ? html`<b>${oranYaz(x.oran)}${x.once != null ? html`<small>${kisaAy(ayKay(s.ay, -1))} ${yuzde(x.once)}</small>` : ''}</b>` : ''}</div></div>`)}</div><p class="rp-dip">${[s.cumleler[0]?.dayanak, s.siklik && `Bir hesap içeriklerinizi ay içinde ortalama ${s.siklik.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} kez gördü.`, 'Yüzdeler, içerikleri gören hesaplara göredir.'].filter(Boolean).join(' ')}</p>`,
  kaynak: s => { const k = s.kim, e = Math.max(...s.turler.map(x => x.pay), .01), K = k && [['Takip etmeyenler', k.dis, k.once], ['Takipçiler', 1 - k.dis]]; return html`<div class="rp-kaynak ${k && s.turler.length ? '' : 'tekli'}">${k ? html`<div class="rp-kim ${Math.min(k.dis, 1 - k.dis) < .1 ? 'yatik' : ''}">${et('kim gördü')}<div class="serit" aria-hidden="true">${K.map(([ad, o]) => html`<i style="flex:${o}"><span>${ad}</span></i>`)}</div><dl>${K.map(([ad, o, once]) => html`<div><dt>${ad}</dt><dd>${yuzde(o)}${once != null ? html`<small>${kisaAy(ayKay(s.ay, -1))} ${yuzde(once)}</small>` : ''}</dd></div>`)}</dl></div>` : ''}${s.turler.length ? html`<div class="rp-pay">${et('görüntülenme, içerik türüne göre')}${s.turler.map(x => html`<div><b>${x.ad}</b><div>${blok(x.pay / e)}</div><strong>${yuzde(x.pay)}</strong></div>`)}</div>` : ''}</div>`; },
  gonderiler: (s, G) => { const e = Math.max(...s.satirlar.map(x => x.d || 0), 1), n = s.satirlar.length, bos = s.satirlar.some(x => x.d == null), I = new Map(s.icerikler.map(i => [i.id, i])), var_ = s.icerikler.some(i => adres(i, G)); return html`<ol class="rp-gonderi ${n > 8 ? 'cok' : n < 5 ? 'az' : ''} ${var_ ? '' : 'yazili'}" style="--n:${n};--k:${n < 5 ? 23.1 : n <= 6 ? 15 : 13}">${s.satirlar.map(x => { const i = I.get(x.id); return html`<li class="${x.d === e ? 'tepe' : ''}"><div class="kol"><b>${x.d == null ? '–' : kisa(x.d)}</b><i style="--o:${((x.d || 0) / e).toFixed(4)}"></i></div>${var_ ? gorselKutu(i, G) : ''}<div class="bilgi">${var_ ? '' : html`<b>${i.baslik}</b>`}<span>${kisaTarih(i.tarih)}</span>${x.etk != null ? html`<small>${sayi(x.etk)} etkileşim</small>` : ''}</div></li>`; })}</ol><p class="rp-dip">${[`Sütunlar: ${s.olcuAd.toLocaleLowerCase('tr')}. Tipik gönderi, tam ortada kalan: ${sayi(s.med)}.`, bos && 'Çizgi olanlarda sayı alınamadı.', s.dahasi && `En yüksek ${n} gönderi gösteriliyor.`].filter(Boolean).join(' ')}</p>`; },
  reklam: s => { const tar = `${kisaTarih(s.bas)}${s.bit && s.bit !== s.bas ? ' – ' + kisaTarih(s.bit) : ''}`, o = s.okuma, e = o && Math.max(...o.noktalar.map(x => x.d), 1); return html`<ul class="rp-uc rp-donus n${s.sonuclar.length}">${s.sonuclar.map(x => html`<li>${et(x.soz)}<strong>${kisa(x.d)}</strong><b>${para(x.birim, s.para)}<i>${x.ad}</i>${x.once != null ? html`<i>geçen ay ${para(x.once, s.para)}</i>` : ''}</b></li>`)}</ul>${o ? html`<figure class="rp-okuma"><figcaption class="rp-et">↓ (${o.ad.toLocaleLowerCase('tr')}, reklam başından beri)</figcaption><div>${o.noktalar.slice(-10).map((x, n, L) => html`<div class="${n === L.length - 1 ? 'son' : ''}"><b>${sayi(x.d)}</b><i style="--o:${(x.d / e).toFixed(4)}"></i><span>${kisaTarih(x.tarih)}</span></div>`)}</div></figure>` : ''}${s.satirlar.length ? html`<div class="rp-reklamlar">${et('reklam başına')}${s.satirlar.map(r => html`<div><b>${r.ad}</b><span>${kisaTarih(r.bas)}${r.bit ? ' – ' + kisaTarih(r.bit) : ''}</span><span>${para(r.harcama, s.para)}</span><span>${r.k ? `${sayi(r.d)} ${r.soz}` : ''}</span><strong>${r.k ? html`${para(r.birim, s.para)}<i>${r.birimAd}</i>` : ''}</strong></div>`)}</div>` : ''}<p class="rp-dip">${[`Reklam ${tar} arasında yayındaydı.`, s.butce && `Bütçe ${para(s.butce, s.para)}.`, s.dahasi && `${s.dahasi} reklamdan en çok harcanan ${s.satirlar.length} tanesi listeleniyor.`, 'Bu sonuçlar organik sayılarla toplanmaz.'].filter(Boolean).join(' ')}</p>`; },
  secim: (s, G) => html`<div class="rp-isler n${s.icerikler.length}">${s.icerikler.map(i => isKarti(i, G, TIP[i.tip], html`<b>${i.baslik}</b>${i.neden ? html`<span>${i.neden}</span>` : ''}`))}</div>`,
  iyiler: (s, G) => html`<div class="rp-isler n${s.uc.length}">${s.uc.map(x => { const i = s.icerikler.find(y => y.id === x.id), n = x.neler[0]; return isKarti(i, G, x.neler.map(y => y.ad).filter(Boolean).map((t, k) => k ? t.replace(/^En/, 'en') : t).join(', ') || TIP[i.tip], html`<strong>${sayi(n.d)}<i>${n.soz}</i></strong><b>${i.url ? html`<a href="${i.url}" target="_blank" rel="noopener">${i.baslik}</a>` : i.baslik}</b>`); })}</div>`,
  gelecek: (s, G) => { const L = (s.icerikler || []).filter(i => adres(i, G)); return html`<div class="rp-sirada ${!L.length ? 'yalin' : s.odak || s.hepsi.length || s.takvim.length ? '' : 'yalniz'}"><div>${s.odak ? html`<p class="rp-odak">${s.odak}</p>` : ''}${s.hepsi.length ? html`<ol>${s.hepsi.map((c, n) => html`<li><i>${n + 1}</i><b>${tut(soz(c))}</b></li>`)}</ol>` : ''}${s.takvim.length ? html`<ul>${s.takvim.slice(0, 3).map(t => html`<li><span>${kisaTarih(t.tarih)}</span><b>${t.ad}</b></li>`)}</ul>` : ''}</div>${L.length ? html`<div class="rp-gelen n${L.length}">${L.map(i => gorselKutu(i, G, true))}</div>` : ''}</div>`; }
};
const soz = c => c?.oz || c?.metin || '';
const YAN = new Set(['egilim', 'format', 'sutun', 'gun', 'kitle', 'kapsam']);
/** Künye satırı: her slaytta aynı yerde; GRIYER sunumlarındaki gibi ince ve sessiz. */
const kunyeSatiri = (r, ad, n) => html`<p class="rp-ust"><span>GRIYER®</span><span>${ad}</span><span>${r.markaAd} · ${ayAdi(r.ay)}</span><span>${n ? String(n).padStart(2, '0') : ''}</span></p>`;
function slayt(s, r, G, no = 1) {
  if (s.id === 'kapak') {
    // Kapaktaki görseller raporun kendi slaytlarından gelir; o slaytlar gizliyse kapakta da görünmez.
    const M = new Map(['secim', 'iyiler', 'kapsam'].flatMap(id => r.slaytlar.find(x => x.id === id && !x.gizli)?.icerikler || []).filter(i => adres(i, G)).map(i => [i.id, i])), L = [...M.values()].slice(0, 1), t = s.baslik || AYLAR[+s.ay.slice(5) - 1];
    return html`<section class="rp-s rp-t-kapak ${L.length ? 'resimli' : ''}" data-s="kapak">${L.length ? html`<div class="rp-resim n${L.length}" aria-hidden="true">${L.map(i => gorselKutu(i, G, true))}</div>` : ''}<div class="rp-ic"><p class="rp-ust"><span>GRIYER®</span><span>Aylık sosyal medya raporu</span><span>${s.hesap ? '@' + s.hesap.replace(/^@/, '') : ''}</span><span>${s.ay.slice(0, 4)}</span></p><div class="rp-kapak-ust"><p class="rp-kapak-alt">${s.marka}</p>${yorum(s)}</div><div><h2 style="--t:${Math.min(21, 150 / t.length).toFixed(1)}">${t}</h2></div></div></section>`;
  }
  if (s.y === 2 || s.id === 'secim') {
    const C = s.cumleler || [], h = s.id === 'gelecek' ? s.baslik || `${DE[+s.ay.slice(5) - 1]} sırada` : s.id === 'secim' ? s.baslik || SLAYT.secim : soz(C[0]) || SLAYT[s.id], tur = s.id === 'kapsam' && (s.icerikler || []).some(i => adres(i, G)) ? s.satirlar.filter(x => x.yayin).map(x => `${x.yayin} ${TIP[x.tip].toLocaleLowerCase('tr')}`).join('  ·  ') : s.id === 'kitle' && C[1] ? soz(C[1]) : '';
    // İlk aylarda çizilecek eğri yoktur; ilk sayı slaydı doldurur. Izgarada stüdyonun seçtiği işler öne geçer.
    const acik = id => r.slaytlar.find(x => x.id === id && !x.gizli), iyi = acik('iyiler'), is_ = s.id === 'reklam' && !s.satirlar.length ? (s.icerikler || []).find(i => adres(i, G)) : null, once = [...(acik('secim')?.icerikler || []).map(i => i.id), ...(iyi?.uc || []).map(x => x.id)];
    return html`<section class="rp-s rp-y rp-t-${s.id} ${is_ ? 'resimli' : ''} ${s.id === 'ozet' && !s.egri ? 'dev' : ''}" data-s="${s.id}">${is_ ? html`<div class="rp-resim n1" aria-hidden="true">${gorselKutu(is_, G, true)}</div>` : ''}<div class="rp-ic">${kunyeSatiri(r, s.id === 'secim' ? 'Sayıdan bağımsız' : SLAYT[s.id])}<div class="rp-bas"><span class="rp-no" aria-hidden="true">${String(no).padStart(2, '0')}</span><div><h2 class="${h.length > 60 ? 'uzun' : ''}">${tut(h)}${tur ? html`<small>${tur}</small>` : ''}</h2>${yorum(s)}</div></div><div class="rp-govde">${YENI[s.id]({ ...s, ay: s.ay || r.ay, hepsi: C, alt: [], once }, G)}</div></div></section>`;
  }
  const C = s.cumleler || [], ilk = C[0], g = s.id === 'gelecek', v = { ...s, ay: s.ay || r.ay, alt: C.slice(1), hepsi: C }, b = g ? (s.baslik || `${ayAdi(s.ay)} için ${C.length > 1 ? 'önerilerimiz' : C.length || !(s.takvim.length || s.odak) ? 'önerimiz' : 'takvim'}`) : ilk?.metin || SLAYT[s.id];
  // Bir içerik başrolde olan slaytta görsel boydan boya durur; görseli yoksa sayısı durur.
  const bas_ = s.id === 'iyiler' ? s.icerikler[0] : s.id === 'ogrendik' && ilk?.ic ? s.icerikler?.find(i => i.id === ilk.ic && adres(i, G)) : null, ay = s.id === 'kapsam' && (s.icerikler || []).some(i => adres(i, G));
  const resim = bas_ ? html`<div class="rp-resim n1 ${adres(bas_, G) ? '' : 'rakam'}">${adres(bas_, G) ? gorselKutu(bas_, G, true) : html`<strong>${kisa(bas_.m[s.olcu])}</strong><span>${s.olcuAd.toLocaleLowerCase('tr')}</span>`}</div>` : '';
  const bas = html`<div class="rp-bas"><h2 class="${b.length > 95 ? 'uzun' : ''}">${tut(b)}</h2>${g ? '' : kanit(dayanagi(s, ilk, bas_ && adres(bas_, G)))}${s.id === 'iyiler' ? html`<p class="rp-kanit">${kunye(bas_)}</p>` : ''}${YAN.has(s.id) ? kartlar(v.alt.slice(0, 3)) : s.id === 'iyiler' ? kartlar(v.alt.slice(0, 1)) : ''}${ay ? html`<dl class="rp-turler">${s.satirlar.map(x => html`<div><dt>${x.ad}</dt><dd>${x.yayin}${x.hedef ? html`<i> / ${x.hedef}</i>` : ''}</dd></div>`)}</dl>` : ''}${yorum(s)}</div>`;
  // Uzun metinde bütün ölçüler birlikte küçülür; ekranda sigdir() ölçerek ayarlar, bu sınıflar ölçülemeyen yer içindir.
  const yuk = (s.yorum || '').length + Math.max(0, b.length - 110);
  return html`<section class="rp-s rp-t-${s.id} ${YAN.has(s.id) ? 'yan' : ''} ${bas_ ? 'resimli' : ''} ${yuk > 480 ? 'cok-sik' : yuk > 260 ? 'sik' : ''}" data-s="${s.id}">${resim}<div class="rp-ic">${kunyeSatiri(r, SLAYT[s.id], no)}${bas}<div class="rp-govde">${GOVDE[s.id](v, G)}</div></div></section>`;
}
/** Metin slayda sığmıyorsa bütün slaydı ölçerek küçültür; telefonda slayt zaten uzar. */
function sigdir(L) {
  const dar = matchMedia('(max-width:720px)').matches;
  const tasar = x => { const ic = x.querySelector('.rp-ic'), alt = ic.getBoundingClientRect().bottom - parseFloat(getComputedStyle(ic).paddingBottom) + 1; return [...ic.children].some(c => c.getBoundingClientRect().bottom > alt || [...c.children].some(y => y.getBoundingClientRect().bottom > alt)); };
  for (const x of L) { x.style.removeProperty('--k'); if (dar || !x.clientHeight) continue; x.classList.remove('sik', 'cok-sik'); for (let k = 1; k > .5 && tasar(x); k -= .03) x.style.setProperty('--k', (k - .03).toFixed(2)); }
}
const slaytHtml = (r, G) => r.slaytlar.map((x, n) => slayt(x, r, G, n + 1));

/* ---- ekran ---- */
/** Gösterilecek kopya: müşteride yayımlanan, ekipte düzenlemenin son hâli. */
function goruntu(s, r) { const S = r.slaytlar || uygula(r.sonuc, r.duzen); return { ay: r.ay, markaAd: S.find(x => x.id === 'kapak')?.marka || s.marka.ad, slaytlar: S, tablo: r.tablo || r.sonuc?.tablo, kismi: r.kismi ?? r.sonuc?.kismi }; }
const sirali = s => [...s.raporlar].sort((a, b) => b.ay.localeCompare(a.ay));
const secim = (s, id) => { const L = sirali(s), r = L.find(x => x.id === id), ay = r?.ay || (s.ekip && /^\d{4}-\d\d$/.test(id?.split(':')[1] || '') ? id.split(':')[1] : null); return r ? { r, ay } : ay ? { ay } : { r: L[0], ay: L[0]?.ay || ayKay(istanbul(Date.now()).ay, -1) }; };
const gidler = r => (r?.slaytlar || []).flatMap(x => x.icerikler || []).some(i => i.g?.gid);

export function raporEkrani(s, id) {
  const { r, ay } = secim(s, id), v = r && goruntu(s, r), G = r && s.rpG?.[r.id];
  // Ekran çizildikten sonra kaynak bilgisi ve saklı görseller bir kez istenir; eylemler ortama yalnız tıklamayla ulaşır.
  const eksik = (s.ekip && s.rp?.marka !== s.marka.id) || (r && !G && gidler(v)); if (eksik && !s.rpBekle) setTimeout(() => document.querySelector('[data-is=rpYukle]')?.click(), 0);
  setTimeout(() => { const y = () => sigdir(document.querySelectorAll('.rp-liste .rp-s')); y(); document.fonts?.ready.then(y); slaytlariIzle([...document.querySelectorAll('.rp-liste .rp-s')], location.hash); }, 0);
  const gizliDugme = html`<button hidden data-is="rpYukle" data-id="${r?.id || ''}"></button>`;
  const sol = s.ekip ? ekipPaneli(s, r, ay) : musteriPaneli(s, r, v);
  const sag = v ? html`<div class="rp-liste">${v.slaytlar.map((x, n) => html`<div class="rp-levha" id="rp-${x.id}">${s.ekip ? html`<div class="levha-ad"><b>${n + 1} · ${SLAYT[x.id]}</b>${slaytEylem(r, x, n, v.slaytlar.length)}</div>` : ''}${slayt(x, v, G, n + 1)}</div>`)}</div>${html`<div class="sayfa rp-tablolar">${tablolar(v, 1)}</div>`}`
    : html`<div class="kuyu-bos"><div><p>${s.ekip ? `${ayAdi(ay)} raporu henüz hazırlanmadı.` : 'Yayımlanan raporlar burada açılır.'}</p></div></div>`;
  return html`<div class="iki acik rp">${gizliDugme}${sol}<section class="kuyu" aria-label="Rapor slaytları">${sag}</section></div>`;
}
/** Düzenleme, düzenlenen slaydın başında durur. */
const slaytEylem = (r, x, n, son) => { const b = (is, t, ek = '', ad = '') => html`<button class="${ad ? 'simge' : 'yazi'}" data-is="${is}" data-id="${r.id}" data-s="${x.id}" ${ham(ek)} ${ad ? ham(`aria-label="${SLAYT[x.id]} ${ad}"`) : ''}>${t}</button>`;
  return html`<span class="rp-eylem">${x.id === 'kapak' ? '' : html`${b('rpTasi', '↑', `data-y="-1" ${n < 2 ? 'disabled' : ''}`, 'yukarı')}${b('rpTasi', '↓', `data-y="1" ${n === son - 1 ? 'disabled' : ''}`, 'aşağı')}`}${x.id === 'secim' ? b('rpSec', 'Seçimi değiştir') : ''}${b('rpDuzenle', 'Düzenle')}${x.id === 'kapak' ? '' : b('rpGizle', 'Gizle', 'data-v="1"')}</span>`; };
const aylar = (s, secili, ek = []) => { const L = [...sirali(s), ...ek].sort((a, b) => b.ay.localeCompare(a.ay)); return html`<nav class="rp-aylar" aria-label="Raporlar">${L.map(r => html`<a href="${git(s, 'raporlar', r.id)}" ${r.id === secili ? ham('aria-current="page"') : ''} class="${s.ekip && r.durum !== 'yayinda' ? 'taslak' : ''}" ${s.ekip ? html`title="${r.durum === 'yayinda' ? 'Yayında' : r.durum ? 'Taslak' : 'Veri var'}"` : ''}>${kisaAy(r.ay)}${r.ay.slice(0, 4) === s.bugun.slice(0, 4) ? '' : ' ' + r.ay.slice(2, 4)}</a>`)}${s.ekip ? html`<button data-is="rpYeni" aria-label="Başka ay">+</button>` : ''}</nav>`; };
const durum = r => html`<span class="durum ${r.durum === 'yayinda' ? 'd-yayinda' : ''}">${!r.durum ? 'Veri var' : r.durum !== 'yayinda' ? 'Taslak' : degistiMi(r) ? 'Yayında, değişiklik var' : 'Yayında'}</span>`;
/** Müşteri yalnız yayımlanan raporu görür; kısa özet de ondan yazılır. */
const sunDugmeleri = ana => html`<button class="dugme ${ana ? 'ana' : ''}" data-is="rpSun">Tam ekran aç</button><button class="dugme" data-is="rpPdf">PDF</button>`;
const tablolar = (v, no) => v?.tablo ? [
  v.tablo.aylar.length > 1 ? bolum(no++, 'Ay ay sayılar', html`<div class="rp-kaydir"><table><thead><tr><th>Ay</th>${['erisim', 'goruntulenme', 'etkilesim', 'takipci'].map(k => html`<th>${HESAP[k].ad}</th>`)}</tr></thead><tbody>${[...v.tablo.aylar].reverse().map(a => html`<tr><th>${kisaAy(a.ay)} ${a.ay.slice(0, 4)}</th>${['erisim', 'goruntulenme', 'etkilesim', 'takipci'].map(k => html`<td>${a[k] == null ? 'veri yok' : sayi(a[k])}</td>`)}</tr>`)}</tbody></table></div>`, `${v.tablo.aylar.length} ay`) : '',
  v.tablo.icerikler.length ? bolum(no++, 'Bütün gönderiler', html`<div class="rp-kaydir"><table><thead><tr><th>Gönderi</th>${['erisim', 'etkilesim', 'kaydetme', 'paylasim'].map(k => html`<th>${ICERIK[k]}</th>`)}</tr></thead><tbody>${v.tablo.icerikler.map(i => html`<tr><th>${i.url ? html`<a href="${i.url}" target="_blank" rel="noopener">${i.baslik}</a>` : i.baslik}<small>${kisaTarih(i.tarih)} · ${TIP[i.tip]}</small></th>${['erisim', 'etkilesim', 'kaydetme', 'paylasim'].map(k => html`<td>${i.m[k] == null ? '–' : sayi(i.m[k])}</td>`)}</tr>`)}</tbody></table></div>`, `${v.tablo.icerikler.length} gönderi`) : ''] : '';

function musteriPaneli(s, r, v) {
  if (!r) return html`<article class="sayfa panel"><header class="panel-ust">${geri(s)}<h1>Raporlar</h1><p class="soluk">İlk raporunuz yayımlandığında burada olacak.</p></header></article>`;
  return html`<article class="sayfa panel"><header class="panel-ust">${geri(s)}<div class="panel-ad"><h1>${ayAdi(r.ay)} raporu</h1></div>${s.raporlar.length > 1 ? aylar(s, r.id) : ''}<div class="araclar">${sunDugmeleri(true)}</div></header></article>`;
}

/** Özet ya da eğilim grafiğinde toplamı görünen ama raporu müşteriye açılmamış önceki aylar. */
const yayimsizAylar = (s, r) => [...new Set(uygula(r.sonuc, r.duzen).flatMap(x => x.id === 'egilim' ? x.seriler : x.id === 'ozet' && x.egri ? [x.egri] : []).flatMap(x => x.noktalar).filter(n => n.d != null && n.ay < r.ay && !s.raporlar.some(x => x.ay === n.ay && x.durum === 'yayinda')).map(n => n.ay))].sort();
/** Aynı yılın ayları yılı bir kez yazar: Kasım, Aralık 2025, Ocak 2026 */
const ayListesi = L => L.map((a, n) => (L[n + 1]?.slice(0, 4) === a.slice(0, 4) ? AYLAR[a.slice(5) - 1] : ayAdi(a))).join(', ');

function ekipPaneli(s, r, ay) {
  const K = s.rp?.marka === s.marka.id ? s.rp : null, kay = K?.aylar.find(x => x.ay === ay), bag = K?.bag, S = r ? uygula(r.sonuc, r.duzen, { gizliler: true }) : [], deg = r && degistiMi(r), yayinda = r?.durum === 'yayinda', id = r?.id || '';
  const verili = (K?.aylar || []).filter(a => !s.raporlar.some(x => x.ay === a.ay)).slice(0, 6).map(a => ({ id: s.marka.id + ':' + a.ay, ay: a.ay })); let no = 1;
  const acikta = r ? yayimsizAylar(s, r) : [];
  const D = S.filter(x => x.gizli && !['secim', 'sutun'].includes(x.id)), sec = S.find(x => x.id === 'secim'), aliniyor = s.rpAliniyor === s.marka.id;
  const insta = !K ? html`<p class="soluk">Bakılıyor…</p>` : bag ? html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>@${bag.hesap}</b><small>${aliniyor ? 'Son ayların verisi alınıyor…' : kay?.cekim && !kay.cekim.bitti ? 'Veri yarım kaldı' : bag.gunluk ? `Son okuma ${kisaTarih(bag.gunluk)}` : 'Bağlı'}</small></span></span><span class="deger"><button class="dugme" data-is="rpCek" data-ay="${ay}" ${aliniyor ? ham('disabled') : ''}>${kay?.cekim?.bitti ? 'Yenile' : 'Veriyi al'}</button></span></div>${bag.hata ? html`<p class="uyari">${bag.hata}</p><button class="dugme ana" data-is="${K.uygulama ? 'rpInsta' : 'rpBagla'}">Yeniden bağla</button>` : ''}`
    : html`<p>Bir kez bağlayın, rapor her ay kendiliğinden hazırlansın.</p><div class="araclar">${K.uygulama ? html`<button class="dugme ${r && !yayinda ? '' : 'ana'}" data-is="rpInsta">Instagram ile bağlan</button><button class="dugme" data-is="rpDavet">Müşteriye link gönder</button>` : html`<button class="dugme ${r ? '' : 'ana'}" data-is="rpUygulama">Instagram’ı kur</button>`}</div>`;
  return html`<article class="sayfa panel"><header class="panel-ust">${geri(s)}<div class="panel-ad"><h1>${ayAdi(ay)} raporu</h1>${r ? durum(r) : ''}</div>${aylar(s, r?.id || s.marka.id + ':' + ay, verili)}
      <div class="araclar">${r ? html`${!yayinda || deg ? html`<button class="dugme ana" data-is="rpYayimla" data-id="${id}">${yayinda ? 'Değişikliği yayımla' : 'Yayımla'}</button>` : ''}${sunDugmeleri(false)}${yayinda ? html`<button class="dugme" data-is="rpKisa" data-id="${id}">Müşteriye gönder</button>` : ''}` : kay ? html`<button class="dugme ana" data-is="rpUret" data-ay="${ay}">Raporu hazırla</button>` : ''}</div>
      ${acikta.length && (!yayinda || deg) ? html`<small class="rp-acikta">Eğilim grafiği, raporu yayımlanmamış ${acikta.length > 1 ? 'şu ayların toplamlarını' : 'şu ayın toplamını'} da gösterir: ${ayListesi(acikta)}.</small>` : ''}</header>
    ${r?.sonuc.uyarilar.length ? html`<div class="rp-uyari"><b>Kontrol edin</b>${r.sonuc.uyarilar.map(u => html`<p>${u}</p>`)}</div>` : ''}
    ${sec && (sec.gizli || !sec.icerikler.length) ? bolum(no++, 'Stüdyonun seçimi', sec.icerikler.length ? html`<button class="rp-secili" data-is="rpSec" data-id="${id}" aria-label="Seçimi değiştir">${sec.icerikler.map(i => gorselKutu(i, s.rpG?.[id]))}</button>` : html`<p>Sayıdan bağımsız, gurur duyduğunuz en çok üç iş.</p><button class="dugme" data-is="rpSec" data-id="${id}">İşleri seç</button>`) : ''}
    ${bolum(no++, 'Instagram', insta)}
    ${K && (kay?.reklamlar?.length || bag?.reklam === false && K.uygulama) ? bolum(no++, 'Reklam', html`${(kay?.reklamlar || []).map(x => html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>${x.ad}</b><small>${kisaTarih(x.bas)}${x.bit ? ' – ' + kisaTarih(x.bit) : ''} · ${para(x.harcama, x.para)}</small></span></span><span class="deger">${x.k === 'meta' ? '' : html`<button class="yazi" data-is="rpReklamSil" data-ay="${ay}" data-r="${x.id}">Sil</button>`}<button class="dugme" data-is="rpReklam" data-ay="${ay}" data-r="${x.id}">Güncelle</button></span></div>`)}<button class="dugme" data-is="rpReklam" data-ay="${ay}">Reklam ekle</button>${bag?.reklam === false && K.uygulama ? html`<p class="soluk">Reklam sonuçları kendiliğinden gelsin isterseniz bir kez yeniden bağlanın; izin ekranında reklam hesabını da seçin.</p><button class="dugme" data-is="rpInsta">Reklam hesabını bağla</button>` : ''}`) : ''}
    ${r && (D.length || r.duzen.tabloGizli) ? bolum(no++, 'Eklenebilir slaytlar', html`<div class="rp-ekle">${D.map(x => html`<button class="dugme" data-is="rpGizle" data-id="${id}" data-s="${x.id}" data-v="">+ ${SLAYT[x.id]}</button>`)}${r.duzen.tabloGizli ? html`<button class="dugme" data-is="rpTablo" data-id="${id}" data-v="">+ Ayrıntı tabloları</button>` : ''}</div>`) : ''}
    ${r && oneriBolumu(s, r) ? bolum(no++, 'Önerileri plana ekle', oneriBolumu(s, r), `${S.find(x => x.id === 'gelecek').cumleler.filter(c => !c.gizli && c.plan).length}`) : ''}
    ${bolum(no++, 'Diğer', html`<div class="rp-diger">${r ? html`<button data-is="rpNotlar" data-id="${id}">Konuşma notları</button>${r.icNot ? html`<button data-is="rpNot" data-id="${id}">İç not</button>` : ''}<button data-is="rpUret" data-ay="${ay}">Yeniden hesapla</button>` : ''}<button data-is="rpCsv" data-ay="${ay}">Meta dosyası yükle (CSV)</button><button data-is="rpElle" data-ay="${ay}">Sayıları elle gir</button>${K && !kay?.reklamlar?.length ? html`<button data-is="rpReklam" data-ay="${ay}">Reklam ekle</button>` : ''}<button data-is="rpAyar">Rapor ayarı</button>${r && !r.duzen.tabloGizli ? html`<button data-is="rpTablo" data-id="${id}" data-v="1">Ayrıntı tablolarını müşteriden gizle</button>` : ''}${K?.sifreHazir ? html`${K.uygulama ? html`<button data-is="rpUygulama">Meta uygulaması</button>` : ''}${bag ? '' : html`<button data-is="rpBagla">Erişim anahtarıyla bağla</button>`}` : ''}${bag ? html`<button data-is="rpAyir">Instagram bağlantısını kaldır</button>` : ''}${yayinda ? html`<button data-is="rpGeri" data-id="${id}">Yayından kaldır</button>` : r ? html`<button data-is="rpSil" data-id="${id}">Taslağı sil</button>` : ''}</div>`)}
    ${kay ? bolum(no++, 'Gelen sayılar', html`<div class="rp-veri"><dl>${Object.keys(HESAP).filter(k => kay.hesap[k]).map(k => html`<div><dt>${HESAP[k].ad}</dt><dd>${sayi(kay.hesap[k].d)}<small>${KAYNAK[kay.hesap[k].k]}, ${kisaTarih(kay.hesap[k].z)}</small></dd></div>`)}<div><dt>Gönderi ve hikâye</dt><dd>${kay.icerik || 'yok'}</dd></div></dl></div>`) : ''}
</article>`;
}
/** Kabul edilen öneri, sonraki ayın planına taslak içerik olur. Müşteri taslağı görmez. */
function oneriBolumu(s, r) {
  const g = uygula(r.sonuc, r.duzen).find(x => x.id === 'gelecek'), L = (g?.cumleler || []).filter(c => c.plan?.length); if (!L.length) return null;
  const gecti = g.ay < s.bugun.slice(0, 7);
  return html`<p class="soluk">${gecti ? `${ayAdi(g.ay)} geride kaldı; öneriler artık plana eklenmez.` : `${ayAdi(g.ay)} planına taslak olarak girer.`}</p>${L.map(c => { const I = (r.duzen.plan?.[c.id] || []).map(id => s.icerikler.find(i => i.id === id)).filter(Boolean); return html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>${c.metin}</b><small>${I.length ? I.map(i => i.baslik + (i.tarih ? ', ' + kisaTarih(i.tarih) : '')).join(' · ') : c.plan.map(p => TIP[p.tip]).join(', ')}</small></span></span><span class="deger">${I.length ? html`<a class="dugme" href="#${s.marka.id}.icerik.${I[0].id}">Planda, aç</a>` : gecti ? '' : html`<button class="dugme" data-is="rpPlanla" data-id="${r.id}" data-c="${c.id}">Plana ekle</button>`}</span></div>`; })}`;
}
/** Toplantı yoksa WhatsApp'tan gidecek kısa rapor. Yayımlanan kopyadan yazılır. */
function kisaPencere(s, r, link) {
  const L = s.baglantilar;
  const m = k => `Merhaba${k?.ad && k.ad !== 'Onaylayan' ? ' ' + k.ad : ''},\n\n${s.marka.ad} için ${ayAdi(r.ay)} raporu hazır. Kısaca:\n\n${kisaOzet(r.yayin.slaytlar).map(x => '• ' + x).join('\n')}${k ? `\n\nRaporun tamamı:\n${link(k)}#raporlar.${r.id}` : ''}`;
  pencere(html`<div class="form"><header><h2>Müşteriye gönder</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header>${L.length ? '' : html`<p class="uyari">Bu markanın müşteri linki yok; mesaj linksiz gider.</p>`}
    ${L.length > 1 ? html`<div class="alan"><label for="rp-kisi">Kime</label><select id="rp-kisi">${L.map((x, i) => html`<option value="${i}">${x.ad}</option>`)}</select></div>` : ''}
    <div class="alan"><label for="rp-mesaj">Mesaj</label><textarea id="rp-mesaj" rows="13">${m(L[0])}</textarea></div>
    <footer><span class="bosluk"></span><button class="dugme" data-kopya>Kopyala</button><a class="dugme ana" target="_blank" rel="noopener" data-wa>WhatsApp’ta aç</a></footer></div>`, { acildi(d) {
      const t = d.querySelector('textarea'), w = d.querySelector('[data-wa]'), g = () => { w.href = 'https://wa.me/?text=' + encodeURIComponent(t.value); }; g(); t.oninput = g;
      d.querySelector('select')?.addEventListener('change', e => { t.value = m(L[e.target.value]); g(); }); d.querySelector('[data-kopya]').onclick = () => kopyala(t.value);
    } });
}
/** Paylaşılan ekranda görünmesin diye sunumun içinde değil, kopyalanacak ayrı metin olarak durur. */
function notPenceresi(s, r) {
  const v = goruntu(s, r), K = konusmaNotlari(v.slaytlar), t = v.slaytlar.filter(x => K[x.id]).map(x => `${v.slaytlar.indexOf(x) + 1}. ${SLAYT[x.id]}${x.cumleler?.length && x.id !== 'gelecek' ? `: ${x.cumleler[0].oz || x.cumleler[0].metin}` : ''}\n${K[x.id].soyle}${K[x.id].soru ? `\nSorulursa: ${K[x.id].soru}` : ''}`).join('\n\n');
  pencere(html`<div class="form"><header><h2>Konuşma notları</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">Yalnız ekip görür. Kopyalayıp telefonunuzda açın; ekranınızı paylaşırken bu pencereyi kapatın.</p><div class="alan"><label for="rp-notlar">${ayAdi(r.ay)}</label><textarea id="rp-notlar" rows="16" readonly>${t}</textarea></div><footer><span class="bosluk"></span><button class="dugme ana" data-kopya>Kopyala</button></footer></div>`, { acildi(d) { d.querySelector('[data-kopya]').onclick = () => kopyala(t); } });
}

/* ---- sunum ---- */
function sun(s, r) {
  const v = goruntu(s, r), once = document.activeElement, d = document.createElement('dialog'); d.className = 'rp-sunum'; d.setAttribute('aria-label', ayAdi(v.ay) + ' raporu, sunum');
  d.innerHTML = html`<div class="rp-sahne" tabindex="-1"><div class="rp-film">${slaytHtml(v, s.rpG?.[r.id])}</div><nav><button data-y="-1" aria-label="Önceki slayt">←</button><span class="rp-sayac" aria-live="polite"></span><button data-y="1" aria-label="Sonraki slayt">→</button><button data-kapat aria-label="Sunumu kapat">×</button></nav></div>`.s;
  for (const i of d.querySelectorAll('img')) i.loading = 'eager';
  document.body.append(d); d.showModal(); geriYeri();
  const sahne = d.firstElementChild, film = sahne.firstElementChild, L = [...film.children], dikey = () => matchMedia('(max-width:720px)').matches; let n = 0, bas = null;
  const goster = y => { n = Math.max(0, Math.min(L.length - 1, y)); L.forEach((x, k) => { x.classList.toggle('acik', k === n); if (k === n) sigdir([x]); x.inert = !dikey() && k !== n; }); d.querySelector('.rp-sayac').textContent = `${n + 1} / ${L.length}`; if (dikey()) L[n].scrollIntoView({ block: 'start' }); };
  const kapat = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); d.close(); d.remove(); removeEventListener('resize', yenile); (once?.isConnected ? once : document.querySelector('[data-is=rpSun]'))?.focus({ preventScroll: true }); };
  const yenile = () => goster(n), git2 = y => { const o = n; goster(n + y); if (n !== o && !dikey()) slaytGir(L[n], y); };
  d.addEventListener('keydown', e => { const y = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (e.key === ' ' && e.target.closest('button,a')) return; if (y) { e.preventDefault(); git2(y); } else if (e.key === 'Home') goster(0); else if (e.key === 'End') goster(L.length - 1); else if (e.key === 'f') tam(); });
  for (const ad of ['cancel', 'gerigel']) d.addEventListener(ad, e => { e.preventDefault(); kapat(); });
  d.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (b?.dataset.y) git2(+b.dataset.y); else if (b) kapat(); else if (!dikey() && !e.target.closest('a')) git2(e.clientX < innerWidth / 3 ? -1 : 1); });
  sahne.addEventListener('touchstart', e => { bas = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  sahne.addEventListener('touchend', e => { if (!bas || dikey()) return; const x = e.changedTouches[0].clientX - bas[0], y = e.changedTouches[0].clientY - bas[1]; bas = null; if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y)) { e.preventDefault(); git2(x < 0 ? 1 : -1); } });
  film.addEventListener('scroll', () => { if (!dikey()) return; const y = film.scrollTop + film.clientHeight / 2, k = L.filter(x => x.offsetTop <= y).length - 1; if (k >= 0 && k !== n) { n = k; d.querySelector('.rp-sayac').textContent = `${n + 1} / ${L.length}`; } }, { passive: true });
  // Gezinme çubuğu fare durunca çekilir; slaydın sağ alt köşesini örtmez.
  let sayac; const nav = d.querySelector('nav'), uyan = () => { nav.classList.remove('uyku'); clearTimeout(sayac); sayac = setTimeout(() => nav.classList.add('uyku'), 2200); }; for (const ad of ['pointermove', 'pointerdown', 'focusin']) d.addEventListener(ad, uyan); uyan();
  let tamdi = false; const tam = () => sahne.requestFullscreen?.().then(() => { tamdi = true; }).catch(() => {});
  sahne.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && tamdi && d.open) kapat(); });
  addEventListener('resize', yenile); goster(0); if (dikey()) slaytlariIzle(L, 'sunum' + Date.now()); else slaytGir(L[0], 1); sahne.focus(); if (!dikey()) tam();
}
/* Yazdırma: her slayt bir sayfa. Tarayıcının kendi yazdır komutu da aynı çıktıyı verir. */
let baskiHazirla = null;
if (typeof addEventListener === 'function') {
  addEventListener('beforeprint', () => { const L = document.querySelectorAll('main .rp-liste .rp-s'); if (!L.length) return; document.querySelector('.rp-baski')?.remove(); const k = document.createElement('div'); k.className = 'rp-baski'; for (const x of L) k.append(x.cloneNode(true)); document.body.append(k); document.documentElement.classList.add('rp-basiliyor'); baskiHazirla = document.title; });
  addEventListener('afterprint', () => { document.querySelector('.rp-baski')?.remove(); document.documentElement.classList.remove('rp-basiliyor'); if (baskiHazirla) document.title = baskiHazirla; baskiHazirla = null; });
}

/* ---- CSV penceresi ---- */
function csvPenceresi({ s, cagir, yenile }, ay, bitti) {
  let T = [], son = null, esleme = null;
  const hat = s.marka.raporAyar?.esleme || {};
  const ciz = d => {
    const y = d.querySelector('.rp-csv'), ana = d.querySelector('.ana'); son = null; ana.disabled = true; if (!T.length) { y.innerHTML = ''; return; }
    const P = [];
    for (const { ad, tablo } of T) {
      const ic = icerikOku(tablo, { ay, hatirlanan: hat, esleme: esleme?.[ad] }), g = gunlukOku(tablo, ay);
      P.push({ ad, tablo, ic: ic.icerikler.length || (Object.keys(ic.esleme).length > 3 && !Object.keys(g.hesap).length) || esleme?.[ad] ? ic : null, g });
    }
    son = P; const n = P.reduce((a, p) => a + (p.ic?.icerikler.length || 0), 0), hs = Object.assign({}, ...P.map(p => p.g.hesap)); ana.disabled = !n && !Object.keys(hs).length;
    y.innerHTML = html`${P.map(p => { const I = p.ic?.icerikler || [], A = {}; for (const i of I) A[i.tarih.slice(0, 7)] = (A[i.tarih.slice(0, 7)] || 0) + 1; const sf = p.ic && p.ic.icerikler.length && !I.some(i => Object.keys(i.m).length);
      return html`<div class="rp-dosya"><b>${p.ad}</b>${p.ic ? html`<p>${I.length} gönderi okundu${Object.keys(A).length ? ': ' + Object.entries(A).sort().map(([a, k]) => `${ayAdi(a)} ${k}`).join(', ') : ''}.</p>${p.ic.atlanan.tarihsiz ? html`<p class="uyari">${p.ic.atlanan.tarihsiz} satırın tarihi okunamadı, alınmayacak.</p>` : ''}${p.ic.atlanan.facebook ? html`<p>${p.ic.atlanan.facebook} Facebook satırı atlandı.</p>` : ''}${p.ic.tarihBelirsiz ? html`<p class="uyari">Tarihler gün/ay ya da ay/gün olabilir; aşağıdaki dağılımı kontrol edin.</p>` : ''}${sf ? html`<p class="uyari">Sayı sütunları tanınmadı. Aşağıda hangi sütunun ne olduğunu seçin.</p>` : ''}
        <details ${sf || !I.length || esleme?.[p.ad] ? ham('open') : ''}><summary>Dosyadaki sütunlar</summary><div class="alanlar">${Object.entries(ALANLAR).map(([k, t]) => html`<div class="alan yarim"><label>${t}<select data-dosya="${p.ad}" data-alan="${k}"><option value="">Dosyada yok</option>${p.ic.basliklar.map((b, m) => b ? html`<option value="${m}" ${p.ic.esleme[k] === m ? ham('selected') : ''}>${b}</option>` : '')}</select></label></div>`)}</div></details>` : ''}
        ${Object.keys(p.g.hesap).length ? html`<p>Hesap değerleri: ${Object.entries(p.g.hesap).map(([k, v]) => `${HESAP[k].ad} ${sayi(v)}`).join(', ')}.</p>` : ''}${p.g.atlanan.length ? html`<p class="soluk">Alınmayan: ${p.g.atlanan.join(', ')}. Günlük erişim toplanamaz; aylık erişimi elle girin.</p>` : ''}${!p.ic && !Object.keys(p.g.hesap).length ? html`<p class="uyari">Bu dosyada ${ayAdi(ay)} için okunabilir veri bulunamadı.</p>` : ''}</div>`; })}`.s;
  };
  pencere(html`<form class="form"><header><h2>Meta dosyası yükle</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header>
    <p class="soluk">Meta Business Suite → İstatistikler → İçerik → Dışa aktar. Birden çok dosya seçebilirsiniz; satırlar kendi ayına yerleşir.</p>
    <input type="file" accept=".csv,.tsv,.txt,text/csv" multiple aria-label="CSV dosyaları"><div class="rp-csv" aria-live="polite"></div><p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana" disabled>Kaydet ve raporu hazırla</button></footer></form>`, { sinif: 'rp-csv-pencere', acildi(d, kapat) {
    const h = d.querySelector('.form-hata');
    d.querySelector('input[type=file]').onchange = async e => { h.textContent = ''; esleme = null; try { T = await Promise.all([...e.target.files].map(async f => { if (f.size > 4e6) throw new Error(f.name + ' çok büyük (en çok 4 MB).'); if (/\.xlsx?$/i.test(f.name)) throw new Error('Excel dosyasını CSV olarak kaydedip yükleyin.'); return { ad: f.name, tablo: tabloCoz(baytCoz(await f.arrayBuffer())) }; })); ciz(d); } catch (x) { T = []; ciz(d); h.textContent = x.message; } };
    d.addEventListener('change', e => { const { dosya, alan } = e.target.dataset; if (!alan) return; const p = son.find(x => x.ad === dosya); esleme = { ...esleme, [dosya]: { ...p.ic.esleme } }; if (e.target.value === '') delete esleme[dosya][alan]; else esleme[dosya][alan] = +e.target.value; ciz(d); });
    d.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const ana = d.querySelector('.ana'); ana.disabled = true; h.textContent = '';
      try {
        const icerikler = son.flatMap(p => p.ic?.icerikler || []), hesap = Object.assign({}, ...son.map(p => p.g.hesap));
        const y = await cagir('POST', 'rapor/veri', { marka: s.marka.id, ay, k: 'csv', icerikler, hesap });
        // Elle düzeltilen eşleme markada hatırlanır.
        if (esleme) { const m = { ...hat }; for (const p of son) if (esleme[p.ad]) { const oto = eslemeBul(p.ic.basliklar); for (const [k, i] of Object.entries(p.ic.esleme)) if (oto[k] !== i) m[sade(p.ic.basliklar[i])] = k; } await cagir('PUT', 'marka/' + s.marka.id, { raporAyar: { ...s.marka.raporAyar, esleme: m } }); }
        await bitti(y); kapat();
      } catch (x) { h.textContent = x.message; ana.disabled = false; }
    };
  } });
}

/* ---- eylemler ---- */
const tazele = async o => { o.s.rp = null; await o.yenile(); };
async function hazirla(o, ay) { const r = await o.cagir('POST', 'rapor/uret', { marka: o.s.marka.id, ay }); if (o.s.rpG) delete o.s.rpG[r.id]; await tazele(o); o.git('raporlar', r.id); return r; }
const duzenle = async (o, id, v) => { o.koy('raporlar', await o.cagir('PUT', 'rapor/' + id, v)); o.ciz(); };
/** Yeni bağlanan hesabın son ayları, ekran açıkken arka planda alınır; ekran kapanırsa gece işi sürdürür. */
async function cek(o, marka, ay, ara) { let y, son = Infinity; for (let n = 0; n < 12; n++) { y = await o.cagir('POST', 'rapor/cek', { marka, ay }); if (y.bitti || (n > 1 && y.kalan >= son)) break; son = y.kalan || Infinity; ara?.(y); } return y; }
async function gecmisiAl(o, m) {
  const { s } = o, buAy = s.bugun.slice(0, 7), L = s.rp.bag.gecmis, burada = () => s.marka?.id === m; s.rpAliniyor = m; if (burada()) o.ciz(); let tamam = true;
  try { for (const ay of L) { const y = await cek(o, m, ay); if (!y.bitti) { tamam = false; break; } } if (tamam && burada() && L.includes(ayKay(buAy, -1)) && !s.raporlar.some(x => x.ay === ayKay(buAy, -1))) { await o.cagir('POST', 'rapor/uret', { marka: m, ay: ayKay(buAy, -1) }); bildir(`${ayAdi(ayKay(buAy, -1))} raporu hazır`); } }
  catch (e) { tamam = false; bildir(e.message, true); }
  if (tamam) s.rpAliniyor = null; if (burada()) { const K = await o.cagir('GET', 'rapor/kaynak/' + m).catch(() => null); if (K) s.rp = { marka: m, ...K }; await o.yenile(); } if (!tamam) { s.rpAliniyor = 'durdu'; if (burada()) o.ciz(); }
}
/** Sayıya bakmadan seçilen en çok üç iş ve tek cümle neden. */
function secPenceresi(o, r) {
  const K = [...new Map(r.sonuc.slaytlar.filter(x => ['kapsam', 'iyiler'].includes(x.id)).flatMap(x => x.icerikler || []).map(i => [i.id, i])).values()], G = o.s.rpG?.[r.id]; let sec = (r.duzen.secim || []).filter(x => K.some(i => i.id === x.id)).map(x => ({ ...x }));
  pencere(html`<form class="form"><header><h2>Stüdyonun seçimi</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">En çok üç iş. Raporda sayı görünmez.</p><div class="rp-secici">${K.map(i => html`<button type="button" data-i="${i.id}" aria-pressed="false" aria-label="${i.baslik}">${gorselKutu(i, G)}<i></i></button>`)}</div><div class="rp-neden"></div><p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">Kaydet</button></footer></form>`, { sinif: 'rp-csv-pencere', acildi(d, kapat) {
    const h = d.querySelector('.form-hata'), yaz = () => { d.querySelectorAll('[data-i]').forEach(b => { const n = sec.findIndex(x => x.id === b.dataset.i); b.setAttribute('aria-pressed', n >= 0); b.querySelector('i').textContent = n >= 0 ? n + 1 : ''; }); d.querySelector('.rp-neden').innerHTML = html`${sec.map((x, n) => html`<div class="alan"><label for="rp-n${n}">${n + 1} · ${K.find(i => i.id === x.id).baslik}</label><input id="rp-n${n}" data-n="${n}" maxlength="160" value="${x.neden}" placeholder="Neden bu iş? Tek cümle"></div>`)}`.s; };
    d.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; const n = sec.findIndex(x => x.id === b.dataset.i); h.textContent = ''; if (n >= 0) sec.splice(n, 1); else if (sec.length < 3) sec.push({ id: b.dataset.i, neden: '' }); else { h.textContent = 'En çok üç iş seçebilirsiniz.'; return; } yaz(); });
    d.addEventListener('input', e => { if (e.target.dataset.n) sec[e.target.dataset.n].neden = e.target.value; });
    d.querySelector('form').onsubmit = async e => { e.preventDefault(); const ana = d.querySelector('.ana'); ana.disabled = true; try { await duzenle(o, r.id, { secim: sec, ...(sec.length && r.duzen.gizli?.secim ? { gizli: { secim: false } } : {}) }); kapat(); } catch (x) { h.textContent = x.message; ana.disabled = false; } }; yaz();
  } });
}
/** Yayımlanmamış rapor, kuralı ya da verisi değiştiyse ekip açınca bir kez yeniden hesaplanır; düzenlemeler kalır. */
const tazelenen = new Set(), eskidi = (s, r) => s.ekip && !s.demo && r.durum !== 'yayinda' && !tazelenen.has(r.id) && r.sonuc && (r.sonuc.motor !== MOTOR || (s.rp?.aylar || []).some(a => a.ay <= r.ay && a.cekim?.bitti && a.cekim.zaman > r.sonuc.uretim));
/** Büyük görseller arka planda 1080 piksele iner; sonraki açılış hızlanır. Olmazsa büyük hâli kalır. */
async function kucult(o, marka, G) {
  for (const [gid, g] of Object.entries(G)) if (g.length > 45e4) try {
    const i = new Image(); i.src = g; await i.decode(); const n = Math.min(1, 1080 / i.naturalWidth), t = document.createElement('canvas'); t.width = Math.round(i.naturalWidth * n); t.height = Math.round(i.naturalHeight * n); t.getContext('2d').drawImage(i, 0, 0, t.width, t.height);
    const y = t.toDataURL('image/jpeg', .84); if (y.length < g.length * .8) await o.cagir('POST', 'rapor/gorsel', { marka, gid, g: y });
  } catch { /* küçültme isteğe bağlıdır */ }
}
export const raporEylem = {
  rpSec(o, b) { secPenceresi(o, o.bul('raporlar', b.dataset.id)); },
  async rpInsta(o, b) { b.disabled = true; try { const y = await o.cagir('POST', 'rapor/davet', { marka: o.s.marka.id }); if (y.bagli) { await tazele(o); bildir(`@${y.bagli} bağlandı`); } else location.href = y.yol; } catch (e) { b.disabled = false; throw e; } },
  async rpDavet({ s, cagir }) {
    const { yol } = await cagir('POST', 'rapor/davet', { marka: s.marka.id, musteri: true }), m = `Merhaba,\n\n${s.marka.ad} için aylık raporları doğrudan Instagram verisinden hazırlayabilmemiz için hesabınızı bir kez bağlamanız yeterli. Yalnız istatistikleri okuruz; paylaşım yapamayız, mesajlarınızı göremeyiz.\n\n${location.origin}${yol}`;
    pencere(html`<div class="form"><header><h2>Müşteri bağlasın</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">Link 7 gün geçerlidir.</p><div class="alan"><label for="rp-davet">Mesaj</label><textarea id="rp-davet" rows="9">${m}</textarea></div><footer><span class="bosluk"></span><button class="dugme" data-kopya>Kopyala</button><a class="dugme ana" target="_blank" rel="noopener" data-wa>WhatsApp’ta aç</a></footer></div>`, { acildi(d) { const t = d.querySelector('textarea'), w = d.querySelector('[data-wa]'), g = () => { w.href = 'https://wa.me/?text=' + encodeURIComponent(t.value); }; g(); t.oninput = g; d.querySelector('[data-kopya]').onclick = () => kopyala(t.value); } });
  },
  rpUygulama(o) {
    if (o.s.rp && !o.s.rp.sifreHazir) return bildir('Önce sunucuda IG_SIFRE tanımlanmalı: docs/RAPOR.md', true);
    o.form({ baslik: 'Meta uygulaması', not: 'Bir kez kurulur, bütün markalarda kullanılır. Meta’da: Use cases → Instagram → API setup with Unified login. Dönüş adresini orada Redirect URL alanına kaydedin.', alanlar: [{ ad: 'donus', etiket: 'Dönüş adresi (redirect URI)', deger: location.origin + '/ig/donus' }, { ad: 'kimlik', etiket: 'App ID', zorunlu: 1, ipucu: 'App settings → Basic' }, { ad: 'gizli', etiket: 'App secret', tip: 'password', zorunlu: 1, ipucu: 'Aynı sayfada. Şifreli saklanır, bir daha gösterilmez.' }, { ad: 'ayar', etiket: 'Configuration ID', ipucu: 'Create new configuration deyince çıkan numara. Yalnız eski tip uygulamada (Instagram login) boş bırakın.' }],
      async kaydet(v) { await o.cagir('POST', 'rapor/uygulama', { kimlik: v.kimlik, gizli: v.gizli, ayar: v.ayar }); await tazele(o); bildir('Kaydedildi. Artık markaları bağlayabilirsiniz.'); } });
  },
  async rpYukle(o, b) {
    const { s, cagir, ciz, bul } = o;
    if (s.rpBekle) return; s.rpBekle = true; const m = s.marka.id, id = b.dataset.id;
    try {
      if (s.ekip && s.rp?.marka !== m) { const y = await cagir('GET', 'rapor/kaynak/' + m); s.rp = { marka: m, ...y }; }
      const r = id && bul('raporlar', id); if (r && !s.rpG?.[id]) { const g = gidler(goruntu(s, r)) ? await cagir('GET', `rapor/${id}/gorseller`) : {}; s.rpG = { ...s.rpG, [id]: g }; if (s.ekip) kucult(o, m, g); }
      if (r && eskidi(s, r)) { tazelenen.add(id); await cagir('POST', 'rapor/uret', { marka: m, ay: r.ay }); delete s.rpG[id]; if (s.marka?.id === m) await o.yenile(); }
    } catch (e) { bildir(e.message, true); if (s.ekip && s.rp?.marka !== m) s.rp = { marka: m, sifreHazir: false, bag: null, aylar: [] }; if (id) s.rpG = { ...s.rpG, [id]: s.rpG?.[id] || {} }; } finally { s.rpBekle = false; }
    if (s.marka?.id === m && s.yol[0] === 'raporlar') ciz();
    if (s.ekip && s.rp?.marka === m && s.rp.bag?.gecmis?.length && !s.rp.bag.hata && !s.rpAliniyor) gecmisiAl(o, m);
  },
  rpSun({ s }) { const { r } = secim(s, s.yol[1]); if (r) sun(s, r); },
  // Görseller hazırsa beklenmez: iPhone yazdırmayı dokunuştan hemen sonra ister.
  async rpPdf() { const I = [...document.querySelectorAll('.rp-liste img')]; for (const i of I) i.loading = 'eager'; if (I.some(i => !i.complete)) await Promise.race([Promise.all(I.map(i => i.decode().catch(() => {}))), new Promise(t => setTimeout(t, 8000))]); print(); },
  rpYeni({ s, form, git }) { form({ baslik: 'Hangi ay?', dugme: 'Aç', alanlar: [{ ad: 'ay', etiket: 'Ay', tip: 'month', deger: ayKay(s.bugun.slice(0, 7), -1), zorunlu: 1 }], kaydet(v) { if (!/^\d{4}-\d\d$/.test(v.ay)) throw new Error('Ayı 2026-11 gibi yazın.'); if (v.ay > s.bugun.slice(0, 7)) throw new Error('Gelecek ay için rapor hazırlanamaz.'); git('raporlar', s.marka.id + ':' + v.ay); } }); },
  rpBagla(o) {
    const { s, cagir, form } = o, ay = secim(s, s.yol[1]).ay;
    form({ baslik: 'Erişim anahtarıyla bağla', not: 'Meta’da bu hesap için üretilen anahtarı yapıştırın. Şifreli saklanır, bir daha gösterilmez.', dugme: 'Bağla', alanlar: [{ ad: 'anahtar', etiket: 'Erişim anahtarı', tip: 'password', zorunlu: 1 }, { ad: 'yine', etiket: 'Hesap adı markadakiyle aynı değilse', tip: 'secim', secenek: [['', 'Bağlama, beni uyar'], ['1', 'Yine de bağla']] }],
      async kaydet(v) { const y = await cagir('POST', 'rapor/bagla', { marka: s.marka.id, anahtar: v.anahtar, yine: !!v.yine }); await tazele(o); bildir(`@${y.hesap} bağlandı. ${ayAdi(ay)} verisini alabilirsiniz.`); } });
  },
  async rpAyir(o, b) { if (!b.dataset.emin) { b.dataset.emin = 1; b.textContent = 'Emin misiniz? Alınmış veriler kalır'; return; } await o.cagir('POST', 'rapor/ayir', { marka: o.s.marka.id }); await tazele(o); bildir('Bağlantı kaldırıldı'); },
  async rpCek(o, b) {
    const ay = b.dataset.ay; b.disabled = true; b.textContent = 'Alınıyor…';
    try { const y = await cek(o, o.s.marka.id, ay, y => { b.textContent = y.kalan ? `${y.kalan} gönderi kaldı…` : 'Alınıyor…'; }); await hazirla(o, ay); bildir(y.bitti ? `${ayAdi(ay)} verisi alındı, rapor hazır` : 'Verinin bir bölümü alındı; biraz sonra tekrar deneyin', !y.bitti); }
    catch (e) { await tazele(o); throw e; }
  },
  rpCsv(o, b) { const ay = b.dataset.ay; csvPenceresi(o, ay, async y => { await hazirla(o, y.aylar.includes(ay) ? ay : y.aylar.at(-1)); bildir('Veri eklendi, rapor hazır'); }); },
  rpElle(o, b) {
    const ay = b.dataset.ay, h = o.s.rp?.aylar?.find(x => x.ay === ay)?.hesap || {};
    o.form({ baslik: `${ayAdi(ay)}: elle giriş`, not: 'Bilmediğiniz alanı boş bırakın; boş alan sıfır sayılmaz. Elle girilen değerin üzerine Instagram ya da CSV yazmaz.', dugme: 'Kaydet ve raporu hazırla',
      alanlar: ['takipci', 'erisim', 'goruntulenme', 'etkilesim', 'begeni', 'yorum', 'kaydetme', 'paylasim', 'profil', 'linkTik', 'yeniTakip', 'birakan', ...PAY].map(k => ({ ad: k, etiket: HESAP[k].ad, yarim: 1, deger: h[k]?.d ?? '', ipucu: h[k] ? KAYNAK[h[k].k] : PAY.includes(k) ? 'Yüzde de yazabilirsiniz: %72,4' : HESAP[k].ipucu })),
      async kaydet(_, d, f) { const hesap = {}; for (const [k, v] of Object.entries(f)) { if (!v.trim()) { hesap[k] = null; continue; } hesap[k] = sayiCoz(v); if (PAY.includes(k) && /%/.test(v) && hesap[k] != null) { const t = sayiCoz(f.goruntulenme); if (t == null) throw new Error('Yüzde yazmak için Görüntülenme alanını da doldurun.'); hesap[k] = Math.round(t * hesap[k] / 100); } if (hesap[k] == null) throw new Error(`${HESAP[k].ad}: “${v}” sayı olarak okunamadı. Örneğin 1250 yazın.`); } if (!Object.keys(hesap).length) return; await o.cagir('POST', 'rapor/veri', { marka: o.s.marka.id, ay, k: 'elle', hesap }); await hazirla(o, ay); bildir('Kaydedildi, rapor hazır'); } });
  },
  /** Reklam sonucu elle girilir. Aynı reklam sonra yeniden kaydedilince o günün okuması eklenir, grafik kendiliğinden çizilir. */
  rpReklam(o, b) {
    const { s } = o, ay = b.dataset.ay, r = (s.rp?.aylar?.find(x => x.ay === ay)?.reklamlar || []).find(x => x.id === b.dataset.r) || { m: {} }, yaz = v => v == null ? '' : String(v).replace('.', ','), oku = (v, ad) => { if (!String(v || '').trim()) return null; const n = sayiCoz(v); if (n == null) throw new Error(`${ad}: “${v}” sayı olarak okunamadı.`); return n; };
    const I = s.icerikler.filter(i => i.durum === 'yayinda' && i.ay <= ay && i.ay >= ayKay(ay, -3)).sort((a, c) => (c.tarih || c.ay).localeCompare(a.tarih || a.ay));
    o.form({ baslik: r.id ? 'Reklamı güncelle' : 'Reklam ekle', not: 'Instagram’da Reklamları yönet ekranındaki sayıları yazın. Reklam sürerken arada güncellerseniz raporda gelişimi de çizilir.', dugme: 'Kaydet ve raporu hazırla', alanlar: [
      { ad: 'ad', etiket: 'Reklamın adı', deger: r.ad, ornek: 'Yaz koleksiyonu', zorunlu: 1, yarim: 1 }, { ad: 'icerik', etiket: 'Öne çıkarılan gönderi', tip: 'secim', secenek: [['', 'Seçilmedi'], ...I.map(i => [i.id, i.baslik])], deger: r.icerik || '', yarim: 1 },
      { ad: 'bas', etiket: 'Başlangıç', tip: 'date', deger: r.bas, zorunlu: 1, yarim: 1 }, { ad: 'bit', etiket: 'Bitiş', tip: 'date', deger: r.bit, yarim: 1 },
      { ad: 'harcama', etiket: 'Harcanan', deger: yaz(r.harcama), ornek: '1.250', zorunlu: 1, yarim: 1 }, { ad: 'para', etiket: 'Para birimi', tip: 'secim', secenek: Object.entries(PARA), deger: r.para || 'USD', yarim: 1 }, { ad: 'butce', etiket: 'Bütçe', deger: yaz(r.butce), yarim: 1 },
      ...['goruntulenme', 'erisim', 'profil', 'takip', 'tik', 'mesaj'].map(k => ({ ad: k, etiket: REKLAM[k].ad, deger: r.m[k] ?? '', yarim: 1 }))],
      async kaydet(v, d, f) { const m = {}; for (const k of Object.keys(REKLAM)) { const n = oku(f[k], REKLAM[k].ad); if (n != null) m[k] = n; } await o.cagir('POST', 'rapor/reklam', { marka: s.marka.id, ay, reklam: { ...(r.id ? { id: r.id } : {}), ad: f.ad, icerik: f.icerik || null, bas: f.bas, bit: f.bit || null, para: f.para, harcama: oku(f.harcama, 'Harcanan'), butce: oku(f.butce, 'Bütçe'), m } }); await hazirla(o, ay); bildir('Reklam rapora eklendi'); } });
  },
  async rpReklamSil(o, b) { if (!b.dataset.emin) { b.dataset.emin = 1; b.textContent = 'Emin misiniz?'; return; } await o.cagir('POST', 'rapor/reklam', { marka: o.s.marka.id, ay: b.dataset.ay, sil: b.dataset.r }); await hazirla(o, b.dataset.ay); bildir('Reklam silindi'); },
  async rpUret(o, b) { await hazirla(o, b.dataset.ay); bildir('Rapor hazır. Okuyup düzenleyin, sonra yayımlayın.'); },
  rpKisa(o, b) { const r = o.bul('raporlar', b.dataset.id); if (r?.yayin) kisaPencere(o.s, r, o.link); },
  rpNotlar(o, b) { const r = o.bul('raporlar', b.dataset.id); if (o.s.ekip && r) notPenceresi(o.s, r); },
  async rpPlanla(o, b) {
    const { s, cagir } = o, id = b.dataset.id, r = o.bul('raporlar', id), g = uygula(r.sonuc, r.duzen).find(x => x.id === 'gelecek'), c = g.cumleler.find(x => x.id === b.dataset.c); b.disabled = true;
    // Önerilen gün geçtiyse tarih boş kalır; ay planında görünür.
    // Önceki deneme yarıda kaldıysa taslaklar zaten vardır: iç nottan tanınır, ikinci kez açılmaz.
    const kaynak = `${ayAdi(r.ay)} raporundan: ${c.metin} ${c.dayanak || ''}`.trim(); await o.yenile();
    const var_ = s.icerikler.filter(i => i.ay === g.ay && i.icNot === kaynak);
    const { icerikler } = var_.length ? { icerikler: var_ } : await cagir('POST', `marka/${s.marka.id}/toplu`, { satirlar: c.plan.map(p => ({ baslik: p.baslik, tip: p.tip, ay: g.ay, ...(p.sutun ? { sutun: p.sutun } : {}), ...(p.tarih > s.bugun ? { tarih: p.tarih } : {}), platform: ['Instagram'], icNot: kaynak })) });
    o.koy('raporlar', await cagir('PUT', 'rapor/' + id, { plan: { [c.id]: icerikler.map(i => i.id) } })); await o.yenile(); bildir(`${ayAdi(g.ay)} planına ${icerikler.length} taslak eklendi`);
  },
  async rpGizle(o, b) { await duzenle(o, b.dataset.id, { gizli: { [b.dataset.s]: !!b.dataset.v } }); },
  async rpTablo(o, b) { await duzenle(o, b.dataset.id, { tabloGizli: !!b.dataset.v }); },
  async rpTasi(o, b) { const r = o.bul('raporlar', b.dataset.id), L = uygula(r.sonuc, r.duzen, { gizliler: true }).map(x => x.id).filter(x => x !== 'kapak'), n = L.indexOf(b.dataset.s), y = n + +b.dataset.y; if (y < 0 || y >= L.length) return; [L[n], L[y]] = [L[y], L[n]]; await duzenle(o, r.id, { sira: L }); },
  rpDuzenle(o, b) {
    const r = o.bul('raporlar', b.dataset.id), id = b.dataset.s, x = uygula(r.sonuc, r.duzen, { gizliler: true }).find(y => y.id === id), asil = Object.fromEntries((r.sonuc.slaytlar.find(y => y.id === id).cumleler || []).map(c => [c.id, soz(c)])), C = x.y === 2 && id !== 'gelecek' ? (x.cumleler || []).slice(0, 1) : x.cumleler || [], baslikli = ['kapak', 'gelecek', 'secim'].includes(id);
    o.form({ baslik: SLAYT[id], not: C.length > 1 ? 'Boş bıraktığınız cümle gösterilmez.' : null,
      alanlar: [...(baslikli ? [{ ad: 'baslik', etiket: 'Başlık', deger: x.baslik, ornek: id === 'kapak' ? ayAdi(r.ay) : id === 'secim' ? SLAYT.secim : `${DE[+x.ay.slice(5) - 1]} sırada` }] : []), ...C.map((c, n) => ({ ad: 'c' + n, etiket: n || baslikli ? `Cümle ${n + 1}` : 'Başlık', tip: 'metin', satir: 2, deger: c.gizli ? '' : soz(c), ipucu: c.gizli ? `Gizli: ${asil[c.id]}` : c.yeni ? `Veri değişti. Önerilen yeni cümle: ${c.yeni}` : c.dayanak })), { ad: 'yorum', etiket: 'Yorumunuz', tip: 'metin', satir: 3, deger: x.yorum, ipucu: 'İsteğe bağlı.' }],
      async kaydet(_, d, f) { const v = {}, cumle = {}; for (const [k, t] of Object.entries(f)) { if (k === 'baslik') v.baslik = { [id]: t.trim() }; else if (k === 'yorum') v.yorum = { [id]: t.trim() }; else { const c = C[+k.slice(1)]; cumle[c.id] = !t.trim() ? { gizli: true } : t.trim() === asil[c.id] ? null : { metin: t.trim(), asil: asil[c.id] }; } } if (Object.keys(cumle).length) v.cumle = cumle; if (Object.keys(v).length) await duzenle(o, r.id, v); },
      sil: { etiket: 'İlk hâline dön', uyari: 'Emin misiniz? Düzenlemeniz silinir', yap: () => duzenle(o, r.id, { baslik: { [id]: '' }, yorum: { [id]: '' }, cumle: Object.fromEntries(C.map(c => [c.id, null])) }) } });
  },
  rpNot(o, b) { const r = o.bul('raporlar', b.dataset.id); o.form({ baslik: 'İç not', alanlar: [{ ad: 'icNot', etiket: 'Müşteri görmez', tip: 'metin', satir: 5, deger: r.icNot }], kaydet: v => duzenle(o, r.id, v) }); },
  rpYayimla(o, b) {
    const r = o.bul('raporlar', b.dataset.id), kismi = r.sonuc.kismi, u = r.sonuc.uyarilar;
    pencere(html`<form class="form"><header><h2>${ayAdi(r.ay)} raporunu yayımla</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p>Müşteri raporu şu anki hâliyle görür; sonraki değişiklikler yeniden yayımlayana kadar yansımaz.</p>${u.length ? html`<div class="rp-uyari"><b>Yayımlamadan önce</b>${u.map(x => html`<p>${x}</p>`)}</div>` : ''}<p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">${kismi ? 'Ay bitmeden yayımla' : 'Yayımla'}</button></footer></form>`, { acildi(d, kapat) { d.querySelector('form').onsubmit = async e => { e.preventDefault(); const a = d.querySelector('.ana'); a.disabled = true; try { o.koy('raporlar', await o.cagir('POST', `rapor/${r.id}/yayimla`, { yine: !!kismi })); kapat(); o.ciz(); bildir('Yayımlandı. Müşteri linkinde görünüyor.'); kisaPencere(o.s, o.bul('raporlar', r.id), o.link); } catch (x) { d.querySelector('.form-hata').textContent = x.message; a.disabled = false; } }; } });
  },
  async rpGeri(o, b) { if (!b.dataset.emin) { b.dataset.emin = 1; b.textContent = 'Emin misiniz? Müşteri raporu göremez'; return; } o.koy('raporlar', await o.cagir('POST', `rapor/${b.dataset.id}/geri`, {})); o.ciz(); bildir('Yayından kaldırıldı'); },
  async rpSil(o, b) { if (!b.dataset.emin) { b.dataset.emin = 1; b.textContent = 'Emin misiniz? Veri kalır, düzenleme silinir'; return; } await o.cagir('DELETE', 'rapor/' + b.dataset.id); await tazele(o); bildir('Taslak silindi'); },
  rpAyar(o) {
    const m = o.s.marka, a = m.raporAyar || {}, S = ['erisim', 'goruntulenme', 'etkilesim'];
    o.form({ baslik: 'Rapor ayarı', not: 'Sonraki hesaplamada geçerli olur; yayımlanmış raporlar değişmez.', alanlar: [
      { ad: 'hedef', etiket: 'Ana ölçü', tip: 'secim', secenek: S.map(k => [k, HESAP[k].ad]), deger: a.hedef || 'erisim', ipucu: 'Özet, eğilim ve karşılaştırmalar bu ölçüyle yazılır.', yarim: 1 }, { ad: 'hedefSayi', etiket: 'Aylık hedef', tip: 'number', deger: a.hedefSayi, ipucu: 'Boşsa raporda hedef geçmez.', yarim: 1 },
      { ad: 'reklam', etiket: 'Reklam', tip: 'secim', secenek: [['', 'Yok'], ['var', 'Reklam verilen içerik var']], deger: a.reklam || '', ipucu: 'Varsa raporda sayıların reklamı da içerebileceği yazar.' }],
      async kaydet(v) { o.s.marka = await o.cagir('PUT', 'marka/' + m.id, { raporAyar: { ...a, hedef: v.hedef, hedefSayi: +v.hedefSayi || null, reklam: v.reklam || null } }); o.ciz(); } });
  }
};
