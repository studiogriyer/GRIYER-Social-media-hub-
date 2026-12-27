// Aylık rapor ekranı: solda liste, veri kaynağı ve düzenleme; sağda slaytlar. Aynı slaytlar tam ekranda sunulur ve PDF'e basılır.
import { html, ham, bildir, pencere, tarih, kisaTarih, ayAdi, ayKay, AYLAR, TIP } from './yardimci.js';
import { bolum, kapali } from './ekranlar.js';
import { kucuk } from './onizleme.js';
import { HESAP, ICERIK, KAYNAK, istanbul } from '../rapor/sema.js';
import { ayaDogru, uygula, degistiMi, metrikAdi, sayi, kisa, yuzde } from '../rapor/analiz.js';
import { ALANLAR, baytCoz, eslemeBul, gunlukOku, icerikOku, sade, sayiCoz, tabloCoz } from '../rapor/csv.js';

for (const b of ['Ay ay sayılar', 'Bütün gönderiler']) kapali.add(b);
const SLAYT = { kapak: 'Kapak', ozet: 'Ayın özeti', egilim: 'Eğilim', format: 'İçerik türleri', sutun: 'İçerik sütunları', kitle: 'Takipçiler', iyiler: 'Öne çıkanlar', gun: 'Yayın günü', ogrendik: 'Ne öğrendik', kapsam: 'Plan ve yayın', gelecek: 'Gelecek ay' };
const kisaAy = ay => AYLAR[+ay.slice(5) - 1].slice(0, 3);
const git = (s, ...p) => '#' + (s.ekip ? [s.marka.id, ...p] : p).join('.');

/* ---- grafikler: tek vurgu siyah, gerisi gri; değer yazıyla da okunur ---- */
/** Oran çubuğu. Yüzdeyle çizildiği için her genişlikte doğrudur. */
const cubuk = (o, { hedef, soluk } = {}) => html`<svg class="rp-cubuk ${soluk ? 'soluk' : ''}" aria-hidden="true"><rect class="ray" width="100%" height="100%" rx="4"/>${o > 0 ? html`<rect class="dolu" width="${Math.max(1, Math.min(100, o * 100)).toFixed(1)}%" height="100%" rx="4"/>` : ''}${hedef != null ? html`<rect class="hedef" x="${Math.min(99.4, hedef * 100).toFixed(1)}%" width="3" height="100%"/>` : ''}</svg>`;
/** Aylık sütun ya da çizgi. Verisi olmayan ay boşluk kalır; çizgi o ayda kopar. */
function egilimSvg(sr, G, Y, sinif) {
  const N = sr.noktalar, V = N.map(x => x.d).filter(x => x != null), ust = Math.max(...V), alt = sr.cizgi ? Math.min(...V) : 0, pay = 26, tab = 24, h = Y - pay - tab, en = G / N.length;
  const x = n => en * n + en / 2, y = d => pay + h - (ust === alt ? h / 2 : (d - alt) / (ust - alt) * h * (sr.cizgi ? .8 : 1) + (sr.cizgi ? h * .1 : 0)), son = N.length - 1, tepe = N.findIndex(p => p.d === ust);
  // Sık aylarda yalnız son, en yüksek ve ilk değer yazılır; komşu etiketler çakışmasın diye tepe sona bitişikse yalnız son yazılır.
  const yaz = n => N[n].d != null && (en > 58 || n === son || (n === tepe && son - n > 1) || (n === 0 && tepe > 1)), kol = Math.min(44, en * .62);
  const cap = n => n === son && en < 50 ? 'end' : n === 0 && en < 50 ? 'start' : 'middle', cx = n => n === son && en < 50 ? G : n === 0 && en < 50 ? 0 : x(n);
  const isaret = sr.cizgi
    ? html`<path d="${N.map((p, n) => p.d == null ? '' : `${n && N[n - 1].d != null ? 'L' : 'M'}${x(n).toFixed(1)} ${y(p.d).toFixed(1)}`).join('')}" class="cizgi"/>${N.map((p, n) => p.d == null ? '' : html`<circle cx="${x(n)}" cy="${y(p.d)}" r="${n === son ? 5 : 3.5}" class="${n === son ? 'nokta son' : 'nokta'}"/>`)}`
    : N.map((p, n) => p.d == null ? '' : html`<path d="M${x(n) - kol / 2} ${pay + h}V${Math.min(pay + h, y(p.d) + 4)}q0 -4 4 -4h${kol - 8}q4 0 4 4V${pay + h}z" class="${n === son ? 'sutun son' : 'sutun'} ${p.kismi ? 'kismi' : ''}"/>`);
  return html`<svg class="rp-egri ${sinif}" viewBox="0 0 ${G} ${Y}" role="img" aria-label="${sr.etiket}: ${N.map(p => `${ayAdi(p.ay)} ${p.d == null ? 'veri yok' : sayi(p.d)}`).join(', ')}"><line x1="0" x2="${G}" y1="${pay + h}" y2="${pay + h}" class="taban"/>${isaret}
    ${N.map((p, n) => html`<g><title>${ayAdi(p.ay)}: ${p.d == null ? 'veri yok' : sayi(p.d)}</title><rect x="${en * n}" width="${en}" height="${Y}" fill="transparent"/>${yaz(n) ? html`<text x="${cx(n)}" y="${y(p.d) - 9}" text-anchor="${cap(n)}" class="deg">${kisa(p.d)}</text>` : ''}${en > 30 || (son - n) % 2 === 0 ? html`<text x="${x(n)}" y="${Y - 6}" text-anchor="middle" class="${n === son ? 'ay son' : 'ay'}">${kisaAy(p.ay)}</text>` : ''}${p.d == null ? html`<text x="${x(n)}" y="${pay + h - 8}" text-anchor="middle" class="ay">–</text>` : ''}</g>`)}</svg>`;
}
const egri = (sr, yarim) => html`<figure class="rp-grafik"><figcaption>${sr.etiket}, aylara göre</figcaption>${egilimSvg(sr, 640, yarim ? 138 : 250, 'genis')}${egilimSvg(sr, 330, yarim ? 130 : 200, 'dar')}</figure>`;

