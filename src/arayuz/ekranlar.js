// Ekranlar. Hepsi durum -> HTML; olaylar uygulama.js'te.
import { html, ham, bellek, AYLAR, GUNLER, ayAdi, ayKay, tarih, kisaTarih, haftaGunu, yakin, gunFarki, saat, DURUM, TIP, durumEt } from './yardimci.js';
import { kucuk, sahne, telefonda } from './onizleme.js';
import { baglantiCoz } from '../baglanti.js';
import { toplantiGunu, gunEkle, donusSonu, revizyonSonu, isGunuMu, DUZEN } from '../dongu.js';
import { kararlari, yanitBekleyen, acilmayanlar, gundem, paketler, isareti, kilitli, notlari, revizyonHazir, gunu, isSirala, sadeAd, sorumluMu } from '../cekirdek.js';

/* ---- ortak parçalar: teklif-os düzeni. Solda açılır bölümlü panel, sağda etiketli önizleme alanı ---- */
export const kapali = new Set();
/** Her iç sayfanın başında duran geri yolu. Adres verilmezse ana sayfaya döner. */
export const geri = (s, ad = 'Ana sayfa', ...yol) => html`<a class="geri" href="${git(s, ...(yol.length ? yol : ['simdi']))}"><span aria-hidden="true">←</span> ${ad}</a>`;
export const sayfa = (baslik, sag, icerik, ek = '', ust = '') => html`<article class="sayfa ${ek}"><header class="sayfa-ust"><div class="ust-ad">${ust}<h1>${baslik}</h1></div><div class="sayfa-sag">${sag}</div></header>${icerik}</article>`;
export const bolum = (no, baslik, icerik, ozet = '') => html`<details class="bolum" data-b="${baslik}" ${kapali.has(baslik) ? '' : 'open'}><summary><h2>${baslik}</h2>${ozet === '' ? '' : html`<span class="ozet">${ozet}</span>`}</summary><div class="govde">${icerik}</div></details>`;
const panel = (s, baslik, rozet, arac, icerik, ust = geri(s)) => html`<article class="sayfa panel"><header class="panel-ust">${ust}<div class="panel-ad"><h1>${baslik}</h1>${rozet ? html`<span class="rozetcik">${rozet}</span>` : ''}</div>${arac}</header>${icerik}</article>`;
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
/** Müşteriye boş sekme gösterilmez. */
export const bosBolum = (s, k) => { const dosya = s.teslimler.filter(t => !t.icerik); return k === 'strateji' ? !s.bulusmalar.length && !dosya.some(t => t.bolum === 'Strateji' || t.bolum === 'Sunum') : k === 'dosyalar' ? !dosya.length && !s.donemler.some(d => d.klasor) : k === 'raporlar' ? !s.raporlar.length : false; };
/** Ayın paketi, döngüdeki yeriyle birlikte. Gündemden düşmüş eski ay da bulunur. */
export const paketGunu = (s, ay) => gundem(s, s.bugun).find(p => p.ay === ay) || paketler(s, s.bugun).find(p => p.ay === ay);
export const bekleyenler = s => sirala(s.icerikler.filter(i => i.durum === 'onayda'));
/** Ayın müşterideki içerikleri ve bunlardan henüz bakılmayanlar. */
export const paketIci = (s, ay) => bekleyenler(s).filter(i => i.ay === ay);
export const bakilmayan = (s, ay) => paketIci(s, ay).filter(i => !isareti(i));
/** Sekmedeki sayı: müşteride onayını bekleyen, ekipte revizyonu süren ay. */
export const siradaPaket = s => gundem(s, s.bugun).filter(p => p.hal === (s.ekip ? 'revizyon' : 'onay')).length;
const kararEt = (s, i) => { const k = !s.ekip && s.ben.rol !== 'izle' && isareti(i); return k ? html`<span class="durum d-onayli">${k.tur === 'onay' ? 'Onayladınız' : 'Değişiklik istediniz'}</span>` : !s.ekip && s.ben.rol !== 'izle' && notlari(i).length ? html`<span class="durum d-onayda">Not var, karar bekliyor</span>` : durumEt(i.durum); };
/** Paketteki notlar, yazanların adıyla. Tek kişinin tek notunda ad tekrarlanmaz. */
const notOzeti = (s, i) => [...notlari(i).map(n => `${n.kim}: ${n.metin}`), ...acikIsaret(s, i, surumler(s, i).son).map(o => `Görselde: ${o.metin}`)].join('\n');
/** Sorumlu alanında önerilen adlar: oturumdaki kişi ve daha önce yazılanlar. */
export function ekipAdlari(s) { const A = new Map(); for (const x of [s.ben.ad, ...(s.icerikler || []).map(i => i.sorumlu), ...(s.markalar || []).flatMap(m => m.ozet.sorumlular)]) if (x && !A.has(sadeAd(x))) A.set(sadeAd(x), x); return [...A.values()]; }
/** Uzun listede ilk beş satır görünür; gerisi bir dokunuş uzakta. */
const kirp = (l, n = 5) => l.length <= n + 1 ? l : html`${l.slice(0, n)}<details class="devami"><summary>${l.length - n} tane daha</summary>${l.slice(n)}</details>`;
/** Müşterinin son karardan beri görsele koyduğu, henüz revizyon isteğine dönmemiş işaretler. */
export const acikIsaret = (s, i, v) => s.olaylar.filter(o => o.icerik === i.id && o.nokta && o.surum === v && o.rol === 'musteri' && o.zaman > (i.karar || ''));
const git = (s, ...p) => '#' + (s.ekip ? [s.marka.id, ...p] : p).join('.');

const icerikSatiri = (s, i, deger, ekran = 'icerik', alinti = '') => {
  const v = surumler(s, i), n = v.al(v.son).length;
  return satir({ git: git(s, ekran, i.id), sinif: 'icerik-satir', deger: deger ?? kararEt(s, i),
    ic: html`${kucuk(v.kapak)}<span class="yazi-kol"><b>${i.baslik}</b><small>${TIP[i.tip]}${n > 1 ? ` · ${n} görsel` : ''}${i.tarih ? ` · ${kisaTarih(i.tarih)}${i.saat ? ' ' + i.saat : ''}` : ' · tarih yok'}${v.son > 1 ? ` · v${v.son}` : ''}</small>${alinti ? html`<span class="alinti">${alinti}</span>` : ''}</span>` });
};

const levha = (s, i, ekran = 'icerik', alt) => { const v = surumler(s, i), k = v.al(v.son).length, tur = k > 1 ? `1/${k}` : ['reel', 'story'].includes(i.tip) ? TIP[i.tip] : '';
  return html`<a class="levha" href="${git(s, ekran, i.id)}"><span class="levha-g">${kucuk(v.kapak)}${tur ? html`<em>${tur}</em>` : ''}</span><b class="levha-is">${i.baslik}</b><span class="levha-alt">${alt ?? html`${kararEt(s, i)}<span>${i.tarih ? kisaTarih(i.tarih) : 'tarih yok'}</span>`}</span></a>`; };
const levhalar = (s, l, yok, ekran, alt) => { const D = L => html`<div class="levhalar">${L.map(i => levha(s, i, ekran, alt?.(i)))}</div>`; return !l.length ? html`<p class="kuyu-bos">${yok}</p>` : l.length <= 12 ? D(l) : html`${D(l.slice(0, 12))}<details class="devami"><summary>${l.length - 12} tane daha</summary>${D(l.slice(12))}</details>`; };
/** Kuyuda başlıklı küme: işler türüne göre, eylemi başlığın yanında. */
const kume = (ad, icerik, eylem = '') => html`<div class="kume"><div class="levha-ad"><h2>${ad}</h2>${eylem}</div>${icerik}</div>`;

