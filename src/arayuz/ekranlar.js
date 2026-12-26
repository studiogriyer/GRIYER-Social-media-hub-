// Ekranlar. Hepsi durum -> HTML; olaylar uygulama.js'te.
import { html, ham, AYLAR, GUNLER, ayAdi, ayKay, tarih, kisaTarih, haftaGunu, yakin, gunFarki, saat, DURUM, TIP, durumEt } from './yardimci.js';
import { kucuk, sahne, telefonda } from './onizleme.js';
import { baglantiCoz } from '../baglanti.js';

/* ---- ortak parçalar ---- */
export const sayfa = (baslik, sag, icerik, ek = '') => html`<article class="sayfa ${ek}"><header class="sayfa-ust"><h1>${baslik}</h1><div class="sayfa-sag">${sag}</div></header>${icerik}</article>`;
export const bolum = (no, baslik, icerik, sag = '') => html`<section class="bolum"><div class="bolum-ust"><span class="no">${no}.0</span><h2>${baslik}</h2>${sag}</div>${icerik}</section>`;
const satir = ({ no, ic, deger, git, sinif = '' }) => {
  const g = html`<span class="no">${no}</span><span class="ic">${ic}</span><span class="deger">${deger}</span>`;
  return git ? html`<a class="satir ${sinif}" href="${git}">${g}</a>` : html`<div class="satir ${sinif}">${g}</div>`;
};
const bos = (t, alt, d = '') => html`<div class="bosluk-kart"><p>${t}</p>${alt ? html`<p class="soluk">${alt}</p>` : ''}${d}</div>`;

export const surumler = (s, i) => {
  const l = s.teslimler.filter(t => t.icerik === i.id).sort((a, b) => (a.surum || 1) - (b.surum || 1) || (a.sira || 0) - (b.sira || 0) || String(a.olusturma).localeCompare(b.olusturma));
  const son = l.length ? Math.max(...l.map(t => t.surum || 1)) : 0;
  return { son, hepsi: l, al: v => l.filter(t => (t.surum || 1) === v), kapak: l.find(t => (t.surum || 1) === son) };
};
export const sirala = l => [...l].sort((a, b) => (a.tarih || '9999').localeCompare(b.tarih || '9999') || (a.saat || '').localeCompare(b.saat || '') || (a.sira || 0) - (b.sira || 0));
export const bekleyenler = s => sirala(s.icerikler.filter(i => i.durum === 'onayda'));
const git = (s, ...p) => '#' + (s.ekip ? [s.marka.id, ...p] : p).join('.');

const icerikSatiri = (s, i, no, deger) => {
  const v = surumler(s, i), n = v.al(v.son).length;
  return satir({ no, git: git(s, 'icerik', i.id), sinif: 'icerik-satir', deger: deger ?? durumEt(i.durum),
    ic: html`${kucuk(v.kapak)}<span class="yazi-kol"><b>${i.baslik}</b><small>${TIP[i.tip]}${n > 1 ? ` · ${n} görsel` : ''}${i.tarih ? ` · ${kisaTarih(i.tarih)}${i.saat ? ' ' + i.saat : ''}` : ' · tarih yok'}${v.son > 1 ? ` · v${v.son}` : ''}</small></span>` });
};

