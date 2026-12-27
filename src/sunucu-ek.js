// Rapor motorunun sunucu uçları ve günlük işi. Demo aynı kodu sahte Instagram yanıtlarıyla çalıştırır.
import { Hata, gunu } from './cekirdek.js';
import { d1Depo } from './depo.js';
import { AY, HESAP, ayEkle, birlestirVeri, hesapTemizle, icerikTemizle, igKodu, istanbul } from './rapor/sema.js';
import { raporHazirla, yayinKopyasi } from './rapor/analiz.js';
import { ButceBitti, gorselAl, hesapBilgisi, hesapCek, hesapSemasi, hikayeCek, icerikCek, jetonYenile, kitleCek, metaIstemcisi } from './rapor/meta.js';
import { sifreCoz, sifreHazir, sifrele } from './rapor/sifre.js';

const yok = (k, m, kod = 400) => { if (!k) throw new Hata(kod, m); };
const kimlikli = (marka, ay) => marka + ':' + ay, bosVeri = (marka, ay) => ({ id: kimlikli(marka, ay), marka, ay, hesap: {}, icerikler: [] });
const veriAl = async (depo, marka, ay) => (await depo.al('raporveri', kimlikli(marka, ay))) || bosVeri(marka, ay);
const dolu = v => !!v && (Object.keys(v.hesap).length > 0 || v.icerikler.length > 0);
/** Anahtarın kendisi hiçbir yanıtta yer almaz. */
const acikBag = b => (b ? { hesap: b.hesap, bitis: b.bitis, zaman: b.zaman, gunluk: b.gunluk || null, hata: b.hata || null } : null);

/* ---- rapor üretimi ---- */
async function uret({ depo, marka, ay, simdi, veri, getir, butce }) {
  const V = await depo.liste('raporveri', { marka: marka.id }), n = V.findIndex(v => v.ay === ay); veri ||= V[n]; yok(dolu(veri), 'Bu ay için veri yok. Önce Instagram’dan alın, CSV yükleyin ya da elle girin.');
  const [icerikler, teslimler, etkinlikler, donemler, eski] = await Promise.all([...['icerik', 'teslim', 'etkinlik', 'donem'].map(t => depo.liste(t, { marka: marka.id })), depo.al('rapor', kimlikli(marka.id, ay))]);
  const hesapla = () => raporHazirla({ marka, ay, veri, gecmis: V.filter(v => v.ay !== ay), icerikler, teslimler, etkinlikler, donemler, simdi });
  let sonuc = hesapla(); const yazilacak = [];
  if (getir) {
    const eksik = veri.icerikler.filter(i => sonuc.gorselGerek.includes(i.id) && i.gorsel && !i.gid);
    for (const i of eksik) { const g = await gorselAl(i.gorsel, getir, butce); if (g) { i.gid = i.id; yazilacak.push(['raporgorsel', { id: marka.id + ':' + i.id, marka: marka.id, gid: i.id, g }]); } }
    if (yazilacak.length) { sonuc = hesapla(); yazilacak.push(['raporveri', veri]); }
  }
  delete sonuc.gorselGerek;
  const r = { olusturma: simdi, durum: 'taslak', duzen: {}, ...(eski || {}), id: kimlikli(marka.id, ay), marka: marka.id, ay, sonuc, guncel: simdi, rv: (eski?.rv || 0) + 1 };
  await depo.yazToplu([...yazilacak, ['rapor', r]]); return r;
}

