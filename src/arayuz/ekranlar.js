// Ekranlar. Hepsi durum -> HTML; olaylar uygulama.js'te.
import { html, ham, bellek, AYLAR, GUNLER, ayAdi, ayKay, tarih, kisaTarih, haftaGunu, yakin, gunFarki, saat, DURUM, TIP, durumEt } from './yardimci.js';
import { kucuk, sahne, telefonda } from './onizleme.js';
import { baglantiCoz } from '../baglanti.js';
import { yanitBekleyen, acilmayanlar, isSirala, sadeAd, sorumluMu } from '../cekirdek.js';

/* ---- ortak parçalar: teklif-os düzeni. Solda açılır bölümlü panel, sağda etiketli önizleme alanı ---- */
export const kapali = new Set();
export const sayfa = (baslik, sag, icerik, ek = '') => html`<article class="sayfa ${ek}"><header class="sayfa-ust"><h1>${baslik}</h1><div class="sayfa-sag">${sag}</div></header>${icerik}</article>`;
export const bolum = (no, baslik, icerik, ozet = '') => html`<details class="bolum" data-b="${baslik}" ${kapali.has(baslik) ? '' : 'open'}><summary><h2>${no} · ${baslik}</h2><span class="ozet">${ozet}</span></summary><div class="govde">${icerik}</div></details>`;
const panel = (baslik, rozet, arac, icerik) => html`<article class="sayfa panel"><header class="panel-ust"><div class="panel-ad"><h1>${baslik}</h1>${rozet ? html`<span class="rozetcik">${rozet}</span>` : ''}</div>${arac}</header>${icerik}</article>`;
const iki = (sol, sag, ek = '') => html`<div class="iki ${ek}">${sol}<section class="kuyu" aria-label="Önizleme">${sag}</section></div>`;
const satir = ({ ic, deger, git, sinif = '' }) => {
  const g = html`<span class="ic">${ic}</span><span class="deger">${deger}</span>`;
  return git ? html`<a class="satir ${sinif}" href="${git}">${g}</a>` : html`<div class="satir ${sinif}">${g}</div>`;
};
const bos = (t, alt, d = '') => html`<div class="bosluk-kart"><p>${t}</p>${alt ? html`<p class="soluk">${alt}</p>` : ''}${d}</div>`;

export const surumler = (s, i) => {
  const l = s.teslimler.filter(t => t.icerik === i.id).sort((a, b) => (a.surum || 1) - (b.surum || 1) || (a.sira || 0) - (b.sira || 0) || String(a.olusturma).localeCompare(b.olusturma));
  const son = l.length ? Math.max(...l.map(t => t.surum || 1)) : 0;
  return { son, hepsi: l, al: v => l.filter(t => (t.surum || 1) === v), kapak: l.find(t => (t.surum || 1) === son) };
};
export const sirala = l => [...l].sort((a, b) => (a.tarih || '9999').localeCompare(b.tarih || '9999') || (a.saat || '').localeCompare(b.saat || '') || (a.sira || 0) - (b.sira || 0));
/** Ekibin yapacağı iş: istenen revizyonlar ve yanıt bekleyen notlar. */
export const sirasiEkipte = s => { const a = new Set(s.icerikler.filter(i => i.durum === 'revizyon').map(i => i.id)); for (const o of yanitBekleyen(s.olaylar)) if (s.icerikler.some(i => i.id === o.icerik)) a.add(o.icerik); return a.size; };
/** Müşteriye boş sekme gösterilmez. */
export const bosBolum = (s, k) => { const m = s.marka, dosya = s.teslimler.filter(t => !t.icerik); return k === 'strateji' ? !(m.odak?.length || m.sutunlar?.length || m.hesaplar?.length || m.kitle || m.ton || dosya.some(t => t.bolum === 'Strateji')) : k === 'dosyalar' ? !dosya.length && !s.donemler.some(d => d.klasor) : k === 'raporlar' ? !s.raporlar.length : false; };
export const bekleyenler = s => sirala(s.icerikler.filter(i => i.durum === 'onayda'));
/** Sorumlu alanında önerilen adlar: oturumdaki kişi ve daha önce yazılanlar. */
export function ekipAdlari(s) { const A = new Map(); for (const x of [s.ben.ad, ...(s.icerikler || []).map(i => i.sorumlu), ...(s.markalar || []).flatMap(m => m.ozet.sorumlular)]) if (x && !A.has(sadeAd(x))) A.set(sadeAd(x), x); return [...A.values()]; }
/** Uzun listede ilk beş satır görünür; gerisi bir dokunuş uzakta. */
const kirp = (l, n = 5) => l.length <= n + 1 ? l : html`${l.slice(0, n)}<details class="devami"><summary>${l.length - n} tane daha</summary>${l.slice(n)}</details>`;
/** Müşterinin son karardan beri görsele koyduğu, henüz revizyon isteğine dönmemiş işaretler. */
export const acikIsaret = (s, i, v) => s.olaylar.filter(o => o.icerik === i.id && o.nokta && o.surum === v && o.rol === 'musteri' && o.zaman > (i.karar || ''));
const git = (s, ...p) => '#' + (s.ekip ? [s.marka.id, ...p] : p).join('.');

const icerikSatiri = (s, i, deger, ekran = 'icerik') => {
  const v = surumler(s, i), n = v.al(v.son).length;
  return satir({ git: git(s, ekran, i.id), sinif: 'icerik-satir', deger: deger ?? durumEt(i.durum),
    ic: html`${kucuk(v.kapak)}<span class="yazi-kol"><b>${i.baslik}</b><small>${TIP[i.tip]}${n > 1 ? ` · ${n} görsel` : ''}${i.tarih ? ` · ${kisaTarih(i.tarih)}${i.saat ? ' ' + i.saat : ''}` : ' · tarih yok'}${v.son > 1 ? ` · v${v.son}` : ''}</small></span>` });
};

const levha = (s, i, n, ekran = 'icerik') => { const v = surumler(s, i), k = v.al(v.son).length;
  return html`<a class="levha" href="${git(s, ekran, i.id)}"><span class="levha-ad"><b>${n} · ${i.baslik}</b><span>${i.tarih ? kisaTarih(i.tarih) : 'tarih yok'}</span></span><span class="levha-g">${kucuk(v.kapak)}${k > 1 ? html`<em>1/${k}</em>` : ''}</span><span class="levha-alt">${durumEt(i.durum)}<span>${TIP[i.tip]}${v.son > 1 ? ' · v' + v.son : ''}</span></span></a>`; };
const levhalar = (s, l, yok, ekran) => l.length ? html`<div class="levhalar">${l.map((i, n) => levha(s, i, n + 1, ekran))}</div>` : html`<p class="kuyu-bos">${yok}</p>`;

