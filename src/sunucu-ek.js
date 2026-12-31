// Rapor motorunun sunucu uçları ve günlük işi. Demo aynı kodu sahte Instagram yanıtlarıyla çalıştırır.
import { Hata, gunu } from './cekirdek.js';
import { d1Depo } from './depo.js';
import { AY, EKSIK_AY, HESAP, ayEkle, birlestirVeri, cekimKesin, hesapTemizle, icerikTemizle, igKodu, istanbul, kesinlesir, reklamTemizle } from './rapor/sema.js';
import { raporHazirla, yayinKopyasi } from './rapor/analiz.js';
import { ButceBitti, fbHesaplari, gorselAl, hesapBilgisi, hesapCek, hesapSemasi, hikayeCek, icerikCek, jetonYenile, kitleCek, metaIstemcisi, reklamCek, reklamHesaplari, dusenGun } from './rapor/meta.js';
import { sifreCoz, sifreHazir, sifrele } from './rapor/sifre.js';
import { DONUS, UYGULAMA, imzaCoz, imzala, izinAdresi, koduCevir, gizliDene, uygulamaAl } from './rapor/baglan.js';

const yok = (k, m, kod = 400) => { if (!k) throw new Hata(kod, m); };
const kimlikli = (marka, ay) => marka + ':' + ay, bosVeri = (marka, ay) => ({ id: kimlikli(marka, ay), marka, ay, hesap: {}, icerikler: [] });
const veriAl = async (depo, marka, ay) => (await depo.al('raporveri', kimlikli(marka, ay))) || bosVeri(marka, ay);
const dolu = v => !!v && (Object.keys(v.hesap).length > 0 || v.icerikler.length > 0 || v.reklamlar?.length > 0);
/** Ay verisi hep son hâlinin üstüne birleştirilir; bu arada elle girilen değer kaybolmaz. */
async function veriYaz(depo, marka, ay, degistir, eski) {
  for (let n = 0; n < 4; n++) {
    const e = eski !== undefined && !n ? eski : await depo.al('raporveri', kimlikli(marka, ay)), v = { ...degistir(e || bosVeri(marka, ay)), rv: (e?.rv || 0) + 1 };
    if (!e) { await depo.yaz('raporveri', v); return v; } if (await depo.yazKosullu('raporveri', v, e.rv)) return v;
  }
  throw new Hata(409, 'Bu ayın verisi az önce değişti. Tekrar deneyin.');
}
/** Bağlantı kaydı yalnız okunduğu hâlin üstüne yazılır: kaldırılan geri gelmez, yeni bağlananın üstüne eskisi yazılmaz. Olmadıysa null. */
async function bagYaz(depo, b, ek) { const v = { ...b, ...ek, rv: (b.rv || 0) + 1 }; return await depo.yazKosullu('iganahtar', v, b.rv) ? v : null; }
/** Anahtarın kendisi hiçbir yanıtta yer almaz. */
const acikBag = b => (b ? { hesap: b.hesap, bitis: b.bitis, zaman: b.zaman, gunluk: b.gunluk || null, hata: b.hata || null, gecmis: b.gecmis || [], reklam: b.igId ? !!b.rek?.length : null } : null);

const KURULU = 'Instagram bağlantısının kurulumu eksik (IG_SIFRE). Kurulum belgesindeki rapor adımını tamamlayın.';
/** Anahtarı doğrular, şifreler, kaydeder; son üç ayı alınacaklara yazar. Hem anahtar yapıştırma hem “Instagram ile bağlan” buradan geçer. */
async function bagla({ env, depo, m, jeton, bitis, fb = jeton.startsWith('EAA'), baglayan, simdi, getir, butce, yine }) {
  const surum = env.IG_SURUM || undefined, marka = m.hesap?.replace(/^@/, '').toLowerCase(); let b, igId = null, rek = [];
  try {
    if (fb) {
      const L = await fbHesaplari(metaIstemcisi({ jeton, fb: true, getir, butce, surum })), h = L.length === 1 ? L[0] : L.find(x => x.username?.toLowerCase() === marka);
      yok(h, `Bu izin birden çok hesabı kapsıyor (${L.slice(0, 8).map(x => '@' + x.username).join(', ')}). ${marka ? `Markada @${marka} yazıyor.` : ''} Marka ayarına doğru hesap adını yazıp yeniden bağlanın.`, 409); igId = String(h.id); rek = await reklamHesaplari(metaIstemcisi({ jeton, fb: true, getir, butce, surum }));
    }
    b = await hesapBilgisi(metaIstemcisi({ jeton, hesapId: igId, getir, butce, surum }));
  } catch (e) { if (e instanceof Hata) throw e; throw new Hata(400, e.message); }
  yok(b.username, 'Instagram hesap adını vermedi. Hesabın profesyonel (işletme ya da içerik üretici) olduğunu kontrol edin.');
  const ad = marka; yok(!ad || ad === b.username.toLowerCase() || yine, `Instagram’da açık olan hesap @${b.username}; markada @${ad} yazıyor. Doğru hesaba geçip tekrar deneyin ya da marka ayarındaki hesap adını düzeltin.`, 409);
  // Yapıştırılan anahtarda bitiş gelmez; 60 gün sayılır ve zamanı gelince kendiliğinden yenilenir.
  const buAy = istanbul(simdi).ay, kayit = { id: m.id, marka: m.id, sifreli: await sifrele(env, jeton, m.id), hesap: b.username, ...(igId ? { igId, rek } : {}), bitis: igId ? bitis || null : bitis || new Date(Date.parse(simdi) + 60 * 864e5).toISOString(), zaman: simdi, yenilendi: simdi, baglayan, gecmis: [-1, -2, -3].map(n => ayEkle(buAy, n)), rv: 1 + Math.floor(Math.random() * 2 ** 40) };
  await depo.yaz('iganahtar', kayit);
  // Instagram yanıtı beklenirken yazılan strateji ezilmez.
  const g = m.hesap ? null : await depo.al('marka', m.id); if (g && !g.hesap) await depo.yazKosullu('marka', { ...g, hesap: b.username, rv: (g.rv || 0) + 1 }, g.rv); return acikBag(kayit);
}
/** Alınan ay bekleyenlerden düşer. Bu arada kayıt değiştiyse son hâline yazılır. */
async function gecmistenDus(depo, marka, ay) { for (let n = 0; n < 3; n++) { const b = await depo.al('iganahtar', marka); if (!b?.gecmis?.includes(ay) || await bagYaz(depo, b, { gecmis: b.gecmis.filter(x => x !== ay) })) return; } }

