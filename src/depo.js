// Depo: iki uygulama, tek arayüz. al / liste / yaz / yazToplu / yazKosullu / girisYaz / sil / icerikSil / markaSil
export function bellekDepo(baslangic = [], degisti = () => {}) {
  const m = new Map(baslangic.map(r => [r.tur + '/' + r.id, r]));
  const kopya = x => (x ? structuredClone(x) : null);
  return {
    async al(tur, id) { return kopya(m.get(tur + '/' + id)?.veri); },
    async liste(tur, { marka } = {}) { return [...m.values()].filter(r => r.tur === tur && (!marka || r.marka === marka)).map(r => kopya(r.veri)); },
    async yaz(tur, veri) { m.set(tur + '/' + veri.id, { tur, id: veri.id, marka: veri.marka || null, veri: kopya(veri) }); degisti([...m.values()]); return veri; },
    async yazToplu(l) { for (const [tur, veri] of l) m.set(tur + '/' + veri.id, { tur, id: veri.id, marka: veri.marka || null, veri: kopya(veri) }); degisti([...m.values()]); },
    async yazKosullu(tur, veri, rv) { const e = m.get(tur + '/' + veri.id); if (!e || (e.veri.rv || 0) !== (rv || 0)) return false; await this.yaz(tur, veri); return true; },
    async girisYaz(id, anahtar, zaman, gun) { const e = m.get('baglanti/' + id); if (e && e.veri.anahtar === anahtar) await this.yaz('baglanti', { ...e.veri, sonGiris: zaman, gun }); },
    async icerikSil(id) { for (const [k, r] of m) if ((r.tur === 'icerik' && r.id === id) || (['teslim', 'olay'].includes(r.tur) && r.veri.icerik === id)) m.delete(k); degisti([...m.values()]); },
    async sil(tur, id) { m.delete(tur + '/' + id); degisti([...m.values()]); },
    async markaSil(marka) { for (const [k, r] of m) if (r.marka === marka) m.delete(k); degisti([...m.values()]); }
  };
}

export function d1Depo(db) {
  const coz = r => (r ? JSON.parse(r.veri) : null);
  const ekle = (tur, veri) => db.prepare(`INSERT INTO kayit(tur,id,marka,veri,guncel) VALUES(?,?,?,?,?)
        ON CONFLICT(tur,id) DO UPDATE SET marka=excluded.marka, veri=excluded.veri, guncel=excluded.guncel`)
    .bind(tur, veri.id, veri.marka || null, JSON.stringify(veri), new Date().toISOString());
  return {
    async al(tur, id) { return coz(await db.prepare('SELECT veri FROM kayit WHERE tur=? AND id=?').bind(tur, id).first()); },
    async liste(tur, { marka } = {}) {
      const s = marka ? db.prepare('SELECT veri FROM kayit WHERE tur=? AND marka=?').bind(tur, marka) : db.prepare('SELECT veri FROM kayit WHERE tur=?').bind(tur);
      return (await s.all()).results.map(coz);
    },
    async yaz(tur, veri) { await ekle(tur, veri).run(); return veri; },
    // Hepsi yazılır ya da hiçbiri. D1 bunu tek işlem sayar.
    async yazToplu(l) { if (l.length) await db.batch(l.map(([tur, veri]) => ekle(tur, veri))); },
    // Arada başkası yazdıysa dokunmaz ve false döner.
    async yazKosullu(tur, veri, rv) {
      const y = await db.prepare("UPDATE kayit SET veri=?, guncel=? WHERE tur=? AND id=? AND COALESCE(json_extract(veri,'$.rv'),0)=?").bind(JSON.stringify(veri), new Date().toISOString(), tur, veri.id, rv || 0).run();
      return y.meta.changes > 0;
    },
    // Yalnız giriş alanlarını günceller; kapatılmış bir link bu yoldan geri açılamaz.
    async girisYaz(id, anahtar, zaman, gun) { await db.prepare("UPDATE kayit SET veri=json_set(veri,'$.sonGiris',?,'$.gun',?) WHERE tur='baglanti' AND id=? AND json_extract(veri,'$.anahtar')=?").bind(zaman, gun, id, anahtar).run(); },
    async icerikSil(id) { await db.batch([db.prepare("DELETE FROM kayit WHERE tur IN ('teslim','olay') AND json_extract(veri,'$.icerik')=?").bind(id), db.prepare("DELETE FROM kayit WHERE tur='icerik' AND id=?").bind(id)]); },
    async sil(tur, id) { await db.prepare('DELETE FROM kayit WHERE tur=? AND id=?').bind(tur, id).run(); },
    async markaSil(marka) { await db.prepare('DELETE FROM kayit WHERE marka=?').bind(marka).run(); }
  };
}
