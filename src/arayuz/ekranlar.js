// Ekranlar. Hepsi durum -> HTML; olaylar uygulama.js'te.
import { html, ham, bellek, AYLAR, GUNLER, ayAdi, ayKay, tarih, kisaTarih, haftaGunu, yakin, gunFarki, saat, DURUM, TIP, durumEt } from './yardimci.js';
import { kucuk, sahne, telefonda } from './onizleme.js';
import { baglantiCoz } from '../baglanti.js';
import { yanitBekleyen, acilmayanlar, gundem, paketler, isareti, kilitli, notlari, revizyonHazir, gunu, isSirala, sadeAd, sorumluMu } from '../cekirdek.js';

/* ---- ortak parçalar: teklif-os düzeni. Solda açılır bölümlü panel, sağda etiketli önizleme alanı ---- */
export const kapali = new Set();
/** Her iç sayfanın başında duran geri yolu. Adres verilmezse ana sayfaya döner. */
export const geri = (s, ad = 'Ana sayfa', ...yol) => html`<a class="geri" href="${git(s, ...(yol.length ? yol : ['simdi']))}"><span aria-hidden="true">←</span> ${ad}</a>`;
export const sayfa = (baslik, sag, icerik, ek = '', ust = '') => html`<article class="sayfa ${ek}"><header class="sayfa-ust">${ust}<h1>${baslik}</h1><div class="sayfa-sag">${sag}</div></header>${icerik}</article>`;
export const bolum = (no, baslik, icerik, ozet = '') => html`<details class="bolum" data-b="${baslik}" ${kapali.has(baslik) ? '' : 'open'}><summary><h2>${baslik}</h2>${ozet === '' ? '' : html`<span class="ozet">${ozet}</span>`}</summary><div class="govde">${icerik}</div></details>`;
const panel = (s, baslik, rozet, arac, icerik) => html`<article class="sayfa panel"><header class="panel-ust">${geri(s)}<div class="panel-ad"><h1>${baslik}</h1>${rozet ? html`<span class="rozetcik">${rozet}</span>` : ''}</div>${arac}</header>${icerik}</article>`;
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
export const bosBolum = (s, k) => { const m = s.marka, dosya = s.teslimler.filter(t => !t.icerik); return k === 'strateji' ? !(m.odak?.length || m.sutunlar?.length || m.hesaplar?.length || m.kitle || m.ton || dosya.some(t => t.bolum === 'Strateji')) : k === 'dosyalar' ? !dosya.length && !s.donemler.some(d => d.klasor) : k === 'raporlar' ? !s.raporlar.length : false; };
export const bekleyenler = s => sirala(s.icerikler.filter(i => i.durum === 'onayda'));
/** Ayın müşterideki içerikleri ve bunlardan henüz bakılmayanlar. */
export const paketIci = (s, ay) => bekleyenler(s).filter(i => i.ay === ay);
export const bakilmayan = (s, ay) => paketIci(s, ay).filter(i => !isareti(i));
/** Sekmedeki sayı: müşteride onayını bekleyen, ekipte revizyonu süren ay. */
export const siradaPaket = s => gundem(s, s.bugun).filter(p => p.hal === (s.ekip ? 'revizyon' : 'onay')).length;
const kararEt = (s, i) => { const k = !s.ekip && s.ben.rol !== 'izle' && isareti(i); return k ? html`<span class="durum d-onayli">${k.tur === 'onay' ? 'Onayladınız' : 'Değişiklik istediniz'}</span>` : !s.ekip && s.ben.rol !== 'izle' && notlari(i).length ? html`<span class="durum d-onayda">Not var, karar bekliyor</span>` : durumEt(i.durum); };
/** Paketteki notlar, yazanların adıyla. Tek kişinin tek notunda ad tekrarlanmaz. */
const notOzeti = i => notlari(i).map(n => `${n.kim}: ${n.metin}`).join('\n');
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

/** Önümüzdeki yedi gün: yalnız müşterinin zaten görebildiği içerikler. */
export function haftaMetni(s) {
  const son = new Date(Date.parse(s.bugun) + 6 * 864e5).toISOString().slice(0, 10), l = sirala(s.icerikler.filter(i => i.tarih >= s.bugun && i.tarih <= son)), b = gundem(s, s.bugun).filter(p => p.hal === 'onay');
  const satirla = i => `• ${kisaTarih(i.tarih)} ${GUNLER[haftaGunu(i.tarih)]}${i.saat ? ' ' + i.saat : ''}: ${i.baslik}`, y = l.filter(i => i.durum === 'onayli');
  return [y.length ? 'Bu hafta yayımlanacaklar:\n' + y.map(satirla).join('\n') : 'Bu hafta için onaylı yayın yok.', b.length ? b.map(p => `${ayAdi(p.ay)} paketi onayınızı bekliyor (${p.onayda} içerik).`).join('\n') : 'Sizi bekleyen paket yok.'].join('\n\n');
}

