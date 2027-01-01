// Küçük arayüz araçları: güvenli şablon, tarih, form, bildirim.
import { bitince, cekKapat } from './hareket.js';
class Ham { constructor(s) { this.s = s; } }
export const ham = s => new Ham(s);
export const kac = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cevir = v => v instanceof Ham ? v.s : Array.isArray(v) ? v.map(cevir).join('') : v === false || v == null ? '' : kac(v);
export const html = (p, ...v) => new Ham(p.reduce((a, s, i) => a + s + (i < v.length ? cevir(v[i]) : ''), ''));

export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const GUNLER = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const ayAdi = ay => { const [y, a] = ay.split('-'); return AYLAR[a - 1] + ' ' + y; };
export const ayKay = (ay, n) => { const [y, a] = ay.split('-').map(Number), d = new Date(Date.UTC(y, a - 1 + n, 1)); return d.toISOString().slice(0, 7); };
// Zaman damgaları Türkiye gününe çevrilir; düz tarihler olduğu gibi kalır.
const gun = t => t.length > 10 ? new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' }) : t;
export const tarih = t => t ? gun(t).split('-').reverse().join('.') : '';
export const kisaTarih = t => { if (!t) return ''; const g = gun(t); return +g.slice(8, 10) + ' ' + AYLAR[+g.slice(5, 7) - 1].slice(0, 3); };
export const haftaGunu = t => (new Date(t + 'T00:00:00Z').getUTCDay() + 6) % 7;
export const gunFarki = (a, b) => Math.round((Date.parse(gun(b)) - Date.parse(gun(a))) / 864e5);
export const yakin = (t, bugun) => { const f = gunFarki(bugun, t); return f === 0 ? 'bugün' : f === 1 ? 'yarın' : f === -1 ? 'dün' : f > 0 ? f + ' gün sonra' : -f + ' gün önce'; };
export const saat = z => new Date(z).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const DURUM = { taslak: 'Taslak', onayda: 'Onayda', revizyon: 'Revizyonda', onayli: 'Onaylı', yayinda: 'Yayında' };
export const TIP = { post: 'Tekli', carousel: 'Kaydırmalı', reel: 'Reels', story: 'Hikâye' };
export const durumEt = d => html`<span class="durum d-${d}"><i></i>${DURUM[d]}</span>`;

const depo = (() => { try { localStorage.setItem('hub.d', '1'); return localStorage; } catch { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; } })();
// Yarım yazı ve son giriş, linkin sahibine göre ayrı tutulur: ortak bilgisayarda kimse başkasının yazdığını görmez.
let kisi = ''; const ad = k => /^hub\.(not|form|toplu|giris)\./.test(k) ? k + '@' + kisi : k;
export const bellekKisi = k => { kisi = k; };
export const bellek = { getItem: k => depo.getItem(ad(k)), setItem: (k, v) => depo.setItem(ad(k), v), removeItem: k => depo.removeItem(ad(k)) };

/** Sayfa doğrudan linkle açıldıysa geri tuşunun kapatacağı bir geçmiş kaydı yoktur; ilk pencere kendisininkini ekler. */
let gezildi = false, eklendi = false, adres = globalThis.location?.href;
export const geriYeri = () => { if (!gezildi && !eklendi) { history.pushState(null, '', adres = location.href); eklendi = true; } };
/** Açık pencere geri tuşunu karşıladıysa true döner. */
export const geriKarsila = () => { const d = [...document.querySelectorAll('dialog[open]')].pop(); return !!d && !d.dispatchEvent(new Event('gerigel', { cancelable: true })); };
if (globalThis.window) {
  addEventListener('hashchange', () => { gezildi = true; adres = location.href; });
  addEventListener('popstate', () => { if (location.href !== adres || !eklendi) return; eklendi = false; if (geriKarsila() && document.querySelector('dialog[open]')) geriYeri(); });
}

