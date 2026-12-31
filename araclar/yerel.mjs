// Yerel sunucu: gerçek _worker.js, D1 yerine node:sqlite. http://localhost:8787  (demo: /demo)
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { ornekVeri } from '../src/demo/ornek.js';

export function d1(yol = ':memory:') {
  const db = new DatabaseSync(yol); db.exec(readFileSync(new URL('../sunucu/sema.sql', import.meta.url), 'utf8'));
  const hazirla = (sql, p = []) => ({ bind: (...x) => hazirla(sql, x), async first() { return db.prepare(sql).get(...p) ?? null; }, async all() { return { results: db.prepare(sql).all(...p) }; }, async run() { const y = db.prepare(sql).run(...p); return { success: true, meta: { changes: Number(y.changes) } }; } });
  return { prepare: hazirla, async batch(l) { db.exec('BEGIN'); try { const y = []; for (const s of l) y.push(await s.run()); db.exec('COMMIT'); return y; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
const TIP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.gz': 'application/gzip', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
export const varliklar = { async fetch(r) {
  let p = new URL(r.url).pathname; if (p === '/') p = '/index.html';
  const d = resolve('yayin', '.' + p); return d.startsWith(resolve('yayin')) && extname(d) && existsSync(d) && !d.endsWith('_worker.js') ? new Response(readFileSync(d), { headers: { 'content-type': TIP[extname(d)] || 'application/octet-stream' } }) : new Response('yok', { status: 404 });
} };
if (import.meta.url === 'file://' + process.argv[1]) {
  const { default: w } = await import('../yayin/_worker.js'), port = +(process.env.PORT || 8787);
  const env = { DB: d1(process.env.DB || ':memory:'), ASSETS: varliklar, EKIP_SIFRE: process.env.EKIP_SIFRE || 'yerel-deneme-sifresi', ...(process.env.IG_SIFRE ? { IG_SIFRE: process.env.IG_SIFRE } : {}) };
  if (!process.env.BOS) for (const k of ornekVeri(new Date().toISOString().slice(0, 10))) { if (k.tur === 'baglanti') k.veri.anahtar = (k.veri.anahtar + '-'.repeat(32)).slice(0, 32); await env.DB.prepare('INSERT OR IGNORE INTO kayit VALUES(?,?,?,?,?)').bind(k.tur, k.id, k.marka, JSON.stringify(k.veri), '').run(); }
  createServer(async (q, s) => {
    // Demo tek dosyadır ve gömülü kod taşır; canlı sayfanın güvenlik başlığı ona uygulanmaz.
    if (q.url === '/demo') { s.writeHead(200, { 'content-type': TIP['.html'] }); return s.end(readFileSync(resolve('yayin-demo/index.html'))); }
    const p = []; for await (const c of q) p.push(c);
    const y = await w.fetch(new Request(`http://localhost:${port}${q.url}`, { method: q.method, headers: q.headers, body: p.length ? Buffer.concat(p) : undefined }), env, { waitUntil: x => x });
    s.writeHead(y.status, [...y.headers].flat()); if (y.body) try { for await (const c of y.body) { if (s.destroyed) break; if (!s.write(c)) await new Promise(ok => { s.once('drain', ok); s.once('close', ok); }); } } catch { s.destroy(); } s.end();
  }).listen(port, () => console.log(`http://localhost:${port}/ekip  (şifre: ${env.EKIP_SIFRE})\nhttp://localhost:${port}/m/${('demo-nova-onay' + '-'.repeat(32)).slice(0, 32)}\nhttp://localhost:${port}/demo`));
}
