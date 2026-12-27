// Tek komutla kurulum ve güncelleme:  npm run kur        (hiçbir şeyi değiştirmeden göster: npm run kur -- --prova)
// Yalnız Node'un kendi modüllerini kullanır; bağımlılıkları kendisi kurar. Hiçbir adım veri silmez, tekrar çalıştırmak güvenlidir.
import { spawn } from 'node:child_process';
import { randomBytes, randomInt } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = fileURLToPath(new URL('..', import.meta.url)), yol = (...p) => join(KOK, ...p);
const PROVA = process.argv.includes('--prova') || !!process.env.npm_config_prova; // "--" unutulursa npm bayrağı buraya koyar
const TANINMAYAN = process.argv.slice(2).filter(x => x !== '--prova');
const YEREL = 'wrangler.yerel.toml', EN_AZ_NODE = [22, 19];
const BEKLE = Number(process.env.KUR_BEKLE_MS || 5000), DENEME = Number(process.env.KUR_DENEME || 30);
// npm önbelleği klasörün içindedir: ~/.npm eskiden sudo ile kullanıldıysa oraya yazılamaz ve kurulum EACCES ile durur.
const ONBELLEK = yol('.npm-onbellek');
const ortam = { ...process.env, npm_config_cache: ONBELLEK, PATH: [process.env.PATH, yol('node_modules', '.bin')].join(delimiter), NO_COLOR: '1', FORCE_COLOR: '0', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', WRANGLER_NO_SKILLS_UPDATE_PROMPTS: 'true' };

class Dur extends Error { constructor(mesaj, ayrinti) { super(mesaj); this.ayrinti = ayrinti; } }
const yaz = (m = '') => console.log(m), adim = m => yaz('\n→ ' + m), iyi = m => yaz('  ✓ ' + m), not = m => yaz('  · ' + m), dikkat = m => yaz('  ! ' + m);

// ---- yardımcılar ----
function calistir(komut, arg, { girdi, ekran } = {}) {
  return new Promise(coz => {
    const s = spawn(komut, arg, { cwd: KOK, env: ortam, stdio: ekran ? 'inherit' : ['pipe', 'pipe', 'pipe'] });
    let cikti = '', hata = '';
    s.on('error', e => coz({ kod: -1, yok: e.code === 'ENOENT', cikti, hata: String(e.message) }));
    s.on('close', kod => coz({ kod, cikti, hata }));
    if (ekran) return;
    s.stdout.setEncoding('utf8').on('data', d => { cikti += d; }); s.stderr.setEncoding('utf8').on('data', d => { hata += d; });
    s.stdin.on('error', () => {}); s.stdin.end(girdi ?? '');
  });
}
const wrangler = (arg, sec) => calistir('wrangler', arg, sec);
const metin = y => (y.cikti + '\n' + y.hata).replace(/\x1b\[[\d;]*m/g, '').trim();
/** Uyarı satırlarının arasından JSON'u ayıklar. */
function jsonAl(s) {
  const l = s.split('\n');
  for (let i = 0; i < l.length; i++) if (/^\s*[[{]/.test(l[i])) for (let j = l.length; j > i; j--) try { return JSON.parse(l.slice(i, j).join('\n')); } catch { /* sonraki aralık */ }
}
function neden(s) {
  if (/fetch failed|ENOTFOUND|EAI_AGAIN|ECONN|ETIMEDOUT|network/i.test(s)) return 'İnternet bağlantısı kurulamadı. Bağlantınızı (varsa VPN’i) denetleyip aynı komutu yeniden çalıştırın.';
  if (/code: (10000|9109|9106)\b|Authentication error|not authenticated|CLOUDFLARE_API_TOKEN|Failed to fetch auth token/i.test(s)) return 'Cloudflare girişi geçersiz ya da bu hesapta yetkiniz yok. Önce `npx wrangler logout`, sonra yeniden `npm run kur` yazın.';
  if (/code: 10034\b|verify your email|email.*verif/i.test(s)) return 'Cloudflare hesabının e-postası doğrulanmamış. Cloudflare’dan gelen e-postadaki bağlantıyı açıp yeniden deneyin.';
  if (/maximum number of|limit.*(reached|exceeded)|code: 7406\b/i.test(s)) return 'Cloudflare hesabınız bir kota sınırına ulaşmış. Hiçbir şey silmeden önce Cloudflare panelinden kullanımınıza bakın.';
  return 'Aynı komutu yeniden çalıştırın; kaldığı yerden sürer. Yine olursa aşağıdaki ayrıntıyı bize iletin.';
}
const zorunlu = (y, ne) => { if (y.kod !== 0) throw new Dur(`${ne}\n  ${neden(metin(y))}`, metin(y)); return y; };

let satirlar;
async function sor(soru) {
  if (process.stdin.isTTY) {
    const r = createInterface({ input: process.stdin, output: process.stdout });
    // Ctrl+C ve Ctrl+D "vazgeç" demektir.
    try { return await new Promise(coz => { r.on('SIGINT', () => { coz(null); r.close(); }); r.on('close', () => coz(null)); r.question(soru).then(coz, () => coz(null)); }); } finally { r.close(); }
  }
  satirlar ??= readFileSync(0, 'utf8').split('\n').slice(0, -1);
  const y = satirlar.shift() ?? null; yaz(soru + (y ?? '')); return y;
}
async function onay(soru, varsayilan) {
  for (;;) {
    const y = (await sor(`\n  ${soru} ${varsayilan ? '[E/h]' : '[e/H]'} `))?.trim().toLocaleLowerCase('tr');
    if (y === undefined) return false;
    if (y === '') return varsayilan;
    if (/^(e|evet|y|yes)$/.test(y)) return true;
    if (/^(h|hayır|hayir|n|no)$/.test(y)) return false;
    yaz('  E (evet) ya da H (hayır) yazıp Enter’a basın.');
  }
}
const vazgec = () => { throw new Dur('Vazgeçildi; Cloudflare’da hiçbir şey değiştirilmedi.'); };

// ---- adımlar ----
function nodeDenetle() {
  const [a, b] = process.versions.node.split('.').map(Number);
  if (a < EN_AZ_NODE[0] || (a === EN_AZ_NODE[0] && b < EN_AZ_NODE[1])) throw new Dur(`Node.js sürümünüz eski (${process.versions.node}). En az ${EN_AZ_NODE.join('.')} gerekir.\n  https://nodejs.org adresinden LTS sürümünü kurun, Terminal’i kapatıp açın ve komutu yeniden yazın.`);
}

async function girisYap() {
  const bak = async () => {
    const y = await wrangler(['whoami', '--json']);
    if (y.yok) throw new Dur('Cloudflare aracı (wrangler) bulunamadı. Önce `npm install`, sonra yeniden `npm run kur` yazın.');
    const v = jsonAl(y.cikti);
    if (y.kod === 0 && v?.loggedIn) return v;
    if (v?.loggedIn === false || /not (logged in|authenticated)|Authentication error|Failed to fetch auth token|code: (10000|9109)/i.test(metin(y))) return null;
    return zorunlu({ ...y, kod: y.kod || 1 }, 'Cloudflare girişi denetlenemedi.');
  };
  let v = await bak();
  if (!v) {
    if (PROVA) { dikkat('Cloudflare girişi yok. Gerçek kurulumda tarayıcı açılıp izin istenir; hesap bilgisi görülemediği için prova burada biter.'); return null; }
    yaz('  Şimdi tarayıcınız açılacak. Cloudflare sayfasında “Allow / Authorize” düğmesine basın, sonra buraya dönün.');
    await wrangler(['login'], { ekran: true });
    v = await bak();
    if (!v) throw new Dur('Cloudflare girişi tamamlanmadı.\n  `npm run kur` komutunu yeniden çalıştırın ve açılan sayfada izin verin. Sayfa açılmazsa Terminal’de görünen adresi Chrome’a yapıştırın.');
  }
  iyi('Giriş yapılmış' + (v.email ? `: ${v.email}` : '')); return v;
}

async function hesapSec(v, onceki) {
  const h = v.accounts || [];
  if (!h.length) throw new Dur('Bu girişle erişilebilen bir Cloudflare hesabı yok.\n  `npx wrangler logout` yazıp `npm run kur` ile doğru e-postadan yeniden girin.');
  if (onceki) {
    const e = h.find(x => x.id === onceki);
    if (!e) throw new Dur(`Hub daha önce başka bir Cloudflare hesabına kurulmuş; şu anki girişiniz o hesabı görmüyor.\n  \`npx wrangler logout\` yazıp \`npm run kur\` ile o hesabın e-postasından girin.\n  Bilerek yeni hesaba geçiyorsanız önce ${YEREL} dosyasının adını değiştirin (veriler kendiliğinden taşınmaz).`);
    return e;
  }
  if (h.length === 1) return h[0];
  if (PROVA) { h.forEach((x, i) => not(`${i + 1}) ${x.name}`)); dikkat('Birden çok hesap var. Gerçek kurulumda hangisi olacağı sorulur; prova burada biter.'); return null; }
  yaz('  Birden çok hesabınız var. Teklif sisteminin (griyer-os) bulunduğu hesabı seçin:');
  h.forEach((x, i) => yaz(`    ${i + 1}) ${x.name}`));
  for (;;) {
    const y = await sor(`  Numara (1–${h.length}): `); if (y === null) vazgec();
    if (/^\d+$/.test(y.trim()) && h[y - 1]) return h[y - 1];
    yaz('  Listedeki numaralardan birini yazın.');
  }
}

const dbBul = async ad => {
  const y = zorunlu(await wrangler(['d1', 'list', '--json']), 'Veritabanı listesi okunamadı.'), l = jsonAl(y.cikti);
  // Liste okunamadıysa "yok" sayıp ikinci bir veritabanı açmayız.
  if (!Array.isArray(l)) throw new Dur('Veritabanı listesi anlaşılamadı; güvenli olmadığı için durdum.\n  ' + neden(''), metin(y));
  return l.find(x => x.name === ad)?.uuid || null;
};
/** Secret adları; Worker henüz yoksa null. Başka her hatada durur: var olan bir anahtarın üstüne yazma tehlikesi olmasın. */
async function gizliler(ad) {
  const y = await wrangler(['secret', 'list', '--name', ad, '--format', 'json']);
  if (y.kod !== 0 && /Worker ".*" not found|code: (10007|10090)\b/i.test(metin(y))) return null;
  zorunlu(y, 'Kayıtlı şifrelerin listesi okunamadı.');
  const l = jsonAl(y.cikti);
  if (!Array.isArray(l)) throw new Dur('Kayıtlı şifrelerin listesi anlaşılamadı; güvenli olmadığı için durdum.\n  ' + neden(''), metin(y));
  return l.map(x => x.name);
}

function yerelYaz(sablon, hesap, db) {
  let n = 0;
  const s = sablon.replace(/^database_id\s*=.*$/m, () => { n++; return `database_id = "${db}"`; });
  if (!n) throw new Dur('wrangler.toml içinde database_id satırı bulunamadı. Dosyaları yeniden indirip deneyin.');
  const h = yol(YEREL);
  writeFileSync(h + '.yeni', `# npm run kur üretti. Bu bilgisayara özeldir, repoya konmaz; elle değiştirmeyin (her çalıştırmada wrangler.toml'dan yenilenir).\naccount_id = "${hesap}"\n${s}`);
  renameSync(h + '.yeni', h);
}

async function yayimla(hesap) {
  const k = mkdtempSync(join(tmpdir(), 'hub-kur-')), dosya = join(k, 'cikti.ndjson'); ortam.WRANGLER_OUTPUT_FILE_PATH = dosya;
  try {
    const arg = ['deploy', '-c', YEREL];
    let y = await wrangler(arg);
    if (y.kod !== 0 && /workers\.dev subdomain|workers\/onboarding/i.test(metin(y))) {
      yaz('  Bu hesapta henüz bir workers.dev adresi yok; bir kereliğine seçilecek. Cloudflare aracı İngilizce soracak:');
      yaz('    1. “register a workers.dev subdomain now?” → y');
      yaz('    2. “What would you like your subdomain to be?” → örneğin studiogriyer (adres griyer-hub.studiogriyer.workers.dev olur)');
      yaz('    3. “Ok to proceed?” → y\n');
      y = await wrangler(arg, { ekran: true });
      if (y.kod !== 0) throw new Dur(`workers.dev adresi oluşturulamadı.\n  Chrome’da https://dash.cloudflare.com/${hesap}/workers/onboarding sayfasını açıp adresi orada seçin, sonra \`npm run kur\` yazın.`);
    }
    zorunlu(y, 'Yayımlama tamamlanamadı. Varsa önceki sürüm çalışmaya devam eder.');
    const olay = existsSync(dosya) ? readFileSync(dosya, 'utf8').split('\n').filter(Boolean).map(s => { try { return JSON.parse(s); } catch { return {}; } }).filter(x => x.type === 'deploy').pop() : null;
    const adresler = (olay?.targets || []).map(String).filter(x => /^https?:\/\/[^\s*]+$/.test(x));
    return (adresler.find(x => x.includes('workers.dev')) || adresler[0] || metin(y).match(/https:\/\/[\w.-]+\.workers\.dev/)?.[0])?.replace(/\/$/, '') || null;
  } finally { delete ortam.WRANGLER_OUTPUT_FILE_PATH; rmSync(k, { recursive: true, force: true }); }
}

const gizliYaz = async (ad, deger) => zorunlu(await wrangler(['secret', 'put', ad, '-c', YEREL], { girdi: deger }), `${ad} kaydedilemedi.`);
/** Karışan harfler (0/o, 1/l/i) olmadan 20 karakter: telefonda okunabilir, tahmin edilemez. */
const sifreUret = () => Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join('')).join('-');

async function yokla(adres) {
  const al = (y, h = {}) => fetch(adres + y, { headers: h, redirect: 'manual', signal: AbortSignal.timeout(10000) });
  const access = y => y.status >= 300 && y.status < 400 && /cloudflareaccess\.com/.test(y.headers.get('location') || '');
  let son = '';
  for (let i = 0; i < DENEME; i++) {
    if (i) { if (i === 1) not('Yeni adresin açılması birkaç dakika sürebilir, bekliyorum…'); await new Promise(t => setTimeout(t, BEKLE)); }
    try {
      const b = await al('/api/ben');
      if (access(b)) return { sorun: 'Cloudflare Access bütün siteyi kapatmış; müşteriler giriş ekranı görür.\n  Access uygulamasının yolunu yalnız `ekip` yapın (docs/KURULUM.md, “E-posta ile giriş”).' };
      if (b.status !== 401) { son = `/api/ben ${b.status} döndü`; continue; }
      // Uydurma bir müşteri linki tabloyu okutur: tablo yoksa 503 gelir.
      const t = await al('/api/ben', { 'x-hub-anahtar': 'kurulum-yoklamasi'.padEnd(32, '-') });
      if (t.status !== 401) { son = `veritabanı yoklaması ${t.status} döndü`; continue; }
      const e = await al('/ekip');
      if (access(e) || (e.status === 200 && (await e.text()).includes('id="uyg"'))) return {};
      son = `/ekip ${e.status} döndü`;
    } catch (e) { son = e.cause?.code || e.message; }
  }
  return { sorun: `Yayımlandı ama adres henüz beklendiği gibi yanıt vermiyor (${son}).\n  Beş dakika sonra tarayıcıda açmayı deneyin; olmazsa \`npm run kur\` komutunu yeniden çalıştırın.` };
}

// ---- akış ----
async function kur() {
  yaz(PROVA ? 'GRIYER Hub · PROVA (hiçbir şey değiştirilmez)' : 'GRIYER Hub · kurulum / güncelleme');
  nodeDenetle();

  adim('Gerekli araçlar');
  if (PROVA) {
    if ((await wrangler(['--version'])).yok) { dikkat('Araçlar henüz kurulu değil. Gerçek kurulum bunları kendisi indirir. Provanın devamı için önce `npm install --cache .npm-onbellek` yazın.'); return; }
    iyi('Kurulu');
  } else {
    not('Hazırlanıyor (ilk seferde bir iki dakika)…');
    const y = await calistir('npm', ['install', '--no-audit', '--no-fund']);
    zorunlu(y, 'Gerekli araçlar indirilemedi.'); rmSync(ONBELLEK, { recursive: true, force: true }); iyi('Hazır');
  }

  adim('Cloudflare girişi');
  const v = await girisYap(); if (!v) return;

  const sablon = readFileSync(yol('wrangler.toml'), 'utf8'), al = (s, k) => s.match(new RegExp(`^${k}\\s*=\\s*"([^"]+)"`, 'm'))?.[1];
  const ad = al(sablon, 'name'), dbAd = al(sablon, 'database_name');
  const eski = existsSync(yol(YEREL)) ? readFileSync(yol(YEREL), 'utf8') : '', eskiDb = al(eski, 'database_id');

  adim('Hesap');
  const hesap = await hesapSec(v, al(eski, 'account_id')); if (!hesap) return;
  ortam.CLOUDFLARE_ACCOUNT_ID = hesap.id; iyi(`Kurulacak hesap: ${hesap.name}`);

  adim('Şu anki duruma bakılıyor');
  let db = await dbBul(dbAd); const dbVardi = !!db; const gizli = await gizliler(ad);
  const ekipVar = !!gizli?.includes('EKIP_SIFRE'), igVar = !!gizli?.includes('IG_SIFRE');
  not(`Veritabanı “${dbAd}”: ${db ? 'var, içindekilerle aynen kullanılacak' : 'yok, oluşturulacak'}`);
  not('Tablolar: eksik olan eklenecek, var olana dokunulmayacak');
  not(`Site “${ad}”: ${gizli ? 'var, yeni sürüm yayımlanacak' : 'yok, ilk kez yayımlanacak'}`);
  // IG_SIFRE her zaman EKIP_SIFRE'den sonra yazılır; o var da bu yoksa şifre bilerek silinmiştir (yalnız Access).
  const ekipSilinmis = igVar && !ekipVar;
  not(`Ekip şifresi: ${ekipVar ? 'var, değişmeyecek' : ekipSilinmis ? 'silinmiş; gerekip gerekmediği sorulacak' : 'yok, üretilip bir kez gösterilecek'}`);
  not(`Instagram anahtar kilidi (IG_SIFRE): ${igVar ? 'var, değişmeyecek' : 'yok, üretilecek'}`);
  if (!['Regular', 'Medium', 'SemiBold'].every(x => existsSync(yol('yayin', 'fonts', `SuisseIntl-${x}.otf`)))) not('Suisse fontu yayin/fonts içinde yok; site Inter ile açılır. Sonradan ekleyebilirsiniz (docs/KURULUM.md).');

  const supheli = [];
  if (db && eskiDb && eskiDb !== db) supheli.push(`Bu bilgisayardaki kayıt başka bir veritabanını gösteriyor. Devam ederseniz site, hesapta şu an “${dbAd}” adını taşıyan veritabanına bağlanır.`);
  if (!db && eskiDb) supheli.push(`Hub daha önce kurulmuş ama “${dbAd}” veritabanı hesapta görünmüyor. Devam ederseniz BOŞ bir veritabanı açılır; eski veriler görünmez.`);
  else if (!db && gizli) supheli.push(`Hesapta “${ad}” adında bir site zaten var ama “${dbAd}” veritabanı yok. Devam ederseniz o sitenin üstüne yazılır.`);
  supheli.forEach(dikkat);

  if (PROVA) { yaz('\nProva bitti, hiçbir şey değiştirilmedi. Gerçek kurulum: npm run kur'); return; }
  if (!await onay(`“${hesap.name}” hesabında devam edilsin mi?`, !supheli.length)) vazgec();
  const sifreGerek = !ekipVar && (!ekipSilinmis || await onay('Ekip şifresi silinmiş. Yalnız e-posta (Access) ile giriyorsanız H deyin. Yeni şifre üretilsin mi?', false));

  adim('Veritabanı');
  if (!db) {
    const y = zorunlu(await wrangler(['d1', 'create', dbAd, '--update-config=false']), 'Veritabanı oluşturulamadı.');
    db = metin(y).match(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i)?.[0] || await dbBul(dbAd);
    if (!db) throw new Dur('Veritabanı oluşturuldu ama kimliği okunamadı. Aynı komutu yeniden çalıştırın; var olanı bulup sürdürür.', metin(y));
    iyi('Oluşturuldu');
  } else iyi('Var olan kullanılıyor');
  yerelYaz(sablon, hesap.id, db);
  // --file yerine --command: dosya yüklemesi sırasında D1 canlı siteyi kısa süre yanıtsız bırakır.
  const sql = readFileSync(yol('sunucu', 'sema.sql'), 'utf8').replace(/^\s*--.*$/gm, '').trim();
  zorunlu(await wrangler(['d1', 'execute', dbAd, '--remote', '--yes', '-c', YEREL, '--command', sql]), 'Tablolar oluşturulamadı.');
  iyi('Tablolar hazır');

  adim('Site hazırlanıyor');
  zorunlu(await calistir(process.execPath, [yol('araclar', 'derle.mjs')]), 'Site dosyaları hazırlanamadı.'); iyi('Dosyalar hazır');

  adim('Yayımlanıyor');
  const adres = await yayimla(hesap.id); iyi('Yayımlandı');

  adim('Şifreler');
  if (sifreGerek) {
    const s = sifreUret(); await gizliYaz('EKIP_SIFRE', s);
    yaz(`\n  ┌─────────────────────────────────────────┐\n  │  Ekip şifresi:  ${s} │\n  └─────────────────────────────────────────┘\n  Şimdi şifre yöneticinize kaydedin; bir daha gösterilmez.\n`);
  } else if (ekipVar) iyi(`Ekip şifresi yerinde. Unuttuysanız: npx wrangler secret put EKIP_SIFRE -c ${YEREL}`);
  else not('Ekip şifresi eklenmedi; giriş yalnız Access ile.');
  if (!igVar && dbVardi) dikkat('Instagram anahtar kilidi yeniden üretiliyor. Daha önce Instagram bağladıysanız o hesapları bir kez daha bağlamanız gerekir.');
  if (!igVar) { await gizliYaz('IG_SIFRE', randomBytes(32).toString('base64url')); iyi('Instagram anahtar kilidi oluşturuldu'); } else iyi('Instagram anahtar kilidi yerinde');

  adim('Son denetim');
  if (!adres) { dikkat('Yayımlandı ama adresi okuyamadım. Cloudflare → Workers & Pages → griyer-hub sayfasında görünür; sonuna /ekip ekleyin.'); return; }
  const y = await yokla(adres);
  if (y.sorun) { yaz(`\n  Adres: ${adres}/ekip`); throw new Dur(y.sorun); }
  iyi('Site açılıyor, giriş koruması ve veritabanı çalışıyor');
  yaz(`\nHazır. Ekip girişi:  ${adres}/ekip\nGüncellemek için dosyaları yeniden indirip aynı komutu çalıştırın: npm run kur`);
}

try { if (TANINMAYAN.length) throw new Dur(`Bu seçenek yok: ${TANINMAYAN.join(' ')}. Hiçbir şey yapılmadı. Kurulum: npm run kur   ·   Önce görmek için: npm run kur -- --prova`); await kur(); } catch (e) {
  const d = e instanceof Dur;
  yaz(`\n✗ ${d ? e.message : 'Beklenmeyen bir sorun oldu. Aynı komutu yeniden çalıştırın; yine olursa aşağıdaki ayrıntıyı bize iletin.'}`);
  const a = d ? e.ayrinti : e?.stack;
  if (a) { const l = a.split('\n').filter(x => x.trim()), i = l.findIndex(x => /ERROR|npm error/.test(x)); yaz('\n  Ayrıntı:\n' + (i < 0 ? l.slice(-12) : l.slice(i, i + 12)).map(x => '    ' + x).join('\n')); }
  process.exitCode = 1;
}