/* ---- 00 Şimdi (müşteri) ---- */
export function simdi(s) {
  const b = bekleyenler(s), rev = s.icerikler.filter(i => i.durum === 'revizyon'), izle = s.ben.rol === 'izle';
  const yakinda = sirala(s.icerikler.filter(i => i.durum === 'onayli' && i.tarih && i.tarih >= s.bugun)).slice(0, 4);
  const rapor = [...s.raporlar].sort((a, c) => c.ay.localeCompare(a.ay))[0];
  const dosya = [...s.teslimler].filter(t => !t.icerik).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma)).slice(0, 3);
  const gelecek = ayKay(s.bugun.slice(0, 7), 1), d = s.donemler.find(x => x.ay === gelecek);
  let no = 0; const B = [];
  if (b.length) B.push(bolum(++no, izle ? 'Onay bekleyen içerikler' : 'Kararınızı bekleyenler', html`<div class="satirlar">${b.map((i, n) => icerikSatiri(s, i, `${no}.${n + 1}`, i.tarih ? html`<b>${yakin(i.tarih, s.bugun)}</b><small>${tarih(i.tarih)}</small>` : 'tarih yok'))}</div>`));
  if (yakinda.length) B.push(bolum(++no, 'Sırada yayımlanacaklar', html`<div class="satirlar">${yakinda.map((i, n) => icerikSatiri(s, i, `${no}.${n + 1}`, html`<b>${yakin(i.tarih, s.bugun)}</b><small>${tarih(i.tarih)}</small>`))}</div>`));
  if (rev.length) B.push(bolum(++no, 'GRIYER üzerinde çalışıyor', html`<div class="satirlar">${sirala(rev).map((i, n) => icerikSatiri(s, i, `${no}.${n + 1}`))}</div>`));
  if (rapor) B.push(bolum(++no, 'Son rapor', html`<div class="satirlar">${satir({ no: no + '.1', git: git(s, 'raporlar', rapor.id), ic: html`<span class="yazi-kol"><b>${ayAdi(rapor.ay)} raporu</b><small>Sunum olarak açılır</small></span>`, deger: html`<b>Aç</b>` })}</div>`));
  if (dosya.length) B.push(bolum(++no, 'Son eklenen dosyalar', html`<div class="satirlar">${dosya.map((t, n) => dosyaSatiri(t, `${no}.${n + 1}`))}</div>`));
  if (!izle || d?.brief) B.push(bolum(++no, `${ayAdi(gelecek)} için öncelikleriniz`, briefKutusu(s, gelecek, d)));
  const ilk = b[0];
  return html`<div class="karsila ${b.length ? '' : 'sakin'}"><div><p class="buyuk">${b.length ? (izle ? `${b.length} içerik onayda` : html`${b.length} içerik<br>kararınızı bekliyor`) : 'Sizi bekleyen iş yok'}</p>
      <p>${b.length ? (ilk.tarih ? `İlk yayın ${yakin(ilk.tarih, s.bugun)}, ${tarih(ilk.tarih)}.` : '') + (izle ? '' : ` Hepsine bakmak yaklaşık ${Math.max(1, Math.round(b.length * .4))} dakika.`) : yakinda[0] ? `Sıradaki yayın ${yakin(yakinda[0].tarih, s.bugun)}: ${yakinda[0].baslik}` : 'Yeni içerik hazır olduğunda burada göreceksiniz.'}</p>
      ${b.length ? html`<a class="dugme ana iri" href="${git(s, 'karar')}">${izle ? 'İçeriklere bak' : 'Şimdi incele'}</a>` : ''}</div>
      ${b.length ? html`<div class="yigin">${b.slice(0, 3).map(i => kucuk(surumler(s, i).kapak))}</div>` : ''}</div>
    ${B.length ? sayfa(s.marka.ad, tarih(s.bugun), B) : ''}`;
}
const briefKutusu = (s, ay, d) => html`<div class="brief">${d?.brief ? html`<p class="oku">${d.brief}</p><small class="soluk">${d.briefKim}, ${saat(d.briefZaman)}</small>` : html`<p class="soluk">${s.ekip ? 'Müşteri henüz öncelik yazmadı.' : 'Lansman, fuar, ürün, duyuru… Bir iki cümle yeter; planı buna göre kurarız.'}</p>`}
  ${s.ben.rol !== 'izle' ? html`<button class="dugme" data-is="brief" data-ay="${ay}">${d?.brief ? 'Düzenle' : 'Yaz'}</button>` : ''}</div>`;

/* ---- Karar ekranı: tek içerik, tek karar ---- */
export function karar(s, id) {
  const sira = bekleyenler(s), i = id ? s.icerikler.find(x => x.id === id) : sira[0];
  if (!i) return html`<div class="karsila sakin"><div><p class="buyuk">Hepsi tamam</p><p>Bekleyen karar kalmadı. Teşekkürler.</p><a class="dugme ana iri" href="${git(s, 'icerik')}">Ayın tamamını gör</a></div></div>`;
  return detay(s, i, sira);
}

