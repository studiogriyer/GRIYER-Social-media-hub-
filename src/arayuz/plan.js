// Drive'daki aylık planı içeriklere çevirir. PDF bu bilgisayarda okunur; hiçbir dosya başka bir servise gitmez.
import { baglantiCoz } from '../baglanti.js';
import { eslestir, kutular, birlestir, metinCoz, baslikBul, ayBul, yay, izi, ayniIz, metinIzi } from '../plan.js';
import { html, ham, pencere, ayAdi, TIP } from './yardimci.js';

const ARAC = '/arac/', b64 = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(b); });
const tuval = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
const blob = (c, q) => new Promise(ok => c.toBlob(ok, 'image/jpeg', q));

async function kes(sayfa, k) {
  const w = k.x1 - k.x0, h = k.y1 - k.y0, o = Math.min(1, 1440 / w), c = tuval(w * o, h * o), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(sayfa, k.x0, k.y0, w, h, 0, 0, c.width, c.height);
  const i = tuval(9, 8), y = i.getContext('2d', { willReadFrequently: true }); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, 9, 8); const p = y.getImageData(0, 0, 9, 8).data, gri = Array.from({ length: 72 }, (_, n) => .3 * p[n * 4] + .59 * p[n * 4 + 1] + .11 * p[n * 4 + 2]);
  let b; for (const q of [.88, .78, .65, .5]) { b = await blob(c, q); if (b.size < 1.2e6) break; }
  return { b, url: URL.createObjectURL(b), iz: izi(gri) };
}
/** Kaba kutunun kenarını asıl çözünürlükte bulur; beyaz çizgi kalmaz. */
function incelt(x, k, z) {
  const w = k.x1 - k.x0, h = k.y1 - k.y0, p = x.getImageData(k.x0, k.y0, w, h).data, dolu = (a, b) => { const i = (b * w + a) * 4; return Math.max(Math.abs(p[i] - z[0]), Math.abs(p[i + 1] - z[1]), Math.abs(p[i + 2] - z[2])) > 26; };
  const satir = y => { let n = 0; for (let a = 0; a < w; a += 3) if (dolu(a, y)) n++; return n * 3 > w * .04; }, sutun = a => { let n = 0; for (let y = 0; y < h; y += 3) if (dolu(a, y)) n++; return n * 3 > h * .04; };
  let y0 = 0, y1 = h - 1, x0 = 0, x1 = w - 1; while (y0 < y1 && !satir(y0)) y0++; while (y1 > y0 && !satir(y1)) y1--; while (x0 < x1 && !sutun(x0)) x0++; while (x1 > x0 && !sutun(x1)) x1--;
  return { x0: k.x0 + x0 + 2, y0: k.y0 + y0 + 2, x1: k.x0 + x1 - 1, y1: k.y0 + y1 - 1 };
}
/** Zemine eriyen fotoğrafın (ör. beyaz fon) solup giden alt kenarı da görsele aittir; alttaki yazıya ya da görsele taşmaz. */
function uzat(x, k, z, alt) {
  const w = k.x1 - k.x0, h = Math.min(alt, k.y1 + Math.round((k.y1 - k.y0) * .2)) - k.y1; if (h < 12) return k;
  const p = x.getImageData(k.x0, k.y1, w, h).data; let y = 0; for (; y < h; y++) { let n = 0; for (let a = 0; a < w; a += 3) { const i = (y * w + a) * 4; if (Math.abs(p[i] - z[0]) + Math.abs(p[i + 1] - z[1]) + Math.abs(p[i + 2] - z[2]) >= 4) n++; } if (n * 3 < w * .4) break; }
  return y > 12 ? { ...k, y1: k.y1 + y - 1 } : k;
}

