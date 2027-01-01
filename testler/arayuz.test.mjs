// Tarayıcıda koşar: yazarken veri kaybı. Playwright bu bilgisayarda yoksa atlanır (npm paketi olarak gerekmez).
import test from 'node:test'; import a from 'node:assert/strict';
import { spawn, execSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { once } from 'node:events';
let tarayici, sunucu, cerez, neden = false; const PORT = 20000 + process.pid % 20000, KOK = `http://localhost:${PORT}`, SIFRE = 'yerel-deneme-sifresi';
try {
  let pw; try { pw = await import('playwright'); } catch { pw = createRequire(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() + '/')('playwright'); }
  tarayici = await (pw.chromium || pw.default.chromium).launch();
} catch { neden = 'Playwright yok'; }
if (tarayici) { sunucu = spawn(process.execPath, ['--no-warnings', 'araclar/yerel.mjs'], { env: { ...process.env, PORT, DB: ':memory:', BOS: '', EKIP_SIFRE: SIFRE } }); await once(sunucu.stdout, 'data'); }
test.after(async () => { await tarayici?.close(); sunucu?.kill(); });

const api = async (y, yol, g, h = { cookie: cerez }) => { const r = await fetch(`${KOK}/api/${yol}`, { method: y, headers: { 'x-hub': '1', ...h }, body: y === 'GET' ? undefined : JSON.stringify(g || {}) }); return { v: await r.json(), h: r.headers }; };
const icerik = async (id, m = 'nova') => (await api('GET', 'marka/' + m)).v.icerikler.find(i => i.id === id);
// Testler tek tek de koşar: giriş bir önceki teste bırakılmaz.
test.before(async () => { if (sunucu) cerez = (await api('POST', 'giris', { ad: 'Eslem', sifre: SIFRE }, {})).h.get('set-cookie').split(';')[0]; });
async function sayfa(yol, ekip = true) {
  const c = await tarayici.newContext({ viewport: { width: 1300, height: 900 } }); if (ekip) { const [name, value] = cerez.split('='); await c.addCookies([{ name, value, url: KOK }]); }
  // Dışarıya istek çıkmaz: yalnız yerel sunucu; erişim yoklaması da sahte yanıt alır.
  await c.route(u => u.origin !== KOK, r => r.abort()); await c.route('**/denetle', r => r.fulfill({ json: { id: 'yok', marka: 'nova' } }));
  const p = await c.newPage(); await p.goto(KOK + yol); return p;
}
async function tablo() {
  const p = await sayfa('/ekip#nova.icerik'); await p.click('[data-is=kip][data-v=tablo]'); await p.waitForSelector('.ay-satir');
  const [A, B] = await p.$$eval('.ay-satir', l => l.map(x => x.dataset.id)), h = (id, k) => p.locator(`.ay-satir[data-id="${id}"] [data-hucre=${k}]`), durum = id => p.locator(`.ay-satir[data-id="${id}"] [role=status]`);
  return { p, A, B, h, durum, yaz: async (id, k, v) => { await h(id, k).fill(v); await h(id, k).blur(); } };
}
const T = (ad, f) => test(ad, { skip: neden, timeout: 30000 }, f);

T('ay tablosu: çakışmadan sonra ekranda eski kalan öteki hücre sessizce ezilmez', async () => {
  const { p, A, B, durum, yaz } = await tablo();
  await api('PUT', 'icerik/' + A, { metin: 'arkadaş metni' }); await api('PUT', 'icerik/' + B, { baslik: 'Arkadaşın başlığı' });
  await yaz(A, 'saat', '11:11'); await p.waitForFunction(x => /Kaydedilmedi/.test(document.querySelector(`[data-id="${x}"] [role=status]`).textContent), A);
  await yaz(B, 'baslik', 'Benim başlığım'); await durum(B).getByText('Arkadaşın başlığı').waitFor(); a.equal((await icerik(B)).baslik, 'Arkadaşın başlığı');
  await durum(B).getByText('Benimkini yaz').click(); await durum(B).getByText('Kaydedildi').waitFor(); a.equal((await icerik(B)).baslik, 'Benim başlığım'); await p.context().close();
});
T('ay tablosu: iki hücre beklerken biri kaydedilse de ötekinin çakışması görünür; “Onunkini al” yalnız onu bırakır', async () => {
  const { p, A, h, durum, yaz } = await tablo(), kapat = r => r.abort();
  await p.route('**/api/icerik/**', kapat); await yaz(A, 'baslik', 'Benim iki'); await yaz(A, 'metin', 'Benim metnim'); await durum(A).getByText('Tekrar dene').waitFor(); await p.waitForTimeout(150);
  await api('PUT', 'icerik/' + A, { baslik: 'Onun iki' }); await p.unroute('**/api/icerik/**', kapat);
  await durum(A).getByText('Tekrar dene').click(); await durum(A).getByText('Onun iki').waitFor(); await p.waitForTimeout(400);
  a.match(await durum(A).textContent(), /Onun iki/); a.equal((await icerik(A)).baslik, 'Onun iki');
  await durum(A).getByText('Onunkini al').click(); a.equal(await h(A, 'baslik').inputValue(), 'Onun iki'); a.equal(await h(A, 'metin').inputValue(), 'Benim metnim');
  if (await durum(A).getByText('Tekrar dene').count()) { await durum(A).getByText('Tekrar dene').click(); await durum(A).getByText('Kaydedildi').waitFor(); }
  const son = await icerik(A); a.equal(son.metin, 'Benim metnim'); a.equal(son.baslik, 'Onun iki'); await p.context().close();
});
T('ay tablosu: kayıt sürerken marka değişirse sıradaki hücre kaybolmaz, içerik öteki markaya karışmaz', async () => {
  const { p, A, yaz } = await tablo(); await p.route('**/api/icerik/**', async r => { await new Promise(t => setTimeout(t, 400)); await r.continue(); });
  await yaz(A, 'baslik', 'Hızlı başlık'); await yaz(A, 'metin', 'Hızlı metin'); await p.evaluate(() => { location.hash = '#kiyi.icerik'; }); await p.waitForTimeout(1500);
  const son = await icerik(A); a.equal(son.baslik, 'Hızlı başlık'); a.equal(son.metin, 'Hızlı metin');
  await p.evaluate(ay => { location.hash = '#kiyi.icerik.' + ay; }, son.ay); await p.waitForTimeout(300); a.ok(!(await p.textContent('main')).includes('Hızlı başlık')); await p.context().close();
});
T('sekmeye dönünce: tazeleme sürerken yazılan not ve odak kaybolmaz, ekran görülmeden eskimez', async () => {
  const anahtar = (await api('GET', 'marka/nova')).v.baglantilar.find(k => k.rol === 'onay').anahtar, p = await sayfa('/m/' + anahtar + '#karar.n2', false); await p.waitForSelector('#yorum');
  await api('PUT', 'icerik/n2', { metin: 'Bambaşka metin' }); let birak; const bekle = new Promise(t => { birak = t; }); await p.route('**/api/marka/nova', async r => { await bekle; await r.continue(); });
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.focus('#yorum'); await p.keyboard.type('Bir '); birak(); await p.waitForTimeout(500); await p.keyboard.type('iki');
  a.equal(await p.inputValue('#yorum'), 'Bir iki'); a.ok(!(await p.textContent('main')).includes('Bambaşka metin'));
  // Ekranda eski metin duruyorsa onay da eskisine aittir: sunucu reddeder, yenisi gösterilir.
  await p.fill('#yorum', ''); await p.click('[data-is=onayla]'); await p.getByText('Bambaşka metin').first().waitFor(); a.equal((await icerik('n2')).durum, 'onayda'); await p.context().close();
});
T('ekran yeniden çizilince “Müşteri görmesin” seçimi ve yazma yeri kalır', async () => {
  const p = await sayfa('/ekip#nova.icerik.n3'); await p.waitForSelector('#yorum'); let birak; const bekle = new Promise(t => { birak = t; });
  await p.route('**/denetle', async r => { await bekle; await r.fulfill({ json: { id: 'yok', marka: 'nova' } }); }); await p.click('[data-is=denetleHepsi]');
  await p.check('[name=ic]'); await p.focus('#yorum'); await p.keyboard.type('Müşteri '); birak(); await p.waitForTimeout(400); await p.keyboard.type('bilmesin');
  a.equal(await p.inputValue('#yorum'), 'Müşteri bilmesin'); a.ok(await p.isChecked('[name=ic]')); await p.click('[data-form=yorum] button'); await p.locator('.olay.ic').getByText('Müşteri bilmesin').waitFor(); a.ok(!await p.isChecked('[name=ic]')); await p.context().close();
});
T('paylaşım denetimi bitince ay tablosunda yazılmakta olan hücre silinmez', async () => {
  const p = await sayfa('/ekip#nova.icerik.n3'); await p.waitForSelector('#yorum'); let birak; const bekle = new Promise(t => { birak = t; });
  await p.route('**/denetle', async r => { await bekle; await r.fulfill({ json: { id: 'yok', marka: 'nova' } }); }); await p.click('[data-is=denetleHepsi]'); await p.evaluate(() => { location.hash = '#nova.icerik'; });
  await p.click('[data-is=kip][data-v=tablo]'); await p.focus('.ay-satir textarea'); await p.keyboard.press('End'); await p.keyboard.type(' yarım'); birak(); await p.waitForTimeout(400); await p.keyboard.type(' cümle');
  a.match(await p.locator('.ay-satir textarea').first().inputValue(), /yarım cümle/); await p.context().close();
});
T('ay tablosu: aynı hücre art arda iki kez değişince kendi yazdığımız çakışma sayılmaz', async () => {
  const { p, A, durum, yaz } = await tablo(); await p.route('**/api/icerik/**', async r => { await new Promise(t => setTimeout(t, 300)); await r.continue(); });
  await yaz(A, 'baslik', 'İlk yazdığım'); await yaz(A, 'baslik', 'Son yazdığım'); await p.waitForTimeout(1000); a.match(await durum(A).textContent(), /Kaydedildi/); a.equal((await icerik(A)).baslik, 'Son yazdığım'); await p.context().close();
});
T('ay tablosu: kaydedilemeyen tür seçimi ekran değişince de durur ve yeniden denenir', async () => {
  const { p, A, h, durum } = await tablo(), kapat = r => r.abort(); await p.route('**/api/icerik/**', kapat); await h(A, 'tip').selectOption('story'); await durum(A).getByText('Tekrar dene').waitFor();
  await p.click('[data-is=kip][data-v=liste]'); await p.click('[data-is=kip][data-v=tablo]'); await p.unroute('**/api/icerik/**', kapat); a.equal(await h(A, 'tip').inputValue(), 'story');
  await durum(A).getByText('Tekrar dene').click(); await durum(A).getByText('Kaydedildi').waitFor(); a.equal((await icerik(A)).tip, 'story'); await p.context().close();
});
T('ayın odağı kaydedilirken başkasının eklediği plan klasörü silinmez', async () => {
  const p = await sayfa('/ekip#nova.icerik'), ay = (await api('GET', 'marka/nova')).v.bugun.slice(0, 7); await p.evaluate(x => { location.hash = '#nova.icerik.' + x; }, ay); await p.click('[data-is=odak]');
  await api('PUT', 'donem/nova/' + ay, { klasor: 'https://drive.google.com/drive/folders/ornekYeni' }); await p.fill('#f-odak', 'Yeni odak'); await p.click('dialog .ana'); await p.waitForSelector('dialog', { state: 'detached' });
  const d = (await api('GET', 'marka/nova')).v.donemler.find(x => x.ay === ay); a.equal(d.odak, 'Yeni odak'); a.match(d.klasor, /ornekYeni/); await p.context().close();
});

/* ---- iki kişi aynı anda: ayın önceliği, strateji, marka ayarı, takvim ---- */
const marka = async () => (await api('GET', 'marka/nova')).v, kapandi = p => p.waitForSelector('dialog', { state: 'detached' }), kaydet = p => p.click('dialog .ana');
T('ayın odağı: iki kişi aynı anda yazarsa ikincinin yazısı kaybolmaz, birincininki sessizce silinmez', async () => {
  const p = await sayfa('/ekip#nova.icerik.2031-05'); await p.click('[data-is=odak]'); const oku = async () => (await marka()).donemler.find(d => d.ay === '2031-05'); await api('PUT', 'donem/nova/2031-05', { odak: 'Ece: fuar var' });
  await p.fill('#f-odak', 'Eslem: lansman var'); await kaydet(p); await p.locator('.form-hata').getByText('başkası').waitFor(); a.equal((await oku()).odak, 'Ece: fuar var'); a.equal(await p.inputValue('#f-odak'), 'Eslem: lansman var');
  await kaydet(p); await kapandi(p); a.equal((await oku()).odak, 'Eslem: lansman var'); await p.context().close();
});
T('strateji: buluşma eklenir, kararı en üstte durur; müşteri görür, düzenleyemez', async () => {
  const p = await sayfa('/ekip#nova.strateji'); await p.click('[data-is=bulusma]'); await p.selectOption('#f-tur', 'workshop'); await p.fill('#f-tarih', '2026-01-05'); await p.fill('#f-ad', 'Yön atölyesi'); await p.fill('#f-karar', '- Önce mimar\n\nAyda bir film'); await kaydet(p); await kapandi(p);
  a.deepEqual(await p.locator('.karar-kart li').allTextContents(), ['Önce mimar', 'Ayda bir film']); const b = (await marka()).bulusmalar.find(x => x.ad === 'Yön atölyesi'); a.equal(b.tur, 'workshop');
  await p.context().close(); const m = await sayfa('/m/demo-nova-onay------------------#strateji', false); await m.locator('.kararlar li', { hasText: 'Ayda bir film' }).waitFor(); a.equal(await m.locator('[data-is=bulusma]').count(), 0); await m.context().close(); await api('DELETE', 'bulusma/' + b.id);
});
T('marka ayarı: yalnız değişen alan yazılır, aynı alan sorulur', async () => {
  const p = await sayfa('/ekip#nova.simdi'); await p.click('[data-is=markaDuzenle]'); await api('PUT', 'marka/nova', { kisi: 'Yeni Kişi', aylikSayi: 9 });
  await p.fill('#f-hesap', '@yenihesap'); await kaydet(p); await kapandi(p); let m = (await marka()).marka; a.equal(m.hesap, 'yenihesap'); a.equal(m.kisi, 'Yeni Kişi'); a.equal(m.aylikSayi, 9);
  await p.click('[data-is=markaDuzenle]'); await api('PUT', 'marka/nova', { aylikSayi: 7 }); await p.fill('#f-aylikSayi', '5'); await kaydet(p); await p.locator('.form-hata').getByText('başkası').waitFor(); m = (await marka()).marka; a.equal(m.aylikSayi, 7); a.match(await p.textContent('[data-ek=aylikSayi]'), /7/); a.equal(await p.inputValue('#f-aylikSayi'), '5'); await p.context().close();
});
T('takvim: arada başka güne alınan içerik sürüklemeyle ezilmez; değişen metin sürüklemeyle birleşir', async () => {
  const p = await sayfa('/ekip#nova.takvim'); await p.waitForSelector('[data-tasi][draggable=true]'); const id = await p.getAttribute('[data-tasi][draggable=true]', 'data-tasi'), ilk = (await icerik(id)).tarih, ay = ilk.slice(0, 7), [G1, G2, G3] = ['27', '26', '25'].map(g => `${ay}-${g}`).map((g, n) => g === ilk ? `${ay}-2${4 - n}` : g);
  const surukle = g => p.evaluate(([x, y]) => { const d = new DataTransfer(), o = document.querySelector(`[data-tasi="${x}"]`), h = document.querySelector(`[data-gun="${y}"]`), f = (e, t) => e.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: d })); f(o, 'dragstart'); f(h, 'dragover'); f(h, 'drop'); }, [id, g]);
  const bild = m => p.locator('#bildirim').getByText(m).waitFor();
  await api('PUT', 'icerik/' + id, { tarih: G1 }); await surukle(G2); await bild('az önce başkası'); a.equal((await icerik(id)).tarih, G1); await p.waitForSelector(`[data-gun="${G1}"] [data-tasi="${id}"]`);
  await api('PUT', 'icerik/' + id, { kredi: 'Ece kredisi' }); await surukle(G2); await bild('gününe alındı'); let y = await icerik(id); a.equal(y.tarih, G2); a.equal(y.kredi, 'Ece kredisi');
  // Geri al da arada başkasının seçtiği günü bozmaz.
  await api('PUT', 'icerik/' + id, { tarih: G3 }); await p.click('#bildirim button'); await bild('az önce başkası'); y = await icerik(id); a.equal(y.tarih, G3); await p.context().close();
});
T('ay tablosu: “Boş olanların sorumlusu” yalnız boşlara yazar, iş bitince düğme kalkar', async () => {
  const { p, A, B, h, durum, yaz } = await tablo(), dugme = p.locator('[data-is=sorumluAta]'); await yaz(A, 'sorumlu', 'Mert'); await durum(A).getByText('Kaydedildi').waitFor(); await yaz(B, 'sorumlu', ''); await p.waitForTimeout(300);
  const once = (await marka()).icerikler; await dugme.click(); await p.fill('#f-sorumlu', 'Işıl'); await kaydet(p); await kapandi(p); await p.locator('#bildirim').getByText('sorumlusu yazıldı').waitFor();
  a.equal(await h(A, 'sorumlu').inputValue(), 'Mert'); a.equal(await h(B, 'sorumlu').inputValue(), 'Işıl'); a.ok(await dugme.isHidden()); const ay = (await icerik(B)).ay;
  for (const i of (await marka()).icerikler) { const e = once.find(x => x.id === i.id); a.equal(i.durum, e.durum); a.equal(i.guncel, e.guncel); a.equal(i.sorumlu || '', e.sorumlu || (i.ay === ay ? 'Işıl' : '')); }
  await yaz(B, 'sorumlu', ''); await dugme.waitFor(); await p.context().close();
});
T('rapor: yayımlanmamış önceki ayların eğilimde göründüğü yalnız ekibe, yalnız gerektiğinde yazar', async () => {
  const m = await marka(), R = m.raporlar.toSorted((x, y) => y.ay.localeCompare(x.ay)), taslak = R.find(r => r.durum !== 'yayinda'), yayinda = R.find(r => r.durum === 'yayinda'), p = await sayfa('/ekip#nova.raporlar.' + taslak.id); const s = await p.textContent('.rp-acikta'); a.match(s, /^Eğilim grafiği, raporu yayımlanmamış şu ayların toplamlarını da gösterir: [^.]+ \d{4}\.$/); a.equal(await p.locator('.rp-acikta').count(), 1);
  const AD = ay => new Date(ay + '-01').toLocaleDateString('tr-TR', { month: 'long', timeZone: 'UTC' }); for (const r of R.filter(r => r.durum === 'yayinda')) a.ok(!s.includes(AD(r.ay)));
  await p.evaluate(x => { location.hash = '#nova.raporlar.' + x; }, yayinda.id); await p.waitForTimeout(200); a.equal(await p.locator('.rp-acikta').count(), 0);
  // Slayt gizlenince bilgi de kalkar.
  await api('PUT', 'rapor/' + taslak.id, { gizli: { ozet: true } }); await p.goto(KOK + '/ekip'); await p.goto(KOK + '/ekip#nova.raporlar.' + taslak.id); await p.waitForSelector('[data-is=rpYayimla]'); a.equal(await p.locator('.rp-acikta').count(), 0); await api('PUT', 'rapor/' + taslak.id, { gizli: { ozet: false } }); await p.context().close();
  const q = await sayfa('/m/' + m.baglantilar.find(k => k.rol === 'onay').anahtar + '#raporlar', false); await q.waitForSelector('.rp-liste'); a.ok(!(await q.textContent('body')).includes('raporu yayımlanmamış')); await q.context().close();
});
T('rapor: stüdyonun seçimi en çok üç iş, sayısız slayt; saklı slayt eklenir', async () => {
  const r = (await marka()).raporlar.find(r => r.durum !== 'yayinda'), p = await sayfa('/ekip#nova.raporlar.' + r.id); await p.click('[data-is=rpSec]'); const B = p.locator('.rp-secici button'); for (const n of [0, 1, 2, 3]) await B.nth(n).click(); await p.getByText('En çok üç iş seçebilirsiniz.').waitFor(); a.equal(await p.locator('.rp-secici [aria-pressed=true]').count(), 3);
  await p.fill('#rp-n0', 'Işığı <b>çok</b> iyi'); await p.click('dialog .ana'); const S = p.locator('[data-s=secim].rp-s'); await S.waitFor(); a.equal(await S.locator('figure').count(), 3); const t = await S.innerText().then(async x => x.replace(await S.locator('.rp-ust').innerText(), '').replace(await S.locator('.rp-no').innerText(), '')); a.match(t, /Işığı <b>çok<\/b> iyi/); a.doesNotMatch(t.replace(/\d{4}/, ''), /\d{2,}|erişim|beğeni/);
  a.equal(await p.locator('.rp-s').count(), 13); await p.click('details[data-b="Eklenebilir slaytlar"] summary'); await p.click('[data-is=rpGizle][data-s=format][data-v=""]'); await p.locator('.rp-s[data-s=format]').waitFor(); await api('PUT', 'rapor/' + r.id, { secim: [], gizli: { format: true } }); await p.context().close();
});
T('ana sayfa: Notion düzeni; kartlar ve düğmeler doğru yere gider, müşteriye boş kapı açılmaz', async () => {
  const p = await sayfa('/ekip#nova.simdi'); await p.waitForSelector('.ev'); a.match(await p.textContent('h1'), /Nova Seramik - Social Media HUB/); a.deepEqual(await p.$$eval('.ev-kart b:not(.kucuk b)', l => l.map(x => x.textContent)), ['Aylık İçerik Planları', 'Çekim Arşivi', 'Materyal Arşivi']);
  await p.getByRole('link', { name: 'Çekim Arşivi' }).first().click(); await p.locator('h1', { hasText: 'Çekim Arşivi' }).waitFor(); a.deepEqual(await p.$$eval('.panel .bolum h2', l => l.map(x => x.textContent)), ['Çekim']);
  await p.click('[data-is=dosyaEkle]'); a.equal(await p.inputValue('dialog [name=bolum]'), 'Çekim'); await p.click('dialog [data-kapat]');
  await api('PUT', 'marka/nova', { kapak: 'https://ornek.test/kapak.jpg' }); a.equal((await api('PUT', 'marka/nova', { logo: 'javascript:alert(1)' })).v.logo, undefined); await p.context().close();
  const y = (await api('POST', 'marka', { ad: 'Boş Marka' })).v, k = (await api('GET', 'marka/' + y.id)).v.baglantilar[0].anahtar, q = await sayfa('/m/' + k, false); await q.waitForSelector('.ev'); a.equal(await q.locator('.ev-kart').count(), 1); a.equal(await q.locator('.ev :is(textarea, input)').count(), 0); a.deepEqual(await q.$$eval('.ev-dugme b', l => l.map(x => x.textContent)), []); await q.context().close();
  const e = await sayfa('/ekip#' + y.id + '.simdi'); await e.waitForSelector('.ev'); a.equal(await e.locator('.ev-kart').count(), 3); await e.context().close();
});
T('paket: müşteri hepsine karar verir, bir kez gönderir; ana sayfa yalnız ayı söyler, ekip revizyonu tek paket yollar', async () => {
  const m = (await api('POST', 'marka', { ad: 'Paket Marka', kisi: 'Defne' })).v, ay = '2031-03', { icerikler: L } = (await api('POST', `marka/${m.id}/toplu`, { satirlar: ['Birinci iş', 'İkinci iş', 'Üçüncü iş'].map((baslik, n) => ({ ay, tarih: `${ay}-0${n + 1}`, baslik, metin: 'm', linkler: ['https://a.b/1.png'] })) })).v; await api('POST', `marka/${m.id}/gonder`, { idler: L.map(i => i.id) });
  const k = (await api('GET', 'marka/' + m.id)).v.baglantilar[0].anahtar, p = await sayfa('/m/' + k, false), g = p.locator('.gundem'); await g.waitFor(); a.match(await g.innerText(), /Mart 2031\s*Onayınızda\s*.*gününe kadar\s*3 içerik.*\s*İncele/); for (const i of L) a.ok(!(await g.innerText()).includes(i.baslik)); a.equal(await p.locator('.ev [data-is=onayla]').count(), 0);
  await g.getByText('İncele').click(); await p.locator('h1', { hasText: 'Birinci iş' }).waitFor(); await p.click('[data-is=onayla]'); await p.locator('h1', { hasText: 'İkinci iş' }).waitFor(); await p.waitForTimeout(950);
  await p.fill('#yorum', 'Logo büyüsün'); await p.click('[data-is=revizyon]'); await p.locator('h1', { hasText: 'Üçüncü iş' }).waitFor();
  // Yarım bırakılan paket kaldığı yerden sürer; ekibe henüz hiçbir şey geçmez.
  a.ok((await api('GET', 'marka/' + m.id)).v.icerikler.every(i => i.durum === 'onayda')); await p.goto(KOK + '/m/' + k + '#karar.' + ay); await p.getByText('Kalan 1 içeriğe bak').click(); await p.waitForTimeout(950); await p.click('[data-is=onayla]');
  await p.locator('h1', { hasText: 'Mart 2031 paketi' }).waitFor(); a.match(await p.textContent('.paket'), /Logo büyüsün[\s\S]*2 revizyon hakkınızdan birincisi/); await p.click('[data-is=paketGonder]'); await p.getByText('Paket bize ulaştı').waitFor(); await p.getByText('Ana sayfaya dön').click(); a.match(await g.innerText(), /Revizyonda\s*.* günü onayınıza dönecek/);
  await p.goto(KOK + '/m/' + k + '#icerik.' + L[1].id); await p.reload(); await p.locator('h1', { hasText: 'İkinci iş' }).waitFor(); a.equal(await p.locator('.karar-bar, #yorum').count(), 0); await p.context().close();
  const e = await sayfa('/ekip#' + m.id + '.icerik.' + ay); await e.getByText('Revizyon listesi').waitFor(); a.match(await e.textContent('.ay-liste'), /İkinci iş[\s\S]*Logo büyüsün/); await e.click('[data-is=gonderToplu]'); a.ok(await e.locator('dialog .secimler input').isDisabled()); a.match(await e.textContent('dialog'), /istenen değişiklik yapılmadı/); await kaydet(e); await e.locator('.form-hata').getByText('listeden geçip').waitFor(); await e.check('[data-imza]'); await kaydet(e); await e.locator('.form-hata').getByText('bir kez daha').waitFor(); await kaydet(e); await e.locator('#mesaj').waitFor(); a.match(await e.inputValue('#mesaj'), /Mart 2031 revizyonu tamamlandı \(1 içerik\)/); await e.context().close();
});
T('ortak inceleme: yarım not kendiliğinden kaydedilir, ekipten başka biri başka cihazda kaldığı yerden sürdürür', async () => {
  const m = (await api('POST', 'marka', { ad: 'Ortak Marka', kisi: 'Defne' })).v, ay = '2031-04', { icerikler: L } = (await api('POST', `marka/${m.id}/toplu`, { satirlar: ['Bir iş', 'İki iş'].map((baslik, n) => ({ ay, tarih: `${ay}-0${n + 1}`, baslik, metin: 'm', linkler: ['https://a.b/1.png'] })) })).v; await api('POST', `marka/${m.id}/gonder`, { idler: L.map(i => i.id) });
  const k1 = (await api('GET', 'marka/' + m.id)).v.baglantilar[0].anahtar, k2 = (await api('POST', 'baglanti', { marka: m.id, ad: 'Can' })).v.anahtar, p = await sayfa(`/m/${k1}#karar.${L[0].id}`, false); await p.waitForSelector('#yorum');
  await p.click('[data-is=revizyon]'); await p.locator('#bildirim').getByText('Önce neyin değişmesini').waitFor(); await p.fill('#yorum', 'Zemin daha açık'); await p.locator('[data-not-durum]').getByText('Kaydedildi').waitFor(); await p.context().close();
  const q = await sayfa('/m/' + k2, false); await q.locator('.gundem').getByText('son bakan Defne, bugün').waitFor(); await q.locator('.gundem .ana').click(); await q.locator('.taslak-not').getByText('Zemin daha açık').waitFor(); a.equal(await q.inputValue('#yorum'), '');
  // Can kendi notunu ekler, hemen karar verir; bekleyen kayıt kararla birlikte gider.
  await q.fill('#yorum', 'Logo da büyüsün'); await q.click('[data-is=revizyon]'); await q.locator('h1', { hasText: 'İki iş' }).waitFor(); a.deepEqual((await api('GET', 'marka/' + m.id)).v.icerikler.find(i => i.id === L[0].id).isaret.notlar.map(n => n.kim + ':' + n.metin), ['Defne:Zemin daha açık', 'Can:Logo da büyüsün']);
  // Yazıp hemen çıkınca da not kalır.
  await q.fill('#yorum', 'Yarım kalan'); await q.evaluate(() => { location.hash = '#simdi'; }); await q.waitForSelector('.gundem'); await q.waitForTimeout(400); await q.context().close();
  const r = await sayfa(`/m/${k1}#karar.${ay}`, false); await r.locator('.paket').waitFor(); a.match(await r.textContent('.paket'), /En son Can baktı/); a.match(await r.textContent('.paket'), /Can: Yarım kalan/);
  // Başkasının notu dururken onaylanamaz.
  await r.evaluate(x => { location.hash = '#karar.' + x; }, L[0].id); await r.waitForSelector('[data-is=onayla][aria-disabled=true]'); await r.locator('[data-is=onayla]').click({ force: true }); await r.locator('#bildirim').getByText('Not varken onaylanmaz').waitFor(); a.equal((await api('GET', 'marka/' + m.id)).v.icerikler.find(i => i.id === L[0].id).isaret.tur, 'revizyon'); await r.context().close();
});
T('onay kilitlenir: değiştirme yolu yok; hiç not yoksa ay “Yayın için onayla” ile kapanır', async () => {
  const m = (await api('POST', 'marka', { ad: 'Kilit Marka', kisi: 'Defne' })).v, ay = '2031-05', { icerikler: L } = (await api('POST', `marka/${m.id}/toplu`, { satirlar: ['Bir iş', 'İki iş'].map((baslik, n) => ({ ay, tarih: `${ay}-0${n + 1}`, baslik, metin: 'm', linkler: ['https://a.b/1.png'] })) })).v; await api('POST', `marka/${m.id}/gonder`, { idler: L.map(i => i.id) });
  const k = (await api('GET', 'marka/' + m.id)).v.baglantilar[0].anahtar, p = await sayfa(`/m/${k}#karar.${L[0].id}`, false); await p.waitForSelector('[data-is=onayla].ana');
  await p.fill('#yorum', 'x'); await p.waitForSelector('[data-is=revizyon].ana'); a.equal(await p.getAttribute('[data-is=onayla]', 'aria-disabled'), 'true'); await p.fill('#yorum', ''); await p.click('[data-is=onayla].ana'); await p.locator('h1', { hasText: 'İki iş' }).waitFor(); await p.waitForTimeout(950); await p.click('[data-is=onayla]');
  await p.locator('.onayli-dizi').waitFor(); a.equal(await p.locator('.onayli-dizi .levha').count(), 2); a.ok(!(await p.textContent('.paket')).includes('Değiştir'));
  await p.locator('.onayli-dizi .levha').first().click(); await p.getByText('Onaylandı, yayına girecek').waitFor(); a.equal(await p.locator('#yorum, [data-is=onayla], [data-is=revizyon], [data-is=isaretle]').count(), 0); await p.getByText('Pakete dön').click();
  await p.locator('.paket button', { hasText: 'Ayı yayın için onayla' }).click(); await p.getByText('Mayıs 2031 yayın için onaylandı').waitFor(); a.ok((await api('GET', 'marka/' + m.id)).v.icerikler.every(i => i.durum === 'onayli')); await p.context().close();
});