/** Önümüzdeki yedi gün: yalnız müşterinin zaten görebildiği içerikler. */
export function haftaMetni(s) {
  const son = new Date(Date.parse(s.bugun) + 6 * 864e5).toISOString().slice(0, 10), l = sirala(s.icerikler.filter(i => i.tarih >= s.bugun && i.tarih <= son)), b = bekleyenler(s);
  const satirla = i => `• ${kisaTarih(i.tarih)} ${GUNLER[haftaGunu(i.tarih)]}${i.saat ? ' ' + i.saat : ''}: ${i.baslik}`, y = l.filter(i => i.durum === 'onayli');
  return [y.length ? 'Bu hafta yayımlanacaklar:\n' + y.map(satirla).join('\n') : 'Bu hafta için onaylı yayın yok.', b.length ? `Kararınızı bekleyen ${b.length} içerik var (yanında planlanan yayın günü):\n` + b.map(i => i.tarih ? satirla(i) : `• ${i.baslik}`).join('\n') : 'Sizi bekleyen karar yok.'].join('\n\n');
}
function yenilikler(s) {
  if (!s.onceki) return [];
  const son = {}; for (const o of s.olaylar) if (o.rol === 'ekip' && o.icerik && o.zaman > s.onceki && ['gonderim', 'surum', 'yenidenOnay', 'yorum'].includes(o.tur)) son[o.icerik + (o.tur === 'yorum' ? 'y' : '')] = o;
  return Object.values(son).sort((a, b) => b.zaman.localeCompare(a.zaman)).map(o => ({ o, i: s.icerikler.find(i => i.id === o.icerik) })).filter(x => x.i && (x.o.tur === 'yorum' || x.i.durum === 'onayda' && x.o.tur !== 'gonderim'));
}

/* ---- 00 Şimdi (müşteri) ---- */
export function simdi(s) {
  const b = bekleyenler(s), rev = s.icerikler.filter(i => i.durum === 'revizyon'), izle = s.ben.rol === 'izle';
  const yakinda = sirala(s.icerikler.filter(i => i.durum === 'onayli' && i.tarih && i.tarih >= s.bugun)).slice(0, 4);
  const son = sirala(s.icerikler.filter(i => i.durum === 'yayinda')).reverse().slice(0, 6);
  const rapor = [...s.raporlar].sort((a, c) => c.ay.localeCompare(a.ay))[0];
  const dosya = [...s.teslimler].filter(t => !t.icerik).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma)).slice(0, 3);
  const gelecek = ayKay(s.bugun.slice(0, 7), 1), d = s.donemler.find(x => x.ay === gelecek), ilk = b[0];
  let no = 0; const B = [], zaman = i => i.tarih ? html`<b>${yakin(i.tarih, s.bugun)}</b><small>${tarih(i.tarih)}</small>` : 'tarih yok';
  if (b.length) B.push(bolum(++no, izle ? 'Onay bekleyenler' : 'Kararınızı bekleyenler', b.map(i => icerikSatiri(s, i, zaman(i), 'karar')), `${b.length} içerik`));
  const yeni = yenilikler(s); if (yeni.length) B.push(bolum(++no, 'Son girişinizden beri', yeni.slice(0, 5).map(({ o, i }) => satir({ git: git(s, i.durum === 'onayda' ? 'karar' : 'icerik', i.id), ic: html`<span class="yazi-kol"><b>${i.baslik}</b><small>${o.tur === 'yorum' ? html`${o.kim}: ${o.metin}` : 'İstediğiniz değişiklik yapıldı, yeni sürüm hazır'}</small></span>`, deger: yakin(o.zaman, s.bugun) })), `${yeni.length} yenilik`));
  if (yakinda.length) B.push(bolum(++no, 'Sırada yayımlanacaklar', yakinda.map(i => icerikSatiri(s, i, zaman(i))), yakin(yakinda[0].tarih, s.bugun)));
  if (rev.length) B.push(bolum(++no, 'GRIYER üzerinde çalışıyor', sirala(rev).map(i => icerikSatiri(s, i)), `${rev.length} revizyon`));
  if (rapor) B.push(bolum(++no, 'Son rapor', satir({ git: git(s, 'raporlar', rapor.id), ic: html`<span class="yazi-kol"><b>${ayAdi(rapor.ay)} raporu</b><small>Sunum olarak açılır</small></span>`, deger: 'Aç' }), ayAdi(rapor.ay)));
  if (dosya.length) B.push(bolum(++no, 'Son eklenen dosyalar', dosya.map(t => dosyaSatiri(t)), kisaTarih(dosya[0].olusturma)));
  if (!izle || d?.brief) B.push(bolum(++no, `${ayAdi(gelecek)} için öncelikleriniz`, briefKutusu(s, gelecek, d), d?.brief ? 'yazıldı' : 'yazılmadı'));
  const bas = b.length ? (izle ? `${b.length} içerik onayda` : `${b.length} içerik kararınızı bekliyor`) : 'Sizi bekleyen iş yok';
  const alt = b.length ? (!ilk.tarih ? '' : ilk.tarih < s.bugun ? `İlk içeriğin yayın tarihi geçti: ${tarih(ilk.tarih)}.` : `İlk yayın ${yakin(ilk.tarih, s.bugun)}, ${tarih(ilk.tarih)}.`) + (izle ? '' : ` Hepsine bakmak yaklaşık ${Math.max(1, Math.round(b.length * .4))} dakika sürer.`) : yakinda[0] ? `Sıradaki yayın ${yakin(yakinda[0].tarih, s.bugun)}: ${yakinda[0].baslik}` : 'Yeni içerik hazır olduğunda burada göreceksiniz.';
  return iki(panel(bas, '', html`<p class="soluk">${alt}</p>${b.length ? html`<a class="dugme ana iri" href="${git(s, 'karar', ilk.id)}">${izle ? 'İçeriklere bak' : 'Şimdi incele'}</a>` : ''}`, B), !b.length && !yakinda.length && !rev.length && son.length ? html`<p class="levha-ad"><b>Son yayımlananlar</b></p>${levhalar(s, son)}` : levhalar(s, b.length ? b : [...yakinda, ...sirala(rev)], 'Yeni içerik geldiğinde önizlemesi burada görünür.', b.length ? 'karar' : 'icerik'));
}
const briefKutusu = (s, ay, d) => html`<div class="brief">${d?.brief ? html`<p class="oku">${d.brief}</p><small class="soluk">${d.briefKim}, ${saat(d.briefZaman)}</small>` : html`<p class="soluk">${s.ekip ? 'Müşteri henüz öncelik yazmadı.' : 'Lansman, fuar, ürün, duyuru… Bir iki cümle yeter; planı buna göre kurarız.'}</p>`}
  ${s.ben.rol !== 'izle' ? html`<button class="dugme" data-is="brief" data-ay="${ay}">${d?.brief ? 'Düzenle' : 'Yaz'}</button>` : ''}</div>`;

/* ---- Karar ekranı: tek içerik, tek karar ---- */
export function karar(s, id) {
  const sira = bekleyenler(s), i = id ? s.icerikler.find(x => x.id === id) : sira[0];
  if (!i && id) return html`<div class="karsila sakin"><div><p class="buyuk">Bu içerik artık burada değil</p><p>Geri çekilmiş ya da silinmiş olabilir.${sira.length ? ` Sizi bekleyen ${sira.length} içerik var.` : ''}</p><a class="dugme ana iri" href="${sira.length ? git(s, 'karar', sira[0].id) : git(s, 'simdi')}">${sira.length ? 'Bekleyenlere bak' : 'Şimdi ekranına dön'}</a></div></div>`;
  if (!i) return html`<div class="karsila sakin"><div><p class="buyuk">Hepsi tamam</p><p>Bekleyen karar kalmadı. Teşekkürler.</p><a class="dugme ana iri" href="${git(s, 'icerik')}">Ayın tamamını gör</a></div></div>`;
  return detay(s, i, sira);
}