let okuyucu; // metin tanıma ilk gereken sayfada yüklenir, sonra elde tutulur
async function tanima() {
  if (!okuyucu) okuyucu = (async () => { const { createWorker } = (await import(ARAC + 'metin.js')).default, o = { workerPath: ARAC + 'metin-isci.js', corePath: ARAC + 'cekirdek', langPath: ARAC + 'dil', workerBlobURL: false, gzip: true, errorHandler() {} }; return Promise.all([createWorker(['tur', 'eng', 'spa'], 1, o), createWorker('tur', 1, o)]); })();
  try { return await okuyucu; } catch (e) { okuyucu = null; throw e; }
}
const satirlari = r => (r.data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines)).map(l => ({ text: l.text, conf: l.confidence, y0: l.bbox.y0, y1: l.bbox.y1 }));

/** PDF'in kendi yazısı (düzleştirilmemişse): aynı hizadaki parçalar satır olur. */
function pdfSatirlari(t, g, x0) {
  const S = []; for (const i of t.items) { if (!i.str?.trim()) continue; const [a, y] = g.convertToViewportPoint(i.transform[4], i.transform[5]), b = Math.hypot(i.transform[2], i.transform[3]) * g.scale; if (a < x0) continue; const s = S.find(s => Math.abs(s.y1 - y) < b * .4); if (s) s.p.push([a, i.str, a + i.width * g.scale]); else S.push({ y0: y - b, y1: y, b, p: [[a, i.str, a + i.width * g.scale]] }); }
  return S.map(s => ({ y0: s.y0, y1: s.y1, text: s.p.sort((a, b) => a[0] - b[0]).reduce((m, [a, str, son], n) => { const once = s.p[n - 1]; return m + (once && a - once[2] > s.b * .15 && !/\s$/.test(m) ? ' ' : '') + str; }, '') }));
}