/* ---- Paket: ayın nerede olduğu, tek cümleyle. Ana sayfa, ay ekranı ve ekip panosu aynı sözü kullanır ---- */
/** “4 Ocak Pazartesi”: son günler hep gün adıyla yazılır. */
const HAFTA = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const gunAdi = t => t ? `${+t.slice(8)} ${AYLAR[+t.slice(5, 7) - 1]} ${HAFTA[haftaGunu(t)]}` : '';
const kacGun = (p, bugun) => p.gun ? `${p.gun} gündür` : bugun;
export function paketHali(p, { ekip, izle, bugun }) {
  const g = p.d || {}, t = g.t, bugunSon = g.son === bugun, sonGun = g.son && gunAdi(g.son), kacinci = p.kullanilan ? `${p.kullanilan}. revizyon` : 'Revizyon', yayin = p.siradaki && yakin(p.siradaki, bugun), S = {
    not: ['taslak', ekip ? 'Not istenecek' : 'Notlarınız', [ekip ? (g.kalan > 0 ? `${sonGun} günü isteyin` : 'bugün isteyin') : `${gunAdi(t?.kilit)} gününe kadar iletin`, t && `teslim ${kisaTarih(t.teslim)}`]],
    kilit: [ekip ? 'taslak' : 'onayda', ekip ? 'Not bekleniyor' : 'Notlarınız', [ekip ? `${sonGun} günü kapanıyor` : `bu ay için istekleriniz varsa ${sonGun} gününe kadar yazın`]],
    hazirlik: ['taslak', 'Hazırlanıyor', [ekip ? g.notsuz && 'not istenmedi' : g.notVar && 'notlarınız bizde', ekip && p.taslak && `${p.taslak} taslak`, t ? ekip ? (g.gecikti ? `teslim ${-g.kalan} gün geçti` : g.son === t.teslim ? `teslim ${gunAdi(t.teslim)}` : `iç bitiş ${kisaTarih(t.ic)}, teslim ${kisaTarih(t.teslim)}`) : t.teslim >= bugun ? `${gunAdi(t.teslim)} günü onayınıza gelecek` : '' : '']],
    onay: ['onayda', ekip ? 'Müşteride' : izle ? 'Onayda' : 'Onayınızda', [ekip ? (g.gecikti ? `dönüş ${-g.kalan} gün geçti` : bugunSon ? 'dönüş için son gün bugün' : `dönüş ${sonGun}`) : g.gecikti ? 'yayın takvimi için dönüşünüzü bekliyoruz' : bugunSon ? 'bugün son gün' : sonGun && `${sonGun} gününe kadar`, p.bakilan ? `${p.bakilan}/${p.onayda} içeriğe bakıldı` : `${p.onayda} içerik`, !ekip && p.ilkYayin >= bugun && `ilk yayın ${kisaTarih(p.ilkYayin)}`, p.son && `son bakan ${p.son.kim}, ${yakin(gunu(p.son.zaman), bugun)}`]],
    revizyon: ['revizyon', 'Revizyonda', [ekip ? kacinci : g.gecikti ? `${kacinci} üzerinde çalışıyoruz` : `${sonGun} günü onayınıza dönecek`, ekip && (g.gecikti ? `${-g.kalan} gün geçti` : `son gün ${sonGun}`), ekip && `${p.hazir}/${p.revizyon} hazır`]],
    onayli: ['onayli', 'Onaylandı', [p.bas && `onay ${yakin(gunu(p.bas), bugun)} geldi`, yayin && `ilk yayın ${yayin}`]],
    yayin: ['yayinda', 'Yayında', [`${p.yayinda}/${p.acik} yayımlandı`, yayin && `sıradaki ${yayin}`]],
    tamam: ['yayinda', 'Tamamlandı', [`${p.yayinda} içerik yayımlandı`]] }[p.hal === 'hazirlik' && ['not', 'kilit'].includes(g.adim) ? g.adim : p.hal];
  return { sinif: S[0], ad: S[1], gec: ekip && g.gecikti, soz: [...S[2], ekip && p.iz && ['onay', 'hazirlik'].includes(p.hal) && `${yakin(gunu(p.iz.zaman), bugun)} yazıldı${p.iz.kim ? ', ' + p.iz.kim : ''}`, ekip && p.tarihsiz && `${p.tarihsiz} içerik yayın günü bekliyor`, ekip && p.geciken && `${p.geciken} yayın işaretlenmedi`, ekip && p.taslak && p.hal !== 'hazirlik' && `${p.taslak} taslak gönderilmedi`].filter(Boolean).join(' · '), oran: p.hal === 'onay' && p.bakilan ? p.bakilan / p.onayda : p.hal === 'yayin' ? p.yayinda / p.acik : p.hal === 'revizyon' && ekip ? p.hazir / p.revizyon : null };
}
/** Sözün ilk parçası okunur, kalanı altında küçük durur. */
const sozu = (soz, ek = '') => { const [a, ...b] = String(soz || '').split(' · '); return html`<span class="gundem-soz"><b>${a}</b>${b.length ? html`<small>${b.join(' · ')}</small>` : ''}${ek}</span>`; };
/** İkincil eylemler tek düğmenin altında. */
const menu = (ad, L) => html`<details class="menu"><summary class="dugme">${ad}</summary><div>${L}</div></details>`;
/** Ayın dört adımı, tarihleriyle: notlar → hazırlık → onay → yayın. Teslim günü yazılmamış markada çizilmez. */
const ADIM = { not: 'Notlar', hazirlik: 'Hazırlık', onay: 'Onay', yayin: 'Yayın' };
const adimlar = (p, oran) => !p.d?.t ? '' : html`<ol class="adim-yol" aria-label="Ayın adımları" ${oran ? ham(`style="--o:${Math.round(100 * oran)}%"`) : ''}>${p.d.adimlar.map(a => html`<li class="${a.hal}" ${a.hal === 'simdi' ? ham('aria-current="step"') : ''}><b>${p.hal === 'revizyon' && a.k === 'onay' ? 'Revizyon' : ADIM[a.k]}</b><small>${a.tarih ? kisaTarih(a.tarih) : ''}</small></li>`)}</ol>`;
const halRozeti = h => html`<span class="durum d-${h.sinif}">${h.ad}</span>`;
/** Müşterinin pakette kaldığı yer. */
const paketeGir = (s, p) => { const k = bakilmayan(s, p.ay); return html`<a class="dugme ana" href="${git(s, 'karar', k.length ? k[0].id : p.ay)}">${!k.length ? (p.degisiklik ? 'Paketi gönder' : 'Ayı onayla') : p.bakilan ? 'Devam et' : 'İncele'}</a>`; };
const paketEylemi = (s, p, ayda) => {
  if (!s.ekip && ['not', 'kilit'].includes(p.d?.adim) && s.marka.muhatap) return html`<span class="gundem-kime">${muhatap(s.marka)}</span>`;
  if (!s.ekip) return p.hal === 'onay' && s.ben.rol !== 'izle' ? paketeGir(s, p) : '';
  const d = (is, ad, ana) => html`<button class="dugme ${ana ? 'ana' : ''}" data-is="${is}" data-id="${s.marka.id}" data-ay="${p.ay}">${ad}</button>`, ac = ad => html`<a class="dugme" href="${git(s, 'icerik', p.ay)}">${ad}</a>`;
  if (p.d?.adim === 'not' && p.d.kalan <= 0) return d('notIste', 'Not iste', true); if (p.d?.adim === 'kilit') return d('notIste', 'Hatırlat');
  if (!ayda && p.tarihsiz) return d('diz', 'Yayınları diz');
  if (!ayda) return p.hal === 'onay' ? d('hatirlat', 'Hatırlat') : p.geciken ? d('yayinlaToplu', 'Yayımlananları işaretle') : p.hal === 'revizyon' ? ac('Revizyonu aç') : p.hal === 'hazirlik' ? ac('Planı aç') : '';
  return html`${p.hal === 'onay' ? html`${d('hatirlat', 'Hatırlat')}${d('paketKarar', 'Kararı kaydet')}` : ''}${p.geciken ? d('yayinlaToplu', 'Yayımlananları işaretle') : ''}${p.hal === 'hazirlik' && p.toplam && p.ay <= s.bugun.slice(0, 7) ? html`<button class="dugme" data-is="yayinlaToplu" data-v="disari" data-ay="${p.ay}">Zaten yayımlandı</button>` : ''}${p.hal !== 'onay' && !p.yayinda && s.donemler.find(x => x.ay === p.ay)?.sonKarar ? d('paketGeri', 'Müşteriye geri aç') : ''}${p.revizyon || p.taslak ? d('gonderToplu', p.revizyon ? `Revizyonu gönder (${p.revizyon})` : `Onaya gönder (${p.taslak})`, p.hal !== 'onay') : ''}`;
};
/** Ana sayfadaki gündem: ay başına tek satır. Tekil içerik burada konuşulmaz. */
function gundemBolumu(s) {
  const L = gundem(s, s.bugun).slice(0, 5), once = ayKay(s.bugun.slice(0, 7), -1), bul = s.bulusmalar.filter(x => x.tarih >= s.bugun).sort((a, c) => a.tarih.localeCompare(c.tarih)).slice(0, 2), rapor = [...s.raporlar].filter(x => !s.ekip || x.ay >= once).sort((a, c) => c.ay.localeCompare(a.ay))[0], K = s.ekip ? s.baglantilar : [];
  const satirla = (ay, adres, h, eylem, yol = '') => html`<li class="${h.gec ? 'gec' : ''}"><a class="gundem-ay" href="${adres}">${ayAdi(ay)}</a>${halRozeti(h)}${sozu(h.soz, h.oran != null && !(yol && h.ad !== 'Yayında') ? html`<i class="gundem-cizgi" aria-hidden="true"><u style="width:${Math.round(100 * h.oran)}%"></u></i>` : '')}<span class="gundem-eylem">${eylem}</span>${yol}</li>`;
  const taslakR = s.ekip && rapor && rapor.durum !== 'yayinda';
  return html`<section class="gundem"><h2 class="ev-serit">Gündem</h2>${L.length || rapor || bul.length ? html`<ul>${L.map(p => satirla(p.ay, git(s, 'icerik', p.ay), paketHali(p, { ekip: s.ekip, izle: s.ben.rol === 'izle', bugun: s.bugun }), paketEylemi(s, p), adimlar(p)))}
    ${rapor ? satirla(rapor.ay, git(s, 'raporlar', rapor.id), { sinif: taslakR ? 'taslak' : 'yayinda', ad: taslakR ? 'Rapor taslak' : 'Rapor hazır', soz: taslakR ? 'yayımlanmadan önce kontrol bekliyor' : rapor.slaytlar?.find(x => x.id === 'ozet')?.cumleler?.map(c => c.oz || c.metin)[0] || 'aylık sosyal medya raporu' }, html`<a class="dugme" href="${git(s, 'raporlar', rapor.id)}">Raporu aç</a>`) : ''}
    ${bul.map(x => html`<li><a class="gundem-ay" href="${git(s, x.tur === 'cekim' ? 'takvim' : 'strateji')}">${BULUSMA_ADI[x.tur]}</a><span class="durum">${yakin(x.tarih, s.bugun)}</span><span class="gundem-soz">${x.ad} · ${gunAdi(x.tarih)}${x.saat ? ', ' + x.saat : ''}</span></li>`)}</ul>` : html`<p class="gundem-bos">${s.ekip ? html`Açık iş yok. <a href="${git(s, 'icerik')}">İçerik ekleyin</a>` : 'Şu an açık bir iş yok. Yeni ay hazırlanmaya başladığında burada göreceksiniz.'}</p>`}
    ${K.length ? html`<p class="gundem-alt">${K.map(k => `${k.ad} ${k.sonGiris ? `${yakin(k.sonGiris, s.bugun)} girdi` : 'hiç girmedi'}`).join(' · ')}</p>` : ''}</section>`;
}

/* ---- 00 Ana sayfa: Notion'daki "Social Media HUB" girişinin düzeni. Kapak, logo, başlık; solda üç büyük kart, sağda düğmeler, en altta harita ---- */
const gorseli = t => t.kapak || t.onKapak || baglantiCoz(t.url)?.kucuk;
function anaEkran(s, arac = '') {
  const m = s.marka, e = s.ekip, F = b => s.teslimler.filter(t => !t.icerik && dosyaBolumu(t) === b).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma));
  const G = sirala(s.icerikler).reverse().map(i => surumler(s, i).kapak).filter(t => t && gorseli(t)), aylar = [...new Set([...s.icerikler.map(i => i.ay), ...s.donemler.filter(d => d.klasor).map(d => d.ay)])].sort().reverse(), son = aylar.includes(s.ay) ? s.ay : aylar[0];
  const kart = (ad, adres, alti, g) => html`<a class="ev-kart" href="${adres}"><span class="ev-kart-g">${g ? kucuk(g) : ''}</span><b>${ad}</b><small>${alti}</small></a>`;
  const arsiv = (yol, n) => { const b = ARSIV[yol], l = F(b[0]); return l.length || e ? kart(b[1], git(s, 'dosyalar', yol), l.length ? `${l.length} dosya` : 'Henüz boş', l.find(gorseli) || (l.length ? G[n] : null)) : ''; };
  const dugme = (ad, adres, sag = '', bosMu) => bosMu && !e ? '' : html`<a class="ev-dugme ${bosMu ? 'bos' : ''}" href="${adres}"><b>${ad}</b><small>${sag}</small></a>`;
  const dosya = t => html`<button class="ev-dugme" data-is="dosyaAc" data-id="${t.id}"><b>${t.baslik || baglantiCoz(t.url)?.ad}</b><small>${baglantiCoz(t.url)?.ad || ''}</small></button>`;
  const rapor = [...s.raporlar].sort((a, c) => c.ay.localeCompare(a.ay)), str = stratejiYolu(s);
  return html`<article class="ev"><div class="ev-kapak ${m.kapak || G.length ? '' : 'duz'}" aria-hidden="true">${m.kapak ? kucuk({ url: m.kapak }) : G.slice(0, 7).map(t => kucuk(t))}</div>
    <div class="ev-ic"><span class="ev-logo" aria-hidden="true">${m.logo ? kucuk({ url: m.logo }) : m.profilFoto ? html`<span class="kucuk"><img src="${m.profilFoto}" alt=""></span>` : m.ad.slice(0, 1).toLocaleUpperCase('tr')}</span>
    <header class="ev-bas"><h1>${m.ad} - Social Media HUB</h1>${arac}</header>
    ${gundemBolumu(s)}
    <div class="ev-iki"><section><h2 class="ev-serit">Aylık İçerik</h2><div class="ev-kartlar">${kart('Aylık İçerik Planları', git(s, 'icerik', ...(son ? [son] : [])), son ? ayAdi(son) : 'Henüz boş', G[0])}${arsiv('cekim', 1)}${arsiv('materyal', 2)}</div>
      ${aylar.length > 1 ? html`<nav class="ev-aylar" aria-label="Aylar">${aylar.slice(0, 6).map(a => html`<a href="${git(s, 'icerik', a)}">${ayAdi(a)}</a>`)}</nav>` : ''}</section>
    ${s.ekip || str.length || rapor.length ? html`<section><h2 class="ev-serit">Strateji ve Raporlar</h2><nav class="ev-dugmeler" aria-label="Strateji ve raporlar">${dugme('Strateji', git(s, 'strateji'), str[0] ? kisaTarih(str[0].olusturma) : '', !str.length)}${str.filter(t => t.url).slice(0, 3).map(dosya)}${dugme('Raporlar', git(s, 'raporlar'), rapor[0] ? ayAdi(rapor[0].ay) : '', !rapor.length)}</nav></section>` : ''}</div>
    ${nasil(s)}</div></article>`;
}

export const simdi = s => anaEkran(s);

