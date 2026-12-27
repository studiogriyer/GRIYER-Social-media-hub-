// npm run kur: gerçek Cloudflare'a dokunmadan, PATH'e konan sahte wrangler ve npm ile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const DB = '11111111-2222-3333-4444-555555555555', OS_DB = '99999999-9999-9999-9999-999999999999';
const TEK = [{ id: 'hesap-1', name: 'Stüdyo' }], IKI = [...TEK, { id: 'hesap-2', name: 'Kişisel' }];

const SAHTE = `#!${process.execPath}
const fs = require('fs'), a = process.argv.slice(2), S = JSON.parse(fs.readFileSync(process.env.SAHTE_DURUM, 'utf8')), k = a.filter(x => !x.startsWith('-')).slice(0, 2).join(' ');
const bitir = (cikti, kod = 0, hata = '') => { fs.writeFileSync(process.env.SAHTE_DURUM, JSON.stringify(S)); process.stdout.write(cikti); process.stderr.write(hata); process.exitCode = kod; };
const girdi = k.startsWith('secret put') ? fs.readFileSync(0, 'utf8') : undefined;
S.cagri.push({ a, girdi, hesap: process.env.CLOUDFLARE_ACCOUNT_ID });
const h = Object.entries(S.hata || {}).find(([x]) => a.join(' ').startsWith(x));
if (h) bitir('', 1, '\\x1b[31mX [ERROR]\\x1b[0m ' + h[1]);
else if (a[0] === '--version') bitir('4');
else if (a[0] === 'whoami') S.giris ? bitir('uyarı satırı\\n' + JSON.stringify({ loggedIn: true, email: 'studyo@example.com', accounts: S.hesaplar }, null, 2)) : bitir('{"loggedIn":false}', 1);
else if (a[0] === 'login') { S.giris = !S.girisRed; bitir(''); }
else if (k === 'd1 list') bitir(JSON.stringify(S.db));
else if (k === 'd1 create') { S.db.push({ name: a[2], uuid: '${DB}' }); bitir('database_id = "${DB}"'); }
else if (k === 'd1 execute') bitir('ok');
else if (k === 'secret list') S.gizli ? bitir(JSON.stringify(S.gizli.map(name => ({ name, type: 'secret_text' })))) : bitir('', 1, 'Worker "griyer-hub" not found.');
else if (k === 'secret put') { S.gizli.push(a[2]); bitir('ok'); }
else if (a[0] === 'deploy') {
  if (S.adresYok) { S.adresYok = false; bitir('', 1, 'You can either deploy ... or register a workers.dev subdomain here: https://dash.cloudflare.com/x/workers/onboarding'); }
  else { S.gizli ||= []; fs.appendFileSync(process.env.WRANGLER_OUTPUT_FILE_PATH, JSON.stringify({ type: 'wrangler-session' }) + '\\n' + JSON.stringify({ type: 'deploy', targets: [S.adres, 'schedule: 0 3 * * *'] }) + '\\n'); bitir('yayında'); }
} else bitir('', 1, 'tanınmayan: ' + a.join(' '));
`;

// Yayımlanan siteyi taklit eder.
let site = {}; const sunucu = createServer((q, s) => {
  const y = site.yanit?.(q); if (y) { s.writeHead(y[0], y[1] || {}); return s.end(y[2] || ''); }
  if (q.url === '/api/ben') { s.writeHead(401); return s.end('{}'); }
  s.writeHead(200); s.end('<div id="uyg"></div>');
});
await new Promise(t => sunucu.listen(0, '127.0.0.1', t)); test.after(() => sunucu.close());
const ADRES = `http://127.0.0.1:${sunucu.address().port}`;