/** Her sayfadan {no, metin, not, gorseller, yazi}. Numarasız sayfalar (kapak, ızgara, teşekkür) atlanır. */
export async function planOku(veri, { ilerle = () => {}, surer = () => true } = {}) {
  const P = await import(ARAC + 'pdf.js').catch(() => { throw Object.assign(new Error('Okuma aracı yüklenemedi. Hub’ı kurulum komutuyla güncelleyip tekrar deneyin.'), { goster: true }); }); P.GlobalWorkerOptions.workerSrc = ARAC + 'pdf-isci.js';
  const is = P.getDocument({ data: veri, isEvalSupported: false, maxImageSize: -1 }), d = await is.promise, L = [];
  try {
    for (let n = 1; n <= d.numPages; n++) {
      if (!surer()) throw new Error('Durduruldu'); ilerle(n, d.numPages);
      const s = await d.getPage(n), boy = s.getViewport({ scale: 1 }), g = s.getViewport({ scale: 8800 / boy.width > 1 && boy.width > 8800 ? 1 : 8800 / boy.width }), c = tuval(g.width, g.height), x = c.getContext('2d', { willReadFrequently: true });
      await s.render({ canvas: c, viewport: g, background: '#fff' }).promise;
      const yazi = await s.getTextContent(), I = P.OPS, liste = await s.getOperatorList();
      // Sayfanın tamamı tek resimse (Önizleme'de küçültülen PDF) içindeki yazı katmanı güvenilmez; resimden okunur.
      let m = [1, 0, 0, 1, 0, 0]; const yigin = []; let duzResim = false;
      liste.fnArray.forEach((f, k) => { const a = liste.argsArray[k]; if (f === I.save) yigin.push(m); else if (f === I.restore) m = yigin.pop() || m; else if (f === I.transform) m = P.Util.transform(m, a); else if (f === I.paintImageXObject && Math.abs(m[0] * m[3]) > boy.width * boy.height * .85) duzResim = true; });
      const o = 1100 / c.width, kc = tuval(1100, c.height * o), kx = kc.getContext('2d', { willReadFrequently: true }); kx.imageSmoothingQuality = 'high'; kx.drawImage(c, 0, 0, kc.width, kc.height);
      const pk = kx.getImageData(0, 0, kc.width, kc.height).data, z = [pk[0], pk[1], pk[2]], K = kutular(pk, kc.width, kc.height).map(k => incelt(x, { x0: Math.max(0, Math.floor(k.x0 / o) - 6), y0: Math.max(0, Math.floor(k.y0 / o) - 6), x1: Math.min(c.width, Math.ceil(k.x1 / o) + 6), y1: Math.min(c.height, Math.ceil(k.y1 / o) + 6) }, z)).map((k, _, T) => uzat(x, k, z, Math.min(c.height, ...T.filter(t => t.y0 > k.y1).map(t => t.y0 - 8))));
      let etiket = []; const son = { sayfa: n, no: null, metin: '', not: '', gorseller: [] }, sagda = K[0] && K[0].x1 < c.width * .7 ? K[0].x1 : 0;
      if (!duzResim && yazi.items.some(i => /\S/.test(i.str || ''))) {
        Object.assign(son, metinCoz(pdfSatirlari(yazi, g, sagda))); etiket = yazi.items.filter(i => /^\s*video\s*$/i.test(i.str || '')).map(i => { const [a, y] = g.convertToViewportPoint(i.transform[4], i.transform[5]); return { x: a + i.width * g.scale / 2, y }; }); if (son.no == null) son.no = metinCoz(pdfSatirlari(yazi, g, 0)).no;
      } else if (K.length < 9 && !(K[0] && K[0].x1 - K[0].x0 > c.width * .9)) {
        const w = await tanima(), oy = Math.min(1, 5400 / c.width), oku = async x0 => {
          const t = tuval((c.width - x0) * oy, c.height * oy), tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.filter = 'grayscale(1)'; tx.drawImage(c, x0, 0, c.width - x0, c.height, 0, 0, t.width, t.height); tx.filter = 'none'; tx.fillStyle = `rgb(${z})`;
          for (const k of K) tx.fillRect((k.x0 - x0 - 8) * oy, (k.y0 - 8) * oy, (k.x1 - k.x0 + 16) * oy, (k.y1 - k.y0 + 16) * oy);
          const r = await Promise.all(w.map(q => q.recognize(t, {}, { blocks: true }))); return { ...metinCoz(birlestir(satirlari(r[0]), satirlari(r[1]))), t };
        };
        let r = await oku(sagda); if (r.no == null && !r.metin && sagda) r = await oku(0); Object.assign(son, { no: r.no, metin: r.metin, not: r.not });
        // Devam karelerinin hemen üstündeki “video” yazısı ayrı bir şeritte aranır.
        for (const y of [...new Set(K.slice(1).map(k => k.y0))].filter((y, k, T) => !T.slice(0, k).some(o => Math.abs(o - y) < c.height * .02)).slice(0, 3)) {
          const h = Math.min(y - 6, c.height * .06); if (h < 20) continue; const t = tuval(c.width * oy, h * oy + 60), tx = t.getContext('2d'); tx.fillStyle = `rgb(${z})`; tx.fillRect(0, 0, t.width, t.height); tx.drawImage(c, 0, y - 6 - h, c.width, h, 0, 30, t.width, h * oy);
          for (const k of K) if (k.y1 > y - 6 - h && k.y0 < y - 20) tx.fillRect((k.x0 - 8) * oy, 30, (k.x1 - k.x0 + 16) * oy, (k.y1 + 8 - (y - 6 - h)) * oy);
          const q = await w[0].recognize(t, {}, { blocks: true }); for (const s of (q.data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words)))) if (/^\W*video\W*$/i.test(s.text)) etiket.push({ x: (s.bbox.x0 + s.bbox.x1) / 2 / oy, y: y - 10 });
        }
        if (r.metin && K.length) { const kucuk = tuval(r.t.width / 2, r.t.height / 2); kucuk.getContext('2d').drawImage(r.t, 0, 0, kucuk.width, kucuk.height); son.yazi = URL.createObjectURL(await blob(kucuk, .7)); }
      }
      // Numara okunamadıysa ama sayfa bir içeriğe benziyorsa sıradaki numara verilir.
      if (son.no == null && son.metin.length > 60 && K.length && K.length < 9 && L.length) son.no = L.at(-1).no + 1;
      if (son.no != null && !L.some(y => y.no === son.no)) { for (const k of K) son.gorseller.push({ ...await kes(c, k), video: K[0] !== k && etiket.some(e => e.x > k.x0 && e.x < k.x1 && e.y < k.y0 + 20 && k.y0 - e.y < c.height * .06) }); L.push(son); }
      s.cleanup(); c.width = c.height = 0;
    }
  } finally { await is.destroy(); }
  return L.sort((a, b) => a.no - b.no);
}