const OLAY = { gonderim: 'onaya gönderdi', surum: 'yeni sürüm ekledi', durum: 'durumu değiştirdi', yenidenOnay: 'yeniden onaya aldı', onay: 'onayladı', revizyon: 'revizyon istedi', yorum: '' };
export function detay(s, i, sira) {
  const v = surumler(s, i), secili = Math.min(s.surum || v.son, v.son), liste = v.al(secili), n = sira ? sira.findIndex(x => x.id === i.id) : -1;
  const kararli = s.ben.rol !== 'izle' && (i.durum === 'onayda' || i.durum === 'onayli'), hak = s.marka.revizyonHakki, eski = secili < v.son;
  const olay = s.olaylar.filter(o => o.icerik === i.id).sort((a, b) => a.zaman.localeCompare(b.zaman));
  const M = s.ekip && s.duzen !== false;
  return html`<div class="detay">
    <div class="detay-sol">
      <div class="detay-bar"><a class="dugme" href="${git(s, sira ? 'simdi' : 'icerik')}">← ${sira ? 'Şimdi' : ayAdi(i.ay)}</a>
        ${v.son > 1 ? html`<span class="parcali">${Array.from({ length: v.son }, (_, k) => html`<button data-is="surum" data-v="${k + 1}" aria-pressed="${k + 1 === secili}">v${k + 1}</button>`)}</span>` : ''}
        ${v.son ? html`<span class="parcali"><button data-is="gorunum" data-v="dosya" aria-pressed="${s.gorunum !== 'telefon'}">Dosya</button><button data-is="gorunum" data-v="telefon" aria-pressed="${s.gorunum === 'telefon'}">Akışta</button></span>` : ''}
        <span class="bosluk"></span>${n >= 0 && sira.length > 1 ? html`<span class="soluk">${n + 1} / ${sira.length}</span><a class="dugme simge" aria-label="Önceki içerik" href="${git(s, 'karar', sira[(n - 1 + sira.length) % sira.length].id)}">←</a><a class="dugme simge" aria-label="Sonraki içerik" href="${git(s, 'karar', sira[(n + 1) % sira.length].id)}">→</a>` : ''}</div>
      ${s.gorunum === 'telefon' ? telefonda(i, liste, s.marka) : sahne(liste, i.tip)}
      ${M ? html`<div class="ekip-dosya"><button class="dugme" data-is="teslimEkle" data-id="${i.id}">+ Dosya linki</button>${v.son ? html`<button class="dugme" data-is="teslimEkle" data-id="${i.id}" data-yeni="1">+ Yeni sürüm (v${v.son + 1})</button>` : ''}
        ${liste.map((t, k) => html`<button class="yazi" data-is="teslimDuzenle" data-id="${t.id}">${k + 1}. dosya${t.kirik ? ' · müşteride açılmadı' : t.erisim === 'kapali' ? ' · paylaşıma kapalı' : ''}</button>`)}</div>` : ''}
    </div>
    <aside class="detay-sag sayfa">
      <header><small class="soluk">${TIP[i.tip]}${i.sutun ? ' · ' + i.sutun : ''}</small><h1>${i.baslik}</h1>${durumEt(i.durum)}</header>
      <dl class="bilgi"><div><dt>Yayın</dt><dd>${i.tarih ? `${tarih(i.tarih)}${i.saat ? ', ' + i.saat : ''}` : 'Belli değil'}</dd></div>
        ${(i.platform || []).length ? html`<div><dt>Hesaplar</dt><dd>${i.platform.join(', ')}</dd></div>` : ''}
        ${hak && (i.revizyonSayisi || kararli) ? html`<div><dt>Revizyon</dt><dd>${i.revizyonSayisi || 0} / ${hak} kullanıldı</dd></div>` : ''}
        ${i.yayinUrl ? html`<div><dt>Yayında</dt><dd><a href="${i.yayinUrl}" target="_blank" rel="noopener">Gönderiyi aç</a></dd></div>` : ''}</dl>
      <div class="metin"><div class="metin-ust"><h3>Metin</h3>${i.metin ? html`<button class="yazi" data-is="kopyalaMetin" data-k="metin">Kopyala</button>` : ''}</div>${i.metin ? html`<p>${i.metin}</p>` : html`<p class="soluk">Metin henüz eklenmedi.</p>`}
        ${i.metin2 ? html`<div class="metin-ust"><h3>English</h3><button class="yazi" data-is="kopyalaMetin" data-k="metin2">Kopyala</button></div><p lang="en">${i.metin2}</p>` : ''}
        ${i.kredi ? html`<h3>Krediler</h3><p>${i.kredi}</p>` : ''}${s.ekip && i.icNot ? html`<div class="ic-not"><h3>İç not, müşteri görmez</h3><p>${i.icNot}</p></div>` : ''}</div>
      ${M ? html`<div class="ekip-eylem"><button class="dugme" data-is="icerikDuzenle" data-id="${i.id}">Düzenle</button>
        ${i.durum === 'taslak' || i.durum === 'revizyon' ? html`<button class="dugme ana" data-is="gonder" data-id="${i.id}">Onaya gönder</button>` : ''}
        ${i.durum === 'onayda' ? html`<button class="dugme" data-is="onayKaydet" data-id="${i.id}">Dışarıdan gelen kararı kaydet</button><button class="dugme" data-is="durum" data-id="${i.id}" data-v="taslak">Geri çek</button>` : ''}
        ${i.durum === 'onayli' ? html`<button class="dugme ana" data-is="yayinla" data-id="${i.id}">Yayımlandı</button>` : ''}
        ${i.durum === 'yayinda' ? html`<button class="dugme" data-is="durum" data-id="${i.id}" data-v="onayda">Yeniden onaya al</button>` : ''}</div>` : ''}
      ${olay.length || s.ben.rol !== 'izle' ? html`<div class="akis"><h3>Notlar ve kararlar</h3>${olay.map(o => html`<div class="olay ${o.tur} ${o.ic ? 'ic' : ''}"><p><b>${o.adina || o.kim}</b> ${o.tur === 'durum' ? `durumu “${DURUM[o.metin] || o.metin}” yaptı` : OLAY[o.tur]}${o.surum && (o.tur === 'onay' || o.tur === 'revizyon') ? ` · v${o.surum}` : ''}${o.adina ? html`<small> (${o.kim} kaydetti)</small>` : ''}${o.ic && o.tur === 'yorum' ? html`<small> iç not</small>` : ''}<time>${saat(o.zaman)}</time></p>${o.metin && !['durum', 'surum'].includes(o.tur) ? html`<p class="soz">${o.metin}</p>` : ''}</div>`)}
        <form data-form="yorum" data-id="${i.id}"><label class="gizli" for="yorum">Not yazın</label><textarea id="yorum" name="metin" rows="2" placeholder="Not yazın"></textarea><div>${s.ekip ? html`<label class="kutu"><input type="checkbox" name="ic"> Müşteri görmesin</label>` : ''}<span class="bosluk"></span><button class="dugme">Gönder</button></div></form></div>` : ''}
      ${!s.ekip && kararli ? html`<div class="karar-bar">${eski ? html`<p>Eski sürüme bakıyorsunuz.</p><button class="dugme ana" data-is="surum" data-v="${v.son}">v${v.son} sürümüne geç</button>`
        : html`<button class="dugme" data-is="revizyon" data-id="${i.id}">Revizyon iste</button>${i.durum === 'onayda' ? html`<button class="dugme ana" data-is="onayla" data-id="${i.id}">Onayla</button>` : html`<span class="tamam">Onayladınız</span>`}`}</div>` : ''}
    </aside></div>`;
}