function ortam(t, durum = {}) {
  const k = mkdtempSync(join(tmpdir(), 'kur-test-')); t.after(() => rmSync(k, { recursive: true, force: true })); site = {};
  for (const d of ['araclar', 'sunucu', 'bin', 'yayin/fonts']) mkdirSync(join(k, d), { recursive: true });
  for (const d of ['araclar/kur.mjs', 'wrangler.toml', 'sunucu/sema.sql', 'package.json']) copyFileSync(join(REPO, d), join(k, d));
  writeFileSync(join(k, 'araclar/derle.mjs'), "import{writeFileSync}from'node:fs';writeFileSync(new URL('../derlendi',import.meta.url),'1')");
  writeFileSync(join(k, 'bin/wrangler'), SAHTE); writeFileSync(join(k, 'bin/npm'), `#!${process.execPath}\nrequire('fs').writeFileSync('npm-calisti',process.env.npm_config_cache||'')`);
  writeFileSync(join(k, 'bin/package.json'), '{"type":"commonjs"}');
  for (const d of ['wrangler', 'npm']) chmodSync(join(k, 'bin', d), 0o755);
  const dosya = join(k, 'durum.json'), S = { giris: true, hesaplar: TEK, db: [{ name: 'griyer-os', uuid: OS_DB }], gizli: null, adres: ADRES, cagri: [], ...durum };
  writeFileSync(dosya, JSON.stringify(S));
  const oku = () => JSON.parse(readFileSync(dosya, 'utf8')), yerel = join(k, 'wrangler.yerel.toml');
  return {
    k, yerel, oku, yaz: d => writeFileSync(dosya, JSON.stringify({ ...oku(), ...d })), toml: () => readFileSync(yerel, 'utf8'),
    komutlar: () => oku().cagri.map(c => c.a.slice(0, 3).join(' ')),
    calis(girdi = 'e\n', arg = []) {
      return new Promise(coz => {
        const s = spawn(process.execPath, [join(k, 'araclar/kur.mjs'), ...arg], { cwd: tmpdir(), env: { HOME: k, PATH: [join(k, 'bin'), dirname(process.execPath)].join(delimiter), SAHTE_DURUM: dosya, KUR_BEKLE_MS: '5', KUR_DENEME: '3' } });
        let c = ''; s.stdout.on('data', d => { c += d; }); s.stderr.on('data', d => { c += d; }); s.on('close', kod => coz({ kod, c })); s.stdin.on('error', () => {}); s.stdin.end(girdi);
      });
    }
  };
}
const DEGISTIREN = /^(login|deploy|d1 create|d1 execute|secret put)/;
/** griyer-os'a ve hiçbir silme komutuna asla gidilmez. */
const zararsiz = o => { for (const c of o.oku().cagri) { const s = c.a.join(' '); assert.doesNotMatch(s, /griyer-os|99999999|delete|DROP|DELETE FROM|time-travel/i); } if (existsSync(o.yerel)) assert.doesNotMatch(o.toml(), /99999999/); };

test('ilk kurulum: veritabanı, tablo, yayın, iki anahtar; şifre bir kez görünür, IG_SIFRE hiç görünmez', async t => {
  const o = ortam(t), y = await o.calis(); assert.equal(y.kod, 0, y.c);
  assert.deepEqual(o.komutlar().filter(x => DEGISTIREN.test(x)), ['d1 create griyer-hub', 'd1 execute griyer-hub', 'deploy -c wrangler.yerel.toml', 'secret put EKIP_SIFRE', 'secret put IG_SIFRE']);
  const [e, i] = o.oku().cagri.filter(c => c.a[1] === 'put').map(c => c.girdi);
  assert.match(e, /^[a-z2-9]{5}(-[a-z2-9]{5}){3}$/); assert.equal(Buffer.from(i, 'base64url').length, 32);
  assert.equal(y.c.split(e).length, 2); assert.ok(!y.c.includes(i)); assert.ok(y.c.includes(ADRES + '/ekip'));
  assert.ok(!JSON.stringify(o.oku().cagri.map(c => c.a)).includes(e), 'şifre komut satırında geçmez');
  assert.match(o.toml(), new RegExp(`^account_id = "hesap-1"$[^]*^database_id = "${DB}"$`, 'm'));
  const sql = o.oku().cagri.find(c => c.a[1] === 'execute').a; assert.ok(sql.includes('--remote')); assert.match(sql.at(-1), /^CREATE TABLE IF NOT EXISTS[^]*CREATE INDEX IF NOT EXISTS/);
  assert.ok(existsSync(join(o.k, 'derlendi')) && existsSync(join(o.k, 'npm-calisti')));
  assert.match(readFileSync(join(o.k, 'npm-calisti'), 'utf8'), /\.npm-onbellek$/, 'kullanıcının ~/.npm klasörüne dokunulmaz');
  assert.equal(readFileSync(join(o.k, 'wrangler.toml'), 'utf8'), readFileSync(join(REPO, 'wrangler.toml'), 'utf8')); zararsiz(o);
});

test('ikinci çalıştırma yalnız günceller; şifrelere ve veritabanına dokunmaz', async t => {
  const o = ortam(t); await o.calis(); const ilk = o.toml(); o.yaz({ cagri: [] });
  const y = await o.calis('\n'); assert.equal(y.kod, 0, y.c);
  assert.deepEqual(o.komutlar().filter(x => DEGISTIREN.test(x)), ['d1 execute griyer-hub', 'deploy -c wrangler.yerel.toml']);
  assert.equal(o.toml(), ilk); assert.equal(o.oku().db.length, 2); zararsiz(o);
});