const OLAY = { geriAl: 'kararını geri aldı', gonderim: 'onaya gönderdi', surum: 'yeni sürüm ekledi', durum: 'durumu değiştirdi', yenidenOnay: 'yeniden onaya aldı', cozuldu: 'notu yanıtlandı saydı', onay: 'onayladı', revizyon: 'revizyon istedi', yorum: '' };
/** Görsel üstündeki işaretler, sürüm içinde sırayla numaralı. */
const isaretler = (olay, v) => olay.filter(o => o.nokta && o.surum === v).map((o, k) => ({ ...o, no: k + 1 }));
export function detay(s, i, sira) {
  const v = surumler(s, i), secili = Math.min(s.surum || v.son, v.son), liste = v.al(secili), n = sira ? sira.findIndex(x => x.id === i.id) : -1;
  const kararli = s.ben.rol !== 'izle' && (i.durum === 'onayda' || i.durum === 'onayli'), hak = s.marka.revizyonHakki, eski = secili < v.son;
  const olay = s.olaylar.filter(o => o.icerik === i.id).sort((a, b) => a.zaman.localeCompare(b.zaman));
  const M = s.ekip && s.duzen !== false, isaret = isaretler(olay, secili), revIste = !s.ekip && kararli && !eski && acikIsaret(s, i, v.son).length;
  let no = 0;
  return html`<div class="iki detay ${M ? 'ekipli' : ''}"><aside class="sayfa panel">
      <header class="panel-ust"><div class="panel-ad"><h1>${i.baslik}</h1>${durumEt(i.durum)}</div><p class="soluk">${TIP[i.tip]}${i.sutun ? ' · ' + i.sutun : ''}</p>
      ${M ? html`<div class="ekip-eylem"><button class="dugme" data-is="icerikDuzenle" data-id="${i.id}">Düzenle</button>
        ${i.durum === 'revizyon' ? html`<button class="dugme ana" data-is="teslimEkle" data-id="${i.id}" data-yeni="1">+ Yeni sürüm (v${v.son + 1})</button><button class="dugme" data-is="gonder" data-id="${i.id}">Yeniden onaya gönder</button>` : i.durum === 'taslak' ? html`<button class="dugme ${v.son ? 'ana' : ''}" data-is="gonder" data-id="${i.id}">Onaya gönder</button>` : ''}
        ${['onayda', 'revizyon'].includes(i.durum) ? html`<button class="dugme" data-is="onayKaydet" data-id="${i.id}">Dışarıdan gelen kararı kaydet</button>` : ''}${i.durum === 'onayda' ? html`<button class="dugme" data-is="durum" data-id="${i.id}" data-v="taslak">Geri çek</button>` : ''}
        ${i.durum === 'onayli' ? html`<button class="dugme ana" data-is="yayinla" data-id="${i.id}">Yayımlandı</button>` : ''}
        ${i.durum === 'yayinda' ? html`<button class="dugme" data-is="durum" data-id="${i.id}" data-v="onayda">Yeniden onaya al</button>` : ''}</div>` : ''}</header>
      ${bolum(++no, 'Metin', html`<div class="metin">${i.metin ? html`<p>${i.metin}</p><button class="yazi" data-is="kopyalaMetin" data-k="metin">Metni kopyala</button>` : html`<p class="soluk">Metin henüz eklenmedi.</p>`}
        ${i.metin2 ? html`<h3>İngilizce</h3><p lang="en">${i.metin2}</p><button class="yazi" data-is="kopyalaMetin" data-k="metin2">İngilizce metni kopyala</button>` : ''}
        ${i.kredi ? html`<h3>Krediler</h3><p>${i.kredi}</p>` : ''}</div>`, i.metin ? (s.ekip ? `${i.metin.length} karakter` : '') : 'henüz yok')}
      ${bolum(++no, 'Yayın', html`<dl class="bilgi"><div><dt>Tarih</dt><dd>${i.tarih ? `${tarih(i.tarih)}${i.saat ? ', ' + i.saat : ''}` : 'Belli değil'}</dd></div>
        ${(i.platform || []).length ? html`<div><dt>Hesaplar</dt><dd>${i.platform.join(', ')}</dd></div>` : ''}
        ${s.ekip && i.sorumlu ? html`<div><dt>Sorumlu</dt><dd>${i.sorumlu}</dd></div>` : ''}
        ${hak && (i.revizyonSayisi || kararli) ? html`<div><dt>Revizyon</dt><dd>${i.revizyonSayisi || 0} / ${hak} kullanıldı</dd></div>` : ''}
        ${i.yayinUrl ? html`<div><dt>Yayında</dt><dd><a href="${i.yayinUrl}" target="_blank" rel="noopener">Gönderiyi aç</a></dd></div>` : ''}</dl>`, i.tarih ? kisaTarih(i.tarih) : 'tarih yok')}
      ${s.ekip && i.icNot ? bolum(++no, 'İç not', html`<p class="oku">${i.icNot}</p>`, 'müşteri görmez') : ''}
      ${olay.length || s.ben.rol !== 'izle' ? bolum(++no, 'Notlar ve kararlar', html`${s.ekip && i.durum !== 'revizyon' && yanitBekleyen(s.olaylar).some(o => o.icerik === i.id) ? html`<p class="bekler">Müşterinin notu yanıt bekliyor. <button class="yazi" data-is="cozuldu" data-id="${i.id}">Yanıtlandı say</button></p>` : ''}<div class="akis">${olay.map(o => html`<div data-olay="${o.id}" class="olay ${o.tur} ${o.ic ? 'ic' : ''}"><p><b>${o.adina || o.kim}</b> ${o.tur === 'tarih' ? `yayın tarihini ${o.metin.split('>').map(x => tarih(x) || 'belirsiz').join(' → ')} yaptı` : o.tur === 'durum' && o.metin === 'onayda' ? 'yeniden onaya aldı' : o.tur === 'durum' ? `durumu “${DURUM[o.metin] || o.metin}” yaptı` : OLAY[o.tur]}${o.surum && (o.tur === 'onay' || o.tur === 'revizyon') ? ` · v${o.surum}` : ''}${o.adina ? html`<small> (${o.kim} kaydetti)</small>` : ''}${o.ic && o.tur === 'yorum' ? html`<small> iç not</small>` : ''}<time>${saat(o.zaman)}</time></p>${o.metin && !['durum', 'surum', 'tarih'].includes(o.tur) ? html`<p class="soz">${o.nokta ? html`<button class="nokta-no" data-is="noktaGit" data-o="${o.id}" data-v="${o.surum}" aria-label="İşareti görselde göster">${isaretler(olay, o.surum).find(x => x.id === o.id).no}</button> ` : ''}${o.metin}</p>` : ''}</div>`)}
        ${s.ben.rol !== 'izle' ? html`<form data-form="yorum" data-id="${i.id}"><label class="gizli" for="yorum">Not yazın</label><textarea id="yorum" name="metin" rows="2" placeholder="Not yazın">${bellek.getItem('hub.not.' + i.id) || ''}</textarea><div>${s.ekip ? html`<label class="kutu"><input type="checkbox" name="ic"> Müşteri görmesin</label>` : ''}<span class="bosluk"></span><button class="dugme">Gönder</button></div></form>` : ''}</div>`, olay.length || '') : ''}
      ${!s.ekip && kararli ? html`<div class="karar-bar">${eski ? html`<p>Eski sürüme bakıyorsunuz.</p><button class="dugme ana" data-is="surum" data-v="${v.son}">v${v.son} sürümüne geç</button>`
        : html`<button class="dugme ${revIste ? 'ana' : ''}" data-is="revizyon" data-id="${i.id}">Revizyon iste${revIste ? ` (${revIste} işaret)` : ''}</button>${i.durum === 'onayda' ? html`<button class="dugme ${revIste ? '' : 'ana'}" data-is="onayla" data-id="${i.id}">Onayla</button>` : html`<span class="tamam">${(k => (k ? (k.adina || k.kim) + ' onayladı' : 'Onaylandı'))(olay.filter(o => o.tur === 'onay').pop())}</span>`}`}</div>` : ''}
    </aside>
    <section class="kuyu detay-sol" aria-label="Önizleme">
      <div class="detay-bar"><a class="dugme" href="${git(s, sira ? 'simdi' : 'icerik')}">←<span class="geri-ad"> ${sira ? 'Şimdi' : ayAdi(i.ay)}</span></a>
        ${v.son > 1 ? html`<span class="parcali">${Array.from({ length: v.son }, (_, k) => html`<button data-is="surum" data-v="${k + 1}" aria-pressed="${String(k + 1 === secili)}">v${k + 1}</button>`)}</span>` : ''}
        ${v.son ? html`<span class="parcali"><button data-is="gorunum" data-v="dosya" aria-pressed="${String(s.gorunum !== 'telefon')}">Dosya</button><button data-is="gorunum" data-v="telefon" aria-pressed="${String(s.gorunum === 'telefon')}">Akışta</button></span>` : ''}
        <span class="bosluk"></span>${n >= 0 && sira.length > 1 ? html`<span class="soluk">İçerik ${n + 1} / ${sira.length}</span><a class="dugme simge" aria-label="Önceki içerik" href="${git(s, 'karar', sira[(n - 1 + sira.length) % sira.length].id)}">←</a><a class="dugme simge" aria-label="Sonraki içerik" href="${git(s, 'karar', sira[(n + 1) % sira.length].id)}">→</a>` : ''}</div>
      ${M && !v.son ? html`<div class="kare kart"><p>Bu içeriğin görseli henüz eklenmedi.</p><button class="dugme ana" data-is="teslimEkle" data-id="${i.id}">+ Dosya linki</button></div>` : s.gorunum === 'telefon' ? telefonda(i, liste, s.marka) : sahne(liste, i.tip, isaret, s.ben.rol !== 'izle' && !eski && ['onayda', 'onayli', 'revizyon'].includes(i.durum))}
      ${M && v.son ? html`<div class="ekip-dosya"><button class="dugme" data-is="teslimEkle" data-id="${i.id}">+ Dosya linki</button>${i.durum !== 'revizyon' ? html`<button class="dugme" data-is="teslimEkle" data-id="${i.id}" data-yeni="1">+ Yeni sürüm (v${v.son + 1})</button>` : ''}
        ${liste.map((t, k) => html`<button class="yazi" data-is="teslimDuzenle" data-id="${t.id}">${k + 1}. dosya${t.kirik ? ' · müşteride açılmadı' : t.erisim === 'kapali' ? ' · paylaşıma kapalı' : ''}</button>`)}<button class="yazi" data-is="denetleHepsi" data-id="${i.id}">Müşteri açabiliyor mu, denetle</button></div>` : ''}
    </section></div>`;
}

