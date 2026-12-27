// Uydurma markalı küçük bir Notion dışa aktarımını dönüştürür, belleğe yükler, ekip ve müşteri gözüyle okur.
import test from 'node:test'; import a from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync, statSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process';
import { donustur, ayCoz, tarihCoz, gizliMi, csvCoz } from '../araclar/notiondan.mjs';
import { bellekDepo } from '../src/depo.js'; import { istek } from '../src/cekirdek.js'; import { d1 } from '../araclar/yerel.mjs'; import { d1Depo } from '../src/depo.js';

const kok = join(dirname(fileURLToPath(import.meta.url)), '..'), MD = join(kok, 'testler/ornek-notion/markdown'), HTML = join(kok, 'testler/ornek-notion/html');
const simdi = new Date('2026-12-27T09:00:00Z'), S = { simdi, digerMarkalar: ['Kıyı Mimarlık', 'Nova Seramik'] }, GIZLILER = ['UYDURMA-gizli-deger-1', 'UydurmaGizli2!', 'Uydurma.Gizli#3x'];
const yukle = y => bellekDepo(Object.entries(y.kayitlar).flatMap(([tur, l]) => l.map(v => ({ tur, id: v.id, marka: v.marka || null, veri: v }))));
const oku = async (y, depo = yukle(y)) => { const m = y.kayitlar.marka[0].id, b = y.kayitlar.baglanti[0]; return { depo, m, ekip: await istek(depo, { rol: 'ekip', ad: 'Ekip' }, 'GET', 'marka/' + m, {}, { simdi: () => simdi }), mus: await istek(depo, { rol: b.rol, ad: b.ad, marka: m, baglanti: b.id }, 'GET', 'marka/' + m, {}, { simdi: () => simdi }) }; };
const gecici = () => mkdtempSync(join(tmpdir(), 'notiondan-'));
const kur = dosyalar => { const d = gecici(); for (const [y, m] of Object.entries(dosyalar)) { mkdirSync(dirname(join(d, y)), { recursive: true }); writeFileSync(join(d, y), m); } return d; };
const cli = (...x) => spawnSync(process.execPath, [join(kok, 'araclar/notiondan.mjs'), ...x], { encoding: 'utf8', cwd: kok });

test('ay adları: beş yazım biçimi çözülür, eksik yıl uydurulmaz', () => {
  const c = x => ayCoz(x)?.aylar.map(q => `${q.yil}-${q.ay}`).join(',');
  for (const [g, b] of [['10.2025', '2025-10'], ['012026', '2026-1'], ['Ağustos 2026', '2026-8'], ['OCAK_2026', '2026-1'], ['Ocak\\_2026', '2026-1'], ['Teslim - Ocak — Şubat 2026', '2026-1,2026-2'], ['Aralık — Ocak 2027', 'null-12,2027-1'], ['Mart', 'null-3'], ['Aralık 2026 / Ocak 2027', '2026-12,2027-1']]) a.equal(c(g), b, g);
  for (const x of ['Mart ayında fuar var', '05_Plan', '132026', '2026', 'Maya Seramik']) a.equal(ayCoz(x), null, x);
});
test('tarih alanı: Notion biçimleri, aralık ve belirsizlik', () => {
  a.deepEqual([tarihCoz('December 4, 2024 8:45 PM').tarih, tarihCoz('December 4, 2024 8:45 PM').saat], ['2024-12-04', '20:45']);
  for (const x of ['@December 4, 2024 ', '4 Aralık 2024', '2024-12-04', '2024/12/04', '4.12.2024']) a.equal(tarihCoz(x).tarih, '2024-12-04', x);
  a.equal(tarihCoz('January 20, 2027 → January 22, 2027').bitis, '2027-01-22'); a.equal(tarihCoz('December 4, 2024 8:00 PM → 9:00 PM').bitis, undefined);
  a.match(tarihCoz('03/04/2027').neden, /sırası belirsiz/); a.equal(tarihCoz('03/04/2027', { sira: 'gun-ay' }).tarih, '2027-04-03'); a.equal(tarihCoz('13/04/2027').tarih, '2027-04-13');
  a.match(tarihCoz('4 Aralık').neden, /yıl/); a.match(tarihCoz('30 Şubat 2027').neden, /gün yok/); a.match(tarihCoz('@Today').neden, /okunamadı/);
});
test('şifre tanıma: değerler ve etiketler yakalanır, sıradan metin kalmaz', () => {
  for (const x of ['Instagram şifresi: abc', 'ŞİFRE', 'Password', 'kullanıcı adı novaseramik', 'UydurmaGizli2!', 'info@nova.example / deneme123', 'https://a.example/x?password=1', 'https://u:p@a.example/']) a.ok(gizliMi(x), x);
  for (const x of ['#Seramik2027', '@novaseramik', 'https://drive.google.com/file/d/aB3-pass_Xy/view', 'Pasta tarifi ve pinler', 'info@nova.example', 'Fuar 12–15 Mart 2027, Salon 3!', '%50 indirim']) a.ok(!gizliMi(x), x);
});
test('CSV: BOM, tırnak, hücre içi satır', () => a.deepEqual(csvCoz('\uFEFFName,Not\r\n"A, ""b""","iki\nsatır"\r\n'), { basliklar: ['Name', 'Not'], satirlar: [['A, "b"', 'iki\nsatır']] }));

