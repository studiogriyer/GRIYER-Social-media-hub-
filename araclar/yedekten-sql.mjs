// Yedek JSON'unu D1'e yüklenecek SQL'e çevirir:  node araclar/yedekten-sql.mjs yedek.json > geri.sql
import { readFileSync } from 'node:fs';
const { kayitlar } = JSON.parse(readFileSync(process.argv[2], 'utf8')), t = x => x == null ? 'NULL' : `'${String(x).replace(/'/g, "''")}'`;
for (const [tur, l] of Object.entries(kayitlar)) for (const v of l) console.log(`INSERT OR REPLACE INTO kayit(tur,id,marka,veri,guncel) VALUES(${[tur, v.id, v.marka, JSON.stringify(v), new Date().toISOString()].map(t).join(',')});`);
