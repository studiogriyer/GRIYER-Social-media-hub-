// Drive'daki aylık planı içeriklere çevirir. PDF bu bilgisayarda okunur; hiçbir dosya başka bir servise gitmez.
import { baglantiCoz } from '../baglanti.js';
import { sutunBasi, yazisiz, yarila, bol, esle, eslestir, kareler, aylariBul, linkleriCoz, kapakAyi, yilsizAy, kutular, birlestir, metinCoz, baslikBul, ayBul, cinsi, yay, izi, ayniIz, metinIzi } from '../plan.js';
import { html, ham, pencere, ayAdi, TIP } from './yardimci.js';

const ARAC = '/arac/', b64 = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(b); });
const tuval = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
const blob = (c, q) => new Promise(ok => c.toBlob(ok, 'image/jpeg', q));

async function kes(sayfa, k) {
  const w = k.x1 - k.x0, h = k.y1 - k.y0, o = Math.min(1, 1080 / w), c = tuval(w * o, h * o), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(sayfa, k.x0, k.y0, w, h, 0, 0, c.width, c.height);
  const i = tuval(9, 8), y = i.getContext('2d', { willReadFrequently: true }); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, 9, 8); const p = y.getImageData(0, 0, 9, 8).data, gri = Array.from({ length: 72 }, (_, n) => .3 * p[n * 4] + .59 * p[n * 4 + 1] + .11 * p[n * 4 + 2]);
  let b; for (const q of [.88, .78, .65, .5]) { b = await blob(c, q); if (b.size < 1.2e6) break; }
  return { b, url: URL.createObjectURL(b), iz: izi(gri) };
}
/** Kaba kutunun kenarını asıl çözünürlükte bulur; beyaz çizgi kalmaz. */
function incelt(x, k, z) {
  const w = k.x1 - k.x0, h = k.y1 - k.y0, p = x.getImageData(k.x0, k.y0, w, h).data, dolu = (a, b) => { const i = (b * w + a) * 4; return Math.max(Math.abs(p[i] - z[0]), Math.abs(p[i + 1] - z[1]), Math.abs(p[i + 2] - z[2])) > 14; };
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

const goruntu = async (c, q) => URL.createObjectURL(await blob(c, q));
/** Eski aylar küçük saklanır. */
async function kucult(b, en) { const r = await createImageBitmap(b); if (r.width <= en) return b; const c = tuval(en, r.height * en / r.width), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(r, 0, 0, c.width, c.height); r.close(); return blob(c, .8); }

/**
 * {ay, icerikler:[{no, metin, not, gorseller, yazi}]}. Kapaktan ay okunur; numarasız sayfalar (profil ızgarası, teşekkür) atlanır.
 * Aynı numaralı ikinci sayfa (“İç Metni”) ilkine katılır.
 */
export async function planOku(kaynak, { ilerle = () => {}, surer = () => true } = {}) {
  const P = await import(ARAC + 'pdf.js').catch(() => { throw Object.assign(new Error('Okuma aracı yüklenemedi. Hub’ı kurulum komutuyla güncelleyip tekrar deneyin.'), { goster: true }); }); P.GlobalWorkerOptions.workerSrc = ARAC + 'pdf-isci.js';
  const is = P.getDocument({ ...(typeof kaynak === 'string' ? { url: kaynak, rangeChunkSize: 1 << 21, disableAutoFetch: true, disableStream: true } : { data: kaynak }), isEvalSupported: false, maxImageSize: -1, wasmUrl: new URL(ARAC + 'cozucu/', location.href).href, iccUrl: new URL(ARAC + 'cozucu/', location.href).href }), L = []; let ay = null;
  try {
    const d = await is.promise;
    for (let n = 1; n <= d.numPages; n++) {
      if (!surer()) throw new Error('Durduruldu'); ilerle(n, d.numPages);
      const s = await d.getPage(n), boy = s.getViewport({ scale: 1 }), g = s.getViewport({ scale: Math.max(8800 / boy.width, boy.width > 8800 ? 1 : 0) }), c = tuval(g.width, g.height), x = c.getContext('2d', { willReadFrequently: true });
      await s.render({ canvas: c, viewport: g, background: '#fff' }).promise;
      const yazi = await s.getTextContent(), I = P.OPS, liste = await s.getOperatorList();
      // Sayfanın tamamı tek resimse (Önizleme'de küçültülen PDF) içindeki yazı katmanı güvenilmez; resimden okunur.
      let m = [1, 0, 0, 1, 0, 0]; const yigin = []; let duzResim = false;
      liste.fnArray.forEach((f, k) => { const a = liste.argsArray[k]; if (f === I.save) yigin.push(m); else if (f === I.restore) m = yigin.pop() || m; else if (f === I.transform) m = P.Util.transform(m, a); else if (f === I.paintImageXObject && Math.abs(m[0] * m[3]) > boy.width * boy.height * .85) duzResim = true; });
      const resimden = duzResim || !yazi.items.some(i => /\S/.test(i.str || '')), kc = tuval(2200, c.height * 2200 / c.width), kx = kc.getContext('2d', { willReadFrequently: true }); kx.imageSmoothingQuality = 'high'; kx.drawImage(c, 0, 0, kc.width, kc.height);
      const bosalt = () => { s.cleanup(); c.width = c.height = 0; }, { p: pk, w: kw, h: kh } = yarila(kx.getImageData(0, 0, kc.width, kc.height).data, kc.width, kc.height), o = kw / c.width, z = [pk[0], pk[1], pk[2]];
      // Koyu sayfa kapak ya da teşekkür sayfasıdır.
      if (z[0] + z[1] + z[2] < 480) {
        if (n === 1) { let t = yazi.items.map(i => i.str).join(' '); if (resimden) { const y = tuval(2200, c.height * 2200 / c.width), yx = y.getContext('2d'); yx.filter = 'grayscale(1)'; yx.drawImage(c, 0, 0, y.width, y.height); const q = yx.getImageData(0, 0, y.width, y.height); for (let k = 0; k < q.data.length; k += 4) q.data[k] = q.data[k + 1] = q.data[k + 2] = q.data[k] > 200 ? 0 : 255; yx.putImageData(q, 0, 0); t = (await (await tanima())[0].recognize(y)).data.text; } ay = kapakAyi(t); }
        bosalt(); continue;
      }
      const K = esle(bol(yazisiz(kutular(pk, kw, kh), pk, kw).map(k => incelt(x, { x0: Math.max(0, Math.floor(k.x0 / o) - 6), y0: Math.max(0, Math.floor(k.y0 / o) - 6), x1: Math.min(c.width, Math.ceil(k.x1 / o) + 6), y1: Math.min(c.height, Math.ceil(k.y1 / o) + 6) }, z)))).map((k, _, T) => k.bolundu ? k : uzat(x, k, z, Math.min(c.height, ...T.filter(t => t.y0 > k.y1).map(t => t.y0 - 8))));
      const son = { sayfa: n, gorseller: [] }, sagda = K[0] && K[0].x1 < c.width * .7 ? sutunBasi(pk, kw, kh, K.map(k => ({ x0: k.x0 * o, x1: k.x1 * o, y0: k.y0 * o, y1: k.y1 * o }))) / o : 0; let sag, sol = { no: null, not: '' }, etiket = [], reel = false;
      const isaret = (l, olc) => { for (const w of l) { if (/^\W*video\W*$/i.test(w.text)) etiket.push({ x: (w.x0 + w.x1) / 2 / olc, y0: w.y0 / olc, y1: w.y1 / olc }); if (/^\W*reels?\W*$/i.test(w.text)) reel = true; } };
      if (!resimden) {
        const oge = yazi.items.filter(i => i.str?.trim()).map(i => { const [a, y] = g.convertToViewportPoint(i.transform[4], i.transform[5]); return { text: i.str, x0: a, x1: a + i.width * g.scale, y0: y - Math.hypot(i.transform[2], i.transform[3]) * g.scale, y1: y, i }; });
        sag = metinCoz(pdfSatirlari(yazi, g, sagda)); isaret(oge, 1); if (sagda) sol = metinCoz(pdfSatirlari({ items: oge.filter(q => q.x0 < sagda).map(q => q.i) }, g, 0));
      } else if (!(K[0] && K[0].x1 - K[0].x0 > c.width * .9)) {
        const w = await tanima(), oy = Math.min(1, 5400 / c.width), hazirla = (x0, son, oy) => { const t = tuval((c.width - x0) * oy, c.height * oy), tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.filter = 'grayscale(1)'; tx.drawImage(c, x0, 0, c.width - x0, c.height, 0, 0, t.width, t.height); tx.filter = 'none'; tx.fillStyle = `rgb(${z})`; for (const k of K) tx.fillRect((k.x0 - x0 - 8) * oy, (k.y0 - 8) * oy, (k.x1 - k.x0 + 16) * oy, (k.y1 - k.y0 + 16) * oy); son?.(tx); return t; };
        const oku = async x0 => { const t = hazirla(x0, null, oy), r = await Promise.all(w.map(q => q.recognize(t, {}, { blocks: true }))); return { ...metinCoz(birlestir(satirlari(r[0]), satirlari(r[1]))), t }; };
        const sagIs = oku(sagda); let solIs;
        // Görsellerin altı ve üstü: sol başlık, “Not”, “*Reels”, “video”. Metin sütunu kapatılır.
        if (sagda) solIs = (async () => { const alt = Math.min(c.height, ...K.slice(1).filter(k => k.y0 > K[0].y1).map(k => k.y0 - c.height * .06)), os = Math.min(1, 3400 / c.width), t = hazirla(0, tx => tx.fillRect(sagda * os + 6, 0, c.width, alt * os), os), r = await w[1].recognize(t, {}, { blocks: true }); isaret((r.data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.flatMap(l => l.words))).map(q => ({ text: q.text, ...q.bbox })), os); sol = metinCoz(satirlari(r)); })();
        sag = await sagIs; await solIs; if (sag.no == null && !sag.metin && sagda) sag = await oku(0);
        if (sag.metin && K.length) { const kk = tuval(sag.t.width / 2, sag.t.height / 2); kk.getContext('2d').drawImage(sag.t, 0, 0, kk.width, kk.height); son.yazi = await goruntu(kk, .7); }
      } else { bosalt(); continue; }
      // İki başlık ayrıysa daha önce geçmeyen doğrudur; hiçbiri okunamadıysa ama sayfa içeriğe benziyorsa sıradaki numara verilir.
      const gecti = no => L.some(y => y.no === no); let no = sol.no ?? sag.no; if (sol.no != null && sag.no != null && sol.no !== sag.no) { no = !gecti(sol.no) ? sol.no : sag.no; son.numaraUyari = `Planda görsel başlığı ${sol.no}, metin başlığı ${sag.no}; ${no} kabul edildi`; }
      if (no == null && (sag.numarasiz || sol.numarasiz) && sag.metin && K.length && K.length < 12) no = (L.at(-1)?.no || 0) + 1; // eski planlarda başlık yalnız “İçerik Metni:”
      if (no == null && sag.metin.length > 60 && K.length && K.length < 9 && L.length) no = L.at(-1).no + 1;
      if (no != null) {
        for (const k of K) { const e = v => v.x > k.x0 && v.x < k.x1 && ((v.y0 < k.y0 + 20 && k.y0 - v.y1 < c.height * .06) || (v.y1 > k.y1 - 20 && v.y0 - k.y1 < c.height * .05)); son.gorseller.push({ ...await kes(c, k), video: K[0] !== k && (!!k.etiketli || etiket.some(e)) }); }
        const not = [sag.not, sol.not].filter(Boolean).join('\n'), e = L.find(y => y.no === no), ic = sag.ic && sag.metin ? 'Görselin içindeki metin: ' + sag.metin : '';
        if (e) {
          for (const y of son.gorseller) if (!e.gorseller.some(q => ayniIz(q.iz, y.iz))) e.gorseller.push(y); else URL.revokeObjectURL(y.url);
          if (!sag.ic && sag.metin && sag.metin !== e.metin) { e.metin = [e.metin, sag.metin].filter(Boolean).join('\n\n'); e.yazi ||= son.yazi; } e.not = [e.not, not, ic].filter(Boolean).join('\n'); e.reel ||= reel; e.numaraUyari ||= son.numaraUyari;
        } else L.push({ ...son, no, metin: sag.ic ? '' : sag.metin, not: [not, ic].filter(Boolean).join('\n'), platform: sag.platform, reel });
      }
      bosalt();
    }
  } finally { await is.destroy(); }
  return { ay, icerikler: L.sort((a, b) => a.no - b.no) };
}