/**
 * “Instagram ile bağlan”ın iki adresi. /ig/bagla: imzalı bağlantıyı Instagram'ın izin ekranına götürür. /ig/donus: dönen kodu anahtara çevirir.
 * Dönüş yalnız akışı başlatan tarayıcıda tamamlanır (çerez) ve yalnız o markanın hesabını kabul eder.
 * @returns {git, cerez} yönlendirme ya da {tamam, mesaj, marka, ekip}
 */
export async function igYolu({ env, depo, url, cerez, simdi = new Date().toISOString(), getir = (...a) => fetch(...a) }) {
  const t = Date.parse(simdi), q = url.searchParams, olmadi = (mesaj, v) => ({ tamam: false, mesaj, marka: v?.m, ekip: v?.e }); if (!sifreHazir(env)) return olmadi(KURULU);
  const u = await uygulamaAl(env, depo), donus = url.origin + DONUS, d = await imzaCoz(env, q.get(url.pathname === DONUS ? 'state' : 'd'), url.pathname === DONUS ? 'donus' : 'davet', t);
  if (!d) return olmadi('Bu bağlantının süresi dolmuş ya da eksik kopyalanmış. GRIYER’den yenisini isteyin.'); if (!u) return olmadi('Meta uygulaması henüz tanımlanmadı.', d);
  const [m, bag] = await Promise.all([depo.al('marka', d.m), depo.al('iganahtar', d.m)]); if (!m || m.arsiv) return olmadi('Bu marka artık açık değil.');
  if (bag && !bag.hata && Date.parse(bag.zaman) >= d.z) return { tamam: true, mesaj: `@${bag.hesap} bağlı. Yapılacak başka bir şey yok.`, marka: d.m, ekip: d.e };
  if (url.pathname !== DONUS) { const n = crypto.randomUUID(); return { git: izinAdresi(u, donus, await imzala(env, { ...d, tur: 'donus', son: t + 36e5, n }), env.IG_SURUM || undefined), cerez: n }; }
  if (!cerez || cerez !== d.n) return olmadi('Bağlantıyı açtığınız tarayıcıda tamamlamanız gerekiyor. Aynı linki yeniden açıp deneyin.', d);
  if (!q.get('code')) return olmadi('İzin verilmedi, hesap bağlanmadı. İsterseniz aynı linkle yeniden deneyebilirsiniz.', d);
  try { const y = await koduCevir({ ...u, kod: q.get('code'), donus, simdi, getir, surum: env.IG_SURUM || undefined }), b = await bagla({ env, depo, m, ...y, baglayan: d.e || 'Davet', simdi, getir, butce: { ag: 7 } }); return { tamam: true, mesaj: `@${b.hesap} bağlandı.`, marka: d.m, ekip: d.e }; }
  catch (e) { if (!(e instanceof Hata) && e.kod === undefined) { console.error(e.name); return olmadi('Bağlantı tamamlanamadı. Biraz sonra tekrar deneyin.', d); } return olmadi(e.message, d); }
}