/* ---- 01 İçerik ---- */
export function icerik(s) {
  const ay = s.ay, l = sirala(s.icerikler.filter(i => i.ay === ay)), d = s.donemler.find(x => x.ay === ay) || {};
  const taslak = l.filter(i => i.durum === 'taslak'), hedef = s.marka.aylikHedef || {}, H = Object.entries(hedef).filter(([, n]) => +n);
  const izgara = s.kip === 'izgara', tablo = s.ekip && s.kip === 'tablo';
  const arac = html`<div class="araclar">${aySec(ay)}<span class="parcali"><button data-is="kip" data-v="liste" aria-pressed="${String(!izgara && !tablo)}">Görseller</button><button data-is="kip" data-v="izgara" aria-pressed="${String(izgara)}">Profil ızgarası</button>${s.ekip ? html`<button data-is="kip" data-v="tablo" aria-pressed="${String(tablo)}">Tablo</button>` : ''}</span></div>
    ${s.ekip ? html`<div class="araclar"><button class="dugme" data-is="icerikEkle">+ İçerik</button><button class="dugme" data-is="toplu">Toplu ekle</button>${s.demo ? '' : html`<button class="dugme" data-is="planAl">Drive’dan planı al</button>`}${taslak.length ? html`<button class="dugme ana" data-is="gonderToplu">Onaya gönder (${taslak.length})</button>` : ''}</div>` : ''}`;
  let no = 0; const B = [];
  if (d.odak || s.ekip) B.push(bolum(++no, 'Ayın odağı', html`<div class="brief">${d.odak ? html`<p class="oku">${d.odak}</p>` : html`<p class="soluk">Bu ay neyi anlatıyoruz? Müşteri içeriklere bakmadan önce bunu okur.</p>`}${s.ekip ? html`<button class="dugme" data-is="odak">${d.odak || d.klasor ? 'Düzenle' : 'Yaz'}</button>` : ''}</div>`, d.odak ? '' : 'boş'));
  for (const [ad, g] of [['Akış', l.filter(i => i.tip !== 'story')], ['Hikâyeler', l.filter(i => i.tip === 'story')]]) if (g.length) B.push(bolum(++no, ad, g.map(i => icerikSatiri(s, i)), `${g.length} içerik`));
  if (s.ekip && l.length && H.length) { const say = H.map(([k, n]) => [k, n, l.filter(i => i.tip === k).length]); B.push(bolum(++no, 'Aylık kapsam', html`<div class="sayilar">${say.map(([k, n, v]) => html`<span><small>${TIP[k] || k}</small><b>${v} / ${n}</b></span>`)}</div>`, say.every(x => x[2] >= x[1]) ? 'tamam' : `${say.reduce((q, x) => q + Math.max(0, x[1] - x[2]), 0)} eksik`)); }
  if (d.klasor) B.push(bolum(++no, 'Plan klasörü', dosyaSatiri(planKlasoru(d)), baglantiCoz(d.klasor)?.ad));
  if (d.brief) B.push(bolum(++no, s.ekip ? 'Müşterinin öncelikleri' : 'Öncelikleriniz', briefKutusu(s, ay, d), d.briefKim));
  if (!l.length && !d.klasor) B.push(s.ekip ? bos(`${ayAdi(ay)} henüz boş.`, s.demo ? 'En hızlısı: Drive linklerini satır satır yapıştırmak. Başlık, tarih ve tür kendiliğinden ayrılır.' : 'En hızlısı: ayın Drive klasörünü yapıştırmak. Plan PDF’i okunur; görseller, metinler ve videolar yerine oturur.', s.demo ? html`<button class="dugme ana" data-is="toplu">Toplu ekle</button>` : html`<button class="dugme ana" data-is="planAl">Drive’dan planı al</button>`) : bos(`${ayAdi(ay)} planı hazırlanıyor.`, 'Hazır olduğunda size haber vereceğiz.'));
  const hepsi = izgara ? sirala(s.icerikler.filter(i => i.tip !== 'story' && i.ay <= ay)).reverse() : [];
  const sag = tablo ? ayTablosu(s, l) : izgara ? html`<div class="izgara-sar"><div class="izgara-ust"><i>${s.marka.ad[0]}</i><div><b>${s.marka.hesap || s.marka.ad}</b><small>Planlanan içerikler yayımlandığında profil böyle görünür.</small></div></div>${hepsi.length ? html`<div class="izgara">${hepsi.slice(0, 60).map(i => html`<a href="${git(s, 'icerik', i.id)}" class="${i.durum === 'yayinda' ? '' : 'planli'}" aria-label="${i.baslik}, ${DURUM[i.durum]}">${kucuk(surumler(s, i).kapak)}<span>${i.tarih ? kisaTarih(i.tarih) : DURUM[i.durum]}</span></a>`)}</div>` : bos('Izgarada gösterilecek içerik yok.')}</div>`
    : html`${l.length || !d.klasor ? levhalar(s, l, 'Bu ayın görselleri burada görünecek.') : ''}${d.klasor ? html`<div class="klasor"><p class="levha-ad"><b>Plan klasörü</b></p>${sahne([planKlasoru(d)], '')}</div>` : ''}`;
  return iki(panel('İçerik', l.length ? `${l.length} içerik` : '', arac, B), sag, izgara || tablo ? 'izgarada' : '');
}
const KAYITSIZ = html`Kaydedilmedi. <button class="yazi" data-is="hucreDene">Tekrar dene</button>`;
/** Aynı hücreyi bu sırada başkası değiştirdiyse hangisinin kalacağını kullanıcı seçer. */
export const kayitsiz = c => c === undefined ? KAYITSIZ : html`Başkası bunu “${String(c || 'boş').slice(0, 80)}” yaptı. <button class="yazi" data-is="hucreDene">Benimkini yaz</button> <button class="yazi" data-is="hucreBirak">Onunkini al</button>`;
/** Ayın sorumlusu yazılmamış içerikleri; kaydedilmeyi bekleyen ad yazılmış sayılır. */
export const sorumlusuz = s => s.icerikler.filter(i => i.ay === s.ay && !i.sorumlu && !s.hucre?.[i.id]?.sorumlu);
// Ayın bütün metin ve tarihleri tek ekranda yazılır; her hücre çıkınca kaydedilir.
const ayTablosu = (s, l) => l.length ? html`<p class="levha-ad ay-ust"><b>Ay tablosu</b><span>Hücreden çıkınca kaydedilir</span><button class="dugme" data-is="sorumluAta" ${sorumlusuz(s).length ? '' : ham('hidden')}>Boş olanların sorumlusu</button></p><datalist id="ekip-adlari">${ekipAdlari(s).map(x => html`<option value="${x}">`)}</datalist><div class="ay-tablo">${l.map(i => { const y = s.hucre?.[i.id] || {}, g = k => s.gorulen?.[i.id]?.[k] ?? i[k] ?? '', h = (k, tip, ad, ek = '') => html`<input type="${tip}" ${ek} data-hucre="${k}" data-gorulen="${g(k)}" value="${y[k] ?? i[k] ?? ''}" aria-label="${ad}: ${i.baslik}">`;
  return html`<div class="ay-satir" data-id="${i.id}"><a href="${git(s, 'icerik', i.id)}" aria-label="${i.baslik} içeriğini aç">${kucuk(surumler(s, i).kapak)}</a><div class="ay-kunye">${h('baslik', 'text', 'Başlık')}<div>${h('tarih', 'date', 'Yayın tarihi')}${h('saat', 'time', 'Saat')}<select data-hucre="tip" data-gorulen="${g('tip')}" aria-label="Tür: ${i.baslik}">${Object.entries(TIP).map(([k, ad]) => html`<option value="${k}" ${k === (y.tip ?? i.tip) ? ham('selected') : ''}>${ad}</option>`)}</select></div><div class="ay-durum">${durumEt(i.durum)}${h('sorumlu', 'text', 'Sorumlu', ham('list="ekip-adlari" placeholder="Sorumlu" autocomplete="off"'))}<small role="status" class="${Object.keys(y).length ? 'uyari' : ''}">${Object.keys(y).length ? kayitsiz(Object.values(s.cakis?.[i.id] || {})[0]) : ''}</small></div></div><textarea data-hucre="metin" data-gorulen="${g('metin')}" rows="4" placeholder="Metin" aria-label="Metin: ${i.baslik}">${y.metin ?? i.metin ?? ''}</textarea></div>`; })}</div>` : html`<p class="kuyu-bos">Bu ay boş. “Toplu ekle” ile başlayın.</p>`;