/* ---- 01 İçerik ---- */
export function icerik(s) {
  const ay = s.ay, l = sirala(s.icerikler.filter(i => i.ay === ay)), d = s.donemler.find(x => x.ay === ay) || {};
  const taslak = l.filter(i => i.durum === 'taslak'), hedef = s.marka.aylikHedef || {}, H = Object.entries(hedef).filter(([, n]) => +n);
  const ara = html`<div class="arac"><span class="ay-sec"><button class="simge" data-is="ay" data-n="-1" aria-label="Önceki ay">←</button><b>${ayAdi(ay)}</b><button class="simge" data-is="ay" data-n="1" aria-label="Sonraki ay">→</button></span>
    <span class="parcali"><button data-is="kip" data-v="liste" aria-pressed="${s.kip !== 'izgara'}">Liste</button><button data-is="kip" data-v="izgara" aria-pressed="${s.kip === 'izgara'}">Profil ızgarası</button></span><span class="bosluk"></span>
    ${s.ekip ? html`<button class="dugme" data-is="toplu">Toplu ekle</button><button class="dugme" data-is="icerikEkle">+ İçerik</button>${taslak.length ? html`<button class="dugme ana" data-is="gonderToplu">Onaya gönder (${taslak.length})</button>` : ''}` : ''}</div>`;
  if (s.kip === 'izgara') {
    const hepsi = sirala(s.icerikler.filter(i => i.tip !== 'story' && i.ay <= ay)).reverse();
    return html`${ara}<div class="izgara-sar"><div class="izgara-ust"><i>${s.marka.ad[0]}</i><div><b>${s.marka.hesap || s.marka.ad}</b><small>Planlanan içerikler yayımlandığında profil böyle görünür.</small></div></div>${hepsi.length ? html`<div class="izgara">${hepsi.slice(0, 60).map(i => html`<a href="${git(s, 'icerik', i.id)}" class="${i.durum === 'yayinda' ? '' : 'planli'}" aria-label="${i.baslik}, ${DURUM[i.durum]}">${kucuk(surumler(s, i).kapak)}<span>${i.tarih ? kisaTarih(i.tarih) : DURUM[i.durum]}</span></a>`)}</div>` : bos('Izgarada gösterilecek içerik yok.')}</div>`;
  }
  let no = 0; const B = [];
  if (d.odak || (s.ekip)) B.push(bolum(++no, 'Ayın odağı', html`<div class="brief">${d.odak ? html`<p class="oku">${d.odak}</p>` : html`<p class="soluk">Bu ay neyi anlatıyoruz? Müşteri içeriklere bakmadan önce bunu okur.</p>`}${s.ekip ? html`<button class="dugme" data-is="odak">${d.odak || d.klasor ? 'Düzenle' : 'Yaz'}</button>` : ''}</div>`));
  if (d.klasor) B.push(bolum(++no, 'Plan klasörü', html`<div class="klasor">${sahne([{ id: 'klasor', url: d.klasor, baslik: ayAdi(ay) + ' planı' }], '')}</div>`));
  const grup = [['Akış', l.filter(i => i.tip !== 'story')], ['Hikâyeler', l.filter(i => i.tip === 'story')]].filter(g => g[1].length);
  for (const [ad, g] of grup) { const k = ++no; B.push(bolum(k, ad, html`<div class="satirlar">${g.map((i, n) => icerikSatiri(s, i, `${k}.${n + 1}`))}</div>`)); }
  if (d.brief) B.push(bolum(++no, 'Müşterinin öncelikleri', briefKutusu(s, ay, d)));
  if (l.length && H.length) B.push(html`<div class="toplam"><b>Aylık kapsam</b><span>${H.map(([t, n]) => { const v = l.filter(i => i.tip === t).length; return html`<span class="${v < n ? 'eksik' : ''}">${TIP[t] || t} <b>${v} / ${n}</b></span>`; })}</span></div>`);
  if (!l.length && !d.klasor) B.push(s.ekip ? bos(`${ayAdi(ay)} henüz boş.`, 'En hızlısı: Drive linklerini satır satır yapıştırmak. Başlık, tarih ve tür kendiliğinden ayrılır.', html`<button class="dugme ana" data-is="toplu">Toplu ekle</button>`) : bos(`${ayAdi(ay)} planı hazırlanıyor.`, 'Hazır olduğunda size haber vereceğiz.'));
  return html`${ara}${sayfa(ayAdi(ay), l.length ? `${l.length} içerik` : '', B)}`;
}

