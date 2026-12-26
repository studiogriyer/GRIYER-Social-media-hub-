// Teslim önizlemeleri. Listede yalnız küçük görsel; gömülü çerçeve yalnız büyük görünümde yüklenir.
import { baglantiCoz } from '../baglanti.js';
import { html, ham } from './yardimci.js';

let gomulebilir = true;
export const gommeKapat = () => { gomulebilir = false; };
const img = (src, sinif, alt) => html`<img src="${src}" class="${sinif}" alt="${alt || ''}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;

export function kucuk(t, sinif = '') {
  if (!t) return html`<span class="kucuk bos ${sinif}"><b>Görsel bekleniyor</b></span>`;
  const c = baglantiCoz(t.url) || { ad: 'Bağlantı' }, g = t.kapak || c.kucuk;
  return html`<span class="kucuk ${sinif}"><b>${c.ad}</b>${g ? img(g, '', t.baslik) : ''}</span>`;
}

const kaynakta = (t, c) => html`<a class="dugme" href="${t.url}" target="_blank" rel="noopener">Kaynağında aç</a>`;

export function buyuk(t, tip) {
  const c = baglantiCoz(t.url); if (!c) return html`<div class="kare kart"><p>Bağlantı okunamadı.</p></div>`;
  const dikey = tip === 'reel' || tip === 'story', oran = dikey ? '9/16' : c.oran;
  // Durağan görsellerde Drive oynatıcısı yerine görselin kendisi gösterilir; açılmazsa çerçeveye düşülür.
  if (c.video) return html`<div class="kare"><video src="${c.video}" controls playsinline preload="metadata" ${t.kapak ? html`poster="${t.kapak}"` : ''}></video></div>`;
  const duragan = !dikey && (tip === 'post' || tip === 'carousel');
  const g = !gomulebilir && t.kapak ? t.kapak : c.tur === 'gorsel' ? (t.kapak || c.gorsel) : duragan && c.tur === 'drive' ? c.gorsel : (!gomulebilir || !c.cerceve) ? t.kapak : null;
  if (g) return html`<div class="kare" ${c.cerceve && gomulebilir ? html`data-yedek="${c.cerceve}"` : ''}>${img(g, 'tam', t.baslik)}${!gomulebilir && c.cerceve && !duragan ? html`<span class="rozet">${c.ad}: canlı sistemde burada oynar</span>` : ''}</div>`;
  if (c.cerceve && gomulebilir) return html`<div class="kare cerceve ${dikey ? 'dikey' : ''}" style="${oran ? 'aspect-ratio:' + oran : ''}"><iframe src="${c.cerceve}" title="${t.baslik || c.ad}" loading="lazy" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
  return html`<div class="kare kart"><p>${c.ad}</p>${kaynakta(t, c)}</div>`;
}

/** Bir sürümün bütün dosyaları: kaydırmalı, ok tuşlu, kaynağı hep yanında. */
export function sahne(liste, tip) {
  if (!liste.length) return html`<div class="sahne"><div class="kare kart"><p>Bu içeriğin görseli henüz eklenmedi.</p></div></div>`;
  const t = liste[0], c = baglantiCoz(t.url) || {};
  return html`<div class="sahne" tabindex="0" aria-label="Önizleme">
    <div class="serit">${liste.map(x => html`<div class="yaprak">${buyuk(x, tip)}</div>`)}</div>
    ${liste.length > 1 ? html`<button class="ok sol" data-is="kaydir" data-yon="-1" aria-label="Önceki görsel">←</button><button class="ok sag" data-is="kaydir" data-yon="1" aria-label="Sonraki görsel">→</button><span class="sayac">1 / ${liste.length}</span>` : ''}
  </div><div class="sahne-alt" data-idler="${liste.map(x => x.id).join(' ')}">${kaynakta(t, c)}<button class="dugme" data-is="tamekran">Tam ekran</button><button class="yazi" data-is="kirik" data-id="${t.id}">Önizleme açılmıyor mu?</button></div>`;
}

/** Görsel açılmazsa: küçükte yazılı karoya, büyükte çerçeveye düş. */
export function gorselHatasi(e) {
  const i = e.target; if (i.tagName !== 'IMG') return;
  const k = i.closest('.kare'); i.remove();
  if (!k) return;
  if (k.dataset.yedek) { k.classList.add('cerceve'); const f = document.createElement('iframe'); f.src = k.dataset.yedek; f.allowFullscreen = true; f.title = 'Önizleme'; k.append(f); }
  else { k.classList.add('kart'); k.textContent = 'Görsel açılamadı.'; }
}

/** Instagram'da nasıl görünür: hesap, oran ve metnin kesildiği yer. */
export function telefonda(i, liste, marka) {
  const t = liste[0], c = t && baglantiCoz(t.url), g = t && (t.kapak || c?.gorsel || c?.kucuk), m = i.metin || '', kisa = m.length > 125;
  return html`<div class="telefon ${i.tip === 'reel' || i.tip === 'story' ? 'dikey' : ''}"><div class="tel-ust"><i>${(marka.ad || '?')[0]}</i><b>${marka.hesap || marka.ad}</b></div>
    <div class="tel-gorsel">${g ? img(g, '', i.baslik) : html`<span>Görsel yok</span>`}${liste.length > 1 ? html`<em>1/${liste.length}</em>` : ''}</div>
    <p><b>${marka.hesap || marka.ad}</b> ${m.slice(0, 125)}${kisa ? html`<span class="soluk">… devamı</span>` : ''}</p></div>
    <p class="soluk orta">İlk 125 karakter akışta görünür; kalanı “devamı”na basınca açılır.</p>`;
}
