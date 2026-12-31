// Canlı giriş noktası: /m/<anahtar> müşteri, diğer yollar ekip.
import { baslat } from './uygulama.js';
import { html } from './yardimci.js';

const anahtar = (location.pathname.match(/^\/m\/([\w-]+)/) || [])[1];
// Sayfadan çıkarken yazılan son not, sayfa kapansa da gider.
let ayriliyor = false; addEventListener('pagehide', () => { ayriliyor = true; }); addEventListener('pageshow', () => { ayriliyor = false; });
async function cagir(yontem, yol, govde) {
  let y; const h = { 'x-hub': '1' }; if (anahtar) h['x-hub-anahtar'] = anahtar; if (govde) h['content-type'] = 'application/json';
  try { y = await fetch('/api/' + yol, { method: yontem, headers: h, ...(yontem === 'GET' ? {} : { body: JSON.stringify(govde || {}), keepalive: ayriliyor }) }); }
  catch { throw new Error('Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.'); }
  const v = await y.json().catch(() => ({ hata: 'Yanıt alınamadı. Biraz sonra tekrar deneyin.' }));
  if (!y.ok) { const e = new Error(y.status === 401 && !anahtar && !['ben', 'giris'].includes(yol) ? 'Oturumunuz doldu. Yeni sekmede /ekip adresinden giriş yapın, sonra burada tekrar deneyin; yazdıklarınız duruyor.' : v.hata || 'Bir sorun oldu. Tekrar deneyin.'); e.kod = y.status; e.sifreyle = v.sifreyle; e.access = v.access; throw e; }
  return v;
}
const uyg = document.getElementById('uyg');
function giris() {
  uyg.innerHTML = html`<main class="giris"><form class="form sayfa"><p class="marka">GRIYER</p><h1>Sosyal Medya</h1><div class="alan"><label for="g-ad">Adınız</label><input id="g-ad" name="ad" required autocomplete="given-name"></div><div class="alan"><label for="g-s">Ekip şifresi</label><input id="g-s" name="sifre" type="password" required autocomplete="current-password"></div><p class="form-hata" role="alert"></p><button class="dugme ana iri">Giriş yap</button></form></main>`.s;
  uyg.querySelector('form').onsubmit = async e => { e.preventDefault(); try { await cagir('POST', 'giris', Object.fromEntries(new FormData(e.target))); location.reload(); } catch (x) { uyg.querySelector('.form-hata').textContent = x.message; } };
}
try { const ben = await cagir('GET', 'ben'); baslat({ cagir, ben, cikis: async () => { const y = await cagir('POST', 'cikis'); if (y.git) location.href = y.git; else location.reload(); } }); }
catch (e) { if (e.kod === 401 && !anahtar && e.sifreyle) giris(); else uyg.innerHTML = html`<main><div class="karsila sakin"><div><p class="buyuk">${anahtar ? 'Bu link açılmıyor' : 'Giriş gerekli'}</p><p>${e.message}</p>${!anahtar && e.access ? html`<a class="dugme ana" href="/ekip">Ekip girişi</a>` : ''}</div></div></main>`.s; }