/* ---- 02 Takvim ---- */
export function takvim(s) {
  const ay = s.ay, ilk = ay + '-01', gun = new Date(Date.UTC(+ay.slice(0, 4), +ay.slice(5), 0)).getUTCDate(), on = haftaGunu(ilk);
  const T = n => ay + '-' + String(n).padStart(2, '0'), E = s.etkinlikler, belirsiz = E.filter(e => !e.tarih);
  const gunluk = t => ({ i: sirala(s.icerikler.filter(x => x.tarih === t)), e: E.filter(x => x.tarih && x.tarih <= t && (x.bitis || x.tarih) >= t) });
  const etk = e => html`<button class="etk" data-is="${s.ekip ? 'etkinlikDuzenle' : 'etkinlik'}" data-id="${e.id}">${e.ad}</button>`;
  const ic = i => html`<a class="ic ${i.durum}" href="${git(s, 'icerik', i.id)}">${kucuk(surumler(s, i).kapak)}<span>${i.saat ? i.saat + ' ' : ''}${i.baslik}</span></a>`;
  const G = Array.from({ length: gun }, (_, k) => ({ n: k + 1, t: T(k + 1), ...gunluk(T(k + 1)) }));
  return html`<div class="arac"><span class="ay-sec"><button class="simge" data-is="ay" data-n="-1" aria-label="Önceki ay">←</button><b>${ayAdi(ay)}</b><button class="simge" data-is="ay" data-n="1" aria-label="Sonraki ay">→</button></span><span class="bosluk"></span>${s.ekip ? html`<button class="dugme" data-is="etkinlikEkle">+ Etkinlik</button>` : ''}</div>
    ${sayfa(ayAdi(ay), '', html`<div class="takvim"><div class="gun-ad">${GUNLER.map(g => html`<span>${g}</span>`)}</div><div class="gunler">${Array.from({ length: on }, () => html`<div class="gun dis"></div>`)}${G.map(g => html`<div class="gun ${g.t === s.bugun ? 'bugun' : ''} ${g.i.length || g.e.length ? '' : 'bosgun'}"><b>${g.n}<em>${GUNLER[haftaGunu(g.t)]}</em></b>${g.e.map(etk)}${g.i.map(ic)}</div>`)}</div>
      ${G.every(g => !g.i.length && !g.e.length) ? html`<p class="soluk bos-ay">Bu ay için planlanmış bir şey yok.</p>` : ''}</div>
      ${belirsiz.length ? bolum(1, 'Tarihi kesinleşmeyenler', html`<div class="satirlar">${belirsiz.map((e, n) => html`<div class="satir"><span class="no">1.${n + 1}</span><span class="ic"><span class="yazi-kol"><b>${e.ad}</b><small>${e.yer || ''}</small></span></span><span class="deger">${e.belirsiz}${s.ekip ? html` <button class="yazi" data-is="etkinlikDuzenle" data-id="${e.id}">Düzenle</button>` : ''}</span></div>`)}</div>`) : ''}`)}`;
}