const aySec = ay => html`<span class="ay-sec"><button class="simge" data-is="ay" data-n="-1" aria-label="Önceki ay">←</button><b>${ayAdi(ay)}</b><button class="simge" data-is="ay" data-n="1" aria-label="Sonraki ay">→</button></span>`;

/* ---- 02 Takvim ---- */
export function takvim(s) {
  const ay = s.ay, ilk = ay + '-01', gun = new Date(Date.UTC(+ay.slice(0, 4), +ay.slice(5), 0)).getUTCDate(), on = haftaGunu(ilk);
  const T = n => ay + '-' + String(n).padStart(2, '0'), E = s.etkinlikler, belirsiz = E.filter(e => !e.tarih);
  const gunluk = t => ({ i: sirala(s.icerikler.filter(x => x.tarih === t)), e: E.filter(x => x.tarih && x.tarih <= t && (x.bitis || x.tarih) >= t) });
  const etk = e => html`<button class="etk" data-is="${s.ekip ? 'etkinlikDuzenle' : 'etkinlik'}" data-id="${e.id}">${e.ad}</button>`;
  const ic = i => html`<a class="ic ${i.durum}" draggable="${String(s.ekip && i.durum !== 'yayinda')}" data-tasi="${i.id}" href="${git(s, 'icerik', i.id)}">${kucuk(surumler(s, i).kapak)}<span>${i.saat ? i.saat + ' ' : ''}${i.baslik}</span>${durumEt(i.durum)}</a>`;
  const G = Array.from({ length: gun }, (_, k) => ({ n: k + 1, t: T(k + 1), ...gunluk(T(k + 1)) }));
  const gecen = ay === s.bugun.slice(0, 7) ? G.filter(g => g.t < s.bugun && (g.i.length || g.e.length)).length : 0;
  return sayfa('Takvim', html`${s.ekip ? html`<button class="dugme" data-is="etkinlikEkle">+ Etkinlik</button>` : ''}${aySec(ay)}`, html`<div class="takvim ${gecen && !s.gecmis ? 'kisa' : ''}">${gecen && !s.gecmis ? html`<button class="dugme gecen" data-is="gecmis">Geçen günler (${gecen})</button>` : ''}<div class="gun-ad">${GUNLER.map(g => html`<span>${g}</span>`)}</div><div class="gunler">${Array.from({ length: on }, () => html`<div class="gun dis"></div>`)}${G.map(g => html`<div class="gun ${g.t === s.bugun ? 'bugun' : g.t < s.bugun ? 'gecmis' : ''} ${g.i.length || g.e.length ? '' : 'bosgun'}" data-gun="${g.t}">${s.ekip ? html`<button class="gun-no" data-is="icerikEkle" data-tarih="${g.t}" aria-label="${tarih(g.t)} gününe içerik ekle">${g.n}<em>${GUNLER[haftaGunu(g.t)]}</em><i>+</i></button>` : html`<b>${g.n}<em>${GUNLER[haftaGunu(g.t)]}</em></b>`}${g.e.map(etk)}${g.i.map(ic)}</div>`)}</div>
      ${G.every(g => !g.i.length && !g.e.length) ? html`<p class="soluk bos-ay">Bu ay için planlanmış bir şey yok.</p>` : ''}</div>
      ${belirsiz.length ? bolum(1, 'Tarihi kesinleşmeyenler', html`${belirsiz.map(e => html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>${e.ad}</b><small>${e.yer || ''}</small></span></span><span class="deger">${e.belirsiz}${s.ekip ? html` <button class="yazi" data-is="etkinlikDuzenle" data-id="${e.id}">Düzenle</button>` : ''}</span></div>`)}`, `${belirsiz.length} etkinlik`) : ''}`);
}

/* ---- 03 Strateji ---- */
export function strateji(s) {
  const m = s.marka, B = [], e = s.ekip, odak = m.odak || [], sutun = m.sutunlar || []; let no = 0;
  const don = s.icerikler.filter(i => i.sutun && i.ay >= ayKay(s.bugun.slice(0, 7), -2) && i.ay <= s.bugun.slice(0, 7));
  const dos = dosyaListesi(s, 'strateji'), sec = dos.find(t => t.id === s.dosya) || dos[0];
  if (odak.length) B.push(bolum(++no, 'Odak konular', odak.map(o => satir({ ic: html`<span class="yazi-kol"><b>${o.ad}</b>${o.not ? html`<small>${o.not}</small>` : ''}</span>`, deger: o.donem || '' })), `${odak.length} konu`));
  if (m.kitle) B.push(bolum(++no, 'Hedef kitle', html`<p class="oku">${m.kitle}</p>`));
  if (m.ton) B.push(bolum(++no, 'Dil ve ton', html`<p class="oku">${m.ton}</p>`));
  if ((m.hesaplar || []).length) B.push(bolum(++no, 'Hesaplar', m.hesaplar.map(h => satir({ ic: html`<span class="yazi-kol"><b>${h.ad}</b>${h.not ? html`<small>${h.not}</small>` : ''}</span>`, deger: h.platform || '' })), `${m.hesaplar.length} hesap`));
  if (dos.length) B.push(bolum(++no, 'Strateji dosyaları', dos.map(t => dosyaSatiri(t, e, dos.length > 1 && t === sec)), `${dos.length} dosya`));
  if (!no && !sutun.length) B.push(bos(e ? 'Strateji henüz yazılmadı.' : 'Strateji hazırlanıyor.', e ? 'Odak konular ve içerik sütunları yeterli bir başlangıçtır. Boş bölümler müşteriye görünmez.' : '', e ? html`<button class="dugme ana" data-is="strateji">Stratejiyi yaz</button>` : ''));
  const sag = html`${sutun.length ? html`<p class="levha-ad"><b>İçerik sütunları</b><span>${don.length ? `son 3 ay, ${don.length} içerik` : 'hedefler'}</span></p><div class="kartlar">${sutun.map(o => { const p = don.length ? Math.round(100 * don.filter(i => i.sutun === o.ad).length / don.length) : null;
    return html`<div class="kart-k"><div class="kart-bas"><b>${o.ad}</b>${p ?? o.hedef ? html`<strong>%${p ?? o.hedef}</strong>` : ''}</div>${p != null && o.hedef ? html`<span class="olcek" role="img" aria-label="Gerçekleşen yüzde ${p}, hedef yüzde ${o.hedef}"><i style="width:${p}%"></i><u style="left:${o.hedef}%"></u></span><small>Hedef %${o.hedef}</small>` : ''}${o.not ? html`<p>${o.not}</p>` : ''}</div>`; })}</div>` : ''}
    ${sec ? dosyaGorunumu(dos, sec) : ''}${!sutun.length && !dos.length ? html`<p class="kuyu-bos">İçerik sütunları ve strateji dosyası burada görünür.</p>` : ''}`;
  return iki(panel('Strateji', '', e && (no || sutun.length) ? html`<div class="araclar"><button class="dugme" data-is="strateji">Düzenle</button></div>` : '', B), sag, 'acik');
}

/* ---- 04 Dosyalar ---- */
export const BOLUMLER = ['Sunum', 'Strateji', 'Marka varlıkları', 'Çekim', 'Teslim', 'Diğer'];
export const dosyaSatiri = (t, ekip, secili) => html`<div class="satir icerik-satir ${secili ? 'secili' : ''}"><button class="ic" data-is="dosyaAc" data-id="${t.id}" ${secili ? 'aria-current=true' : ''}>${kucuk(t)}<span class="yazi-kol"><b>${t.baslik || baglantiCoz(t.url)?.ad}</b><small>${t.aciklama || baglantiCoz(t.url)?.ad}${ekip && t.kirik ? ' · müşteride açılmadı' : ekip && t.erisim === 'kapali' ? ' · paylaşıma kapalı' : ''}</small></span></button><span class="deger">${kisaTarih(t.olusturma)}${ekip ? html` <button class="yazi" data-is="teslimDuzenle" data-id="${t.id}">Düzenle</button>` : ''}</span></div>`;
const dosyaBolumu = t => BOLUMLER.includes(t.bolum) ? t.bolum : 'Diğer';
/** Aylık plan klasörü de bir dosya gibi açılır; ayrı kayıt tutulmaz. */
const planKlasoru = d => ({ id: 'klasor-' + d.ay, url: d.klasor, baslik: ayAdi(d.ay) + ' planı' });
/** Soldaki listeyle aynı sırada; önceki ve sonraki dosya buna göre bulunur. */
export function dosyaListesi(s, ekran) {
  const D = s.teslimler.filter(t => !t.icerik).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma)); if (ekran === 'strateji') return D.filter(t => t.bolum === 'Strateji');
  return [...BOLUMLER.flatMap(b => D.filter(t => dosyaBolumu(t) === b)), ...s.donemler.filter(d => d.klasor).sort((a, b) => b.ay.localeCompare(a.ay)).map(planKlasoru)];
}
/** Büyük önizleme: adı, kaynağı ve yanında önceki / sonraki dosya. */
export const dosyaGorunumu = (L, t, kapat) => { const n = L.findIndex(x => x.id === t.id), ad = baglantiCoz(t.url)?.ad;
  return html`<div class="dosya-bar"><b>${t.baslik || ad}</b><span class="soluk">${ad}${t.olusturma ? ' · ' + kisaTarih(t.olusturma) : ''}</span><span class="bosluk"></span>${L.length > 1 ? html`<span class="soluk">${n + 1} / ${L.length}</span><button class="simge" data-is="dosyaGit" data-yon="-1" aria-label="Önceki dosya">←</button><button class="simge" data-is="dosyaGit" data-yon="1" aria-label="Sonraki dosya">→</button>` : ''}${kapat ? html`<button class="simge" data-kapat aria-label="Kapat">×</button>` : ''}</div><div class="klasor">${sahne([t], '')}</div>`; };
export function dosyalar(s) {
  const L = dosyaListesi(s), D = L.filter(t => t.olusturma), B = [], sec = L.find(t => t.id === s.dosya) || [...D].sort((a, c) => String(c.olusturma).localeCompare(a.olusturma))[0] || L[0]; let no = 0;
  for (const b of BOLUMLER) { const l = D.filter(t => dosyaBolumu(t) === b); if (l.length) B.push(bolum(++no, b, l.map(t => dosyaSatiri(t, s.ekip, t === sec)), `${l.length} dosya`)); }
  const kl = L.filter(t => !t.olusturma); if (kl.length) B.push(bolum(++no, 'Aylık plan klasörleri', kl.map(t => dosyaSatiri(t, false, t === sec)), `${kl.length} ay`));
  if (!B.length) B.push(bos('Henüz dosya yok.', s.ekip ? 'Drive, Figma, YouTube, Vimeo ya da doğrudan dosya linki yapıştırın.' : 'Sunumlar, çekimler ve marka dosyaları burada toplanacak.'));
  return iki(panel('Dosyalar', L.length || '', s.ekip ? html`<div class="araclar"><button class="dugme ana" data-is="dosyaEkle">+ Dosya linki</button></div>` : '', B),
    sec ? dosyaGorunumu(L, sec) : html`<p class="kuyu-bos">Seçtiğiniz dosya burada açılır.</p>`);
}

/* ---- Ekip: bütün markalar ---- */
const YAP = { yayin: x => x.gec ? 'Yayımlandıysa işaretleyin' : 'Bugün yayımlayın', revizyon: () => 'Yeni sürümü ekleyin', not: () => 'Müşterinin notunu yanıtlayın', paylasim: () => 'Dosyanın paylaşımını açın', gonder: () => 'Onaya gönderin', onay: () => 'Müşteriye hatırlatın',
  eksik: x => x.eksik.length > 1 ? 'Görseli ve metni ekleyin' : x.eksik[0] === 'görsel yok' ? 'Görseli ekleyin' : 'Metni yazın' };
function isSatirlari(l, b, yol, adli) {
  const G = new Map();
  for (const x of l) { x.gec = !!x.tarih && x.sira === 0 && x.tarih < b; const k = x.ne === 'onay' || (x.gec && !x.metin) ? [x.m.id, x.sira, YAP[x.ne](x)].join() : x.id; G.has(k) ? G.get(k).push(x) : G.set(k, [x]); }
  return kirp([...G.values()].map(g => {
    const x = g[0], n = g.length - 1, kim = adli && g.every(y => y.sorumlu) ? [...new Set(g.map(y => y.sorumlu))].join(', ') : '', bek = Math.max(...g.map(y => y.bekler));
    const ic = html`<span class="yazi-kol"><b>${YAP[x.ne](x)}</b><small>${x.baslik}${n ? ` ve ${n} içerik daha` : ''} · ${x.m.ad}${kim ? ' · ' + kim : ''}${x.ne === 'onay' && bek ? ` · ${bek} gündür müşteride` : ''}</small>${x.metin ? html`<span class="alinti">${x.kim}: ${x.metin}</span>` : ''}</span>`;
    const git = n ? yol(x.m, 'simdi') : yol(x.m, 'icerik', x.id), gun = x.tarih && gunFarki(x.tarih, b);
    if (x.ne === 'onay') return html`<div class="satir"><a class="ic" href="${git}">${ic}</a><span class="deger"><button class="dugme" data-is="hatirlat" data-id="${x.m.id}">Hatırlat</button></span></div>`;
    return satir({ git, ic, deger: !x.tarih ? 'tarih yok' : x.gec ? html`<b>${gun} gün gecikti</b>` : html`<b>${yakin(x.tarih, b)}</b><small>${gun ? kisaTarih(x.tarih) + ' yayını' : x.saat || ''}</small>` });
  }), 8);
}
export function pano(s) {
  const M = s.markalar.filter(m => !m.arsiv), A = s.markalar.filter(m => m.arsiv), b = s.bugun, is = [], yol = (m, ...p) => '#' + [m.id, ...p].join('.');
  const topla = k => M.flatMap(m => (m.ozet[k] || []).map(x => ({ ...x, m })));
  const brf = topla('briefler');
  for (const m of M) {
    const o = m.ozet;
    if (o.kirik) is.push({ o: 1, m, t: `${o.kirik} dosyayı müşteri açamıyor`, g: yol(m, 'dosyalar') });
    if (!o.siradaki && !o.taslak && !o.onayda && !o.revizyon) is.push({ o: 3, m, t: 'Önümüzdeki günler için plan yok', g: yol(m, 'icerik') });
    if (m.raporEksik) is.push({ o: 4, m, t: `${ayAdi(m.raporEksik)} raporu hazırlanmadı`, g: yol(m, 'raporlar') });
    if (m.raporTaslak) is.push({ o: 4, m, t: 'Rapor taslağı kontrol bekliyor', g: yol(m, 'raporlar') });
  }
  is.sort((a, c) => a.o - c.o);
  // İş listesi: seçime göre süzülür, aynı markanın aynı türden bekleyenleri tek satırda toplanır.
  const benim = bellek.getItem('hub.isler') === 'benim', isler = isSirala(topla('isler')), sahipsiz = isler.filter(x => !x.sorumlu), gor = benim ? isler.filter(x => sorumluMu(x.sorumlu, s.ben.ad)) : isler;
  let no = 0; const B = [];
  if (M.length) B.push(bolum(++no, 'Yapılacaklar', html`${gor.length ? isSatirlari(gor, b, yol, !benim) : html`<p class="soluk">${benim ? `Üzerinizde bekleyen iş yok. Sorumlusu “${s.ben.ad}” olan işler burada toplanır.` : 'Bekleyen iş yok.'}</p>`}
    ${benim && sahipsiz.length ? html`<details class="devami kalir"><summary>Sorumlusu olmayan ${sahipsiz.length} içerik</summary>${isSatirlari(sahipsiz, b, yol)}</details>` : ''}`, benim || !sahipsiz.length ? `${gor.length} içerik` : `${gor.length} içerik · ${sahipsiz.length} sorumlusuz`));
  if (brf.length) B.push(bolum(++no, 'Yeni müşteri öncelikleri', brf.map(x => satir({ git: yol(x.m, 'icerik', x.ay), ic: html`<span class="yazi-kol"><b>${x.m.ad}: ${ayAdi(x.ay)}</b><small>${x.kim}</small><span class="alinti">${x.metin}</span></span>`, deger: '' })), 'son 7 gün'));
  if (is.length) B.push(bolum(++no, 'Takip', kirp(is.map(x => satir({ git: x.g, ic: html`<span class="yazi-kol"><b>${x.t}</b><small>${x.m.ad}</small></span>`, deger: 'Aç' })), 8), `${is.length} iş`));
  if (A.length) B.push(bolum(++no, 'Arşiv', A.map(m => satir({ ic: html`<b>${m.ad}</b>`, deger: html`<button class="dugme" data-is="arsivdenCikar" data-id="${m.id}">Arşivden çıkar</button>` })), `${A.length} marka`));
  if (!M.length) B.push(bos('Buradan başlayın.', 'Marka ekleyin, ayın içeriklerini liste olarak yapıştırın, onaya gönderin. Her gün yapılacaklar bu sütunda toplanır.', html`<button class="dugme ana" data-is="markaEkle">+ İlk markayı ekle</button>`));
  // Bütün markaların sıradaki yayınları, görselleriyle: eksik görsel ve onaysız yayın buradan seçilir.
  const sira = topla('siradakiler').sort((a, c) => (a.tarih + (a.saat || '')).localeCompare(c.tarih + (c.saat || ''))).slice(0, 12);
  const yakinlar = sira.length ? html`<p class="levha-ad"><b>Sıradaki yayınlar</b><span>ilki ${yakin(sira[0].tarih, b)}</span></p><div class="levhalar">${sira.map(x => html`<a class="levha" href="${yol(x.m, 'icerik', x.id)}"><span class="levha-ad"><b>${x.baslik}</b><span>${kisaTarih(x.tarih)}</span></span><span class="levha-g">${kucuk(x.kapak)}</span><span class="levha-alt">${durumEt(x.durum)}<span>${x.m.ad}</span></span></a>`)}</div>` : html`<p class="levha-ad"><b>Sıradaki yayınlar</b></p><p class="soluk">Tarihi yaklaşan içerik yok. Plan ekledikçe görselleri burada sıralanır.</p>`;
  const say = (ad, n) => html`<span class="${n ? '' : 'sifir'}"><small>${ad}</small><b>${n}</b></span>`;
  return iki(panel('Bugün', tarih(b), M.length ? html`<span class="parcali" role="group" aria-label="Kimin işleri">${[['herkes', 'Herkes'], ['benim', 'Benim işlerim']].map(([k, ad]) => html`<button data-is="isler" data-v="${k}" aria-pressed="${String(benim === (k === 'benim'))}">${ad}</button>`)}</span>` : '', B),
    html`<div class="levha-ad"><b>Markalar</b>${M.length ? html`<button class="dugme" data-is="markaEkle">+ Marka</button>` : ''}</div>${M.length ? html`<div class="kartlar">${M.map(m => html`<a class="kart-k" href="#${m.id}.simdi"><div class="kart-bas"><b>${m.ad}</b>${m.ozet.revizyon ? html`<span class="rozetcik">${m.ozet.revizyon} revizyon</span>` : ''}</div><div class="sayilar">${say('Taslak', m.ozet.taslak)}${say('Müşteride', m.ozet.onayda)}${say('Onaylı', m.ozet.onayli)}</div><dl class="bilgi"><div><dt>Sıradaki yayın</dt><dd>${m.ozet.siradaki ? kisaTarih(m.ozet.siradaki) : 'plan yok'}</dd></div><div><dt>Müşteri girişi</dt><dd>${m.sonGiris ? yakin(m.sonGiris, b) : 'hiç girmedi'}</dd></div></dl></a>`)}</div>${yakinlar}` : html`<p class="kuyu-bos">Markalar ve sıradaki yayınların görselleri burada görünür.</p>`}`, 'acik');
}
export function ekipSimdi(s) {
  const I = s.icerikler, not = yanitBekleyen(s.olaylar).filter(o => I.find(i => i.id === o.icerik)?.durum !== 'revizyon'), kirik = acilmayanlar(s.teslimler), g = [
    ['Yanıt bekleyen notlar', I.filter(i => not.some(o => o.icerik === i.id)), i => html`<small class="alinti">${not.find(o => o.icerik === i.id).metin}</small>`],
    ['Yayın tarihi geçenler', I.filter(i => i.tarih && i.tarih < s.bugun && i.durum !== 'yayinda'), i => html`<b>${yakin(i.tarih, s.bugun)}</b>${durumEt(i.durum)}`],
    ['Revizyon istenenler', I.filter(i => i.durum === 'revizyon'), i => { const o = s.olaylar.filter(x => x.icerik === i.id && x.tur === 'revizyon').pop(); return o ? html`<small class="alinti">${o.metin}</small>` : durumEt(i.durum); }],
    ['Önizlemesi açılmayanlar', I.filter(i => kirik.has(i.id)), () => 'Paylaşımı kontrol et'],
    ['Müşteride bekleyenler', I.filter(i => i.durum === 'onayda'), i => html`<b>${gunFarki(i.gonderim || s.bugun, s.bugun) || 'bugün'}${gunFarki(i.gonderim || s.bugun, s.bugun) ? ' gündür' : ''}</b><small>${i.tarih ? kisaTarih(i.tarih) + ' yayını' : ''}</small>`],
    ['Yayına hazır', I.filter(i => i.durum === 'onayli' && !(i.tarih < s.bugun)), i => html`<b>${i.tarih ? yakin(i.tarih, s.bugun) : 'tarih yok'}</b>`],
    ['Gönderilmeyi bekleyen taslaklar', I.filter(i => i.durum === 'taslak'), i => ayAdi(i.ay)]].filter(x => x[1].length);
  const ay = ayKay(s.bugun.slice(0, 7), 1), d = s.donemler.find(x => x.ay === ay), K = s.baglantilar;
  let no = 0; const gor = [...new Set(g.flatMap(x => x[1]))];
  return iki(panel(s.marka.ad, s.marka.hesap ? '@' + s.marka.hesap : '', html`<div class="araclar"><button class="dugme ${I.some(i => i.durum === 'onayda') && !K.some(k => k.sonGiris) ? 'ana' : ''}" data-is="linkler">Müşteri linki</button><button class="dugme" data-is="markaDuzenle">Ayarlar</button></div>`, html`${g.length ? g.map(([ad, l, f]) => bolum(++no, ad, html`${ad === 'Yayın tarihi geçenler' && l.some(i => i.durum === 'onayli') ? html`<button class="dugme" data-is="yayinlaToplu">Yayımlananları işaretle</button>` : ''}${kirp(sirala(l).map(i => icerikSatiri(s, i, f(i))), 8)}${ad === 'Müşteride bekleyenler' ? html`<button class="dugme" data-is="hatirlat" data-id="${s.marka.id}">Hatırlatma mesajı</button>` : ''}`, `${l.length} içerik`)) : bos('Bu markada açık iş yok.', '', html`<a class="dugme ana" href="${git(s, 'icerik')}">İçerik ekle</a>`)}
    ${bolum(++no, `${ayAdi(ay)} öncelikleri`, briefKutusu(s, ay, d), d?.brief ? 'yazıldı' : 'yazılmadı')}
    ${bolum(++no, 'Müşteri tarafı', K.map(k => satir({ ic: html`<span class="yazi-kol"><b>${k.ad}</b><small>${k.rol === 'onay' ? 'Onaylayan' : 'İzleyen'}</small></span>`, deger: k.sonGiris ? html`<b>${yakin(k.sonGiris, s.bugun)}</b><small>${k.gun} farklı gün</small>` : 'hiç girmedi' })).concat(html`<button class="dugme" data-is="hafta">Bu haftanın özetini gönder</button>`), `${K.length} kişi`)}`),
    levhalar(s, gor.slice(0, 24), 'Açık işlerin görselleri burada görünür.'));
}