/* ---- Instagram'dan bir ay ---- */
async function istemci({ env, bag, getir, butce }) {
  yok(bag, 'Önce Instagram hesabını bağlayın.'); yok(sifreHazir(env), 'Sunucuda IG_SIFRE tanımlı değil. Kurulum belgesindeki rapor adımına bakın.');
  const jeton = await sifreCoz(env, bag.sifreli, bag.marka); yok(jeton, 'Kayıtlı anahtar okunamadı (IG_SIFRE değişmiş olabilir). Hesabı yeniden bağlayın.', 409);
  return metaIstemcisi({ jeton, getir, butce, surum: env.IG_SURUM || undefined });
}
async function ayCek({ depo, al, marka, ay, simdi }) {
  let veri = await veriAl(depo, marka, ay); const buAy = istanbul(simdi).ay, eski = veri.cekim, devam = eski && !eski.bitti && Date.parse(simdi) - Date.parse(eski.basla) < 36e5 * 20;
  const cekim = { basla: devam ? eski.basla : simdi, zaman: simdi, bitti: false, hesap: devam && eski.hesap, kalan: 0 }, uyari = new Set(devam ? veri.uyarilar : []);
  try {
    if (!cekim.hesap) {
      const h = await hesapCek(al, ay, simdi); h.uyari.forEach(x => uyari.add(x));
      const b = await hesapBilgisi(al), ek = {};
      // Takipçi sayısının geçmişi sorulamaz: günlük iş kaydetmediyse yalnız yeni biten ay için bugünkü sayı, tarihiyle yazılır.
      if (typeof b.followers_count === 'number' && (ay === buAy || (ay === ayEkle(buAy, -1) && !veri.hesap.takipci))) h.hesap.takipci = { d: b.followers_count, ...(ay === buAy ? {} : { not: istanbul(simdi).tarih.split('-').reverse().join('.') + ' sayısı' }) };
      if (ay >= ayEkle(buAy, -1)) { const k = await kitleCek(al, simdi); if (k) ek.kitle = k; }
      veri = birlestirVeri(veri, { hesap: hesapSemasi(h.hesap, simdi), ...ek }); cekim.hesap = true;
    }
    const atla = new Set(devam ? veri.icerikler.filter(i => i.z >= cekim.basla).flatMap(i => [i.id, igKodu(i.url)]).filter(Boolean) : []), y = await icerikCek(al, ay, simdi, atla);
    veri = birlestirVeri(veri, { icerikler: y.icerikler }); y.uyari.forEach(x => uyari.add(x)); cekim.kalan = y.kalan; cekim.bitti = !y.kalan;
  } catch (e) { if (!(e instanceof ButceBitti)) throw e; }
  veri = { ...veri, cekim, uyarilar: [...uyari] }; await depo.yaz('raporveri', veri); return veri;
}