/* ---- Paket: ayın nerede olduğu, tek cümleyle. Ana sayfa, ay ekranı ve ekip panosu aynı sözü kullanır ---- */
const kacGun = (p, bugun) => p.gun ? `${p.gun} gündür` : bugun;
export function paketHali(p, { ekip, izle, bugun }) {
  const kacinci = p.kullanilan ? `${p.kullanilan}. revizyon` : 'Revizyon', yayin = p.siradaki && yakin(p.siradaki, bugun), S = {
    hazirlik: ['taslak', 'Hazırlanıyor', [ekip && `${p.taslak} taslak`]],
    onay: ['onayda', ekip ? 'Müşteride' : izle ? 'Onayda' : 'Onayınızda', [p.kullanilan && `${kacinci} yapıldı`, kacGun(p, 'bugün gönderildi') + (p.gun ? ' bekliyor' : ''), p.bakilan ? `${p.bakilan}/${p.onayda} içeriğe bakıldı` : `${p.onayda} içerik`, p.son && `son bakan ${p.son.kim}, ${yakin(gunu(p.son.zaman), bugun)}`]],
    revizyon: ['revizyon', ekip ? 'Revizyon bizde' : 'Revizyonda', [ekip ? `${kacinci}` : `${kacinci} üzerinde çalışıyoruz`, kacGun(p, 'bugün başladı'), ekip && `${p.hazir}/${p.revizyon} hazır`]],
    onayli: ['onayli', 'Onaylandı', [p.bas && `onay ${yakin(gunu(p.bas), bugun)} geldi`, yayin && `ilk yayın ${yayin}`]],
    yayin: ['yayinda', 'Yayında', [`${p.yayinda}/${p.acik} yayımlandı`, yayin && `sıradaki ${yayin}`]],
    tamam: ['yayinda', 'Tamamlandı', [`${p.yayinda} içerik yayımlandı`]] }[p.hal];
  return { sinif: S[0], ad: S[1], soz: [...S[2], ekip && p.geciken && `${p.geciken} yayın işaretlenmedi`, ekip && p.taslak && p.hal !== 'hazirlik' && `${p.taslak} taslak gönderilmedi`].filter(Boolean).join(' · '), oran: p.hal === 'onay' && p.bakilan ? p.bakilan / p.onayda : p.hal === 'yayin' ? p.yayinda / p.acik : p.hal === 'revizyon' && ekip ? p.hazir / p.revizyon : null };
}
const halRozeti = h => html`<span class="durum d-${h.sinif}">${h.ad}</span>`;
/** Müşterinin pakette kaldığı yer. */
const paketeGir = (s, p) => { const k = bakilmayan(s, p.ay); return html`<a class="dugme ana" href="${git(s, 'karar', k.length ? k[0].id : p.ay)}">${!k.length ? (p.degisiklik ? 'Paketi gönder' : 'Yayın için onayla') : p.bakilan ? 'Devam et' : 'İncele'}</a>`; };
const paketEylemi = (s, p, ayda) => {
  if (!s.ekip) return p.hal === 'onay' && s.ben.rol !== 'izle' ? paketeGir(s, p) : '';
  const d = (is, ad, ana) => html`<button class="dugme ${ana ? 'ana' : ''}" data-is="${is}" data-id="${s.marka.id}" data-ay="${p.ay}">${ad}</button>`, ac = ad => html`<a class="dugme" href="${git(s, 'icerik', p.ay)}">${ad}</a>`;
  if (!ayda) return p.hal === 'onay' ? d('hatirlat', 'Hatırlat') : p.geciken ? d('yayinlaToplu', 'Yayımlananları işaretle') : p.hal === 'revizyon' ? ac('Revizyonu aç') : p.hal === 'hazirlik' ? ac('Planı aç') : '';
  return html`${p.hal === 'onay' ? html`${d('hatirlat', 'Hatırlat')}${d('paketKarar', 'Kararı ben gireyim')}` : ''}${p.geciken ? d('yayinlaToplu', 'Yayımlananları işaretle') : ''}${p.hal !== 'onay' && !p.yayinda && s.donemler.find(x => x.ay === p.ay)?.sonKarar ? d('paketGeri', 'Müşteriye geri aç') : ''}${p.revizyon || p.taslak ? d('gonderToplu', p.revizyon ? `Revizyonu gönder (${p.revizyon})` : `Onaya gönder (${p.taslak})`, p.hal !== 'onay') : ''}`;
};
/** Ana sayfadaki gündem: ay başına tek satır. Tekil içerik burada konuşulmaz. */
function gundemBolumu(s) {
  const L = gundem(s, s.bugun), once = ayKay(s.bugun.slice(0, 7), -1), rapor = [...s.raporlar].filter(x => x.ay >= once).sort((a, c) => c.ay.localeCompare(a.ay))[0], K = s.ekip ? s.baglantilar : [];
  const satirla = (ay, adres, h, eylem) => html`<li><a class="gundem-ay" href="${adres}">${ayAdi(ay)}</a>${halRozeti(h)}<span class="gundem-soz">${h.soz}${h.oran != null ? html`<i class="gundem-cizgi" aria-hidden="true"><u style="width:${Math.round(100 * h.oran)}%"></u></i>` : ''}</span><span class="gundem-eylem">${eylem}</span></li>`;
  const taslakR = s.ekip && rapor && rapor.durum !== 'yayinda';
  return html`<section class="gundem"><h2 class="ev-serit">Gündem</h2>${L.length || rapor ? html`<ul>${L.map(p => satirla(p.ay, git(s, 'icerik', p.ay), paketHali(p, { ekip: s.ekip, izle: s.ben.rol === 'izle', bugun: s.bugun }), paketEylemi(s, p)))}
    ${rapor ? satirla(rapor.ay, git(s, 'raporlar', rapor.id), { sinif: taslakR ? 'taslak' : 'yayinda', ad: taslakR ? 'Rapor taslak' : 'Rapor hazır', soz: taslakR ? 'yayımlanmadan önce kontrol bekliyor' : 'aylık sosyal medya raporu' }, html`<a class="dugme" href="${git(s, 'raporlar', rapor.id)}">Raporu aç</a>`) : ''}</ul>` : html`<p class="gundem-bos">${s.ekip ? html`Açık iş yok. <a href="${git(s, 'icerik')}">İçerik ekleyin</a>` : 'Şu an açık bir iş yok. Yeni ay hazırlanmaya başladığında burada göreceksiniz.'}</p>`}
    ${K.length ? html`<p class="gundem-alt">${K.map(k => `${k.ad} ${k.sonGiris ? `${yakin(k.sonGiris, s.bugun)} girdi` : 'hiç girmedi'}`).join(' · ')}</p>` : ''}</section>`;
}