/* ---- 03 Strateji ---- */
export function strateji(s) {
  const m = s.marka, B = [], e = s.ekip; let no = 0;
  const yaz = b => e ? html`<button class="yazi" data-is="strateji">${b}</button>` : '';
  const odak = m.odak || [], sutun = m.sutunlar || [], don = s.icerikler.filter(i => i.sutun && i.ay >= ayKay(s.bugun.slice(0, 7), -2) && i.ay <= s.bugun.slice(0, 7));
  if (odak.length) { const k = ++no; B.push(bolum(k, 'Odak konular', html`<div class="satirlar">${odak.map((o, n) => satir({ no: `${k}.${n + 1}`, ic: html`<span class="yazi-kol"><b>${o.ad}</b>${o.not ? html`<small>${o.not}</small>` : ''}</span>`, deger: o.donem || '' }))}</div>`)); }
  if (sutun.length) { const k = ++no; B.push(bolum(k, 'İçerik sütunları', html`<div class="satirlar">${sutun.map((o, n) => { const p = don.length ? Math.round(100 * don.filter(i => i.sutun === o.ad).length / don.length) : null; return satir({ no: `${k}.${n + 1}`, sinif: 'sutun', ic: html`<span class="yazi-kol"><b>${o.ad}</b>${o.not ? html`<small>${o.not}</small>` : ''}${p != null && o.hedef ? html`<span class="olcek" role="img" aria-label="Gerçekleşen yüzde ${p}, hedef yüzde ${o.hedef}"><i style="width:${p}%"></i><u style="left:${o.hedef}%"></u></span>` : ''}</span>`, deger: html`<b>%${p ?? o.hedef ?? '–'}</b>${p != null && o.hedef ? html`<small>hedef %${o.hedef}</small>` : ''}` }); })}</div>${don.length ? html`<p class="dip">Son 3 ayın ${don.length} içeriğinden hesaplanır. Dikey çizgi hedeftir.</p>` : ''}`)); }
  if (m.kitle) B.push(bolum(++no, 'Hedef kitle', html`<p class="oku">${m.kitle}</p>`));
  if (m.ton) B.push(bolum(++no, 'Dil ve ton', html`<p class="oku">${m.ton}</p>`));
  if ((m.hesaplar || []).length) { const k = ++no; B.push(bolum(k, 'Hesaplar', html`<div class="satirlar">${m.hesaplar.map((h, n) => satir({ no: `${k}.${n + 1}`, ic: html`<span class="yazi-kol"><b>${h.ad}</b>${h.not ? html`<small>${h.not}</small>` : ''}</span>`, deger: h.platform || '' }))}</div>`)); }
  const dos = s.teslimler.filter(t => !t.icerik && t.bolum === 'Strateji'); if (dos.length) { const k = ++no; B.push(bolum(k, 'Strateji dosyaları', html`<div class="satirlar">${dos.map((t, n) => dosyaSatiri(t, `${k}.${n + 1}`, e))}</div>`)); }
  if (!B.length) B.push(bos(e ? 'Strateji henüz yazılmadı.' : 'Strateji hazırlanıyor.', e ? 'Odak konular ve içerik sütunları yeterli bir başlangıçtır. Boş bölümler müşteriye görünmez.' : '', e ? html`<button class="dugme ana" data-is="strateji">Stratejiyi yaz</button>` : ''));
  return sayfa('Strateji', no && e ? html`<button class="dugme" data-is="strateji">Düzenle</button>` : '', B);
}