/* ---- slaytlar ---- */
const fark = (o, ay) => o == null ? '' : html`<span class="rp-fark">${o === 0 ? 'değişmedi' : `${o > 0 ? '↑' : '↓'} ${yuzde(Math.abs(o))}`}<i>${ayaDogru(ayKay(ay, -1))} göre</i></span>`;
const kanit = c => c?.dayanak ? html`<p class="rp-kanit">${c.dayanak}</p>` : '';
const kartlar = (L, sinif = '') => L.length ? html`<ul class="rp-notlar ${sinif}">${L.map(c => html`<li><b>${c.metin}</b>${c.dayanak ? html`<small>${c.dayanak}</small>` : ''}</li>`)}</ul>` : '';
const yorum = s => s.yorum ? html`<p class="rp-yorum">${s.yorum}</p>` : '';
const gorselKutu = (i, G) => i.g?.gid ? (G?.[i.g.gid] ? html`<span class="kucuk"><img src="${G[i.g.gid]}" alt=""></span>` : html`<span class="kucuk"><b>${TIP[i.tip]}</b></span>`) : i.g ? kucuk(i.g) : html`<span class="kucuk"><b>${TIP[i.tip]}</b></span>`;

function grupTablosu(s) {
  const enb = Math.max(...s.satirlar.map(r => r.medyan || 0), 1), kp = s.satirlar.some(r => r.kp != null), pay = s.satirlar.some(r => r.pay != null);
  return html`<div class="rp-tablo"><p class="rp-tablo-ad">İçerik başına ${s.olcu.toLocaleLowerCase('tr')}<small>medyan</small></p>${s.satirlar.map(r => html`<div class="rp-sira ${r.az ? 'az' : ''}"><span class="ad">${r.ad}<small>${r.n ? r.n + ' içerik' + (r.az ? ', örnek az' : '') : 'içerik yok'}${pay && r.pay != null && r.n ? ` · pay ${yuzde(r.pay)}${r.hedef ? `, hedef ${yuzde(r.hedef)}` : ''}` : ''}${kp && r.kp != null ? ` · kaydetme ve paylaşma ${yuzde(r.kp)}` : ''}</small></span><b>${r.medyan == null ? '–' : sayi(r.medyan)}</b>${cubuk((r.medyan || 0) / enb, { soluk: r.az })}</div>`)}</div>`;
}
const GOVDE = {
  ozet: s => html`<div class="rp-sayilar">${s.sayilar.map((x, n) => html`<div class="${n ? '' : 'kara'}"><span>${x.etiket}</span><strong>${kisa(x.d)}</strong>${fark(x.degisim, s.ay)}<small>${[x.not, x.ort3 ? `Üç ay ort. ${kisa(x.ort3)}` : ''].filter(Boolean).join(' · ')}</small></div>`)}</div>${kartlar(s.alt, 'satirda')}${s.not ? html`<p class="rp-dip">${s.not}</p>` : ''}`,
  egilim: s => html`<div class="rp-grafikler">${s.seriler.map(x => egri(x, s.seriler.length > 1))}</div>`,
  format: grupTablosu, sutun: s => html`${grupTablosu(s)}${s.not ? html`<p class="rp-dip">${s.not}</p>` : ''}`,
  gun: s => html`${grupTablosu(s)}<p class="rp-dip">${s.not}</p>`,
  kitle: s => html`<div class="rp-cift">${[['Yaş', s.yas], ['Şehir', s.sehir]].filter(x => x[1].length).map(([ad, l]) => { const e = Math.max(...l.map(x => x.d)); return html`<div class="rp-tablo"><p class="rp-tablo-ad">${ad}</p>${l.map(x => html`<div class="rp-sira"><span class="ad">${x.ad}</span><b>${ad === 'Yaş' ? yuzde(x.pay) : sayi(x.d)}</b>${cubuk(x.d / e)}</div>`)}</div>`; })}</div>`,
  iyiler: (s, G) => html`<ol class="rp-iyiler n${s.icerikler.length}">${s.icerikler.map(i => { const g = html`${gorselKutu(i, G)}<span class="yazi"><b>${i.baslik}</b><small>${TIP[i.tip]} · ${kisaTarih(i.tarih)}</small></span><span class="deger"><strong>${sayi(i.m[s.olcu])}</strong><small>${s.olcuAd.toLocaleLowerCase('tr')}${i.kp != null ? ` · kaydetme ve paylaşma ${yuzde(i.kp)}` : ''}</small></span>`; return html`<li>${i.url ? html`<a href="${i.url}" target="_blank" rel="noopener">${g}</a>` : g}</li>`; })}</ol>${s.zayif ? html`<p class="rp-dip">En az karşılık alan: <b>${s.zayif.baslik}</b>, ${sayi(s.zayif.m[s.olcu])} ${s.olcuAd.toLocaleLowerCase('tr')}.</p>` : ''}`,
  ogrendik: s => kartlar(s.alt, 'izgara'),
  kapsam: s => html`<div class="rp-kapsam"><div class="kara"><strong>${s.yayin}</strong><span>${s.hedef ? `/ ${s.hedef} içerik` : 'içerik'}</span></div><div class="rp-tablo">${s.satirlar.map(r => html`<div class="rp-sira"><span class="ad">${r.ad}</span><b>${r.yayin}${r.hedef ? ` / ${r.hedef}` : ''}</b>${cubuk(r.hedef ? r.yayin / r.hedef : 1)}</div>`)}</div></div>`,
  gelecek: s => html`<div class="rp-gelecek">${s.hepsi.length ? html`<ol class="rp-adimlar">${s.hepsi.map((c, n) => html`<li><i>${n + 1}</i><span><b>${c.metin}</b><small>${c.dayanak}</small></span></li>`)}</ol>` : ''}${s.odak || s.takvim.length ? html`<div class="rp-takvim">${s.odak ? html`<div><span>Ayın odağı</span><p>${s.odak}</p></div>` : ''}${s.takvim.length ? html`<div><span>Takvimde</span>${s.takvim.map(t => html`<p><b>${t.ad}</b> ${kisaTarih(t.tarih)}${t.bitis ? ' – ' + kisaTarih(t.bitis) : ''}${t.yer ? ', ' + t.yer : ''}</p>`)}</div>` : ''}</div>` : ''}</div>`
};
const YAN = new Set(['egilim', 'format', 'sutun', 'gun', 'kitle', 'kapsam']);
function slayt(s, r, G) {
  if (s.id === 'kapak') return html`<section class="rp-s rp-t-kapak" data-s="kapak"><div class="rp-ic"><p class="rp-imza">GRIYER</p><div><h2>${s.baslik || ayAdi(s.ay)}</h2><p class="rp-kapak-alt">${s.marka}</p>${yorum(s)}</div><p class="rp-kapak-dip"><span class="rp-etiket">Aylık sosyal medya raporu</span><span>${s.hesap ? '@' + s.hesap.replace(/^@/, '') : ''}</span></p></div></section>`;
  const C = s.cumleler || [], ilk = C[0], g = s.id === 'gelecek', v = { ...s, ay: s.ay || r.ay, alt: C.slice(1), hepsi: C }, b = g ? (s.baslik || `${ayAdi(s.ay)} için ${C.length ? 'önerilerimiz' : 'takvim'}`) : ilk?.metin || SLAYT[s.id];
  const bas = html`<div class="rp-bas"><h2 class="${b.length > 95 ? 'uzun' : ''}">${b}</h2>${g ? '' : kanit(ilk)}${YAN.has(s.id) ? kartlar(v.alt.slice(0, 3)) : ''}${yorum(s)}</div>`;
  // Ekibin yazdığı uzun metin slaydı taşırmasın diye bütün ölçüler birlikte küçülür.
  const yuk = (s.yorum || '').length + Math.max(0, b.length - 110);
  return html`<section class="rp-s rp-t-${s.id} ${YAN.has(s.id) ? 'yan' : ''} ${yuk > 480 ? 'cok-sik' : yuk > 260 ? 'sik' : ''}" data-s="${s.id}"><div class="rp-ic"><p class="rp-ust"><span class="rp-etiket">${SLAYT[s.id]}</span><span>${r.markaAd} · ${ayAdi(r.ay)}</span></p>${bas}<div class="rp-govde">${GOVDE[s.id](v, G)}</div></div></section>`;
}
const slaytHtml = (r, G) => r.slaytlar.map(x => slayt(x, r, G));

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
  const gizliDugme = html`<button hidden data-is="rpYukle" data-id="${r?.id || ''}"></button>`;
  const sol = s.ekip ? ekipPaneli(s, r, ay) : musteriPaneli(s, r, v);
  const sag = v ? html`<div class="rp-liste">${v.slaytlar.map((x, n) => html`<div class="rp-levha" id="rp-${x.id}"><p class="levha-ad"><b>${n + 1} · ${SLAYT[x.id]}</b><span>16:9</span></p>${slayt(x, v, G)}</div>`)}</div>`
    : html`<div class="kuyu-bos"><div><p>${s.ekip ? `${ayAdi(ay)} raporu henüz hazırlanmadı.` : 'Yayımlanan raporlar burada açılır.'}</p>${s.ekip ? html`<p class="soluk">Veriyi alın ya da yükleyin; slaytlar burada belirir.</p>` : ''}</div></div>`;
  return html`<div class="iki acik rp">${gizliDugme}${sol}<section class="kuyu" aria-label="Rapor slaytları">${sag}</section></div>`;
}
const liste = (s, secili, ek = []) => { const L = [...sirali(s), ...ek].sort((a, b) => b.ay.localeCompare(a.ay)); return L.map(r => html`<a class="satir ${r.id === secili ? 'secili' : ''}" href="${git(s, 'raporlar', r.id)}"><span class="ic"><span class="yazi-kol"><b>${ayAdi(r.ay)}</b>${s.ekip ? '' : html`<small>${tarih(r.yayinTarihi)} tarihinde yayımlandı</small>`}</span></span><span class="deger">${s.ekip ? durum(r) : r.id === secili ? 'açık' : 'Aç'}</span></a>`); };
const durum = r => html`<span class="durum ${r.durum === 'yayinda' ? 'd-yayinda' : ''}">${!r.durum ? 'Veri var' : r.durum !== 'yayinda' ? 'Taslak' : degistiMi(r) ? 'Yayında, değişiklik var' : 'Yayında'}</span>`;
const sunDugmeleri = ana => html`<button class="dugme ${ana ? 'ana' : ''}" data-is="rpSun">Sun</button><button class="dugme" data-is="rpPdf">PDF</button>`;
const tablolar = (v, no) => v?.tablo ? [
  v.tablo.aylar.length > 1 ? bolum(no++, 'Ay ay sayılar', html`<div class="rp-kaydir"><table><thead><tr><th>Ay</th>${['erisim', 'goruntulenme', 'etkilesim', 'takipci'].map(k => html`<th>${HESAP[k].ad}</th>`)}</tr></thead><tbody>${[...v.tablo.aylar].reverse().map(a => html`<tr><th>${kisaAy(a.ay)} ${a.ay.slice(0, 4)}</th>${['erisim', 'goruntulenme', 'etkilesim', 'takipci'].map(k => html`<td>${a[k] == null ? 'veri yok' : sayi(a[k])}</td>`)}</tr>`)}</tbody></table></div>`, `${v.tablo.aylar.length} ay`) : '',
  v.tablo.icerikler.length ? bolum(no++, 'Bütün gönderiler', html`<div class="rp-kaydir"><table><thead><tr><th>Gönderi</th>${['erisim', 'etkilesim', 'kaydetme', 'paylasim'].map(k => html`<th>${ICERIK[k]}</th>`)}</tr></thead><tbody>${v.tablo.icerikler.map(i => html`<tr><th>${i.url ? html`<a href="${i.url}" target="_blank" rel="noopener">${i.baslik}</a>` : i.baslik}<small>${kisaTarih(i.tarih)} · ${TIP[i.tip]}</small></th>${['erisim', 'etkilesim', 'kaydetme', 'paylasim'].map(k => html`<td>${i.m[k] == null ? '–' : sayi(i.m[k])}</td>`)}</tr>`)}</tbody></table></div>`, `${v.tablo.icerikler.length} gönderi`) : ''] : '';

