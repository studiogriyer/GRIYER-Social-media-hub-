// Teslim önizlemeleri. Listede yalnız küçük görsel; gömülü çerçeve yalnız büyük görünümde yüklenir.
import { baglantiCoz } from '../baglanti.js';
import { html, ham } from './yardimci.js';

let gomulebilir = true;
export const gommeKapat = () => { gomulebilir = false; };
const img = (src, sinif, alt) => html`<img src="${src}" class="${sinif}" alt="${alt || ''}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;

/** Ekranda önizlenen dosyalar; “Büyüt” ve yedek çerçeve buradan bulur. */
export const acik = new Map();
const kapakOf = t => t.kapak || t.onKapak;

export function kucuk(t, sinif = '') {
  if (!t) return html`<span class="kucuk bos ${sinif}"><b>Görsel bekleniyor</b></span>`;
  const c = baglantiCoz(t.url) || { ad: 'Link' }, g = kapakOf(t) || c.kucuk;
  return html`<span class="kucuk ${sinif}"><b>${c.ad}</b>${g ? img(g, '', t.baslik) : ''}</span>`;
}

const kaynakta = (t, c) => html`<a class="dugme" href="${t.url}" target="_blank" rel="noopener">Kaynağında aç</a>`;

/** Gömülü çerçeve: adresi ancak ekrana girince yüklenir. Altında kapak ve durum yazısı bekler; yanıt gelmezse yardım görünür. */
function cerceve(t, c, dikey) {
  const oran = t.oran || (dikey ? '9/16' : c.oran), k = kapakOf(t) || c.kucuk;
  return html`<div class="kare cerceve ${oran ? 'oranli' : ''}" style="${oran ? '--oran:' + oran : ''}"><div class="bekle">${k ? img(k, 'fon') : ''}<p class="bekle-ilk">${c.ad} açılıyor…</p><div class="bekle-gec"><p>${c.ad} yanıt vermedi. İnternet bağlantınız ya da şirket ağınız engelliyor olabilir.</p><span>${kaynakta(t, c)}<button class="dugme" data-is="yenidenDene">Tekrar dene</button></span></div></div>
    <iframe data-src="${c.cerceve}" title="${t.baslik || c.ad}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>${c.kaydirir && !dikey ? html`<button class="kalkan" data-is="buyut" data-id="${t.id}"><span>Büyütüp gezin</span></button>` : ''}</div>`;
}
const kart = (t, c) => html`<div class="kare kart"><b>${c.ad}</b>${gomulebilir || !c.cerceve ? c.neden ? html`<p>${c.neden}</p>` : '' : html`<p>Canlı sistemde burada açılır.</p>`}${kaynakta(t, c)}</div>`;

export function buyuk(t, tip, isaret = []) {
  const c = baglantiCoz(t.url); if (!c) return html`<div class="kare kart"><p>Link okunamadı.</p></div>`;
  const dikey = tip === 'reel' || tip === 'story', kapak = kapakOf(t); acik.set(String(t.id), t);
  // #t: iPhone kapağı olmayan videoda ilk kareyi ancak böyle gösterir.
  if (c.video) return html`<div class="kare" data-t="${t.id}"><video src="${c.video}${kapak || c.video.includes('#') ? '' : '#t=0.001'}" controls playsinline preload="metadata" ${kapak ? html`poster="${kapak}"` : ''}></video></div>`;
  // Durağan görsellerde Drive oynatıcısı yerine görselin kendisi gösterilir; açılmazsa çerçeveye düşülür.
  const duragan = !dikey && !t.video && (tip === 'post' || tip === 'carousel');
  const g = !gomulebilir && kapak ? kapak : c.tur === 'gorsel' ? (t.kapak || c.gorsel) : duragan && c.tur === 'drive' ? c.gorsel : (!gomulebilir || !c.cerceve) ? kapak : null;
  if (g) return html`<div class="kare" data-t="${t.id}"><span class="resim" data-t="${t.id}">${img(g, 'tam', t.baslik)}${isaret.filter(o => o.nokta.t === t.id).map(o => html`<button class="nokta" data-is="nokta" data-o="${o.id}" style="left:${o.nokta.x}%;top:${o.nokta.y}%" aria-label="${o.no}. işaret: ${o.metin}">${o.no}</button>`)}</span>${!gomulebilir && c.cerceve && !duragan ? html`<span class="rozet">${c.ad}: canlı sistemde burada ${c.kaydirir ? 'açılır' : 'oynar'}</span>` : c.neden ? html`<a class="rozet" href="${t.url}" target="_blank" rel="noopener">${c.ad} · ayrı sekmede aç</a>` : ''}</div>`;
  return c.cerceve && gomulebilir ? cerceve(t, c, dikey) : kart(t, c);
}