/* ---- rapor üretimi ---- */
/** Kopyalanan ve bir raporda gönderilen en çok görsel; toplamı 8 MB'ı geçmez. */
const GORSEL = 15, GORSEL_TOPLAM = 8e6;
async function uret({ depo, marka, ay, simdi, veri, getir, butce, gorselSinir = GORSEL }) {
  const V = await depo.liste('raporveri', { marka: marka.id }), n = V.findIndex(v => v.ay === ay); veri ||= V[n]; yok(dolu(veri), 'Bu ay için veri yok. Önce Instagram’dan alın, CSV yükleyin ya da elle girin.');
  const [icerikler, teslimler, etkinlikler, donemler, eski, oncekiRapor] = await Promise.all([...['icerik', 'teslim', 'etkinlik', 'donem'].map(t => depo.liste(t, { marka: marka.id })), depo.al('rapor', kimlikli(marka.id, ay)), depo.al('rapor', kimlikli(marka.id, ayEkle(ay, -1)))]);
  const hesapla = () => raporHazirla({ marka, ay, veri, gecmis: V.filter(v => v.ay !== ay), icerikler, teslimler, etkinlikler, donemler, oncekiRapor, simdi });
  let sonuc = hesapla(), son = eski;
  if (getir) {
    // Sıra önem sırasıdır: önce öne çıkanlar, sonra ızgara. Hub'da görseli olan içerik için indirilmez.
    const G = [];
    for (const i of sonuc.gorselGerek.slice(0, gorselSinir).map(id => veri.icerikler.find(i => i.id === id))) { const g = await gorselAl(i.gorsel, getir, butce); if (g) { i.gid = i.id; G.push(['raporgorsel', { id: marka.id + ':' + i.id, marka: marka.id, gid: i.id, g }]); } }
    if (G.length) { const gid = new Set(G.map(x => x[1].gid)); await depo.yazToplu(G); veri = await veriYaz(depo, marka.id, ay, v => ({ ...v, icerikler: v.icerikler.map(i => gid.has(i.id) ? { ...i, gid: i.id } : i) })); sonuc = hesapla(); son = undefined; }
  }
  delete sonuc.gorselGerek;
  // Hesap sürerken yazılan düzenleme, not ve yayın korunur: yalnız sonuç değişir.
  for (let n = 0; n < 3; n++) {
    const e = son === undefined ? await depo.al('rapor', kimlikli(marka.id, ay)) : son; son = undefined;
    const r = { olusturma: simdi, durum: 'taslak', duzen: {}, ...(e || {}), id: kimlikli(marka.id, ay), marka: marka.id, ay, sonuc, guncel: simdi, rv: (e?.rv || 0) + 1 };
    if (!e) { await depo.yaz('rapor', r); return r; } if (await depo.yazKosullu('rapor', r, e.rv)) return r;
  }
  throw new Hata(409, 'Rapor az önce değişti. Son hâlini görüp tekrar deneyin.');
}

/* ---- Instagram'dan bir ay ---- */
async function istemci({ env, bag, getir, butce }) {
  yok(bag, 'Önce Instagram hesabını bağlayın.'); yok(sifreHazir(env), KURULU);
  const jeton = await sifreCoz(env, bag.sifreli, bag.marka); yok(jeton, 'Kayıtlı Instagram anahtarı okunamadı. Hesabı yeniden bağlayın.', 409);
  const al = metaIstemcisi({ jeton, hesapId: bag.igId, getir, butce, surum: env.IG_SURUM || undefined }); if (bag.igId && bag.rek?.length) al.reklam = (ay, simdi) => reklamCek(al, bag.rek, bag.igId, ay, simdi); al.resim = u => gorselAl(u, getir, butce); return al;
}
/** Meta'dan gelen reklam eskisinin yerine geçer; ekibin eklediği sonuç (takip gibi) korunur. Ayda elle girilmiş reklam varsa iki kez sayılmasın diye Meta'dan geleni yazılmaz. */
function reklamKat(eski, yeni, bugun) {
  if (eski.some(r => r.k !== 'meta')) return eski;
  return yeni.map(r => { const e = eski.find(x => x.id === r.id), m = { ...e?.m, ...Object.fromEntries(Object.entries(r.m).filter(x => x[1] != null)) }; return reklamTemizle({ ...r, m, okumalar: [...(e?.okumalar || []).filter(o => o.tarih !== bugun), { tarih: bugun, m }] }); }).filter(Boolean);
}
/** Profil fotoğrafı ana sayfadaki logo yerinde durur; ekip logo linki girdiyse o görünür. */
async function logoYaz(depo, marka, g) { if (!g || g.length > 12e4) return; const m = await depo.al('marka', marka); if (m && !m.logo && m.profilFoto !== g) await depo.yazKosullu('marka', { ...m, profilFoto: g, rv: (m.rv || 0) + 1 }, m.rv); }
/** Hesap toplamı alınamadan kapanmış ama Instagram'da hâlâ duran ay bir kez daha sorulur. */
const eksikAy = (v, simdi) => !!v?.cekim?.bitti && v.cekim.v !== 2 && !v.hesap.erisim && [1, 2, 3].includes(dusenGun(v.ay, simdi));
async function ayCek({ depo, al, marka, ay, simdi }) {
  const ilk = await depo.al('raporveri', kimlikli(marka, ay)), veri = ilk || bosVeri(marka, ay), buAy = istanbul(simdi).ay, eski = veri.cekim, gelen = [];
  // Ay kapanmadan başlamış çekim, ay kapandıktan sonra sürdürülmez; baştan alınır.
  const devam = eski && !eski.bitti && Date.parse(simdi) - Date.parse(eski.basla) < 36e5 * 20 && (Date.parse(eski.basla) >= kesinlesir(ay) || Date.parse(simdi) < kesinlesir(ay));
  const cekim = { v: 2, basla: devam ? eski.basla : simdi, zaman: simdi, bitti: false, hesap: devam && eski.hesap, kalan: 0 }; let reklam = null; const uyari = new Set(devam ? veri.uyarilar : []);
  try {
    if (!cekim.hesap) {
      const h = await hesapCek(al, ay, simdi); h.uyari.forEach(x => uyari.add(x));
      // İlk günleri düşmüş yeni okuma, ay tamken alınmış sayının üstüne yazılmaz.
      for (const k of Object.keys(h.hesap)) if (h.hesap[k].not?.startsWith(EKSIK_AY) && veri.hesap[k]) delete h.hesap[k];
      const b = await hesapBilgisi(al), ek = {};
      if (b.profile_picture_url) await logoYaz(depo, marka, await al.resim(b.profile_picture_url));
      // Takipçi sayısının geçmişi sorulamaz: günlük iş kaydetmediyse yalnız yeni biten ay için bugünkü sayı, tarihiyle yazılır.
      if (typeof b.followers_count === 'number' && (ay === buAy || (ay === ayEkle(buAy, -1) && !veri.hesap.takipci))) h.hesap.takipci = { d: b.followers_count, ...(ay === buAy ? {} : { not: istanbul(simdi).tarih.split('-').reverse().join('.') + ' sayısı' }) };
      if (ay >= ayEkle(buAy, -1)) { const k = await kitleCek(al, simdi); if (k) ek.kitle = k; }
      gelen.push({ hesap: hesapSemasi(h.hesap, simdi), ...ek }); cekim.hesap = true;
    }
    const atla = new Set(devam ? veri.icerikler.filter(i => i.z >= cekim.basla).flatMap(i => [i.id, igKodu(i.url)]).filter(Boolean) : []), y = await icerikCek(al, ay, simdi, atla);
    gelen.push({ icerikler: y.icerikler }); y.uyari.forEach(x => uyari.add(x)); cekim.kalan = y.kalan;
    if (!y.kalan && al.reklam) { const r = await al.reklam(ay, simdi); r.uyari.forEach(x => uyari.add(x)); reklam = r.reklamlar; } cekim.bitti = !y.kalan;
  } catch (e) { if (!(e instanceof ButceBitti)) throw e; }
  return veriYaz(depo, marka, ay, v => ({ ...gelen.reduce(birlestirVeri, v), ...(reklam ? { reklamlar: reklamKat(v.reklamlar || [], reklam, istanbul(simdi).tarih) } : {}), cekim, uyarilar: [...uyari] }), ilk);
}

