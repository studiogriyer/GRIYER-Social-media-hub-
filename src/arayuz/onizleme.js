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

/** Video mu: künyesi okunduysa kesin, okunmadıysa planın ya da içerik türünün söylediği. */
const videoMu = (t, c, tip) => !!c?.video || (c?.tur === 'drive' && (t.cins ? t.cins === 'video' : !!t.video || tip === 'reel' || tip === 'story'));
const dene = globalThis.document?.createElement('video'), firefox = /firefox/i.test(globalThis.navigator?.userAgent || '');
/** Tarayıcının oynatamadığı kodek (HEVC, sıkıştırılmamış ses) Drive'ın çevirdiği sürümle açılır; yoksa görüntü ya da ses eksik kalırdı. */
const oynar = k => !k || (!k.includes('yok') && (!k.includes('hevc') || !!dene?.canPlayType('video/mp4; codecs="hvc1.1.6.L123.B0"')) && (!k.includes('pcm') || !firefox));
const sure = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;

/** Kendi oynatıcımız. Kutu, videonun oranındadır: oran künyeden, yoksa Drive'ın küçük görselinden, en son videonun kendisinden gelir. */
function oynatici(t, c, dikey) {
  const kare = c.gorsel?.replace('sz=w2000', 'sz=w1000'), k = kapakOf(t) || kare, oran = t.oran || c.oran;
  return html`<div class="kare cerceve oranli vid" data-t="${t.id}" data-oran="${oran ? 1 : ''}" style="--oran:${oran || (dikey ? '9/16' : '4/5')}">${kare && !oran && k !== kare ? html`<img class="fon olcu" src="${kare}" alt="" hidden referrerpolicy="no-referrer">` : ''}${k ? html`<img class="fon" src="${k}" alt="${t.baslik || ''}" data-kare="${kare || ''}" referrerpolicy="no-referrer" decoding="async">` : ''}
    <video data-src="${c.video || `/v/${t.id}/${c.id}`}" playsinline preload="none"></video><button class="oynat" data-is="oynat" aria-label="Videoyu oynat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg></button>${t.sure ? html`<span class="sure">${sure(t.sure)}</span>` : ''}<span class="cark" aria-hidden="true"></span>${c.cerceve ? html`<button class="dugme hafif" data-is="hafif">Bağlantı yavaş. Hafif sürümü aç</button>` : ''}</div>`;
}
const yaz = (k, w, h) => { if (k && w && h) { k.style.setProperty('--oran', `${w}/${h}`); k.dataset.oran = 1; } };
/** Kapağın oranı videoyu tutmuyorsa (plandan kesilmiş 4:5 kapak, 9:16 video) kapak kırpılmaz, videonun kendi karesi gösterilir. */
export function gorselGeldi(e) {
  const i = e.target; if (i.tagName !== 'IMG' || !i.classList.contains('fon')) return; const k = i.closest('.vid'); if (!k) return; const r = i.naturalWidth / i.naturalHeight, kare = i.dataset.kare, kendi = i.classList.contains('olcu') || kare === i.getAttribute('src');
  if (kendi && !k.dataset.oran) yaz(k, i.naturalWidth, i.naturalHeight); if (i.classList.contains('olcu')) return kapakUydur(k); if (!kendi) { i.dataset.r = r; kapakUydur(k); }
}
function kapakUydur(k) { const i = k.querySelector('.fon[data-r]'), [w, h] = k.style.getPropertyValue('--oran').split('/'); if (i && k.dataset.oran && i.dataset.kare && Math.abs(i.dataset.r / (w / h) - 1) > .03) { i.removeAttribute('data-r'); i.src = i.dataset.kare; } }
const takili = [], bagla = (v, on) => { if (!v) return; if (!v.getAttribute('src')) { v.src = v.dataset.src; takili.push(v); } v.preload = navigator.connection?.saveData ? 'none' : on; if (takili.length > 5) { const n = takili.findIndex(x => x.paused && x !== v && !x.closest('.gorunur')); if (n >= 0) { const [x] = takili.splice(n, 1); x.removeAttribute('src'); x.load(); x.closest('.vid')?.classList.remove('basladi', 'kareli'); } } };
const yaprakVideosu = y => y?.querySelector?.('.vid video');
/** Ekrandaki video önden hazırlanır, sıradakinin yalnız başlangıcı alınır; ekrandan çıkan durur. */
const videoGoz = globalThis.IntersectionObserver && new IntersectionObserver(l => { for (const { target: k, intersectionRatio: r } of l) { const v = k.querySelector('video'); if (!v) continue; k.classList.toggle('gorunur', r >= .5); if (r >= .5) { bagla(v, 'auto'); bagla(yaprakVideosu(k.closest('.yaprak')?.nextElementSibling), 'metadata'); } else if (r < .2 && !document.fullscreenElement && !v.webkitDisplayingFullscreen) v.pause(); } }, { threshold: [0, .2, .5] });
const durum = (k, ...a) => { clearTimeout(k.bekler); clearTimeout(k.yavas); k.classList.remove('yukleniyor', 'yavas'); if (a[0]) { k.bekler = setTimeout(() => k.classList.add('yukleniyor'), 350); k.yavas = setTimeout(() => k.classList.add('yavas'), 9000); } };
export function oynat(k) { const v = k.querySelector('video'); bagla(v, 'auto'); k.classList.add('basladi'); v.controls = true; if (v.readyState < 3) durum(k, 1); v.play()?.catch(e => { if (e.name === 'NotAllowedError') { k.classList.remove('basladi'); v.controls = false; durum(k); } }); v.focus({ preventScroll: true }); }
export function hafif(k) { const t = acik.get(k.dataset.t), c = t && baglantiCoz(t.url), ust = k.parentElement; if (!c?.cerceve) return; const v = k.querySelector('video'); v.pause(); v.removeAttribute('src'); v.load(); durum(k); k.outerHTML = cerceve({ ...t, oran: k.dataset.oran ? k.style.getPropertyValue('--oran') : t.oran }, c, true).s; izle(ust); }
/** Video olayları kabarcıklanmaz; belgeden yakalanır. */
export function videoOlayi(e) {
  const v = e.target, k = v.tagName === 'VIDEO' && v.closest('.vid'); if (!k) return;
  if (e.type === 'loadedmetadata') { if (v.videoWidth) { yaz(k, v.videoWidth, v.videoHeight); kapakUydur(k); } else hafif(k); } // Ses var görüntü yok: tarayıcı kodeği tanımıyor.
  else if (e.type === 'loadeddata') k.classList.add('kareli'); // İlk kare gelene dek kapak durur.
  else if (e.type === 'play') document.querySelectorAll('.vid video').forEach(x => x !== v && x.pause());
  else if (e.type === 'waiting') durum(k, !v.paused);
  else if (e.type === 'ended') { if (document.fullscreenElement !== v && !v.webkitDisplayingFullscreen) { k.classList.remove('basladi'); v.controls = false; } durum(k); }
  else { if (e.type === 'playing') k.classList.add('kareli'); durum(k); }
}
export const VIDEO_OLAY = ['loadedmetadata', 'loadeddata', 'play', 'waiting', 'playing', 'pause', 'seeked', 'canplay', 'ended'];
/** Sayfa yeniden çizilirken taşınamayan (Safari) açık video kaldığı saniyeden sürer. */
export const videoSakla = kok => [...kok.querySelectorAll('.vid.basladi video')].map(v => ({ src: v.dataset.src, an: v.currentTime, oynuyor: !v.paused, ses: v.muted }));
export const videoSurdur = (kok, l) => l.forEach(x => { const v = kok.querySelector(`.vid:not(.basladi) video[data-src="${CSS.escape(x.src)}"]`); if (!v) return; bagla(v, 'auto'); v.muted = x.ses; v.currentTime = x.an; if (x.oynuyor) oynat(v.closest('.vid')); else { v.closest('.vid').classList.add('basladi'); v.controls = true; } });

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
  const vid = videoMu(t, c, tip); if (vid && (c.video || (gomulebilir && t.id && oynar(t.kod)))) return oynatici(t, c, dikey);
  // Durağan görsellerde Drive oynatıcısı yerine görselin kendisi gösterilir; açılmazsa çerçeveye düşülür.
  const duragan = !vid && (t.cins === 'gorsel' || (!t.cins && !dikey && (tip === 'post' || tip === 'carousel')));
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
export const izle = kok => { kok.querySelectorAll('.vid:not([data-izle])').forEach(k => { k.dataset.izle = 1; videoGoz ? videoGoz.observe(k) : bagla(k.querySelector('video'), 'metadata'); }); kok.querySelectorAll('iframe[data-src]:not([src])').forEach(f => goz ? goz.observe(f.closest('.kare')) : baslatCerceve(f.closest('.kare'))); };

