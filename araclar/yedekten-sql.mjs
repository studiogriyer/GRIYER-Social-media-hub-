// Yedek JSON'unu D1'e yüklenecek SQL'e çevirir:  node araclar/yedekten-sql.mjs yedek.json > geri.sql
import { readFileSync } from 'node:fs';
// D1'de bir deyim en çok 100 KB olabilir; büyük kayıt parça parça eklenir.
const PARCA = 60000, t = x => x == null ? 'NULL' : `'${String(x).replace(/'/g, "''")}'`;
function bol(s) {
  const l = []; let b = 0, bas = 0, k = 0;
  for (const h of s) { const n = h === "'" ? 2 : Buffer.byteLength(h); if (b + n > PARCA) { l.push(s.slice(bas, k)); bas = k; b = 0; } b += n; k += h.length; }
  return [...l, s.slice(bas)];
}
const { kayitlar } = JSON.parse(readFileSync(process.argv[2], 'utf8')), cikti = [];
for (const [tur, l] of Object.entries(kayitlar)) for (const v of l) {
  const [ilk, ...kalan] = bol(JSON.stringify(v));
  cikti.push(`INSERT OR REPLACE INTO kayit(tur,id,marka,veri,guncel) VALUES(${[tur, v.id, v.marka, ilk, new Date().toISOString()].map(t).join(',')});`);
  for (const p of kalan) cikti.push(`UPDATE kayit SET veri=veri||${t(p)} WHERE tur=${t(tur)} AND id=${t(v.id)};`);
}
process.stdout.write(cikti.join('\n') + '\n');