/** @param ek {getir?} demo ve testler dış isteği buradan değiştirir */
export const uzantilar = (env, ctx, ek = {}) => [async ({ depo, kim, yontem, p, govde, simdi, ekip, markaDenetle }) => {
  if (p[0] !== 'rapor') return undefined;
  const getir = ek.getir || ((...a) => fetch(...a)), butce = { ag: 45 };
  // Müşteri: yalnız yayımlanmış kopyada geçen görseller.
  if (yontem === 'GET' && p[2] === 'gorseller') {
    const r = await depo.al('rapor', p[1]); yok(r && (ekip || (r.marka === kim.marka && r.durum === 'yayinda' && r.yayin)), 'Aradığınız kayıt bulunamadı. Sayfayı yenileyin.', 404); await markaDenetle(r.marka);
    const kim2 = x => (x?.slaytlar || []).flatMap(s => s.icerikler || []).map(i => i.g?.gid).filter(Boolean), once = x => [...(x?.slaytlar || [])].sort((a, c) => (c.id === 'iyiler') - (a.id === 'iyiler')), idler = [...new Set([...kim2({ slaytlar: once(r.yayin) }), ...(ekip ? kim2({ slaytlar: once(r.sonuc) }) : [])])].slice(0, GORSEL + 3);
    const l = await Promise.all(idler.map(id => depo.al('raporgorsel', r.marka + ':' + id))); let top = 0; return Object.fromEntries(l.filter(x => x && (top += x.g.length) <= GORSEL_TOPLAM).map(x => [x.gid, x.g]));
  }
  yok(ekip, 'Aradığınız kayıt bulunamadı. Sayfayı yenileyin.', 404);
  // Tarayıcıda küçültülen görsel eskisinin yerine geçer; yalnız var olan ve daha büyük bir kaydın.
  if (yontem === 'POST' && p[1] === 'gorsel') {
    const m = await markaDenetle(govde.marka), e = await depo.al('raporgorsel', m.id + ':' + govde.gid), g = String(govde.g || ''); yok(e && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(g) && g.length < e.g.length, 'Görsel küçültülemedi.');
    await depo.yaz('raporgorsel', { ...e, g }); return { tamam: true };
  }
  const ayiDenetle = () => { yok(AY.test(govde.ay || ''), 'Ayı 2026-11 gibi yazın'); yok(govde.ay <= istanbul(simdi).ay, 'Gelecek ay için veri alınamaz'); return govde.ay; };

  if (yontem === 'GET' && p[1] === 'kaynak' && p[2]) {
    await markaDenetle(p[2]); const [b, V, u] = await Promise.all([depo.al('iganahtar', p[2]), depo.liste('raporveri', { marka: p[2] }), sifreHazir(env) && uygulamaAl(env, depo)]);
    return { sifreHazir: sifreHazir(env), uygulama: !!u, bag: b && { ...acikBag(b), gecmis: [...new Set([...(b.gecmis || []), ...V.filter(v => eksikAy(v, simdi)).map(v => v.ay)])] }, aylar: V.filter(dolu).map(v => ({ ay: v.ay, hesap: v.hesap, icerik: v.icerikler.length, kaynaklar: [...new Set([...Object.values(v.hesap).map(x => x.k), ...v.icerikler.flatMap(i => Object.values(i.m).map(x => x[1]))])], cekim: v.cekim || null, reklamlar: v.reklamlar || [] })).sort((a, c) => c.ay.localeCompare(a.ay)) };
  }
  if (yontem === 'POST' && p[1] === 'bagla') {
    const m = await markaDenetle(govde.marka), jeton = String(govde.anahtar || '').trim(); yok(sifreHazir(env), KURULU); yok(/^[\w-]{20,600}$/.test(jeton), 'Anahtar eksik ya da hatalı görünüyor. Tamamını kopyalayın.');
    return bagla({ env, depo, m, jeton, baglayan: kim.ad, simdi, getir, butce, yine: govde.yine });
  }
  if (yontem === 'POST' && p[1] === 'uygulama') {
    yok(sifreHazir(env), KURULU); const kimlik = String(govde.kimlik || '').trim(), gizli = String(govde.gizli || '').trim(), ayar = String(govde.ayar || '').trim(); yok(!ayar || /^\d{6,25}$/.test(ayar), 'Yapılandırma numarası yalnız rakamlardan oluşur.'); yok(/^\d{6,25}$/.test(kimlik), 'Uygulama kimliği yalnız rakamlardan oluşur.'); yok(/^[\w-]{16,120}$/.test(gizli), 'Gizli anahtar eksik ya da hatalı görünüyor. Tamamını kopyalayın.');
    const yanlis = ayar && await gizliDene({ kimlik, gizli, getir, surum: env.IG_SURUM || undefined }); yok(!yanlis, yanlis);
    await depo.yaz('iganahtar', { id: UYGULAMA, marka: UYGULAMA, kimlik, ayar: ayar || null, sifreli: await sifrele(env, gizli, UYGULAMA), zaman: simdi }); return { uygulama: true };
  }
  if (yontem === 'POST' && p[1] === 'davet') {
    // Ekip kendi bağlayacaksa on dakikalık, müşteriye gidecekse yedi günlük bağlantı.
    const m = await markaDenetle(govde.marka), t = Date.parse(simdi); yok(sifreHazir(env), KURULU); yok(await uygulamaAl(env, depo), 'Önce Meta uygulamasını tanımlayın.');
    return { yol: '/ig/bagla?d=' + await imzala(env, { tur: 'davet', m: m.id, z: t, son: t + (govde.musteri ? 7 * 864e5 : 6e5), ...(govde.musteri ? {} : { e: kim.ad }) }) };
  }
  if (yontem === 'POST' && p[1] === 'ayir') { const m = await markaDenetle(govde.marka); await depo.sil('iganahtar', m.id); return { tamam: true }; }
  if (yontem === 'POST' && p[1] === 'cek') {
    const m = await markaDenetle(govde.marka), ay = ayiDenetle(), bag = await depo.al('iganahtar', m.id), al = await istemci({ env, bag, getir, butce });
    try { const v = await ayCek({ depo, al, marka: m.id, ay, simdi }); if (bag.hata) await bagYaz(depo, bag, { hata: null }); if (v.cekim.bitti) await gecmistenDus(depo, m.id, ay); return { bitti: v.cekim.bitti, kalan: v.cekim.kalan, icerik: v.icerikler.length }; }
    catch (e) { if (e.kod === 190) await bagYaz(depo, bag, { hata: e.message }); if (e instanceof Hata) throw e; if (e.kod === undefined) console.error(e); throw new Hata(502, e.kod !== undefined ? e.message : 'Instagram verisi okunamadı. Biraz sonra tekrar deneyin.'); }
  }
  if (yontem === 'POST' && p[1] === 'veri') {
    // CSV ve elle giriş. Satırlar kendi ayına dağıtılır; hesap değerleri seçilen aya yazılır.
    const m = await markaDenetle(govde.marka), ay = ayiDenetle(), k = govde.k === 'csv' ? 'csv' : 'elle'; yok(!govde.icerikler || (Array.isArray(govde.icerikler) && govde.icerikler.length <= 2000), 'Dosyada 2.000’den çok satır var. Bölerek yükleyin.');
    const V = new Map((await depo.liste('raporveri', { marka: m.id })).map(v => [v.ay, v])), OKUNAN = new Map(V), al = a => V.get(a) || bosVeri(m.id, a), degisen = new Map();
    const koy = (a, f) => { V.set(a, f(al(a))); degisen.set(a, [...(degisen.get(a) || []), f]); };
    const h = hesapTemizle(govde.hesap, k, simdi); if (Object.keys(h).length) koy(ay, v => birlestirVeri(v, { hesap: h }));
    // Elle girilen değer boşaltılırsa kalkar; başka kaynaktan gelen değer silinmez.
    if (k === 'elle') for (const ad of Object.keys(HESAP)) if (govde.hesap?.[ad] === null && al(ay).hesap[ad]?.k === 'elle') koy(ay, v => { const { [ad]: _, ...hesap } = v.hesap; return _?.k === 'elle' ? { ...v, hesap } : v; });
    const G = {}; let n = 0; for (const x of govde.icerikler || []) { const i = icerikTemizle(x, k, simdi); if (i && i.tarih <= gunu(simdi)) { (G[i.tarih.slice(0, 7)] ||= []).push(i); n++; } }
    yok(Object.keys(G).length <= 24, 'Dosya 24 aydan uzun. Bölerek yükleyin.'); for (const [a, icerikler] of Object.entries(G)) koy(a, v => birlestirVeri(v, { icerikler }));
    yok(degisen.size, 'Kaydedilecek sayı yok. En az bir alan doldurun.'); for (const a of degisen.keys()) yok(V.get(a).icerikler.length <= 500, `${new Date(a + '-01').toLocaleDateString('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' })} için 500’den çok gönderi var. Dosyayı kontrol edin.`);
    for (const [a, L] of degisen) await veriYaz(depo, m.id, a, v => L.reduce((x, f) => f(x), v), OKUNAN.get(a) || null); return { aylar: [...degisen.keys()].sort(), icerik: n };
  }
  // Reklam: her kayıt bir okumadır. Aynı gün ikinci kez kaydedilirse o günün okuması yenilenir; okumalar gün gün grafiğini çizer.
  if (yontem === 'POST' && p[1] === 'reklam') {
    const m = await markaDenetle(govde.marka), ay = ayiDenetle(), g = govde.reklam || {}, id = g.id ? String(g.id) : 'r' + crypto.randomUUID().slice(0, 8);
    if (govde.sil) { const v = await veriYaz(depo, m.id, ay, v => ({ ...v, reklamlar: (v.reklamlar || []).filter(r => r.id !== String(govde.sil)) })); return { reklamlar: v.reklamlar }; }
    yok(reklamTemizle({ ...g, id }), 'Başlangıç gününü ve harcanan tutarı yazın.'); if (g.icerik) { const i = await depo.al('icerik', String(g.icerik)); yok(i && i.marka === m.id, 'Seçilen içerik bulunamadı.'); }
    const v = await veriYaz(depo, m.id, ay, v => {
      const L = v.reklamlar || [], e = L.find(r => r.id === id), bugun = gunu(simdi), r = reklamTemizle({ ...g, id, k: e?.k, okumalar: g.okumalar || [...(e?.okumalar || []).filter(o => o.tarih !== bugun), { tarih: bugun, m: g.m }] });
      yok(e || L.length < 20, 'Bir aya en çok 20 reklam girilir.'); return { ...v, reklamlar: e ? L.map(x => x.id === id ? r : x) : [...L, r] };
    });
    return { reklamlar: v.reklamlar };
  }
  if (yontem === 'POST' && p[1] === 'uret') { const m = await markaDenetle(govde.marka); return uret({ depo, marka: m, ay: ayiDenetle(), simdi, getir, butce }); }

  const r = p[1] && await depo.al('rapor', p[1]); yok(r, 'Rapor bulunamadı; silinmiş olabilir. Sayfayı yenileyin.', 404); await markaDenetle(r.marka);
  const yaz = async y => { const v = { ...y, rv: (r.rv || 0) + 1 }; yok(await depo.yazKosullu('rapor', v, r.rv), 'Rapor az önce değişti. Son hâlini görüp tekrar deneyin.', 409); return v; };
  if (yontem === 'PUT') {
    const d = { ...r.duzen }, sinirli = (o, n) => Object.fromEntries(Object.entries(o || {}).slice(0, 80).map(([k, v]) => [k.slice(0, 40), n(v)]).filter(x => x[1] != null)), metin = u => v => (v == null || v === '' ? null : String(v).slice(0, u));
    if (govde.sira) d.sira = [].concat(govde.sira).map(String).slice(0, 30);
    if (govde.gizli) d.gizli = Object.fromEntries(Object.entries({ ...d.gizli, ...sinirli(govde.gizli, v => !!v) }));
    // Boş gönderilen başlık ve yorum kalkar, kuralın yazdığı geri gelir.
    for (const [ad, u] of [['baslik', 240], ['yorum', 700]]) if (govde[ad]) d[ad] = Object.fromEntries(Object.entries({ ...d[ad], ...Object.fromEntries(Object.entries(govde[ad]).slice(0, 30).map(([k, v]) => [k.slice(0, 40), metin(u)(v)])) }).filter(x => x[1]));
    if (govde.cumle) { d.cumle = { ...d.cumle }; for (const [k, v] of Object.entries(govde.cumle).slice(0, 80)) { if (!v) delete d.cumle[k]; else d.cumle[k.slice(0, 60)] = { ...(v.metin != null ? { metin: String(v.metin).slice(0, 600), asil: String(v.asil || '').slice(0, 600) } : {}), ...(v.gizli ? { gizli: true } : {}) }; } }
    // Plana eklenen öneri: hangi öneriden hangi içerik doğdu. Yayın kopyasına girmez; gelecek ayın raporu sonucuna buradan bakar.
    if (govde.plan) { const I = new Set((await depo.liste('icerik', { marka: r.marka })).map(i => i.id)); d.plan = { ...d.plan }; for (const [k, v] of Object.entries(govde.plan).slice(0, 10)) d.plan[k.slice(0, 40)] = [].concat(v || []).map(String).filter(id => I.has(id)).slice(0, 12); }
    // Stüdyonun seçimi: en çok üç içerik ve kısa nedeni. Sayı tutulmaz.
    if (Array.isArray(govde.secim)) d.secim = govde.secim.slice(0, 3).filter(x => x?.id).map(x => ({ id: String(x.id).slice(0, 80), neden: String(x.neden || '').trim().slice(0, 160) }));
    if ('tabloGizli' in govde) d.tabloGizli = !!govde.tabloGizli;
    return yaz({ ...r, duzen: d, ...('icNot' in govde ? { icNot: String(govde.icNot || '').slice(0, 4000) } : {}), guncel: simdi });
  }
  if (yontem === 'POST' && p[2] === 'yayimla') { yok(!r.sonuc.kismi || govde.yine, 'Ay henüz bitmedi; sayılar değişecek. Yayımlamayı yeniden açıp “Ay bitmeden yayımla”yı seçin.', 409); const aylar = (await depo.liste('rapor', { marka: r.marka })).filter(x => x.durum === 'yayinda').map(x => x.ay); return yaz({ ...r, durum: 'yayinda', yayin: yayinKopyasi(r, simdi, aylar), yayimlayan: kim.ad, guncel: simdi }); }
  if (yontem === 'POST' && p[2] === 'geri') return yaz({ ...r, durum: 'taslak', guncel: simdi });
  if (yontem === 'DELETE') { yok(r.durum !== 'yayinda', 'Rapor yayında. Silmek için önce yayından kaldırın.', 409); await depo.sil('rapor', r.id); return { tamam: true }; }
  throw new Hata(404, 'Aradığınız kayıt bulunamadı. Sayfayı yenileyin.');
}];

