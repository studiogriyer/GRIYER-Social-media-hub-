// Uygulama: durum, yönlendirme ve eylemler.
import { topluCoz, baglantiCoz } from '../baglanti.js';
import { eksikler, gunu, gunuKacti, revizyonHazir, notlari } from '../cekirdek.js';
import { gunEkle, isGunuMu, tarihler } from '../dongu.js';
import { gecis, acilis, cizildi } from './hareket.js';
import { html, ham, bellek, bellekKisi, geriKarsila, bildir, kopyala, pencere, form, ayAdi, ayKay, tarih, GUNLER, haftaGunu, kisaTarih, TIP, AYLAR, DURUM, durumEt } from './yardimci.js';
import { kucuk, gorselHatasi, gorselGeldi, buyuk, izle, baslatCerceve, acik, oynat, hafif, videoOlayi, VIDEO_OLAY, videoSakla, videoSurdur } from './onizleme.js';
import * as E from './ekranlar.js';
import { raporEkrani, raporEylem } from './rapor.js';

const EKRAN = [['simdi', 'Ana sayfa'], ['icerik', 'İçerik'], ['takvim', 'Takvim'], ['strateji', 'Strateji'], ['dosyalar', 'Dosyalar'], ['raporlar', 'Raporlar']];
export function baslat({ cagir, ben, demo, cikis, kokAdres }) {
  const s = { ben, demo: !!demo, ekip: ben.rol === 'ekip', kip: 'liste', gorunum: 'dosya', yol: [], markalar: null };
  const kok = document.getElementById('uyg'); bellekKisi([ben.rol === 'ekip' ? 'ekip' : 'link', ben.baglanti || ben.ad, ...(ben.onizleme ? ['onizleme'] : [])].join('.'));
  // Aynı durum iki tarafa kendi cümlesiyle görünür: iş kimdeyse o yazar.
  DURUM.onayda = s.ekip ? 'Müşteride' : ben.rol === 'izle' ? 'Onayda' : 'Onayınızda';
  const git = (...p) => { const h = '#' + (s.ekip && s.marka ? [s.marka.id, ...p] : p).join('.'); if (location.hash === h) ciz(); else location.hash = h; };
  /** Paketin içinde ilerlerken geçmiş dolmaz: geri tuşu pakete girilen yere döner. */
  const degistir = (...p) => { const h = '#' + (s.ekip && s.marka ? [s.marka.id, ...p] : p).join('.'); if (location.hash === h) ciz(); else location.replace(h); };
  const bul = (l, id) => s[l].find(x => x.id === id);
  // Yanıt beklenirken başka markaya geçildiyse gelen kayıt o markanın listesine karışmaz.
  const koy = (l, x) => { if (!x || (x.marka && x.marka !== s.marka?.id)) return; const n = s[l].findIndex(y => y.id === x.id); n < 0 ? s[l].push(x) : s[l][n] = x; };
  const link = k => `${kokAdres || location.origin}/m/${k.anahtar}`;

  async function yukle(id, uygun) { const y = await cagir('GET', 'marka/' + encodeURIComponent(id)); if ((s.hedef !== undefined && s.hedef !== id) || (uygun && !uygun())) throw Object.assign(new Error('eski yanıt'), { iptal: true }); Object.assign(s, y); s.ay = s.ay || varsayilanAy(); const once = s.imza; s.imza = JSON.stringify(y); if (s.ekip && !demo) videoHazirla(id); return s.imza !== once; }
  // Ölçülmemiş Drive dosyalarının oranı ve kodeği arkada, küçük kümelerle okunur; ekip bir şey yapmaz.
  const olculen = new Set(); async function videoHazirla(id) { if (olculen.has(id) || !s.teslimler.some(t => !t.cins && /drive\.google/.test(t.url))) return; olculen.add(id); try { for (let kalan = 1, n = 0; kalan && n < 200 && s.marka?.id === id; n++) { const y = await cagir('POST', 'video/hazirla', { marka: id }); kalan = y.kalan; if (s.marka?.id === id) for (const t of y.teslimler) { const x = bul('teslimler', t.id); if (x) Object.assign(x, t); } } } catch {} olculen.delete(id); }
  // Açılışta bulunduğumuz ay; müşteri bekleyen işin olduğu aya gelir. Boş markada ayın son on gününde ekip gelecek ayı planlar.
  function varsayilanAy() { const b = s.bugun.slice(0, 7), a = E.bekleyenler(s)[0]?.ay; return a || (s.icerikler.some(i => i.ay === b) ? b : s.icerikler.map(i => i.ay).filter(x => x >= b).sort()[0] || (s.ekip && +s.bugun.slice(8) > 20 ? ayKay(b, 1) : b)); }

  const yerler = new Map(); let geriMi = false;
  // Açılır menü: dışarı dokununca, seçim yapınca ve Esc ile kapanır.
  document.addEventListener('click', e => kok.querySelectorAll('.menu[open]').forEach(m => { if (!m.contains(e.target) || e.target.closest('.menu>div button')) m.open = false; }));
  document.addEventListener('keydown', e => { const m = e.key === 'Escape' && kok.querySelector('.menu[open]'); if (m) { m.open = false; m.querySelector('summary').focus(); } });
  document.addEventListener('click', e => { if (e.target.closest?.('a[href^="#"]')) yerler.set(location.hash, { y: scrollY, p: kok.querySelector('.panel')?.scrollTop || 0, k: kok.querySelector('.kuyu')?.scrollTop || 0, acik: [...kok.querySelectorAll('main .devami')].map(d => d.open) }); if (e.target.closest?.('.geri, .detay-bar>a:first-child')) geriMi = true; }, true);
  addEventListener('popstate', () => { if (!tiklandi) geriMi = true; }); let tiklandi = false; document.addEventListener('click', () => { tiklandi = true; setTimeout(() => { tiklandi = false; }, 50); }, true);
  async function yonlendir() {
    let p; try { p = decodeURIComponent(location.hash.slice(1)).split('.').filter(Boolean); } catch { p = []; }
    kok.classList.add('bekliyor'); const onceYol = s.marka ? s.yol : s.ekip && s.markalar ? [s.yol[0] || 'markalar'] : null;
    try {
      if (s.ekip) {
        if (!p[0] || p[0] === 'markalar') { s.hedef = null; const y = await cagir('GET', 'markalar'); if (s.hedef !== null) return; s.marka = null; Object.assign(s, y); s.yol = []; return ciz(true); }
        if (p[0] === 'toplanti') { s.hedef = null; const y = await cagir('GET', 'markalar'); if (s.hedef !== null) return; s.marka = null; Object.assign(s, y); s.yol = ['toplanti']; return ciz(true); }
        s.hedef = p[0];
        if (s.marka?.id !== p[0]) { s.ay = null; s.surum = null; await yukle(p[0]); if (!s.markalar) s.markalar = (await cagir('GET', 'markalar')).markalar; }
        s.yol = p.slice(1);
      } else { if (!s.marka) { await yukle(ben.marka); } s.yol = p; }
      // İçeriğin açıldığı ekran; içerikten içeriğe geçince değişmez.
      const icte = y => ['icerik', 'karar'].includes(y?.[0]) && y[1] && !/^\d{4}-\d\d$/.test(y[1]); if (icte(s.yol)) { if (!icte(onceYol)) s.geldi = onceYol && (onceYol.length ? onceYol : ['simdi']); } else s.geldi = null; if (s.geldi?.[0] === 'takvim' && s.ay) s.geldi = ['takvim', s.ay];
      s.surum = null; s.gorunum = 'dosya';
      const ic = (s.yol[0] === 'icerik') && s.yol[1] && bul('icerikler', s.yol[1]); if (ic) s.ay = ic.ay; else if (/^\d{4}-\d\d$/.test(s.yol[1] || '') && ['icerik', 'takvim'].includes(s.yol[0])) s.ay = s.yol[1];
      await ciz(true);
      // Bağlantı koptuğu için cihazda kalmış not, sunucuda not yoksa yeniden gönderilir.
      const y = document.getElementById('yorum'); if (!s.ekip && y?.value.trim() && !y.dataset.ilk) notSaati = setTimeout(notuKaydet, 900);
    } catch (e) { hataCiz(e); } finally { kok.classList.remove('bekliyor'); }
  }
  const hataCiz = e => { if (e.iptal) return; kok.innerHTML = html`<main><div class="karsila sakin"><div><p class="buyuk">Açılamadı</p><p>${e.message}</p><div class="araclar"><button class="dugme" data-is="tekrar">Tekrar dene</button><a class="dugme" href="#${s.ekip ? 'markalar' : 'simdi'}">${s.ekip ? 'Bütün markalar' : 'Ana sayfa'}</a></div></div></div></main>`.s; };

  // Kilitlenen düğme odağı bırakır; son işlem klavyeyle yapıldıysa odak yine de yeni başlığa taşınır.
  let tusla = false; document.addEventListener('keydown', () => { tusla = true; }, true); document.addEventListener('pointerdown', () => { tusla = false; }, true);
  /** Geçişin yönü: derine ileri, geriye geri, aynı düzeyde yan. İçeriğe girerken ve çıkarken görsel ekranlar arasında taşınır. */
  let onceki = null;
  function ciz(yeni, kip) {
    if (!yeni) return kip ? gecis(() => cizHemen(), { yon: 'kip' }) : cizHemen();
    const p = s.yol, ic = ['icerik', 'karar'].includes(p[0]) && p[1] && !/^\d{4}-\d\d$/.test(p[1]) ? p[1] : null, n = { m: s.marka?.id || '', e: p[0] || '', ic, ay: s.ay || '', t: s.toplantida }, o = onceki, geri = geriMi; onceki = n;
    if (!o) { cizHemen(true); acilis(kok); return; }
    const yer = id => { const i = bul('icerikler', id); return i ? `${i.ay} ${i.tarih || '9'} ${String(s.icerikler.indexOf(i)).padStart(4, '0')}` : ''; }, ayniMarka = o.m === n.m;
    const yon = geri || (o.m && !n.m) ? 'geri' : !o.m && n.m ? 'ileri' : !ayniMarka ? 'yan' : n.ic && o.ic ? (yer(n.ic) < yer(o.ic) ? 'geri' : 'ileri') : n.ic ? 'ileri' : o.ic ? 'geri' : n.e === o.e && n.ay !== o.ay ? (n.ay < o.ay ? 'geri' : 'ileri') : 'yan';
    return gecis(() => cizHemen(true), { yon, gir: ayniMarka && n.ic && !o.ic ? n.ic : null, cik: ayniMarka && o.ic && !n.ic ? o.ic : null });
  }
  function cizHemen(yeni) { cizildi();
    const e = s.yol[0] || 'simdi', id = s.yol[1], pano = s.ekip && !s.marka, bek = pano || ben.rol === 'izle' ? 0 : E.siradaPaket(s);
    const ekran = pano ? (e === 'toplanti' ? E.toplanti(s) : E.pano(s)) : e === 'karar' ? E.karar(s, id) : e === 'icerik' ? (id ? (bul('icerikler', id) ? E.detay(s, bul('icerikler', id)) : E.icerik(s)) : E.icerik(s))
      : e === 'takvim' ? E.takvim(s) : e === 'strateji' ? E.strateji(s) : e === 'dosyalar' ? E.dosyalar(s) : e === 'raporlar' ? raporEkrani(s, id) : s.ekip ? E.ekipSimdi(s) : E.simdi(s);
    const aktif = e === 'karar' ? 'simdi' : e, bas = s.ekip && s.marka ? s.marka.id + '.' : '';
    const kay = document.querySelector('.moduller')?.scrollLeft || 0, od = document.activeElement?.closest?.('main [data-is], .ust a'), odak = od && (od.dataset.is ? `[data-is="${od.dataset.is}"]` + ['v', 'n', 'id', 'ay'].map(k => od.dataset[k] !== undefined ? `[data-${k}="${CSS.escape(od.dataset[k])}"]` : '').join('') : `.ust a[href="${od.getAttribute('href')}"]`), klavyede = tusla || document.activeElement !== document.body;
    const kaydi = yeni ? 0 : document.querySelector('.detay-sol .serit')?.scrollLeft || 0;
    const yer = yeni ? [] : ['.panel', '.kuyu'].map(x => document.querySelector(x)?.scrollTop || 0);
    // Açık önizleme yerinde kalır: not yazmak ya da onaylamak videoyu başa sarmaz, Figma'yı yeniden yüklemez.
    // Yarım notun yazıldığı yer ve “Müşteri görmesin” seçimi de kalır; seçim düşerse iç not müşteriye giderdi.
    const yf = kok.querySelector('[data-form=yorum]'), yk = yf?.querySelector('#yorum'), not = yf && { id: yf.dataset.id, ic: yf.querySelector('[name=ic]')?.checked, yer: document.activeElement === yk && [yk.selectionStart, yk.selectionEnd] };
    const canli = document.body.moveBefore && kok.querySelector('.kuyu .sahne:has(iframe[src],video[src])'); if (canli) document.body.moveBefore(canli, null);
    const videolar = canli || yeni ? [] : videoSakla(kok);
    kok.innerHTML = html`<header class="ust"><a class="marka" href="#${s.ekip ? 'markalar' : 'simdi'}" aria-label="Ana sayfa">GRIYER</a>
      ${pano ? html`<span class="modul-adi"><span>04</span> Sosyal Medya</span>` : html`<nav class="moduller" aria-label="Bölümler">${EKRAN.filter(([k]) => s.ekip || k === aktif || !E.bosBolum(s, k)).map(([k, ad], n) => html`<a href="#${bas}${k}" ${aktif === k ? ham('aria-current="page"') : ''}><span>0${n}</span> ${ad}${k === 'simdi' && bek ? html`<em>${bek}</em>` : ''}</a>`)}</nav>`}
      <span class="bosluk"></span>${s.ekip && s.marka ? html`<label class="gizli" for="marka-sec">Marka</label><select id="marka-sec" data-degis="marka">${(s.markalar || []).filter(m => !m.arsiv || m.id === s.marka.id).map(m => html`<option value="${m.id}" ${m.id === s.marka.id ? ham('selected') : ''}>${m.ad}</option>`)}</select>` : pano ? '' : html`<span class="musteri-adi">${s.marka.ad}</span>`}
      ${demo || ''}${s.ekip && pano && cikis ? html`<button class="dugme" data-is="yedek">Yedek al</button><button class="dugme" data-is="cikis">Çıkış</button>` : ''}</header>${ben.onizleme ? html`<p class="serit-onizleme">Müşteri gözüyle önizleme. Ekip oturumunuz açık; işlem yapılmaz, giriş sayılmaz.</p>` : ''}<main class="e-${e} ${s.ekip ? 'ekip' : ''}">${ekran}</main>`.s;
    if (canli) { const y = [...kok.querySelectorAll('.sahne')].find(x => x.dataset.imza === canli.dataset.imza); canli.classList.remove('isaret-kip'); if (y) { y.parentNode.moveBefore(canli, y); y.remove(); } else canli.remove(); }
    izle(kok); videoSurdur(kok, videolar); document.body.classList.toggle('kararli', !!kok.querySelector('.karar-bar'));
    const n = document.querySelector('.moduller'); if (n) { n.scrollLeft = kay; if (yeni) { const a = n.querySelector('[aria-current]'); if (a) n.scrollLeft = a.offsetLeft - n.clientWidth / 2 + a.clientWidth / 2; } }
    yer.forEach((y, k) => { const x = document.querySelector(['.panel', '.kuyu'][k]); if (x) x.scrollTop = y; });
    if (kaydi) { const x = kok.querySelector('.detay-sol .serit'); if (x) { x.scrollTo({ left: kaydi, behavior: 'instant' }); requestAnimationFrame(() => sayacGuncelle(x)); } }
    // Geri dönünce liste bırakıldığı yerde ve açık kalan bölümleriyle durur.
    if (yeni) { const y = geriMi && yerler.get(location.hash); if (y) { kok.querySelectorAll('main .devami').forEach((d, n) => { d.open = y.acik[n]; }); scrollTo(0, y.y); const p = kok.querySelector('.panel'), k = kok.querySelector('.kuyu'); if (p) p.scrollTop = y.p; if (k) k.scrollTop = y.k; } else scrollTo(0, 0); geriMi = false; }
    // Yeniden çizimde klavye odağı kaybolmaz: aynı düğme varsa ona, yoksa başlığa gider.
    if (klavyede && !document.querySelector('dialog[open]')) { const x = (odak && kok.querySelector(odak)) || (yeni && kok.querySelector('main h1')); if (x) { if (x.tagName === 'H1') x.tabIndex = -1; x.focus({ preventScroll: true }); } }
    const yn = not && kok.querySelector(`[data-form=yorum][data-id="${CSS.escape(not.id)}"]`); if (yn) { if (not.ic) yn.querySelector('[name=ic]').checked = true; if (not.yer && !document.querySelector('dialog[open]')) { const x = yn.querySelector('#yorum'); x.focus({ preventScroll: true }); x.setSelectionRange(...not.yer); } }
    document.title = (pano ? 'Sosyal Medya' : s.marka.ad) + ' · GRIYER';
    kok.querySelectorAll('.serit').forEach(x => { x.onscroll = () => sayacGuncelle(x); });
  }
  function sayacGuncelle(x) {
    const n = Math.round(x.scrollLeft / x.clientWidth), c = x.parentElement.querySelector('.sayac'), alt = x.parentElement.nextElementSibling; if (c) c.textContent = `${n + 1} / ${x.children.length}`;
    const id = alt?.dataset?.idler?.split(' ')[n], t = id && bul('teslimler', id); if (t) { alt.querySelector('a').href = t.url; alt.querySelector('[data-is=kirik]').dataset.id = t.id; }
  }
  const hucrede = () => !!document.activeElement?.closest?.('.ay-tablo'); // yazılan hücre yeniden çizilmez
  const panoYenile = async () => { Object.assign(s, await cagir('GET', 'markalar')); ciz(); };
  const yenile = async () => { await yukle(s.marka.id); ciz(); };
  // Onay kutulu liste: seçilenlerle iş yapar; hata pencerede kalır.
  function secPencere({ baslik, not, liste, dugme, yap, ek = '', acildi }) {
    pencere(html`<form class="form"><header><h2>${baslik}</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">${not}</p><div class="secimler">${liste.map(x => html`<label class="kutu"><input type="checkbox" value="${x.id}" ${x.secili ? ham('checked') : ''} ${x.sabit ? ham('disabled') : ''}> <span>${x.ad}${x.alt ? html`<small class="${x.uyari ? 'uyari' : ''}">${x.alt}</small>` : ''}</span></label>`)}</div>${ek}<p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">${dugme}</button></footer></form>`, { acildi(d, kapat) {
      acildi?.(d); const h = d.querySelector('.form-hata'), g = d.querySelector('.ana');
      d.querySelector('form').onsubmit = async e => { e.preventDefault(); const idler = [...d.querySelectorAll('.secimler input:checked')].map(x => x.value); if (!idler.length) { h.textContent = 'En az bir içerik seçin.'; return; } if (g.disabled) return; g.disabled = true; try { await yap(idler, kapat, d); } catch (x) { h.textContent = x.message; h.scrollIntoView({ block: 'center' }); g.disabled = false; } };
    } });
  }

  /* ---- müşteri adı: her kişinin linki kendi adını taşır; ortak linkte bir kez sorulur ---- */
  async function kararVer(id, tur, metin, ek = {}) {
    const i = bul('icerikler', id), v = E.surumler(s, i).son;
    try { const y = await cagir('POST', `icerik/${id}/olay`, { tur, metin, surum: v, guncel: i.guncel, ...ek }); koy('icerikler', y.icerik); return y; }
    catch (e) { if (e.kod === 409) await yenile(); throw e; }
  }
  // Karardan sonra düğmeler kısa süre kilitlenir: çift dokunma, henüz görülmemiş sıradaki içeriği onaylamasın.
  let kilit = 0; const kilitle = () => { kilit = Date.now() + 900; setTimeout(() => document.querySelectorAll('.karar-bar button').forEach(b => { b.disabled = true; setTimeout(() => { b.disabled = false; }, 850); }), 0); };
  /* Müşterinin notu yazdıkça sunucuya gider: yarıda bırakan da ekibinden devam eden de aynı yeri görür. Kaydedilemezse cihazda durur. */
  // Yanıttan yalnız notlar alınır: içerik arada değiştiyse ekranda görülmeyen hâli onaylanmasın.
  const notAl = (id, y) => { const i = bul('icerikler', id); if (i) koy('icerikler', { ...i, isaret: y.isaret }); };
  let notSaati, notSirasi = Promise.resolve(true);
  const notuKaydet = () => { clearTimeout(notSaati); const y = document.getElementById('yorum'); if (s.ekip || !y || !y.closest('form')) return notSirasi; const id = y.closest('form').dataset.id, metin = y.value.trim();
    return notSirasi = notSirasi.catch(() => {}).then(async () => {
      const durum = t => { const d = document.querySelector(`[data-form=yorum][data-id="${CSS.escape(id)}"] [data-not-durum]`); if (d) d.textContent = t; }, burada = () => document.querySelector(`[data-form=yorum][data-id="${CSS.escape(id)}"] #yorum`), once = (notlari(bul('icerikler', id) || {}).find(n => n.benim)?.metin) || '';
      if (metin === once) { if ((burada()?.value.trim() ?? metin) === metin) bellek.removeItem('hub.not.' + id); return true; }
      durum('Kaydediliyor…');
      try { notAl(id, (await cagir('POST', `icerik/${id}/olay`, { tur: 'not', metin, once })).icerik); const x = burada(); if (x) x.dataset.ilk = metin; if (!x || x.value.trim() === metin) bellek.removeItem('hub.not.' + id); durum(metin ? 'Kaydedildi. Ekibinizden linki olan herkes görür.' : ''); return true; }
      catch (e) {
        if (e.kod === 409) { const x = burada(); if (x) bellek.setItem('hub.not.' + id, x.value); await yukle(s.marka.id).catch(() => {}); const simdiki = notlari(bul('icerikler', id) || {}).find(n => n.benim)?.metin; durum(simdiki !== undefined ? `Bu linkle başka biri de yazdı: “${simdiki}”. Yazmayı sürdürürseniz sizinki geçer.` : e.message); }
        else durum('Kaydedilemedi; yazdığınız bu cihazda duruyor.');
        bildir(e.message, true); return false;
      }
    }); };
  // Not yazılmaya başlayınca asıl düğme “Değişiklik iste” olur; not silinince onay geri gelir.
  const dugmeleriAyarla = (id, metin) => { const i = bul('icerikler', id), o = document.querySelector('.karar-bar [data-is=onayla]'), r = document.querySelector('.karar-bar [data-is=revizyon]'); if (!i || !o || !r) return;
    const notlu = !!(metin || notlari(i).some(n => !n.benim) || E.acikIsaret(s, i, E.surumler(s, i).son).length), karar = [o, r].some(x => x.getAttribute('aria-pressed') === 'true'); o.setAttribute('aria-disabled', notlu); o.classList.toggle('ana', !notlu && !karar); r.classList.toggle('ana', notlu && !karar); };
  // Sıradaki, henüz bakılmamış içerik; kalmadıysa paketin özeti.
  /** Karar verildiği düğmede görünür, sonra sıradaki içerik gelir. */
  const oldu = (b, t) => { if (!b.isConnected) return; b.textContent = t; b.classList.add('oldu'); navigator.vibrate?.(8); };
  const sonraki = id => { kilitle(); const i = bul('icerikler', id), L = E.paketIci(s, i.ay), n = L.findIndex(x => x.id === id), y = [...L.slice(n + 1), ...L.slice(0, n)].find(x => E.bakilmayan(s, i.ay).includes(x)); degistir('karar', y ? y.id : i.ay); };
  const icerikAlanlari = (i = {}) => [
    { ad: 'baslik', etiket: 'Başlık', deger: i.baslik, zorunlu: 1 },
    { ad: 'tip', etiket: 'Tür', tip: 'secim', secenek: Object.entries(TIP), deger: i.tip || 'post', yarim: 1 },
    { ad: 'ay', etiket: 'Ay', tip: 'month', deger: i.ay || s.ay, zorunlu: 1, yarim: 1 },
    { ad: 'tarih', etiket: 'Yayın tarihi', tip: 'date', deger: i.tarih, yarim: 1 }, { ad: 'saat', etiket: 'Saat', tip: 'time', deger: i.saat, yarim: 1 },
    { ad: 'metin', etiket: 'Metin', tip: 'metin', satir: 6, deger: i.metin }, { ad: 'metin2', etiket: 'İngilizce metin', tip: 'metin', satir: 3, deger: i.metin2, ipucu: 'İsteğe bağlı' },
    { ad: 'platform', etiket: 'Hesaplar', deger: (i.platform || []).join(', '), ornek: 'Instagram, LinkedIn', yarim: 1 },
    { ad: 'sorumlu', etiket: 'Sorumlu', deger: i.sorumlu, oneri: E.ekipAdlari(s), ipucu: 'Müşteri görmez', yarim: 1 }, { ad: 'kredi', etiket: 'Krediler ve etiketler', deger: i.kredi, yarim: 1 }, { ad: 'icNot', etiket: 'İç not', tip: 'metin', satir: 2, deger: i.icNot, ipucu: 'Müşteri görmez' }];
  const icerikVeri = v => ({ ...v, platform: (v.platform || '').split(',').map(x => x.trim()).filter(Boolean) });

  /* Formdan yalnız değişen alanlar, ekranda görülen hâlleriyle gider. Aynı alanı arada başkası değiştirdiyse pencere yazıyla birlikte açık kalır,
     onun yazdığı alanın altında görünür; yeniden “Kaydet” bilinçli seçimdir. goster(alan, değer): altına yazılacak [form alanı, etiket, metin] listesi. */
  const alanKaydet = (yol, kayit, son, goster) => {
    const rv = kayit.rv || 0, gorulen = {}, esit = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
    return async (d, v) => {
      for (const k of Object.keys(v)) if (!(k in gorulen)) gorulen[k] = kayit[k] ?? null;
      try { return await cagir('PUT', yol, { ...v, rv, gorulen: Object.fromEntries(Object.keys(v).map(k => [k, gorulen[k]])) }); }
      catch (e) {
        if (e.kod !== 409) throw e; try { await yukle(s.marka.id); } catch { throw e; }
        const y = son() || {}, G = Object.keys(v).filter(k => !esit(y[k], gorulen[k])).flatMap(k => { const g = goster(k, y[k], gorulen[k]); gorulen[k] = y[k] ?? null; return g; }); if (!G.length) throw e;
        for (const [ad, , metin] of G) d.querySelector(`[data-ek="${ad}"]`).innerHTML = html`<p class="uyari oku">Şu anki hâli: ${metin || 'boş'}</p>`.s;
        // Uzun formda uyarı düğmelerin üstünde görünür kalır; değişen ilk alan ekrana gelir.
        d.querySelector('.form-hata').classList.add('cakisti'); d.querySelector(`[data-ek="${G[0][0]}"]`).scrollIntoView({ block: 'center' });
        throw new Error(`Siz yazarken başkası da değiştirdi: ${[...new Set(G.map(x => x[1]))].join(', ')}. Yazdığınız duruyor; yeniden “Kaydet”e basarsanız sizinki geçer.`);
      }
    };
  };

  /* ---- link yapıştırınca anında önizleme ve müşteri gözüyle erişim denetimi ---- */
  let dene;
  const linkDegisti = (ad, v, d) => {
    if (ad !== 'url' && ad !== 'klasor') return; clearTimeout(dene); const y = d.querySelector(`[data-ek=${ad}]`);
    dene = setTimeout(async () => {
      const L = v[ad].trim().split(/\s+/), ilk = L[0], c = baglantiCoz(ilk); if (!c) { y.innerHTML = v[ad] ? '<p class="uyari">Link tanınmadı. https:// ile başlayan adresi yapıştırın.</p>' : ''; return; }
      y.innerHTML = html`<div class="deneme">${buyuk({ url: ilk }, 'post')}</div><p class="erisim" data-url="${ilk}">${c.ad}: müşteri açabiliyor mu, bakılıyor…</p>${c.not ? html`<p class="uyari">${c.not}</p>` : ''}${(ad === 'klasor' ? s.donemler.filter(x => x.klasor && x.ay !== s.ay && anahtar(x.klasor) === anahtar(ilk)).map(x => `Bu klasör ${ayAdi(x.ay)} planında da kullanılıyor; doğru ay mı?`) : tekrar(L)).map(x => html`<p class="uyari">${x}</p>`)}`.s; izle(y);
      const isim = x => { const b = d.querySelector('[name=baslik]'); if (x && b && !b.value) b.value = x; }; isim(c.oneri);
      const { erisim, baslik } = await cagir('POST', 'erisim', { url: ilk }).catch(() => ({ erisim: 'bilinmiyor' })), p = y.querySelector('.erisim'); if (!p || p.dataset.url !== ilk) return; isim(baslik);
      d.dataset.erisim = erisim; p.className = 'erisim ' + erisim;
      p.textContent = erisim === 'acik' ? `${c.ad}: müşteri açabiliyor.` : erisim === 'kapali' ? (c.tur === 'figma' ? 'Müşteri açamıyor. Figma’da Share > Anyone with the link > can view seçin.' : c.tur.startsWith('drive') || c.tur.startsWith('google') ? 'Müşteri açamıyor. Drive’da Paylaş > Bağlantıya sahip olan herkes > Görüntüleyen seçin.' : 'Müşteri açamıyor. Paylaşım ayarını kontrol edin.') : `${c.ad}: erişim buradan denetlenemedi; gizli pencerede bir kez açıp bakın.`;
    }, 450);
  };
  // Aynı dosya başka bir içerikte kullanılıyorsa söyler; Drive ve Figma'da dosya kimliğine bakar.
  const anahtar = u => { const c = baglantiCoz(u); return c ? c.id ? c.tur + c.id : c.url : u; };
  function tekrar(L) { const h = new Map(s.teslimler.map(t => [anahtar(t.url), t])); return L.filter(Boolean).map(u => h.get(anahtar(u))).filter(Boolean).map(t => `Bu dosya zaten var: ${(t.icerik && bul('icerikler', t.icerik)?.baslik) || t.baslik || 'başka bir içerik'}`); }
  // Kayıttan sonra her linke müşteri gözüyle bakılır; sonuç dosyanın yanına yazılır.
  async function denetle(l) { let n = 0, agir = 0, hevc = 0; for (const t of l) { const y = await cagir('POST', `teslim/${t.id}/denetle`, {}).catch(() => null); if (y) { koy('teslimler', y); if (y.erisim === 'kapali') n++; else if (/hevc|yok/.test(y.kod || '')) hevc++; else if (y.hiz > 25) agir++; } } if (n) bildir(`${n} dosyayı müşteri açamıyor. Paylaşım ayarını kontrol edin.`, true); else if (hevc) bildir(`${hevc} video her bilgisayarda açılmaz. H.264 olarak dışa aktarıp yükleyin.`, true); else if (agir) bildir(`${agir} video telefonda geç açılabilir. 10-15 Mbps ile dışa aktarırsanız hızlanır.`, true); if (!document.querySelector('dialog[open]') && !hucrede()) ciz(); }
  function teslimFormu({ t, icerik, yeniSurum }) {
    const coklu = icerik && !t;
    form({ baslik: t ? 'Dosyayı düzenle' : yeniSurum ? 'Yeni sürüm ekle' : 'Dosya linki ekle', not: yeniSurum ? (icerik.durum === 'revizyon' ? 'Müşteri yeni sürümü, revizyon paketini gönderdiğinizde görür. Eski sürüm ve notları saklanır.' : icerik.durum === 'taslak' ? 'Eski sürüm saklanır.' : 'Yeni sürüm müşteriye yeniden onaya açılır; eski sürüm ve notları saklanır.') : null, degisti: linkDegisti,
      alanlar: [{ ad: 'url', etiket: 'Drive, Figma, Vimeo, YouTube veya dosya linki', tip: coklu ? 'metin' : 'url', satir: 3, deger: t?.url, zorunlu: 1, ipucu: coklu ? 'Kaydırmalı gönderi için her satıra bir link.' : null },
        ...(icerik || t?.icerik ? [] : [{ ad: 'baslik', etiket: 'Başlık', deger: t?.baslik, zorunlu: 1 }, { ad: 'bolum', etiket: 'Bölüm', tip: 'secim', secenek: E.BOLUMLER.map(x => [x, x]), deger: t?.bolum || E.ARSIV[s.yol[0] === 'dosyalar' && s.yol[1]]?.[0] || 'Sunum', yarim: 1 }, { ad: 'aciklama', etiket: 'Kısa açıklama', deger: t?.aciklama, yarim: 1 }]),
        { ad: 'kapak', etiket: 'Kapak görseli linki', tip: 'url', deger: t?.kapak, ipucu: 'İsteğe bağlı. Listede ve dosya açılamadığında görünür.' }],
      async kaydet(v, d) {
        const erisim = d.dataset.erisim; let yeni = [];
        if (t) { await cagir('PUT', 'teslim/' + t.id, { ...v, ...(erisim ? { erisim } : {}) }); }
        else {
          const l = coklu ? v.url.split(/\s+/).filter(Boolean) : [v.url], bz = l.find(x => !baglantiCoz(x)); if (bz) throw new Error('Bu satır link değil: ' + bz.slice(0, 60));
          yeni = (await cagir('POST', 'teslim', { ...v, url: l[0], linkler: l, marka: s.marka.id, icerik: icerik?.id, yeniSurum: !!yeniSurum, ...(erisim ? { erisim } : {}) })).teslimler;
        }
        s.surum = null; await yenile(); bildir('Kaydedildi'); denetle(t ? [t] : yeni);
      },
      sil: t && { yap: async () => { await cagir('DELETE', 'teslim/' + t.id); await yenile(); } } });
  }
  /** Hazır mesajlar. iz: gönderilince ayın kaydına düşer; aynı iş bir daha hatırlatılmaz, kimin yazdığı bilinir. */
  function mesaj(tur, n, marka, baglantilar, iz) {
    const K = baglantilar.filter(k => k.rol === 'onay'), k = K[0] || baglantilar[0]; if (!k) return bildir('Önce müşteri linki oluşturun', true);
    const ay = ayAdi(n.ay), a = ay.split(' ')[0], nere = x => link(x) + '#karar.' + n.ay, son = n.son ? ` Son gün ${E.gunAdi(n.son)}.` : '';
    const m = x => { const ad = x.ad && x.ad !== 'Onaylayan' ? ' ' + x.ad : ''; return {
      not: () => `Merhaba${ad}, ${a} içeriklerini hazırlamaya başlıyoruz. O ay öne çıkmasını istediğiniz ürün, proje, etkinlik ya da tarih varsa ${n.son ? E.gunAdi(n.son) + ' gününe kadar ' : ''}bu mesaja yazmanız yeterli. Yazmazsanız stratejimize göre ilerleriz.${n.teslim ? ` Paket ${E.gunAdi(n.teslim)} günü onayınıza gelecek.` : ''}`,
      notHatirlat: () => `Merhaba${ad}, ${a} için eklemek istediğiniz bir şey var mı? Notları ${n.son ? E.gunAdi(n.son) + ' günü' : 'yarın'} kapatıp tasarıma geçiyoruz. Sonradan gelenleri bir sonraki aya yazarız.`,
      hatirlat: () => `Merhaba${ad}, ${ay} paketi onayınızı bekliyor${n.bakilan ? `; ${n.sayi} içeriğin ${n.bakilan} tanesine baktınız` : ` (${n.sayi} içerik)`}.${n.gecti ? ' Yayın takvimini korumak için bugün bakabilirseniz çok iyi olur.' : son} Hepsine baktıktan sonra paketi tek seferde gönderebilirsiniz:\n${nere(x)}`,
      yeni: () => `Merhaba${ad}, ${ay} ${n.rev ? 'revizyonu tamamlandı' : 'içerikleri hazır'} (${n.sayi} içerik).${son}${n.ilk && n.son && n.ilk <= n.son ? ` İlk yayın ${E.gunAdi(n.ilk)}; ondan önce bakabilirseniz takvim kaymaz.` : ''} Her birini onaylayıp ya da notunuzu bırakıp, hepsi bitince paketi tek seferde gönderebilirsiniz:\n${nere(x)}` }[tur](); };
    const yazildi = () => { if (iz) cagir('POST', `donem/${marka.id}/${n.ay}/iz`, { ne: iz }).then(async () => { iz = null; if (s.marka) await yukle(s.marka.id); else Object.assign(s, await cagir('GET', 'markalar')); if (!document.querySelector('dialog[open]')) ciz(); }).catch(() => {}); };
    pencere(html`<div class="form"><header><h2>${{ not: `${a} notlarını isteyin`, notHatirlat: 'Notları hatırlatın', hatirlat: 'Onayı hatırlatın', yeni: 'Müşteriye haber verin' }[tur]}</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header>
      ${K.length > 1 ? html`<div class="alan"><label for="kisi">Kime</label><select id="kisi">${K.map((x, i) => html`<option value="${i}">${x.ad}</option>`)}</select></div>` : ''}
      <div class="alan"><label for="mesaj">Mesaj</label><textarea id="mesaj" rows="9">${m(k)}</textarea></div>
      <footer><span class="bosluk"></span><button class="dugme" data-kopya>Kopyala</button><a class="dugme" data-eposta>E-posta</a><a class="dugme ana" target="_blank" rel="noopener" data-wa>WhatsApp’ta aç</a></footer></div>`, { acildi(d) {
        const t = d.querySelector('#mesaj'), w = d.querySelector('[data-wa]'), g = () => { const m = encodeURIComponent(t.value); w.href = 'https://wa.me/?text=' + m; d.querySelector('[data-eposta]').href = `mailto:?subject=${encodeURIComponent(marka.ad + ' sosyal medya')}&body=${m.replace(/%0A/g, '%0D%0A')}`; }; g(); t.oninput = g;
        d.querySelector('#kisi')?.addEventListener('change', e => { t.value = m(K[e.target.value]); g(); }); d.querySelector('[data-kopya]').onclick = () => { kopyala(t.value); yazildi(); }; w.addEventListener('click', yazildi); d.querySelector('[data-eposta]').addEventListener('click', yazildi); d.addEventListener('close', () => { if (!iz) ciz(); });
      } });
  }
  const eksik = i => eksikler(i, s.teslimler);
  const engel = e => e.some(x => x !== 'tarih yok');

  function dosyaPenceresi(L, t) {
    let n = L.findIndex(x => x.id === t.id); const goster = d => { d.innerHTML = html`<div class="dosya-pencere">${E.dosyaGorunumu(L, L[n], true, s.ekip)}</div>`.s; izle(d); };
    pencere('', { sinif: 'genis', acildi(d) { goster(d); d.addEventListener('click', e => { const b = e.target.closest('[data-is=dosyaGit]'); if (!b) return; e.stopPropagation(); n = (n + +b.dataset.yon + L.length) % L.length; goster(d); d.querySelector(`[data-is=dosyaGit][data-yon="${b.dataset.yon}"]`).focus(); }); } });
  }
  const IS = {
    tekrar: () => yonlendir(), cikis: () => cikis(),
    async yedek() { const y = await cagir('GET', 'yedek'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(y, null, 1)], { type: 'application/json' })); a.download = `griyer-hub-yedek-${y.zaman.slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
    isler(b) { bellek.setItem('hub.isler', b.dataset.v); ciz(false, true); },
    ay(b) { git(s.yol[0], ayKay(s.ay, +b.dataset.n)); }, kip(b) { s.kip = b.dataset.v; ciz(false, true); }, surum(b) { s.surum = +b.dataset.v; ciz(false, true); }, gorunum(b) { s.gorunum = b.dataset.v; ciz(false, true); },
    kaydir(b) { const x = b.parentElement.querySelector('.serit'); x.scrollBy({ left: +b.dataset.yon * x.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
    tamekran(b) { const x = b.closest('.klasor, .detay-sol, .dosya-pencere')?.querySelector('.sahne'); if (!x) return; if (x.requestFullscreen) x.requestFullscreen().catch(() => bildir('Tam ekran bu tarayıcıda açılamadı', true)); else x.classList.toggle('sahte-tam'); },
    isaretle(b) { const x = b.closest('.detay-sol').querySelector('.sahne'), a = x.classList.toggle('isaret-kip'); b.setAttribute('aria-pressed', a); b.textContent = a ? 'Vazgeç' : 'Görselde işaretle'; if (a) bildir('Görselde değişmesini istediğiniz yeri seçin'); },
    nokta(b) { const x = document.querySelector(`[data-olay="${b.dataset.o}"]`); x?.closest('details')?.setAttribute('open', ''); x?.scrollIntoView({ block: 'center' }); x?.classList.add('parla'); setTimeout(() => x?.classList.remove('parla'), 1600); },
    noktaGit(b) { const v = +b.dataset.v; s.gorunum = 'dosya'; if (v !== (s.surum || E.surumler(s, bul('icerikler', bul('olaylar', b.dataset.o).icerik)).son)) s.surum = v; ciz(); const n = kok.querySelector(`.nokta[data-o="${b.dataset.o}"]`); if (!n) return bildir('İşaretin olduğu görsel artık yok'); const r = n.closest('.serit'); r.scrollTo({ left: n.closest('.yaprak').offsetLeft - r.offsetLeft, behavior: 'instant' }); r.scrollIntoView({ block: 'nearest' }); n.classList.add('parla'); },
    tamkapat() { document.fullscreenElement ? document.exitFullscreen() : document.querySelector('.sahte-tam')?.classList.remove('sahte-tam'); },
    devam(b) { b.nextElementSibling.hidden = false; b.remove(); }, gecmis() { s.gecmis = true; ciz(); },
    kirik(b) {
      const id = b.dataset.id, t = acik.get(id), c = baglantiCoz(t?.url) || {}, google = /^(drive|google)/.test(c.tur);
      pencere(html`<div class="form"><header><h2>Önizleme açılmıyor mu?</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><ol class="adimlar"><li>“Kaynağında aç” ile deneyin. Orada açılıyorsa ağınız ya da tarayıcınız yalnız önizlemeyi engelliyordur; dosyaya oradan bakabilirsiniz.</li><li>${google ? 'Google “Erişim izni gerekiyor” diyorsa dosya size açılmamıştır; izin istemeyin, bize bildirin.' : c.tur === 'figma' ? 'Figma giriş istiyorsa dosya size açılmamıştır; hesap açmayın, bize bildirin.' : 'Orada da açılmıyorsa bize bildirin.'}</li></ol><footer><span class="bosluk"></span><a class="dugme" href="${t?.url || ''}" target="_blank" rel="noopener">Kaynağında aç</a>${s.ekip || t?.bulusma || id.startsWith('klasor') ? '' : html`<button class="dugme ana" data-bildir>GRIYER’e bildir</button>`}</footer></div>`, { acildi(d, kapat) { d.querySelector('[data-bildir]')?.addEventListener('click', async () => { try { await cagir('POST', `teslim/${id}/kirik`, {}); kapat(); bildir('İletildi, bakıyoruz'); } catch (x) { bildir(x.message, true); } }); } });
    },
    kopyalaMetin(b) { const i = bul('icerikler', s.yol[1]) || E.bekleyenler(s)[0]; kopyala(i[b.dataset.k]); },
    async onayla(b) {
      if (Date.now() < kilit) return; const id = b.dataset.id;
      if (!await notuKaydet()) return; const i = bul('icerikler', id);
      // Onay “bu hâliyle yayına girsin” demektir; notu olan içerik değişiklik isteğidir.
      if (notlari(i).length || E.acikIsaret(s, i, E.surumler(s, i).son).length) return bildir('Not varken onaylanmaz. “Değişiklik iste”ye basın ya da notu kaldırın.');
      b.disabled = true; try { await kararVer(id, 'onay', ''); oldu(b, '✓ Onaylandı'); sonraki(id); } finally { b.disabled = false; }
    },
    async revizyon(b) {
      if (Date.now() < kilit) return; const id = b.dataset.id, y = document.getElementById('yorum');
      if (!await notuKaydet()) return; const i = bul('icerikler', id);
      if (!y?.value.trim() && !notlari(i).length && !E.acikIsaret(s, i, E.surumler(s, i).son).length) { y?.closest('details')?.setAttribute('open', ''); y?.focus(); y?.scrollIntoView({ block: 'center' }); return bildir('Önce neyin değişmesini istediğinizi yazın'); }
      b.disabled = true; try { await kararVer(id, 'revizyon', ''); oldu(b, '✓ Not alındı'); sonraki(id); } finally { b.disabled = false; }
    },
    async isaretSil(b) { const y = await cagir('POST', `icerik/${b.dataset.id}/olay`, { tur: 'isaretSil', not: b.dataset.not }); s.olaylar = s.olaylar.filter(o => o.id !== b.dataset.not); notAl(b.dataset.id, y.icerik); ciz(); },
    async notSil(b) { notAl(b.dataset.id, (await cagir('POST', `icerik/${b.dataset.id}/olay`, { tur: 'notSil', not: b.dataset.not })).icerik); ciz(); },
    onayKaydet(b) { form({ baslik: 'Kararı kaydet', not: 'WhatsApp ya da telefonla gelen karar burada kayda geçsin. Ay ekranından paketi kapatınca kesinleşir.', alanlar: [{ ad: 'adina', etiket: 'Kararı veren', zorunlu: 1, deger: s.marka.kisi, yarim: 1 }, { ad: 'tur', etiket: 'Karar', tip: 'secim', secenek: [['onay', 'Onayladı'], ['revizyon', 'Revizyon istedi']], yarim: 1 }, { ad: 'metin', etiket: 'Not', tip: 'metin', satir: 3 }], async kaydet(v) { await kararVer(b.dataset.id, v.tur, v.metin, { adina: v.adina }); ciz(); } }); },
    async durum(b) { try { koy('icerikler', await cagir('POST', `icerik/${b.dataset.id}/durum`, { durum: b.dataset.v, rv: bul('icerikler', b.dataset.id).rv || 0 })); } catch (e) { if (e.kod === 409) await yenile(); throw e; } await yenile(); },
    yayinla(b) { form({ baslik: 'Yayımlandı olarak işaretle', alanlar: [{ ad: 'yayinUrl', etiket: 'Gönderi linki', tip: 'url', ipucu: 'İsteğe bağlı. Rapor, gönderiyi bu linkle eşleştirir.' }], dugme: 'Yayımlandı', async kaydet(v) { if (v.yayinUrl) koy('icerikler', await cagir('PUT', 'icerik/' + b.dataset.id, { ...v, rv: bul('icerikler', b.dataset.id).rv || 0 })); await IS.durum({ dataset: { id: b.dataset.id, v: 'yayinda' } }); } }); },
    async denetleHepsi(b) { b.disabled = true; await denetle(E.surumler(s, bul('icerikler', b.dataset.id)).hepsi); bildir('Paylaşımlar yeniden denetlendi'); },
    async yayimAc(b) {
      const p = await cagir('GET', 'marka/' + b.dataset.m), i = p.icerikler.find(x => x.id === b.dataset.id); if (i?.durum !== 'onayli') { await panoYenile(); return bildir('Bu içerik az önce değişti', true); }
      const v = E.surumler(p, i), D = v.al(v.son), kop = (k, ad) => i[k] ? html`<div class="yayim-metin"><p class="oku" ${k === 'metin2' ? ham('lang="en"') : ''}>${i[k]}</p><button type="button" class="dugme" data-kop="${k}">${ad}</button></div>` : '';
      pencere(html`<div class="form yayim"><header><h2>${i.baslik}</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">${[p.marka.ad, p.marka.hesap && '@' + p.marka.hesap.replace(/^@/, ''), TIP[i.tip], [kisaTarih(i.tarih), i.saat].filter(Boolean).join(' ')].filter(Boolean).join(' · ')}</p>
        ${D.length ? html`<div class="yayim-dosya">${D.map((t, n) => html`<a href="${t.url}" target="_blank" rel="noopener" aria-label="${n + 1}. dosyayı aç">${kucuk(t)}<span>${D.length > 1 ? n + 1 + '. ' : ''}Aç</span></a>`)}</div>` : ''}${kop('metin', 'Metni kopyala')}${kop('metin2', 'İngilizce metni kopyala')}
        <p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button class="dugme ana" data-tamam>Yayımlandı</button></footer></div>`, { acildi(d, kapat) {
          d.addEventListener('click', e => { const k = e.target.closest('[data-kop]')?.dataset.kop; if (k) kopyala(i[k]); }); const g = d.querySelector('[data-tamam]');
          g.onclick = async () => { g.disabled = true; try { await cagir('POST', `icerik/${i.id}/durum`, { durum: 'yayinda', rv: i.rv || 0 }); kapat(); await panoYenile(); bildir(`${i.baslik} yayında`); } catch (x) { d.querySelector('.form-hata').textContent = x.message; g.disabled = false; } };
        } });
    },
    yayinlaToplu(b) {
      // Hub'dan geçmeden yayımlanan ay (aktarılan arşiv, WhatsApp onayı) da tek seferde kapanır.
      const disari = b?.dataset.v === 'disari', l = E.sirala(s.icerikler.filter(i => disari ? i.ay === b.dataset.ay && i.durum === 'taslak' : i.durum === 'onayli' && i.tarih && i.tarih < s.bugun && !gunuKacti(i, s.bugun)));
      secPencere({ baslik: 'Hangileri yayımlandı?', not: 'İşaretli içerikler “Yayında” olur ve aylık rapora girer.', dugme: 'Yayımlandı', liste: l.map(i => ({ id: i.id, ad: i.baslik, alt: tarih(i.tarih) || '', secili: !(i.tarih > s.bugun) && !(i.karar && i.tarih < gunu(i.karar)) })), async yap(idler, kapat) {
        // Pencere açıkken değişen içerik (örneğin müşteri revizyon istedi) işaretlenmez, söylenir.
        let kalan = 0; for (const id of idler) try { koy('icerikler', await cagir('POST', `icerik/${id}/durum`, { durum: 'yayinda', rv: l.find(i => i.id === id).rv || 0 })); } catch (e) { if (e.kod !== 409) throw e; kalan++; }
        await yenile(); kapat(); bildir([idler.length > kalan && `${idler.length - kalan} içerik yayında`, kalan && `${kalan} içerik az önce değiştiği için işaretlenmedi`].filter(Boolean).join('; '), !!kalan); } });
    },
    async cozuldu(b) { koy('olaylar', (await cagir('POST', `icerik/${b.dataset.id}/olay`, { tur: 'cozuldu' })).olay); ciz(); },
    /** Müşteri paketi gönderir: bütün kararlar o an kesinleşir. */
    async paketGonder(b) { b.disabled = true; try { await cagir('POST', `donem/${s.marka.id}/${b.dataset.ay}/karar`, {}); s.gonderildi = b.dataset.ay; await yenile(); scrollTo(0, 0); } catch (e) { if (e.kod === 409) await yenile(); throw e; } finally { b.disabled = false; } },
    paketKarar(b) {
      const ay = b.dataset.ay, L = E.paketIci(s, ay), k = E.bakilmayan(s, ay).length;
      form({ baslik: `${ayAdi(ay)} kararını kaydet`, not: k ? `Değişiklik istenen içerikleri önce tek tek açıp “Kararı kaydet” ile yazın. Karar girilmemiş ${k === L.length ? k : 'kalan ' + k} içerik onaylı yazılır. Müşteri henüz dönmediyse bunu kullanmayın; hatırlatın ya da yayınları kaydırın.` : 'Bütün içeriklere karar verilmiş. Kaydedince paket kapanır.', alanlar: [{ ad: 'adina', etiket: 'Kararı veren', zorunlu: 1, deger: s.marka.kisi }], dugme: 'Kararı kaydet',
        async kaydet(v) { const y = await cagir('POST', `donem/${s.marka.id}/${ay}/karar`, { adina: v.adina, kalan: 'onay' }); await yenile(); bildir(y.revizyon ? `${y.revizyon} içerik revizyonda, ${y.onay} içerik onaylı` : `${ayAdi(ay)} onaylandı`); } });
    },
    paketGeri(b) { const ay = b.dataset.ay; form({ baslik: `${ayAdi(ay)} paketi geri açılsın mı?`, not: 'Müşteri kararlarını yeniden düzenleyip paketi tekrar gönderebilir. Bu gönderim revizyon hakkından düşmez.', alanlar: [], dugme: 'Müşteriye geri aç', async kaydet() { await cagir('POST', `donem/${s.marka.id}/${ay}/geriAc`, {}); await yenile(); } }); },
    async gonderToplu(b) {
      const ay = b?.dataset.ay || s.ay, l = E.sirala(s.icerikler.filter(i => i.ay === ay && ['taslak', 'revizyon'].includes(i.durum))).sort((a, c) => (c.durum === 'revizyon') - (a.durum === 'revizyon')), rev = l.some(i => i.durum === 'revizyon'), { maddeler } = await cagir('GET', 'ayar/kontrol'); let uyarildi = false;
      const eksigi = i => eksik(i).filter(x => !(i.durum === 'revizyon' && x === 'tarih yok')), yapilmayan = l.filter(i => i.durum === 'revizyon' && !revizyonHazir(i)), kontrol = M => html`<details class="kontrol"><summary>Kontrol listesi <small>${M.length} madde</small></summary><ul>${M.map(x => html`<li>${x}</li>`)}</ul><button type="button" class="yazi" data-liste>Listeyi düzenle</button></details><label class="kutu imza"><input type="checkbox" data-imza> <span>Listeden geçtim: ${s.ben.ad}</span></label>`;
      secPencere({ baslik: rev ? `${ayAdi(ay)} revizyonunu gönder` : `${ayAdi(ay)} paketini gönder`, not: rev ? 'Revizyondaki içeriklerin hepsi tek paket olarak gider. Taslakları isterseniz ekleyin.' : 'İşaretli içerikler tek paket olarak müşteriye açılır. Görseli ya da metni eksik, paylaşıma kapalı olanlar işaretsiz gelir.', dugme: 'Gönder', ek: html`<div class="kontrol-yer">${kontrol(maddeler)}</div>`,
        liste: l.map(i => { const e = eksigi(i), r = i.durum === 'revizyon'; if (yapilmayan.includes(i)) e.unshift('istenen değişiklik yapılmadı'); return { id: i.id, ad: i.baslik, alt: e.join(', '), uyari: 1, secili: r || (!rev && !engel(e)), sabit: r }; }),
        acildi(d) { d.addEventListener('click', e => { if (!e.target.closest('[data-liste]')) return; form({ baslik: 'Kontrol listesi', not: 'Bütün markalar için ortaktır. Müşteriden dönen her hata bir satır olsun.', alanlar: [{ ad: 'm', etiket: 'Her satıra bir madde', tip: 'metin', satir: 10, deger: d.querySelectorAll('.kontrol li').length ? [...d.querySelectorAll('.kontrol li')].map(x => x.textContent).join('\n') : '' }], async kaydet(v) { d.querySelector('.kontrol-yer').innerHTML = kontrol((await cagir('PUT', 'ayar/kontrol', { maddeler: v.m.split('\n') })).maddeler).s; d.querySelector('.kontrol').open = true; } }); }); },
        async yap(idler, kapat, d) {
          if (!d.querySelector('[data-imza]').checked) throw new Error('Göndermeden önce listeden geçip işaretleyin.');
          if (yapilmayan.length && !uyarildi) { uyarildi = true; throw new Error(`${yapilmayan.length} içerikte istenen değişiklik yapılmadı görünüyor. Yaptıysanız ya da nedenini not olarak yazdıysanız bir kez daha “Gönder”e basın.`); }
          await cagir('POST', `marka/${s.marka.id}/gonder`, { idler }); await cagir('PUT', `donem/${s.marka.id}/${ay}`, { kontrol: true }); kapat(); await yenile(); mesaj('yeni', { ay, sayi: idler.length, rev, son: E.paketGunu(s, ay)?.d?.son, ilk: E.paketGunu(s, ay)?.ilkYayin }, s.marka, s.baglantilar); } });
    },
    async hatirlat(b) { const p = s.marka?.id === b.dataset.id ? s : await cagir('GET', 'marka/' + b.dataset.id), ay = b.dataset.ay, L = E.paketIci(p, ay), g = E.paketGunu(p, ay)?.d; mesaj('hatirlat', { ay, sayi: L.length, bakilan: L.length - E.bakilmayan(p, ay).length, son: g?.son, gecti: g?.gecikti }, p.marka, p.baglantilar, 'hatirlatma'); },
    async notIste(b) { const p = s.marka?.id === b.dataset.id ? s : await cagir('GET', 'marka/' + b.dataset.id), ay = b.dataset.ay, d = p.donemler.find(x => x.ay === ay), t = tarihler(p.marka, ay, d); mesaj(d?.istendi ? 'notHatirlat' : 'not', { ay, son: t?.kilit, teslim: t?.teslim }, p.marka, p.baglantilar, d?.istendi ? 'hatirlatma' : 'istendi'); },
    async yapildi(b) { koy('icerikler', (await cagir('POST', `icerik/${b.dataset.id}/olay`, { tur: 'yapildi' })).icerik); await yenile(); },
    async yonSonuc(b) { const g = s.markalar.find(m => m.id === b.dataset.id).ozet.toplanti.yon, v = g.sonuc === b.dataset.v ? null : b.dataset.v; await cagir('PUT', `donem/${b.dataset.id}/${b.dataset.ay}`, { sonuc: v }); g.sonuc = v; ciz(); },
    /** Bütün markaların teslim günü tek pencerede yazılır; sonrası kendiliğinden işler. */
    teslimGunleri() {
      const M = s.markalar.filter(m => !m.arsiv);
      pencere(html`<form class="form"><header><h2>Teslim günleri</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">Paketin müşteriye gittiği gün. “Önceki ay”: Şubat paketi Ocak’ın o günü gider.</p>
        <ul class="gun-liste">${M.map(m => html`<li data-m="${m.id}"><b>${m.ad}</b><input type="number" inputmode="numeric" min="1" max="31" value="${m.teslimGunu || ''}" placeholder="Gün" aria-label="${m.ad} teslim günü"><select aria-label="${m.ad} teslim ayı">${[['onceki', 'Önceki ay'], ['ayni', 'Aynı ay']].map(([k, ad]) => html`<option value="${k}" ${(m.teslimAy || 'onceki') === k ? ham('selected') : ''}>${ad}</option>`)}</select></li>`)}</ul>
        <p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">Kaydet</button></footer></form>`, { acildi(d, kapat) {
          d.querySelector('form').onsubmit = async e => { e.preventDefault(); const g = d.querySelector('.ana'); if (g.disabled) return; g.disabled = true;
            try { for (const l of d.querySelectorAll('[data-m]')) { const m = M.find(x => x.id === l.dataset.m), gun = +l.querySelector('input').value || null, ay = l.querySelector('select').value; if (gun !== (m.teslimGunu || null) || (gun && ay !== (m.teslimAy || 'onceki'))) await cagir('PUT', 'marka/' + m.id, { teslimGunu: gun, teslimAy: ay }); } Object.assign(s, await cagir('GET', 'markalar')); kapat(); ciz(); bildir('Teslim günleri yazıldı'); }
            catch (x) { d.querySelector('.form-hata').textContent = x.message; g.disabled = false; } };
        } });
    },
    toplantiGit(b) { s.toplantida = b.dataset.v; ciz(true); },
    async takvimLinki() {
      const { anahtar } = await cagir('POST', s.ekip ? 'ayar/takvim' : 'takvim', {}), u = `${kokAdres || location.origin}/takvim/${anahtar}.ics`;
      pencere(html`<div class="form"><header><h2>Takvimime ekle</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">${s.ekip ? 'Bütün markaların not, iç bitiş, teslim, dönüş ve yayın günleri takviminize düşer; değişince kendiliğinden güncellenir. Müşteriye vermeyin.' : 'Sizi ilgilendiren son günler, buluşmalar ve onaylı yayınlar takviminize düşer; tarih değişirse kendiliğinden güncellenir.'}</p><footer><button class="dugme" data-l="kopya">Linki kopyala</button><a class="dugme" href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(u.replace(/^https?/, 'webcal'))}" target="_blank" rel="noopener">Google Takvim</a><a class="dugme ana" href="${u.replace(/^https?/, 'webcal')}">Telefon takvimi</a></footer></div>`, { acildi(d) { d.querySelector('[data-l]').onclick = () => kopyala(u); } });
    },
    /** Paketin yayımlanmamış içeriklerini yayın günlerine dağıtır. Yeri sabit olan (14 Şubat gibi) oynamaz; önce önizleme görünür. */
    async diz(b) {
      if (b.dataset.ay) s.ay = b.dataset.ay;
      const ay = s.ay, y = E.yayinDuzeni(s.marka), l = E.sirala(s.icerikler.filter(i => i.ay === ay && i.durum !== 'yayinda')), bos = l.filter(i => !i.tarih).length, gec = l.filter(i => i.tarih && i.tarih < s.bugun).length;
      if (!l.length) return bildir('Dizilecek içerik yok');
      const yarin = gunEkle(s.bugun, 1), ilk = [ay + '-01', yarin].sort()[1], plan = d => {
        const f = d.querySelector('form'), G = [...f.querySelectorAll('[name=gun]:checked')].map(x => +x.value), sabit = new Set([...f.querySelectorAll('[data-sabit]:checked')].map(x => x.value)), S = new Map(), dolu = new Set([...s.icerikler.filter(i => i.tarih && !l.includes(i)), ...l.filter(i => sabit.has(i.id))].map(i => i.tarih));
        let t = f.elements.bas.value || ilk; for (const i of l) { if (sabit.has(i.id)) { S.set(i.id, { tarih: i.tarih, saat: i.saat }); continue; } let n = 0; while (G.length && (!G.includes(haftaGunu(t)) || dolu.has(t)) && n++ < 400) t = gunEkle(t, 1); S.set(i.id, G.length ? { tarih: t, saat: f.elements.saat.value } : { tarih: i.tarih, saat: i.saat }); if (G.length) t = gunEkle(t, 1); }
        return S;
      };
      pencere(html`<form class="form"><header><h2>${ayAdi(ay)} yayınlarını diz</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">${[bos && `${bos} içeriğin günü yok`, gec && `${gec} yayının günü geçti`].filter(Boolean).join(', ') || 'Sıra korunur, günler yeniden dağıtılır'}. ${bos || gec ? 'Günü olanlar yerinde kalır; oynayacakların “Sabit” işaretini kaldırın.' : 'Yerinde kalacak olanları sabitleyin.'}</p>
        <div class="diz-ayar"><span class="parcali" role="group" aria-label="Yayın günleri">${GUNLER.map((g, n) => html`<label><input type="checkbox" name="gun" value="${n}" ${y.gunler.includes(n) ? ham('checked') : ''}>${g}</label>`)}</span><label>Başlangıç <input type="date" name="bas" value="${ilk}" min="${s.bugun}"></label><label>Saat <input type="time" name="saat" value="${y.saat}"></label></div>
        <ul class="diz-liste">${l.map(i => html`<li data-i="${i.id}"><b>${i.baslik}</b><small></small><label class="kutu"><input type="checkbox" data-sabit value="${i.id}" ${i.tarih ? (bos || gec) && (i.tarih >= s.bugun || i.durum === 'onayli' && !gunuKacti(i, s.bugun)) ? ham('checked') : '' : ham('disabled')}> Sabit</label></li>`)}</ul><p class="uyari" data-tasan hidden></p><p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">Tarihleri yaz</button></footer></form>`, { acildi(d, kapat) {
          const goster = () => { const S = plan(d); for (const i of l) { const x = S.get(i.id), e = d.querySelector(`[data-i="${i.id}"] small`), ayni = x.tarih === i.tarih; e.textContent = `${!ayni && i.tarih ? kisaTarih(i.tarih) + ' → ' : ''}${x.tarih ? `${kisaTarih(x.tarih)} ${GUNLER[haftaGunu(x.tarih)]}${isGunuMu(x.tarih) || haftaGunu(x.tarih) > 4 ? '' : ', resmî tatil'}` : 'gün yok'}`; e.className = ayni ? '' : 'degisti'; }
            const n = [...S.values()].filter(x => x.tarih?.slice(0, 7) > ay).length, u = d.querySelector('[data-tasan]'); u.hidden = !n; u.textContent = `${n} yayın ${ayAdi(ay)} dışına taşıyor. Haftaya bir yayın günü ekleyin ya da içerik sayısını azaltın.`; };
          goster(); d.addEventListener('input', goster); const g = d.querySelector('.ana');
          d.querySelector('form').onsubmit = async e => { e.preventDefault(); if (g.disabled) return; g.disabled = true; const S = plan(d), D = l.filter(i => { const x = S.get(i.id); return x.tarih !== i.tarih || (x.saat || '') !== (i.saat || ''); }), once = D.map(i => ({ id: i.id, eski: S.get(i.id).tarih, tarih: i.tarih, saat: i.saat })), marka = s.marka.id;
            try { const { sayi, atlanan } = await cagir('POST', `marka/${marka}/diz`, { satirlar: D.map(i => ({ id: i.id, eski: i.tarih || null, ...S.get(i.id) })) }); await yenile(); kapat(); bildir((sayi ? `${sayi} yayının günü yazıldı` : 'Değişen gün yok') + (atlanan ? `; ${atlanan} içerik bu sırada değiştiği için atlandı` : ''), !!atlanan, sayi && once.every(x => x.tarih) ? async () => { await cagir('POST', `marka/${marka}/diz`, { satirlar: once }); if (s.marka?.id === marka) await yenile(); } : undefined); }
            catch (x) { d.querySelector('.form-hata').textContent = x.message; g.disabled = false; } };
        } });
    },
    bulusma(b) {
      const x = b.dataset.id ? bul('bulusmalar', b.dataset.id) : {}; if (!x) return; const yaz = x.id && alanKaydet('bulusma/' + x.id, x, () => bul('bulusmalar', x.id), (k, v) => [[k, { ad: 'konu', url: 'link', karar: 'kararlar', tarih: 'tarih', saat: 'saat', tur: 'tür' }[k], v]]); const cekim = (x.tur || b.dataset.tur) === 'cekim', tur = Object.entries(E.BULUSMA_ADI).filter(([k]) => k !== 'cekim');
      form({ baslik: x.id ? (cekim ? 'Çekimi düzenle' : 'Buluşmayı düzenle') : cekim ? 'Yeni çekim' : 'Yeni buluşma', sakla: x.id ? undefined : `bulusma.${cekim}.${s.marka.id}`, degisti: linkDegisti, not: 'Müşteri görür. İleri tarihli olan Gündem’de ve takvimde görünür.', alanlar: [
        ...(cekim ? [] : [{ ad: 'tur', etiket: 'Tür', tip: 'secim', secenek: tur, deger: x.tur || 'workshop' }]), { ad: 'ad', etiket: cekim ? 'Ne, nerede' : 'Konu', deger: x.ad, zorunlu: 1, ornek: cekim ? 'Showroom, yeni koleksiyon' : 'Marka yönü ve ilk altı ay' },
        { ad: 'tarih', etiket: 'Tarih', tip: 'date', deger: x.tarih || (cekim ? '' : s.bugun), zorunlu: 1, yarim: 1 }, { ad: 'saat', etiket: 'Saat', tip: 'time', deger: x.saat, yarim: 1 }, { ad: 'url', etiket: cekim ? 'Çekim planı linki' : 'Sunum linki', tip: 'url', deger: x.url, ipucu: cekim ? '' : 'Figma, Drive ya da Slides. Sonra da eklenebilir.' },
        ...(cekim ? [] : [{ ad: 'karar', etiket: 'Çıkan kararlar', tip: 'metin', satir: 5, deger: x.karar, ipucu: 'Her satıra bir karar. En üstte, “Geçerli kararlar”da durur.' }])],
        async kaydet(v, _, fark) { const y = x.id ? (Object.keys(fark).length ? await yaz(_, fark) : x) : await cagir('POST', 'bulusma', { ...v, ...(cekim ? { tur: 'cekim' } : {}), marka: s.marka.id }); if (!cekim) s.dosya = y.id; await yenile(); }, sil: x.id && { yap: async () => { await cagir('DELETE', 'bulusma/' + x.id); s.dosya = null; await yenile(); } } });
    },
    cekim(b) { const x = bul('bulusmalar', b.dataset.id); pencere(html`<div class="form"><header><h2>${x.ad}</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p>Çekim, ${E.gunAdi(x.tarih)}${x.saat ? ', ' + x.saat : ''}</p>${x.url ? html`<footer><a class="dugme" href="${x.url}" target="_blank" rel="noopener">Çekim planını aç</a></footer>` : ''}</div>`); },

    icerikEkle(b) { form({ baslik: 'Yeni içerik', sakla: 'yeni.' + s.marka.id, degisti: linkDegisti, alanlar: [{ ad: 'url', etiket: 'Dosya linkleri', tip: 'metin', satir: 2, ipucu: 'Her satıra bir link. Sonra da eklenebilir.' }, ...icerikAlanlari(b?.dataset.tarih ? { tarih: b.dataset.tarih, ay: b.dataset.tarih.slice(0, 7) } : {})], async kaydet({ url, ...v }) { const r = await cagir('POST', `marka/${s.marka.id}/toplu`, { satirlar: [{ ...icerikVeri(v), linkler: url.split(/\s+/).filter(Boolean) }] }); await yenile(); git('icerik', r.icerikler[0].id); denetle(r.teslimler); } }); },
    icerikDuzenle(b) { const i = bul('icerikler', b.dataset.id); form({ baslik: 'İçeriği düzenle', sakla: 'icerik.' + i.id, not: i.durum === 'onayli' ? 'Bu içerik onaylı.' : i.durum === 'onayda' || i.durum === 'revizyon' ? 'Bu içerik müşteriye açık; değişiklik hemen görünür.' : null, alanlar: [...(i.durum === 'onayli' ? [{ ad: 'kucuk', etiket: 'Metni değiştirirseniz', tip: 'secim', secenek: [['', 'Yeniden onaya gitsin'], ['1', 'Yalnız yazım düzeltmesi, onay kalsın']] }] : []), ...icerikAlanlari(i)], async kaydet(_, d, { kucuk, ...fark }) { if (!Object.keys(fark).length) return; await cagir('PUT', 'icerik/' + i.id, { ...('platform' in fark ? icerikVeri(fark) : fark), ...(kucuk ? { kucuk: true } : {}), rv: i.rv || 0 }); await yenile(); }, sil: { yap: async () => { await cagir('DELETE', 'icerik/' + i.id); await yukle(s.marka.id); git('icerik'); } } }); },
    async planAl() { const { planAl } = await import('./plan.js'); planAl({ s, cagir, async bitti(r) { s.ay = r.ay; await yenile(); git('icerik', r.ay); bildir([r.icerikler.length && `${r.icerikler.length} içerik eklendi`, r.surum && `${r.surum} içerik güncellendi`].filter(Boolean).join(', ')); denetle(r.teslimler); } }); },
    toplu() {
      const [y, a] = s.ay.split('-').map(Number), oku = t => (R => { const A = [...new Set(R.map(x => x.tarih?.ay).filter(Boolean))], tek = A.length === 1 && A[0] !== a && (Y => `${Y}-${String(A[0]).padStart(2, '0')}`)(R.find(x => x.tarih).tarih.yil || y + (A[0] - a < -6 ? 1 : A[0] - a > 6 ? -1 : 0)); return R.map(x => { const ty = x.tarih?.yil || y + (x.tarih && x.tarih.ay - a < -6 ? 1 : x.tarih && x.tarih.ay - a > 6 ? -1 : 0), td = x.tarih && `${ty}-${String(x.tarih.ay).padStart(2, '0')}-${String(x.tarih.gun).padStart(2, '0')}`; const kay = td && (+td.slice(0, 4) - y) * 12 + +td.slice(5, 7) - a; return { baslik: x.baslik || 'Adsız içerik', tip: x.tip || (x.linkler.length > 1 ? 'carousel' : 'post'), ay: td && (Math.abs(kay) > 1 || kay && !R.some(z => z.tarih?.ay === a)) ? td.slice(0, 7) : !td && tek || s.ay, tarih: td || null, saat: x.saat, linkler: x.linkler }; }); })(topluCoz(t));
      form({ baslik: `${ayAdi(s.ay)}: toplu ekle`, not: 'Her satır bir içerik. Tarih, tür, başlık ve linkleri istediğiniz sırayla yazın.', dugme: 'Taslak olarak ekle', alanlar: [{ ad: 'metin', etiket: 'Liste', tip: 'metin', satir: 9, zorunlu: 1, deger: bellek.getItem('hub.toplu.' + s.marka.id), ornek: `05.${String(a).padStart(2, '0')} reels Showroom turu https://drive.google.com/…\n08.${String(a).padStart(2, '0')} post Yeni koleksiyon https://drive.google.com/…` }, { ad: 'sorumlu', etiket: 'Hepsinin sorumlusu', oneri: E.ekipAdlari(s), ipucu: 'İsteğe bağlı. Müşteri görmez.' }],
        degisti(_, v, d) { bellek.setItem('hub.toplu.' + s.marka.id, v.metin); d.querySelector('[data-ek=metin]').innerHTML = html`<ul class="on-liste">${oku(v.metin).map(x => html`<li><b>${x.baslik}</b> <span>${TIP[x.tip]}${x.tarih ? ', ' + tarih(x.tarih) : ', tarih yok'}${x.saat ? ' ' + x.saat : ''}, ${x.linkler.length || 'link yok'}${x.linkler.length ? ' link' : ''}${x.ay === s.ay ? '' : `, ${ayAdi(x.ay)} paketi`}</span>${tekrar(x.linkler).map(y => html`<small class="uyari">${y}</small>`)}</li>`)}</ul>`.s; },
        async kaydet(v) { const r = await cagir('POST', `marka/${s.marka.id}/toplu`, { satirlar: oku(v.metin).map(x => ({ ...x, sorumlu: v.sorumlu })) }); bellek.removeItem('hub.toplu.' + s.marka.id); s.ay = r.icerikler.some(i => i.ay === s.ay) ? s.ay : r.icerikler[0].ay; await yenile(); git('icerik', s.ay); bildir([...new Set(r.icerikler.map(i => i.ay))].sort().map(x => `${ayAdi(x)}: ${r.icerikler.filter(i => i.ay === x).length} taslak`).join(', ') + ' eklendi'); denetle(r.teslimler); } });
    },
    // Yalnız sorumlusu boş olanlara yazılır; bu sırada başkasının yazdığı ad durur.
    sorumluAta() {
      const l = E.sorumlusuz(s), marka = s.marka.id; if (!l.length) return bildir('Bu ayda sorumlusu boş içerik yok');
      form({ baslik: 'Boş olanların sorumlusu', not: `${ayAdi(s.ay)} planında sorumlusu yazılmamış ${l.length} içeriğe yazılır. Ötekiler değişmez.`, dugme: 'Ata', alanlar: [{ ad: 'sorumlu', etiket: 'Sorumlu', zorunlu: 1, oneri: E.ekipAdlari(s), ipucu: 'Müşteri görmez' }], async kaydet(v) { const { sayi } = await cagir('POST', `marka/${marka}/sorumlu`, { idler: l.map(i => i.id), sorumlu: v.sorumlu }); await yenile(); bildir(sayi ? `${sayi} içeriğin sorumlusu yazıldı` : 'Bu içeriklere bu sırada sorumlu yazılmış; değişiklik yapılmadı'); } });
    },
    teslimEkle(b) { teslimFormu({ icerik: bul('icerikler', b.dataset.id), yeniSurum: !!b.dataset.yeni }); }, teslimDuzenle(b) { teslimFormu({ t: bul('teslimler', b.dataset.id) }); }, dosyaEkle() { teslimFormu({}); },
    // Geniş ekranda dosya sağdaki alanda, telefonda tam boy pencerede açılır.
    dosyaAc(b) {
      const L = E.dosyaListesi(s, s.yol[0]), t = L.find(x => x.id === b.dataset.id) || bul('teslimler', b.dataset.id) || E.stratejiYolu(s).find(x => x.id === b.dataset.id); if (!t) return;
      if (s.yol[0] === 'strateji') { s.dosya = t.id; ciz(); if (!matchMedia('(min-width:961px)').matches) kok.querySelector('.kuyu')?.scrollIntoView({ block: 'start' }); return; }
      if (!['dosyalar', 'strateji'].includes(s.yol[0]) || !matchMedia('(min-width:961px)').matches) return dosyaPenceresi(L.includes(t) ? L : [t], t);
      s.dosya = t.id; ciz();
    },
    dosyaGit(b) { const L = E.dosyaListesi(s, s.yol[0]), n = L.findIndex(x => x.id === (s.yol[0] === 'strateji' ? kok.querySelector('.yol-satir.secili [data-id]')?.dataset.id : kok.querySelector('.kuyu .sahne-alt [data-is=kirik]')?.dataset.id)); s.dosya = L[(n + +b.dataset.yon + L.length) % L.length].id; ciz(); },
    buyut(b) { const t = acik.get(b.dataset.id), L = E.dosyaListesi(s, s.yol[0]); if (t) dosyaPenceresi(!t.icerik && L.some(x => x.id === t.id) ? L : [t], t); },
    oynat(b) { oynat(b.closest('.vid')); }, hafif(b) { hafif(b.closest('.vid')); },
    yenidenDene(b) { baslatCerceve(b.closest('.kare')); },
    odak() {
      const ay = s.ay, oku = () => s.donemler.find(x => x.ay === ay), d = oku() || {}, AD = { odak: 'müşterinin notları', yon: 'kreatif yön', teslim: 'teslim günü', klasor: 'plan klasörü' }, t = tarihler(s.marka, ay, d), yaz = alanKaydet(`donem/${s.marka.id}/${ay}`, d, oku, (k, x) => [[k, AD[k], x]]);
      form({ baslik: `${ayAdi(ay)} notları`, sakla: `odak.${s.marka.id}.${ay}`, not: t && s.bugun > t.kilit ? `Bu ayın notları ${E.gunAdi(t.kilit)} günü kapandı. Yeni gelen isteği ${ayAdi(ayKay(ay, 1))} ayına yazın; acilse buraya ekleyin.` : null, alanlar: [
        { ad: 'odak', etiket: 'Müşterinin notları', tip: 'metin', satir: 4, deger: d.odak, ipucu: 'Müşteri görür. E-postadan ya da WhatsApp’tan geleni yapıştırın.' }, { ad: 'yon', etiket: 'Kreatif yön', tip: 'metin', satir: 4, deger: d.yon, ipucu: 'Müşteri görmez. Aylık toplantıdan gelir.' },
        { ad: 'teslim', etiket: 'Bu ayın teslim günü', tip: 'date', deger: d.teslim || t?.teslim || '', yarim: 1, ipucu: 'Kayarsa yalnız burayı değiştirin; öteki tarihler ondan çıkar.' }, { ad: 'klasor', etiket: 'Drive plan klasörü', tip: 'url', deger: d.klasor, yarim: 1 }], degisti: linkDegisti,
        async kaydet(_, pen, fark) { if (Object.keys(fark).length) koy('donemler', await yaz(pen, fark)); await yenile(); } });
    },
    etkinlikEkle() { IS.etkinlikDuzenle({ dataset: {} }); },
    etkinlikDuzenle(b) { const e = b.dataset.id ? bul('etkinlikler', b.dataset.id) : {}; form({ baslik: e.id ? 'Etkinliği düzenle' : 'Yeni etkinlik', alanlar: [{ ad: 'ad', etiket: 'Ad', deger: e.ad, zorunlu: 1 }, { ad: 'tarih', etiket: 'Başlangıç', tip: 'date', deger: e.tarih, yarim: 1 }, { ad: 'bitis', etiket: 'Bitiş', tip: 'date', deger: e.bitis, yarim: 1 }, { ad: 'belirsiz', etiket: 'Tarih belli değilse', deger: e.belirsiz, ornek: 'Son çeyrek', yarim: 1 }, { ad: 'yer', etiket: 'Ülke veya yer', deger: e.yer, yarim: 1 }, { ad: 'not', etiket: 'Not', tip: 'metin', satir: 2, deger: e.not }], async kaydet(v) { await cagir(e.id ? 'PUT' : 'POST', 'etkinlik' + (e.id ? '/' + e.id : ''), { ...v, marka: s.marka.id }); await yenile(); }, sil: e.id && { yap: async () => { await cagir('DELETE', 'etkinlik/' + e.id); await yenile(); } } }); },
    etkinlik(b) { const e = bul('etkinlikler', b.dataset.id); pencere(html`<div class="form"><header><h2>${e.ad}</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p>${tarih(e.tarih)}${e.bitis ? ' – ' + tarih(e.bitis) : ''}${e.yer ? ' · ' + e.yer : ''}</p>${e.not ? html`<p>${e.not}</p>` : ''}</div>`); },
    async arsivdenCikar(b) { await cagir('PUT', 'marka/' + b.dataset.id, { arsiv: false }); await yonlendir(); bildir('Marka panoya döndü'); },
    markaDuzenle(b) { const m = b.dataset.yeni ? {} : s.marka, h = m.aylikHedef || {}, alanlar = [
        { ad: 'ad', etiket: 'Marka adı', deger: m.ad, zorunlu: 1 }, { ad: 'hesap', etiket: 'Instagram hesabı', deger: m.hesap, ornek: 'markaadi', yarim: 1 }, { ad: 'kisi', etiket: 'Müşteride onay veren', deger: m.kisi, yarim: 1 }, { ad: 'teslimGunu', etiket: 'Aylık teslim günü', tip: 'number', deger: m.teslimGunu, ornek: 'Örneğin 15', yarim: 1 }, { ad: 'teslimAy', etiket: 'Teslim hangi ayda', tip: 'secim', secenek: [['onceki', 'Bir önceki ayda'], ['ayni', 'Aynı ayın içinde']], deger: m.teslimAy || 'onceki', yarim: 1 }, { ad: 'aylikSayi', etiket: 'Ayda kaç içerik', tip: 'number', deger: m.aylikSayi || Object.values(h).reduce((a, n) => a + (+n || 0), 0) || '', ornek: '12', yarim: 1 }, { ad: 'muhatap', etiket: 'Stüdyodaki muhatabı', deger: m.muhatap, yarim: 1, ornek: 'Ad, e-posta ya da telefon', ipucu: 'Müşteri sayfasında görünür.' },
        { ad: 'donusGun', etiket: 'Müşteri dönüşü, iş günü', tip: 'number', deger: m.donusGun ?? 3, yarim: 1, devam: 1 }, { ad: 'yayinSaat', etiket: 'Yayın saati', tip: 'time', deger: E.yayinDuzeni(m).saat, yarim: 1, devam: 1 }, { ad: 'yayinlar', etiket: 'Yayın günleri', deger: (E.yayinDuzeni(m).gunler).map(n => GUNLER[n]).join(', '), ornek: 'Sal, Per', yarim: 1, devam: 1 }, ...(m.id ? [{ ad: 'logo', etiket: 'Logo linki', tip: 'url', deger: m.logo, yarim: 1, devam: 1 }, { ad: 'kapak', etiket: 'Ana sayfa kapağı', tip: 'url', deger: m.kapak, ipucu: 'Drive’daki yatay bir görselin linki. Boşsa son içerikler görünür.', devam: 1 }] : [])];
      const etiket = k => alanlar.find(a => a.ad === k).etiket, yaz = alanKaydet('marka/' + m.id, m, () => s.marka, (k, x, eski) => k === 'yayinGun' ? [['yayinlar', etiket('yayinlar'), (x || []).map(n => GUNLER[n]).join(', ')]] : [[k, etiket(k), String(x ?? '')]]);
      form({ baslik: m.id ? 'Marka ayarları' : 'Yeni marka', alanlar, async kaydet(v, d, fark) {
        const veri = o => { const y = { ...o }; if ('hesap' in y) y.hesap = y.hesap.replace(/^@/, ''); if ('yayinlar' in y) { y.yayinGun = String(y.yayinlar).toLocaleLowerCase('tr').replace(/pazartesi/g, 'pzt').replace(/cumartesi/g, 'cmt').split(/[,\s]+/).map(g => GUNLER.findIndex(x => g && x.toLocaleLowerCase('tr') === g.toLocaleLowerCase('tr').slice(0, 3))).filter(n => n >= 0); delete y.yayinlar; } return y; };
        if (m.id && !Object.keys(fark).length) return;
        const y = m.id ? await yaz(d, veri(fark)) : await cagir('POST', 'marka', veri(v)); s.markalar = null; if (m.id) await yenile(); else location.hash = '#' + y.id + '.icerik'; },
      sil: m.id && { etiket: m.arsiv ? 'Arşivden çıkar' : 'Arşivle', uyari: m.arsiv ? 'Panoya dönsün mü?' : 'Arşivlensin mi? Sonra geri alınabilir', yap: async () => { await cagir('PUT', 'marka/' + m.id, { arsiv: !m.arsiv }); s.marka = null; location.hash = '#markalar'; } } }); },
    linkler() {
      const cizL = d => { d.innerHTML = html`<div class="form"><header><h2>Müşteri linkleri</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">Her kişiye kendi linkini verin; kararlar o adla kaydedilir. Linki olan herkes sayfayı açabilir.</p>
        <div class="linkler">${s.baglantilar.map(k => html`<div><b>${k.ad}</b><small>${k.rol === 'onay' ? 'Onaylayan' : 'İzleyen'}</small><span class="bosluk"></span><button class="dugme" data-l="kopya" data-id="${k.id}">Linki kopyala</button><a class="dugme" href="${link(k)}" target="_blank" rel="noopener">Müşteri gözüyle aç</a><button class="yazi" data-l="yenile" data-id="${k.id}">Linki yenile</button><button class="yazi" data-l="sil" data-id="${k.id}">Sil</button></div>`)}</div>
        <form class="yeni-link"><label class="gizli" for="yl-ad">Ad</label><input id="yl-ad" name="ad" required placeholder="Kişi adı"><label class="gizli" for="yl-rol">Yetki</label><select id="yl-rol" name="rol"><option value="onay">Onaylayan</option><option value="izle">İzleyen</option></select><button class="dugme ana">Ekle</button></form></div>`.s; };
      pencere('', { acildi(d) {
        cizL(d); const emin = {};
        d.addEventListener('submit', async e => { e.preventDefault(); try { koy('baglantilar', await cagir('POST', 'baglanti', { marka: s.marka.id, ...Object.fromEntries(new FormData(e.target)) })); cizL(d); } catch (x) { bildir(x.message, true); } });
        d.addEventListener('click', async e => { const b = e.target.closest('[data-l]'); if (!b) return; const k = bul('baglantilar', b.dataset.id), t = b.dataset.l; if (t === 'kopya') return kopyala(link(k)); if (!emin[t + k.id]) { emin[t + k.id] = 1; b.textContent = t === 'sil' ? 'Emin misiniz?' : 'Eski link kapanır, emin misiniz?'; return; }
          try { if (t === 'sil') { await cagir('DELETE', 'baglanti/' + k.id); s.baglantilar = s.baglantilar.filter(x => x !== k); } else { koy('baglantilar', await cagir('POST', `baglanti/${k.id}/yenile`, {})); bildir('Yeni link hazır; eskisi kapandı'); } cizL(d); } catch (x) { bildir(x.message, true); } });
      } });
    }
  };
  // Kaydedilemeyen hücreler: s.hucre yazılan, s.cakis başkasının yazdığı, s.gorulen kullanıcının değiştirmeden önce gördüğü değer.
  const duz = x => String(x ?? '').replace(/\r\n?/g, '\n'), birak = (ad, id, h) => { const y = s[ad]?.[id]; if (!y) return; delete y[h]; if (!Object.keys(y).length) delete s[ad][id]; }, tut = (ad, id, h, v) => { s[ad] = { ...s[ad], [id]: { ...s[ad]?.[id], [h]: v } }; };
  const cakisan = id => Object.keys(s.cakis?.[id] || {})[0], hucreBitti = (id, h) => ['hucre', 'cakis', 'gorulen'].forEach(ad => birak(ad, id, h));
  IS.hucreBirak = b => { const id = b.closest('.ay-satir').dataset.id; hucreBitti(id, cakisan(id)); ciz(); };
  // Çakışma varsa yalnız sorulan hücre yazılır; yoksa bekleyenlerin hepsi yeniden denenir.
  IS.hucreDene = b => { const r = b.closest('.ay-satir'), id = r.dataset.id, c = cakisan(id); for (const h of c ? [c] : Object.keys(s.hucre?.[id] || {})) { const x = r.querySelector(`[data-hucre=${h}]`); if (c) { x.dataset.gorulen = s.cakis[id][h]; birak('cakis', id, h); } x.dispatchEvent(new Event('change', { bubbles: true })); } };
  const ortam = { s, cagir, ciz, yenile, git, koy, bul, form, pencere, bildir, link };
  document.addEventListener('click', e => {
    const g = e.target.closest?.('.isaret-kip .resim'); if (!g || e.target.closest('.nokta')) return;
    const k = g.getBoundingClientRect(), yuz = (a, b) => Math.round(Math.min(100, Math.max(0, 100 * a / b)) * 10) / 10, id = document.querySelector('[data-form=yorum]').dataset.id;
    const nokta = { t: g.dataset.t, x: yuz(e.clientX - k.left, k.width), y: yuz(e.clientY - k.top, k.height) }, surum = E.surumler(s, bul('icerikler', id)).son;
    form({ baslik: 'Bu noktaya not', dugme: 'Notu bırak', not: s.ekip ? 'Müşteri bu notu görür.' : null, alanlar: [{ ad: 'metin', etiket: 'Burada ne değişsin?', tip: 'metin', satir: 3, zorunlu: 1 }], async kaydet(v) { const y = await cagir('POST', `icerik/${id}/olay`, { tur: 'yorum', metin: v.metin, nokta, surum }); koy('olaylar', y.olay); ciz(); bildir(s.ekip ? 'Not eklendi' : 'İşaret eklendi. Hepsi bitince “Değişiklik iste”ye basın.'); } });
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-is]'); if (!b) return; const f = IS[b.dataset.is] || raporEylem[b.dataset.is]; if (!f) return;
    if (b.dataset.mesgul) return; b.dataset.mesgul = 1;
    try { await (IS[b.dataset.is] ? f(b) : f(ortam, b)); } catch (x) { if (!x.iptal) bildir(x.message, true); } finally { delete b.dataset.mesgul; }
  });
  document.addEventListener('submit', async e => { const f = e.target.closest('[data-form=yorum]'); if (!f) return; e.preventDefault(); const v = new FormData(f), g = f.querySelector('button'); if (!v.get('metin').trim() || g.disabled) return; g.disabled = true; try { const y = await cagir('POST', `icerik/${f.dataset.id}/olay`, { tur: 'yorum', metin: v.get('metin'), ic: !!v.get('ic') }); koy('olaylar', y.olay); f.reset(); f.querySelector('textarea').value = ''; bellek.removeItem('hub.not.' + f.dataset.id); ciz(); } catch (x) { bildir(x.message, true); } finally { g.disabled = false; } });
  const sira = {}, benim = {}; // aynı içeriğin hücreleri sırayla kaydedilir; kendi son yazdığımız çakışma sayılmaz
  document.addEventListener('change', e => {
    const h = e.target.dataset.hucre, r = h && e.target.closest('.ay-satir'); if (!r) return;
    const x = e.target, id = r.dataset.id, n = r.querySelector('[role=status]'), deger = x.value, marka = s.marka.id, ilk = bul('icerikler', id), gorulen = x.dataset.gorulen; n.className = ''; n.textContent = 'Kaydediliyor…';
    sira[id] = (sira[id] || Promise.resolve()).then(async once => {
      const burada = () => s.marka?.id === marka, son = () => [burada() && bul('icerikler', id), once, ilk].filter(Boolean).sort((a, c) => (c.rv || 0) - (a.rv || 0))[0];
      // Ekranda eski hâli dururken başkası yazdıysa üstüne yazılmaz, sorulur.
      const degisti = () => { const v = duz(son()[h]); if (v === duz(gorulen) || v === duz(deger) || v === benim[id + h]) return false; tut('cakis', id, h, v); return true; };
      const kalan = () => { const v = s.hucre?.[id]; n.className = v ? 'uyari' : ''; if (v) n.innerHTML = E.kayitsiz(s.cakis?.[id]?.[cakisan(id)]).s; return !!v; };
      let y;
      try {
        if (degisti()) throw new Error('Başkası değiştirdi');
        y = await cagir('PUT', 'icerik/' + id, { [h]: deger || null, rv: son().rv || 0 }); koy('icerikler', y); hucreBitti(id, h); x.dataset.gorulen = benim[id + h] = duz(y[h]);
        if (!kalan()) { n.textContent = y.ay !== s.ay ? ayAdi(y.ay) + ' planına taşındı' : 'Kaydedildi'; } r.querySelector('.durum').outerHTML = durumEt(y.durum).s; if (h === 'sorumlu' && burada()) document.querySelector('[data-is=sorumluAta]')?.toggleAttribute('hidden', !E.sorumlusuz(s).length), document.getElementById('ekip-adlari')?.replaceChildren(...E.ekipAdlari(s).map(v => Object.assign(document.createElement('option'), { value: v }))); }
      // Kaydedilemeyen yazı saklanır; başka ekrana geçip dönünce de yerindedir.
      catch (z) { tut('hucre', id, h, deger); tut('gorulen', id, h, gorulen); n.title = z.message;
        if (z.kod === 409 && burada()) { await yukle(marka).catch(() => {}); degisti(); }
        kalan(); if (!burada()) bildir(`“${ilk.baslik}” kaydedilemedi. Yazdığınız ay tablosunda duruyor.`, true); }
      if (!r.isConnected && burada() && !hucrede() && !document.querySelector('dialog[open]')) ciz();
      return y || once;
    });
  });
  document.addEventListener('change', e => { if (e.target.dataset.degis === 'marka') location.hash = '#' + e.target.value + '.' + (s.yol[0] || 'simdi').replace('karar', 'simdi'); });
  // Takvimde sürükleyerek tarih değiştirme (ekip). Klavye ve telefonda aynı iş ay tablosundan ya da içerik formundan yapılır.
  let tasinan = null; const hedefGun = e => tasinan && e.target.closest?.('[data-gun]'), izSil = () => document.querySelectorAll('.gun.uzerinde').forEach(x => x.classList.remove('uzerinde'));
  // “Geri al” başka markaya geçildikten sonra da çalışır.
  const tasi = async (id, gun, eski, rv, geri) => { if (eski === gun) return; try { const y = await cagir('PUT', 'icerik/' + id, { tarih: gun, rv, gorulen: { tarih: eski } }); if (s.marka?.id === y.marka) { koy('icerikler', y); ciz(); } bildir(`“${y.baslik}” ${tarih(gun)} gününe alındı`, false, geri ? undefined : () => tasi(id, eski, gun, y.rv || 0, true)); }
    catch (x) { if (x.kod !== 409) return bildir(x.message, true); if (s.marka) await yenile().catch(() => {}); const i = s.marka && bul('icerikler', id); bildir(i && i.tarih !== eski ? `“${i.baslik}” için az önce başkası ${i.tarih ? tarih(i.tarih) + ' gününü seçti' : 'tarihi kaldırdı'}; taşınmadı. Gerekirse yeniden taşıyın.` : x.message, true); } };
  document.addEventListener('dragstart', e => { const a = e.target.closest?.('[data-tasi][draggable=true]'); tasinan = a?.dataset.tasi || null; if (a) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', a.dataset.tasi); } });
  document.addEventListener('dragover', e => { const g = hedefGun(e); izSil(); if (g) { e.preventDefault(); g.classList.add('uzerinde'); } });
  document.addEventListener('drop', e => { const g = hedefGun(e), id = tasinan; izSil(); tasinan = null; if (g) { e.preventDefault(); const i = bul('icerikler', id); tasi(id, g.dataset.gun, i.tarih, i.rv || 0); } });
  document.addEventListener('dragend', () => { tasinan = null; izSil(); });
  document.addEventListener('error', gorselHatasi, true); document.addEventListener('load', gorselGeldi, true); VIDEO_OLAY.forEach(o => document.addEventListener(o, videoOlayi, true));
  document.addEventListener('input', e => { if (e.target.id === 'yorum') { const id = e.target.closest('form').dataset.id; e.target.value || !s.ekip ? bellek.setItem('hub.not.' + id, e.target.value) : bellek.removeItem('hub.not.' + id); if (!s.ekip) { clearTimeout(notSaati); notSaati = setTimeout(notuKaydet, 900); dugmeleriAyarla(id, e.target.value.trim()); } } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelector('.sahte-tam')?.classList.remove('sahte-tam'); if (e.target.closest?.('input,textarea,select,dialog') || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return; const x = document.querySelector('main .serit'); if (x && x.children.length > 1) { e.preventDefault(); IS.kaydir({ parentElement: x.parentElement, dataset: { yon: e.key === 'ArrowLeft' ? -1 : 1 } }); } else { const g = document.querySelector(`main .kuyu [data-is=dosyaGit][data-yon="${e.key === 'ArrowLeft' ? -1 : 1}"]`); if (g?.offsetParent) { e.preventDefault(); IS.dosyaGit(g); } } });
  document.addEventListener('toggle', e => { const b = e.target.dataset?.b; if (b) e.target.open ? E.kapali.delete(b) : E.kapali.add(b); }, true);
  // Kayıtlar sırayla gider: yazarken biten bir önceki kayıtla çakışmaz.
  let toplantiSaati, toplantiSira = Promise.resolve(); const toplantiKaydet = x => { clearTimeout(toplantiSaati); return toplantiSira = toplantiSira.then(() => toplantiYaz(x)); };
  const toplantiYaz = async x => {
    const id = x.closest('.toplanti')?.dataset.marka, y = s.markalar?.find(m => m.id === id)?.ozet.toplanti.gelecek, k = x.dataset.toplanti, v = x.value.trim(); if (!y) return; const kayit = (y.kayitli ||= { odak: y.odak || '', yon: y.yon || '' }); if (v === kayit[k]) return;
    const durum = t => { const d = document.querySelector('[data-toplanti-durum]'); if (d) d.textContent = t; }, once = kayit[k]; y[k] = v; durum('Kaydediliyor…');
    try { const d = await cagir('PUT', `donem/${id}/${x.dataset.ay}`, { [k]: v, rv: y.rv, gorulen: { [k]: once } }); y.rv = d.rv; kayit[k] = v; durum('Kaydedildi'); }
    catch (e) { durum(e.kod === 409 ? 'Başkası da yazdı. Yazdığınızı kopyalayıp sayfayı yenileyin.' : 'Bağlantı yok; yeniden denenecek. Bu sayfayı kapatmayın.'); if (!e.kod) setTimeout(() => toplantiKaydet(document.querySelector(`.toplanti[data-marka="${id}"] [data-toplanti=${k}]`) || x), 5000); else bildir(e.message, true); }
  };
  document.addEventListener('input', e => { if (e.target.dataset?.toplanti) { clearTimeout(toplantiSaati); toplantiSaati = setTimeout(() => toplantiKaydet(e.target), 800); } });
  document.addEventListener('focusout', e => { if (e.target.dataset?.toplanti) toplantiKaydet(e.target); });
  document.addEventListener('focusout', e => { if (e.target.id === 'yorum' && !s.ekip && e.target.value.trim() !== e.target.dataset.ilk) notuKaydet(); });
  addEventListener('pagehide', () => { if (!s.ekip) notuKaydet(); else document.querySelectorAll('[data-toplanti]').forEach(toplantiYaz); });
  addEventListener('hashchange', e => { if (!s.ekip) notuKaydet(); if (geriKarsila()) return history.pushState(null, '', e.oldURL); yonlendir(); });
  // Sekmeye dönünce veri tazelenir; yazı yazılıyorsa dokunulmaz. Yanıt beklenirken yazılmaya başlandıysa gelen veri de alınmaz: ekranda görülmeyen hâl onaylanmasın.
  const mesgul = () => !!(document.querySelector('dialog[open], .ay-tablo, .isaret-kip') || (x => x && x.value.trim() !== x.dataset.ilk && (x.value || !s.ekip))(document.getElementById('yorum')) || document.fullscreenElement);
  document.addEventListener('visibilitychange', async () => {
    // Gece açık kalan ana ekran sabah dünün işlerini göstermesin.
    if (!document.hidden && !s.marka && s.hedef === null && !document.querySelector('dialog[open]')) try { const y = await cagir('GET', 'markalar'); if (s.hedef === null && !document.querySelector('dialog[open]') && !document.activeElement?.dataset?.toplanti) { Object.assign(s, y); ciz(); } } catch { /* bağlantı yoksa eldeki veri kalır */ }
    if (document.hidden && s.marka && !s.ekip) notuKaydet();
    if (document.hidden || !s.marka || mesgul()) return; try { if (await yukle(s.marka.id, () => !mesgul())) ciz(); } catch { /* bağlantı yoksa eldeki veri kalır */ } });
  // Aynı pakete iki kişi bakarken biri ötekinin notunu ve kararını yarım dakikada görür.
  if (!s.ekip && !demo) setInterval(async () => { if (document.hidden || !s.marka || mesgul() || !s.icerikler.some(i => i.durum === 'onayda')) return; try { if (await yukle(s.marka.id, () => !mesgul())) ciz(); } catch { /* bağlantı yoksa eldeki veri kalır */ } }, 30000);
  yonlendir();
  return { s, yonlendir };
}