function musteriPaneli(s, r, v) {
  if (!r) return html`<article class="sayfa panel"><header class="panel-ust"><h1>Raporlar</h1><p class="soluk">İlk raporunuz yayımlandığında burada olacak. Her ay başında önceki ayın sonuçlarını sunum olarak paylaşıyoruz.</p></header></article>`;
  let no = 1; return html`<article class="sayfa panel"><header class="panel-ust"><div class="panel-ad"><h1>${ayAdi(r.ay)} raporu</h1></div><div class="araclar">${sunDugmeleri(true)}</div></header>
    ${bolum(no++, 'Raporlar', liste(s, r.id), `${s.raporlar.length} ay`)}${tablolar(v, no)}</article>`;
}

function ekipPaneli(s, r, ay) {
  const K = s.rp?.marka === s.marka.id ? s.rp : null, kay = K?.aylar.find(x => x.ay === ay), bag = K?.bag, S = r ? uygula(r.sonuc, r.duzen, { gizliler: true }) : [], deg = r && degistiMi(r), yayinda = r?.durum === 'yayinda', id = r?.id || '';
  const verili = (K?.aylar || []).filter(a => !s.raporlar.some(x => x.ay === a.ay)).slice(0, 6).map(a => ({ id: s.marka.id + ':' + a.ay, ay: a.ay })); let no = 1;
  const kaynakSatiri = (ad, alt, dugme) => html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>${ad}</b><small>${alt}</small></span></span><span class="deger">${dugme}</span></div>`;
  return html`<article class="sayfa panel"><header class="panel-ust"><div class="panel-ad"><h1>${ayAdi(ay)} raporu</h1>${r ? durum(r) : html`<span class="rozetcik">Hazırlanmadı</span>`}</div>
      <div class="araclar">${r ? html`${!yayinda || deg ? html`<button class="dugme ana" data-is="rpYayimla" data-id="${id}">${yayinda ? 'Değişikliği yayımla' : 'Müşteriye yayımla'}</button>` : ''}${sunDugmeleri(false)}` : kay ? html`<button class="dugme ana" data-is="rpUret" data-ay="${ay}">Raporu hazırla</button>` : ''}</div>
      ${r ? html`<small>${yayinda ? `${tarih(r.yayin.yayinTarihi)} tarihinde ${r.yayimlayan || 'ekip'} yayımladı, sürüm ${r.yayin.surum}.` : 'Müşteri bu raporu siz yayımlayana kadar görmez.'}</small>` : ''}</header>
    ${bolum(no++, 'Raporlar', html`${liste(s, r?.id || s.marka.id + ':' + ay, verili)}${s.raporlar.length + verili.length ? '' : html`<p class="soluk">Henüz rapor yok.</p>`}<button class="dugme" data-is="rpYeni">+ Başka ay</button>`, `${s.raporlar.length} rapor`)}
    ${bolum(no++, 'Veri', !K ? html`<p class="soluk">Kaynak bilgisi alınıyor…</p>` : html`
      ${kaynakSatiri('Instagram', bag ? html`@${bag.hesap}${bag.gunluk ? ` · son okuma ${kisaTarih(bag.gunluk)}` : ' · bağlı'}` : K.sifreHazir ? 'Bağlı değil. Bir kez bağlayın, her ay kendiliğinden gelsin.' : 'Sunucuda IG_SIFRE tanımlı değil; kurulum belgesine bakın.', bag ? html`<button class="dugme" data-is="rpCek" data-ay="${ay}">${kay?.cekim?.bitti ? 'Yeniden al' : 'Bu ayı al'}</button>` : K.sifreHazir ? html`<button class="dugme" data-is="rpBagla">Bağla</button>` : '')}
      ${bag?.hata ? html`<p class="uyari">${bag.hata}</p>` : ''}
      ${kaynakSatiri('Meta Business Suite dosyası', 'İçerik ya da genel bakış dışa aktarımı (CSV)', html`<button class="dugme" data-is="rpCsv" data-ay="${ay}">Yükle</button>`)}
      ${kaynakSatiri('Elle giriş', 'Takipçi, erişim ve diğer hesap sayıları', html`<button class="dugme" data-is="rpElle" data-ay="${ay}">Gir</button>`)}
      ${kay ? html`<div class="rp-veri"><b>${ayAdi(ay)} verisi</b><dl>${Object.keys(HESAP).filter(k => kay.hesap[k]).map(k => html`<div><dt>${HESAP[k].ad}</dt><dd>${sayi(kay.hesap[k].d)}<small>${KAYNAK[kay.hesap[k].k]}, ${kisaTarih(kay.hesap[k].z)}</small></dd></div>`)}<div><dt>Gönderi ve hikâye</dt><dd>${kay.icerik || 'yok'}</dd></div></dl></div>` : html`<p class="soluk">${ayAdi(ay)} için henüz veri yok.</p>`}
      ${kay?.cekim && !kay.cekim.bitti ? html`<p class="uyari">Instagram verisi yarım kaldı. “Bu ayı al” kaldığı yerden sürdürür.</p>` : ''}
      ${r?.sonuc.uyarilar.length ? html`<div class="rp-uyari"><b>Kontrol edin</b>${r.sonuc.uyarilar.map(u => html`<p>${u}</p>`)}</div>` : ''}
      <div class="araclar">${r ? html`<button class="dugme" data-is="rpUret" data-ay="${ay}">Raporu yeniden hesapla</button>` : ''}${bag ? html`<button class="yazi" data-is="rpAyir">Instagram bağlantısını kaldır</button>` : ''}</div>`, kay ? 'hazır' : 'veri yok')}
    ${r ? html`${bolum(no++, 'Slaytlar', html`<div class="rp-duzen">${S.map((x, n) => { const c = (x.cumleler || []).filter(y => !y.gizli), d = c.some(y => y.duzenli) || x.yorum || x.baslik; return html`<div class="satir ${x.gizli ? 'gizlendi' : ''}"><button class="ic" data-is="rpGoster" data-s="${x.id}"><span class="yazi-kol"><b>${SLAYT[x.id]}</b><small>${x.id === 'kapak' ? x.baslik || ayAdi(ay) : c[0]?.metin || 'Metin yok'}${d ? ' · düzenlendi' : ''}</small></span></button><span class="rp-eylem">${x.id === 'kapak' ? '' : html`<button class="simge" data-is="rpTasi" data-id="${id}" data-s="${x.id}" data-y="-1" aria-label="${SLAYT[x.id]} yukarı" ${n < 2 ? ham('disabled') : ''}>↑</button><button class="simge" data-is="rpTasi" data-id="${id}" data-s="${x.id}" data-y="1" aria-label="${SLAYT[x.id]} aşağı" ${n === S.length - 1 ? ham('disabled') : ''}>↓</button>`}<button class="yazi" data-is="rpDuzenle" data-id="${id}" data-s="${x.id}">Düzenle</button>${x.id === 'kapak' ? '' : html`<button class="yazi" data-is="rpGizle" data-id="${id}" data-s="${x.id}" data-v="${x.gizli ? '' : 1}">${x.gizli ? 'Göster' : 'Gizle'}</button>`}</span></div>`; })}</div>`, `${S.filter(x => !x.gizli).length} slayt`)}
    ${bolum(no++, 'İç not', html`<p class="${r.icNot ? 'oku' : 'soluk'}">${r.icNot || 'Müşteri görmez.'}</p><button class="dugme" data-is="rpNot" data-id="${id}">${r.icNot ? 'Düzenle' : 'Yaz'}</button>`, r.icNot ? 'yazıldı' : 'boş')}` : ''}
    ${bolum(no++, 'Bu markanın rapor ayarı', html`<p class="soluk">${ayarOzeti(s.marka.raporAyar)}</p><div class="araclar"><button class="dugme" data-is="rpAyar">Düzenle</button>${yayinda ? html`<button class="yazi" data-is="rpGeri" data-id="${id}">Yayından kaldır</button>` : r ? html`<button class="yazi" data-is="rpSil" data-id="${id}">Taslağı sil</button>` : ''}</div>`)}
    ${r ? tablolar(goruntu(s, r), no) : ''}</article>`;
}
const ayarOzeti = (a = {}) => `Ana ölçü: ${metrikAdi(a.hedef || 'erisim').toLocaleLowerCase('tr')}${a.hedefSayi ? `, aylık hedef ${sayi(a.hedefSayi)}` : ', sayısal hedef yok'}.`;

/* ---- sunum ---- */
function sun(s, r) {
  const v = goruntu(s, r), d = document.createElement('dialog'); d.className = 'rp-sunum'; d.setAttribute('aria-label', ayAdi(v.ay) + ' raporu, sunum');
  d.innerHTML = html`<div class="rp-sahne" tabindex="-1"><div class="rp-film">${slaytHtml(v, s.rpG?.[r.id])}</div><nav><button data-y="-1" aria-label="Önceki slayt">←</button><span class="rp-sayac" aria-live="polite"></span><button data-y="1" aria-label="Sonraki slayt">→</button><button data-kapat aria-label="Sunumu kapat">×</button></nav></div>`.s;
  for (const i of d.querySelectorAll('img')) i.loading = 'eager';
  document.body.append(d); d.showModal();
  const sahne = d.firstElementChild, film = sahne.firstElementChild, L = [...film.children], dikey = () => matchMedia('(max-width:720px)').matches; let n = 0, bas = null;
  const goster = y => { n = Math.max(0, Math.min(L.length - 1, y)); L.forEach((x, k) => { x.classList.toggle('acik', k === n); x.inert = !dikey() && k !== n; }); d.querySelector('.rp-sayac').textContent = `${n + 1} / ${L.length}`; if (dikey()) L[n].scrollIntoView({ block: 'start' }); };
  const kapat = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); d.close(); d.remove(); removeEventListener('resize', yenile); };
  const yenile = () => goster(n), git2 = y => goster(n + y);
  d.addEventListener('keydown', e => { const y = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (e.key === ' ' && e.target.closest('button,a')) return; if (y) { e.preventDefault(); git2(y); } else if (e.key === 'Home') goster(0); else if (e.key === 'End') goster(L.length - 1); else if (e.key === 'f') tam(); });
  d.addEventListener('cancel', e => { e.preventDefault(); kapat(); });
  d.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (b?.dataset.y) git2(+b.dataset.y); else if (b) kapat(); else if (!dikey() && !e.target.closest('a')) git2(e.clientX < innerWidth / 3 ? -1 : 1); });
  sahne.addEventListener('touchstart', e => { bas = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  sahne.addEventListener('touchend', e => { if (!bas || dikey()) return; const x = e.changedTouches[0].clientX - bas[0], y = e.changedTouches[0].clientY - bas[1]; bas = null; if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y)) { e.preventDefault(); git2(x < 0 ? 1 : -1); } });
  film.addEventListener('scroll', () => { if (!dikey()) return; const y = film.scrollTop + film.clientHeight / 2, k = L.findLastIndex(x => x.offsetTop <= y); if (k >= 0 && k !== n) { n = k; d.querySelector('.rp-sayac').textContent = `${n + 1} / ${L.length}`; } }, { passive: true });
  let tamdi = false; const tam = () => sahne.requestFullscreen?.().then(() => { tamdi = true; }).catch(() => {});
  sahne.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && tamdi && d.open) kapat(); });
  addEventListener('resize', yenile); goster(0); sahne.focus(); if (!dikey()) tam();
}
/* Yazdırma: her slayt bir sayfa. Tarayıcının kendi yazdır komutu da aynı çıktıyı verir. */
let baskiHazirla = null;
if (typeof addEventListener === 'function') {
  addEventListener('beforeprint', () => { const L = document.querySelectorAll('main .rp-liste .rp-s'); if (!L.length) return; const k = document.createElement('div'); k.className = 'rp-baski'; for (const x of L) k.append(x.cloneNode(true)); document.body.append(k); document.documentElement.classList.add('rp-basiliyor'); baskiHazirla = document.title; });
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
      return html`<div class="rp-dosya"><b>${p.ad}</b>${p.ic ? html`<p>${I.length} gönderi okundu${Object.keys(A).length ? ': ' + Object.entries(A).sort().map(([a, k]) => `${ayAdi(a)} ${k}`).join(', ') : ''}.</p>${p.ic.atlanan.tarihsiz ? html`<p class="uyari">${p.ic.atlanan.tarihsiz} satırın tarihi okunamadı, alınmayacak.</p>` : ''}${p.ic.atlanan.facebook ? html`<p>${p.ic.atlanan.facebook} Facebook satırı atlandı.</p>` : ''}${p.ic.tarihBelirsiz ? html`<p class="uyari">Tarihler gün/ay ya da ay/gün olabilir; aşağıdaki dağılımı kontrol edin.</p>` : ''}${sf ? html`<p class="uyari">Sayı sütunları tanınmadı. Aşağıdan eşleyin.</p>` : ''}
        <details ${sf || !I.length || esleme?.[p.ad] ? ham('open') : ''}><summary>Sütun eşlemesi</summary><div class="alanlar">${Object.entries(ALANLAR).map(([k, t]) => html`<div class="alan yarim"><label>${t}<select data-dosya="${p.ad}" data-alan="${k}"><option value="">Dosyada yok</option>${p.ic.basliklar.map((b, m) => b ? html`<option value="${m}" ${p.ic.esleme[k] === m ? ham('selected') : ''}>${b}</option>` : '')}</select></label></div>`)}</div></details>` : ''}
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
export const raporEylem = {
  async rpYukle({ s, cagir, ciz, bul }, b) {
    if (s.rpBekle) return; s.rpBekle = true; const m = s.marka.id, id = b.dataset.id;
    try {
      if (s.ekip && s.rp?.marka !== m) { const y = await cagir('GET', 'rapor/kaynak/' + m); s.rp = { marka: m, ...y }; }
      const r = id && bul('raporlar', id); if (r && !s.rpG?.[id]) { const g = gidler(goruntu(s, r)) ? await cagir('GET', `rapor/${id}/gorseller`) : {}; s.rpG = { ...s.rpG, [id]: g }; }
    } catch (e) { bildir(e.message, true); if (s.ekip && s.rp?.marka !== m) s.rp = { marka: m, sifreHazir: false, bag: null, aylar: [] }; if (id) s.rpG = { ...s.rpG, [id]: s.rpG?.[id] || {} }; } finally { s.rpBekle = false; }
    if (s.marka?.id === m && s.yol[0] === 'raporlar') ciz();
  },
  rpSun({ s }) { const { r } = secim(s, s.yol[1]); if (r) sun(s, r); },
  async rpPdf() { const I = [...document.querySelectorAll('.rp-liste img')]; for (const i of I) i.loading = 'eager'; await Promise.race([Promise.all(I.map(i => i.decode().catch(() => {}))), new Promise(t => setTimeout(t, 8000))]); print(); },
  rpGoster(_, b) { const x = document.getElementById('rp-' + b.dataset.s); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); else bildir('Bu slayt gizli'); },
  rpYeni({ s, form, git }) { form({ baslik: 'Hangi ay?', dugme: 'Aç', alanlar: [{ ad: 'ay', etiket: 'Ay', tip: 'month', deger: ayKay(s.bugun.slice(0, 7), -1), zorunlu: 1 }], kaydet(v) { if (!/^\d{4}-\d\d$/.test(v.ay)) throw new Error('Ayı 2026-11 gibi yazın.'); if (v.ay > s.bugun.slice(0, 7)) throw new Error('Gelecek ay için rapor hazırlanamaz.'); git('raporlar', s.marka.id + ':' + v.ay); } }); },
  rpBagla(o) {
    const { s, cagir, form } = o, ay = secim(s, s.yol[1]).ay;
    form({ baslik: 'Instagram hesabını bağla', not: 'Meta uygulamasında bu hesap için üretilen erişim anahtarını yapıştırın. Adımlar docs/RAPOR.md belgesinde. Anahtar şifreli saklanır ve bir daha gösterilmez.', dugme: 'Bağla', alanlar: [{ ad: 'anahtar', etiket: 'Erişim anahtarı', tip: 'password', zorunlu: 1 }, { ad: 'yine', etiket: 'Hesap adı markadakiyle aynı değilse', tip: 'secim', secenek: [['', 'Bağlama, beni uyar'], ['1', 'Yine de bağla']] }],
      async kaydet(v) { const y = await cagir('POST', 'rapor/bagla', { marka: s.marka.id, anahtar: v.anahtar, yine: !!v.yine }); await tazele(o); bildir(`@${y.hesap} bağlandı. ${ayAdi(ay)} verisini alabilirsiniz.`); } });
  },
  async rpAyir(o, b) { if (!b.dataset.emin) { b.dataset.emin = 1; b.textContent = 'Emin misiniz? Alınmış veriler kalır'; return; } await o.cagir('POST', 'rapor/ayir', { marka: o.s.marka.id }); await tazele(o); bildir('Bağlantı kaldırıldı'); },
  async rpCek(o, b) {
    const ay = b.dataset.ay; b.disabled = true; b.textContent = 'Alınıyor…';
    try { let y, son = Infinity; for (let n = 0; n < 12; n++) { y = await o.cagir('POST', 'rapor/cek', { marka: o.s.marka.id, ay }); if (y.bitti || (n > 1 && y.kalan >= son)) break; son = y.kalan || Infinity; b.textContent = y.kalan ? `Alınıyor, ${y.kalan} gönderi kaldı…` : 'Alınıyor…'; } await hazirla(o, ay); bildir(y.bitti ? `${ayAdi(ay)} verisi alındı, rapor hazır` : 'Verinin bir bölümü alındı; biraz sonra yeniden deneyin', !y.bitti); }
    catch (e) { await tazele(o); throw e; }
  },
  rpCsv(o, b) { const ay = b.dataset.ay; csvPenceresi(o, ay, async y => { await hazirla(o, y.aylar.includes(ay) ? ay : y.aylar.at(-1)); bildir('Veri eklendi, rapor hazır'); }); },
  rpElle(o, b) {
    const ay = b.dataset.ay, h = o.s.rp?.aylar?.find(x => x.ay === ay)?.hesap || {};
    o.form({ baslik: `${ayAdi(ay)}: elle giriş`, not: 'Bilmediğiniz alanı boş bırakın; boş alan sıfır sayılmaz. Elle girilen değerin üzerine Instagram ya da CSV yazmaz.', dugme: 'Kaydet ve raporu hazırla',
      alanlar: ['takipci', 'erisim', 'goruntulenme', 'etkilesim', 'begeni', 'yorum', 'kaydetme', 'paylasim', 'profil', 'linkTik', 'yeniTakip', 'birakan'].map(k => ({ ad: k, etiket: HESAP[k].ad, yarim: 1, deger: h[k]?.d ?? '', ipucu: h[k] ? KAYNAK[h[k].k] : HESAP[k].ipucu })),
      async kaydet(_, d, f) { const hesap = {}; for (const [k, v] of Object.entries(f)) { if (!v.trim()) { hesap[k] = null; continue; } hesap[k] = sayiCoz(v); if (hesap[k] == null) throw new Error(`${HESAP[k].ad}: “${v}” sayı olarak okunamadı.`); } if (!Object.keys(hesap).length) return; await o.cagir('POST', 'rapor/veri', { marka: o.s.marka.id, ay, k: 'elle', hesap }); await hazirla(o, ay); bildir('Kaydedildi, rapor hazır'); } });
  },
  async rpUret(o, b) { await hazirla(o, b.dataset.ay); bildir('Rapor hazır. Okuyup düzenleyin, sonra yayımlayın.'); },
  async rpGizle(o, b) { await duzenle(o, b.dataset.id, { gizli: { [b.dataset.s]: !!b.dataset.v } }); },
  async rpTasi(o, b) { const r = o.bul('raporlar', b.dataset.id), L = uygula(r.sonuc, r.duzen, { gizliler: true }).map(x => x.id).filter(x => x !== 'kapak'), n = L.indexOf(b.dataset.s), y = n + +b.dataset.y; if (y < 0 || y >= L.length) return; [L[n], L[y]] = [L[y], L[n]]; await duzenle(o, r.id, { sira: L }); },
  rpDuzenle(o, b) {
    const r = o.bul('raporlar', b.dataset.id), id = b.dataset.s, x = uygula(r.sonuc, r.duzen, { gizliler: true }).find(y => y.id === id), asil = Object.fromEntries((r.sonuc.slaytlar.find(y => y.id === id).cumleler || []).map(c => [c.id, c.metin])), C = x.cumleler || [], baslikli = ['kapak', 'gelecek'].includes(id);
    o.form({ baslik: SLAYT[id], not: C.length ? 'Boş bıraktığınız cümle gösterilmez. İlk cümle slaydın büyük mesajıdır.' : null,
      alanlar: [...(baslikli ? [{ ad: 'baslik', etiket: 'Başlık', deger: x.baslik, ornek: id === 'kapak' ? ayAdi(r.ay) : `${ayAdi(x.ay)} için önerilerimiz` }] : []), ...C.map((c, n) => ({ ad: 'c' + n, etiket: n || baslikli ? `Cümle ${n + 1}` : 'Ana mesaj', tip: 'metin', satir: 2, deger: c.gizli ? '' : c.metin, ipucu: c.gizli ? `Gizli: ${asil[c.id]}` : c.yeni ? `Veri değişti; kuralın yeni cümlesi: ${c.yeni}` : c.dayanak })), { ad: 'yorum', etiket: 'Yorumunuz', tip: 'metin', satir: 3, deger: x.yorum, ipucu: 'İsteğe bağlı. Slaytta ayrı bir kutuda görünür.' }],
      async kaydet(_, d, f) { const v = {}, cumle = {}; for (const [k, t] of Object.entries(f)) { if (k === 'baslik') v.baslik = { [id]: t.trim() }; else if (k === 'yorum') v.yorum = { [id]: t.trim() }; else { const c = C[+k.slice(1)]; cumle[c.id] = !t.trim() ? { gizli: true } : t.trim() === asil[c.id] ? null : { metin: t.trim(), asil: asil[c.id] }; } } if (Object.keys(cumle).length) v.cumle = cumle; if (Object.keys(v).length) await duzenle(o, r.id, v); },
      sil: { etiket: 'İlk hâline dön', uyari: 'Emin misiniz? Düzenlemeniz silinir', yap: () => duzenle(o, r.id, { baslik: { [id]: '' }, yorum: { [id]: '' }, cumle: Object.fromEntries(C.map(c => [c.id, null])) }) } });
  },
  rpNot(o, b) { const r = o.bul('raporlar', b.dataset.id); o.form({ baslik: 'İç not', alanlar: [{ ad: 'icNot', etiket: 'Müşteri görmez', tip: 'metin', satir: 5, deger: r.icNot }], kaydet: v => duzenle(o, r.id, v) }); },
  rpYayimla(o, b) {
    const r = o.bul('raporlar', b.dataset.id), kismi = r.sonuc.kismi, u = r.sonuc.uyarilar;
    pencere(html`<form class="form"><header><h2>${ayAdi(r.ay)} raporunu yayımla</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p>Müşteri raporu şu anki hâliyle görür. Sonraki düzenlemeler siz yeniden yayımlayana kadar ona yansımaz.</p>${u.length ? html`<div class="rp-uyari"><b>Yayımlamadan önce</b>${u.map(x => html`<p>${x}</p>`)}</div>` : ''}<p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">${kismi ? 'Ay bitmeden yayımla' : 'Yayımla'}</button></footer></form>`, { acildi(d, kapat) { d.querySelector('form').onsubmit = async e => { e.preventDefault(); const a = d.querySelector('.ana'); a.disabled = true; try { o.koy('raporlar', await o.cagir('POST', `rapor/${r.id}/yayimla`, { yine: !!kismi })); kapat(); o.ciz(); bildir('Yayımlandı. Müşteri linkinde görünüyor.'); } catch (x) { d.querySelector('.form-hata').textContent = x.message; a.disabled = false; } }; } });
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
