// Demo giriş noktası: gerçek iş kuralları, tarayıcı belleğinde uydurma veri. Sunucu gerekmez.
import { baslat } from '../arayuz/uygulama.js';
import { html, bellek } from '../arayuz/yardimci.js';
import { gommeKapat } from '../arayuz/onizleme.js';
import { bellekDepo } from '../depo.js';
import { istek } from '../cekirdek.js';
import { ornekVeri } from './ornek.js';
import { demoUzantilar } from './demo-ek.js';

const d = new Date(), bugun = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, AD = 'hub.demo.v1';
let kayit; try { const k = JSON.parse(bellek.getItem(AD)); if (k?.bugun === bugun) kayit = k.kayit; } catch { /* yeni başla */ }
const depo = bellekDepo(kayit || ornekVeri(bugun), k => { try { bellek.setItem(AD, JSON.stringify({ bugun, kayit: k })); } catch { /* kota dolarsa yalnız bellekte kalır */ } });
const rol = bellek.getItem('hub.demo.rol') || 'musteri';
const kim = rol === 'ekip' ? { rol: 'ekip', ad: 'Eslem' } : { rol: 'onay', ad: 'Defne', marka: 'nova', baglanti: 'nova-onay' };
if (!location.pathname.startsWith('/demo-canli')) gommeKapat();
const cagir = async (y, yol, g) => istek(depo, kim, y, yol, g && structuredClone(g), { uzantilar: demoUzantilar, erisimDene: async c => ({ erisim: c.id && String(c.id).startsWith('ornek') ? 'acik' : 'bilinmiyor' }) });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-demo]'); if (!b) return;
  if (b.dataset.demo === 'sifirla') bellek.removeItem(AD); else bellek.setItem('hub.demo.rol', b.dataset.demo);
  history.replaceState(null, '', '#'); location.reload();
});
baslat({ cagir, ben: { ...kim }, kokAdres: 'https://hub.ornek.com', demo: html`<span class="demo-sec"><span class="parcali"><button data-demo="musteri" aria-pressed="${String(rol !== 'ekip')}">Müşteri</button><button data-demo="ekip" aria-pressed="${String(rol === 'ekip')}">Ekip</button></span><button class="yazi" data-demo="sifirla">Demoyu sıfırla</button></span>` });