test('Markdown dışa aktarımı: ekip bütün kayıtları doğru yerde görür', async () => {
  const { yedek, rapor } = donustur(MD, S), { ekip: e } = await oku(yedek), ic = b => e.icerikler.find(i => i.baslik === b), dos = i => e.teslimler.filter(t => t.icerik === i.id);
  a.equal(yedek.surum, 1); a.equal(e.marka.ad, 'Nova Seramik'); a.equal(rapor.denge, 0, 'her satır tam bir kez sayılır');
  a.deepEqual(e.donemler.map(d => [d.ay, d.klasor.split('/').pop()]).sort(), [['2026-10', 'ornekEkim'], ['2026-11', 'ornekKasim'], ['2027-01', 'ornekAralik']]);
  const s = ic('Fırından çıkan ilk seri'); a.deepEqual([s.tarih, s.saat, s.durum, s.ay], ['2026-12-03', '16:30', 'yayinda', '2026-12']);
  a.equal(s.metin, 'İlk seri bu sabah çıktı.\n\nHer plaka üç hafta dinlendi.'); a.equal(s.metin2, 'The first batch is out.'); a.match(s.icNot, /Altyazı kontrol/); a.match(s.icNot, /üstü çizili: Eski cümle/); a.equal(dos(s).length, 1, 'CSV ve sayfadaki aynı link bir kez');
  a.equal(ic('Köşe detayı').durum, 'taslak'); a.match(ic('Köşe detayı').icNot, /revizyon/); a.equal(ic('Avlulu ev').durum, 'taslak'); a.equal(dos(ic('Avlulu ev')).length, 2);
  const r = ic('Fırının ilk ışığı'); a.deepEqual([r.tip, r.tarih, dos(r).length], ['reel', '2027-02-04', 1]); const d = ic('Derz nasıl kaybolur?'); a.deepEqual([d.tip, d.tarih, dos(d)[0].url], ['carousel', '2027-02-11', 'https://www.figma.com/design/ornekFigma/Derz']);
  a.deepEqual(e.marka.sutunlar, [{ ad: 'Malzeme', hedef: 40, not: 'Doku, renk, üretim' }, { ad: 'Proje', hedef: 60, not: 'Tamamlanan mekânlar' }]); a.deepEqual(e.marka.odak, [{ ad: 'Toprak koleksiyonu lansmanı', donem: 'Ocak–Şubat', not: 'Yeni altı renk' }]);
  a.match(e.marka.ton, /Sakin ve bilgili/); a.match(e.marka.kitle, /Mimarlar/); a.deepEqual(e.marka.hesaplar, [{ ad: 'Instagram', platform: 'Instagram', not: 'Haftada üç gönderi, akşam saatleri' }]);
  a.deepEqual(e.etkinlikler.map(x => [x.ad, x.tarih || x.belirsiz, x.bitis || null, x.yer || null]).sort(), [['Koleksiyon lansmanı', '2027-01-20', '2027-01-22', 'Showroom'], ['Mimar buluşması', 'Mayıs 2027', null, null], ['Tasarım fuarı', '2027-03-12', '2027-03-15', null], ['Yılbaşı', '2026-12-31', null, null]]);
  a.deepEqual(e.teslimler.filter(t => !t.icerik).map(t => [t.baslik, t.bolum]).sort(), [['Logo ve renk paketi', 'Marka varlıkları'], ['Reports · Kasım 2026', 'Sunum']]);
  a.ok(!e.icerikler.some(i => ['onayda', 'onayli', 'revizyon'].includes(i.durum)), 'hiçbir içerik kendiliğinden onaya açılmaz'); a.match(e.baglantilar[0].anahtar, /^[\w-]{32}$/); a.equal(e.olaylar.length, 0);
});
test('müşteri paketi: taslak, iç not, şifre ve başka marka adı görünmez', async () => {
  const { yedek } = donustur(MD, S), { mus } = await oku(yedek), m = JSON.stringify(mus); a.deepEqual(mus.icerikler.map(i => i.baslik), ['Fırından çıkan ilk seri']); a.equal(mus.donemler.length, 3); a.equal(mus.etkinlikler.length, 4);
  for (const x of ['Kıyı', 'Altyazı', 'Avlulu', 'icNot', 'anahtar', 'Bütçe onayı', ...GIZLILER]) a.ok(!m.includes(x), x);
});
test('özet: şifre değeri hiçbir yere yazılmaz; taşınmayan her şey adıyla söylenir', () => {
  const { yedek, rapor, ozet } = donustur(MD, S), hepsi = JSON.stringify([yedek, rapor]) + ozet; for (const x of GIZLILER) a.ok(!hepsi.includes(x), 'sızan değer');
  a.match(ozet, /şifre bulundu, taşınmadı: “Sosyal Medya Şifreler”/); a.match(ozet, /şifre bulundu, taşınmadı: “Ekip Notları”/); a.ok(!hepsi.includes('novaseramik'), 'kullanıcı adı da atılır');
  for (const x of ['Müzik seçimi', 'yayın yok', 'Tarihsiz fikir', '03/04/2027', '23 Nisan', 'Salı günü', 'kapak.png', 'Eski rapor', 'Ornek Park', '12. ay', 'ornekMart', 'December 20, 2023', 'Bütçe onayı']) a.ok(rapor.anlamadi.some(q => q.metin.includes(x)), x);
  a.equal(rapor.uyari.filter(u => u.includes('Kıyı Mimarlık')).length, 2); a.ok(!rapor.uyari.some(u => u.includes('İÇ DENETİM')));
});
test('şifre çocuk sayfanın adında ya da ekinde bile yazdırılmaz', () => {
  const d = kur({ 'Marka HUB.md': '# Marka HUB\n\n## Şifreler\n\n### Instagram\n\nzayifparola\n\n## Odak\n\n- Lansman\n', 'Marka HUB/Şifreler.md': '# Şifreler\n', 'Marka HUB/Şifreler/cokgizlidir.md': '# cokgizlidir\n\nx\n', 'Marka HUB/Şifreler/cokgizliek.png': '', 'Marka HUB/Instagram şifre kedi.md': '# Instagram şifre kedi\n\nx\n', 'Marka HUB/Hesaplar 1_all.csv': 'Name,Password\nInstagram,baskagizli\n', 'Marka HUB/Liste.csv': 'Name,Not\nA,şifre: ucuncugizli\n' });
  const { yedek, rapor, ozet } = donustur(d, { simdi }), h = JSON.stringify([yedek, rapor]) + ozet; for (const x of ['zayifparola', 'cokgizli', 'kedi', 'baskagizli', 'ucuncugizli']) a.ok(!h.includes(x), x); a.equal(rapor.denge, 0); a.deepEqual(yedek.kayitlar.marka[0].odak, [{ ad: 'Lansman', donem: '', not: '' }]); rmSync(d, { recursive: true });
});
test('--yil: yalnız yılı yazmayanlara uygulanır ve özette söylenir', () => {
  const { yedek, ozet } = donustur(MD, { ...S, yil: 2027, tarihSirasi: 'gun-ay' }), k = yedek.kayitlar; a.ok(k.donem.some(d => d.ay === '2027-03' && d.klasor.endsWith('ornekMart'))); a.ok(k.donem.some(d => d.ay === '2026-10')); a.ok(k.etkinlik.some(e => e.tarih === '2027-04-23')); a.ok(k.icerik.some(i => i.baslik === 'Hikâye anketi' && i.tarih === '2027-04-03' && i.tip === 'story')); a.match(ozet, /--yil 2027 sayıldı/);
  const d = kur({ 'Marka HUB.md': '# Marka HUB\n', 'Marka HUB/2024 Arşiv.md': '# 2024 Arşiv\n\n# Mart\n\n[05_Plan](https://drive.google.com/drive/folders/a)\n' }); a.equal(donustur(d, { simdi, yil: 2026 }).yedek.kayitlar.donem[0].ay, '2024-03', 'sayfanın kendi yılı seçenekten üstündür'); rmSync(d, { recursive: true });
});
test('aynı klasöre bağlı iki ay ve tekrarlanan link uyarılır', () => {
  const l = 'https://drive.google.com/drive/folders/ayni', d = kur({ 'Marka HUB.md': `# Marka HUB\n\n# Ocak 2026\n\n[05_Plan](${l})\n\n# Şubat 2026\n\n[05_Plan](${l})\n\n[05_Plan](https://drive.google.com/drive/folders/ikinci)\n` }), { yedek, rapor } = donustur(d, { simdi }); a.equal(yedek.kayitlar.donem.length, 2); a.ok(rapor.uyari.some(u => /aynı klasöre bağlı/.test(u))); a.ok(yedek.kayitlar.teslim.some(t => /ikinci/.test(t.url)), 'ikinci klasör kaybolmaz'); rmSync(d, { recursive: true });
});
test('HTML dışa aktarımı aynı yoldan geçer', async () => {
  const { yedek, rapor } = donustur(HTML, { simdi }), { ekip, mus } = await oku(yedek); a.equal(rapor.denge, 0); a.equal(ekip.marka.ad, 'Kum Atölyesi'); a.equal(ekip.donemler[0].klasor, 'https://drive.google.com/drive/folders/ornekKum?usp=sharing&x=1'); a.equal(ekip.donemler[0].ay, '2027-01');
  a.deepEqual(ekip.icerikler.map(i => [i.baslik, i.tarih, i.tip, i.durum]).sort(), [['Eski kalıp', '2026-12-02', 'post', 'yayinda'], ['Kum ve ışık', '2027-01-08', 'story', 'taslak']]); a.equal(mus.icerikler[0].metin, 'Kalıp yüz yıllık & hâlâ çalışıyor.');
});
test('iki kez taşımak kopya üretmez; hub’daki düzenleme ezilmez', async () => {
  const bir = donustur(MD, S).yedek, iki = donustur(MD, { ...S, simdi: new Date('2026-12-28T09:00:00Z') }).yedek, id = y => Object.entries(y.kayitlar).flatMap(([t, l]) => l.map(v => t + v.id)).sort(); a.deepEqual(id(bir), id(iki)); a.equal(new Set(id(bir)).size, id(bir).length);
  const { depo, m, ekip } = await oku(bir), kim = { rol: 'ekip', ad: 'E' }, i = ekip.icerikler.find(x => x.baslik === 'Avlulu ev'); await istek(depo, kim, 'PUT', 'icerik/' + i.id, { metin: 'Hub’da düzeltildi' }); await istek(depo, kim, 'PUT', `donem/${m}/2026-11`, { odak: 'Kasım odağı', klasor: null });
  const uc = donustur(MD, { ...S, onceki: await istek(depo, kim, 'GET', 'yedek') }).yedek.kayitlar; for (const t of ['icerik', 'teslim', 'etkinlik', 'baglanti', 'marka']) a.equal(uc[t].length, 0, t); a.equal(uc.donem.length, 1); a.equal(uc.donem[0].odak, 'Kasım odağı'); a.match(uc.donem[0].klasor, /ornekKasim/);
  const elle = bellekDepo(), mm = await istek(elle, kim, 'POST', 'marka', { ad: 'NOVA SERAMİK', ton: 'Bizim ton' }), d = donustur(MD, { ...S, onceki: await istek(elle, kim, 'GET', 'yedek') }).yedek.kayitlar; a.equal(d.marka[0].id, mm.id, 'elle açılmış marka bulunur'); a.equal(d.marka[0].ton, 'Bizim ton'); a.ok(d.marka[0].sutunlar.length); a.equal(d.baglanti.length, 0, 'müşterinin çalışan linki değişmez'); a.ok(d.icerik.every(x => x.marka === mm.id));
});
test('birden çok ana sayfa ya da yalnız zip varsa durur', () => {
  const d = kur({ 'A HUB.md': '# A HUB\n', 'B HUB.md': '# B HUB\n' }); a.throws(() => donustur(d, { simdi }), /2 ayrı ana sayfa/); const z = kur({ 'Export-1-Part-1.zip': '' }); a.throws(() => donustur(z, { simdi }), /yalnız zip/); rmSync(d, { recursive: true }); rmSync(z, { recursive: true });
});
test('komut satırı: prova yazmaz, repoya yazmaz, anahtar korunur, SQL yüklenir', async () => {
  const d = gecici(), c = join(d, 'tasima.json'), p = cli(MD, '--prova', '--cikti', c); a.equal(p.status, 0, p.stderr); a.ok(!existsSync(c)); a.match(p.stdout, /PROVA/); for (const x of GIZLILER) a.ok(!(p.stdout + p.stderr).includes(x));
  const r = cli(MD, '--cikti', join(kok, 'docs/x.json')); a.equal(r.status, 1); a.match(r.stderr, /herkese açık/); a.ok(!existsSync(join(kok, 'docs/x.json')));
  a.equal(cli(MD, '--cikti', c).status, 0); const k1 = JSON.parse(readFileSync(c)).kayitlar.baglanti[0]; a.equal(statSync(c).mode & 0o777, 0o600); const y2 = cli(MD, '--cikti', c); a.equal(JSON.parse(readFileSync(c)).kayitlar.baglanti[0].anahtar, k1.anahtar); a.ok(!y2.stdout.includes(k1.anahtar), 'anahtar ekrana yazılmaz');
  const sql = spawnSync(process.execPath, [join(kok, 'araclar/yedekten-sql.mjs'), c], { encoding: 'utf8' }).stdout, db = d1(); for (let n = 0; n < 2; n++) for (const s of sql.split(/;\n(?=INSERT|$)/).filter(Boolean)) await db.prepare(s).run();
  const y = JSON.parse(readFileSync(c)), { ekip } = await oku(y, d1Depo(db)); a.equal(ekip.icerikler.length, y.kayitlar.icerik.length); a.equal(ekip.teslimler.length, y.kayitlar.teslim.length); for (const x of [['--yil', '26'], ['--bilinmeyen']]) a.equal(cli(MD, '--prova', ...x).status, 1); rmSync(d, { recursive: true });
});