const DR = id => `https://drive.google.com/file/d/${id}/view`, KP = id => `https://drive.google.com/thumbnail?id=${id}&sz=w300`;
const idAl = (u, tur) => { const c = baglantiCoz(u); return c?.tur === tur ? c.id : null; };
const GUNLER = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

/** s: ekran durumu · cagir: API · bitti({icerikler, teslimler, ay}) */
export function planAl({ s, cagir, bitti }) {
  const klasor = s.donemler.find(d => d.ay === s.ay)?.klasor || '';
  pencere(html`<form class="form plan"><header><h2>Drive’dan planı al</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><div class="plan-govde">
    <p class="soluk">Klasördeki plan PDF’i okunur; görseller, metinler ve numaralı videolar içeriklere dönüşür. Eklemeden önce kontrol edersiniz.</p>
    <div class="alan"><label for="pl-k">Ayın Drive klasörü</label><input id="pl-k" name="klasor" inputmode="url" autocapitalize="off" placeholder="https://drive.google.com/drive/folders/…" value="${idAl(klasor, 'drive-klasor') ? klasor : ''}"></div>
    <div class="alan"><label for="pl-p">Plan PDF’i</label><input id="pl-p" name="plan" inputmode="url" autocapitalize="off" placeholder="Klasörün içindeyse boş bırakın"><small>İki linkin paylaşımı da “Bağlantıya sahip olan herkes” olmalı.</small></div></div>
    <p class="form-hata" role="alert"></p><p class="plan-durum" role="status"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">Planı oku</button></footer></form>`, { sinif: 'plan-pencere', acildi(d, kapat) {
    const f = d.querySelector('form'), hata = d.querySelector('.form-hata'), durum = d.querySelector('.plan-durum'), ana = d.querySelector('.ana'), govde = d.querySelector('.plan-govde'); let R = null, adresler = []; const de = t => { durum.textContent = t; };
    d.addEventListener('close', () => adresler.forEach(u => URL.revokeObjectURL(u)));
    const mevcut = (i, h) => s.icerikler.find(e => e.ay === R.ay && (h ? e.tip === 'story' && e.baslik === i.ad : e.no === i.no)), gorselIzi = e => String(e.iz || '').split('|')[0], yaziIzi = e => String(e.iz || '').split('|')[1];
    const dosyaYeni = (i, e) => i.dosyalar.some(y => !s.teslimler.some(t => t.icerik === e.id && t.url.includes(y.id)));

    async function oku() {
      const v = Object.fromEntries(new FormData(f)), k = v.klasor.trim(), p = v.plan.trim(), kid = idAl(k, 'drive-klasor') || idAl(p, 'drive-klasor'), pid = idAl(p, 'drive') || idAl(k, 'drive');
      if (!kid && !pid) throw new Error('Drive klasörünün ya da plan PDF’inin linkini yapıştırın.');
      de('Klasör okunuyor…'); const K = kid ? await cagir('GET', 'plan/klasor?id=' + kid) : { dosyalar: [], acilmayan: [] }, planId = pid || K.plan;
      if (!planId) throw new Error('Klasörde plan PDF’i bulunamadı. PDF’i klasöre ekleyin ya da linkini ayrıca yapıştırın.');
      de('Plan indiriliyor…'); const y = await fetch('/api/plan/pdf?id=' + planId, { headers: { 'x-hub': '1' } }); if (!y.ok) throw new Error((await y.json().catch(() => ({}))).hata || 'Plan indirilemedi. Tekrar deneyin.');
      const ad = decodeURIComponent(y.headers.get('x-ad') || ''), veri = new Uint8Array(await y.arrayBuffer()); let L;
      try { L = await planOku(veri, { surer: () => d.open, ilerle: (n, t) => de(`Sayfa ${n} / ${t} okunuyor… Bu pencereyi açık tutun.`) }); } catch (e) { if (!d.open) return; console.error(e); if (e.goster) throw e; throw new Error('Plan okunamadı. PDF’i Figma’dan yeniden dışa aktarıp deneyin.'); }
      adresler = L.flatMap(x => [x.yazi, ...x.gorseller.map(g => g.url)]).filter(Boolean); if (!d.open) return adresler.forEach(u => URL.revokeObjectURL(u));
      if (!L.length) throw new Error('PDF’te numaralı içerik bulunamadı. Sayfa başlığı “01_İçerik Metni” gibi olmalı.');
      R = { ...eslestir(L, K.dosyalar.filter(x => x.id !== planId)), acilmayan: K.acilmayan, ay: ayBul(ad) || ayBul(K.ad || '') || s.ay, klasor: kid ? k || p : null }; f.dataset.asama = 'kontrol'; kontrol();
    }

    function kontrol() {
      const kucukler = i => html`<div class="plan-kucuk">${i.dosyalar.filter(x => x.cins === 'gorsel').length ? '' : i.gorseller.map(g => html`<span class="${g.video ? 'video' : ''}"><img src="${g.url}" alt=""></span>`)}${i.dosyalar.map(x => html`<figure><img src="${KP(x.id)}" alt="" referrerpolicy="no-referrer"><figcaption>${x.cins === 'video' ? '▶ ' : ''}${x.ad}</figcaption></figure>`)}</div>`;
      const satir = (i, a, h) => { const e = mevcut(i, h), iz = (i.gorseller || []).map(g => g.iz).join('.'), yazi = metinIzi(i.metin), gorselAyni = e && (h || !e.iz || ayniIz(gorselIzi(e), iz)) && !dosyaYeni(i, e), yaziAyni = e && (h || (e.iz ? yaziIzi(e) === yazi : (e.metin || '') === i.metin)), ayni = gorselAyni && yaziAyni, elle = e?.iz && !yaziAyni && metinIzi(e.metin) !== yaziIzi(e); i.izler = h ? null : iz + '|' + yazi; i.e = e; i.gorselAyni = gorselAyni;
        return html`<section class="plan-satir" data-a="${a}"><header><b>${h ? 'Hikâye' : String(i.no).padStart(2, '0')}</b><select name="${a}.yap" aria-label="Ne yapılsın">${e ? html`<option value="atla" ${ayni ? ham('selected') : ''}>Dokunma, hub’da var</option><option value="yeni" ${ayni ? '' : ham('selected')}>Yeni sürüm olarak ekle</option>` : html`<option value="ekle">Ekle</option><option value="atla">Ekleme</option>`}</select>${e ? html`<span class="soluk">${ayni ? 'Değişiklik yok' : [!gorselAyni && 'görseller', !yaziAyni && 'metin'].filter(Boolean).join(' ve ') + ' değişmiş'}</span>` : ''}</header>${elle ? html`<p class="uyari">Bu metin hub’da elle düzeltilmiş; buradaki metin onun yerine geçer.</p>` : ''}
          ${kucukler(i)}<div class="plan-alan"><input name="${a}.baslik" value="${e ? e.baslik : h ? i.ad : baslikBul(i.metin) || 'Adsız içerik'}" aria-label="Başlık" required><select name="${a}.tip" aria-label="Tür">${Object.entries(TIP).map(([k, t]) => html`<option value="${k}" ${k === i.tip ? ham('selected') : ''}>${t}</option>`)}</select><input type="date" name="${a}.tarih" aria-label="Yayın tarihi" value="${e?.tarih || (h && i.tarih && +R.ay.slice(5) === i.tarih.ay ? `${R.ay}-${String(i.tarih.gun).padStart(2, '0')}` : '')}"></div>
          <textarea name="${a}.metin" rows="${h ? 2 : 7}" aria-label="Metin" placeholder="Metin">${h && e ? e.metin || '' : i.metin || ''}</textarea>${i.yazi ? html`<details><summary>PDF’teki yazıyla karşılaştır</summary><img src="${i.yazi}" alt="PDF’teki metin"></details>` : ''}${(i.uyari || []).map(u => html`<p class="uyari">${u}</p>`)}${i.not ? html`<p class="soluk">Ekip notu olarak kalır: ${i.not}</p>` : ''}</section>`; };
      R.hikayeler.forEach(h => { h.tip = 'story'; h.gorseller = []; h.metin ||= ''; });
      govde.innerHTML = html`<div class="plan-ust"><div class="alan"><label for="pl-ay">Hangi ayın planı?</label><input type="month" id="pl-ay" name="ay" value="${R.ay}" required placeholder="Örneğin 2026-11"></div><fieldset><legend>Yayın günleri</legend><div class="plan-gun">${GUNLER.map((g, n) => html`<label><input type="checkbox" name="gun" value="${n + 1}">${g}</label>`)}</div></fieldset></div>
        <p class="soluk">Günleri seçerseniz tarihler aya sırayla dağıtılır; sonra tek tek değiştirebilirsiniz.</p>${R.acilmayan.length ? html`<p class="uyari">Bu alt klasörler açılamadı: ${R.acilmayan.join(', ')}. Paylaşımlarını kontrol edin.</p>` : ''}
        ${R.icerikler.map((i, n) => satir(i, 'i' + n))}${R.hikayeler.map((i, n) => satir(i, 'h' + n, true))}
        ${R.kalan.length ? html`<section class="plan-satir"><header><b>Eşleşmeyen dosyalar</b></header><p class="soluk">Hangi içeriğe ait olduğunu seçin ya da boş bırakın.</p>${R.kalan.map((x, n) => html`<div class="plan-kalan"><span>${x.yer ? x.yer + ' / ' : ''}${x.ad}</span><select name="kalan.${n}" aria-label="${x.ad} hangi içerikte"><option value="">Ekleme</option>${R.icerikler.map((i, k) => html`<option value="${k}">${String(i.no).padStart(2, '0')}</option>`)}</select></div>`)}</section>` : ''}`.s;
      say(); de(''); d.scrollTop = 0;
    }
    const kayitlar = () => { const v = new FormData(f); return [...R.icerikler.map((i, n) => ['i' + n, i]), ...R.hikayeler.map((i, n) => ['h' + n, i])].map(([a, i]) => ({ a, i, yap: v.get(a + '.yap'), baslik: v.get(a + '.baslik').trim(), tip: v.get(a + '.tip'), tarih: v.get(a + '.tarih') || null, metin: v.get(a + '.metin').trim() })); };
    const say = () => { const L = kayitlar(), e = L.filter(x => x.yap === 'ekle').length, y = L.filter(x => x.yap === 'yeni').length; ana.disabled = !(e + y); ana.textContent = [e && `${e} taslak ekle`, y && `${y} yeni sürüm`].filter(Boolean).join(' · ') || 'Eklenecek içerik yok'; f.querySelectorAll('.plan-satir[data-a]').forEach(x => x.classList.toggle('atlandi', L.find(k => k.a === x.dataset.a).yap === 'atla')); };

    async function ekle() {
      const v = new FormData(f), ay = v.get('ay'), L = kayitlar().filter(x => x.yap !== 'atla'); if (!/^\d{4}-\d{2}$/.test(ay)) throw new Error('Ayı 2026-11 gibi yazın.');
      const disari = L.find(x => x.tarih && x.tarih.slice(0, 7) !== ay); if (disari) throw new Error(`“${disari.baslik}” tarihi ${ayAdi(ay)} dışında. Tarihi ya da ayı düzeltin.`);
      const ek = {}; R.kalan.forEach((x, n) => { const k = v.get('kalan.' + n); if (k !== '' && k != null) (ek[k] ||= []).push(x); });
      // Önce görseller; yarıda kalırsa yeniden basınca yüklenmiş olanlar yinelenmez.
      const is = L.flatMap(x => { const dg = [...x.i.dosyalar, ...(ek[x.a.slice(1)] && x.a[0] === 'i' ? ek[x.a.slice(1)] : [])]; x.dg = dg; const cizim = dg.some(y => y.cins === 'gorsel') && x.tip !== 'reel' ? [] : x.i.gorseller; x.cizim = cizim; return cizim.filter(g => !g.adres); }); let n = 0;
      de(is.length ? `Görseller yükleniyor… 0 / ${is.length}` : 'Ekleniyor…');
      await Promise.all(Array.from({ length: 4 }, async () => { for (let g; (g = is.shift());) { g.adres = (await cagir('POST', 'gorsel', { marka: s.marka.id, veri: await b64(g.b) })).url; de(`Görseller yükleniyor… ${++n} / ${n + is.length}`); } }));
      de('Ekleniyor…');
      const link = x => { const vid = x.dg.filter(y => y.cins === 'video').map(y => ({ url: DR(y.id), video: true })), res = x.dg.filter(y => y.cins === 'gorsel').map(y => ({ url: DR(y.id) })), c = x.cizim.map(g => ({ url: g.adres, v: g.video }));
        // Tek videolu içerikte PDF'teki kare kapak olur; kaydırmalıda video da sıraya girer.
        if (x.tip !== 'carousel' && vid.length) return vid.map((y, k) => (k === 0 && c[0] ? { ...y, kapak: c[0].url } : y));
        const temiz = l => l.map(({ v, ...y }) => y), yer = c.filter(y => y.v); if (res.length) return [...res, ...vid];
        // PDF'te “video” yazan karenin yerine videonun kendisi geçer; kare kapağı olur.
        return vid.length && yer.length === vid.length ? c.map(({ v, ...y }) => (v ? { ...vid.shift(), kapak: y.url } : y)) : [...temiz(c), ...vid]; };
      const veri = x => ({ baslik: x.baslik, tip: x.tip, tarih: x.tarih, metin: x.metin, no: x.i.no ?? null, iz: x.i.izler || null, ...(x.i.not ? { icNot: x.i.not } : {}) }), yeni = L.filter(x => x.yap === 'ekle'), surum = L.filter(x => x.yap === 'yeni'); let r = { icerikler: [], teslimler: [] };
      for (const x of surum) { const { icNot, ...g } = veri(x), T = link(x), e = x.i.e, farkli = !x.i.gorselAyni || x.dg.length > x.i.dosyalar.length;
        if (farkli && T.length && !x.i.eklendi) { r.teslimler.push(...(await cagir('POST', 'teslim', { marka: s.marka.id, icerik: e.id, linkler: T, yeniSurum: true })).teslimler); x.i.eklendi = true; } await cagir('PUT', 'icerik/' + e.id, { ...g, ay }); }
      if (yeni.length) { const y = await cagir('POST', `marka/${s.marka.id}/toplu`, { satirlar: yeni.map((x, k) => ({ ...veri(x), ay, sira: x.i.no ?? 50 + k, linkler: link(x) })) }); r = { icerikler: y.icerikler, teslimler: [...r.teslimler, ...y.teslimler] }; }
      kapat(); await bitti({ ...r, ay, surum: surum.length });
    }
    f.addEventListener('change', e => { if (!R) return; if (e.target.name === 'gun') { const G = [...f.querySelectorAll('[name=gun]:checked')].map(x => +x.value), L = [...f.querySelectorAll('.plan-satir[data-a^=i]:not(.atlandi) [type=date]')], ay = f.elements.ay.value; if (G.length) yay(ay, G, L.length, ay < s.bugun.slice(0, 7) ? '' : s.bugun).forEach((t, n) => { L[n].value = t || ''; }); de(G.length && L.some(x => !x.value) ? 'Seçilen günler yetmedi; kalan tarihleri elle yazın.' : ''); } if (e.target.name === 'ay' && e.target.value) { R.ay = e.target.value; kontrol(); return; } say(); });
    f.addEventListener('submit', async e => { e.preventDefault(); if (ana.disabled) return; ana.disabled = true; hata.textContent = ''; try { await (R ? ekle() : oku()); } catch (x) { hata.textContent = x.message; de(''); } finally { if (R) say(); else ana.disabled = false; } });
  } });
}