const GUN_UZUN = g => [...g].sort().map(n => HAFTA[n]).join(', ');
/** Markanın yayın günleri; yazılmamışsa salı, perşembe. */
export const yayinDuzeni = m => ({ gunler: (m.yayinGun?.length ? m.yayinGun : [1, 3]).map(Number), saat: m.yayinSaat || '16:30' });
/** Birlikte çalışmanın kuralları, markanın kendi ayarlarından. Kural sorun çıkınca değil, baştan görünür. */
function nasil(s) {
  const m = s.marka, y = yayinDuzeni(m), hak = m.revizyonHakki ?? 2, gun = +m.donusGun || DUZEN.donus, tg = +m.teslimGunu;
  const L = [['Notlar', `Paketten iki hafta önce ayın notlarını sorarız. ${DUZEN.bekle + DUZEN.ek} iş günü içinde yazdıklarınız o aya girer; sonrakiler bir sonraki aya yazılır.`], ['Hazırlık', tg ? `Paket her ayın ${tg}. günü onayınıza gelir. Tarih değişirse burada yeni günü görürsünüz.` : 'Paket hazır olunca onayınıza gelir.'],
    ['Onay', `${gun} iş günü içinde hepsine bakıp paketi bir kez gönderirsiniz. Değişiklikler ${DUZEN.revizyon} iş gününde döner; ayda ${hak} revizyon paketi vardır.`], ['Yayın', `${GUN_UZUN(y.gunler)}, saat ${y.saat.replace(':', '.')}. Yalnız onayladığınız içerik yayımlanır; dönüş gecikirse yayın günü kayar.`]];
  return html`<details class="ev-nasil" ${!s.ekip && !s.icerikler.some(i => i.karar) ? ham('open') : ''}><summary>Nasıl çalışıyoruz</summary><ol>${L.map(([ad, t]) => html`<li><b>${ad}</b><p>${t}</p></li>`)}</ol>
    <p class="ev-nasil-alt">${m.muhatap ? html`<span>Muhatabınız ${muhatap(m)}</span>` : ''}<button class="yazi" data-is="takvimLinki">Takvimime ekle</button></p></details>`;
}
/** “Ece, ece@…” ya da “Ece, 0532…”: ad düz yazı, adres tıklanır. */
export const muhatap = m => { const [ad, ...x] = String(m.muhatap || '').split(',').map(t => t.trim()), v = x.join(' '), tel = v.replace(/[^\d+]/g, ''); return html`<b>${ad}</b>${/@/.test(v) ? html` <a href="mailto:${v}">${v}</a>` : tel.length > 9 ? html` <a href="https://wa.me/${tel.replace(/^\+/, '').replace(/^0(?=5)/, '90')}" target="_blank" rel="noopener">WhatsApp</a>` : ''}`; };

