// Küçük arayüz araçları: güvenli şablon, tarih, form, bildirim.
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
export const saat = z => new Date(z).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const DURUM = { taslak: 'Taslak', onayda: 'Onayda', revizyon: 'Revizyonda', onayli: 'Onaylandı', yayinda: 'Yayında' };
export const TIP = { post: 'Post', carousel: 'Kaydırmalı', reel: 'Reels', story: 'Hikâye' };
export const durumEt = d => html`<span class="durum d-${d}"><i></i>${DURUM[d]}</span>`;

const bellek = (() => { try { localStorage.setItem('hub.d', '1'); return localStorage; } catch { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; } })();
export { bellek };

let zam;
export function bildir(metin, hata = false, geri) {
  const e = document.getElementById('bildirim'); e.textContent = metin; if (geri) { const b = document.createElement('button'); b.textContent = 'Geri al'; b.onclick = () => { e.className = ''; geri(); }; e.append(' ', b); } e.className = 'acik' + (hata ? ' hata' : '');
  clearTimeout(zam); zam = setTimeout(() => { e.className = ''; }, geri ? 10000 : hata ? 6000 : 3200);
}
export async function kopyala(metin) {
  try { await navigator.clipboard.writeText(metin); bildir('Kopyalandı'); }
  catch { const t = document.createElement('textarea'); t.value = metin; (document.querySelector('dialog[open]') || document.body).append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); bildir(ok ? 'Kopyalandı' : 'Kopyalanamadı; metni seçip kopyalayın', !ok); }
}

/** Pencere: içeriği verir, kapanınca çözülür. Kaydedilmemiş metin yanlışlıkla kapanmaz. */
export function pencere(icerik, { sinif = '', acildi } = {}) {
  const d = document.createElement('dialog'); d.className = sinif; d.innerHTML = cevir(icerik); document.body.append(d);
  let kirli = false; d.addEventListener('input', () => { kirli = true; });
  const kapat = () => { d.close(); };
  d.addEventListener('close', () => d.remove());
  // Yazı varsa ilk kapatma denemesi uyarır, ikincisi kapatır.
  let uyarildi = false; const dur = () => { const h = d.querySelector('.form-hata'); if (!kirli || !h || uyarildi) return false; uyarildi = true; h.textContent = 'Yazdıklarınız kaydedilmedi. Yine de kapatmak için bir kez daha basın.'; return true; };
  d.addEventListener('cancel', e => { if (e.target === d && dur()) e.preventDefault(); });
  d.addEventListener('click', e => { if (e.target.closest('[data-kapat]') ? !dur() : e.target === d && !kirli) kapat(); });
  d.showModal(); acildi?.(d, kapat); (d.querySelector('input:not([type=checkbox]),textarea,select') || d.querySelector('.ana'))?.focus({ preventScroll: true }); return { d, kapat };
}

/** alanlar: [{ad, etiket, tip, deger, secenek, ipucu, zorunlu, satir}] */
export function form({ baslik, alanlar, dugme = 'Kaydet', not, kaydet, sil, degisti }) {
  const alan = a => {
    const o = { id: 'f-' + a.ad, name: a.ad }, zor = a.zorunlu ? ham('required') : '';
    const g = a.tip === 'secim' ? html`<select id="${o.id}" name="${a.ad}">${a.secenek.map(([v, t]) => html`<option value="${v}" ${v === (a.deger ?? '') ? ham('selected') : ''}>${t}</option>`)}</select>`
      : a.tip === 'metin' ? html`<textarea id="${o.id}" name="${a.ad}" rows="${a.satir || 4}" placeholder="${a.ornek || ''}" ${zor}>${a.deger ?? ''}</textarea>`
      : html`<input id="${o.id}" name="${a.ad}" type="${a.tip || 'text'}" value="${a.deger ?? ''}" placeholder="${a.ornek || ''}" ${zor} ${a.tip === 'number' ? ham('min="0" step="any"') : ''} ${a.tip === 'url' ? ham('inputmode="url" autocapitalize="off"') : ''}>`;
    return html`<div class="alan ${a.yarim ? 'yarim' : ''}"><label for="${o.id}">${a.etiket}</label>${g}${a.ipucu ? html`<small>${a.ipucu}</small>` : ''}<div data-ek="${a.ad}"></div></div>`;
  };
  return pencere(html`<form method="dialog" class="form"><header><h2>${baslik}</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header>
    ${not ? html`<p class="soluk">${not}</p>` : ''}<div class="alanlar">${alanlar.map(alan)}</div><p class="form-hata" role="alert"></p>
    <footer>${sil ? html`<button type="button" class="dugme sil">${sil.etiket || 'Sil'}</button>` : ''}<span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">${dugme}</button></footer></form>`, {
    acildi(d, kapat) {
      const f = d.querySelector('form'), al = () => Object.fromEntries(new FormData(f)), h = d.querySelector('.form-hata'), ana = d.querySelector('.ana'), ilk = al();
      f.addEventListener('submit', async e => {
        e.preventDefault(); if (ana.disabled) return; ana.disabled = true; h.textContent = '';
        try { const v = al(); await kaydet(v, d, Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== ilk[k]))); kapat(); } catch (x) { h.textContent = x.message; ana.disabled = false; }
      });
      const s = d.querySelector('.sil'); let emin = false;
      s?.addEventListener('click', async () => { if (!emin) { emin = true; s.textContent = sil.uyari || 'Emin misiniz? Geri alınamaz'; return; } try { await sil.yap(); kapat(); } catch (x) { h.textContent = x.message; } });
      if (degisti) f.addEventListener('input', e => degisti(e.target.name, al(), d));
    }
  });
}
