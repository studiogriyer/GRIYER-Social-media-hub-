// Depo: iki uygulama, tek arayüz. al / liste / yaz / sil
export function bellekDepo(baslangic = [], degisti = () => {}) {
  const m = new Map(baslangic.map(r => [r.tur + '/' + r.id, r]));
  const kopya = x => (x ? structuredClone(x) : null);
  return {
    async al(tur, id) { return kopya(m.get(tur + '/' + id)?.veri); },
    async liste(tur, { marka } = {}) { return [...m.values()].filter(r => r.tur === tur && (!marka || r.marka === marka)).map(r => kopya(r.veri)); },
    async yaz(tur, veri) { m.set(tur + '/' + veri.id, { tur, id: veri.id, marka: veri.marka || null, veri: kopya(veri) }); degisti([...m.values()]); return veri; },
    async sil(tur, id) { m.delete(tur + '/' + id); degisti([...m.values()]); },
    async markaSil(marka) { for (const [k, r] of m) if (r.marka === marka) m.delete(k); degisti([...m.values()]); }
  };
}

export function d1Depo(db) {
  const coz = r => (r ? JSON.parse(r.veri) : null);
  return {
    async al(tur, id) { return coz(await db.prepare('SELECT veri FROM kayit WHERE tur=? AND id=?').bind(tur, id).first()); },
    async liste(tur, { marka } = {}) {
      const s = marka ? db.prepare('SELECT veri FROM kayit WHERE tur=? AND marka=?').bind(tur, marka) : db.prepare('SELECT veri FROM kayit WHERE tur=?').bind(tur);
      return (await s.all()).results.map(coz);
    },
    async yaz(tur, veri) {
      await db.prepare(`INSERT INTO kayit(tur,id,marka,veri,guncel) VALUES(?,?,?,?,?)
        ON CONFLICT(tur,id) DO UPDATE SET marka=excluded.marka, veri=excluded.veri, guncel=excluded.guncel`)
        .bind(tur, veri.id, veri.marka || null, JSON.stringify(veri), new Date().toISOString()).run();
      return veri;
    },
    async sil(tur, id) { await db.prepare('DELETE FROM kayit WHERE tur=? AND id=?').bind(tur, id).run(); },
    async markaSil(marka) { await db.prepare('DELETE FROM kayit WHERE marka=?').bind(marka).run(); }
  };
}