T('ana sayfadan marka eklenir: boş hub’daki ilk düğme ve “+ Marka” formu açar, kaydedince markaya gider', async () => {
  const p = await sayfa('/ekip'); await p.click('.levha-ad [data-is=markaDuzenle][data-yeni]'); await p.fill('#f-ad', 'Düğmeden Marka'); await kaydet(p); await p.waitForURL(/#[\w-]+\.icerik/);
  const id = new URL(p.url()).hash.slice(1).split('.')[0]; a.equal((await api('GET', 'marka/' + id)).v.marka.ad, 'Düğmeden Marka');
  const b = await sayfa('/ekip'); await b.route('**/api/markalar', r => r.fulfill({ json: [] })); await b.reload(); const d = b.locator('[data-is]', { hasText: 'İlk markayı ekle' }); if (await d.count()) { await d.click(); await b.waitForSelector('#f-ad'); }
});

T('ekrandaki her düğmenin çalışacak işlevi vardır', async () => {
  const { readFileSync, readdirSync } = await import('node:fs'), kod = readdirSync('src/arayuz').filter(f => f.endsWith('.js')).map(f => readFileSync('src/arayuz/' + f, 'utf8')).join('\n'), govde = kod.replace(/data-is="[^"]*"/g, '');
  const adlar = new Set([...kod.matchAll(/data-is="(\w+)"/g)].map(m => m[1])); a.ok(adlar.size > 30);
  a.deepEqual([...adlar].filter(x => !new RegExp(`(^|[\\s,{.])(async )?${x}\\s*(\\(|:|=)`, 'm').test(govde)), []);
});
T('geri yolu: her iç sayfadan ana sayfaya, takvimden açılan içerikten takvime dönülür; boş ay çıkmaz sokak değildir', async () => {
  const m = await marka(), k = m.baglantilar.find(k => k.rol === 'onay').anahtar, p = await sayfa('/m/' + k, false), git = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(150); };
  for (const y of ['icerik', 'takvim', 'strateji', 'dosyalar', 'dosyalar.materyal', 'raporlar']) { await git('#' + y); await p.locator('main .geri').click(); await p.waitForSelector('.ev'); a.equal(await p.evaluate(() => location.hash), '#simdi'); }
  const i = m.icerikler.find(x => x.tarih && !['taslak', 'onayda'].includes(x.durum)); await git('#takvim.' + i.tarih.slice(0, 7)); await p.click(`.takvim [data-tasi="${i.id}"]`); await p.locator('.detay-bar .dugme', { hasText: 'Takvim' }).click(); await p.waitForSelector('.takvim'); a.equal(await p.evaluate(() => location.hash), '#takvim.' + i.tarih.slice(0, 7));
  await git('#icerik.2020-01'); a.ok(await p.locator('[data-is=ay][data-n="-1"]').isDisabled()); await p.locator('.bosluk-kart a.dugme').click(); await p.waitForSelector('.levha'); await p.context().close();
  const e = await sayfa('/ekip#nova'); await e.getByRole('link', { name: 'Bütün markalar' }).click(); await e.waitForSelector('.modul-adi'); await e.context().close();
});
T('yayın günü panoda tek pencerede biter: metin, dosya, yayımlandı', async () => {
  const p = await sayfa('/ekip'), id = await p.locator('[data-is=yayimAc]').first().getAttribute('data-id'); await p.click(`[data-is=yayimAc][data-id="${id}"]`);
  await p.waitForSelector('.yayim [data-kop=metin]'); a.ok(await p.locator('.yayim-dosya a').count()); await p.click('.yayim [data-tamam]'); await p.waitForSelector('dialog', { state: 'detached' }); await p.locator(`[data-is=yayimAc][data-id="${id}"]`).waitFor({ state: 'detached' });
  a.equal((await api('GET', 'marka/kiyi')).v.icerikler.find(i => i.id === id).durum, 'yayinda'); await p.context().close();
});

