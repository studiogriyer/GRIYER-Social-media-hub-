// Takvim aboneliği: bütün son tarihler telefonun takvimine kendiliğinden düşer. Müşteri kendi ayını, ekip bütün markaları görür.
import { dongu, tarihler, donusSonu, gunEkle, acilanAylar } from './dongu.js';
import { paketler } from './cekirdek.js';

const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const ayAdi = ay => AY[ay.slice(5) - 1], TUR = { workshop: 'Workshop', sunum: 'Sunum', toplanti: 'Toplantı', cekim: 'Çekim' };
const kac = t => String(t || '').replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
/** Satır en çok 75 bayttır; uzunu boşlukla sürer. */
const katla = s => { const B = new TextEncoder(), L = ['']; let n = 0; for (const c of s) { const b = B.encode(c).length; if (n + b > 73) { L.push(' '); n = 1; } L[L.length - 1] += c; n += b; } return L.join('\r\n'); };

/** Bir markanın takvime düşecek tarihleri: [{ id, tarih, bitis?, saat?, ad, not? }] */
export function sonTarihler(b, bugun, ekip) {
  const L = [], m = b.marka, D = b.donemler || [], on = ekip ? m.ad + ': ' : 'GRIYER: ', ekle = (id, tarih, ad, ek) => tarih && L.push({ id: `${m.id}-${id}`, tarih, ad: on + ad, ...ek });
  const P = paketler({ icerikler: b.icerikler, donemler: D, hazirlanan: acilanAylar(m, D, bugun) }, bugun);
  for (const p of P.filter(p => p.ay >= bugun.slice(0, 7) && !['tamam', 'yayin'].includes(p.hal))) {
    const d = D.find(x => x.ay === p.ay), t = tarihler(m, p.ay, d), a = ayAdi(p.ay), g = dongu(p, { marka: m, donem: d, bugun });
    if (p.hal === 'onay') ekle(p.ay + '-donus', g.son, ekip ? `${a} için müşteri dönüşü` : `${a} paketi için son gün`);
    else if (p.hal === 'revizyon') ekle(p.ay + '-revizyon', g.son, ekip ? `${a} revizyonu gidiyor` : `${a} revizyonu geliyor`);
    else if (p.hal === 'hazirlik' && t) {
      if (ekip) { ekle(p.ay + '-iste', t.iste, `${a} notlarını isteyin`); ekle(p.ay + '-ic', t.ic, `${a} iç bitiş`); }
      ekle(p.ay + '-kilit', t.kilit, ekip ? `${a} notları kapanıyor` : `${a} için notlarınızın son günü`); ekle(p.ay + '-teslim', t.teslim, ekip ? `${a} teslimi` : `${a} paketi onayınıza geliyor`);
      if (!ekip) ekle(p.ay + '-donus', donusSonu(m, t.teslim), `${a} paketi için son gün`);
    }
  }
  for (const i of b.icerikler) if (i.tarih && i.tarih >= gunEkle(bugun, -30) && ['onayli', 'yayinda'].includes(i.durum)) ekle('y-' + i.id, i.tarih, (ekip ? '' : 'Yayın, ') + i.baslik, i.saat ? { saat: i.saat } : {});
  for (const x of b.bulusmalar || []) ekle('b-' + x.id, x.tarih, `${TUR[x.tur] || 'Toplantı'}, ${x.ad}`, x.saat ? { saat: x.saat, dakika: x.tur === 'cekim' ? 240 : 60 } : {});
  for (const x of b.etkinlikler || []) if (x.tarih) ekle('e-' + x.id, x.tarih, x.ad, { bitis: x.bitis, not: x.yer });
  return L;
}

export function icsYaz(ad, olaylar, simdi) {
  const g = t => t.replace(/-/g, ''), damga = simdi.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  // Türkiye bütün yıl UTC+3'tür; saatli olaylar UTC yazılır, saat dilimi tanımı gerekmez.
  const utc = (t, s, dk = 0) => new Date(Date.parse(`${t}T${s}:00+03:00`) + dk * 6e4).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GRIYER//Hub//TR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + kac(ad), 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
    ...olaylar.flatMap(o => ['BEGIN:VEVENT', `UID:${o.id}@griyer-hub`, 'DTSTAMP:' + damga, ...(o.saat && /^\d\d:\d\d$/.test(o.saat) ? ['DTSTART:' + utc(o.tarih, o.saat), 'DTEND:' + utc(o.tarih, o.saat, o.dakika || 15)] : ['DTSTART;VALUE=DATE:' + g(o.tarih), 'DTEND;VALUE=DATE:' + g(gunEkle(o.bitis || o.tarih, 1))]), 'SUMMARY:' + kac(o.ad), ...(o.not ? ['DESCRIPTION:' + kac(o.not)] : []), 'TRANSP:TRANSPARENT', 'END:VEVENT']), 'END:VCALENDAR', ''].map(katla).join('\r\n');
}