/** @param ek {getir?} demo ve testler dış isteği buradan değiştirir */
export const uzantilar = (env, ctx, ek = {}) => [async ({ depo, kim, yontem, p, govde, simdi, ekip, markaDenetle }) => {
  if (p[0] !== 'rapor') return undefined;
  const getir = ek.getir || ((...a) => fetch(...a)), butce = { ag: 45 };
  // Müşteri: yalnız yayımlanmış kopyada geçen görseller.
  if (yontem === 'GET' && p[2] === 'gorseller') {
    const r = await depo.al('rapor', p[1]); yok(r && (ekip || (r.marka === kim.marka && r.durum === 'yayinda' && r.yayin)), 'Bulunamadı', 404); await markaDenetle(r.marka);
    const kim2 = x => (x?.slaytlar || []).flatMap(s => s.icerikler || []).map(i => i.g?.gid).filter(Boolean), idler = [...new Set([...kim2(r.yayin), ...(ekip ? kim2(r.sonuc) : [])])].slice(0, 12);
    const l = await Promise.all(idler.map(id => depo.al('raporgorsel', r.marka + ':' + id))); return Object.fromEntries(l.filter(Boolean).map(x => [x.gid, x.g]));
  }
  yok(ekip, 'Bulunamadı', 404);
  const ayiDenetle = () => { yok(AY.test(govde.ay || ''), 'Ay geçersiz'); yok(govde.ay <= istanbul(simdi).ay, 'Gelecek ay için veri olmaz'); return govde.ay; };

  if (yontem === 'GET' && p[1] === 'kaynak' && p[2]) {
    await markaDenetle(p[2]); const [b, V] = await Promise.all([depo.al('iganahtar', p[2]), depo.liste('raporveri', { marka: p[2] })]);
    return { sifreHazir: sifreHazir(env), bag: acikBag(b), aylar: V.filter(dolu).map(v => ({ ay: v.ay, hesap: v.hesap, icerik: v.icerikler.length, kaynaklar: [...new Set([...Object.values(v.hesap).map(x => x.k), ...v.icerikler.flatMap(i => Object.values(i.m).map(x => x[1]))])], cekim: v.cekim || null })).sort((a, c) => c.ay.localeCompare(a.ay)) };
  }
  if (yontem === 'POST' && p[1] === 'bagla') {
    const m = await markaDenetle(govde.marka), jeton = String(govde.anahtar || '').trim(); yok(sifreHazir(env), 'Sunucuda IG_SIFRE tanımlı değil. Kurulum belgesindeki rapor adımına bakın.'); yok(/^[\w-]{20,600}$/.test(jeton), 'Anahtar eksik ya da hatalı görünüyor. Tamamını kopyalayın.');
    let b; try { b = await hesapBilgisi(metaIstemcisi({ jeton, getir, butce, surum: env.IG_SURUM || undefined })); } catch (e) { throw new Hata(400, e.message); }
    yok(b.username, 'Instagram hesap adını vermedi. Anahtarın profesyonel bir hesaba ait olduğunu kontrol edin.');
    const ad = m.hesap?.replace(/^@/, '').toLowerCase(); yok(!ad || ad === b.username.toLowerCase() || govde.yine, `Anahtar @${b.username} hesabına ait; markada @${ad} yazıyor. Doğruysa “Yine de bağla”yı işaretleyin.`, 409);
    // Bitişi yanıtta gelmez; panelden üretilen anahtar 60 gün geçerlidir ve zamanı gelince kendiliğinden yenilenir.
    const kayit = { id: m.id, marka: m.id, sifreli: await sifrele(env, jeton, m.id), hesap: b.username, bitis: new Date(Date.parse(simdi) + 60 * 864e5).toISOString(), zaman: simdi, yenilendi: simdi, baglayan: kim.ad };
    await depo.yaz('iganahtar', kayit); if (!m.hesap) await depo.yaz('marka', { ...m, hesap: b.username }); return acikBag(kayit);
  }
  if (yontem === 'POST' && p[1] === 'ayir') { const m = await markaDenetle(govde.marka); await depo.sil('iganahtar', m.id); return { tamam: true }; }
  if (yontem === 'POST' && p[1] === 'cek') {
    const m = await markaDenetle(govde.marka), ay = ayiDenetle(), bag = await depo.al('iganahtar', m.id), al = await istemci({ env, bag, getir, butce });
    try { const v = await ayCek({ depo, al, marka: m.id, ay, simdi }); if (bag.hata) await depo.yaz('iganahtar', { ...bag, hata: null }); return { bitti: v.cekim.bitti, kalan: v.cekim.kalan, icerik: v.icerikler.length }; }
    catch (e) { if (e.kod === 190) await depo.yaz('iganahtar', { ...bag, hata: e.message }); if (e instanceof Hata) throw e; if (e.kod === undefined) console.error(e); throw new Hata(502, e.kod !== undefined ? e.message : 'Instagram verisi okunamadı.'); }
  }
  if (yontem === 'POST' && p[1] === 'veri') {
    // CSV ve elle giriş. Satırlar kendi ayına dağıtılır; hesap değerleri seçilen aya yazılır.
    const m = await markaDenetle(govde.marka), ay = ayiDenetle(), k = govde.k === 'csv' ? 'csv' : 'elle'; yok(!govde.icerikler || (Array.isArray(govde.icerikler) && govde.icerikler.length <= 2000), 'Dosyada çok fazla satır var');
    const V = new Map((await depo.liste('raporveri', { marka: m.id })).map(v => [v.ay, v])), al = a => V.get(a) || bosVeri(m.id, a), degisen = new Set();
    const koy = (a, y) => { V.set(a, birlestirVeri(al(a), y)); degisen.add(a); };
    const h = hesapTemizle(govde.hesap, k, simdi); if (Object.keys(h).length) koy(ay, { hesap: h });
    // Elle girilen değer boşaltılırsa kalkar; başka kaynaktan gelen değer silinmez.
    if (k === 'elle') for (const ad of Object.keys(HESAP)) if (govde.hesap?.[ad] === null && al(ay).hesap[ad]?.k === 'elle') { const v = structuredClone(al(ay)); delete v.hesap[ad]; V.set(ay, v); degisen.add(ay); }
    const G = {}; let n = 0; for (const x of govde.icerikler || []) { const i = icerikTemizle(x, k, simdi); if (i && i.tarih <= gunu(simdi)) { (G[i.tarih.slice(0, 7)] ||= []).push(i); n++; } }
    yok(Object.keys(G).length <= 24, 'Dosya 24 aydan uzun; bölerek yükleyin'); for (const [a, icerikler] of Object.entries(G)) koy(a, { icerikler });
    yok(degisen.size, 'Kaydedilecek değer yok'); await depo.yazToplu([...degisen].map(a => ['raporveri', V.get(a)])); return { aylar: [...degisen].sort(), icerik: n };
  }
  if (yontem === 'POST' && p[1] === 'uret') { const m = await markaDenetle(govde.marka); return uret({ depo, marka: m, ay: ayiDenetle(), simdi, getir, butce }); }

  const r = p[1] && await depo.al('rapor', p[1]); yok(r, 'Rapor bulunamadı', 404); await markaDenetle(r.marka);
  const yaz = async y => { const v = { ...y, rv: (r.rv || 0) + 1 }; yok(await depo.yazKosullu('rapor', v, r.rv), 'Rapor az önce değişti. Son hâlini görüp tekrar deneyin.', 409); return v; };
  if (yontem === 'PUT') {
    const d = { ...r.duzen }, sinirli = (o, n) => Object.fromEntries(Object.entries(o || {}).slice(0, 80).map(([k, v]) => [k.slice(0, 40), n(v)]).filter(x => x[1] != null)), metin = u => v => (v == null || v === '' ? null : String(v).slice(0, u));
    if (govde.sira) d.sira = [].concat(govde.sira).map(String).slice(0, 30);
    if (govde.gizli) d.gizli = Object.fromEntries(Object.entries({ ...d.gizli, ...sinirli(govde.gizli, v => !!v) }).filter(x => x[1]));
    // Boş gönderilen başlık ve yorum kalkar, kuralın yazdığı geri gelir.
    for (const [ad, u] of [['baslik', 240], ['yorum', 700]]) if (govde[ad]) d[ad] = Object.fromEntries(Object.entries({ ...d[ad], ...Object.fromEntries(Object.entries(govde[ad]).slice(0, 30).map(([k, v]) => [k.slice(0, 40), metin(u)(v)])) }).filter(x => x[1]));
    if (govde.cumle) { d.cumle = { ...d.cumle }; for (const [k, v] of Object.entries(govde.cumle).slice(0, 80)) { if (!v) delete d.cumle[k]; else d.cumle[k.slice(0, 60)] = { ...(v.metin != null ? { metin: String(v.metin).slice(0, 600), asil: String(v.asil || '').slice(0, 600) } : {}), ...(v.gizli ? { gizli: true } : {}) }; } }
    return yaz({ ...r, duzen: d, ...('icNot' in govde ? { icNot: String(govde.icNot || '').slice(0, 4000) } : {}), guncel: simdi });
  }
  if (yontem === 'POST' && p[2] === 'yayimla') { yok(!r.sonuc.kismi || govde.yine, 'Ay henüz bitmedi; sayılar değişecek. Yine de yayımlamak için onaylayın.', 409); return yaz({ ...r, durum: 'yayinda', yayin: yayinKopyasi(r, simdi), yayimlayan: kim.ad, guncel: simdi }); }
  if (yontem === 'POST' && p[2] === 'geri') return yaz({ ...r, durum: 'taslak', guncel: simdi });
  if (yontem === 'DELETE') { yok(r.durum !== 'yayinda', 'Önce yayından kaldırın', 409); await depo.sil('rapor', r.id); return { tamam: true }; }
  throw new Hata(404, 'Bulunamadı');
}];