T('video kutusu videonun oranındadır; açılmazsa kapak durur ve Drive oynatıcısı aynı oranda gelir', async () => {
  const c = await tarayici.newContext({ viewport: { width: 1300, height: 900 } }), [name, value] = cerez.split('='), ORAN = ['1080/1920', '1080/1350', '1920/1080', '512/682']; await c.addCookies([{ name, value, url: KOK }]); let istek = 0;
  await c.route(u => u.origin !== KOK, r => r.abort()); await c.route('**/v/**', r => { istek++; return r.fulfill({ status: 502, body: '' }); }); await c.route('**/video/hazirla', r => r.fulfill({ json: { kalan: 0, teslimler: [] } })); let id;
  await c.route('**/api/marka/nova', async r => { const y = await (await r.fetch()).json(); id = y.icerikler.find(i => i.tip === 'carousel').id; y.teslimler = [...y.teslimler.filter(t => t.icerik !== id), ...ORAN.map((oran, n) => ({ id: 'v' + n, icerik: id, marka: 'nova', surum: 1, sira: n, url: `https://drive.google.com/file/d/${'deneme' + n}00000000000000/view`, cins: 'video', oran, sure: 64 }))]; return r.fulfill({ json: y }); });
  const p = await c.newPage(); await p.goto(KOK + '/ekip#nova'); await p.waitForSelector('main h1'); await p.goto(KOK + '/ekip#nova.icerik.' + id); await p.waitForSelector('.vid');
  const K = await p.$$eval('.serit .kare', l => l.map(k => { const r = k.getBoundingClientRect(); return r.width / r.height; })); a.equal(K.length, 4); ORAN.forEach((o, n) => { const [w, h] = o.split('/'); a.ok(Math.abs(K[n] / (w / h) - 1) < .005, o); });
  a.equal(await p.textContent('.vid .sure'), '1:04'); await p.click('.vid .oynat'); await p.waitForSelector('.serit .yaprak:first-child .cerceve:not(.vid) iframe', { timeout: 5000, state: 'attached' }); a.ok(istek >= 2, 'bir kez yeniden denenir');
  const r = await p.$eval('.serit .kare', k => { const b = k.getBoundingClientRect(); return b.width / b.height; }); a.ok(Math.abs(r / (1080 / 1920) - 1) < .005); await c.close();
});
T('hareket: geçiş sürerken dokunuş kaybolmaz, menü ve pencere kapanır, hareket istemeyende geçiş yoktur', async () => {
  const m = (await api('POST', 'marka', { ad: 'Hareket Marka', kisi: 'Defne' })).v, ay = new Date().toISOString().slice(0, 7); await api('POST', `marka/${m.id}/toplu`, { satirlar: [{ ay, tarih: `${ay}-01`, baslik: 'Bir iş', metin: 'm', linkler: ['https://a.b/1.png'] }] });
  const p = await sayfa(`/ekip#${m.id}.icerik`), sekme = ad => p.locator('.moduller a', { hasText: ad }); await p.waitForSelector('.levha'); await p.waitForTimeout(900);
  const k = await sekme('Strateji').boundingBox();
  for (const ms of [0, 30, 120, 250]) { await p.evaluate(x => { location.hash = `#${x}.takvim`; }, m.id); await p.waitForTimeout(ms); await p.mouse.click(k.x + 20, k.y + 12); await p.waitForFunction(() => /strateji$/.test(location.hash)); await p.waitForTimeout(60); }
  a.match(await p.textContent('.moduller [aria-current]'), /Strateji/);
  await sekme('İçerik').click(); await p.click('.menu summary'); await p.keyboard.press('Escape'); a.equal(await p.locator('.menu[open]').count(), 0);
  await p.click('.menu summary'); await p.locator('.menu [data-is=toplu]').click(); await p.waitForSelector('dialog[open]'); a.equal(await p.locator('.menu[open]').count(), 0); await p.click('dialog [data-kapat]'); await p.waitForFunction(() => !document.querySelector('dialog'));
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.evaluate(() => { window.gecti = 0; const f = document.startViewTransition; if (f) document.startViewTransition = x => { window.gecti++; return f.call(document, x); }; }); await sekme('Takvim').click(); await p.waitForSelector('.takvim'); a.equal(await p.evaluate(() => window.gecti), 0); await p.context().close();
});
