// Ay döngüsü: markanın tek ayarından (teslim günü) ayın bütün tarihleri çıkar. Hiçbiri ayrıca yazılmaz, elle takip edilmez.
import { gunu } from './cekirdek.js';

/** Stüdyonun çalışma düzeni. not: teslimden kaç gün önce müşteriden not istenir; bekle: kaç iş günü beklenir; ek: hatırlatmadan sonra kaç iş günü; ic: iş teslimden kaç gün önce biter. */
export const DUZEN = { not: 14, bekle: 3, ek: 1, ic: 3, donus: 3, revizyon: 3 };
const TATIL = new Set(['01-01', '04-23', '05-01', '05-19', '07-15', '08-30', '10-29']);
export const gunEkle = (t, n) => new Date(Date.parse(t) + n * 864e5).toISOString().slice(0, 10);
export const isGunuMu = t => { const g = new Date(t + 'T00:00:00Z').getUTCDay(); return g > 0 && g < 6 && !TATIL.has(t.slice(5)); };
/** Tatile gelen tarih ilk iş gününe kayar. */
export const isGunune = (t, yon = 1) => { while (!isGunuMu(t)) t = gunEkle(t, yon); return t; };
export const isGunuEkle = (t, n) => { while (n > 0) { t = gunEkle(t, 1); if (isGunuMu(t)) n--; } return t; };
const fark = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const ayEkle = (ay, n) => new Date(Date.UTC(+ay.slice(0, 4), +ay.slice(5) - 1 + n, 1)).toISOString().slice(0, 7);

/** Ayın teslim günü. Marka ayarındaki gün bir önceki aydadır (`teslimAy: 'ayni'` ise ayın içinde); tek bir ay için donem.teslim ile değişir. */
export function teslimTarihi(marka, ay, donem) {
  if (donem?.teslim) return donem.teslim;
  const g = +marka?.teslimGunu; if (!(g >= 1 && g <= 31)) return null;
  const a = marka.teslimAy === 'ayni' ? ay : ayEkle(ay, -1), son = new Date(Date.UTC(+a.slice(0, 4), +a.slice(5), 0)).getUTCDate();
  const t = isGunune(`${a}-${String(Math.min(g, son)).padStart(2, '0')}`);
  // Düzen, teslim gününün yazıldığı günden başlar; öncesi gecikmiş sayılmaz.
  return marka.teslimBas && t < marka.teslimBas ? null : t;
}
/** Ayın takvimi. teslim yoksa null: teslim günü yazılmamış markada tarih uydurulmaz. */
export function tarihler(marka, ay, donem) {
  const teslim = teslimTarihi(marka, ay, donem); if (!teslim) return null;
  const iste = isGunune(gunEkle(teslim, -DUZEN.not), -1), hatirlat = isGunuEkle(iste, DUZEN.bekle);
  return { iste, hatirlat, kilit: isGunuEkle(hatirlat, DUZEN.ek), ic: isGunune(gunEkle(teslim, -DUZEN.ic), -1), teslim };
}
export const donusSonu = (marka, gonderim) => isGunuEkle(gunu(gonderim), +marka?.donusGun || DUZEN.donus);
export const revizyonSonu = karar => isGunuEkle(gunu(karar), DUZEN.revizyon);

/** Stüdyonun aylık toplantısı: ayın ilk Pazartesi'si; tatilse ilk iş günü. Bugün ya da sonrası. */
export function toplantiGunu(bugun) {
  for (let n = 0; ; n++) { let t = ayEkle(bugun.slice(0, 7), n) + '-01'; while (new Date(t + 'T00:00:00Z').getUTCDay() !== 1) t = gunEkle(t, 1); t = isGunune(t); if (t >= bugun) return t; }
}
/** Not isteme zamanı gelmiş, henüz içeriği olmayan aylar da gündemde yerini alır. */
export function acilanAylar(marka, donemler, bugun) {
  const b = bugun.slice(0, 7), D = ay => donemler?.find(d => d.ay === ay);
  return [0, 1, 2].map(n => ayEkle(b, n)).filter(ay => { const t = tarihler(marka, ay, D(ay)); // İçeriği girilmemiş ay, ayın ortasına dek gecikmiş olarak durur; sonra o ay atlanmış demektir.
    return t && t.iste <= gunEkle(bugun, 3) && (t.teslim >= bugun || ay > b || bugun <= [b + '-15', gunEkle(t.teslim, 14)].sort()[1]); });
}

