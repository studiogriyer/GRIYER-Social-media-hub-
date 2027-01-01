// Hareket dili: tek eğri, kısa süre, hep bir nedeni var. İçeriğe girince küçük görsel büyür, geri dönünce yerine küçülür.
// Hareketi azaltmak isteyen cihazda hiçbiri çalışmaz; View Transitions bilmeyen tarayıcıda ekran eskisi gibi doğrudan değişir.
const az = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'), kok = globalThis.document?.documentElement;
export const EGRI = 'cubic-bezier(.32,.72,0,1)';
export const sakin = () => !!az?.matches || document.hidden;
const gorunur = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 20 && r.bottom > 60 && r.top < innerHeight - 20 && r.right > 0 && r.left < innerWidth; };
const kucukGorsel = id => id && [...document.querySelectorAll(`main a[href$=".${CSS.escape(id)}"] .kucuk, main a[href$="#icerik.${CSS.escape(id)}"] .kucuk, main a[href$="#karar.${CSS.escape(id)}"] .kucuk`)].find(gorunur);
const buyukGorsel = () => [...document.querySelectorAll('.detay-sol .yaprak')].find(y => { const s = y.parentElement; return Math.abs(y.offsetLeft - s.offsetLeft - s.scrollLeft) < 8; })?.querySelector('.vid, .cerceve, .resim');
/** Büyük görsel inene dek yeri belli olur ve küçüğü bulanık görünür; sayfa zıplamaz. */
function yerTut(k, kaynak) {
  const i = k?.querySelector('img.tam'); if (!i || (i.complete && i.naturalWidth) || !kaynak?.naturalWidth) return; const kare = k.closest('.kare').getBoundingClientRect(), ust = parseFloat(getComputedStyle(i).maxHeight) || kare.height, o = Math.min(kare.width / kaynak.naturalWidth, ust / kaynak.naturalHeight);
  Object.assign(i.style, { width: `${kaynak.naturalWidth * o}px`, height: `${kaynak.naturalHeight * o}px`, background: `url("${CSS.escape ? kaynak.currentSrc.replace(/["\\]/g, '\\$&') : ''}") center/cover` });
  const bitir = () => { i.style.width = i.style.height = i.style.background = ''; }; i.addEventListener('load', bitir, { once: true }); i.addEventListener('error', bitir, { once: true });
}
// Kenardan kaydırarak geri dönüşte telefon kendi hareketini oynatır; bizimki üstüne binmez.
let kendi = 0; globalThis.addEventListener?.('popstate', e => { if (e.hasUAVisualTransition) kendi = performance.now(); });
let suren = null;
/** yon: ileri | geri | yan | kip. ortak: içeriğe giriş ya da çıkışta büyüyüp küçülen görselin içerik numarası. */
export function gecis(ciz, { yon = 'yan', gir, cik } = {}) {
  const kaynak = gir && kucukGorsel(gir), resim = kaynak?.querySelector('img');
  if (!document.startViewTransition || sakin() || (kendi && performance.now() - kendi < 1500)) { kendi = 0; ciz(); yerTut(buyukGorsel(), resim); return Promise.resolve(); }
  suren?.skipTransition(); const adli = new Set(), ad = (e, n) => { if (e) { e.style.viewTransitionName = n; adli.add(e); } }, sil = () => { adli.forEach(e => { e.style.viewTransitionName = ''; }); adli.clear(); };
  const kipler = () => yon === 'kip' && document.querySelectorAll('.parcali').forEach((x, n) => ad(x.querySelector('[aria-pressed=true]'), 'kip-' + n)); kipler();
  const ilk = gir ? kaynak : cik ? buyukGorsel() : null; if (gorunur(ilk)) ad(ilk, 'gorsel'); kok.dataset.gecis = yon;
  const g = suren = document.startViewTransition(() => { sil(); ciz(); kipler(); const son = gir ? buyukGorsel() : cik ? kucukGorsel(cik) : null; yerTut(gir && son, resim); if (ilk && gorunur(son)) ad(son, 'gorsel'); });
  g.ready.catch(() => {}); g.finished.catch(() => {}).finally(() => { sil(); if (suren === g) { suren = null; delete kok.dataset.gecis; } });
  return g.updateCallbackDone;
}