test('D1 zaten var, yerel dosya yok (başka bilgisayar): bulunur, yenisi açılmaz', async t => {
  const o = ortam(t, { db: [{ name: 'griyer-os', uuid: OS_DB }, { name: 'griyer-hub', uuid: DB }], gizli: ['EKIP_SIFRE', 'IG_SIFRE'] }), y = await o.calis();
  assert.equal(y.kod, 0, y.c); assert.ok(!o.komutlar().some(x => /create|put/.test(x))); assert.ok(o.toml().includes(DB)); zararsiz(o);
});

test('yarım kalmış kurulum: yalnız eksik anahtar eklenir', async t => {
  const o = ortam(t, { db: [{ name: 'griyer-hub', uuid: DB }], gizli: ['EKIP_SIFRE'] }), y = await o.calis();
  assert.equal(y.kod, 0, y.c); assert.deepEqual(o.komutlar().filter(x => /put/.test(x)), ['secret put IG_SIFRE']);
});

test('ekip şifresi bilerek silinmişse (yalnız Access) sorulmadan geri gelmez', async t => {
  const d = { db: [{ name: 'griyer-hub', uuid: DB }], gizli: ['IG_SIFRE'] };
  let o = ortam(t, d), y = await o.calis('e\nh\n'); assert.equal(y.kod, 0, y.c); assert.ok(!o.komutlar().some(x => /put/.test(x)));
  o = ortam(t, d); y = await o.calis('e\ne\n'); assert.deepEqual(o.komutlar().filter(x => /put/.test(x)), ['secret put EKIP_SIFRE']);
});

test('giriş yoksa tarayıcı onayı açılır; onay verilmezse durur', async t => {
  let o = ortam(t, { giris: false }), y = await o.calis(); assert.equal(y.kod, 0, y.c); assert.ok(o.komutlar().includes('login'));
  o = ortam(t, { giris: false, girisRed: true }); y = await o.calis(); assert.equal(y.kod, 1); assert.match(y.c, /girişi tamamlanmadı/); assert.ok(!existsSync(o.yerel));
});

test('birden çok hesap: seçtirir, seçimi hatırlar, yanlış girişte durur', async t => {
  const o = ortam(t, { hesaplar: IKI }); let y = await o.calis('7\n2\ne\n'); assert.equal(y.kod, 0, y.c);
  assert.ok(o.oku().cagri.filter(c => /^(d1|secret|deploy)/.test(c.a[0])).every(c => c.hesap === 'hesap-2')); assert.match(o.toml(), /account_id = "hesap-2"/);
  y = await o.calis('e\n'); assert.equal(y.kod, 0, y.c); assert.match(y.c, /Kurulacak hesap: Kişisel/);
  o.yaz({ hesaplar: TEK, cagri: [] }); y = await o.calis(); assert.equal(y.kod, 1); assert.match(y.c, /başka bir Cloudflare hesabına/); assert.deepEqual(o.komutlar(), ['whoami --json']);
});

test('hayır denirse ya da girdi biterse hiçbir şey değişmez', async t => {
  for (const g of ['h\n', '']) { const o = ortam(t), y = await o.calis(g); assert.equal(y.kod, 1); assert.match(y.c, /Vazgeçildi/); assert.ok(!o.komutlar().some(x => DEGISTIREN.test(x))); assert.ok(!existsSync(o.yerel)); }
});

test('veritabanı kaybolmuşsa Enter boş veritabanı açtırmaz', async t => {
  const o = ortam(t); await o.calis(); o.yaz({ db: [], cagri: [] });
  const y = await o.calis('\n'); assert.equal(y.kod, 1); assert.match(y.c, /BOŞ bir veritabanı/); assert.ok(!o.komutlar().some(x => DEGISTIREN.test(x)));
});

test('--prova hiçbir durumda bir şey değiştirmez', async t => {
  for (const d of [{}, { giris: false }, { hesaplar: IKI }, { db: [{ name: 'griyer-hub', uuid: DB }], gizli: ['EKIP_SIFRE', 'IG_SIFRE'] }]) {
    const o = ortam(t, d), y = await o.calis('', ['--prova']); assert.equal(y.kod, 0, y.c); assert.match(y.c, /PROVA/);
    assert.ok(!o.komutlar().some(x => DEGISTIREN.test(x))); for (const f of ['wrangler.yerel.toml', 'npm-calisti', 'derlendi']) assert.ok(!existsSync(join(o.k, f)));
  }
});