/* ---- 04 Dosyalar ---- */
export const BOLUMLER = ['Sunum', 'Strateji', 'Marka varlıkları', 'Çekim', 'Teslim', 'Diğer'];
export const dosyaSatiri = (t, no, ekip) => html`<div class="satir icerik-satir"><span class="no">${no}</span><button class="ic" data-is="dosyaAc" data-id="${t.id}">${kucuk(t)}<span class="yazi-kol"><b>${t.baslik || baglantiCoz(t.url)?.ad}</b><small>${t.aciklama || baglantiCoz(t.url)?.ad}${ekip && t.kirik ? ' · müşteride açılmadı' : ekip && t.erisim === 'kapali' ? ' · paylaşıma kapalı' : ''}</small></span></button><span class="deger">${kisaTarih(t.olusturma)}${ekip ? html` <button class="yazi" data-is="teslimDuzenle" data-id="${t.id}">Düzenle</button>` : ''}</span></div>`;
export function dosyalar(s) {
  const D = s.teslimler.filter(t => !t.icerik), B = []; let no = 0;
  for (const b of BOLUMLER) { const l = D.filter(t => (BOLUMLER.includes(t.bolum) ? t.bolum : 'Diğer') === b).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma)); if (l.length) { const k = ++no; B.push(bolum(k, b, html`<div class="satirlar">${l.map((t, n) => dosyaSatiri(t, `${k}.${n + 1}`, s.ekip))}</div>`)); } }
  const kl = s.donemler.filter(d => d.klasor).sort((a, b) => b.ay.localeCompare(a.ay)); if (kl.length) { const k = ++no; B.push(bolum(k, 'Aylık plan klasörleri', html`<div class="satirlar">${kl.map((d, n) => html`<a class="satir" href="${d.klasor}" target="_blank" rel="noopener"><span class="no">${k}.${n + 1}</span><span class="ic"><b>${ayAdi(d.ay)}</b></span><span class="deger">Klasörü aç</span></a>`)}</div>`)); }
  if (!B.length) B.push(bos('Henüz dosya yok.', s.ekip ? 'Drive, Figma, YouTube, Vimeo ya da doğrudan dosya linki yapıştırın.' : 'Sunumlar, çekimler ve marka dosyaları burada toplanacak.'));
  return sayfa('Dosyalar', s.ekip ? html`<button class="dugme ana" data-is="dosyaEkle">+ Dosya linki</button>` : '', B);
}