/** Bir sürümün bütün dosyaları: kaydırmalı, ok tuşlu, kaynağı hep yanında. */
export function sahne(liste, tip, isaret, isaretlenir) {
  if (!liste.length) return html`<div class="sahne"><div class="kare kart"><p>Bu içeriğin görseli henüz eklenmedi.</p></div></div>`;
  const t = liste[0], c = baglantiCoz(t.url) || {};
  return html`<div class="sahne" tabindex="0" aria-label="Önizleme" data-imza="${JSON.stringify([tip, liste.map(x => [x.id, x.url, x.kapak, x.onKapak, videoMu(x, baglantiCoz(x.url), tip)])])}">
    <div class="serit">${liste.map(x => html`<div class="yaprak">${buyuk(x, tip, isaret)}</div>`)}</div>
    ${liste.length > 1 ? html`<button class="ok sol" data-is="kaydir" data-yon="-1" aria-label="Önceki görsel">←</button><button class="ok sag" data-is="kaydir" data-yon="1" aria-label="Sonraki görsel">→</button><span class="sayac">1 / ${liste.length}</span>` : ''}
    <button class="tam-kapat" data-is="tamkapat" aria-label="Tam ekrandan çık">×</button>
  </div><div class="sahne-alt" data-idler="${liste.map(x => x.id).join(' ')}">${kaynakta(t, c)}<button class="dugme" data-is="tamekran">Tam ekran</button>${isaretlenir ? html`<button class="dugme" data-is="isaretle" aria-pressed="false">Görselde işaretle</button>` : ''}<button class="yazi" data-is="kirik" data-id="${t.id}">Açılmıyor mu?</button></div>`;
}

/** Açılmayan görsel: küçükte yazılı karo kalır, büyükte çerçeveye, o da yoksa kaynağa giden karta düşer. */
export function gorselHatasi(e) {
  const i = e.target; if (i.tagName !== 'IMG' && i.tagName !== 'VIDEO') return;
  const k = i.closest('.kare'); if (!k || i.classList.contains('fon')) { if (i.dataset.kare && i.dataset.kare !== i.getAttribute('src')) i.src = i.dataset.kare; else i.remove(); return; }
  // Kısa kopmada bir kez yeniden denenir; olmazsa Drive'ın oynatıcısı aynı oranda açılır.
  if (i.tagName === 'VIDEO' && k.classList.contains('vid')) { if (!i.getAttribute('src')) return; if (!i.dataset.deneme) { const an = i.currentTime; i.dataset.deneme = 1; setTimeout(() => { if (!i.isConnected) return; i.load(); if (an) i.currentTime = an; if (k.classList.contains('basladi')) oynat(k); }, 900); return; } const y = baglantiCoz(acik.get(k.dataset.t)?.url); if (y?.cerceve && gomulebilir) return hafif(k); }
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