/* ---- 00 Ana sayfa: Notion'daki "Social Media HUB" girişinin düzeni. Kapak, logo, başlık; solda üç büyük kart, sağda düğmeler, en altta harita ---- */
const gorseli = t => t.kapak || t.onKapak || baglantiCoz(t.url)?.kucuk;
function anaEkran(s, arac = '') {
  const m = s.marka, e = s.ekip, F = b => s.teslimler.filter(t => !t.icerik && dosyaBolumu(t) === b).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma));
  const G = sirala(s.icerikler).reverse().map(i => surumler(s, i).kapak).filter(t => t && gorseli(t)), aylar = [...new Set([...s.icerikler.map(i => i.ay), ...s.donemler.filter(d => d.klasor || d.odak).map(d => d.ay)])].sort().reverse(), son = aylar.includes(s.ay) ? s.ay : aylar[0];
  const kart = (ad, adres, alti, g) => html`<a class="ev-kart" href="${adres}"><span class="ev-kart-g">${g ? kucuk(g) : ''}</span><b>${ad}</b><small>${alti}</small></a>`;
  const arsiv = (yol, n) => { const b = ARSIV[yol], l = F(b[0]); return l.length || e ? kart(b[1], git(s, 'dosyalar', yol), l.length ? `${l.length} dosya` : 'Henüz boş', l.find(gorseli) || (l.length ? G[n] : null)) : ''; };
  const dugme = (ad, adres, sag = '', bosMu) => bosMu && !e ? '' : html`<a class="ev-dugme ${bosMu ? 'bos' : ''}" href="${adres}"><b>${ad}</b><small>${sag}</small></a>`;
  const dosya = t => html`<button class="ev-dugme" data-is="dosyaAc" data-id="${t.id}"><b>${t.baslik || baglantiCoz(t.url)?.ad}</b><small>${baglantiCoz(t.url)?.ad || ''}</small></button>`;
  const rapor = [...s.raporlar].sort((a, c) => c.ay.localeCompare(a.ay)), sunum = F('Sunum'), str = F('Strateji'), stratejiBos = !(m.odak?.length || m.sutunlar?.length || m.hesaplar?.length || m.kitle || m.ton);
  const dal = (ad, adres, l) => html`<li><a href="${adres}">${ad}</a>${l.length ? html`<ul>${l}</ul>` : ''}</li>`, yaprak = (ad, adres) => html`<li><a href="${adres}">${ad}</a></li>`, yaprakD = t => html`<li><button data-is="dosyaAc" data-id="${t.id}">${t.baslik || baglantiCoz(t.url)?.ad}</button></li>`;
  return html`<article class="ev"><div class="ev-kapak ${m.kapak || G.length ? '' : 'duz'}" aria-hidden="true">${m.kapak ? kucuk({ url: m.kapak }) : G.slice(0, 7).map(t => kucuk(t))}</div>
    <div class="ev-ic"><span class="ev-logo" aria-hidden="true">${m.logo ? kucuk({ url: m.logo }) : m.profilFoto ? html`<span class="kucuk"><img src="${m.profilFoto}" alt=""></span>` : m.ad.slice(0, 1).toLocaleUpperCase('tr')}</span>
    <header class="ev-bas"><h1>${m.ad} - Social Media HUB</h1>${arac}</header>
    ${gundemBolumu(s)}
    <div class="ev-iki"><section><h2 class="ev-serit">Aylık İçerik</h2><div class="ev-kartlar">${kart('Aylık İçerik Planları', git(s, 'icerik', ...(son ? [son] : [])), son ? ayAdi(son) : 'Henüz boş', G[0])}${arsiv('cekim', 1)}${arsiv('materyal', 2)}</div>
      ${aylar.length > 1 ? html`<nav class="ev-aylar" aria-label="Aylar">${aylar.slice(0, 6).map(a => html`<a href="${git(s, 'icerik', a)}">${ayAdi(a)}</a>`)}</nav>` : ''}</section>
    <section><h2 class="ev-serit">Strateji</h2><nav class="ev-dugmeler" aria-label="Strateji">${dugme('Sunumlar', git(s, 'dosyalar', 'sunum'), sunum.length || '', !sunum.length)}${dugme('İçerik Stratejisi', git(s, 'strateji'), '', stratejiBos)}${str.slice(0, 5).map(dosya)}${dugme('Takvim', git(s, 'takvim'))}${dugme('Raporlar', git(s, 'raporlar'), rapor[0] ? ayAdi(rapor[0].ay) : '', !rapor.length)}</nav></section></div>
    <details class="ev-harita"><summary>HUB haritası</summary><ul>${dal('Aylık İçerik Planları', git(s, 'icerik'), aylar.map(a => yaprak(ayAdi(a), git(s, 'icerik', a))))}${dal('Strateji', git(s, 'strateji'), str.map(yaprakD))}${Object.entries(ARSIV).map(([k, [b, ad]]) => { const l = F(b); return l.length ? dal(ad, git(s, 'dosyalar', k), l.map(yaprakD)) : ''; })}${rapor.length ? dal('Raporlar', git(s, 'raporlar'), rapor.map(r => yaprak(ayAdi(r.ay), git(s, 'raporlar', r.id)))) : ''}${dal('Takvim', git(s, 'takvim'), [])}</ul></details></div></article>`;
}

export const simdi = s => anaEkran(s);

/* ---- Karar: müşteri paketin içeriklerine tek tek bakar, hepsi bitince paketi bir kez gönderir ---- */
export function karar(s, id) {
  const i = id && s.icerikler.find(x => x.id === id), ayMi = /^\d{4}-\d\d$/.test(id || ''), ilk = gundem(s, s.bugun).find(p => p.hal === 'onay');
  if (i) return detay(s, i, i.durum === 'onayda' ? paketIci(s, i.ay) : null);
  const p = ayMi ? paketler(s, s.bugun).find(x => x.ay === id) : ilk;
  if (id && !ayMi) return html`<div class="karsila sakin"><div><p class="buyuk">Bu içerik artık burada değil</p><p>Geri çekilmiş ya da silinmiş olabilir.</p><a class="dugme ana iri" href="${ilk ? git(s, 'karar', ilk.ay) : git(s, 'simdi')}">${ilk ? `${ayAdi(ilk.ay)} paketine dön` : 'Ana sayfaya dön'}</a></div></div>`;
  if (!p || p.hal !== 'onay') { const h = p && paketHali(p, { bugun: s.bugun }); return html`<div class="karsila sakin"><div><p class="buyuk">${s.gonderildi && s.gonderildi === p?.ay ? (p.hal === 'revizyon' ? 'Paket bize ulaştı. Teşekkürler.' : `${ayAdi(p.ay)} yayın için onaylandı. Teşekkürler.`) : p ? `${ayAdi(p.ay)}: ${h.ad}` : 'Sizi bekleyen paket yok'}</p><p>${p?.hal === 'revizyon' ? 'Notlarınızın hepsini birlikte çalışıyoruz. Bitince paket yeniden onayınıza gelecek.' : p ? 'Bütün içerikler onaylı. Yayın takvimine göre paylaşılacak.' : ''}</p><a class="dugme ana iri" href="${git(s, 'simdi')}">Ana sayfaya dön</a></div></div>`; }
  return paketOzeti(s, p);
}
function paketOzeti(s, p) {
  const L = paketIci(s, p.ay), kalan = bakilmayan(s, p.ay), D = L.filter(i => isareti(i)?.tur === 'revizyon'), O = L.filter(i => isareti(i)?.tur === 'onay'), hak = s.marka.revizyonHakki, izle = s.ben.rol === 'izle' || s.ekip;
  const grup = (ad, l, deger) => l.length ? html`<section><h2>${ad} <small>${l.length}</small></h2>${l.map(i => icerikSatiri(s, i, deger, 'karar', notOzeti(i)))}</section>` : '';
  const yayina = !kalan.length && !D.length, soz = yayina ? `${L.length} içerik bu hâliyle yayına girecek.` : hak && p.kullanilan >= hak ? `Bu ay için ${hak} revizyon paketi kullanıldı. Notlarınız yine iletilir; nasıl ilerleyeceğimizi birlikte konuşuruz.` : `Bütün değişiklikleri tek seferde çalışacağız. Bu, ${hak > 1 ? `${hak} revizyon hakkınızdan ${['birincisi', 'ikincisi', 'üçüncüsü'][p.kullanilan] || 'sonuncusu'}` : `bu ayın ${p.kullanilan + 1}. revizyonu`}.`;
  return html`<div class="paket"><header>${geri(s)}<h1>${ayAdi(p.ay)} paketi</h1><p>${kalan.length ? (kalan.length === L.length ? `${L.length} içerik. Her birini onaylayın ya da değişiklik notu bırakın; hepsi bitince paketi bir kez gönderirsiniz.` : `${L.length} içeriğin ${L.length - kalan.length} tanesine baktınız. ${p.son ? `En son ${p.son.kim} baktı, ${saat(p.son.zaman)}. ` : ''}Siz ya da ekibinizden biri buradan devam edebilir.`) : yayina ? 'Hepsini onayladınız, değişiklik isteğiniz yok. Yayına girecek içerikler aşağıda; ayı tek seferde onaylayın.' : 'Hepsine baktınız. Göndermeden önce değişiklik isteklerinizi son bir kez gözden geçirin.'}</p></header>
    ${grup('Bakmadıklarınız', kalan, 'Bak')}${grup('Değişiklik istedikleriniz', D, 'Değiştir')}${O.length ? html`<section><h2>Onayladıklarınız <small>${O.length}</small></h2><p class="soluk onayli-soz">Bu hâliyle yayına girecek. Değişmesi gereken bir şey olursa bize yazın.</p><div class="levhalar onayli-dizi">${O.map(i => levha(s, i, 'karar', html`<span>${i.tarih ? `${kisaTarih(i.tarih)}${i.saat ? ' ' + i.saat : ''}` : 'tarih yok'}</span><span class="onay-im">✓ Onaylandı</span>`))}</div></section>` : ''}
    ${izle ? '' : html`<footer class="karar-bar">${kalan.length ? html`<a class="dugme ana" href="${git(s, 'karar', kalan[0].id)}">${kalan.length === L.length ? 'İncelemeye başla' : `Kalan ${kalan.length} içeriğe bak`}</a>` : html`<p>${soz}</p><button class="dugme ana" data-is="paketGonder" data-ay="${p.ay}">${yayina ? 'Yayın için onayla' : 'Paketi gönder'}</button>`}</footer>`}</div>`;
}