/* ---- Ekip: bütün markalar ---- */
export function pano(s) {
  const M = s.markalar.filter(m => !m.arsiv), b = s.bugun, is = [];
  for (const m of M) {
    const o = m.ozet, g = '#' + m.id + '.';
    if (o.revizyon) is.push({ o: 0, m, t: `${o.revizyon} revizyon bizde`, g: g + 'simdi' });
    if (o.kirik) is.push({ o: 1, m, t: `${o.kirik} önizleme müşteride açılmıyor`, g: g + 'simdi' });
    if (o.geciken) is.push({ o: 2, m, t: `${o.geciken} içeriğin yayın tarihi geçti`, g: g + 'simdi' });
    if (o.onayda && o.enEski && gunFarki(o.enEski, b) >= 3) is.push({ o: 3, m, t: `${o.onayda} içerik ${gunFarki(o.enEski, b)} gündür onayda`, hatirlat: 1 });
    if (m.raporTaslak) is.push({ o: 4, m, t: 'Rapor taslağı kontrol bekliyor', g: g + 'raporlar' });
    if (o.taslak) is.push({ o: 5, m, t: `${o.taslak} taslak henüz gönderilmedi`, g: g + 'icerik' });
  }
  is.sort((a, c) => a.o - c.o);
  return html`${sayfa('Bugün', tarih(b), html`${bolum(1, 'Sıradaki işler', is.length ? html`<div class="satirlar">${is.slice(0, 12).map((x, n) => html`<div class="satir"><span class="no">1.${n + 1}</span><span class="ic"><span class="yazi-kol"><b>${x.t}</b><small>${x.m.ad}</small></span></span><span class="deger">${x.hatirlat ? html`<button class="dugme" data-is="hatirlat" data-id="${x.m.id}">Hatırlat</button>` : html`<a class="dugme" href="${x.g}">Aç</a>`}</span></div>`)}</div>` : html`<div class="brief"><p class="soluk">Bekleyen iş yok.</p></div>`)}
    ${bolum(2, 'Markalar', M.length ? html`<div class="tablo"><table><thead><tr><th>Marka</th><th>Taslak</th><th>Müşteride</th><th>Revizyonda</th><th>Onaylı</th><th>Sıradaki yayın</th><th>Müşteri son girişi</th></tr></thead><tbody>${M.map(m => html`<tr><td><a href="#${m.id}.simdi">${m.ad}</a></td>${['taslak', 'onayda', 'revizyon', 'onayli'].map(k => html`<td class="${m.ozet[k] ? '' : 'sifir'}">${m.ozet[k]}</td>`)}<td>${m.ozet.siradaki ? kisaTarih(m.ozet.siradaki) : html`<span class="soluk">plan yok</span>`}</td><td>${m.sonGiris ? yakin(m.sonGiris, b) : html`<span class="soluk">hiç girmedi</span>`}</td></tr>`)}</tbody></table></div>` : bos('Henüz marka yok.', 'İlk markayı ekleyin; müşteri linki kendiliğinden oluşur.', html`<button class="dugme ana" data-is="markaEkle">+ Marka</button>`), M.length ? html`<button class="dugme" data-is="markaEkle">+ Marka</button>` : '')}`)}`;
}
export function ekipSimdi(s) {
  const I = s.icerikler, g = [
    ['Revizyon istenenler', I.filter(i => i.durum === 'revizyon'), i => { const o = s.olaylar.filter(x => x.icerik === i.id && x.tur === 'revizyon').pop(); return o ? html`<small class="alinti">${o.metin}</small>` : durumEt(i.durum); }],
    ['Önizlemesi açılmayanlar', I.filter(i => s.teslimler.some(t => t.icerik === i.id && (t.kirik || t.erisim === 'kapali'))), () => 'Paylaşımı kontrol et'],
    ['Müşteride bekleyenler', I.filter(i => i.durum === 'onayda'), i => html`<b>${gunFarki(i.gonderim || s.bugun, s.bugun) || 'bugün'}${gunFarki(i.gonderim || s.bugun, s.bugun) ? ' gündür' : ''}</b><small>${i.tarih ? kisaTarih(i.tarih) + ' yayını' : ''}</small>`],
    ['Yayına hazır', I.filter(i => i.durum === 'onayli'), i => html`<b>${i.tarih ? yakin(i.tarih, s.bugun) : 'tarih yok'}</b>`],
    ['Gönderilmeyi bekleyen taslaklar', I.filter(i => i.durum === 'taslak'), i => ayAdi(i.ay)]].filter(x => x[1].length);
  const ay = ayKay(s.bugun.slice(0, 7), 1), d = s.donemler.find(x => x.ay === ay), K = s.baglantilar;
  let no = 0;
  return sayfa(s.marka.ad, html`<button class="dugme" data-is="markaDuzenle">Ayarlar</button><button class="dugme ana" data-is="linkler">Müşteri linki</button>`, html`${g.length ? g.map(([ad, l, f]) => { const k = ++no; return bolum(k, ad, html`<div class="satirlar">${sirala(l).slice(0, 15).map((i, n) => icerikSatiri(s, i, `${k}.${n + 1}`, f(i)))}</div>`, ad === 'Müşteride bekleyenler' ? html`<button class="dugme" data-is="hatirlat" data-id="${s.marka.id}">Hatırlat</button>` : ''); }) : bos('Bu markada açık iş yok.', '', html`<a class="dugme ana" href="${git(s, 'icerik')}">İçerik ekle</a>`)}
    ${bolum(++no, `${ayAdi(ay)} öncelikleri`, briefKutusu(s, ay, d))}
    ${bolum(++no, 'Müşteri tarafı', html`<div class="satirlar">${K.map((k, n) => satir({ no: `${no}.${n + 1}`, ic: html`<span class="yazi-kol"><b>${k.ad}</b><small>${k.rol === 'onay' ? 'Onaylayan' : 'İzleyen'}</small></span>`, deger: k.sonGiris ? html`<b>${yakin(k.sonGiris, s.bugun)}</b><small>${k.gun} farklı gün</small>` : 'hiç girmedi' }))}</div>`)}`);
}