test('hatalar: durur, ne yapılacağını yazar; tekrar çalıştırınca tamamlar', async t => {
  for (const [komut, hata, beklenen] of [
    ['whoami', 'fetch failed', /İnternet bağlantısı/], ['d1 list', 'Authentication error [code: 10000]', /npx wrangler logout/], ['secret list', 'A request failed [code: 10013]', /şifrelerin listesi okunamadı/],
    ['d1 create', 'maximum number of databases reached', /kota/], ['d1 execute', 'bilinmeyen', /Tablolar oluşturulamadı/], ['deploy', 'bilinmeyen', /önceki sürüm çalışmaya devam/], ['secret put IG_SIFRE', 'bilinmeyen', /IG_SIFRE kaydedilemedi/]
  ]) {
    const o = ortam(t, { hata: { [komut]: hata } }); let y = await o.calis(); assert.equal(y.kod, 1, komut); assert.match(y.c, beklenen); assert.ok(!y.c.includes('\x1b'));
    if (komut === 'secret list') assert.ok(!o.komutlar().some(x => DEGISTIREN.test(x)), 'liste okunamadıysa anahtar yazılmaz');
    o.yaz({ hata: null }); y = await o.calis(); assert.equal(y.kod, 0, komut + y.c);
    const s = o.oku(); assert.equal(s.db.filter(x => x.name === 'griyer-hub').length, 1); assert.deepEqual(s.gizli, ['EKIP_SIFRE', 'IG_SIFRE']); zararsiz(o);
  }
});

test('workers.dev adresi yoksa ne sorulacağını anlatıp yeniden yayımlar', async t => {
  const o = ortam(t, { adresYok: true }), y = await o.calis(); assert.equal(y.kod, 0, y.c); assert.match(y.c, /İngilizce soracak/); assert.equal(o.komutlar().filter(x => /^deploy/.test(x)).length, 2);
});

test('son denetim: tablo yoksa, Access her yolu kapatmışsa ya da adres geç açılırsa', async t => {
  let o = ortam(t); site.yanit = q => q.headers['x-hub-anahtar'] && [503]; let y = await o.calis(); assert.equal(y.kod, 1); assert.match(y.c, /veritabanı yoklaması 503/);
  const git = [302, { location: 'https://takim.cloudflareaccess.com/cdn-cgi/access/login' }];
  o = ortam(t); site.yanit = () => git; y = await o.calis(); assert.equal(y.kod, 1); assert.match(y.c, /müşteriler giriş ekranı görür/);
  o = ortam(t); site.yanit = q => q.url === '/ekip' && git; y = await o.calis(); assert.equal(y.kod, 0, y.c);
  o = ortam(t); let n = 0; site.yanit = () => n++ < 2 && [404]; y = await o.calis(); assert.equal(y.kod, 0, y.c);
});

test('repoda gerçek kimlik yok, yerel dosya gitignore içinde', () => {
  assert.match(readFileSync(join(REPO, 'wrangler.toml'), 'utf8'), /^database_id = "0{8}-/m); assert.doesNotMatch(readFileSync(join(REPO, 'wrangler.toml'), 'utf8'), /^account_id/m);
  assert.match(readFileSync(join(REPO, '.gitignore'), 'utf8'), /^wrangler\.yerel\.toml/m);
});

test('tanınmayan seçenekte hiçbir şey yapmadan durur', async t => { const y = await ortam(t, {}).calis('', ['--porva']); assert.equal(y.kod, 1); assert.match(y.c, /Hiçbir şey yapılmadı/); assert.doesNotMatch(y.c, /Yayımlan/); });

test('belgedeki komutlar: indirme adresi tek, yedek adı uygulamanın indirdiği adla aynı', () => {
  const b = readFileSync(join(REPO, 'docs/KURULUM.md'), 'utf8'), indir = b.split('\n').filter(x => x.includes('curl -fL'));
  assert.equal(indir.length, 2); assert.equal(new Set(indir.map(x => x.trim().split(' && cd ')[0])).size, 1); assert.match(indir[0], /&& npm run kur$/); assert.match(indir[1], /&& npm run kur -- --prova$/);
  const ad = readFileSync(join(REPO, 'src/arayuz/uygulama.js'), 'utf8').match(/a\.download = `([\w-]+-)\$\{/)[1]; assert.ok(b.includes(`~/Downloads/${ad}*.json`));
});