/* ---- Karar: müşteri paketin içeriklerine tek tek bakar, hepsi bitince paketi bir kez gönderir ---- */
export function karar(s, id) {
  const i = id && s.icerikler.find(x => x.id === id), ayMi = /^\d{4}-\d\d$/.test(id || ''), ilk = gundem(s, s.bugun).find(p => p.hal === 'onay');
  if (i) return detay(s, i, i.durum === 'onayda' ? paketIci(s, i.ay) : null);
  const p = ayMi ? paketGunu(s, id) : ilk;
  if (id && !ayMi) return html`<div class="karsila sakin"><div><p class="buyuk">Bu içerik artık burada değil</p><p>Geri çekilmiş ya da silinmiş olabilir.</p><a class="dugme ana iri" href="${ilk ? git(s, 'karar', ilk.ay) : git(s, 'simdi')}">${ilk ? `${ayAdi(ilk.ay)} paketine dön` : 'Ana sayfaya dön'}</a></div></div>`;
  if (!p || p.hal !== 'onay') { const h = p && paketHali(p, { bugun: s.bugun }); return html`<div class="karsila sakin"><div>${s.gonderildi && s.gonderildi === p?.ay ? html`<svg class="tamam" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32"/><path d="M20 33l8.5 8.5L45 24" pathLength="1"/></svg>` : ''}<p class="buyuk">${s.gonderildi && s.gonderildi === p?.ay ? (p.hal === 'revizyon' ? 'Paket bize ulaştı. Teşekkürler.' : `${ayAdi(p.ay)} yayın için onaylandı. Teşekkürler.`) : p ? `${ayAdi(p.ay)}: ${h.ad}` : 'Sizi bekleyen paket yok'}</p><p>${p?.hal === 'revizyon' ? `Notlarınızın hepsini birlikte çalışıyoruz. ${p.d?.son && !p.d.gecikti ? `Paket ${gunAdi(p.d.son)} günü yeniden onayınıza gelecek.` : 'Bitince paket yeniden onayınıza gelecek.'}` : p?.siradaki ? `İlk yayın ${gunAdi(p.siradaki)}. Yayın takvimine göre paylaşılacak.` : p ? 'Bütün içerikler onaylı. Yayın takvimine göre paylaşılacak.' : ''}</p><a class="dugme ana iri" href="${git(s, 'simdi')}">Ana sayfaya dön</a>${p ? html`<p><button class="yazi" data-is="takvimLinki">Takvimime ekle</button></p>` : ''}</div></div>`; }
  return paketOzeti(s, p);
}
function paketOzeti(s, p) {
  const L = paketIci(s, p.ay), kalan = bakilmayan(s, p.ay), D = L.filter(i => isareti(i)?.tur === 'revizyon'), O = L.filter(i => isareti(i)?.tur === 'onay'), hak = s.marka.revizyonHakki, izle = s.ben.rol === 'izle' || s.ekip;
  const grup = (ad, l, deger) => l.length ? html`<section><h2>${ad} <small>${l.length}</small></h2>${l.map(i => icerikSatiri(s, i, deger, 'karar', notOzeti(s, i)))}</section>` : '';
  const yayina = !kalan.length && !D.length, soz = yayina ? `${L.length} içerik bu hâliyle yayına girecek.` : hak && p.kullanilan >= hak ? `Bu ay için ${hak} revizyon paketi kullanıldı. Notlarınız yine iletilir; nasıl ilerleyeceğimizi birlikte konuşuruz.` : `Bütün değişiklikleri tek seferde çalışacağız. Bu, ${hak > 1 ? `${hak} revizyon hakkınızdan ${['birincisi', 'ikincisi', 'üçüncüsü'][p.kullanilan] || 'sonuncusu'}` : `bu ayın ${p.kullanilan + 1}. revizyonu`}.`;
  return html`<div class="paket"><header>${geri(s)}<h1>${ayAdi(p.ay)} paketi</h1><p>${kalan.length ? (kalan.length === L.length ? `${L.length} içerik. Her birini onaylayın ya da değişiklik notu bırakın; hepsi bitince paketi bir kez gönderirsiniz.${p.d?.son && !p.d.gecikti ? ` Son gün ${gunAdi(p.d.son)}.` : ''}` : `${L.length} içeriğin ${L.length - kalan.length} tanesine baktınız. ${p.son ? `En son ${p.son.kim} baktı, ${saat(p.son.zaman)}. ` : ''}Siz ya da ekibinizden biri buradan devam edebilir.`) : yayina ? 'Hepsini onayladınız, değişiklik isteğiniz yok. Yayına girecek içerikler aşağıda; ayı tek seferde onaylayın.' : 'Hepsine baktınız. Göndermeden önce değişiklik isteklerinizi son bir kez gözden geçirin.'}</p></header>
    ${grup('Bakmadıklarınız', kalan, 'Bak')}${grup('Değişiklik istedikleriniz', D, 'Değiştir')}${O.length ? html`<section><h2>Onayladıklarınız <small>${O.length}</small></h2><p class="soluk onayli-soz">Bu hâliyle yayına girecek.${s.marka.muhatap ? html` Bir şey değişecekse: ${muhatap(s.marka)}` : ''}</p><div class="levhalar onayli-dizi">${O.map(i => levha(s, i, 'karar', html`<span>${i.tarih ? `${kisaTarih(i.tarih)}${i.saat ? ' ' + i.saat : ''}` : 'tarih yok'}</span><span class="onay-im">✓ ${isareti(i).adina || isareti(i).kim || 'Onaylandı'}</span>`))}</div></section>` : ''}
    ${izle ? '' : html`<footer class="karar-bar">${kalan.length ? html`<a class="dugme ana" href="${git(s, 'karar', kalan[0].id)}">${kalan.length === L.length ? 'İncelemeye başla' : `Kalan ${kalan.length} içeriğe bak`}</a>` : html`<p>${soz}</p><button class="dugme ana" data-is="paketGonder" data-ay="${p.ay}">${yayina ? 'Ayı yayın için onayla' : 'Paketi gönder'}</button>`}</footer>`}</div>`;
}

const OLAY = { yapildi: 'değişikliği yapıldı saydı', duzeltme: 'küçük bir yazım düzeltmesi yaptı',  geriAl: 'kararını geri aldı', gonderim: 'onaya gönderdi', surum: 'yeni sürüm ekledi', durum: 'durumu değiştirdi', yenidenOnay: 'yeniden onaya aldı', cozuldu: 'notu yanıtlandı saydı', onay: 'onayladı', revizyon: 'revizyon istedi', yorum: '' };
/** Görsel üstündeki işaretler, sürüm içinde sırayla numaralı. */
const isaretler = (olay, v) => olay.filter(o => o.nokta && o.surum === v).map((o, k) => ({ ...o, no: k + 1 }));
export function detay(s, i, sira) {
  const v = surumler(s, i), secili = Math.min(s.surum || v.son, v.son), liste = v.al(secili), n = sira ? sira.findIndex(x => x.id === i.id) : -1;
  const kilit = !s.ekip && s.ben.rol !== 'izle' && kilitli(i), kararli = s.ben.rol !== 'izle' && i.durum === 'onayda' && !kilit, isr = isareti(i), eski = secili < v.son;
  const olay = s.olaylar.filter(o => o.icerik === i.id).sort((a, b) => a.zaman.localeCompare(b.zaman));
  const M = s.ekip && s.duzen !== false, isaret = isaretler(olay, secili), revIste = !s.ekip && kararli && !eski && isr?.tur !== 'revizyon' && acikIsaret(s, i, v.son).length, notlu = !s.ekip && kararli && (acikIsaret(s, i, v.son).length || notlari(i).length), iste = notlu && isr?.tur !== 'revizyon';
  const istenen = i.durum !== 'yayinda' ? olay.filter(o => o.tur === 'revizyon' && o.metin && (o.surum < v.son || i.durum === 'onayda' && o.zaman < i.gonderim)).pop() : null, yanit = istenen && olay.filter(o => o.rol === 'ekip' && o.tur === 'yorum' && !o.ic && o.zaman > istenen.zaman).pop();
  let no = 0; const benimNot = (!s.ekip && notlari(i).find(n => n.benim)?.metin) || '';
  return html`<div class="iki detay ${M ? 'ekipli' : ''}"><aside class="sayfa panel">
      <header class="panel-ust"><div class="panel-ad"><h1>${i.baslik}</h1>${kararEt(s, i)}</div><p class="soluk">${TIP[i.tip]}</p>
      ${M ? html`<div class="ekip-eylem"><button class="dugme" data-is="icerikDuzenle" data-id="${i.id}">Düzenle</button>
        ${i.durum === 'revizyon' ? html`<button class="dugme ana" data-is="teslimEkle" data-id="${i.id}" data-yeni="1">+ Yeni sürüm (v${v.son + 1})</button>` : ''}
        ${i.durum === 'onayda' ? html`<button class="dugme" data-is="onayKaydet" data-id="${i.id}">Kararı kaydet</button><button class="dugme" data-is="durum" data-id="${i.id}" data-v="taslak">Geri çek</button>` : ''}
        ${i.durum === 'onayli' ? html`<button class="dugme ana" data-is="yayinla" data-id="${i.id}">Yayımlandı</button>` : ''}
        ${i.durum === 'yayinda' ? html`<button class="dugme" data-is="durum" data-id="${i.id}" data-v="onayda">Yeniden onaya al</button>` : ''}</div>${i.durum === 'taslak' || i.durum === 'revizyon' ? html`<p class="soluk paket-notu">${i.durum === 'revizyon' ? 'Yeni sürüm müşteriye revizyon paketiyle birlikte gider.' : 'Müşteriye ayın paketiyle birlikte gider.'} <a href="${git(s, 'icerik', i.ay)}">${ayAdi(i.ay)} paketi</a></p>` : isr ? html`<p class="soluk paket-notu">${isr.adina || isr.kim} ${isr.tur === 'onay' ? 'onay işaretledi' : 'değişiklik istedi'}. Paket gönderilince kesinleşir.</p>` : ''}` : ''}</header>
      ${istenen ? html`<div class="istenen"><p><b>${s.ekip ? 'İstenen' : 'İstediğiniz'}</b>${istenen.metin}</p>${yanit ? html`<p><b>${s.ekip ? 'Yanıtımız' : 'Yaptığımız'}</b>${yanit.metin}</p>` : ''}${istenen.surum >= v.son ? '' : secili === v.son ? html`<button class="yazi" data-is="surum" data-v="${istenen.surum}">Önceki hâlini göster (v${istenen.surum})</button>` : html`<button class="yazi" data-is="surum" data-v="${v.son}">Yeni hâline dön (v${v.son})</button>`}</div>` : ''}
      ${bolum(++no, 'Metin', html`<div class="metin">${i.metin ? html`<p>${i.metin}</p><button class="yazi" data-is="kopyalaMetin" data-k="metin">Metni kopyala</button>` : html`<p class="soluk">Metin henüz eklenmedi.</p>`}
        ${i.metin2 ? html`<h3>İngilizce</h3><p lang="en">${i.metin2}</p><button class="yazi" data-is="kopyalaMetin" data-k="metin2">İngilizce metni kopyala</button>` : ''}
        ${i.kredi ? html`<h3>Krediler</h3><p>${i.kredi}</p>` : ''}</div>`)}
      ${bolum(++no, 'Yayın', html`<dl class="bilgi"><div><dt>Tarih</dt><dd>${i.tarih ? `${tarih(i.tarih)}${i.saat ? ', ' + i.saat : ''}` : 'Belli değil'}</dd></div>
        ${(i.platform || []).length ? html`<div><dt>Hesaplar</dt><dd>${i.platform.join(', ')}</dd></div>` : ''}
        ${s.ekip && i.sorumlu ? html`<div><dt>Sorumlu</dt><dd>${i.sorumlu}</dd></div>` : ''}
        ${i.yayinUrl ? html`<div><dt>Yayında</dt><dd><a href="${i.yayinUrl}" target="_blank" rel="noopener">Gönderiyi aç</a></dd></div>` : ''}</dl>`)}
      ${s.ekip && i.icNot ? bolum(++no, 'İç not', html`<p class="oku">${i.icNot}</p>`, 'müşteri görmez') : ''}
      ${olay.length || s.ekip || kararli || notlari(i).length ? bolum(++no, 'Notlar ve kararlar', html`${s.ekip && !['revizyon', 'onayda'].includes(i.durum) && yanitBekleyen(s.olaylar).some(o => o.icerik === i.id) ? html`<p class="bekler">Müşterinin notu yanıt bekliyor. <button class="yazi" data-is="cozuldu" data-id="${i.id}">Yanıtlandı say</button></p>` : ''}<div class="akis">${olay.map(o => html`<div data-olay="${o.id}" class="olay ${o.tur} ${o.ic ? 'ic' : ''}"><p><b>${o.adina || o.kim}</b> ${o.tur === 'tarih' ? `yayın tarihini ${o.metin.split('>').map(x => tarih(x) || 'belirsiz').join(' → ')} yaptı` : o.tur === 'durum' && o.metin === 'onayda' ? 'yeniden onaya aldı' : o.tur === 'durum' ? `durumu “${DURUM[o.metin] || o.metin}” yaptı` : OLAY[o.tur]}${o.surum && (o.tur === 'onay' || o.tur === 'revizyon') ? ` · v${o.surum}` : ''}${o.adina ? html`<small> (${o.kim} kaydetti)</small>` : ''}${o.ic && o.tur === 'yorum' ? html`<small> iç not</small>` : ''}<time>${saat(o.zaman)}</time></p>${o.metin && !['durum', 'surum', 'tarih'].includes(o.tur) ? html`<p class="soz">${o.nokta ? html`<button class="nokta-no" data-is="noktaGit" data-o="${o.id}" data-v="${o.surum}" aria-label="İşareti görselde göster">${isaretler(olay, o.surum).find(x => x.id === o.id).no}</button> ` : ''}${o.metin}</p>` : ''}${!s.ekip && kararli && o.nokta && o.rol === 'musteri' && o.zaman > (i.karar || '') ? html`<button class="yazi" data-is="isaretSil" data-id="${i.id}" data-not="${o.id}">İşareti kaldır</button>` : ''}</div>`)}
        ${s.ekip || kararli ? html`${notlari(i).filter(n => !n.benim).map(n => html`<div class="olay taslak-not"><p><b>${n.kim}</b> not yazdı${kararli && !s.ekip ? html` <button class="yazi" data-is="notSil" data-id="${i.id}" data-not="${n.id}">Notu kaldır</button>` : ''}<time>${saat(n.zaman)}</time></p><p class="soz">${n.metin}</p></div>`)}<form data-form="yorum" data-id="${i.id}"><label class="${s.ekip ? 'gizli' : ''}" for="yorum">${s.ekip ? 'Not yazın' : 'Notunuz'}</label><textarea id="yorum" name="metin" rows="${s.ekip ? 2 : 3}" data-ilk="${benimNot}" placeholder="${s.ekip ? 'Not yazın' : 'Yazdıkça kaydedilir'}">${bellek.getItem('hub.not.' + i.id) ?? benimNot}</textarea>${s.ekip ? '' : html`<small class="soluk" role="status" data-not-durum>${benimNot ? 'Kaydedildi. Ekibinizden linki olan herkes görür.' : ''}</small>`}${s.ekip ? html`<div><label class="kutu"><input type="checkbox" name="ic"> Müşteri görmesin</label><span class="bosluk"></span><button class="dugme">Gönder</button></div>` : ''}</form>` : ''}</div>`, olay.length || '') : ''}
      ${!s.ekip && kararli ? html`<div class="karar-bar">${eski ? html`<p>Eski sürüme bakıyorsunuz.</p><button class="dugme ana" data-is="surum" data-v="${v.son}">v${v.son} sürümüne geç</button>`
        : html`<button class="dugme ${iste ? 'ana' : ''}" data-is="revizyon" data-id="${i.id}" aria-pressed="${String(isr?.tur === 'revizyon')}">${isr?.tur === 'revizyon' ? '✓ Değişiklik istediniz' : `Değişiklik iste${revIste ? ` (${revIste} işaret)` : ''}`}</button><button class="dugme ${notlu || isr ? '' : 'ana'}" data-is="onayla" data-id="${i.id}" aria-disabled="${String(!!notlu)}" aria-pressed="${String(isr?.tur === 'onay')}">${isr?.tur === 'onay' ? '✓ Onayladınız' : 'Onayla'}</button>`}</div>` : kilit ? html`<div class="karar-bar"><p class="onay-im">✓ Onaylandı, yayına girecek</p>${(k => html`<a class="dugme" href="${git(s, 'karar', k ? k.id : i.ay)}">${k ? 'Sıradakine bak' : 'Pakete dön'}</a>`)(bakilmayan(s, i.ay)[0])}</div>` : !s.ekip && i.durum === 'revizyon' ? html`<p class="paket-notu soluk">Bu içerik revizyonda. Ayın bütün değişiklikleri birlikte tamamlanıp tek paket olarak onayınıza gelecek.</p>` : ''}
    </aside>
    <section class="kuyu detay-sol" aria-label="Önizleme">
      <div class="detay-bar">${(([ad, ...y]) => html`<a class="dugme" href="${['markalar', 'toplanti'].includes(y[0]) ? '#' + y[0] : git(s, ...y)}" aria-label="${ad}, geri dön">←<span class="geri-ad"> ${ad}</span></a>`)(sira ? [`${ayAdi(i.ay)} paketi`, 'karar', i.ay] : GELDI[s.geldi?.[0]] ? [GELDI[s.geldi[0]], ...s.geldi] : [ayAdi(i.ay), 'icerik', i.ay])}
        ${v.son > 1 ? html`<span class="parcali">${Array.from({ length: v.son }, (_, k) => html`<button data-is="surum" data-v="${k + 1}" aria-pressed="${String(k + 1 === secili)}">v${k + 1}</button>`)}</span>` : ''}
        ${v.son ? html`<span class="parcali gorunumler"><button data-is="gorunum" data-v="dosya" aria-pressed="${String(s.gorunum !== 'telefon')}">Dosya</button><button data-is="gorunum" data-v="telefon" aria-pressed="${String(s.gorunum === 'telefon')}">Akışta</button></span>` : ''}
        <span class="bosluk"></span>${n >= 0 && sira.length > 1 ? html`<span class="soluk">İçerik ${n + 1} / ${sira.length}</span><a class="dugme simge" aria-label="Önceki içerik" href="${git(s, 'karar', sira[(n - 1 + sira.length) % sira.length].id)}">←</a><a class="dugme simge" aria-label="Sonraki içerik" href="${git(s, 'karar', sira[(n + 1) % sira.length].id)}">→</a>` : ''}</div>
      ${n >= 0 && sira.length > 1 ? html`<div class="sira-cizgi" aria-hidden="true">${(B => sira.map((x, k) => html`<i class="${k === n ? 'simdi' : B.includes(x) ? '' : 'bitti'}"></i>`))(bakilmayan(s, i.ay))}</div>` : ''}
      <p class="detay-ad"><b>${i.baslik}</b><span>${[i.tarih && kisaTarih(i.tarih), TIP[i.tip]].filter(Boolean).join(' · ')}</span></p>
      ${M && !v.son ? html`<div class="kare kart"><p>Bu içeriğin görseli henüz eklenmedi.</p><button class="dugme ana" data-is="teslimEkle" data-id="${i.id}">+ Dosya linki</button></div>` : s.gorunum === 'telefon' ? telefonda(i, liste, s.marka) : sahne(liste, i.tip, isaret, s.ben.rol !== 'izle' && !eski && (kararli || s.ekip && ['onayli', 'revizyon'].includes(i.durum)))}
      ${M && v.son ? html`<div class="ekip-dosya"><button class="dugme" data-is="teslimEkle" data-id="${i.id}">+ Dosya linki</button>${i.durum !== 'revizyon' ? html`<button class="dugme" data-is="teslimEkle" data-id="${i.id}" data-yeni="1">+ Yeni sürüm (v${v.son + 1})</button>` : ''}
        ${liste.map((t, k) => html`<button class="yazi" data-is="teslimDuzenle" data-id="${t.id}">${k + 1}. dosya${t.kirik ? ' · müşteride açılmadı' : t.erisim === 'kapali' ? ' · paylaşıma kapalı' : ''}</button>`)}<button class="yazi" data-is="denetleHepsi" data-id="${i.id}">Erişimi denetle</button></div>` : ''}
    </section></div>`;
}

/** İçerik başka bir ekrandan açıldıysa geri düğmesi oraya döner. */
const GELDI = { simdi: 'Ana sayfa', takvim: 'Takvim', raporlar: 'Rapor', markalar: 'Bütün markalar', toplanti: 'Aylık toplantı' };

/* ---- 01 İçerik ---- */
export function icerik(s) {
  const ay = s.ay, l = sirala(s.icerikler.filter(i => i.ay === ay)), d = s.donemler.find(x => x.ay === ay) || {};
  const pk = paketGunu(s, ay), ph = pk && paketHali(pk, { ekip: s.ekip, izle: s.ben.rol === 'izle', bugun: s.bugun });
  const hedef = +s.marka.aylikSayi || Object.values(s.marka.aylikHedef || {}).reduce((a, n) => a + (+n || 0), 0);
  const izgara = s.kip === 'izgara', tablo = s.ekip && s.kip === 'tablo';
  const arac = html`<div class="araclar">${aySec(s, icerikAylari(s))}<span class="parcali"><button data-is="kip" data-v="liste" aria-pressed="${String(!izgara && !tablo)}">Görseller</button><button data-is="kip" data-v="izgara" aria-pressed="${String(izgara)}">Profil ızgarası</button>${s.ekip ? html`<button data-is="kip" data-v="tablo" aria-pressed="${String(tablo)}">Tablo</button>` : ''}</span></div>
    ${s.ekip ? html`<div class="araclar"><button class="dugme" data-is="icerikEkle">+ İçerik</button>${menu('Diğer', html`${s.demo ? '' : html`<button data-is="planAl">Drive’dan planı al</button>`}<button data-is="toplu">Toplu ekle</button>${l.some(i => i.durum !== 'yayinda') ? html`<button data-is="diz">Yayınları diz</button>` : ''}`)}</div>` : ''}`;
  const say = s.ekip && l.length ? [[l.length, hedef]] : [];
  const paketCubugu = pk ? html`<div class="ay-paket ${ph.gec ? 'gec' : ''}">${halRozeti(ph)}${sozu(ph.soz + (s.ekip && d.kontrol && pk.hal !== 'hazirlik' ? ` · kontrol eden ${d.kontrol.kim}` : ''))}<span class="bosluk"></span>${paketEylemi(s, pk, true)}${adimlar(pk, ph.oran)}</div>` : '';
  const notlu = s.ekip ? yanitBekleyen(s.olaylar).filter(o => l.some(i => i.id === o.icerik && !['revizyon', 'onayda'].includes(i.durum))) : [], rev = s.ekip ? l.filter(i => i.durum === 'revizyon') : [], sonNot = i => s.olaylar.filter(o => o.icerik === i.id && o.tur === 'revizyon').sort((a, c) => a.zaman.localeCompare(c.zaman)).pop()?.metin;
  const kirikler = acilmayanlar(s.teslimler), acilmaz = s.ekip ? l.filter(i => kirikler.has(i.id)) : [];
  // Ekibin çalışma listesi: paketteki bütün değişiklik notları alt alta.
  const calisma = s.ekip ? html`${rev.length ? kume('Revizyon listesi', html`<div class="ay-liste">${rev.map(i => html`<div class="yapilacak">${icerikSatiri(s, i, revizyonHazir(i) ? html`<b>Hazır</b>` : '', 'icerik', sonNot(i))}${revizyonHazir(i) ? '' : html`<button class="dugme" data-is="yapildi" data-id="${i.id}">Yapıldı</button>`}</div>`)}</div>`) : ''}${notlu.length ? kume('Onayla gelen notlar', html`<div class="ay-liste">${notlu.map(o => icerikSatiri(s, l.find(i => i.id === o.icerik), 'Yanıtla', 'icerik', o.metin))}</div>`) : ''}${acilmaz.length ? kume('Müşteride açılmayan dosyalar', html`<div class="ay-liste">${acilmaz.map(i => icerikSatiri(s, i, 'Paylaşımı kontrol et'))}</div>`) : ''}` : '';
  const kapandi = pk?.d?.t && s.bugun > pk.d.t.kilit;
  const sayi = say.map(([v, n]) => html`<span class="ay-say soluk" title="${Object.entries(TIP).map(([k, ad]) => [ad, l.filter(i => i.tip === k).length]).filter(x => x[1]).map(x => x.join(' ')).join(', ')}">${n ? `${v}/${n}` : v} içerik</span>`);
  const ust = d.odak || s.ekip || say.length ? html`<div class="ay-bilgi">${d.odak ? html`<div class="ay-notu"><h2>${s.ekip ? 'Müşterinin notları' : 'Notlarınız'}</h2><p class="oku">${d.odak}</p></div>` : ''}${s.ekip && d.yon ? html`<div class="ay-notu"><h2>Kreatif yön <small>müşteri görmez</small></h2><p class="oku">${d.yon}</p></div>` : ''}${s.ekip ? html`<div class="ay-sag"><button class="yazi" data-is="odak">${d.odak || d.yon || d.klasor ? 'Notları düzenle' : '+ Ayın notları'}</button>${sayi}</div>` : d.odak && s.marka.muhatap && !kapandi ? html`<p class="soluk">Eksik varsa: ${muhatap(s.marka)}</p>` : ''}</div>` : '';
  const yok = l.length || d.klasor ? '' : s.ekip ? bos(`${ayAdi(ay)} henüz boş.`, '', html`<div class="araclar">${s.demo ? html`<button class="dugme ana" data-is="toplu">Toplu ekle</button>` : html`<button class="dugme ana" data-is="planAl">Drive’dan planı al</button>`}${yakinAy(s, icerikAylari(s), 'icerik')}</div>`) : bos(`${ayAdi(ay)} planı hazırlanıyor.`, '', yakinAy(s, icerikAylari(s), 'icerik'));
  const hepsi = izgara ? sirala(s.icerikler.filter(i => i.tip !== 'story' && i.ay <= ay)).reverse() : [];
  const sag = tablo ? ayTablosu(s, l) : izgara ? html`<div class="izgara-sar"><div class="izgara-ust"><i>${s.marka.ad[0]}</i><div><b>${s.marka.hesap || s.marka.ad}</b></div></div>${hepsi.length ? html`<div class="izgara">${hepsi.slice(0, 60).map(i => html`<a href="${git(s, 'icerik', i.id)}" class="${i.durum === 'yayinda' ? '' : 'planli'}" aria-label="${i.baslik}, ${DURUM[i.durum]}">${kucuk(surumler(s, i).kapak)}<span>${i.tarih ? kisaTarih(i.tarih) : DURUM[i.durum]}</span></a>`)}</div>` : bos('Izgarada gösterilecek içerik yok.')}</div>`
    : html`${calisma}${l.length ? (rev.length || notlu.length || acilmaz.length ? kume('Bütün içerikler', levhalar(s, l)) : levhalar(s, l)) : ''}${d.klasor ? kume('Plan klasörü', sahne([planKlasoru(d)], '')) : ''}`;
  return html`<div class="tek"><header class="tek-ust"><div class="ust-ad">${geri(s)}<h1>İçerik</h1></div>${arac}</header>${paketCubugu}${ust}<section class="kuyu" aria-label="Ayın içerikleri">${yok || sag}</section></div>`;
}
const KAYITSIZ = html`Kaydedilmedi. <button class="yazi" data-is="hucreDene">Tekrar dene</button>`;
/** Aynı hücreyi bu sırada başkası değiştirdiyse hangisinin kalacağını kullanıcı seçer. */
export const kayitsiz = c => c === undefined ? KAYITSIZ : html`Başkası bunu “${String(c || 'boş').slice(0, 80)}” yaptı. <button class="yazi" data-is="hucreDene">Benimkini yaz</button> <button class="yazi" data-is="hucreBirak">Onunkini al</button>`;
/** Ayın sorumlusu yazılmamış içerikleri; kaydedilmeyi bekleyen ad yazılmış sayılır. */
export const sorumlusuz = s => s.icerikler.filter(i => i.ay === s.ay && !i.sorumlu && !s.hucre?.[i.id]?.sorumlu);
// Ayın bütün metin ve tarihleri tek ekranda yazılır; her hücre çıkınca kaydedilir.
const ayTablosu = (s, l) => l.length ? html`<p class="levha-ad ay-ust"><span>Kendiliğinden kaydedilir</span><button class="dugme" data-is="sorumluAta" ${sorumlusuz(s).length ? '' : ham('hidden')}>Boş olanların sorumlusu</button></p><datalist id="ekip-adlari">${ekipAdlari(s).map(x => html`<option value="${x}">`)}</datalist><div class="ay-tablo">${l.map(i => { const y = s.hucre?.[i.id] || {}, g = k => s.gorulen?.[i.id]?.[k] ?? i[k] ?? '', h = (k, tip, ad, ek = '') => html`<input type="${tip}" ${ek} data-hucre="${k}" data-gorulen="${g(k)}" value="${y[k] ?? i[k] ?? ''}" aria-label="${ad}: ${i.baslik}">`;
  return html`<div class="ay-satir" data-id="${i.id}"><a href="${git(s, 'icerik', i.id)}" aria-label="${i.baslik} içeriğini aç">${kucuk(surumler(s, i).kapak)}</a><div class="ay-kunye">${h('baslik', 'text', 'Başlık')}<div>${h('tarih', 'date', 'Yayın tarihi')}${h('saat', 'time', 'Saat')}<select data-hucre="tip" data-gorulen="${g('tip')}" aria-label="Tür: ${i.baslik}">${Object.entries(TIP).map(([k, ad]) => html`<option value="${k}" ${k === (y.tip ?? i.tip) ? ham('selected') : ''}>${ad}</option>`)}</select></div><div class="ay-durum">${durumEt(i.durum)}${h('sorumlu', 'text', 'Sorumlu', ham('list="ekip-adlari" placeholder="Sorumlu" autocomplete="off"'))}<small role="status" class="${Object.keys(y).length ? 'uyari' : ''}">${Object.keys(y).length ? kayitsiz(Object.values(s.cakis?.[i.id] || {})[0]) : ''}</small></div></div><textarea data-hucre="metin" data-gorulen="${g('metin')}" rows="4" placeholder="Metin" aria-label="Metin: ${i.baslik}">${y.metin ?? i.metin ?? ''}</textarea>${i.durum === 'revizyon' ? (n => n ? html`<p class="alinti ay-istek">${n}</p>` : '')(s.olaylar.filter(o => o.icerik === i.id && o.tur === 'revizyon').sort((a, c) => a.zaman.localeCompare(c.zaman)).pop()?.metin) : ''}<details class="ay-ek" ${i.metin2 || i.kredi ? ham('open') : ''}><summary>İngilizce ve krediler</summary>${[['metin2', 'İngilizce metin'], ['kredi', 'Krediler ve etiketler']].map(([k, ad]) => html`<textarea data-hucre="${k}" data-gorulen="${g(k)}" rows="2" placeholder="${ad}" aria-label="${ad}: ${i.baslik}">${y[k] ?? i[k] ?? ''}</textarea>`)}</details></div>`; })}</div>` : html`<p class="kuyu-bos">Bu ay boş. “Toplu ekle” ile başlayın.</p>`;
const icerikAylari = s => [...new Set([...s.icerikler.map(i => i.ay), ...s.donemler.filter(d => d.klasor || d.odak).map(d => d.ay), ...gundem(s, s.bugun).map(p => p.ay)])].filter(Boolean).sort();
const takvimAylari = s => [...new Set([...s.icerikler, ...s.etkinlikler, ...sonGunler(s)].flatMap(x => [x.tarih, x.bitis]).filter(Boolean).map(t => t.slice(0, 7)))].sort();
/** Müşteride oklar dolu ayların dışına çıkmaz; ekip boş aya da geçip plan yapabilir. */
const aySec = (s, dolu) => { const b = s.bugun.slice(0, 7), A = [...dolu, b].sort(), son = n => !s.ekip && (n < 0 ? s.ay <= A[0] : s.ay >= A.at(-1)), ok = (n, ad, im) => html`<button class="simge" data-is="ay" data-n="${n}" aria-label="${ad}" ${son(n) ? ham('disabled') : ''}>${im}</button>`; return html`<span class="ay-sec">${ok(-1, 'Önceki ay', '←')}<b>${ayAdi(s.ay)}</b>${ok(1, 'Sonraki ay', '→')}</span>`; };
/** Boş aydan en yakın dolu aya tek dokunuşla dönülür. */
const yakinAy = (s, dolu, ekran) => { const n = a => +a.slice(0, 4) * 12 + +a.slice(5), y = dolu.filter(a => a !== s.ay).sort((a, c) => Math.abs(n(a) - n(s.ay)) - Math.abs(n(c) - n(s.ay)))[0]; return y ? html`<a class="dugme" href="${git(s, ekran, y)}">${ayAdi(y)} ${ekran === 'takvim' ? 'takvimini' : 'planını'} aç</a>` : ''; };

/** Takvime düşen son günler: müşteri kendi günlerini ve paketin geliş gününü, ekip iç tarihleri de görür. */
function sonGunler(s) {
  const L = [], e = s.ekip, k = (tarih, ad, git_, siz) => tarih && L.push({ tarih, ad, git: git_, siz });
  for (const p of gundem(s, s.bugun)) {
    const g = p.d, t = g.t, a = AYLAR[+p.ay.slice(5) - 1], y = git(s, 'icerik', p.ay);
    if (p.hal === 'onay') k(g.son, `${a}: ${e ? 'müşteri dönüşü' : 'onay için son gün'}`, e ? y : git(s, 'karar', p.ay), !e);
    else if (p.hal === 'revizyon') k(g.son, `${a} revizyonu ${e ? 'gidiyor' : 'geliyor'}`, y, e);
    else if (p.hal === 'hazirlik' && t) { if (e) { k(t.iste, `${a} notlarını iste`, y); k(t.ic, `${a} iç bitiş`, y); } k(t.kilit, `${a} notları ${e ? 'kapanıyor' : 'için son gün'}`, y); k(t.teslim, `${a} ${e ? 'teslimi' : 'paketi geliyor'}`, y); }
  }
  for (const b of s.bulusmalar) k(b.tarih, `${BULUSMA_ADI[b.tur]}: ${b.ad}`, b.tur === 'cekim' ? '' : git(s, 'strateji')), b.tur === 'cekim' && b.tarih && (L.at(-1).cekim = b.id);
  return L;
}

/* ---- 02 Takvim ---- */
export function takvim(s) {
  const ay = s.ay, ilk = ay + '-01', gun = new Date(Date.UTC(+ay.slice(0, 4), +ay.slice(5), 0)).getUTCDate(), on = haftaGunu(ilk);
  const T = n => ay + '-' + String(n).padStart(2, '0'), E = s.etkinlikler, belirsiz = E.filter(e => !e.tarih);
  const gunluk = t => ({ i: sirala(s.icerikler.filter(x => x.tarih === t)), e: E.filter(x => x.tarih && x.tarih <= t && (x.bitis || x.tarih) >= t) });
  const etk = (e, t) => html`<button class="etk ${e.tarih < t && t.slice(8) !== '01' ? 'surer' : ''}" data-is="${s.ekip ? 'etkinlikDuzenle' : 'etkinlik'}" data-id="${e.id}">${e.ad}${e.bitis && e.bitis !== e.tarih ? html`<span class="etk-son">, ${kisaTarih(e.bitis)} gününe kadar</span>` : ''}</button>`;
  const ic = i => html`<a class="ic ${!s.ekip && isareti(i) ? 'bakildi' : i.durum} ${!s.ekip && i.durum === 'revizyon' ? 'belirsiz' : ''}" draggable="${String(s.ekip && i.durum !== 'yayinda')}" data-tasi="${i.id}" href="${git(s, 'icerik', i.id)}">${kucuk(surumler(s, i).kapak)}<span>${i.saat ? i.saat + ' ' : ''}${i.baslik}</span>${kararEt(s, i)}</a>`;
  const SG = sonGunler(s), G = Array.from({ length: gun }, (_, k) => ({ n: k + 1, t: T(k + 1), ...gunluk(T(k + 1)), son: SG.filter(x => x.tarih === T(k + 1)) }));
  const gecen = ay === s.bugun.slice(0, 7) ? G.filter(g => g.t < s.bugun && (g.i.length || g.e.length || g.son.length)).length : 0;
  return sayfa('Takvim', html`${aySec(s, takvimAylari(s))}${s.ekip ? html`<button class="dugme" data-is="bulusma" data-tur="cekim">+ Çekim</button><button class="dugme" data-is="etkinlikEkle">+ Etkinlik</button>` : ''}<button class="dugme" data-is="takvimLinki">Takvimime ekle</button>`, html`<div class="takvim ${gecen && !s.gecmis ? 'kisa' : ''}">${gecen && !s.gecmis ? html`<button class="dugme gecen" data-is="gecmis">Geçen günler (${gecen})</button>` : ''}<div class="gun-ad">${GUNLER.map(g => html`<span>${g}</span>`)}</div><div class="gunler">${Array.from({ length: on }, () => html`<div class="gun dis"></div>`)}${G.map(g => html`<div class="gun ${g.t === s.bugun ? 'bugun' : g.t < s.bugun ? 'gecmis' : ''} ${g.i.length || g.e.length || g.son.length ? '' : 'bosgun'}" data-gun="${g.t}">${s.ekip ? html`<button class="gun-no" data-is="icerikEkle" data-tarih="${g.t}" aria-label="${tarih(g.t)} gününe içerik ekle">${g.n}<em>${GUNLER[haftaGunu(g.t)]}</em><i>+</i></button>` : html`<b>${g.n}<em>${GUNLER[haftaGunu(g.t)]}</em></b>`}${g.son.map(x => x.cekim ? html`<button class="son-gun" data-is="${s.ekip ? 'bulusma' : 'cekim'}" data-id="${x.cekim}">${x.ad}</button>` : html`<a class="son-gun ${x.siz ? 'siz' : ''}" href="${x.git}">${x.ad}</a>`)}${g.e.map(e => etk(e, g.t))}${g.i.map(ic)}</div>`)}</div>
      ${G.every(g => !g.i.length && !g.e.length && !g.son.length) ? html`<p class="soluk bos-ay">Bu ay için planlanmış bir şey yok. ${yakinAy(s, takvimAylari(s), 'takvim')}</p>` : ''}</div>
      ${belirsiz.length ? bolum(1, 'Tarihi kesinleşmeyenler', html`${belirsiz.map(e => html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>${e.ad}</b><small>${e.yer || ''}</small></span></span><span class="deger">${e.belirsiz}${s.ekip ? html` <button class="yazi" data-is="etkinlikDuzenle" data-id="${e.id}">Düzenle</button>` : ''}</span></div>`)}`) : ''}`, '', geri(s));
}

/* ---- 03 Strateji: workshop, sunum ve toplantıların yolu; her birinden çıkan kararlar ---- */
export const BULUSMA_ADI = { workshop: 'Workshop', sunum: 'Sunum', toplanti: 'Toplantı', cekim: 'Çekim' };
/** Buluşmalar ve strateji dosyaları tek sırada, yeniden eskiye. Sunum dosyası yüklenmiş olması da stratejinin bir adımıdır. */
export const stratejiYolu = s => [...s.bulusmalar.filter(b => b.tur !== 'cekim').map(b => ({ id: b.id, url: b.url || null, baslik: b.ad, olusturma: b.tarih, tur: BULUSMA_ADI[b.tur], saat: b.saat, karar: b.karar, bulusma: true })), ...s.teslimler.filter(t => !t.icerik && ['Strateji', 'Sunum'].includes(t.bolum)).map(t => ({ ...t, tur: t.bolum === 'Sunum' ? 'Sunum' : 'Dosya' }))].sort((a, c) => String(c.olusturma).slice(0, 10).localeCompare(String(a.olusturma).slice(0, 10)));
export function strateji(s) {
  const e = s.ekip, L = dosyaListesi(s, 'strateji'), gecen = L.filter(b => String(b.olusturma).slice(0, 10) <= s.bugun), sec = L.find(t => t.id === s.dosya) || gecen.find(t => t.url) || gecen[0] || L[0], B = [];
  const K = gecen.flatMap(b => kararlari(b).map(k => ({ k, b }))), satirla = b => html`<div class="satir yol-satir ${b === sec ? 'secili' : ''}"><button class="ic" data-is="dosyaAc" data-id="${b.id}" ${b === sec ? 'aria-current=true' : ''}><time>${kisaTarih(b.olusturma)}<small>${String(b.olusturma).slice(0, 4)}</small></time><span class="yazi-kol"><b>${b.baslik || baglantiCoz(b.url)?.ad}</b><small>${b.tur}${kararlari(b).length ? ` · ${kararlari(b).length} karar` : ''}${e && b.erisim === 'kapali' ? ' · paylaşıma kapalı' : ''}</small></span></button></div>`;
  const ileri = L.filter(b => !gecen.includes(b)).reverse();
  if (K.length) B.push(bolum(0, 'Geçerli kararlar', html`<ul class="kararlar">${kirp(K.map(({ k, b }) => html`<li>${k}<button class="yazi" data-is="dosyaAc" data-id="${b.id}">${kisaTarih(b.olusturma)}</button></li>`), 6)}</ul>`));
  if (ileri.length) B.push(bolum(0, 'Sıradaki', ileri.map(satirla)));
  if (gecen.length) B.push(bolum(0, 'Sunumlar ve buluşmalar', kirp(gecen.map(satirla), 8)));
  if (!L.length) B.push(bos(e ? 'Strateji ayı burada başlar.' : 'Strateji hazırlanıyor.', e ? 'Workshop, sunum ya da toplantıyı ekleyin. Sunum sayfada açılır, çıkan kararlar en üstte durur.' : 'Sunumlar ve aldığımız kararlar burada toplanacak.'));
  const kr = sec ? kararlari(sec) : [], no = L.indexOf(sec);
  const sag = !sec ? html`<p class="kuyu-bos">Seçtiğiniz sunum burada açılır.</p>` : html`${kr.length ? html`<section class="karar-kart"><h2>${sec.tur}, ${gunAdi(String(sec.olusturma).slice(0, 10))}</h2><ul>${kr.map(k => html`<li>${k}</li>`)}</ul></section>` : ''}${sec.url ? dosyaGorunumu(L, sec, false, e) : html`<div class="dosya-bar"><b>${sec.baslik}</b><span class="soluk">${sec.tur} · ${gunAdi(sec.olusturma)}${sec.saat ? ', ' + sec.saat : ''}</span><span class="bosluk"></span>${e ? html`<button class="yazi" data-is="bulusma" data-id="${sec.id}">Düzenle</button>` : ''}${L.length > 1 ? html`<button class="simge" data-is="dosyaGit" data-yon="-1" aria-label="Önceki" ${no ? '' : ham('disabled')}>←</button><button class="simge" data-is="dosyaGit" data-yon="1" aria-label="Sonraki">→</button>` : ''}</div>${kr.length ? '' : html`<p class="kuyu-bos">${sec.olusturma > s.bugun ? 'Bu buluşma henüz yapılmadı.' : e ? 'Karar ya da sunum linki eklenmedi.' : 'Sunumu yakında burada olacak.'}</p>`}`}`;
  return iki(panel(s, 'Strateji', '', e ? html`<div class="araclar"><button class="dugme ana" data-is="bulusma">+ Buluşma</button></div>` : '', B), sag, 'acik');
}

/* ---- 04 Dosyalar ---- */
export const BOLUMLER = ['Sunum', 'Strateji', 'Marka varlıkları', 'Çekim', 'Teslim', 'Diğer'];
export const dosyaSatiri = (t, ekip, secili) => html`<div class="satir icerik-satir ${secili ? 'secili' : ''}"><button class="ic" data-is="dosyaAc" data-id="${t.id}" ${secili ? 'aria-current=true' : ''}>${kucuk(t)}<span class="yazi-kol"><b>${t.baslik || baglantiCoz(t.url)?.ad}</b><small>${t.aciklama || baglantiCoz(t.url)?.ad}${ekip && t.kirik ? ' · müşteride açılmadı' : ekip && t.erisim === 'kapali' ? ' · paylaşıma kapalı' : ''}</small></span></button><span class="deger">${kisaTarih(t.olusturma)}</span></div>`;
/** Ana sayfadaki kartların açtığı arşivler: dosyaların tek bölüme süzülmüş hâli. */
export const ARSIV = { cekim: ['Çekim', 'Çekim Arşivi'], materyal: ['Marka varlıkları', 'Materyal Arşivi'], sunum: ['Sunum', 'Sunumlar'] };
const dosyaBolumu = t => BOLUMLER.includes(t.bolum) ? t.bolum : 'Diğer';
/** Aylık plan klasörü de bir dosya gibi açılır; ayrı kayıt tutulmaz. */
const planKlasoru = d => ({ id: 'klasor-' + d.ay, url: d.klasor, baslik: ayAdi(d.ay) + ' planı' });
/** Soldaki listeyle aynı sırada; önceki ve sonraki dosya buna göre bulunur. */
export function dosyaListesi(s, ekran) {
  const D = s.teslimler.filter(t => !t.icerik).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma)); if (ekran === 'strateji') return stratejiYolu(s);
  const ars = ekran === 'dosyalar' && ARSIV[s.yol[1]]; if (ars) return D.filter(t => dosyaBolumu(t) === ars[0]);
  // Sunum ve strateji dosyaları tek yerde, Strateji'de durur.
  return [...BOLUMLER.filter(b => !['Sunum', 'Strateji'].includes(b)).flatMap(b => D.filter(t => dosyaBolumu(t) === b)), ...s.donemler.filter(d => d.klasor).sort((a, b) => b.ay.localeCompare(a.ay)).map(planKlasoru)];
}
/** Büyük önizleme: adı, kaynağı ve yanında önceki / sonraki dosya. */
export const dosyaGorunumu = (L, t, kapat, ekip) => { const n = L.findIndex(x => x.id === t.id), ad = baglantiCoz(t.url)?.ad;
  return html`<div class="dosya-bar"><b>${t.baslik || ad}</b><span class="soluk">${ad}${t.olusturma ? ' · ' + kisaTarih(t.olusturma) : ''}</span><span class="bosluk"></span>${ekip && t.olusturma ? html`<button class="yazi" data-is="${t.bulusma ? 'bulusma' : 'teslimDuzenle'}" data-id="${t.id}">Düzenle</button>` : ''}${L.length > 1 ? html`<span class="soluk">${n + 1} / ${L.length}</span><button class="simge" data-is="dosyaGit" data-yon="-1" aria-label="Önceki dosya">←</button><button class="simge" data-is="dosyaGit" data-yon="1" aria-label="Sonraki dosya">→</button>` : ''}${kapat ? html`<button class="simge" data-kapat aria-label="Kapat">×</button>` : ''}</div><div class="klasor">${sahne([t], '')}</div>`; };
export function dosyalar(s) {
  const ars = ARSIV[s.yol[1]], L = dosyaListesi(s, 'dosyalar'), D = L.filter(t => t.olusturma), B = [], sec = L.find(t => t.id === s.dosya) || [...D].sort((a, c) => String(c.olusturma).localeCompare(a.olusturma))[0] || L[0]; let no = 0;
  for (const b of BOLUMLER) { const l = D.filter(t => dosyaBolumu(t) === b); if (l.length) B.push(bolum(++no, b, l.map(t => dosyaSatiri(t, s.ekip, t === sec)))); }
  const kl = L.filter(t => !t.olusturma); if (kl.length) B.push(bolum(++no, 'Aylık plan klasörleri', kl.map(t => dosyaSatiri(t, false, t === sec))));
  const sn = ars ? 0 : s.teslimler.filter(t => !t.icerik && ['Sunum', 'Strateji'].includes(t.bolum)).length; if (sn) B.push(html`<p class="dosya-yon"><a href="${git(s, 'strateji')}">${sn} sunum Strateji’de</a></p>`);
  if (!B.length) B.push(bos(ars ? 'Bu arşiv henüz boş.' : 'Henüz dosya yok.', s.ekip ? 'Drive, Figma, YouTube, Vimeo ya da doğrudan dosya linki yapıştırın.' : 'Sunumlar, çekimler ve marka dosyaları burada toplanacak.'));
  return iki(panel(s, ars ? ars[1] : 'Dosyalar', '', s.ekip || ars ? html`<div class="araclar">${s.ekip ? html`<button class="dugme ana" data-is="dosyaEkle">+ Dosya linki</button>` : ''}${ars ? html`<a class="dugme" href="${git(s, 'dosyalar')}">Bütün dosyalar</a>` : ''}</div>` : '', B),
    sec ? dosyaGorunumu(L, sec, false, s.ekip) : html`<p class="kuyu-bos">Seçtiğiniz dosya burada açılır.</p>`);
}

/* ---- Ekip: bütün markalar ---- */
const ayi = x => ayAdi(x.ay).split(' ')[0];
const YAP = { yayin: x => x.gec ? 'Yayımlandıysa işaretleyin' : 'Bugün yayımlayın', revizyon: x => `${ayi(x)} revizyonunu tamamlayın`, not: () => 'Müşterinin notunu yanıtlayın', paylasim: () => 'Dosyanın paylaşımını açın', gonder: x => `${ayi(x)} paketini gönderin`, onay: x => `${ayi(x)} onayını hatırlatın`,
  eksik: x => x.eksik.length > 1 ? 'Görseli ve metni ekleyin' : x.eksik[0] === 'görsel yok' ? 'Görseli ekleyin' : 'Metni yazın' };
/** Bunlar içerik içerik değil, ayın paketi olarak yapılır. */
const PAKETTE = new Set(['revizyon', 'onay', 'gonder']);
function isSatirlari(l, b, yol, adli) {
  const G = new Map();
  for (const x of l) { x.gec = !!x.tarih && x.sira === 0 && x.tarih < b; const k = PAKETTE.has(x.ne) ? [x.m.id, x.ay, x.ne].join() : x.gec && !x.metin ? [x.m.id, x.sira, YAP[x.ne](x)].join() : x.id; G.has(k) ? G.get(k).push(x) : G.set(k, [x]); }
  return kirp([...G.values()].map(g => {
    const x = g[0], n = g.length - 1, kim = adli && g.every(y => y.sorumlu) ? [...new Set(g.map(y => y.sorumlu))].join(', ') : '', bek = Math.max(...g.map(y => y.bekler)), paketli = PAKETTE.has(x.ne);
    const ic = html`<span class="yazi-kol"><b>${YAP[x.ne](x)}</b><small>${paketli ? `${n + 1} içerik` : html`${x.baslik}${n ? ` ve ${n} içerik daha` : ''}`} · ${x.m.ad}${kim ? ' · ' + kim : ''}${x.ne === 'onay' && bek ? ` · ${bek} gündür müşteride` : ''}${x.ne === 'yayin' && !n ? x.gec ? ` · ${gunFarki(x.tarih, b)} gün gecikti` : x.saat ? ` · ${x.saat}` : '' : ''}</small>${x.metin && !paketli ? html`<span class="alinti">${x.kim}: ${x.metin}</span>` : ''}</span>`;
    const git = paketli ? yol(x.m, 'icerik', x.ay) : n ? yol(x.m, 'simdi') : yol(x.m, 'icerik', x.id), gun = x.tarih && gunFarki(x.tarih, b);
    if (x.ne === 'onay') return html`<div class="satir"><a class="ic" href="${git}">${ic}</a><span class="deger"><button class="dugme" data-is="hatirlat" data-id="${x.m.id}" data-ay="${x.ay}">Hatırlat</button></span></div>`;
    const son = x.ne === 'revizyon' && x.m.ozet.paketler.find(p => p.ay === x.ay)?.d; if (son?.son) return satir({ git, ic, deger: son.gecikti ? html`<b>${-son.kalan} gün gecikti</b>` : html`<b>${yakin(son.son, b)}</b><small>son gün</small>` });
    // Yayın günü tek pencerede biter: metni kopyala, dosyayı aç, yayımlandı.
    if (x.ne === 'yayin' && !n) return html`<div class="satir"><a class="ic" href="${git}">${ic}</a><span class="deger"><button class="dugme" data-is="yayimAc" data-m="${x.m.id}" data-id="${x.id}">${x.gec ? 'İşaretle' : 'Yayımla'}</button></span></div>`;
    return satir({ git, ic, deger: !x.tarih ? 'tarih yok' : x.gec ? html`<b>${gun} gün gecikti</b>` : html`<b>${yakin(x.tarih, b)}</b><small>${gun ? kisaTarih(x.tarih) + ' yayını' : x.saat || ''}</small>` });
  }), 8);
}
/** Yolunda gitmeyen marka önce gelir. */
const gecikme = (m, bugun) => m.ozet.paketler.filter(p => paketHali(p, { ekip: true, bugun }).gec).length;
const siraMarka = s => s.markalar.filter(m => !m.arsiv).map((m, n) => [gecikme(m, s.bugun), n, m]).sort((a, c) => c[0] - a[0] || a[1] - c[1]).map(x => x[2]);
export function pano(s) {
  const M = siraMarka(s), A = s.markalar.filter(m => m.arsiv), b = s.bugun, is = [], yol = (m, ...p) => '#' + [m.id, ...p].join('.');
  const topla = k => M.flatMap(m => (m.ozet[k] || []).map(x => ({ ...x, m })));
  for (const m of M) {
    const o = m.ozet;
    if (o.kirik) is.push({ o: 1, m, t: `${o.kirik} dosyayı müşteri açamıyor`, g: yol(m, 'dosyalar') });
  }
  const topluca = (l, t, ek, o, ekran) => l.length && is.push({ o, t: `${l.length} markanın ${t}`, alt: html`${ek}${l.map((m, n) => html`${n ? ', ' : ''}<a href="${yol(m, ekran)}">${m.ad}</a>`)}` });
  topluca(M.filter(m => m.raporEksik), 'geçen ay raporu yok', '', 4, 'raporlar'); topluca(M.filter(m => m.raporTaslak), 'raporu yayımlanmayı bekliyor', '', 4, 'raporlar'); topluca(M.filter(m => !m.muhatap), 'stüdyo muhatabı yazılmadı', 'müşteri kime yazacağını göremiyor: ', 3, 'simdi');
  // Ayın akışındaki adımlar: bunlar içerik değil, markanın ayıyla ilgilidir ve kendiliğinden doğar.
  const sustu = p => p.iz && gunFarki(gunu(p.iz.zaman), b) < 2;
  for (const m of M) for (const p of m.ozet.paketler) {
    if (p.tarihsiz) is.push({ o: 0, m, t: `${p.tarihsiz} onaylı içerik yayın günü bekliyor`, alt: ayi(p), g: yol(m, 'icerik', p.ay) });
    const g = p.d; if (!g?.t && !['onay', 'revizyon'].includes(p.hal)) { if (p.hal === 'hazirlik' && p.toplam && p.ay <= b.slice(0, 7)) is.push({ o: 0, m, t: `${ayi(p)} içerikleri hâlâ taslak`, alt: `${p.toplam} içerik`, g: yol(m, 'icerik', p.ay) }); continue; } const a = ayi(p), y = yol(m, 'icerik', p.ay);
    if (p.hal === 'revizyon' && p.kullanilan > 2) is.push({ o: -1, m, t: `${a} paketi ${p.kullanilan}. turda`, alt: 'iki tur aşıldı; ne istendiğini birlikte netleştirin', g: y });
    if (['onay', 'revizyon'].includes(p.hal) && g.son && p.yayinIlk && p.yayinIlk <= g.son) is.push({ o: 1, m, t: p.yayinIlk < b ? `${kisaTarih(p.yayinIlk)} yayını kaçtı, günleri kaydırın` : `${kisaTarih(p.yayinIlk)} yayını yetişmeyebilir`, alt: `${a} ${p.hal === 'onay' ? 'dönüşünün' : 'revizyonunun'} son günü ${kisaTarih(g.son)}`, g: y });
    if (g.adim === 'not' && g.kalan <= 0) is.push({ o: 0, m, t: `${a} notlarını isteyin`, alt: `teslim ${kisaTarih(g.t.teslim)}`, g: y, is: 'notIste', ay: p.ay, ad: 'Not iste' });
    else if (g.adim === 'kilit' && b >= g.t.hatirlat) !sustu(p) && is.push({ o: 0, m, t: `${a} notlarını hatırlatın`, alt: `${kisaTarih(g.t.kilit)} günü kapanıyor`, g: y, is: 'notIste', ay: p.ay, ad: 'Hatırlat' });
    else if (g.adim === 'hazirlik' && g.t && b >= gunEkle(g.t.ic, -2)) is.push({ o: g.t.teslim < b ? -1 : 0, m, t: b > g.t.teslim ? `${a} teslimi ${-g.kalan} gün gecikti` : b > g.t.ic ? `${a} teslimi ${yakin(g.t.teslim, b)}` : `${a} iç bitiş ${yakin(g.t.ic, b)}`, alt: p.toplam ? `${p.toplam} içerik taslak` : 'henüz içerik yok', g: y, gec: b > g.t.teslim });
  }
  const tg = toplantiGunu(b), hep = 60;
  if (M.length && gunFarki(b, tg) <= 3) is.push({ o: -3, t: `Aylık toplantı ${yakin(tg, b)}`, alt: 'markalar sırayla; geçen ay, gelecek ayın yönü', git: '#toplanti', ad: 'Aç' });
  for (const m of M) { const u = m.ozet.bulusma; if (u.son && !u.ileri && gunFarki(u.son, b) > hep) is.push({ o: 2, m, t: 'Hizalama toplantısı zamanı', alt: `son buluşma ${kisaTarih(u.son)}`, g: yol(m, 'strateji') }); }
  const gunsuz = M.filter(m => !m.teslimGunu);
  if (gunsuz.length) is.push({ o: -2, t: `${gunsuz.length} markanın teslim günü yazılmadı`, alt: 'not isteme, iç bitiş ve dönüş tarihleri ondan çıkar', is: 'teslimGunleri', ad: 'Günleri yaz' });
  is.sort((a, c) => a.o - c.o);
  // İş listesi: seçime göre süzülür, aynı markanın aynı türden bekleyenleri tek satırda toplanır.
  const benim = bellek.getItem('hub.isler') === 'benim', isler = isSirala(topla('isler')), sahipsiz = isler.filter(x => !x.sorumlu), gor = benim ? isler.filter(x => sorumluMu(x.sorumlu, s.ben.ad)) : isler;
  let no = 0; const B = [];
  if (M.length) B.push(bolum(++no, 'Yapılacaklar', html`${gor.length ? isSatirlari(gor, b, yol, !benim) : html`<p class="soluk">${benim ? `Üzerinizde bekleyen iş yok. Sorumlusu “${s.ben.ad}” olan işler burada toplanır.` : 'Bekleyen iş yok.'}</p>`}
    ${benim && sahipsiz.length ? html`<details class="devami kalir"><summary>Sorumlusu olmayan ${sahipsiz.length} içerik</summary>${isSatirlari(sahipsiz, b, yol)}</details>` : ''}`, benim || !sahipsiz.length ? '' : `${sahipsiz.length} sorumlusuz`));
  if (is.length) B.push(bolum(++no, 'Ayın akışı', kirp(is.map(x => html`<div class="satir">${x.g ? html`<a class="ic" href="${x.g}"><span class="yazi-kol"><b>${x.t}</b><small>${x.m.ad}${x.alt ? ' · ' + x.alt : ''}</small></span></a>` : html`<span class="ic"><span class="yazi-kol"><b>${x.t}</b><small>${x.alt}</small></span></span>`}<span class="deger">${x.git ? html`<a class="dugme" href="${x.git}">${x.ad}</a>` : x.is ? html`<button class="dugme" data-is="${x.is}" data-id="${x.m?.id || ''}" data-ay="${x.ay}">${x.ad}</button>` : x.gec ? html`<b>gecikti</b>` : ''}</span></div>`), 8)));
  if (A.length) B.push(bolum(++no, 'Arşiv', A.map(m => satir({ ic: html`<b>${m.ad}</b>`, deger: html`<button class="dugme" data-is="arsivdenCikar" data-id="${m.id}">Arşivden çıkar</button>` }))));
  if (!M.length) B.push(bos('Buradan başlayın.', 'Marka ekleyin, ayın içeriklerini liste olarak yapıştırın, onaya gönderin. Her gün yapılacaklar bu sütunda toplanır.', html`<button class="dugme ana" data-is="markaDuzenle" data-yeni="1">+ İlk markayı ekle</button>`));
  // Bütün markaların yedi günü yan yana: eksik görsel, onaysız yayın ve boş gün buradan seçilir.
  const sira = topla('siradakiler'), yedi = Array.from({ length: 7 }, (_, n) => gunEkle(b, n)), G = yedi.map(t => sira.filter(x => x.tarih === t).sort((a, c) => (a.saat || '').localeCompare(c.saat || '')));
  const yakinlar = html`<p class="levha-ad"><b>Önümüzdeki yedi gün</b></p>${G.some(l => l.length) ? html`<div class="hafta">${yedi.map((t, n) => html`<section class="${G[n].length ? '' : 'bosgun'}"><h3>${n ? GUNLER[haftaGunu(t)] : 'Bugün'} <small>${kisaTarih(t)}</small></h3>${G[n].map(x => html`<a href="${yol(x.m, 'icerik', x.id)}">${kucuk(x.kapak)}<b>${x.baslik}</b><small>${x.m.ad}${x.saat ? html` <span>${x.saat}</span>` : ''}</small>${x.durum === 'onayli' ? '' : durumEt(x.durum)}</a>`)}</section>`)}</div>` : html`<p class="soluk">Bu hafta yayın yok.</p>`}`;
  return iki(panel(s, 'Bugün', gunAdi(b), M.length ? html`<span class="parcali" role="group" aria-label="Kimin işleri">${[['herkes', 'Herkes'], ['benim', 'Benim işlerim']].map(([k, ad]) => html`<button data-is="isler" data-v="${k}" aria-pressed="${String(benim === (k === 'benim'))}">${ad}</button>`)}</span>` : '', B, ''),
    html`<div class="levha-ad"><b>Markalar</b><span class="araclar">${M.length ? html`<a class="dugme" href="#toplanti">Aylık toplantı</a><button class="dugme" data-is="takvimLinki">Takvimime ekle</button><button class="dugme" data-is="markaDuzenle" data-yeni="1">+ Marka</button>` : ''}</span></div>${M.length ? html`<div class="kartlar">${M.map(m => html`<a class="kart-k" href="#${m.id}.simdi"><div class="kart-bas"><b>${m.ad}</b></div><ul class="kart-gundem">${m.ozet.paketler.length ? m.ozet.paketler.slice(0, 3).map(p => { const h = paketHali(p, { ekip: true, bugun: b }); return html`<li class="${h.gec ? 'gec' : ''}"><b>${ayi(p)}</b>${halRozeti(h)}<small>${h.soz}</small></li>`; }) : html`<li><small>Sırada hazırlanan ay yok</small></li>`}</ul>${m.ozet.paketler.length ? html`<dl class="bilgi"><div><dt>Onaylı yayın</dt><dd>${m.ozet.stok >= 1 ? `${Math.round(m.ozet.stok)} hafta yeter` : m.ozet.stok > 0 ? 'bir haftadan az' : (t => t ? `ilk yayın ${kisaTarih(t)}` : 'yok')(m.ozet.paketler.map(p => p.siradaki).filter(Boolean).sort()[0])}</dd></div></dl>` : ''}</a>`)}</div>${yakinlar}` : html`<p class="kuyu-bos">Markalar ve haftanın yayınları burada görünür.</p>`}`, 'acik');
}
/* ---- Aylık toplantı: markalar sırayla; geçen teslim, gelecek ayın gündemi, verilen yön ---- */
export function toplanti(s) {
  const M = siraMarka(s), n = Math.max(0, M.findIndex(m => m.id === s.toplantida)), m = M[n], yazildi = M.filter(x => x.ozet.toplanti.gelecek.yon).length;
  const liste = M.map((x, k) => { const t = x.ozet.toplanti, gec = gecikme(x, s.bugun); return html`<div class="satir ${k === n ? 'secili' : ''}"><button class="ic" data-is="toplantiGit" data-v="${x.id}" ${k === n ? 'aria-current=true' : ''}><span class="yazi-kol"><b>${x.ad}</b><small>${ayi(t.gelecek)}${gec ? ' · geciken iş var' : ''}</small></span></button><span class="deger">${t.gelecek.yon ? '✓' : ''}</span></div>`; });
  const olcu = M.map(x => x.ozet.toplanti.gecen?.olcu).filter(x => x?.gec != null), az = M.filter(x => x.ozet.stok < 2).length, uc = M.filter(x => x.ozet.toplanti.gecen?.tur > 2).length;
  const genel = [olcu.length && `Zamanında teslim: ${olcu.filter(x => !x.gec).length}/${olcu.length}`, az && `Onaylı yayını iki haftadan az: ${az} marka`, uc && `Üçüncü tura giren: ${uc} marka`].filter(Boolean);
  const sol = panel(s, 'Aylık toplantı', M.length ? `${yazildi}/${M.length}` : '', genel.length ? html`<ul class="toplanti-genel">${genel.map(x => html`<li>${x}</li>`)}</ul>` : '', html`<div class="govde toplanti-liste">${liste}</div>`, html`<a class="geri" href="#markalar"><span aria-hidden="true">←</span> Bütün markalar</a>`);
  if (!m) return iki(sol, html`<p class="kuyu-bos">Önce marka ekleyin.</p>`, 'acik');
  const { gecen: g, gelecek: y, olculer: O, yon: gy } = m.ozet.toplanti, o = g?.olcu, yol = (...p) => '#' + [m.id, ...p].join('.'), ort = k => { const l = O.map(x => x[k]).filter(x => x != null); return l.length ? l.reduce((a, b) => a + b) / l.length : null; };
  const say = (ad, v, alt) => html`<div><dt>${ad}</dt><dd>${v ?? '–'}</dd>${alt ? html`<small>${alt}</small>` : ''}</div>`, gunSay = v => v == null ? null : v < .5 ? 'aynı gün' : `${Math.round(v)} gün`, ortSoz = (k, f) => O.length > 1 && ort(k) != null ? `son ${O.length} ayda ortalama ${f(ort(k))}` : '';
  return iki(sol, html`<article class="toplanti" data-marka="${m.id}"><header><h2>${m.ad}</h2><span class="bosluk"></span><span class="soluk">${n + 1} / ${M.length}</span><button class="simge" data-is="toplantiGit" data-v="${M[(n - 1 + M.length) % M.length].id}" aria-label="Önceki marka">←</button><button class="simge" data-is="toplantiGit" data-v="${M[(n + 1) % M.length].id}" aria-label="Sonraki marka">→</button></header>
    ${(L => L.length ? html`<ul class="toplanti-gec">${L.map(p => html`<li><a href="${yol('icerik', p.ay)}">${ayi(p)}</a> ${paketHali(p, { ekip: true, bugun: s.bugun }).soz}</li>`)}</ul>` : '')(m.ozet.paketler.filter(p => paketHali(p, { ekip: true, bugun: s.bugun }).gec))}
    ${g ? html`<section><div class="levha-ad"><h3>Geçen teslim: ${ayAdi(g.ay)}</h3><a href="${yol('icerik', g.ay)}">Hepsini aç</a></div><div class="toplanti-serit">${g.kapaklar.map(k => html`<a href="${yol('icerik', k.id)}" aria-label="${k.baslik}">${kucuk(k.kapak)}</a>`)}</div>
      ${!o && !O.length && !g.tur ? '' : html`<dl class="sayilar">${say('Teslim', o?.gec == null ? null : o.gec ? `${o.gec} gün geç` : 'zamanında', ortSoz('gec', v => v < .5 ? 'zamanında' : `${Math.round(v)} gün geç`))}${say('Müşteri dönüşü', gunSay(o?.donus)?.replace(' gün', ' iş günü'), ortSoz('donus', v => `${Math.round(v)} iş günü`))}${say('Revizyon', o ? `${o.tur} tur` : g.tur ? `${g.tur} tur` : g.hal === 'onay' ? 'müşteride' : '0 tur', ortSoz('tur', v => `${v.toFixed(1).replace('.', ',')} tur`))}</dl>`}</section>` : ''}
    ${gy ? html`<section class="gecen-yon"><h3>${ayAdi(gy.ay)} için verilen yön</h3><p class="oku">${gy.yon}</p><span class="parcali" role="group" aria-label="Yön tuttu mu">${[['oldu', 'Oldu'], ['kismen', 'Kısmen'], ['olmadi', 'Olmadı']].map(([k, ad]) => html`<button data-is="yonSonuc" data-id="${m.id}" data-ay="${gy.ay}" data-v="${k}" aria-pressed="${String(gy.sonuc === k)}">${ad}</button>`)}</span></section>` : ''}
    ${m.ozet.toplanti.kararlar.length ? html`<section><div class="levha-ad"><h3>Geçerli kararlar</h3><a href="${yol('strateji')}">Stratejiyi aç</a></div><ul class="kararlar">${m.ozet.toplanti.kararlar.map(k => html`<li>${k}</li>`)}</ul></section>` : ''}
    <section><div class="levha-ad"><h3>Gelecek ay: ${ayAdi(y.ay)}</h3><a href="${yol('icerik', y.ay)}">Planı aç</a></div><p class="soluk">${y.teslim ? `Teslim ${gunAdi(y.teslim)}` : 'Teslim günü yazılmadı'}${y.toplam ? ` · ${y.toplam} içerik var` : ''}</p>
      <div class="toplanti-cift"><div class="toplanti-not"><label for="t-odak">Müşterinin notları</label><textarea id="t-odak" data-toplanti="odak" data-ay="${y.ay}" rows="4" placeholder="Lansman, fuar, öne çıkacak ürün">${y.odak}</textarea></div>
      <div class="toplanti-not"><label for="t-yon">Kreatif yön <small>müşteri görmez</small></label><textarea id="t-yon" data-toplanti="yon" data-ay="${y.ay}" rows="4" placeholder="Geçen aydan ne sürsün, ne değişsin; bu ay neyi deneyelim">${y.yon}</textarea></div></div>
      <p class="soluk" role="status" data-toplanti-durum>Yazdıkça kaydedilir; tasarımcı ayın sayfasında görür.</p></section></article>`, 'acik');
}
export function ekipSimdi(s) {
  const ilkLink = s.icerikler.some(i => i.durum === 'onayda') && !s.baglantilar.some(k => k.sonGiris);
  return anaEkran(s, html`<div class="araclar"><a class="dugme" href="#markalar">← Bütün markalar</a><button class="dugme ${ilkLink ? 'ana' : ''}" data-is="linkler">Müşteri linki</button><button class="dugme" data-is="markaDuzenle">Ayarlar</button></div>`);
}