const OLAY = { geriAl: 'kararını geri aldı', gonderim: 'onaya gönderdi', surum: 'yeni sürüm ekledi', durum: 'durumu değiştirdi', yenidenOnay: 'yeniden onaya aldı', cozuldu: 'notu yanıtlandı saydı', onay: 'onayladı', revizyon: 'revizyon istedi', yorum: '' };
/** Görsel üstündeki işaretler, sürüm içinde sırayla numaralı. */
const isaretler = (olay, v) => olay.filter(o => o.nokta && o.surum === v).map((o, k) => ({ ...o, no: k + 1 }));
export function detay(s, i, sira) {
  const v = surumler(s, i), secili = Math.min(s.surum || v.son, v.son), liste = v.al(secili), n = sira ? sira.findIndex(x => x.id === i.id) : -1;
  const kilit = !s.ekip && s.ben.rol !== 'izle' && kilitli(i), kararli = s.ben.rol !== 'izle' && i.durum === 'onayda' && !kilit, isr = isareti(i), eski = secili < v.son;
  const olay = s.olaylar.filter(o => o.icerik === i.id).sort((a, b) => a.zaman.localeCompare(b.zaman));
  const M = s.ekip && s.duzen !== false, isaret = isaretler(olay, secili), revIste = !s.ekip && kararli && !eski && isr?.tur !== 'revizyon' && acikIsaret(s, i, v.son).length, notlu = !s.ekip && kararli && (acikIsaret(s, i, v.son).length || notlari(i).length), iste = notlu && isr?.tur !== 'revizyon';
  let no = 0; const benimNot = (!s.ekip && notlari(i).find(n => n.benim)?.metin) || '';
  return html`<div class="iki detay ${M ? 'ekipli' : ''}"><aside class="sayfa panel">
      <header class="panel-ust"><div class="panel-ad"><h1>${i.baslik}</h1>${kararEt(s, i)}</div><p class="soluk">${TIP[i.tip]}${i.sutun ? ' · ' + i.sutun : ''}</p>
      ${M ? html`<div class="ekip-eylem"><button class="dugme" data-is="icerikDuzenle" data-id="${i.id}">Düzenle</button>
        ${i.durum === 'revizyon' ? html`<button class="dugme ana" data-is="teslimEkle" data-id="${i.id}" data-yeni="1">+ Yeni sürüm (v${v.son + 1})</button>` : ''}
        ${i.durum === 'onayda' ? html`<button class="dugme" data-is="onayKaydet" data-id="${i.id}">Kararı ben gireyim</button><button class="dugme" data-is="durum" data-id="${i.id}" data-v="taslak">Geri çek</button>` : ''}
        ${i.durum === 'onayli' ? html`<button class="dugme ana" data-is="yayinla" data-id="${i.id}">Yayımlandı</button>` : ''}
        ${i.durum === 'yayinda' ? html`<button class="dugme" data-is="durum" data-id="${i.id}" data-v="onayda">Yeniden onaya al</button>` : ''}</div>${i.durum === 'taslak' || i.durum === 'revizyon' ? html`<p class="soluk paket-notu">${i.durum === 'revizyon' ? 'Yeni sürüm müşteriye revizyon paketiyle birlikte gider.' : 'Müşteriye ayın paketiyle birlikte gider.'} <a href="${git(s, 'icerik', i.ay)}">${ayAdi(i.ay)} paketi</a></p>` : isr ? html`<p class="soluk paket-notu">${isr.adina || isr.kim} ${isr.tur === 'onay' ? 'onay işaretledi' : 'değişiklik istedi'}. Paket gönderilince kesinleşir.</p>` : ''}` : ''}</header>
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
        : html`<button class="dugme ${iste ? 'ana' : ''}" data-is="revizyon" data-id="${i.id}" aria-pressed="${String(isr?.tur === 'revizyon')}">${isr?.tur === 'revizyon' ? '✓ Değişiklik istediniz' : `Değişiklik iste${revIste ? ` (${revIste} işaret)` : ''}`}</button><button class="dugme ${notlu || isr ? '' : 'ana'}" data-is="onayla" data-id="${i.id}" aria-disabled="${String(!!notlu)}" aria-pressed="${String(isr?.tur === 'onay')}">${isr?.tur === 'onay' ? '✓ Onayladınız' : 'Yayın için onayla'}</button>`}</div>` : kilit ? html`<div class="karar-bar"><p class="onay-im">✓ Onaylandı, yayına girecek</p>${(k => html`<a class="dugme" href="${git(s, 'karar', k ? k.id : i.ay)}">${k ? 'Sıradakine bak' : 'Pakete dön'}</a>`)(bakilmayan(s, i.ay)[0])}</div>` : !s.ekip && i.durum === 'revizyon' ? html`<p class="paket-notu soluk">Bu içerik revizyonda. Ayın bütün değişiklikleri birlikte tamamlanıp tek paket olarak onayınıza gelecek.</p>` : ''}
    </aside>
    <section class="kuyu detay-sol" aria-label="Önizleme">
      <div class="detay-bar">${(([ad, ...y]) => html`<a class="dugme" href="${git(s, ...y)}" aria-label="${ad}, geri dön">←<span class="geri-ad"> ${ad}</span></a>`)(sira ? [`${ayAdi(i.ay)} paketi`, 'karar', i.ay] : GELDI[s.geldi?.[0]] ? [GELDI[s.geldi[0]], ...s.geldi] : [ayAdi(i.ay), 'icerik', i.ay])}
        ${v.son > 1 ? html`<span class="parcali">${Array.from({ length: v.son }, (_, k) => html`<button data-is="surum" data-v="${k + 1}" aria-pressed="${String(k + 1 === secili)}">v${k + 1}</button>`)}</span>` : ''}
        ${v.son ? html`<span class="parcali"><button data-is="gorunum" data-v="dosya" aria-pressed="${String(s.gorunum !== 'telefon')}">Dosya</button><button data-is="gorunum" data-v="telefon" aria-pressed="${String(s.gorunum === 'telefon')}">Akışta</button></span>` : ''}
        <span class="bosluk"></span>${n >= 0 && sira.length > 1 ? html`<span class="soluk">İçerik ${n + 1} / ${sira.length}</span><a class="dugme simge" aria-label="Önceki içerik" href="${git(s, 'karar', sira[(n - 1 + sira.length) % sira.length].id)}">←</a><a class="dugme simge" aria-label="Sonraki içerik" href="${git(s, 'karar', sira[(n + 1) % sira.length].id)}">→</a>` : ''}</div>
      ${M && !v.son ? html`<div class="kare kart"><p>Bu içeriğin görseli henüz eklenmedi.</p><button class="dugme ana" data-is="teslimEkle" data-id="${i.id}">+ Dosya linki</button></div>` : s.gorunum === 'telefon' ? telefonda(i, liste, s.marka) : sahne(liste, i.tip, isaret, s.ben.rol !== 'izle' && !eski && (kararli || s.ekip && ['onayli', 'revizyon'].includes(i.durum)))}
      ${M && v.son ? html`<div class="ekip-dosya"><button class="dugme" data-is="teslimEkle" data-id="${i.id}">+ Dosya linki</button>${i.durum !== 'revizyon' ? html`<button class="dugme" data-is="teslimEkle" data-id="${i.id}" data-yeni="1">+ Yeni sürüm (v${v.son + 1})</button>` : ''}
        ${liste.map((t, k) => html`<button class="yazi" data-is="teslimDuzenle" data-id="${t.id}">${k + 1}. dosya${t.kirik ? ' · müşteride açılmadı' : t.erisim === 'kapali' ? ' · paylaşıma kapalı' : ''}</button>`)}<button class="yazi" data-is="denetleHepsi" data-id="${i.id}">Erişimi denetle</button></div>` : ''}
    </section></div>`;
}

/** İçerik başka bir ekrandan açıldıysa geri düğmesi oraya döner. */
const GELDI = { simdi: 'Ana sayfa', takvim: 'Takvim', raporlar: 'Rapor' };

/* ---- 01 İçerik ---- */
export function icerik(s) {
  const ay = s.ay, l = sirala(s.icerikler.filter(i => i.ay === ay)), d = s.donemler.find(x => x.ay === ay) || {};
  const pk = paketler(s, s.bugun).find(p => p.ay === ay), ph = pk && paketHali(pk, { ekip: s.ekip, izle: s.ben.rol === 'izle', bugun: s.bugun });
  const hedef = s.marka.aylikHedef || {}, H = Object.entries(hedef).filter(([, n]) => +n);
  const izgara = s.kip === 'izgara', tablo = s.ekip && s.kip === 'tablo';
  const arac = html`<div class="araclar">${aySec(s, icerikAylari(s))}<span class="parcali"><button data-is="kip" data-v="liste" aria-pressed="${String(!izgara && !tablo)}">Görseller</button><button data-is="kip" data-v="izgara" aria-pressed="${String(izgara)}">Profil ızgarası</button>${s.ekip ? html`<button data-is="kip" data-v="tablo" aria-pressed="${String(tablo)}">Tablo</button>` : ''}</span></div>
    ${s.ekip ? html`<div class="araclar"><button class="dugme" data-is="icerikEkle">+ İçerik</button><button class="dugme" data-is="toplu">Toplu ekle</button>${s.demo ? '' : html`<button class="dugme" data-is="planAl">Drive’dan planı al</button>`}</div>` : ''}`;
  const say = s.ekip && l.length && H.length ? H.map(([k, n]) => [k, n, l.filter(i => i.tip === k).length]) : [];
  const paketCubugu = pk ? html`<div class="ay-paket">${halRozeti(ph)}<span class="gundem-soz">${ph.soz}</span><span class="bosluk"></span>${paketEylemi(s, pk, true)}</div>` : '';
  const notlu = s.ekip ? yanitBekleyen(s.olaylar).filter(o => l.some(i => i.id === o.icerik && !['revizyon', 'onayda'].includes(i.durum))) : [], rev = s.ekip ? l.filter(i => i.durum === 'revizyon') : [], sonNot = i => s.olaylar.filter(o => o.icerik === i.id && o.tur === 'revizyon').sort((a, c) => a.zaman.localeCompare(c.zaman)).pop()?.metin;
  const kirikler = acilmayanlar(s.teslimler), acilmaz = s.ekip ? l.filter(i => kirikler.has(i.id)) : [];
  // Ekibin çalışma listesi: paketteki bütün değişiklik notları alt alta.
  const calisma = s.ekip ? html`${rev.length ? kume('Revizyon listesi', html`<div class="ay-liste">${rev.map(i => icerikSatiri(s, i, revizyonHazir(i) ? html`<b>Hazır</b>` : 'Yapılacak', 'icerik', sonNot(i)))}</div>`) : ''}${notlu.length ? kume('Onayla gelen notlar', html`<div class="ay-liste">${notlu.map(o => icerikSatiri(s, l.find(i => i.id === o.icerik), 'Yanıtla', 'icerik', o.metin))}</div>`) : ''}${acilmaz.length ? kume('Müşteride açılmayan dosyalar', html`<div class="ay-liste">${acilmaz.map(i => icerikSatiri(s, i, 'Paylaşımı kontrol et'))}</div>`) : ''}` : '';
  const ust = d.odak || s.ekip || say.length ? html`<div class="ay-bilgi">${d.odak ? html`<p class="oku">${d.odak}</p>` : ''}${s.ekip ? html`<button class="yazi" data-is="odak">${d.odak || d.klasor ? 'Düzenle' : '+ Ayın odağı'}</button>` : ''}<span class="bosluk"></span>${say.map(([k, n, v]) => html`<span class="rozetcik ${v < n ? 'eksik' : ''}">${TIP[k] || k} ${v}/${n}</span>`)}</div>` : '';
  const yok = l.length || d.klasor ? '' : s.ekip ? bos(`${ayAdi(ay)} henüz boş.`, '', html`<div class="araclar">${s.demo ? html`<button class="dugme ana" data-is="toplu">Toplu ekle</button>` : html`<button class="dugme ana" data-is="planAl">Drive’dan planı al</button>`}${yakinAy(s, icerikAylari(s), 'icerik')}</div>`) : bos(`${ayAdi(ay)} planı hazırlanıyor.`, '', yakinAy(s, icerikAylari(s), 'icerik'));
  const hepsi = izgara ? sirala(s.icerikler.filter(i => i.tip !== 'story' && i.ay <= ay)).reverse() : [];
  const sag = tablo ? ayTablosu(s, l) : izgara ? html`<div class="izgara-sar"><div class="izgara-ust"><i>${s.marka.ad[0]}</i><div><b>${s.marka.hesap || s.marka.ad}</b></div></div>${hepsi.length ? html`<div class="izgara">${hepsi.slice(0, 60).map(i => html`<a href="${git(s, 'icerik', i.id)}" class="${i.durum === 'yayinda' ? '' : 'planli'}" aria-label="${i.baslik}, ${DURUM[i.durum]}">${kucuk(surumler(s, i).kapak)}<span>${i.tarih ? kisaTarih(i.tarih) : DURUM[i.durum]}</span></a>`)}</div>` : bos('Izgarada gösterilecek içerik yok.')}</div>`
    : html`${calisma}${l.length ? (rev.length || notlu.length || acilmaz.length ? kume('Bütün içerikler', levhalar(s, l)) : levhalar(s, l)) : ''}${d.klasor ? kume('Plan klasörü', sahne([planKlasoru(d)], '')) : ''}`;
  return html`<div class="tek"><header class="tek-ust">${geri(s)}<h1>İçerik</h1>${arac}</header>${paketCubugu}${ust}<section class="kuyu" aria-label="Ayın içerikleri">${yok || sag}</section></div>`;
}
const KAYITSIZ = html`Kaydedilmedi. <button class="yazi" data-is="hucreDene">Tekrar dene</button>`;
/** Aynı hücreyi bu sırada başkası değiştirdiyse hangisinin kalacağını kullanıcı seçer. */
export const kayitsiz = c => c === undefined ? KAYITSIZ : html`Başkası bunu “${String(c || 'boş').slice(0, 80)}” yaptı. <button class="yazi" data-is="hucreDene">Benimkini yaz</button> <button class="yazi" data-is="hucreBirak">Onunkini al</button>`;
/** Ayın sorumlusu yazılmamış içerikleri; kaydedilmeyi bekleyen ad yazılmış sayılır. */
export const sorumlusuz = s => s.icerikler.filter(i => i.ay === s.ay && !i.sorumlu && !s.hucre?.[i.id]?.sorumlu);
// Ayın bütün metin ve tarihleri tek ekranda yazılır; her hücre çıkınca kaydedilir.
const ayTablosu = (s, l) => l.length ? html`<p class="levha-ad ay-ust"><span>Kendiliğinden kaydedilir</span><button class="dugme" data-is="sorumluAta" ${sorumlusuz(s).length ? '' : ham('hidden')}>Boş olanların sorumlusu</button></p><datalist id="ekip-adlari">${ekipAdlari(s).map(x => html`<option value="${x}">`)}</datalist><div class="ay-tablo">${l.map(i => { const y = s.hucre?.[i.id] || {}, g = k => s.gorulen?.[i.id]?.[k] ?? i[k] ?? '', h = (k, tip, ad, ek = '') => html`<input type="${tip}" ${ek} data-hucre="${k}" data-gorulen="${g(k)}" value="${y[k] ?? i[k] ?? ''}" aria-label="${ad}: ${i.baslik}">`;
  return html`<div class="ay-satir" data-id="${i.id}"><a href="${git(s, 'icerik', i.id)}" aria-label="${i.baslik} içeriğini aç">${kucuk(surumler(s, i).kapak)}</a><div class="ay-kunye">${h('baslik', 'text', 'Başlık')}<div>${h('tarih', 'date', 'Yayın tarihi')}${h('saat', 'time', 'Saat')}<select data-hucre="tip" data-gorulen="${g('tip')}" aria-label="Tür: ${i.baslik}">${Object.entries(TIP).map(([k, ad]) => html`<option value="${k}" ${k === (y.tip ?? i.tip) ? ham('selected') : ''}>${ad}</option>`)}</select></div><div class="ay-durum">${durumEt(i.durum)}${h('sorumlu', 'text', 'Sorumlu', ham('list="ekip-adlari" placeholder="Sorumlu" autocomplete="off"'))}<small role="status" class="${Object.keys(y).length ? 'uyari' : ''}">${Object.keys(y).length ? kayitsiz(Object.values(s.cakis?.[i.id] || {})[0]) : ''}</small></div></div><textarea data-hucre="metin" data-gorulen="${g('metin')}" rows="4" placeholder="Metin" aria-label="Metin: ${i.baslik}">${y.metin ?? i.metin ?? ''}</textarea></div>`; })}</div>` : html`<p class="kuyu-bos">Bu ay boş. “Toplu ekle” ile başlayın.</p>`;
const icerikAylari = s => [...new Set([...s.icerikler.map(i => i.ay), ...s.donemler.filter(d => d.klasor || d.odak).map(d => d.ay)])].filter(Boolean).sort();
const takvimAylari = s => [...new Set([...s.icerikler, ...s.etkinlikler].flatMap(x => [x.tarih, x.bitis]).filter(Boolean).map(t => t.slice(0, 7)))].sort();
/** Müşteride oklar dolu ayların dışına çıkmaz; ekip boş aya da geçip plan yapabilir. */
const aySec = (s, dolu) => { const b = s.bugun.slice(0, 7), A = [...dolu, b].sort(), son = n => !s.ekip && (n < 0 ? s.ay <= A[0] : s.ay >= A.at(-1)), ok = (n, ad, im) => html`<button class="simge" data-is="ay" data-n="${n}" aria-label="${ad}" ${son(n) ? ham('disabled') : ''}>${im}</button>`; return html`<span class="ay-sec">${ok(-1, 'Önceki ay', '←')}<b>${ayAdi(s.ay)}</b>${ok(1, 'Sonraki ay', '→')}</span>`; };
/** Boş aydan en yakın dolu aya tek dokunuşla dönülür. */
const yakinAy = (s, dolu, ekran) => { const n = a => +a.slice(0, 4) * 12 + +a.slice(5), y = dolu.filter(a => a !== s.ay).sort((a, c) => Math.abs(n(a) - n(s.ay)) - Math.abs(n(c) - n(s.ay)))[0]; return y ? html`<a class="dugme" href="${git(s, ekran, y)}">${ayAdi(y)} ${ekran === 'takvim' ? 'takvimini' : 'planını'} aç</a>` : ''; };

/* ---- 02 Takvim ---- */
export function takvim(s) {
  const ay = s.ay, ilk = ay + '-01', gun = new Date(Date.UTC(+ay.slice(0, 4), +ay.slice(5), 0)).getUTCDate(), on = haftaGunu(ilk);
  const T = n => ay + '-' + String(n).padStart(2, '0'), E = s.etkinlikler, belirsiz = E.filter(e => !e.tarih);
  const gunluk = t => ({ i: sirala(s.icerikler.filter(x => x.tarih === t)), e: E.filter(x => x.tarih && x.tarih <= t && (x.bitis || x.tarih) >= t) });
  const etk = e => html`<button class="etk" data-is="${s.ekip ? 'etkinlikDuzenle' : 'etkinlik'}" data-id="${e.id}">${e.ad}</button>`;
  const ic = i => html`<a class="ic ${i.durum}" draggable="${String(s.ekip && i.durum !== 'yayinda')}" data-tasi="${i.id}" href="${git(s, 'icerik', i.id)}">${kucuk(surumler(s, i).kapak)}<span>${i.saat ? i.saat + ' ' : ''}${i.baslik}</span>${durumEt(i.durum)}</a>`;
  const G = Array.from({ length: gun }, (_, k) => ({ n: k + 1, t: T(k + 1), ...gunluk(T(k + 1)) }));
  const gecen = ay === s.bugun.slice(0, 7) ? G.filter(g => g.t < s.bugun && (g.i.length || g.e.length)).length : 0;
  return sayfa('Takvim', html`${s.ekip ? html`<button class="dugme" data-is="etkinlikEkle">+ Etkinlik</button>` : ''}${aySec(s, takvimAylari(s))}`, html`<div class="takvim ${gecen && !s.gecmis ? 'kisa' : ''}">${gecen && !s.gecmis ? html`<button class="dugme gecen" data-is="gecmis">Geçen günler (${gecen})</button>` : ''}<div class="gun-ad">${GUNLER.map(g => html`<span>${g}</span>`)}</div><div class="gunler">${Array.from({ length: on }, () => html`<div class="gun dis"></div>`)}${G.map(g => html`<div class="gun ${g.t === s.bugun ? 'bugun' : g.t < s.bugun ? 'gecmis' : ''} ${g.i.length || g.e.length ? '' : 'bosgun'}" data-gun="${g.t}">${s.ekip ? html`<button class="gun-no" data-is="icerikEkle" data-tarih="${g.t}" aria-label="${tarih(g.t)} gününe içerik ekle">${g.n}<em>${GUNLER[haftaGunu(g.t)]}</em><i>+</i></button>` : html`<b>${g.n}<em>${GUNLER[haftaGunu(g.t)]}</em></b>`}${g.e.map(etk)}${g.i.map(ic)}</div>`)}</div>
      ${G.every(g => !g.i.length && !g.e.length) ? html`<p class="soluk bos-ay">Bu ay için planlanmış bir şey yok. ${yakinAy(s, takvimAylari(s), 'takvim')}</p>` : ''}</div>
      ${belirsiz.length ? bolum(1, 'Tarihi kesinleşmeyenler', html`${belirsiz.map(e => html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>${e.ad}</b><small>${e.yer || ''}</small></span></span><span class="deger">${e.belirsiz}${s.ekip ? html` <button class="yazi" data-is="etkinlikDuzenle" data-id="${e.id}">Düzenle</button>` : ''}</span></div>`)}`) : ''}`, '', geri(s));
}