// Hareket kesilebilir: geçiş sürerken tarayıcı dokunuşu sayfanın köküne verir. Dokunulduğu an geçiş biter, dokunuş altındaki düğmeye ulaşır.
if (kok) {
  const atla = () => suren?.skipTransition(); for (const o of ['pointerdown', 'wheel', 'keydown']) addEventListener(o, atla, { capture: true, passive: true });
  addEventListener('click', e => {
    if (e.target !== kok || !e.isTrusted) return; const { clientX: x, clientY: y } = e; atla();
    const dene = n => { const h = document.elementFromPoint(x, y); if (h && h !== kok) { const d = h.closest('a,button,label,summary,input,textarea,select') || h; d.focus?.({ preventScroll: true }); d.click(); } else if (n) requestAnimationFrame(() => dene(n - 1)); }; dene(6);
  }, true);
}

/** Açılış bir kez oynar: bölümler sırayla yerine oturur. */
export function acilis(k) {
  if (sakin()) return; const B = [...k.querySelectorAll('.ust, .ev-kapak, .ev-logo, .ev > *:not(.ev-kapak,.ev-logo), .panel, .kuyu, .sayfa, .karsila>div, .paket>*, .tek>*')].filter(gorunur).slice(0, 14);
  B.forEach((e, n) => e.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 560, delay: Math.min(n * 45, 360), easing: EGRI, fill: 'backwards' }));
  k.querySelectorAll('.adim-yol').forEach((e, n) => gorunur(e) && e.animate([{ clipPath: 'inset(-4px 100% -4px 0)' }, { clipPath: 'inset(-4px 0 -4px 0)' }], { duration: 650, delay: 160 + n * 70, easing: EGRI, fill: 'backwards' }));
}
/** Sonradan inen görsel belirir; önbellekten gelen beklemeden durur. */
let cizim = 0; export const cizildi = () => { cizim = performance.now(); };
globalThis.document?.addEventListener('load', e => { const i = e.target; if (i.tagName !== 'IMG' || sakin() || suren || performance.now() - cizim < 120 || i.style.background) return; i.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); }, true);

/** Rapor: slayt yandan yerine oturur, grafikler değerine kadar dolar. */
const grafik = k => {
  k.querySelectorAll('.blok, .rp-cubuk .dolu, .rp-egri').forEach((e, n) => { const egri = e.matches('.rp-egri'); e.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: egri ? 1100 : 750, delay: 120 + Math.min(n * 55, 500), easing: EGRI, fill: 'backwards' }); });
};
export function slaytGir(x, yon) {
  if (sakin() || !x) return; x.getAnimations({ subtree: true }).forEach(a => a.cancel());
  x.animate([{ opacity: 0, translate: `${yon < 0 ? -2.5 : 2.5}vw 0` }, { opacity: 1, translate: '0 0' }], { duration: 480, easing: EGRI }); grafik(x);
}
const gorulen = new Set();
/** Sayfadaki raporda grafikler ilk göründüğünde bir kez dolar. */
export function slaytlariIzle(L, anahtar) {
  if (!globalThis.IntersectionObserver || sakin()) return;
  const g = new IntersectionObserver(G => G.forEach(x => { if (!x.isIntersecting) return; g.unobserve(x.target); gorulen.add(x.target.dataset.gir); grafik(x.target); }), { threshold: .2 });
  L.forEach((x, n) => { const k = `${anahtar}:${n}`; if (gorulen.has(k) || !x.querySelector('.blok, .rp-cubuk, .rp-egri')) return; x.dataset.gir = k; g.observe(x); });
}

/** Kapanış hareketi bitince pencere kaldırılır. */
export const bitince = async e => { await Promise.allSettled((e.getAnimations?.({ subtree: false }) || []).map(a => a.finished)); };
/** Telefonda alttan açılan pencere, başlığından aşağı çekilince kapanır. */
export function cekKapat(d, kapat) {
  let y0 = null, dy = 0, t0 = 0; const bas = d.querySelector('header'); if (!bas) return;
  bas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || e.target.closest('button,a,input') || !matchMedia('(max-width:720px)').matches) return; y0 = e.clientY; t0 = e.timeStamp; dy = 0; bas.setPointerCapture(e.pointerId); d.style.transition = 'none'; });
  bas.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); d.style.translate = `0 ${dy}px`; });
  const birak = e => { if (y0 === null) return; y0 = null; d.style.transition = ''; const hizli = dy > 40 && dy / (e.timeStamp - t0) > .6; if ((dy > d.offsetHeight * .3 || hizli) && kapat() !== false) { d.style.translate = ''; return; } d.style.translate = ''; };
  bas.addEventListener('pointerup', birak); bas.addEventListener('pointercancel', birak);
}