let zam, tusla = false; const MAC = /Mac|iP(hone|ad)/.test(globalThis.navigator?.platform || '');
if (globalThis.window) {
  for (const [ad, v] of [['keydown', true], ['pointerdown', false]]) document.addEventListener(ad, () => { tusla = v; }, true);
  // Bildirim görünürken Ctrl+Z (Mac'te ⌘Z) “Geri al”a basar; yazı kutusunda tarayıcının kendi geri alması çalışır.
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z' || e.target.closest?.('input,textarea,select') || document.querySelector('dialog[open]')) return;
    const b = document.querySelector('#bildirim.acik button'); if (b) { e.preventDefault(); b.click(); }
  });
}
// Kapanan bildirim boşaltılır; görünmeyen “Geri al” klavyeyle basılamaz.
const sustur = e => { clearTimeout(zam); e.className = ''; zam = setTimeout(() => e.replaceChildren(), 260); };
export function bildir(metin, hata = false, geri) {
  const e = document.getElementById('bildirim'); e.textContent = metin; if (geri) { const b = document.createElement('button'); b.textContent = 'Geri al' + (tusla ? MAC ? ' (⌘Z)' : ' (Ctrl+Z)' : ''); b.setAttribute('aria-keyshortcuts', MAC ? 'Meta+Z' : 'Control+Z'); b.onclick = () => { sustur(e); Promise.resolve().then(geri).catch(x => bildir(`Geri alınamadı: ${x.message}`, true)); }; e.append(' ', b); } e.className = 'acik' + (hata ? ' hata' : '');
  const sure = geri ? 10000 : hata ? 6000 : 3200, bitir = () => { if (e.contains(document.activeElement)) zam = setTimeout(bitir, sure); else sustur(e); }; clearTimeout(zam); zam = setTimeout(bitir, sure);
}
export async function kopyala(metin) {
  try { await navigator.clipboard.writeText(metin); bildir('Kopyalandı'); }
  catch { const t = document.createElement('textarea'); t.value = metin; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;opacity:0'; (document.querySelector('dialog[open]') || document.body).append(t); t.select(); t.setSelectionRange(0, metin.length); const ok = document.execCommand('copy'); t.remove(); bildir(ok ? 'Kopyalandı' : 'Kopyalanamadı; metni seçip kopyalayın', !ok); }
}

/** Pencere: içeriği verir, kapanınca çözülür. Kaydedilmemiş metin yanlışlıkla kapanmaz. */
export function pencere(icerik, { sinif = '', acildi } = {}) {
  const d = document.createElement('dialog'); d.className = sinif; d.innerHTML = cevir(icerik); document.body.append(d);
  let kirli = false; d.addEventListener('input', e => { if (e.target.type !== 'checkbox') kirli = true; });
  const kapat = () => { d.close(); }, birak = () => { d.dispatchEvent(new Event('birakildi')); kapat(); };
  d.addEventListener('close', async () => { d.inert = true; await bitince(d); d.remove(); });
  // Yazı varsa ilk kapatma denemesi uyarır, ikincisi kapatır.
  let uyarildi = false; const dur = () => { const h = d.querySelector('.form-hata'); if (!kirli || !h || uyarildi) return false; uyarildi = true; h.textContent = 'Yazdıklarınız kaydedilmedi. Yine de kapatmak için bir kez daha basın.'; return true; };
  d.addEventListener('cancel', e => { if (e.target !== d) return; if (dur()) e.preventDefault(); else d.dispatchEvent(new Event('birakildi')); });
  // Tarayıcının geri tuşu önce pencereyi kapatır, sayfadan çıkarmaz.
  d.addEventListener('gerigel', e => { e.preventDefault(); if (!dur()) kapat(); });
  d.addEventListener('click', e => { if (e.target.closest('[data-kapat]') ? !dur() : e.target === d && !kirli) birak(); });
  cekKapat(d, () => (dur() ? false : birak()));
  d.showModal(); geriYeri(); acildi?.(d, kapat); // Telefonda klavye kendiliğinden açılmaz: asıl düğme görünür kalır.
  ((!matchMedia('(pointer:coarse)').matches && d.querySelector('input:not([type=checkbox]),textarea,select')) || d.querySelector('.ana'))?.focus({ preventScroll: true }); return { d, kapat };
}

/** Tekrarlanan satırlar: her satır birkaç kutu; son satıra yazınca yenisi açılır. */
const satirKutulari = (a, n, o = {}) => html`<div class="satir-kutu">${a.sutunlar.map(c => html`<input name="${a.ad}.${n}.${c.k}" value="${o[c.k] ?? ''}" placeholder="${c.ornek}" aria-label="${a.etiket}, ${n + 1}. satır: ${c.ornek}" style="flex-grow:${c.pay || 1}" ${c.sayi ? ham('inputmode="numeric"') : ''}>`)}</div>`;
export const satirTopla = (v, ad) => { const l = []; for (const [k, x] of Object.entries(v)) { const [a, n, s] = k.split('.'); if (a === ad && s) (l[n] ||= {})[s] = x.trim(); } return l.filter(o => o && Object.values(o).some(Boolean)); };

/** alanlar: [{ad, etiket, tip, deger, secenek, ipucu, zorunlu, satir, oneri: [önerilen değerler]}]; sakla: yarım kalan yazının bu cihazda tutulduğu ad */
export function form({ baslik, alanlar, dugme = 'Kaydet', not, kaydet, sil, degisti, sakla }) {
  const alan = a => {
    const o = { id: 'f-' + a.ad, name: a.ad }, zor = a.zorunlu ? ham('required') : '';
    const g = a.tip === 'satirlar' ? html`<div class="satir-kutular" data-satirlar="${a.ad}">${[...(a.deger || []), {}].map((x, n) => satirKutulari(a, n, x))}</div>` : a.tip === 'secim' ? html`<select id="${o.id}" name="${a.ad}">${a.secenek.map(([v, t]) => html`<option value="${v}" ${v === (a.deger ?? '') ? ham('selected') : ''}>${t}</option>`)}</select>`
      : a.tip === 'metin' ? html`<textarea id="${o.id}" name="${a.ad}" rows="${a.satir || 4}" placeholder="${a.ornek || ''}" ${zor}>${a.deger ?? ''}</textarea>`
      : html`<input id="${o.id}" name="${a.ad}" type="${a.tip || 'text'}" value="${a.deger ?? ''}" placeholder="${a.ornek || (a.tip === 'month' ? 'Örneğin 2026-11' : '')}" ${zor} ${a.tip === 'number' ? ham('min="0" step="any"') : ''} ${a.tip === 'url' ? ham('inputmode="url" autocapitalize="off"') : ''} ${a.oneri ? ham(`list="${o.id}-oneri" autocomplete="off"`) : ''}>${a.oneri ? html`<datalist id="${o.id}-oneri">${a.oneri.map(x => html`<option value="${x}">`)}</datalist>` : ''}`;
    return html`<div class="alan ${a.yarim ? 'yarim' : ''}">${a.tip === 'satirlar' ? html`<b class="etiket">${a.etiket}</b>` : html`<label for="${o.id}">${a.etiket}</label>`}${g}${a.ipucu ? html`<small>${a.ipucu}</small>` : ''}<div data-ek="${a.ad}"></div></div>`;
  };
  return pencere(html`<form method="dialog" class="form"><header><h2>${baslik}</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header>
    ${not ? html`<p class="soluk">${not}</p>` : ''}<div class="alanlar">${alanlar.filter(a => !a.devam).map(alan)}</div>${alanlar.some(a => a.devam) ? html`<details class="form-devam"><summary>Diğer ayarlar</summary><div class="alanlar">${alanlar.filter(a => a.devam).map(alan)}</div></details>` : ''}<p class="form-hata" role="alert"></p>
    <footer>${sil ? html`<button type="button" class="dugme sil">${sil.etiket || 'Sil'}</button>` : ''}<span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">${dugme}</button></footer></form>`, {
    acildi(d, kapat) {
      const f = d.querySelector('form'), al = () => Object.fromEntries(new FormData(f)), h = d.querySelector('.form-hata'), ana = d.querySelector('.ana'), ilk = al(), yer = 'hub.form.' + sakla;
      const ekle = k => { const a = alanlar.find(x => x.ad === k), y = d.querySelector(`[data-satirlar="${k}"]`); y.insertAdjacentHTML('beforeend', satirKutulari(a, y.children.length).s); };
      f.addEventListener('input', e => { const y = e.target.closest('.satir-kutu'); if (y && !y.nextElementSibling) ekle(y.parentElement.dataset.satirlar); });
      if (sakla) {
        // Her alan, yazılmaya başlandığı andaki kayıtlı hâliyle saklanır; arada başkası değiştirdiyse söylenir.
        const esas = {}, fark = () => Object.fromEntries(Object.entries(al()).filter(([k, x]) => x !== (ilk[k] ?? '')).map(([k, x]) => [k, [x, esas[k] ?? ilk[k] ?? '']]));
        let o; try { o = JSON.parse(bellek.getItem(yer)); } catch { /* bozuk kayıt */ }
        if (o && Object.keys(o).length) {
          const degisen = new Set(); for (const [k, [x, onceki]] of Object.entries(o)) { const [a, n] = k.split('.'); while (n && n < 50 && !f.elements[k] && f.querySelector(`[data-satirlar="${a}"]`)) ekle(a); if (f.elements[k]) f.elements[k].value = x;
            if (onceki == null) continue; esas[k] = onceki; const simdiki = ilk[k] ?? ''; if (simdiki !== onceki && simdiki !== x) { degisen.add(alanlar.find(y => y.ad === a).etiket); if (!n) d.querySelector(`[data-ek="${k}"]`).innerHTML = html`<p class="uyari">Şu anki hâli: ${simdiki || 'boş'}</p>`.s; } }
          f.querySelector('.alanlar').insertAdjacentHTML('beforebegin', html`<p class="soluk">Yarım kalan yazınız geri geldi.</p>${degisen.size ? html`<p class="uyari">Siz yazdıktan sonra değişti: ${[...degisen].join(', ')}. Kaydederseniz sizin yazdığınız geçer.</p>` : ''}`.s); f.dispatchEvent(new Event('input', { bubbles: true }));
        }
        f.addEventListener('input', () => bellek.setItem(yer, JSON.stringify(fark()))); d.addEventListener('birakildi', () => bellek.removeItem(yer));
      }
      // Kapalı bölümdeki hatalı alan, tarayıcı uyarısı görünsün diye açılır.
      f.addEventListener('invalid', e => e.target.closest('details')?.setAttribute('open', ''), true);
      f.addEventListener('submit', async e => {
        e.preventDefault(); if (ana.disabled) return; ana.disabled = true; h.textContent = '';
        try { const v = al(); await kaydet(v, d, Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== (ilk[k] ?? '')))); if (sakla) bellek.removeItem(yer); kapat(); } catch (x) { h.textContent = x.message; ana.disabled = false; }
      });
      const s = d.querySelector('.sil'); let emin = false;
      s?.addEventListener('click', async () => { if (!emin) { emin = true; s.textContent = sil.uyari || 'Emin misiniz? Geri alınamaz'; return; } try { await sil.yap(); if (sakla) bellek.removeItem(yer); kapat(); } catch (x) { h.textContent = x.message; } });
      if (degisti) f.addEventListener('input', e => degisti(e.target.name, al(), d));
    }
  });
}