/** Ücretsiz planda çalışma başına 50 sorgu var; her çağrı sayılır. */
function sayan(depo, b) {
  const s = { ...depo }; for (const ad of ['al', 'liste', 'yaz', 'yazKosullu', 'sil']) s[ad] = (...a) => { b.db--; return depo[ad](...a); };
  s.yazToplu = l => { b.db -= l.length; return depo.yazToplu(l); }; return s;
}
/**
 * Günlük iş. Her gün: takipçi sayısı, açık hikâyeler, anahtar yenileme. Ayın 3–12'si: önceki ay ve taslak rapor.
 * Bir çalışmaya sığmayan marka sonraki çalışmaya kalır; hata veren marka sıranın sonuna geçer. Günde birden çok çalışması güvenlidir.
 */
export async function zamanli(env, ek = {}) {
  if (!env.DB && !ek.depo) return { atlandi: 'veritabanı yok' }; if (!sifreHazir(env)) return { atlandi: 'IG_SIFRE yok' };
  const simdi = ek.simdi || new Date().toISOString(), { tarih, ay: buAy } = istanbul(simdi), gun = +tarih.slice(8), onceki = ayEkle(buAy, -1), butce = { ag: 45, db: 46 }, getir = ek.getir || ((...a) => fetch(...a));
  const depo = sayan(ek.depo || d1Depo(env.DB), butce), sonuc = { gunluk: [], rapor: [], hata: [], kaldi: [] };
  const M = new Map((await depo.liste('marka')).map(m => [m.id, m])), B = (await depo.liste('iganahtar')).filter(b => M.has(b.marka) && !M.get(b.marka).arsiv), hazir = [];
  const son = b => [b.gunluk || '', b.denendi || ''].sort()[1]; B.sort((a, c) => son(a).localeCompare(son(c)));
  // Ayın 6'sında raporu bitmemiş marka varsa günlük okuma ona yer bırakır; çok hikâyeli hesaplar raporu ayın sonuna atamaz.
  const pencere = gun >= 3 && gun <= 12, pay = pencere && gun >= 6 && B.some(b => b.rapor !== onceki) ? { ag: 28, db: 30 } : { ag: 0, db: 0 };

  for (const ilk of B) {
    let b = ilk;
    if (butce.db < 2) { sonuc.kaldi.push(b.marka); continue; }
    try {
      let al = await istemci({ env, bag: b, getir, butce });
      if (Date.parse(simdi) - Date.parse(b.gunluk || 0) > 5 * 36e5) {
        if (butce.ag < 6 + pay.ag || butce.db < 8 + pay.db) { sonuc.kaldi.push(b.marka); if (pay.ag) hazir.push({ b, al }); continue; }
        // Unified login anahtarı yenilenmez: ya süresizdir ya da süresi bitince “Yeniden bağla” çıkar.
        if (!b.igId && Date.parse(b.bitis) - Date.parse(simdi) < 25 * 864e5 && Date.parse(simdi) - Date.parse(b.yenilendi) > 25 * 36e5) {
          const j = await jetonYenile(al, simdi); if (j) { const y = await bagYaz(depo, b, { sifreli: await sifrele(env, j.jeton, b.marka), bitis: j.bitis, yenilendi: simdi }); if (!y) continue; b = y; al = await istemci({ env, bag: b, getir, butce }); }
        }
        const h = await hesapBilgisi(al), H = await hikayeCek(al, simdi), D = {};
        if (typeof h.followers_count === 'number') { D[buAy] = { hesap: hesapSemasi({ takipci: h.followers_count }, simdi) }; if (gun === 1) D[onceki] = D[buAy]; }
        for (const [a, icerikler] of Object.entries(H)) D[a] = { ...D[a], icerikler };
        for (const [a, d] of Object.entries(D)) await veriYaz(depo, b.marka, a, v => birlestirVeri(v, d));
        const y = await bagYaz(depo, b, { hesap: h.username || b.hesap, gunluk: simdi, hata: null }); if (!y) continue; b = y; sonuc.gunluk.push(b.marka);
      }
      hazir.push({ b, al });
    } catch (e) { sonuc.hata.push({ marka: b.marka, hata: e.message }); if (butce.db > 0 && !(e instanceof ButceBitti)) await bagYaz(depo, b, { hata: e.message, denendi: simdi }); }
  }
  // Son günlerin verisi 48 saate kadar gecikebilir; bu yüzden ayın 3'ünden önce çekilmez.
  // Daha önce hata veren marka en sona kalır: her çalışmada istek hakkını tüketip ötekileri bekletmez.
  if (pencere) for (const { b, al } of hazir.filter(x => x.b.rapor !== onceki).sort((a, c) => (a.b.denendi || '').localeCompare(c.b.denendi || ''))) {
    if (butce.ag < 12 || butce.db < 22) { sonuc.kaldi.push(b.marka); continue; }
    try {
      const v = await depo.al('raporveri', kimlikli(b.marka, onceki)); const tam = cekimKesin(v?.cekim, onceki); if (tam && v.cekim.taslak) { await bagYaz(depo, b, { rapor: onceki }); continue; }
      const y = tam ? v : await ayCek({ depo, al, marka: b.marka, ay: onceki, simdi }); if (!y.cekim.bitti) { sonuc.kaldi.push(b.marka); continue; }
      const r = await depo.al('rapor', kimlikli(b.marka, onceki)); if (r?.durum !== 'yayinda' && dolu(y)) { await uret({ depo, marka: M.get(b.marka), ay: onceki, simdi, getir, butce, gorselSinir: Math.max(0, Math.min(GORSEL, butce.ag - 12, butce.db - 14)) }); sonuc.rapor.push(b.marka); }
      await veriYaz(depo, b.marka, onceki, v => ({ ...v, cekim: { ...v.cekim, taslak: true } })); await bagYaz(depo, b, { rapor: onceki, denendi: null });
    } catch (e) { sonuc.hata.push({ marka: b.marka, hata: e.message }); if (butce.db > 0 && !(e instanceof ButceBitti)) await bagYaz(depo, b, { hata: e.message, denendi: simdi }); }
  }
  // Üç aya kadar geriye: ilk günleri düşmekte olan ay, bütünüyle silinmeden alınır.
  for (const { b } of hazir) for (const ay of [-2, -3].map(n => ayEkle(buAy, n)).filter(a => [1, 2, 3].includes(dusenGun(a, simdi)))) {
    if (butce.ag < 16 || butce.db < 16) continue;
    try { if (eksikAy(await depo.al('raporveri', kimlikli(b.marka, ay)), simdi)) await ayCek({ depo, al: await istemci({ env, bag: b, getir, butce }), marka: b.marka, ay, simdi }); } catch (e) { if (!(e instanceof ButceBitti)) sonuc.hata.push({ marka: b.marka, hata: e.message }); }
  }
  // Yeni bağlanan markanın geçmişi: rapor işi bitince, çalışma başına sığdığı kadar.
  for (const { b } of hazir) {
    const son = await (butce.db >= 16 && b.gecmis?.length ? depo.al('iganahtar', b.marka) : null), ay = son?.gecmis?.[0]; if (!ay || butce.ag < 16 || (ay === onceki && butce.db < 22)) continue;
    try { const v = await depo.al('raporveri', kimlikli(b.marka, ay)), y = cekimKesin(v?.cekim, ay) ? v : await ayCek({ depo, al: await istemci({ env, bag: son, getir, butce }), marka: b.marka, ay, simdi }); if (!y.cekim.bitti) continue;
      // Ayın ilk günlerinden sonra bağlanan markanın da geçen ay raporu hazır olsun.
      if (ay === onceki && cekimKesin(y.cekim, ay) && dolu(y) && !await depo.al('rapor', kimlikli(b.marka, ay))) { await uret({ depo, marka: M.get(b.marka), ay, simdi, getir, butce, gorselSinir: Math.max(0, Math.min(GORSEL, butce.ag - 2, butce.db - 14)) }); sonuc.rapor.push(b.marka); }
      await bagYaz(depo, son, { gecmis: son.gecmis.filter(x => x !== ay) }); }
    catch (e) { if (!(e instanceof ButceBitti)) { sonuc.hata.push({ marka: b.marka, hata: e.message }); if (butce.db > 0) await bagYaz(depo, son, { hata: e.message, denendi: simdi }); } }
  }
  return sonuc;
}