/* ---- 03 Strateji ---- */
export function strateji(s) {
  const m = s.marka, B = [], e = s.ekip, odak = m.odak || [], sutun = m.sutunlar || []; let no = 0;
  const don = s.icerikler.filter(i => i.sutun && i.ay >= ayKay(s.bugun.slice(0, 7), -2) && i.ay <= s.bugun.slice(0, 7));
  const dos = dosyaListesi(s, 'strateji'), sec = dos.find(t => t.id === s.dosya) || dos[0];
  if (odak.length) B.push(bolum(++no, 'Odak konular', odak.map(o => satir({ ic: html`<span class="yazi-kol"><b>${o.ad}</b>${o.not ? html`<small>${o.not}</small>` : ''}</span>`, deger: o.donem || '' }))));
  if (m.kitle) B.push(bolum(++no, 'Hedef kitle', html`<p class="oku">${m.kitle}</p>`));
  if (m.ton) B.push(bolum(++no, 'Dil ve ton', html`<p class="oku">${m.ton}</p>`));
  if ((m.hesaplar || []).length) B.push(bolum(++no, 'Hesaplar', m.hesaplar.map(h => satir({ ic: html`<span class="yazi-kol"><b>${h.ad}</b>${h.not ? html`<small>${h.not}</small>` : ''}</span>`, deger: h.platform || '' }))));
  if (dos.length) B.push(bolum(++no, 'Strateji dosyaları', dos.map(t => dosyaSatiri(t, e, dos.length > 1 && t === sec))));
  if (!no && !sutun.length) B.push(bos(e ? 'Strateji henüz yazılmadı.' : 'Strateji hazırlanıyor.', e ? 'Odak konular ve içerik sütunları yeterli bir başlangıçtır. Boş bölümler müşteriye görünmez.' : '', e ? html`<button class="dugme ana" data-is="strateji">Stratejiyi yaz</button>` : ''));
  const sag = html`${sutun.length ? html`<p class="levha-ad"><b>İçerik sütunları</b><span>${don.length ? `son 3 ay, ${don.length} içerik` : 'hedefler'}</span></p><div class="kartlar">${sutun.map(o => { const p = don.length ? Math.round(100 * don.filter(i => i.sutun === o.ad).length / don.length) : null;
    return html`<div class="kart-k"><div class="kart-bas"><b>${o.ad}</b>${p ?? o.hedef ? html`<strong>%${p ?? o.hedef}</strong>` : ''}</div>${p != null && o.hedef ? html`<span class="olcek" role="img" aria-label="Gerçekleşen yüzde ${p}, hedef yüzde ${o.hedef}"><i style="width:${p}%"></i><u style="left:${o.hedef}%"></u></span><small>Hedef %${o.hedef}</small>` : ''}${o.not ? html`<p>${o.not}</p>` : ''}</div>`; })}</div>` : ''}
    ${sec ? dosyaGorunumu(dos, sec, false, e) : ''}${!sutun.length && !dos.length ? html`<p class="kuyu-bos">İçerik sütunları ve strateji dosyası burada görünür.</p>` : ''}`;
  return iki(panel(s, 'Strateji', '', e && (no || sutun.length) ? html`<div class="araclar"><button class="dugme" data-is="strateji">Düzenle</button></div>` : '', B), sag, 'acik');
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
  const D = s.teslimler.filter(t => !t.icerik).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma)); if (ekran === 'strateji') return D.filter(t => t.bolum === 'Strateji');
  const ars = ekran === 'dosyalar' && ARSIV[s.yol[1]]; if (ars) return D.filter(t => dosyaBolumu(t) === ars[0]);
  return [...BOLUMLER.flatMap(b => D.filter(t => dosyaBolumu(t) === b)), ...s.donemler.filter(d => d.klasor).sort((a, b) => b.ay.localeCompare(a.ay)).map(planKlasoru)];
}
/** Büyük önizleme: adı, kaynağı ve yanında önceki / sonraki dosya. */
export const dosyaGorunumu = (L, t, kapat, ekip) => { const n = L.findIndex(x => x.id === t.id), ad = baglantiCoz(t.url)?.ad;
  return html`<div class="dosya-bar"><b>${t.baslik || ad}</b><span class="soluk">${ad}${t.olusturma ? ' · ' + kisaTarih(t.olusturma) : ''}</span><span class="bosluk"></span>${ekip && t.olusturma ? html`<button class="yazi" data-is="teslimDuzenle" data-id="${t.id}">Düzenle</button>` : ''}${L.length > 1 ? html`<span class="soluk">${n + 1} / ${L.length}</span><button class="simge" data-is="dosyaGit" data-yon="-1" aria-label="Önceki dosya">←</button><button class="simge" data-is="dosyaGit" data-yon="1" aria-label="Sonraki dosya">→</button>` : ''}${kapat ? html`<button class="simge" data-kapat aria-label="Kapat">×</button>` : ''}</div><div class="klasor">${sahne([t], '')}</div>`; };