/** Ücretsiz planda çalışma başına 50 sorgu var; her çağrı sayılır. */
function sayan(depo, b) {
  const s = { ...depo }; for (const ad of ['al', 'liste', 'yaz', 'yazKosullu', 'sil']) s[ad] = (...a) => { b.db--; return depo[ad](...a); };
  s.yazToplu = l => { b.db -= l.length; return depo.yazToplu(l); }; return s;
}
/**
 * Günlük iş. Her gün: takipçi sayısı, açık hikâyeler, anahtar yenileme. Ayın 3–12'si: önceki ay ve taslak rapor.
 * Bir çalışmaya sığmayan marka sonraki çalışmaya kalır. Günde birden çok çalışması güvenlidir.
 */
export async function zamanli(env, ek = {}) {
  if (!env.DB && !ek.depo) return { atlandi: 'veritabanı yok' }; if (!sifreHazir(env)) return { atlandi: 'IG_SIFRE yok' };
  const simdi = ek.simdi || new Date().toISOString(), { tarih, ay: buAy } = istanbul(simdi), gun = +tarih.slice(8), onceki = ayEkle(buAy, -1), butce = { ag: 45, db: 46 }, getir = ek.getir || ((...a) => fetch(...a));
  const depo = sayan(ek.depo || d1Depo(env.DB), butce), sonuc = { gunluk: [], rapor: [], hata: [], kaldi: [] };
  const M = new Map((await depo.liste('marka')).map(m => [m.id, m])), B = (await depo.liste('iganahtar')).filter(b => M.has(b.marka) && !M.get(b.marka).arsiv).sort((a, c) => String(a.gunluk || '').localeCompare(c.gunluk || '')), hazir = [];

  for (const b of B) {
    if (butce.ag < 6 || butce.db < 8) { sonuc.kaldi.push(b.marka); continue; }
    try {
      let al = await istemci({ env, bag: b, getir, butce }), y = { ...b };
      if (Date.parse(simdi) - Date.parse(b.gunluk || 0) > 5 * 36e5) {
        const yaz = [];
        if (Date.parse(b.bitis) - Date.parse(simdi) < 25 * 864e5 && Date.parse(simdi) - Date.parse(b.yenilendi) > 25 * 36e5) {
          const j = await jetonYenile(al, simdi); if (j) { y = { ...y, sifreli: await sifrele(env, j.jeton, b.marka), bitis: j.bitis, yenilendi: simdi }; await depo.yaz('iganahtar', y); al = await istemci({ env, bag: y, getir, butce }); }
        }
        const h = await hesapBilgisi(al), H = await hikayeCek(al, simdi), D = {};
        if (typeof h.followers_count === 'number') { D[buAy] = { hesap: hesapSemasi({ takipci: h.followers_count }, simdi) }; if (gun === 1) D[onceki] = D[buAy]; }
        for (const [a, icerikler] of Object.entries(H)) D[a] = { ...D[a], icerikler };
        for (const [a, d] of Object.entries(D)) yaz.push(['raporveri', birlestirVeri(await veriAl(depo, b.marka, a), d)]);
        y = { ...y, hesap: h.username || y.hesap, gunluk: simdi, hata: null }; await depo.yazToplu([...yaz, ['iganahtar', y]]); sonuc.gunluk.push(b.marka);
      }
      hazir.push({ b: y, al });
    } catch (e) { sonuc.hata.push({ marka: b.marka, hata: e.message }); if (butce.db > 0) await depo.yaz('iganahtar', { ...b, hata: e instanceof ButceBitti ? b.hata || null : e.message }); }
  }
  // Son günlerin verisi 48 saate kadar gecikebilir; bu yüzden ayın 3'ünden önce çekilmez.
  if (gun >= 3 && gun <= 12) for (const { b, al } of hazir) {
    if (butce.ag < 12 || butce.db < 14) { sonuc.kaldi.push(b.marka); continue; }
    try {
      const v = await depo.al('raporveri', kimlikli(b.marka, onceki)); if (v?.cekim?.bitti && v.cekim.taslak) continue;
      const y = v?.cekim?.bitti ? v : await ayCek({ depo, al, marka: b.marka, ay: onceki, simdi }); if (!y.cekim.bitti) { sonuc.kaldi.push(b.marka); continue; }
      const r = await depo.al('rapor', kimlikli(b.marka, onceki)); if (r?.durum !== 'yayinda' && dolu(y)) { await uret({ depo, marka: M.get(b.marka), ay: onceki, simdi, getir, butce }); sonuc.rapor.push(b.marka); }
      const son = await veriAl(depo, b.marka, onceki); await depo.yaz('raporveri', { ...son, cekim: { ...son.cekim, taslak: true } });
    } catch (e) { sonuc.hata.push({ marka: b.marka, hata: e.message }); if (butce.db > 0) await depo.yaz('iganahtar', { ...b, hata: e instanceof ButceBitti ? null : e.message }); }
  }
  return sonuc;
}