const DR = id => `https://drive.google.com/file/d/${id}/view`, KP = id => `https://drive.google.com/thumbnail?id=${id}&sz=w300`;
const PARALEL = 8, BUYUK = 9e7, GUNLER = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

/** s: ekran durumu · cagir: API · bitti({icerikler, teslimler, ay, surum}) */
export function planAl({ s, cagir, bitti }) {
  pencere(html`<form class="form plan"><header><h2>Drive’dan planı al</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><div class="plan-govde"></div>
    <p class="form-hata" role="alert"></p><p class="plan-durum" role="status"></p><footer><button type="button" class="dugme" data-geri hidden>← Aylar</button><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Kapat</button><button class="dugme ana">Ayları bul</button></footer></form>`, { sinif: 'plan-pencere', acildi(d, kapat) {
    const f = d.querySelector('form'), hata = d.querySelector('.form-hata'), durum = d.querySelector('.plan-durum'), ana = d.querySelector('.ana'), geri = d.querySelector('[data-geri]'), govde = d.querySelector('.plan-govde'), de = t => { durum.textContent = t; };
    let asama = 'link', R = null, adresler = [], aylar = (s.marka.planlar || []).map(a => ({ ...a })); const eklenen = { icerikler: [], teslimler: [], surum: 0, ay: null }, birak = () => { adresler.forEach(u => URL.revokeObjectURL(u)); adresler = []; R = null; };
    d.addEventListener('close', () => { birak(); if (eklenen.ay) bitti(eklenen); });
    const mevcut = (i, h) => s.icerikler.find(e => e.ay === R.ay && (h ? e.no == null && e.baslik === i.ad : e.no === i.no)), gorselIzi = e => String(e.iz || '').split('|')[0], yaziIzi = e => String(e.iz || '').split('|')[1];
    const dosyaYeni = (i, e) => i.dosyalar.some(y => !s.teslimler.some(t => t.icerik === e.id && t.url.includes(y.id))), sirali = () => aylar.sort((a, b) => (b.ay || '9999').localeCompare(a.ay || '9999'));
    const sakla = () => cagir('PUT', 'marka/' + s.marka.id, { planlar: sirali().slice(0, 120).map(({ id, ay, ad }) => ({ id, ay, ad })) }).then(m => { s.marka.planlar = m.planlar; }, () => {});

    /* 1. adım: linkler */
    function linkEkrani() {
      asama = 'link'; birak(); geri.hidden = !aylar.length; ana.hidden = false; ana.disabled = false; ana.textContent = 'Ayları bul'; de(''); const k = s.donemler.find(x => x.ay === s.ay)?.klasor || '';
      govde.innerHTML = html`<div class="alan"><label for="pl-k">Drive linkleri</label><textarea id="pl-k" name="linkler" rows="6" spellcheck="false" autocapitalize="off" placeholder="https://drive.google.com/drive/folders/…">${!aylar.length && /drive\.google/.test(k) ? k : ''}</textarea></div>
        <ul class="plan-ipucu soluk"><li>Tek ay: <b>05_Plan</b> klasörünün linki yeter.</li><li>Bütün aylar: Notion’daki “Monthly Content Plans” sayfasını seçip kopyalayın, buraya yapıştırın. Linkleri hub ayıklar.</li><li>Markanın üst klasörünü verirseniz ayları içinden bulur; yeni ay açılınca link gerekmez.</li><li>Paylaşım “Bağlantıya sahip olan herkes” olmalı.</li></ul>`.s; f.elements.linkler.focus();
    }
    const listele = id => cagir('GET', 'plan/klasor?id=' + id);
    async function aylariAl(linkler) {
      let n = 0, bulunan = 0; const kapali = [], is = [...linkler], bos = []; de(`Klasörlere bakılıyor… 0 / ${linkler.length}`);
      await Promise.all(Array.from({ length: Math.min(PARALEL, linkler.length) }, async () => { for (let l; (l = is.shift());) {
        let B = null, neden; if (l.cins !== 'dosya') try { B = await aylariBul(listele, l.id); } catch (e) { neden = e.message; }
        // open?id= linki klasör değilse plan PDF'inin kendisidir.
        if (!B && l.cins !== 'klasor') { const y = await fetch('/api/plan/pdf?id=' + l.id, { headers: { 'x-hub': '1', range: 'bytes=0-9' } }), ad = decodeURIComponent(y.headers.get('x-ad') || ''); y.body?.cancel(); if (y.ok) B = [{ id: l.id, ad: '', dosyalar: [], acilmayan: [], atlanan: [], plan: { id: l.id, ad }, ay: ayBul(ad), tekPdf: true }]; }
        if (!B) kapali.push(`${l.ay ? ayAdi(l.ay) : l.id.slice(0, 8) + '…'}: ${neden || 'açılamadı'}`); else if (!B.length) bos.push(l.ay ? ayAdi(l.ay) : l.id.slice(0, 8) + '…');
        for (const b of B || []) { bulunan++; const e = aylar.find(a => a.id === b.id), y = { id: b.id, ad: b.plan.ad, ay: b.ay || (B.length === 1 ? l.ay : null) || e?.ay || null, k: b, kaynak: l.id }; if (e) Object.assign(e, y); else aylar.push(y); }
        de(`Klasörlere bakılıyor… ${++n} / ${linkler.length}`);
      } }));
      // Ay klasörlerini barındıran üst klasör saklanır; yeni ayı bir dahaki sefere kendisi bulur.
      for (const l of linkler) if (!aylar.some(a => a.id === l.id) && aylar.some(a => a.kaynak === l.id && a.id !== l.id)) aylar.push({ id: l.id, ay: null, ad: '/' });
      hata.textContent = [kapali.length && `Açılamayan link: ${kapali.join(' · ')}`, bos.length && `Plan PDF’i bulunamayan link: ${bos.join(', ')}`].filter(Boolean).join('  '); if (bulunan) await sakla(); return bulunan;
    }

    /* 2. adım: aylar */
    function ayEkrani() {
      asama = 'aylar'; birak(); geri.hidden = true; ana.hidden = true; de(''); const G = sirali().filter(a => a.ad !== '/'), var_ = a => s.icerikler.filter(i => i.ay === a.ay && i.no != null).length;
      govde.innerHTML = html`<p class="soluk">Bir ay seçin; plan okunur, eklemeden önce kontrol edersiniz.</p><div class="plan-aylar">${G.map(a => html`<div class="plan-ay"><span><b>${a.ay ? ayAdi(a.ay) : 'Ay okunacak'}</b><small>${a.ad}</small></span><span class="soluk">${var_(a) ? var_(a) + ' içerik hub’da' : 'eklenmedi'}</span><button type="button" class="dugme" data-oku="${a.id}">${var_(a) ? 'Yeniden oku' : 'Planı oku'}</button></div>`)}</div><p><button type="button" class="dugme" data-yeni>Link ekle</button>${aylar.some(a => a.ad === '/') ? html` <button type="button" class="dugme" data-tazele>Yeni ay var mı?</button>` : ''}</p>`.s; d.scrollTop = 0;
    }
    async function oku(a) {
      de('Klasör okunuyor…'); const k = a.k || (await aylariBul(listele, a.id).catch(async e => { const y = await fetch('/api/plan/pdf?id=' + a.id, { headers: { 'x-hub': '1', range: 'bytes=0-9' } }); y.body?.cancel(); if (!y.ok) throw e; return [{ id: a.id, dosyalar: [], acilmayan: [], atlanan: [], plan: { id: a.id, ad: a.ad } }]; }))[0]; a.k = null; if (!k) throw new Error('Klasörde plan PDF’i bulunamadı.');
      // Drive kapalıysa nedeni burada anlaşılır; PDF okuyucunun kendi hatası kullanıcıya bir şey söylemez.
      const adres = '/api/plan/pdf?id=' + k.plan.id, y = await fetch(adres, { headers: { 'x-hub': '1', range: 'bytes=0-9' } }); if (!y.ok) throw new Error((await y.json().catch(() => ({}))).hata || 'Plan indirilemedi. Tekrar deneyin.'); y.body?.cancel(); const boy = +(y.headers.get('content-range') || '').split('/')[1] || 0; let P;
      // Orta boy plan tek seferde iner; çok büyüğünün yalnız gereken parçaları alınır.
      de(`${k.plan.ad} indiriliyor…${boy ? ` ${Math.round(boy / 1e6)} MB` : ''}`); const veri = boy > BUYUK ? adres : await fetch(adres, { headers: { 'x-hub': '1' } }).then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => new Uint8Array(b), () => { throw new Error('Plan indirilemedi. Tekrar deneyin.'); });
      try { P = await planOku(veri, { surer: () => d.open && asama === 'okuyor', ilerle: (n, t) => de(`${k.plan.ad} · sayfa ${n} / ${t} okunuyor… Bu pencereyi açık tutun.`) }); } catch (e) { if (!d.open || asama !== 'okuyor') return; console.error(e?.stack || e); if (e.goster) throw e; throw new Error('Plan okunamadı. Bağlantınızı kontrol edip tekrar deneyin; sürerse PDF’i Figma’dan yeniden dışa aktarın.'); }
      const L = P.icerikler; adresler = L.flatMap(x => [x.yazi, ...x.gorseller.map(g => g.url)]).filter(Boolean); if (!d.open || asama !== 'okuyor') return birak();
      if (!L.length) throw new Error('PDF’te numaralı içerik bulunamadı. Sayfa başlığı “01_İçerik Metni” gibi olmalı.');
      const ay = P.ay || a.ay || ayBul(k.plan.ad) || yilsizAy(k.plan.ad, s.bugun) || s.ay; R = { ...eslestir(L, k.dosyalar.filter(x => x.id !== k.plan.id && cinsi(x.ad) !== 'pdf')), acilmayan: k.acilmayan, atlanan: k.atlanan, ay, a, klasor: k.dosyalar.length ? a.id : null, ayNot: P.ay && a.ay && P.ay !== a.ay ? `Plan kapağında ${ayAdi(P.ay)} yazıyor, listede ${ayAdi(a.ay)}. Kapaktaki ay seçildi; yanlışsa düzeltin.` : '' };
      // Üç aydan eski plan büyük olasılıkla yayımlanmıştır.
      const [y1, a1] = s.bugun.split('-').map(Number), [y2, a2] = ay.split('-').map(Number); R.yayinlandi = (y1 - y2) * 12 + a1 - a2 > 3; kontrol();
    }

    /* 3. adım: kontrol */
    function kontrol() {
      asama = 'kontrol'; geri.hidden = false; ana.hidden = false;
      const kucukler = i => html`<div class="plan-kucuk">${i.takim || i.dosyalar.some(x => x.cins === 'gorsel') ? '' : i.gorseller.map(g => html`<span class="${g.video ? 'video' : ''}"><img src="${g.url}" alt=""></span>`)}${i.dosyalar.map(x => html`<figure><img src="${KP(x.id)}" alt="" referrerpolicy="no-referrer"><figcaption>${x.cins === 'video' ? '▶ ' : ''}${x.ad}</figcaption></figure>`)}</div>`;
      const satir = (i, a, h) => { const e = mevcut(i, h), iz = (i.gorseller || []).map(g => g.iz).join('.'), yazi = metinIzi(i.metin), gorselAyni = e && (h || !e.iz || ayniIz(gorselIzi(e), iz)) && !dosyaYeni(i, e), yaziAyni = e && (h || (e.iz ? yaziIzi(e) === yazi : (e.metin || '') === i.metin)), ayni = gorselAyni && yaziAyni, elle = e?.iz && !yaziAyni && metinIzi(e.metin) !== yaziIzi(e); i.izler = h ? null : iz + '|' + yazi; i.e = e; i.gorselAyni = gorselAyni;
        return html`<section class="plan-satir" data-a="${a}"><header><b>${h ? (i.tip === 'story' ? 'Hikâye' : 'Özel gün') : String(i.no).padStart(2, '0')}</b><select name="${a}.yap" aria-label="Ne yapılsın">${e ? html`<option value="atla" ${ayni ? ham('selected') : ''}>Dokunma, hub’da var</option><option value="yeni" ${ayni ? '' : ham('selected')}>Yeni sürüm olarak ekle</option>` : html`<option value="ekle">Ekle</option><option value="atla">Ekleme</option>`}</select>${e ? html`<span class="soluk">${ayni ? 'Değişiklik yok' : [!gorselAyni && 'görseller', !yaziAyni && 'metin'].filter(Boolean).join(' ve ') + ' değişmiş'}</span>` : ''}</header>${elle ? html`<p class="uyari">Bu metin hub’da elle düzeltilmiş; buradaki metin onun yerine geçer.</p>` : ''}
          ${kucukler(i)}<div class="plan-alan"><input name="${a}.baslik" value="${e ? e.baslik : h ? i.ad : baslikBul(i.metin) || 'Adsız içerik'}" aria-label="Başlık" required><select name="${a}.tip" aria-label="Tür">${Object.entries(TIP).map(([k, t]) => html`<option value="${k}" ${k === i.tip ? ham('selected') : ''}>${t}</option>`)}</select><input type="date" name="${a}.tarih" aria-label="Yayın tarihi" value="${e?.tarih || (h && i.tarih && +R.ay.slice(5) === i.tarih.ay ? `${R.ay}-${String(i.tarih.gun).padStart(2, '0')}` : '')}"></div>
          <textarea name="${a}.metin" rows="${h ? 2 : 7}" aria-label="Metin" placeholder="Metin">${h && e ? e.metin || '' : i.metin || ''}</textarea>${i.yazi ? html`<details><summary>PDF’teki yazıyla karşılaştır</summary><img src="${i.yazi}" alt="PDF’teki metin"></details>` : ''}${(i.uyari || []).map(u => html`<p class="uyari">${u}</p>`)}${i.bilgi ? html`<p class="soluk">${i.bilgi}</p>` : ''}${i.not ? html`<p class="soluk">Ekip notu olarak kalır: ${i.not}</p>` : ''}</section>`; };
      R.hikayeler.forEach(h => { h.gorseller = []; h.metin ||= ''; });
      govde.innerHTML = html`<div class="plan-ust"><div class="alan"><label for="pl-ay">Hangi ayın planı?</label><input type="month" id="pl-ay" name="ay" value="${R.ay}" required placeholder="Örneğin 2026-11"></div><fieldset><legend>Yayın günleri (isteğe bağlı)</legend><div class="plan-gun">${GUNLER.map((g, n) => html`<label><input type="checkbox" name="gun" value="${n + 1}">${g}</label>`)}</div></fieldset></div>
        <label class="tik"><input type="checkbox" name="yayinlandi" ${R.yayinlandi ? ham('checked') : ''}> Bu ay yayımlandı; arşive ekle, müşteriden onay istenmesin</label>${R.ayNot ? html`<p class="uyari">${R.ayNot}</p>` : ''}<p class="soluk">Günleri seçerseniz tarihler aya sırayla dağıtılır; sonra tek tek değiştirebilirsiniz.</p>${R.atlanan.length ? html`<p class="soluk">Bakılmayan eski klasörler: ${R.atlanan.join(', ')}</p>` : ''}${R.acilmayan.length ? html`<p class="uyari">Bu alt klasörler açılamadı: ${R.acilmayan.join(', ')}. Paylaşımlarını kontrol edin.</p>` : ''}
        ${R.icerikler.map((i, n) => satir(i, 'i' + n))}${R.hikayeler.map((i, n) => satir(i, 'h' + n, true))}
        ${R.kalan.length ? html`<section class="plan-satir"><header><b>Eşleşmeyen dosyalar</b></header><p class="soluk">Ait olduğu numarayı seçin, ayrı içerik yapın ya da boş bırakın.</p>${R.kalan.map((x, n) => html`<div class="plan-kalan"><span>${x.ad}${x.dosyalar.length > 1 ? html` <small class="soluk">${x.dosyalar.length} dosya</small>` : ''}</span><select name="kalan.${n}" aria-label="${x.ad} ne yapılsın"><option value="">Ekleme</option><option value="yeni">Ayrı içerik yap</option>${R.icerikler.map((i, k) => html`<option value="${k}">${String(i.no).padStart(2, '0')}</option>`)}</select></div>`)}</section>` : ''}`.s;
      say(); de(''); d.scrollTop = 0; govde.scrollTop = 0;
    }
    const kayitlar = () => { const v = new FormData(f); return [...R.icerikler.map((i, n) => ['i' + n, i]), ...R.hikayeler.map((i, n) => ['h' + n, i])].map(([a, i]) => ({ a, i, yap: v.get(a + '.yap'), baslik: v.get(a + '.baslik').trim(), tip: v.get(a + '.tip'), tarih: v.get(a + '.tarih') || null, metin: v.get(a + '.metin').trim() })); };
    const ayri = () => R.kalan.filter((x, n) => f.elements['kalan.' + n].value === 'yeni'), say = () => { const L = kayitlar(), e = L.filter(x => x.yap === 'ekle').length + ayri().length, y = L.filter(x => x.yap === 'yeni').length; ana.disabled = !(e + y); ana.textContent = [e && (f.elements.yayinlandi.checked ? `${e} içeriği arşive ekle` : `${e} taslak ekle`), y && `${y} yeni sürüm`].filter(Boolean).join(' · ') || 'Eklenecek içerik yok'; f.querySelectorAll('.plan-satir[data-a]').forEach(x => x.classList.toggle('atlandi', L.find(k => k.a === x.dataset.a).yap === 'atla')); };

    async function ekle() {
      const v = new FormData(f), ay = v.get('ay'), L = kayitlar().filter(x => x.yap !== 'atla'); for (const x of ayri()) L.push({ a: 'k', yap: 'ekle', baslik: x.ad.split(' / ').pop().replace(/\.\w{2,5}\s*$/, '').replace(/_/g, ' ').slice(0, 200), tip: x.dosyalar.length > 1 ? 'carousel' : x.dosyalar[0].cins === 'video' ? 'reel' : 'post', tarih: null, metin: '', i: { gorseller: [], dosyalar: x.dosyalar } }); if (!/^\d{4}-\d{2}$/.test(ay)) throw new Error('Ayı 2026-11 gibi yazın.');
      const disari = L.find(x => x.tarih && x.tarih.slice(0, 7) !== ay); if (disari) throw new Error(`“${disari.baslik}” tarihi ${ayAdi(ay)} dışında. Tarihi ya da ayı düzeltin.`);
      const ek = {}; R.kalan.forEach((x, n) => { const k = v.get('kalan.' + n); if (k !== 'yeni' && k !== '' && k != null) (ek[k] ||= []).push(...x.dosyalar); }); const arsiv = v.get('yayinlandi') === 'on';
      // Önce görseller; yarıda kalırsa yeniden basınca yüklenmiş olanlar yinelenmez.
      const is = L.flatMap(x => { const e = (x.a[0] === 'i' && ek[x.a.slice(1)]) || []; x.ek = e.length; x.kare = kareler(x.i, x.tip, e.length ? [...x.i.dosyalar, ...e] : x.i.dosyalar).l.slice(0, 20); if (x.yap === 'yeni' && x.i.gorselAyni && !e.length) x.kare = []; return x.kare.filter(y => y.g !== undefined).map(y => x.i.gorseller[y.g]).filter(g => !g.adres); }); let n = 0;
      de(is.length ? `Görseller yükleniyor… 0 / ${is.length}` : 'Ekleniyor…');
      await Promise.all(Array.from({ length: 4 }, async () => { for (let g; (g = is.shift());) { g.adres = (await cagir('POST', 'gorsel', { marka: s.marka.id, veri: await b64(arsiv ? await kucult(g.b, 720) : g.b) })).url; de(`Görseller yükleniyor… ${++n} / ${n + is.length}`); } }));
      de('Ekleniyor…');
      const link = x => x.kare.map(({ f: y, g }) => (y ? { url: DR(y.id), ...(y.cins === 'video' ? { video: true } : {}), ...(g === undefined ? {} : { kapak: x.i.gorseller[g].adres }) } : { url: x.i.gorseller[g].adres }));
      const veri = x => ({ baslik: x.baslik, tip: x.tip, tarih: x.tarih, metin: x.metin, no: x.i.no ?? null, iz: x.i.izler || null, ...(x.i.platform?.length ? { platform: x.i.platform } : {}), ...(x.i.not ? { icNot: x.i.not } : {}) }), yeni = L.filter(x => x.yap === 'ekle'), surum = L.filter(x => x.yap === 'yeni'); let r = { icerikler: [], teslimler: [] };
      for (const x of surum) { const { icNot, ...g } = veri(x), T = link(x), e = x.i.e, farkli = !x.i.gorselAyni || x.ek;
        if (farkli && T.length && !x.i.eklendi) { r.teslimler.push(...(await cagir('POST', 'teslim', { marka: s.marka.id, icerik: e.id, linkler: T, yeniSurum: true })).teslimler); x.i.eklendi = true; } await cagir('PUT', 'icerik/' + e.id, { ...g, ay }); }
      if (yeni.length) { const y = await cagir('POST', `marka/${s.marka.id}/toplu`, { yayinlandi: arsiv, satirlar: yeni.map((x, k) => ({ ...veri(x), ay, sira: x.i.no ?? 50 + k, linkler: link(x) })) }); r = { icerikler: y.icerikler, teslimler: [...r.teslimler, ...y.teslimler] }; }
      eklenen.icerikler.push(...r.icerikler); eklenen.teslimler.push(...r.teslimler); eklenen.surum += surum.length; eklenen.ay = ay; s.icerikler.push(...r.icerikler.filter(i => !s.icerikler.some(e => e.id === i.id))); s.teslimler.push(...r.teslimler.filter(i => !s.teslimler.some(e => e.id === i.id)));
      const a = aylar.find(x => x.id === R.a.id); if (a && a.ay !== ay) { a.ay = ay; await sakla(); }
      // Eklenmemiş başka ay varsa sıradakine geçilir; yoksa iş bitmiştir.
      if (aylar.some(a => a.ad !== '/' && a.ay && !s.icerikler.some(i => i.ay === a.ay && i.no != null))) { ayEkrani(); de(`${ayAdi(ay)} eklendi. Sıradaki ayı seçebilir ya da kapatabilirsiniz.`); } else kapat();
    }
    f.addEventListener('change', e => { if (!R) return; if (e.target.name === 'gun') { const G = [...f.querySelectorAll('[name=gun]:checked')].map(x => +x.value), L = [...f.querySelectorAll('.plan-satir[data-a^=i]:not(.atlandi) [type=date]')], ay = f.elements.ay.value; if (G.length) yay(ay, G, L.length, ay < s.bugun.slice(0, 7) ? '' : s.bugun).forEach((t, n) => { L[n].value = t || ''; }); de(G.length && L.some(x => !x.value) ? 'Seçilen günler yetmedi; kalan tarihleri elle yazın.' : ''); } if (e.target.name === 'ay' && e.target.value) { R.ay = e.target.value; kontrol(); return; } if (e.target.name === 'yayinlandi') R.yayinlandi = e.target.checked; say(); });
    const kosul = async is => { if (ana.disabled && asama !== 'aylar') return; ana.disabled = true; hata.textContent = ''; f.classList.add('mesgul'); try { await is(); } catch (x) { hata.textContent = x.message; de(''); if (asama === 'okuyor') { const m = x.message; aylar.length > 1 ? ayEkrani() : linkEkrani(); hata.textContent = m; } } finally { f.classList.remove('mesgul'); if (R) say(); else ana.disabled = false; } };
    const okut = a => kosul(async () => { asama = 'okuyor'; geri.hidden = false; ana.hidden = true; govde.innerHTML = html`<p class="soluk">${a.ay ? ayAdi(a.ay) + ' planı' : 'Plan'} okunuyor. 12 içerik yaklaşık bir dakika sürer.</p>`.s; await oku(a); });
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b === geri) { hata.textContent = ''; ana.disabled = false; ayEkrani(); } if (b.dataset.yeni !== undefined) linkEkrani(); if (b.dataset.oku) okut(aylar.find(a => a.id === b.dataset.oku)); if (b.dataset.tazele !== undefined) kosul(async () => { const once = aylar.length; await aylariAl(aylar.filter(a => a.ad === '/').map(a => ({ id: a.id, cins: 'klasor' }))); const m = hata.textContent; ayEkrani(); hata.textContent = m; de(aylar.length > once ? `${aylar.length - once} yeni ay bulundu` : 'Yeni ay yok'); }); });
    f.addEventListener('submit', e => { e.preventDefault(); kosul(async () => {
      if (asama === 'kontrol') return ekle(); if (asama !== 'link') return;
      const L = linkleriCoz(f.elements.linkler.value); if (!L.length) throw new Error('Drive klasörünün linkini yapıştırın.'); if (!await aylariAl(L)) { de(''); if (!hata.textContent) hata.textContent = 'Bu linklerde plan PDF’i bulunamadı.'; return; }
      const G = aylar.filter(a => a.ad !== '/'); if (L.length === 1 && G.filter(a => a.kaynak === L[0].id).length === 1) { const a = G.find(a => a.kaynak === L[0].id); setTimeout(() => okut(a)); return; } const m = hata.textContent; ayEkrani(); hata.textContent = m;
    }); });
    aylar.length ? ayEkrani() : linkEkrani();
  } });
}
