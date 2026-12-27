// Cihazda tutulan yarım yazılar: kişiye göre ayrılır.
import test from 'node:test'; import a from 'node:assert/strict';
import { bellek, bellekKisi, saat, kisaTarih } from '../src/arayuz/yardimci.js';
test('yarım yazı yalnız yazan kişiye görünür; genel kayıtlar ortaktır', () => {
  bellekKisi('ekip.E'); bellek.setItem('hub.not.i1', 'ekip notu'); bellek.setItem('hub.demo.rol', 'ekip');
  bellekKisi('link.b1'); a.equal(bellek.getItem('hub.not.i1'), null); a.equal(bellek.getItem('hub.demo.rol'), 'ekip'); bellek.setItem('hub.not.i1', 'müşteri'); bellek.removeItem('hub.not.i1');
  bellekKisi('ekip.E'); a.equal(bellek.getItem('hub.not.i1'), 'ekip notu');
});
test('saat, cihaz nerede olursa olsun gün gibi Türkiye saatiyle yazılır', () => {
  const z = '2026-12-31T22:30:00.000Z', once = process.env.TZ; process.env.TZ = 'America/New_York';
  try { a.match(saat(z), /^1 Oca 01:30$/); a.equal(kisaTarih(z), '1 Oca'); } finally { if (once === undefined) delete process.env.TZ; else process.env.TZ = once; }
});

test('D1 toplu yazma: 300 kayıt birkaç sorguda, birebir ve üzerine yazarak', async () => {
  const { d1 } = await import('../araclar/yerel.mjs'), { d1Depo } = await import('../src/depo.js'), db = d1(); let n = 0;
  const depo = d1Depo({ prepare: q => db.prepare(q), batch: l => { n += l.length; return db.batch(l); } });
  const L = Array.from({ length: 300 }, (_, i) => ['icerik', { id: 'k' + i, marka: i % 2 ? 'm' : null, metin: `“Işık” 'tek' "çift" \\ \n 🙂 ${i}`, bos: null, rv: 3, uzun: 'ş'.repeat(3000) }]);
  await depo.yazToplu(L); a.ok(n <= 4, 'sorgu ' + n);
  for (const [, v] of L) a.deepEqual(await depo.al('icerik', v.id), v);
  a.equal((await depo.liste('icerik', { marka: 'm' })).length, 150);
  await depo.yazToplu([['icerik', { id: 'k1', marka: 'm', rv: 4 }]]); a.deepEqual(await depo.al('icerik', 'k1'), { id: 'k1', marka: 'm', rv: 4 });
  a.equal(await depo.yazKosullu('icerik', { id: 'k1', marka: 'm', rv: 5 }, 4), true); await depo.yazToplu([]);
});