export function dosyalar(s) {
  const ars = ARSIV[s.yol[1]], L = dosyaListesi(s, 'dosyalar'), D = L.filter(t => t.olusturma), B = [], sec = L.find(t => t.id === s.dosya) || [...D].sort((a, c) => String(c.olusturma).localeCompare(a.olusturma))[0] || L[0]; let no = 0;
  for (const b of BOLUMLER) { const l = D.filter(t => dosyaBolumu(t) === b); if (l.length) B.push(bolum(++no, b, l.map(t => dosyaSatiri(t, s.ekip, t === sec)))); }
  const kl = L.filter(t => !t.olusturma); if (kl.length) B.push(bolum(++no, 'Aylık plan klasörleri', kl.map(t => dosyaSatiri(t, false, t === sec))));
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
    const ic = html`<span class="yazi-kol"><b>${YAP[x.ne](x)}</b><small>${paketli ? `${n + 1} içerik` : html`${x.baslik}${n ? ` ve ${n} içerik daha` : ''}`} · ${x.m.ad}${kim ? ' · ' + kim : ''}${x.ne === 'onay' && bek ? ` · ${bek} gündür müşteride` : ''}</small>${x.metin && !paketli ? html`<span class="alinti">${x.kim}: ${x.metin}</span>` : ''}</span>`;
    const git = paketli ? yol(x.m, 'icerik', x.ay) : n ? yol(x.m, 'simdi') : yol(x.m, 'icerik', x.id), gun = x.tarih && gunFarki(x.tarih, b);
    if (x.ne === 'onay') return html`<div class="satir"><a class="ic" href="${git}">${ic}</a><span class="deger"><button class="dugme" data-is="hatirlat" data-id="${x.m.id}" data-ay="${x.ay}">Hatırlat</button></span></div>`;
    return satir({ git, ic, deger: !x.tarih ? 'tarih yok' : x.gec ? html`<b>${gun} gün gecikti</b>` : html`<b>${yakin(x.tarih, b)}</b><small>${gun ? kisaTarih(x.tarih) + ' yayını' : x.saat || ''}</small>` });
  }), 8);
}
export function pano(s) {
  const M = s.markalar.filter(m => !m.arsiv), A = s.markalar.filter(m => m.arsiv), b = s.bugun, is = [], yol = (m, ...p) => '#' + [m.id, ...p].join('.');
  const topla = k => M.flatMap(m => (m.ozet[k] || []).map(x => ({ ...x, m })));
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
    ${benim && sahipsiz.length ? html`<details class="devami kalir"><summary>Sorumlusu olmayan ${sahipsiz.length} içerik</summary>${isSatirlari(sahipsiz, b, yol)}</details>` : ''}`, benim || !sahipsiz.length ? '' : `${sahipsiz.length} sorumlusuz`));
  if (is.length) B.push(bolum(++no, 'Takip', kirp(is.map(x => satir({ git: x.g, ic: html`<span class="yazi-kol"><b>${x.t}</b><small>${x.m.ad}</small></span>`, deger: 'Aç' })), 8)));
  if (A.length) B.push(bolum(++no, 'Arşiv', A.map(m => satir({ ic: html`<b>${m.ad}</b>`, deger: html`<button class="dugme" data-is="arsivdenCikar" data-id="${m.id}">Arşivden çıkar</button>` }))));
  if (!M.length) B.push(bos('Buradan başlayın.', 'Marka ekleyin, ayın içeriklerini liste olarak yapıştırın, onaya gönderin. Her gün yapılacaklar bu sütunda toplanır.', html`<button class="dugme ana" data-is="markaDuzenle" data-yeni="1">+ İlk markayı ekle</button>`));
  // Bütün markaların sıradaki yayınları, görselleriyle: eksik görsel ve onaysız yayın buradan seçilir.
  const sira = topla('siradakiler').sort((a, c) => (a.tarih + (a.saat || '')).localeCompare(c.tarih + (c.saat || ''))).slice(0, 12);
  const yakinlar = sira.length ? html`<p class="levha-ad"><b>Sıradaki yayınlar</b></p><div class="levhalar">${sira.map(x => html`<a class="levha" href="${yol(x.m, 'icerik', x.id)}"><span class="levha-g">${kucuk(x.kapak)}</span><b class="levha-is">${x.baslik}</b><span class="levha-alt">${durumEt(x.durum)}<span>${kisaTarih(x.tarih)} · ${x.m.ad}</span></span></a>`)}</div>` : html`<p class="levha-ad"><b>Sıradaki yayınlar</b></p><p class="soluk">Tarihi yaklaşan içerik yok. Plan ekledikçe görselleri burada sıralanır.</p>`;
  return iki(panel('Bugün', tarih(b), M.length ? html`<span class="parcali" role="group" aria-label="Kimin işleri">${[['herkes', 'Herkes'], ['benim', 'Benim işlerim']].map(([k, ad]) => html`<button data-is="isler" data-v="${k}" aria-pressed="${String(benim === (k === 'benim'))}">${ad}</button>`)}</span>` : '', B),
    html`<div class="levha-ad"><b>Markalar</b>${M.length ? html`<button class="dugme" data-is="markaDuzenle" data-yeni="1">+ Marka</button>` : ''}</div>${M.length ? html`<div class="kartlar">${M.map(m => html`<a class="kart-k" href="#${m.id}.simdi"><div class="kart-bas"><b>${m.ad}</b></div><ul class="kart-gundem">${m.ozet.paketler.length ? m.ozet.paketler.slice(0, 3).map(p => { const h = paketHali(p, { ekip: true, bugun: b }); return html`<li><b>${ayi(p)}</b>${halRozeti(h)}<small>${h.soz}</small></li>`; }) : html`<li><small>Açık ay yok</small></li>`}</ul><dl class="bilgi"><div><dt>Sıradaki yayın</dt><dd>${m.ozet.siradaki ? kisaTarih(m.ozet.siradaki) : 'plan yok'}</dd></div><div><dt>Müşteri girişi</dt><dd>${m.sonGiris ? yakin(m.sonGiris, b) : 'hiç girmedi'}</dd></div></dl></a>`)}</div>${yakinlar}` : html`<p class="kuyu-bos">Markalar ve sıradaki yayınların görselleri burada görünür.</p>`}`, 'acik');
}
export function ekipSimdi(s) {
  const ilkLink = s.icerikler.some(i => i.durum === 'onayda') && !s.baglantilar.some(k => k.sonGiris);
  return anaEkran(s, html`<div class="araclar"><a class="dugme" href="#markalar">← Bütün markalar</a><button class="dugme ${ilkLink ? 'ana' : ''}" data-is="linkler">Müşteri linki</button><button class="dugme" data-is="hafta">Haftalık mesaj</button><button class="dugme" data-is="markaDuzenle">Ayarlar</button></div>`);
}