/**
 * Ay şu an nerede, sıra kimde, son gün ne?
 * p: paketler() satırı. Dönen: { adim, kimde: 'ekip'|'musteri'|null, son, kalan, gecikti, t, adimlar }
 * adim: not → kilit → hazirlik → onay → revizyon → yayin → tamam
 */
export function dongu(p, { marka, donem, bugun }) {
  const t = tarihler(marka, p.ay, donem), d = donem || {}, y = (adim, kimde, son) => {
    const S = ['not', 'hazirlik', 'onay', 'yayin'], simdi = { not: 0, kilit: 0, hazirlik: 1, onay: 2, revizyon: 2, yayin: 3, tamam: 4 }[adim];
    // Yayın, sırası gelmemiş adımdan önce görünemez.
    const ilk = p.siradaki || p.yayinIlk || p.ay + '-01', bitis = simdi < 3 && (['onay', 'revizyon'].includes(adim) ? son : t && donusSonu(marka, t.teslim)), yayin = bitis && ilk <= bitis ? isGunuEkle(bitis, 1) : ilk;
    const gitti = p.hal === 'onay' && p.bas ? gunu(p.bas) : null;
    return { adim, kimde, notVar: !!d.odak, notsuz: !!t && !d.odak && !d.istendi && bugun > t.kilit && !(marka.teslimBas > t.iste), son: son || null, kalan: son ? fark(bugun, son) : null, gecikti: !!son && son < bugun, t,
      adimlar: S.map((k, n) => ({ k, hal: n < simdi ? 'bitti' : n === simdi ? 'simdi' : 'sonra', tarih: k === 'not' ? (gitti && t?.kilit > gitti ? null : t?.kilit) : k === 'hazirlik' ? gitti || t?.teslim : k === 'onay' ? (p.hal === 'onay' && p.bas ? donusSonu(marka, p.bas) : p.hal === 'revizyon' && p.bas ? revizyonSonu(p.bas) : t && donusSonu(marka, t.teslim)) : yayin })) };
  };
  if (p.hal === 'onay') return y('onay', 'musteri', p.bas && donusSonu(marka, p.bas));
  if (p.hal === 'revizyon') return y('revizyon', 'ekip', p.bas && revizyonSonu(p.bas));
  if (p.hal === 'tamam') return y('tamam', null);
  if (p.hal !== 'hazirlik') return y('yayin', p.geciken ? 'ekip' : null);
  if (!t) return y('hazirlik', 'ekip');
  // Müşterinin gündemi yazıldıysa beklenecek bir şey kalmaz.
  if (bugun <= t.kilit && !d.odak) return d.istendi ? y('kilit', 'musteri', t.kilit) : y('not', 'ekip', t.iste);
  return y('hazirlik', 'ekip', bugun <= t.ic ? t.ic : t.teslim);
}

/** Ayın ölçüleri: kaç gün geç gitti, müşteri kaç iş gününde döndü, kaç tur sürdü. Kaydı olmayan ay sayılmaz. */
export function olculer(marka, donemler, son = 6) {
  const isGunuSay = (a, b) => { let n = 0; while (a < b && n < 60) { a = gunEkle(a, 1); if (isGunuMu(a)) n++; } return n; };
  const L = (donemler || []).filter(d => d.turlar?.length).sort((a, b) => b.ay.localeCompare(a.ay)).slice(0, son).map(d => {
    const ilk = gunu(d.turlar[0].gonderim), t = d.turlar[0].teslim || teslimTarihi(marka, d.ay, d), D = d.turlar.filter(x => x.karar).map(x => isGunuSay(gunu(x.gonderim), gunu(x.karar)));
    return { ay: d.ay, gec: t ? Math.max(0, fark(t, ilk)) : null, donus: D.length ? D.reduce((a, b) => a + b) / D.length : null, tur: d.turlar.filter(x => x.rev).length };
  });
  return L;
}