/** Çerçeveleri ekrana girdikçe yükler. Tarayıcı başka sitenin hatasını bildirmez; bu yüzden yalnız “hiç yanıt gelmedi” ayırt edilir. */
const SURE = 12000;
export function baslatCerceve(k) {
  const f = k.querySelector('iframe'); clearTimeout(k.sayac); k.classList.remove('acildi', 'gec');
  f.onload = () => { clearTimeout(k.sayac); k.classList.remove('gec'); k.classList.add('acildi'); };
  f.src = f.dataset.src; k.sayac = setTimeout(() => k.classList.add('gec'), SURE);
}
const goz = globalThis.IntersectionObserver && new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { goz.unobserve(x.target); baslatCerceve(x.target); } }, { threshold: .01 });
export const izle = kok => kok.querySelectorAll('iframe[data-src]:not([src])').forEach(f => goz ? goz.observe(f.closest('.kare')) : baslatCerceve(f.closest('.kare')));

/** Bir sürümün bütün dosyaları: kaydırmalı, ok tuşlu, kaynağı hep yanında. */
export function sahne(liste, tip, isaret, isaretlenir) {
  if (!liste.length) return html`<div class="sahne"><div class="kare kart"><p>Bu içeriğin görseli henüz eklenmedi.</p></div></div>`;
  const t = liste[0], c = baglantiCoz(t.url) || {};
  return html`<div class="sahne" tabindex="0" aria-label="Önizleme" data-imza="${JSON.stringify([tip, liste.map(x => [x.id, x.url, x.kapak, x.onKapak, x.oran])])}">
    <div class="serit">${liste.map(x => html`<div class="yaprak">${buyuk(x, tip, isaret)}</div>`)}</div>
    ${liste.length > 1 ? html`<button class="ok sol" data-is="kaydir" data-yon="-1" aria-label="Önceki görsel">←</button><button class="ok sag" data-is="kaydir" data-yon="1" aria-label="Sonraki görsel">→</button><span class="sayac">1 / ${liste.length}</span>` : ''}
    <button class="tam-kapat" data-is="tamkapat" aria-label="Tam ekrandan çık">×</button>
  </div><div class="sahne-alt" data-idler="${liste.map(x => x.id).join(' ')}">${kaynakta(t, c)}<button class="dugme" data-is="tamekran">Tam ekran</button>${isaretlenir ? html`<button class="dugme" data-is="isaretle" aria-pressed="false">Görselde işaretle</button>` : ''}<button class="yazi" data-is="kirik" data-id="${t.id}">Açılmıyor mu?</button></div>`;
}

/** Açılmayan görsel: küçükte yazılı karo kalır, büyükte çerçeveye, o da yoksa kaynağa giden karta düşer. */
export function gorselHatasi(e) {
  const i = e.target; if (i.tagName !== 'IMG' && i.tagName !== 'VIDEO') return;
  const k = i.closest('.kare'); if (!k || i.classList.contains('fon')) return i.remove();
  const t = acik.get(k.dataset.t), c = t && baglantiCoz(t.url), ust = k.parentElement; if (!c) return;
  k.outerHTML = (c.cerceve && gomulebilir ? cerceve(t, c) : kart(t, c.neden || c.cerceve ? c : { ...c, neden: i.tagName === 'VIDEO' ? 'Bu video tarayıcıda oynatılamadı.' : 'Görsel burada açılamadı.' })).s; izle(ust);
}

/** Instagram'da nasıl görünür: hesap, oran ve metnin kesildiği yer. */
export function telefonda(i, liste, marka) {
  const m = i.metin || '', kes = m.length > 125 ? Math.max(m.lastIndexOf(' ', 125), 80) : m.length;
  const g = t => { const c = baglantiCoz(t.url), u = kapakOf(t) || c?.gorsel || c?.kucuk; return html`<div class="yaprak">${u ? img(u, '', i.baslik) : html`<span>${c?.ad || 'Görsel yok'}</span>`}</div>`; };
  return html`<div class="telefon ${i.tip === 'reel' || i.tip === 'story' ? 'dikey' : ''}"><div class="tel-ust"><i>${(marka.ad || '?')[0]}</i><b>${marka.hesap || marka.ad}</b></div>
    <div class="tel-gorsel"><div class="serit">${liste.length ? liste.map(g) : html`<div class="yaprak">Görsel yok</div>`}</div>${liste.length > 1 ? html`<span class="sayac">1 / ${liste.length}</span><button class="ok sol" data-is="kaydir" data-yon="-1" aria-label="Önceki görsel">←</button><button class="ok sag" data-is="kaydir" data-yon="1" aria-label="Sonraki görsel">→</button>` : ''}</div>
    <p><b>${marka.hesap || marka.ad}</b> ${m.slice(0, kes)}${kes < m.length ? html`<button class="devam" data-is="devam">… devamı</button><span hidden>${m.slice(kes)}</span>` : ''}</p></div>
    <p class="soluk orta">Akışta metnin yaklaşık ilk 125 karakteri görünür.</p>`;
}
