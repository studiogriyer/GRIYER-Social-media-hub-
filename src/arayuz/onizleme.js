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

export function buyuk(t, tip, isaret = []) {
  const c = baglantiCoz(t.url); if (!c) return html`<div class="kare kart"><p>Bağlantı okunamadı.</p></div>`;
  const dikey = tip === 'reel' || tip === 'story', oran = dikey ? '9/16' : c.oran;
  // Durağan görsellerde Drive oynatıcısı yerine görselin kendisi gösterilir; açılmazsa çerçeveye düşülür.
  if (c.video) return html`<div class="kare"><video src="${c.video}" controls playsinline preload="metadata" ${t.kapak ? html`poster="${t.kapak}"` : ''}></video></div>`;
  const duragan = !dikey && (tip === 'post' || tip === 'carousel');
  const g = !gomulebilir && t.kapak ? t.kapak : c.tur === 'gorsel' ? (t.kapak || c.gorsel) : duragan && c.tur === 'drive' ? c.gorsel : (!gomulebilir || !c.cerceve) ? t.kapak : null;
  if (g) return html`<div class="kare" ${c.cerceve && gomulebilir ? html`data-yedek="${c.cerceve}"` : ''}><span class="resim" data-t="${t.id}">${img(g, 'tam', t.baslik)}${isaret.filter(o => o.nokta.t === t.id).map(o => html`<button class="nokta" data-is="nokta" data-o="${o.id}" style="left:${o.nokta.x}%;top:${o.nokta.y}%" aria-label="${o.no}. işaret: ${o.metin}">${o.no}</button>`)}</span>${!gomulebilir && c.cerceve && !duragan ? html`<span class="rozet">${c.ad}: canlı sistemde burada oynar</span>` : ''}</div>`;
  if (c.cerceve && gomulebilir) return html`<div class="kare cerceve ${dikey ? 'dikey' : ''}" style="${oran ? 'aspect-ratio:' + oran : ''}"><iframe src="${c.cerceve}" title="${t.baslik || c.ad}" loading="lazy" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
  return html`<div class="kare kart"><p>${c.ad}</p>${kaynakta(t, c)}</div>`;
}

/** Bir sürümün bütün dosyaları: kaydırmalı, ok tuşlu, kaynağı hep yanında. */
export function sahne(liste, tip, isaret, isaretlenir) {
  if (!liste.length) return html`<div class="sahne"><div class="kare kart"><p>Bu içeriğin görseli henüz eklenmedi.</p></div></div>`;
  const t = liste[0], c = baglantiCoz(t.url) || {};
  return html`<div class="sahne" tabindex="0" aria-label="Önizleme">
    <div class="serit">${liste.map(x => html`<div class="yaprak">${buyuk(x, tip, isaret)}</div>`)}</div>
    ${liste.length > 1 ? html`<button class="ok sol" data-is="kaydir" data-yon="-1" aria-label="Önceki görsel">←</button><button class="ok sag" data-is="kaydir" data-yon="1" aria-label="Sonraki görsel">→</button><span class="sayac">1 / ${liste.length}</span>` : ''}
    <button class="tam-kapat" data-is="tamkapat" aria-label="Tam ekrandan çık">×</button>
  </div><div class="sahne-alt" data-idler="${liste.map(x => x.id).join(' ')}">${kaynakta(t, c)}<button class="dugme" data-is="tamekran">Tam ekran</button>${isaretlenir ? html`<button class="dugme" data-is="isaretle" aria-pressed="false">Görselde işaretle</button>` : ''}<button class="yazi" data-is="kirik" data-id="${t.id}">Açılmıyor mu?</button></div>`;
}

/** Görsel açılmazsa: küçükte yazılı karoya, büyükte çerçeveye düş. */
export function gorselHatasi(e) {
  const i = e.target; if (i.tagName !== 'IMG') return;
  const k = i.closest('.kare'); (i.closest('.resim') || i).remove();
  if (!k) return;
  if (k.dataset.yedek) { k.classList.add('cerceve'); const f = document.createElement('iframe'); f.src = k.dataset.yedek; f.allowFullscreen = true; f.title = 'Önizleme'; k.append(f); }
  else { k.classList.add('kart'); k.textContent = 'Görsel açılamadı.'; }
}

/** Instagram'da nasıl görünür: hesap, oran ve metnin kesildiği yer. */
export function telefonda(i, liste, marka) {
  const m = i.metin || '', kes = m.length > 125 ? Math.max(m.lastIndexOf(' ', 125), 80) : m.length;
  const g = t => { const c = baglantiCoz(t.url), u = t.kapak || c?.gorsel || c?.kucuk; return html`<div class="yaprak">${u ? img(u, '', i.baslik) : html`<span>${c?.ad || 'Görsel yok'}</span>`}</div>`; };
  return html`<div class="telefon ${i.tip === 'reel' || i.tip === 'story' ? 'dikey' : ''}"><div class="tel-ust"><i>${(marka.ad || '?')[0]}</i><b>${marka.hesap || marka.ad}</b></div>
    <div class="tel-gorsel"><div class="serit">${liste.length ? liste.map(g) : html`<div class="yaprak">Görsel yok</div>`}</div>${liste.length > 1 ? html`<span class="sayac">1 / ${liste.length}</span><button class="ok sol" data-is="kaydir" data-yon="-1" aria-label="Önceki görsel">←</button><button class="ok sag" data-is="kaydir" data-yon="1" aria-label="Sonraki görsel">→</button>` : ''}</div>
    <p><b>${marka.hesap || marka.ad}</b> ${m.slice(0, kes)}${kes < m.length ? html`<button class="devam" data-is="devam">… devamı</button><span hidden>${m.slice(kes)}</span>` : ''}</p></div>
    <p class="soluk orta">Akışta metnin yaklaşık ilk 125 karakteri görünür.</p>`;
}
