// src/baglanti.js
var SAYI = /^\d+$/;
var ANAHTAR = /^[\w-]+$/;
function guvenliUrl(ham) {
  try {
    const u = new URL(String(ham || "").trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u : null;
  } catch {
    return null;
  }
}
var adindan = (s) => {
  try {
    return decodeURIComponent(s || "").replace(/\.\w{2,4}$/, "").replace(/[-_+]+/g, " ").trim();
  } catch {
    return "";
  }
};
var KART = [
  [["frame.io", "f.io"], "Frame.io", "Video, Frame.io’da izleniyor ve notlar orada kalıyor.", "Kapak görseli eklerseniz müşteri burada ne olduğunu görür. Onay videosu için Vimeo ya da Drive linki sayfanın içinde oynar."],
  [["wetransfer.com", "we.tl"], "WeTransfer", "Dosyalar WeTransfer’dan indiriliyor; link bir süre sonra kapanır.", "WeTransfer linki kısa sürede kapanır (ücretsiz planda en çok 3 gün). Kalıcı olması için dosyayı Drive’a koyun."],
  [["onedrive.live.com", "1drv.ms", "sharepoint.com"], "OneDrive", "Dosya kurum hesabıyla OneDrive’da açılıyor.", "Kapak görseli eklerseniz dosyayı açamayan da burada ne olduğunu görür."],
  [["canva.com", "canva.link"], "Canva", "Tasarım Canva’da açılıyor.", "Sayfanın içinde görünmesi için PDF ya da görsel olarak Drive’a koyun."]
];
function baglantiCoz(ham) {
  const u = guvenliUrl(ham);
  if (!u) return null;
  const ev = u.hostname.replace(/^www\./, ""), yol = u.pathname, url = u.href, p = yol.split("/").filter(Boolean);
  const ait = (d) => ev === d || ev.endsWith("." + d), al3 = (k, r = ANAHTAR) => {
    const v = u.searchParams.get(k) || "";
    return r.test(v) ? v : "";
  };
  let m;
  if (ev === "drive.google.com" || ev === "drive.usercontent.google.com") {
    const rk = al3("resourcekey"), r = rk ? "&resourcekey=" + rk : "";
    const klasor2 = (yol.match(/\/folders\/([\w-]+)/) || [])[1] || /folderview$/.test(yol) && al3("id");
    if (klasor2) return { tur: "drive-klasor", ad: "Drive klasörü", id: klasor2, url, kaydirir: true, cerceve: `https://drive.google.com/embeddedfolderview?id=${klasor2}${r}#grid` };
    const id = (yol.match(/\/d\/([\w-]+)/) || [])[1] || al3("id");
    if (id) return {
      tur: "drive",
      ad: "Drive",
      id,
      url,
      kaydirir: true,
      cerceve: `https://drive.google.com/file/d/${id}/preview${rk ? "?resourcekey=" + rk : ""}`,
      gorsel: `https://drive.google.com/thumbnail?id=${id}&sz=w2000${r}`,
      kucuk: `https://drive.google.com/thumbnail?id=${id}&sz=w600${r}`
    };
  }
  if (ev === "docs.google.com" && (m = yol.match(/^\/(document|presentation|spreadsheets)(?:\/u\/\d+)?\/d\/(e\/)?([\w-]+)/)) && m[3] !== "e") {
    const [, tip, yayinli, id] = m, kok = `https://docs.google.com/${tip}/d/${yayinli || ""}${id}/`, rk = al3("resourcekey"), sunum = tip === "presentation";
    return {
      tur: "google-" + tip,
      ad: { document: "Google Docs", presentation: "Google Slides", spreadsheets: "Google Sheets" }[tip],
      id,
      url,
      kaydirir: true,
      oran: sunum ? "960/569" : void 0,
      cerceve: kok + (sunum ? "embed?start=false&loop=false" : yayinli ? tip === "document" ? "pub?embedded=true" : "pubhtml?widget=true" : "preview" + (rk ? "?" : "")) + (rk ? (sunum || yayinli ? "&" : "") + "resourcekey=" + rk : ""),
      ...yayinli ? {} : { kucuk: `https://drive.google.com/thumbnail?id=${id}&sz=w600${rk ? "&resourcekey=" + rk : ""}` }
    };
  }
  if ((ev === "figma.com" || ev === "embed.figma.com") && (m = yol.match(/^\/(design|file|proto|board|slides|deck)\/(\w+)(?:\/branch\/(\w+))?(?:\/([^/]+))?/))) {
    const tip = m[1] === "file" ? "design" : m[1], q = new URLSearchParams({ "embed-host": "griyer" });
    for (const k of ["node-id", "page-id", "starting-point-node-id", "scaling", "content-scaling", "hotspot-hints"]) if (u.searchParams.get(k)) q.set(k, u.searchParams.get(k));
    if (tip === "proto" && !q.has("scaling")) q.set("scaling", "contain");
    q.set("footer", "false");
    return {
      tur: "figma",
      ad: { proto: "Figma prototip", board: "FigJam", slides: "Figma Slides", deck: "Figma Slides" }[tip] || "Figma",
      id: m[3] || m[2],
      url,
      kaydirir: true,
      oneri: adindan(m[4]),
      oran: tip === "slides" || tip === "deck" ? "16/9" : void 0,
      cerceve: `https://embed.figma.com/${tip}/${m[2]}${m[3] ? "/branch/" + m[3] : ""}/hub?${q}`
    };
  }
  const yt = ev === "youtu.be" ? p[0] : ait("youtube.com") || ait("youtube-nocookie.com") ? u.searchParams.get("v") || (yol.match(/^\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1] : null;
  if (yt && /^[\w-]{6,}$/.test(yt)) {
    const b = al3("t", /^\d+s?$/) || al3("start", SAYI);
    return {
      tur: "youtube",
      ad: "YouTube",
      id: yt,
      url,
      oran: yol.startsWith("/shorts") ? "9/16" : "16/9",
      cerceve: `https://www.youtube-nocookie.com/embed/${yt}?rel=0${b ? "&start=" + parseInt(b) : ""}`,
      kucuk: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`
    };
  }
  if (ait("vimeo.com")) {
    const v = p.lastIndexOf("video") >= 0 ? p.lastIndexOf("video") : p.lastIndexOf("videos"), i = v >= 0 && SAYI.test(p[v + 1] || "") ? v + 1 : /^(showcase|album|event|user\d*|folder)$/.test(p[0] || "") || p.includes("review") ? -1 : p.findIndex((x) => SAYI.test(x));
    if (i >= 0) {
      const h = al3("h", /^[\da-z]+$/i) || (/^[\da-f]{6,}$/.test(p[i + 1] || "") ? p[i + 1] : "");
      return { tur: "vimeo", ad: "Vimeo", id: p[i], url, oran: "16/9", cerceve: `https://player.vimeo.com/video/${p[i]}?${h ? "h=" + h + "&" : ""}title=0&byline=0&portrait=0` };
    }
    return { tur: "baglanti", ad: "Vimeo", url, neden: "Bu Vimeo sayfası ayrı sekmede açılıyor.", not: "Bu bir vitrin, etkinlik ya da inceleme sayfası. Burada oynaması için videonun kendi linkini yapıştırın." };
  }
  if (ait("instagram.com") && (m = yol.match(/\/(p|reels?|tv)\/([\w-]+)/)))
    return { tur: "instagram", ad: "Instagram", id: m[2], url, cerceve: `https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/embed` };
  if (ait("dropbox.com")) {
    const d = new URL(url);
    d.searchParams.delete("dl");
    d.searchParams.set("raw", "1");
    const oneri2 = /\.\w{2,4}$/.test(yol) ? adindan(p.at(-1)) : "";
    if (/\.(png|jpe?g|webp|gif)$/i.test(yol)) return { tur: "gorsel", ad: "Dropbox", url, oneri: oneri2, gorsel: d.href, kucuk: d.href };
    if (/\.(mp4|mov|webm)$/i.test(yol)) return { tur: "video", ad: "Dropbox", url, oneri: oneri2, video: d.href };
    return { tur: "baglanti", ad: /^\/(sh|scl\/fo)\//.test(yol) ? "Dropbox klasörü" : "Dropbox", url, oneri: oneri2, neden: "Dropbox bu dosyayı kendi sayfasında açıyor.", not: "Dropbox’tan yalnız görsel ve videolar sayfanın içinde açılır. PDF ve klasör için Drive linki kullanın." };
  }
  for (const [adresler, ad, neden, not] of KART) if (adresler.some(ait)) return { tur: "baglanti", ad, url, neden, not };
  const oneri = adindan(p.at(-1));
  if (/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(yol)) return { tur: "gorsel", ad: "Görsel", url, oneri, gorsel: url, kucuk: url };
  if (/\.(mp4|webm|mov)$/i.test(yol)) return { tur: "video", ad: "Video", url, oneri, video: url };
  if (/\.pdf$/i.test(yol)) return { tur: "pdf", ad: "PDF", url, oneri, neden: "PDF ayrı sekmede açılıyor.", not: "PDF’in sayfanın içinde açılması için Drive linki kullanın." };
  return { tur: "baglanti", ad: ev, url, neden: "Bu link sayfanın içinde açılmıyor. Kaynağında açıp bakın." };
}
var AY_AD = "(?:ocak|oca|şubat|şub|mart|mar|nisan|nis|mayıs|may|haziran|haz|temmuz|tem|ağustos|ağu|eylül|eyl|ekim|eki|kasım|kas|aralık|ara)";
var GUN = "(?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar|pzt|sal|çar|per|cum|cmt|paz)";
var TUR = { reel: "reels?|video", carousel: "carousel|kaydırmalı", story: "story|hikâye|hikaye", post: "post|tekli gönderi|tek görsel" };
var SON = "(?=$|[\\s,;:|)\\]–-])";
var ON = "(?:^|(?<=[\\s,;:|(\\[–-]))";
var TARIH = `(?:${GUN}[\\s,]+)?(?:(?<y1>\\d{4})-(?<a1>\\d{2})-(?<g1>\\d{2})|(?<g2>\\d{1,2})[./](?<a2>\\d{1,2})(?:[./](?<y2>\\d{4}|\\d{2}))?\\.?|(?<g3>\\d{1,2})\\s+(?<ad>${AY_AD})(?:\\s+(?<y3>\\d{4}))?)(?:[\\s,]+${GUN})?`;
var kalip = (s, uc) => new RegExp(uc === "bas" ? `^[(\\[]?(?:${s})[)\\]]?${SON}` : `${ON}[(\\[]?(?:${s})[)\\]]?$`, "iu");
var KALIP = Object.fromEntries(["bas", "son"].map((u) => [u, { tarih: kalip(TARIH, u), saat: kalip("(?:saat\\s+)?(?<sa>[01]?\\d|2[0-3]):(?<dk>[0-5]\\d)", u), tur: Object.entries(TUR).map(([k, v]) => [k, kalip(v, u)]) }]));
var BASLIK = new RegExp(`^(?:${AY_AD}\\s*(?:\\d{4})?\\s*(?:(?:ayı\\s+)?(?:içerik|plan|takvim|paylaşım)\\p{L}*)*)\\s*:?$`, "iu");

// src/dongu.js
var DUZEN = { not: 14, bekle: 3, ek: 1, ic: 3, donus: 3, revizyon: 3 };
var TATIL = /* @__PURE__ */ new Set(["01-01", "04-23", "05-01", "05-19", "07-15", "08-30", "10-29"]);
var gunEkle = (t, n) => new Date(Date.parse(t) + n * 864e5).toISOString().slice(0, 10);
var isGunuMu = (t) => {
  const g = (/* @__PURE__ */ new Date(t + "T00:00:00Z")).getUTCDay();
  return g > 0 && g < 6 && !TATIL.has(t.slice(5));
};
var isGunune = (t, yon = 1) => {
  while (!isGunuMu(t)) t = gunEkle(t, yon);
  return t;
};
var isGunuEkle = (t, n) => {
  while (n > 0) {
    t = gunEkle(t, 1);
    if (isGunuMu(t)) n--;
  }
  return t;
};
var fark = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
var ayEkle = (ay, n) => new Date(Date.UTC(+ay.slice(0, 4), +ay.slice(5) - 1 + n, 1)).toISOString().slice(0, 7);
function teslimTarihi(marka, ay, donem) {
  if (donem?.teslim) return donem.teslim;
  const g = +marka?.teslimGunu;
  if (!(g >= 1 && g <= 31)) return null;
  const a = marka.teslimAy === "ayni" ? ay : ayEkle(ay, -1), son = new Date(Date.UTC(+a.slice(0, 4), +a.slice(5), 0)).getUTCDate();
  const t = isGunune(`${a}-${String(Math.min(g, son)).padStart(2, "0")}`);
  return marka.teslimBas && t < marka.teslimBas ? null : t;
}
function tarihler(marka, ay, donem) {
  const teslim = teslimTarihi(marka, ay, donem);
  if (!teslim) return null;
  const iste = isGunune(gunEkle(teslim, -DUZEN.not), -1), hatirlat = isGunuEkle(iste, DUZEN.bekle);
  return { iste, hatirlat, kilit: isGunuEkle(hatirlat, DUZEN.ek), ic: isGunune(gunEkle(teslim, -DUZEN.ic), -1), teslim };
}
var donusSonu = (marka, gonderim) => isGunuEkle(gunu(gonderim), +marka?.donusGun || DUZEN.donus);
var revizyonSonu = (karar) => isGunuEkle(gunu(karar), DUZEN.revizyon);
function toplantiGunu(bugun) {
  for (let n = 0; ; n++) {
    let t = ayEkle(bugun.slice(0, 7), n) + "-01";
    while ((/* @__PURE__ */ new Date(t + "T00:00:00Z")).getUTCDay() !== 1) t = gunEkle(t, 1);
    t = isGunune(t);
    if (t >= bugun) return t;
  }
}
function acilanAylar(marka, donemler, bugun) {
  const b = bugun.slice(0, 7), D = (ay) => donemler?.find((d) => d.ay === ay);
  return [0, 1, 2].map((n) => ayEkle(b, n)).filter((ay) => {
    const t = tarihler(marka, ay, D(ay));
    return t && t.iste <= gunEkle(bugun, 3) && (t.teslim >= bugun || ay > b || bugun <= [b + "-15", gunEkle(t.teslim, 14)].sort()[1]);
  });
}
function dongu(p, { marka, donem, bugun }) {
  const t = tarihler(marka, p.ay, donem), d = donem || {}, y = (adim, kimde, son) => {
    const S = ["not", "hazirlik", "onay", "yayin"], simdi = { not: 0, kilit: 0, hazirlik: 1, onay: 2, revizyon: 2, yayin: 3, tamam: 4 }[adim];
    const ilk = p.siradaki || p.yayinIlk || p.ay + "-01", bitis = simdi < 3 && (["onay", "revizyon"].includes(adim) ? son : t && donusSonu(marka, t.teslim)), yayin = bitis && ilk <= bitis ? isGunuEkle(bitis, 1) : ilk;
    const gitti = p.hal === "onay" && p.bas ? gunu(p.bas) : null;
    return {
      adim,
      kimde,
      notVar: !!d.odak,
      notsuz: !!t && !d.odak && !d.istendi && bugun > t.kilit && !(marka.teslimBas > t.iste),
      son: son || null,
      kalan: son ? fark(bugun, son) : null,
      gecikti: !!son && son < bugun,
      t,
      adimlar: S.map((k, n) => ({ k, hal: n < simdi ? "bitti" : n === simdi ? "simdi" : "sonra", tarih: k === "not" ? gitti && t?.kilit > gitti ? null : t?.kilit : k === "hazirlik" ? gitti || t?.teslim : k === "onay" ? p.hal === "onay" && p.bas ? donusSonu(marka, p.bas) : p.hal === "revizyon" && p.bas ? revizyonSonu(p.bas) : t && donusSonu(marka, t.teslim) : yayin }))
    };
  };
  if (p.hal === "onay") return y("onay", "musteri", p.bas && donusSonu(marka, p.bas));
  if (p.hal === "revizyon") return y("revizyon", "ekip", p.bas && revizyonSonu(p.bas));
  if (p.hal === "tamam") return y("tamam", null);
  if (p.hal !== "hazirlik") return y("yayin", p.geciken ? "ekip" : null);
  if (!t) return y("hazirlik", "ekip");
  if (bugun <= t.kilit && !d.odak) return d.istendi ? y("kilit", "musteri", t.kilit) : y("not", "ekip", t.iste);
  return y("hazirlik", "ekip", bugun <= t.ic ? t.ic : t.teslim);
}
function olculer(marka, donemler, son = 6) {
  const isGunuSay = (a, b) => {
    let n = 0;
    while (a < b && n < 60) {
      a = gunEkle(a, 1);
      if (isGunuMu(a)) n++;
    }
    return n;
  };
  const L = (donemler || []).filter((d) => d.turlar?.length).sort((a, b) => b.ay.localeCompare(a.ay)).slice(0, son).map((d) => {
    const ilk = gunu(d.turlar[0].gonderim), t = d.turlar[0].teslim || teslimTarihi(marka, d.ay, d), D = d.turlar.filter((x) => x.karar).map((x) => isGunuSay(gunu(x.gonderim), gunu(x.karar)));
    return { ay: d.ay, gec: t ? Math.max(0, fark(t, ilk)) : null, donus: D.length ? D.reduce((a, b) => a + b) / D.length : null, tur: d.turlar.filter((x) => x.rev).length };
  });
  return L;
}

// src/cekirdek.js
var DURUMLAR = ["taslak", "onayda", "revizyon", "onayli", "yayinda"];
var TIPLER = ["post", "carousel", "reel", "story"];
var BULUSMA = ["workshop", "sunum", "toplanti", "cekim"];
var EKIP_TURLERI = {
  marka: { ad: 120, hesap: 60, kisi: 120, dil: 5, muhatap: 120, revizyonHakki: "sayi", aylikHedef: "nesne", odak: "nesne", sutunlar: "nesne", ton: 2e3, kitle: 2e3, hesaplar: "nesne", arsiv: "mantik", raporAyar: "nesne", aylikSayi: "sayi", teslimGunu: "sayi", teslimAy: 6, donusGun: "sayi", yayinGun: "nesne", yayinSaat: 5, planlar: "nesne", logo: "url", kapak: "url" },
  icerik: { ay: 7, tarih: 10, saat: 5, tip: 12, baslik: 200, metin: 6e3, metin2: 6e3, platform: "nesne", sutun: 80, icNot: 4e3, kredi: 1e3, yayinUrl: "url", sorumlu: 80, sira: "sayi", no: "sayi", iz: 600 },
  teslim: { icerik: 40, surum: "sayi", sira: "sayi", url: "url", baslik: 200, bolum: 60, erisim: 20, aciklama: 1e3, kapak: "url", video: "mantik" },
  etkinlik: { tarih: 10, bitis: 10, belirsiz: 60, ad: 200, yer: 200, not: 2e3 },
  bulusma: { tur: 10, ad: 200, tarih: 10, saat: 5, url: "url", karar: 4e3 },
  baglanti: { ad: 120, rol: 10 }
};
var gunu = (z) => new Date(z).toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
var Hata = class extends Error {
  constructor(kod, mesaj) {
    super(mesaj);
    this.kod = kod;
  }
};
var TAZELE = "Bu işlem yapılamadı. Sayfayı yenileyip tekrar deneyin.";
var LINK_YOK = "Geçerli bir link yapıştırın (https://…)";
var AY_YOK = "Ayı 2026-11 gibi yazın";
var UZUN = "Metin çok uzun. En çok 6000 karakter yazılabilir.";
var ICERIK_YOK = "İçerik bulunamadı; geri çekilmiş ya da silinmiş olabilir.";
var IZLEYEN = "Bu linkle yalnız bakabilirsiniz. Karar ve not için GRIYER’e yazın.";
var KILITLI = "Bu içerik onaylandı, yayına girecek. Değişmesi gerekiyorsa bize yazın.";
var NOTLU = "Not varken onaylanmaz. “Değişiklik iste”ye basın ya da notu kaldırın.";
var PAKET_BIZDE = "Bu ayın paketi şu an GRIYER’de. Yeni notlarınızı bir sonraki pakette iletebilirsiniz.";
var LISTE = ["yayinGun", "platform", "odak", "sutunlar", "hesaplar", "planlar"];
var yok = (k, m, kod = 400) => {
  if (!k) throw new Hata(kod, m);
};
function kimlik(bayt = 9) {
  const b = crypto.getRandomValues(new Uint8Array(bayt));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function temizle(tur, g) {
  const s = EKIP_TURLERI[tur], c = {};
  for (const [k, t] of Object.entries(s)) {
    if (!(k in g)) continue;
    const v = g[k];
    if (v === null || v === "") {
      c[k] = null;
      continue;
    }
    if (typeof t === "number") c[k] = String(v).slice(0, t);
    else if (t === "sayi") {
      c[k] = Number(v);
      yok(Number.isFinite(c[k]), "Bu alana yalnız sayı yazın");
    } else if (t === "mantik") c[k] = !!v;
    else if (t === "url") {
      const u = guvenliUrl(v);
      yok(u, LINK_YOK);
      c[k] = u.href;
    } else {
      yok(!LISTE.includes(k) || Array.isArray(v), TAZELE);
      yok(JSON.stringify(v).length < 2e4, "Yazdıklarınız çok uzun. Kısaltıp tekrar deneyin.");
      c[k] = v;
    }
  }
  if (c.sorumlu) c.sorumlu = c.sorumlu.trim().replace(/\s+/g, " ") || null;
  if (c.ay) yok(/^\d{4}-(0[1-9]|1[0-2])$/.test(c.ay), AY_YOK);
  for (const k of ["tarih", "bitis"]) if (c[k]) yok(/^\d{4}-\d{2}-\d{2}$/.test(c[k]) && !isNaN(Date.parse(c[k])) && (/* @__PURE__ */ new Date(c[k] + "T00:00:00Z")).toISOString().startsWith(c[k]), "Böyle bir tarih yok. Tarihi kontrol edin.");
  if (c.tip) yok(TIPLER.includes(c.tip), TAZELE);
  if (c.rol) yok(["onay", "izle"].includes(c.rol), TAZELE);
  if (c.teslimGunu != null) yok(Number.isInteger(c.teslimGunu) && c.teslimGunu >= 1 && c.teslimGunu <= 31, "Teslim günü 1 ile 31 arasında olmalı");
  if (tur === "bulusma" && c.tur) yok(BULUSMA.includes(c.tur), TAZELE);
  if (c.donusGun != null) yok(Number.isInteger(c.donusGun) && c.donusGun >= 1 && c.donusGun <= 15, "Dönüş süresi 1 ile 15 iş günü arasında olmalı");
  if (c.teslimAy) yok(["ayni", "onceki"].includes(c.teslimAy), TAZELE);
  return c;
}
var linkCoz = (x, sira) => temizle("teslim", { ...x && typeof x === "object" ? { url: x.url, ...x.kapak ? { kapak: x.kapak } : {}, ...x.video ? { video: true } : {} } : { url: x }, ...sira === void 0 ? {} : { sira } });
var guncelSurum = (teslimler, icerikId) => teslimler.reduce((m, t) => t.icerik === icerikId && (t.surum || 1) > m ? t.surum || 1 : m, 0);
var acilmayanlar = (teslimler) => new Set(teslimler.filter((t) => t.icerik && (t.kirik || t.erisim === "kapali") && (t.surum || 1) === guncelSurum(teslimler, t.icerik)).map((t) => t.icerik));
function yanitBekleyen(olaylar) {
  const son = {};
  for (const o of [...olaylar].sort((a, c) => a.zaman.localeCompare(c.zaman))) {
    if (!o.icerik) continue;
    if (o.rol === "musteri" && (o.tur === "yorum" || o.tur === "onay" && o.metin)) son[o.icerik] = o;
    else if (o.rol === "ekip" && (o.tur === "yorum" && !o.ic || ["cozuldu", "surum", "gonderim"].includes(o.tur))) delete son[o.icerik];
  }
  return Object.values(son);
}
var isareti = (i) => i.durum === "onayda" && i.isaret?.tur && i.isaret.guncel === i.guncel ? i.isaret : null;
var kilitli = (i) => {
  const k = isareti(i);
  return k?.tur === "onay" && !k.acik;
};
var notlari = (i) => i.durum === "onayda" && i.isaret?.notlar || [];
var notMetni = (N, karar) => N.length > 1 || N[0] && N[0].kim !== karar ? N.map((n) => `${n.kim}: ${n.metin}`).join("\n") : N[0]?.metin || "";
var revizyonHazir = (i) => i.durum === "revizyon" && !!i.karar && (("hazir" in i ? i.hazir : i.guncel) || "") > i.karar;
var gunuKacti = (i, bugun) => i.durum === "onayli" && !!i.tarih && i.tarih < bugun && !!i.karar && i.sonIsaret?.rol !== "ekip" && i.tarih < gunu(i.karar);
var enAz = (l) => l.filter(Boolean).sort()[0] || null;
var enCok = (l) => l.filter(Boolean).sort().pop() || null;
function paketler({ icerikler, donemler = [], hazirlanan = [] }, bugun) {
  const aylar = [.../* @__PURE__ */ new Set([...icerikler.map((i) => i.ay), ...hazirlanan])].filter(Boolean).sort();
  return aylar.map((ay) => {
    const I = icerikler.filter((i) => i.ay === ay), D = (d) => I.filter((i) => i.durum === d), O = D("onayda"), R = D("revizyon"), Y = D("yayinda"), A = D("onayli"), T = D("taslak"), acik = I.length - T.length;
    const hal = O.length ? "onay" : R.length ? "revizyon" : !acik ? "hazirlik" : Y.length === I.length ? "tamam" : Y.length ? "yayin" : "onayli", is = O.map(isareti).filter(Boolean);
    const son = O.flatMap((i) => [i.isaret?.tur && i.isaret, ...notlari(i)]).filter((x) => x?.zaman).sort((a, c) => a.zaman.localeCompare(c.zaman)).pop();
    const bas2 = hal === "onay" ? enAz(O.map((i) => i.gonderim)) : hal === "revizyon" ? enCok(R.map((i) => i.karar)) : hal === "onayli" ? enCok(A.map((i) => i.karar)) : null;
    return {
      ay,
      hal,
      toplam: I.length,
      acik,
      onayda: O.length,
      bakilan: is.length,
      degisiklik: is.filter((x) => x.tur === "revizyon").length,
      revizyon: R.length,
      hazir: R.filter(revizyonHazir).length,
      onayli: A.length,
      yayinda: Y.length,
      taslak: T.length,
      son: son ? { kim: son.adina || son.kim, zaman: son.zaman } : null,
      bas: bas2,
      gun: bas2 ? Math.max(0, Math.round((Date.parse(bugun) - Date.parse(gunu(bas2))) / 864e5)) : 0,
      kullanilan: donemler.find((d) => d.ay === ay)?.revizyon || 0,
      ilkYayin: enAz(O.map((i) => i.tarih)),
      yayinIlk: enAz([...T, ...O, ...R].map((i) => i.tarih)),
      siradaki: enAz(A.map((i) => i.tarih).filter((t) => t >= bugun)),
      geciken: A.filter((i) => i.tarih && i.tarih < bugun && !gunuKacti(i, bugun)).length,
      tarihsiz: A.filter((i) => !i.tarih || gunuKacti(i, bugun)).length
    };
  });
}
var izi = (d, p) => d?.hatirlatma || p.hal === "hazirlik" && d?.istendi || null;
var gundem = (b, bugun) => {
  const D = b.donemler || [], acilan = b.marka ? acilanAylar(b.marka, D, bugun) : [];
  return paketler({ ...b, hazirlanan: [...b.hazirlanan || [], ...acilan] }, bugun).map((p) => b.marka ? { ...p, d: dongu(p, { marka: b.marka, donem: D.find((d) => d.ay === p.ay), bugun }), iz: izi(D.find((d) => d.ay === p.ay), p) } : p).filter((p) => p.hal !== "tamam" && (p.toplam || p.ay >= bugun.slice(0, 7)));
};
var eksikler = (i, teslimler) => {
  const T = teslimler.filter((t) => t.icerik === i.id);
  return [!T.length && "görsel yok", !i.metin && i.tip !== "story" && "metin yok", !i.tarih && "tarih yok", T.some((t) => t.erisim === "kapali") && "paylaşıma kapalı"].filter(Boolean);
};
function isListesi(b, bugun) {
  const sonra = (n) => new Date(Date.parse(bugun) + n * 864e5).toISOString().slice(0, 10), O = b.olaylar || [];
  const not = Object.fromEntries(yanitBekleyen(O).map((o) => [o.icerik, o])), kirik = acilmayanlar(b.teslimler);
  const revNotu = (i) => O.filter((o) => o.icerik === i.id && o.tur === "revizyon").sort((a, c) => a.zaman.localeCompare(c.zaman)).pop();
  const sustu = (ay) => {
    const h = (b.donemler || []).find((x) => x.ay === ay)?.hatirlatma?.zaman;
    return !!h && Date.parse(bugun) - Date.parse(gunu(h)) < 2 * 864e5;
  };
  return b.icerikler.flatMap((i) => {
    const d = i.durum, acik = d !== "yayinda", rev = d === "revizyon", n = rev ? revNotu(i) : d === "onayda" ? null : not[i.id], once = (g) => acik && !!i.tarih && i.tarih <= sonra(g);
    const eksik = acik && !rev && once(7) ? eksikler(i, b.teslimler).filter((x) => x === "görsel yok" || x === "metin yok") : [];
    const bekler = d === "onayda" && i.gonderim ? Math.round((Date.parse(bugun) - Date.parse(gunu(i.gonderim))) / 864e5) : 0;
    const ne = gunuKacti(i, bugun) ? null : d === "onayli" && (once(-1) || once(0) && !eksik.length) ? "yayin" : rev ? "revizyon" : n ? "not" : kirik.has(i.id) ? "paylasim" : eksik.length ? "eksik" : d === "taslak" && once(7) ? "gonder" : d === "onayda" && (once(2) || !!i.gonderim && bugun >= donusSonu(b.marka, i.gonderim)) && !sustu(i.ay) ? "onay" : null;
    if (!ne) return [];
    return [{ id: i.id, ay: i.ay, baslik: i.baslik, tarih: i.tarih, saat: i.saat, sorumlu: i.sorumlu || null, ne, sira: once(0) ? 0 : rev || n ? 1 : ne === "onay" ? 3 : 2, eksik, bekler, metin: (n?.metin || "").slice(0, 240), kim: n ? n.adina || n.kim : null }];
  });
}
var kararlari = (b) => String(b.karar || "").split("\n").map((x) => x.replace(/^[-•*\s]+/, "").trim()).filter(Boolean);
function yonAyi(marka, D, ay, bugun) {
  for (let n = 0; n < 3; n++) {
    const t = teslimTarihi(marka, ay, D.find((x) => x.ay === ay));
    if (t || +marka?.teslimGunu ? t >= bugun : ay > bugun.slice(0, 7) || +bugun.slice(8) < 15) break;
    ay = ayArti(ay, 1);
  }
  return ay;
}
function toplantiOzeti(b, bugun, kapak) {
  const D = b.donemler || [], P = paketler(b, bugun), ay = bugun.slice(0, 7), acik = P.filter((p) => p.hal !== "hazirlik"), g = acik.at(-1) || null, yonlu = D.filter((x) => x.yon && x.ay < ay).sort((a, c) => a.ay.localeCompare(c.ay)).slice(-3), soru = yonlu.find((x) => !x.sonuc) || yonlu.at(-1), ileri = yonAyi(b.marka, D, [g ? ayArti(g.ay, 1) : ay, ay].sort()[1], bugun), d = D.find((x) => x.ay === ileri) || {};
  return {
    gecen: g && { ay: g.ay, hal: g.hal, toplam: g.toplam, olcu: olculer(b.marka, D).find((x) => x.ay === g.ay) || null, tur: g.kullanilan, kapaklar: b.icerikler.filter((i) => i.ay === g.ay && i.durum !== "taslak").sort((a, c) => (a.tarih || "9").localeCompare(c.tarih || "9")).slice(0, 6).map((i) => ({ id: i.id, baslik: i.baslik, kapak: kapak(i) })) },
    gelecek: { ay: ileri, odak: d.odak || "", yon: d.yon || "", rv: d.rv || 0, teslim: teslimTarihi(b.marka, ileri, d), toplam: b.icerikler.filter((i) => i.ay === ileri).length },
    // Yönün tutup tutmadığı ay bitince sorulur; yanıtlanmamış en eski ay önce gelir.
    yon: soru ? { ay: soru.ay, yon: soru.yon, sonuc: soru.sonuc || null } : null,
    olculer: olculer(b.marka, D),
    kararlar: (b.bulusmalar || []).filter((x) => x.tur !== "cekim" && x.tarih && x.tarih <= bugun).sort((a, c) => c.tarih.localeCompare(a.tarih)).flatMap((x) => kararlari(x)).slice(0, 7)
  };
}
var ayArti = (ay, n) => new Date(Date.UTC(+ay.slice(0, 4), +ay.slice(5) - 1 + n, 1)).toISOString().slice(0, 7);
function markaOzeti(b, bugun) {
  const say = (d) => b.icerikler.filter((i) => i.durum === d).length;
  const kisa = (i) => ({ id: i.id, baslik: i.baslik, tarih: i.tarih, saat: i.saat });
  const acik = b.icerikler.filter((i) => i.tarih && i.tarih >= bugun && i.durum !== "yayinda").sort((a, c) => (a.tarih + (a.saat || "")).localeCompare(c.tarih + (c.saat || "")));
  const kapak = (i) => {
    const v = guncelSurum(b.teslimler, i.id), t = b.teslimler.filter((x) => x.icerik === i.id && (x.surum || 1) === v).sort((a, c) => (a.sira || 0) - (c.sira || 0))[0];
    return t ? { url: t.url, kapak: t.kapak || t.onKapak || null } : null;
  };
  let stok = null;
  for (const t of b.icerikler.filter((i) => i.durum === "onayli" && i.tarih >= bugun).map((i) => i.tarih).sort()) {
    if (Date.parse(t) - Date.parse(stok || bugun) > 7 * 864e5) break;
    stok = t;
  }
  return {
    isler: isListesi(b, bugun),
    paketler: gundem(b, bugun),
    stok: stok ? Math.round((Date.parse(stok) - Date.parse(bugun)) / 864e5 / 7 * 10) / 10 : 0,
    ...b.marka ? { toplanti: toplantiOzeti(b, bugun, kapak) } : {},
    sorumlular: [...new Set(b.icerikler.map((i) => i.sorumlu).filter(Boolean))],
    taslak: say("taslak"),
    onayda: say("onayda"),
    revizyon: say("revizyon"),
    onayli: say("onayli"),
    yayinda: say("yayinda"),
    siradaki: acik[0]?.tarih || null,
    siradakiler: acik.slice(0, 6).map((i) => ({ ...kisa(i), tip: i.tip, durum: i.durum, kapak: kapak(i) })),
    // İçeriğe bağlı olanlar iş listesindedir.
    // Hizalama unutulmasın: son buluşma ne zamandı, sıradaki var mı?
    bulusma: ((L) => ({ son: L.filter((t) => t <= bugun).pop() || null, ileri: L.find((t) => t > bugun) || null }))((b.bulusmalar || []).filter((x) => x.tur !== "cekim" && x.tarih).map((x) => x.tarih).sort()),
    kirik: b.teslimler.filter((t) => !t.icerik && (t.kirik || t.erisim === "kapali")).length
  };
}
var KONTROL = ["Ürün, proje ve kişi adları doğru", "Krediler ve etiketler tamam", "Türkçe ve İngilizce yazım okundu", "Kaydırmalıda yazı tekrarı, kenarda boşluk yok", "Videoda ses, altyazı ve güvenli alan kontrol edildi", "Kapak ve ilk kare akışta denendi"];
var TOPLULUK = ["icerik", "teslim", "olay", "etkinlik", "rapor", "baglanti", "donem", "bulusma"];
async function paket(depo, marka) {
  const [icerikler, teslimler, olaylar, etkinlikler, raporlar, baglantilar, donemler, bulusmalar] = await Promise.all(TOPLULUK.map((t) => depo.liste(t, { marka })));
  return { icerikler, teslimler, olaylar, etkinlikler, raporlar, baglantilar, donemler, bulusmalar };
}
function musteriPaketi(b, kim) {
  const gorunen = b.icerikler.filter((i) => i.durum !== "taslak");
  const idler = new Set(gorunen.map((i) => i.id));
  const ara = Object.fromEntries(gorunen.filter((i) => i.durum === "revizyon" && i.kararSurum != null).map((i) => [i.id, i])), gizli = (o) => ara[o.icerik] && o.tur === "surum" && o.zaman > ara[o.icerik].karar;
  return {
    hazirlanan: [...new Set(b.icerikler.map((i) => i.ay))].filter((ay) => ay && b.icerikler.every((i) => i.ay !== ay || i.durum === "taslak")),
    icerikler: gorunen.map((i) => musteriIcerigi(i, kim)),
    teslimler: b.teslimler.filter((t) => !t.icerik || idler.has(t.icerik) && !(ara[t.icerik] && (t.surum || 1) > ara[t.icerik].kararSurum)).map(({ erisim, kirik, ...t }) => t),
    olaylar: b.olaylar.filter((o) => !o.ic && !gizli(o) && (!o.icerik || idler.has(o.icerik))).map(musteriOlayi),
    etkinlikler: b.etkinlikler,
    raporlar: b.raporlar.filter((r) => r.durum === "yayinda" && r.yayin).map((r) => r.yayin),
    bulusmalar: b.bulusmalar,
    // Yalnız adı yazılan alanlar gider: sonradan eklenen iç bilgi kendiliğinden müşteriye açılmaz.
    donemler: b.donemler.map((d) => Object.fromEntries(["id", "marka", "ay", "odak", "klasor", "teslim", "revizyon", "rv", "istendi"].filter((k) => d[k] != null).map((k) => [k, k === "istendi" ? !!d[k] : d[k]]))),
    baglantilar: []
  };
}
var sahibi = (kim) => kim.baglanti || kim.ad;
var musteriIcerigi = ({ hazir, icNot, sorumlu, no: no2, iz, sonIsaret, isaret, ...i }, kim) => {
  if (!isaret) return i;
  const { bag, notlar = [], ...x } = isaret;
  return { ...i, isaret: { ...x, notlar: notlar.map(({ sahip, bag: _, ...n }) => kim && sahip === sahibi(kim) ? { ...n, benim: true } : n) } };
};
var musteriOlayi = ({ bag, ...o }) => o;
var musteriMarkasi = ({ raporAyar, arsiv, rv, planlar, ...m }) => m;
var ayni = (a, b) => {
  const d = (x) => x === "" || x == null || Array.isArray(x) && !x.length ? null : JSON.stringify(x);
  return d(a) === d(b);
};
async function istek(depo, kim, yontem, yol, govde = {}, ek = {}) {
  const simdi = (ek.simdi ? ek.simdi() : /* @__PURE__ */ new Date()).toISOString(), bugun = gunu(simdi);
  const p = yol.split("/").filter(Boolean), ekip = kim.rol === "ekip";
  govde = govde && typeof govde === "object" ? govde : {};
  const olay = (o) => ({ id: kimlik(), zaman: simdi, kim: kim.ad, rol: ekip ? "ekip" : "musteri", ...kim.baglanti ? { bag: kim.baglanti } : {}, ...o });
  const olayYaz = async (o) => {
    const y = await depo.yaz("olay", olay(o));
    return ekip ? y : musteriOlayi(y);
  };
  const sun = (i) => ekip ? i : musteriIcerigi(i, kim);
  const icerikYaz = async (e, y) => {
    const v = { ...y, rv: (e.rv || 0) + 1 };
    yok(await depo.yazKosullu("icerik", v, e.rv), "Bu içerik az önce değişti. Son hâlini görüp tekrar deneyin.", 409);
    return v;
  };
  const cakismaz = (e, v) => govde.rv === void 0 || (govde.rv || 0) === (e?.rv || 0) || !!govde.gorulen && Object.keys(v).every((k) => ayni(e?.[k], govde.gorulen[k]) || ayni(e?.[k], v[k]));
  const alanYaz = async (tur2, id, ilk, v, ek2) => {
    for (let n = 0; n < 4; n++) {
      const e = await depo.al(tur2, id);
      yok(e || ilk, "Kayıt bulunamadı; silinmiş olabilir. Sayfayı yenileyin.", 404);
      yok(cakismaz(e, v), "Siz yazarken başkası da bunu değiştirdi. Son hâlini görüp tekrar deneyin.", 409);
      const y = { ...e || ilk, ...v, ...ek2, rv: (e?.rv || 0) + 1 };
      if (e ? await depo.yazKosullu(tur2, y, e.rv) : await depo.yazYeni(tur2, y)) return y;
    }
    throw new Hata(409, "Bu kayıt az önce değişti. Tekrar deneyin.");
  };
  const donemYaz = async (marka, ay, v) => {
    const id = marka + ":" + ay;
    for (let n = 0; n < 8; n++) {
      const e = await depo.al("donem", id), y = { ...e || { id, marka, ay }, ...v, rv: (e?.rv || 0) + 1 };
      if (e ? await depo.yazKosullu("donem", y, e.rv) : await depo.yazYeni("donem", y)) return y;
    }
    throw new Hata(409, "Bu ay az önce değişti. Sayfayı yenileyin.");
  };
  yok(!kim.onizleme || yontem === "GET", "Önizlemedesiniz: ekip oturumu açıkken müşteri adına işlem yapılamaz.", 403);
  const markaDenetle = async (id) => {
    yok(ekip || kim.marka === id, "Bu markaya erişiminiz yok", 403);
    const m = await depo.al("marka", id);
    yok(m, "Marka bulunamadı; silinmiş olabilir.", 404);
    return m;
  };
  for (const u of ek.uzantilar || []) {
    const s = await u({ depo, kim, yontem, p, govde, simdi, bugun, ekip, markaDenetle, olayYaz, paket });
    if (s !== void 0) return s;
  }
  if (yontem === "GET" && p[0] === "ben") return { rol: kim.rol, ad: kim.ad, marka: kim.marka || null, baglanti: kim.baglanti || null, onizleme: !!kim.onizleme };
  if (yontem === "GET" && p[0] === "marka" && p[1]) {
    const marka = await markaDenetle(p[1]), b = await paket(depo, p[1]);
    if (ekip) return { marka, ...b, ozet: markaOzeti({ ...b, marka }, bugun), bugun };
    if (kim.baglanti && !kim.onizleme) {
      const k = await depo.al("baglanti", kim.baglanti);
      if (k && (!k.sonGiris || gunu(k.sonGiris) !== bugun)) await depo.girisYaz(k.id, k.anahtar, simdi, (k.gun || 0) + 1);
    }
    return { marka: musteriMarkasi(marka), ...musteriPaketi(b, kim), bugun };
  }
  if (yontem === "POST" && p[0] === "icerik" && p[2] === "olay") {
    const i = await depo.al("icerik", p[1]);
    yok(i, ICERIK_YOK, 404);
    await markaDenetle(i.marka);
    yok(ekip || i.durum !== "taslak", ICERIK_YOK, 404);
    const { tur: tur2 } = govde, metin = String(govde.metin || "").trim().slice(0, 4e3);
    const teslimler = await depo.liste("teslim", { marka: i.marka }), surum = guncelSurum(teslimler, i.id);
    if (tur2 === "yorum") {
      yok(kim.rol !== "izle", IZLEYEN, 403);
      yok(metin, "Önce notunuzu yazın");
      yok(ekip || i.durum === "onayda", PAKET_BIZDE, 409);
      yok(ekip || !kilitli(i), KILITLI, 409);
      let nokta;
      if (govde.nokta) {
        const n = govde.nokta, sayi2 = (x) => typeof x === "number" && x >= 0 && x <= 100;
        yok(sayi2(n.x) && sayi2(n.y) && teslimler.some((t) => t.icerik === i.id && t.id === n.t && (t.surum || 1) === surum), "Siz bakarken görsel değişti. Yeni sürümde işaretleyin.", 409);
        nokta = { t: n.t, x: n.x, y: n.y };
      }
      return { olay: await olayYaz({ marka: i.marka, icerik: i.id, tur: tur2, metin, surum, ic: ekip && !!govde.ic, ...nokta ? { nokta } : {} }), icerik: sun(i) };
    }
    if (tur2 === "yapildi" && ekip) {
      yok(i.durum === "revizyon", TAZELE, 409);
      return { olay: await olayYaz({ marka: i.marka, icerik: i.id, tur: tur2, metin: "", surum, ic: true }), icerik: await icerikYaz(i, { ...i, guncel: simdi, hazir: simdi }) };
    }
    if (tur2 === "cozuldu" && ekip) return { olay: await olayYaz({ marka: i.marka, icerik: i.id, tur: tur2, metin: "", surum, ic: true }), icerik: i };
    yok(["onay", "revizyon", "not", "notSil", "isaretSil"].includes(tur2), TAZELE);
    yok(kim.rol !== "izle", IZLEYEN, 403);
    yok(i.durum === "onayda", ekip ? "Bu içerik şu an müşteride değil. Sayfayı yenileyip son hâline bakın." : PAKET_BIZDE, 409);
    const birlestir = async (f) => {
      for (let n = 0; ; n++) {
        const e = n ? await depo.al("icerik", i.id) : i;
        yok(e?.durum === "onayda", PAKET_BIZDE, 409);
        if (!ekip) yok(!kilitli(e), KILITLI, 409);
        try {
          return { icerik: sun(await icerikYaz(e, { ...e, isaret: f(e) })) };
        } catch (x) {
          if (x.kod !== 409 || n > 4 || x.son) throw x;
        }
      }
    };
    const adina = ekip ? String(govde.adina || "").slice(0, 120) || "Müşteri" : null, sahip = ekip ? "ekip:" + adina : sahibi(kim), yazan = adina || kim.ad;
    const notYaz = (e, m) => {
      const N = e.isaret?.notlar || [], benim = N.find((x) => x.sahip === sahip);
      if ("once" in govde && (benim?.metin || "") !== String(govde.once || "") && (benim?.metin || "") !== m) throw Object.assign(new Hata(409, "Bu linkle başka biri de not yazdı. Son hâlini görüp tekrar deneyin."), { son: true });
      if (benim?.metin === m || !benim && !m) return N;
      return m ? benim ? N.map((x) => x === benim ? { ...x, metin: m, zaman: simdi } : x) : [...N, { id: kimlik(), kim: yazan, sahip, metin: m, zaman: simdi }] : N.filter((x) => x !== benim);
    };
    let noktalar = (await depo.liste("olay", { marka: i.marka })).filter((o) => o.icerik === i.id && o.nokta && o.rol === "musteri" && o.zaman > (i.karar || ""));
    if (tur2 === "isaretSil") {
      yok(ekip || !kilitli(i), KILITLI, 409);
      const o = noktalar.find((x) => x.id === govde.not);
      yok(o, "İşaret bulunamadı. Sayfayı yenileyin.", 404);
      await depo.sil("olay", o.id);
      noktalar = noktalar.filter((x) => x !== o);
    }
    const isaretli = noktalar.length > 0;
    const topla = (e, notlar) => {
      const x = { ...e.isaret, notlar };
      return x.tur === "revizyon" && !notlar.length && !isaretli || x.tur === "onay" && notlar.length ? { notlar } : x;
    };
    if (tur2 === "isaretSil") return birlestir((e) => topla(e, e.isaret?.notlar || []));
    if (tur2 === "not") return birlestir((e) => topla(e, notYaz(e, metin)));
    if (tur2 === "notSil") return birlestir((e) => topla(e, (e.isaret?.notlar || []).filter((x) => x.id !== govde.not)));
    if (tur2 === "revizyon") yok(metin || isaretli || i.isaret?.notlar?.length, "Neyin değişmesini istediğinizi kısaca yazın");
    yok(Number(govde.surum || 0) === surum, "Siz bakarken yeni bir sürüm eklendi. Yenisini görüp tekrar karar verin.", 409);
    yok(ekip && !govde.guncel || govde.guncel === i.guncel, "Siz bakarken içerik güncellendi. Son hâlini görüp tekrar karar verin.", 409);
    return birlestir((e) => {
      yok(e.guncel === i.guncel, "Siz bakarken içerik güncellendi. Son hâlini görüp tekrar karar verin.", 409);
      if (tur2 === "onay" && !ekip && (metin || e.isaret?.notlar?.length || noktalar.some((o) => o.surum === surum))) throw Object.assign(new Hata(409, NOTLU), { son: true });
      return { tur: tur2, surum, guncel: e.guncel, zaman: simdi, kim: kim.ad, rol: ekip ? "ekip" : "musteri", ...kim.baglanti ? { bag: kim.baglanti } : {}, ...adina ? { adina } : {}, notlar: metin || "once" in govde ? notYaz(e, metin) : e.isaret?.notlar || [] };
    });
  }
  if (yontem === "POST" && p[0] === "donem" && p[3] === "karar") {
    const [marka, ay] = [p[1], p[2]];
    await markaDenetle(marka);
    yok(kim.rol !== "izle", IZLEYEN, 403);
    const [I, T, d, L] = await Promise.all([depo.liste("icerik", { marka }), depo.liste("teslim", { marka }), depo.al("donem", marka + ":" + ay), depo.liste("olay", { marka })]), O = I.filter((i) => i.ay === ay && i.durum === "onayda");
    yok(O.length, PAKET_BIZDE, 409);
    const adina = ekip ? { adina: String(govde.adina || "").slice(0, 120) || "Müşteri" } : {}, kalanOnay = ekip && govde.kalan === "onay";
    const K = O.map((i) => [i, isareti(i) || (kalanOnay ? { tur: "onay", surum: guncelSurum(T, i.id), zaman: simdi, kim: kim.ad, rol: "ekip", varsayilan: true, notlar: notlari(i), ...adina } : null)]), eksik = K.filter(([, k]) => !k).length;
    yok(!eksik, `${eksik} içeriğe henüz karar verilmedi. Paket, hepsine bakılınca gönderilir.`, 409);
    const rev = K.some(([, k]) => k.tur === "revizyon"), yeni = K.map(([i, k]) => ({ ...i, durum: k.tur === "onay" ? "onayli" : "revizyon", karar: simdi, hazir: null, kararSurum: guncelSurum(T, i.id), guncel: simdi, isaret: null, sonIsaret: k, rv: (i.rv || 0) + 1 }));
    const son = d?.turlar?.at(-1), turlar = !son ? null : son.karar ? [...d.turlar, { gonderim: enAz(O.map((i) => i.gonderim)) || simdi, karar: simdi, rev }] : [...d.turlar.slice(0, -1), { ...son, karar: simdi, rev }];
    await depo.yazToplu([...yeni.map((i) => ["icerik", i]), ...K.map(([i, { tur: tur2, notlar = [], surum, kim: ad, rol, bag, adina: ad2 }]) => ["olay", { ...olay({ marka, icerik: i.id, tur: tur2, metin: [notMetni(notlar, ad2 || ad), ...tur2 === "revizyon" ? L.filter((o) => o.icerik === i.id && o.nokta && o.rol === "musteri" && o.zaman > (i.karar || "")).map((o) => `Görselde: ${o.metin}`) : []].filter(Boolean).join("\n"), surum }), kim: ad, rol, bag, ...ad2 ? { adina: ad2 } : {} }])]);
    await donemYaz(marka, ay, { revizyon: (d?.revizyon || 0) + (rev ? 1 : 0), sonKarar: { zaman: simdi, rev }, ...turlar ? { turlar } : {} });
    return { onay: K.length - yeni.filter((i) => i.durum === "revizyon").length, revizyon: yeni.filter((i) => i.durum === "revizyon").length };
  }
  if (yontem === "PUT" && p[0] === "donem" && p[1]) {
    const [marka, ay] = [p[1], p[2]];
    await markaDenetle(marka);
    yok(/^\d{4}-(0[1-9]|1[0-2])$/.test(ay || ""), AY_YOK);
    yok(ekip, TAZELE, 403);
    const id = marka + ":" + ay, y = {};
    if ("odak" in govde) {
      y.odak = String(govde.odak || "");
      yok(y.odak.length <= 6e3, UZUN);
    }
    if ("klasor" in govde) {
      const u = govde.klasor ? guvenliUrl(govde.klasor) : null;
      yok(!govde.klasor || u, LINK_YOK);
      y.klasor = u ? u.href : null;
    }
    if ("yon" in govde) {
      y.yon = String(govde.yon || "");
      yok(y.yon.length <= 6e3, UZUN);
    }
    if ("sonuc" in govde) y.sonuc = ["oldu", "kismen", "olmadi"].includes(govde.sonuc) ? govde.sonuc : null;
    if ("teslim" in govde) y.teslim = temizle("etkinlik", { tarih: govde.teslim }).tarih || null;
    if ("kontrol" in govde) y.kontrol = govde.kontrol ? { kim: kim.ad, zaman: simdi } : null;
    return alanYaz("donem", id, { id, marka, ay }, y);
  }
  if (yontem === "POST" && p[0] === "donem" && p[3] === "iz") {
    const [marka, ay] = [p[1], p[2]];
    await markaDenetle(marka);
    yok(ekip, TAZELE, 403);
    yok(/^\d{4}-(0[1-9]|1[0-2])$/.test(ay || "") && ["istendi", "hatirlatma"].includes(govde.ne), TAZELE);
    return alanYaz("donem", marka + ":" + ay, { id: marka + ":" + ay, marka, ay }, { [govde.ne]: { zaman: simdi, kim: kim.ad } });
  }
  if (yontem === "POST" && p[0] === "teslim" && p[2] === "kirik") {
    const t = await depo.al("teslim", p[1]);
    yok(t, "Dosya bulunamadı; silinmiş olabilir.", 404);
    await markaDenetle(t.marka);
    if (t.icerik && !ekip) yok((await depo.al("icerik", t.icerik))?.durum !== "taslak", "Dosya bulunamadı; silinmiş olabilir.", 404);
    await depo.yaz("teslim", { ...t, kirik: simdi });
    return { tamam: true };
  }
  if (yontem === "POST" && p[0] === "takvim" && !ekip) {
    const k = kim.baglanti && await depo.al("baglanti", kim.baglanti);
    yok(k, TAZELE, 404);
    if (k.takvim) return { anahtar: k.takvim };
    const t = kimlik(24);
    if (await depo.yazKosullu("baglanti", { ...k, takvim: t, rv: (k.rv || 0) + 1 }, k.rv)) return { anahtar: t };
    const son = await depo.al("baglanti", k.id);
    yok(son?.takvim, TAZELE, 409);
    return { anahtar: son.takvim };
  }
  yok(ekip, "Aradığınız kayıt bulunamadı. Sayfayı yenileyin.", 404);
  if (yontem === "GET" && p[0] === "markalar") {
    const gecenAy = new Date(Date.UTC(+bugun.slice(0, 4), +bugun.slice(5, 7) - 2, 1)).toISOString().slice(0, 7);
    const [markalar, ...t] = await Promise.all([depo.liste("marka"), ...TOPLULUK.map((x) => depo.liste(x))]);
    const [ic, te, ol, , ra, ba, don, bu] = t, b = (l, m) => l.filter((x) => x.marka === m.id);
    return { bugun, markalar: markalar.map((m) => ({
      ...m,
      ozet: markaOzeti({ marka: m, icerikler: b(ic, m), teslimler: b(te, m), olaylar: b(ol, m), donemler: b(don, m), bulusmalar: b(bu, m) }, bugun),
      sonGiris: ba.filter((x) => x.marka === m.id).map((x) => x.sonGiris).filter(Boolean).sort().pop() || null,
      raporTaslak: ra.filter((x) => x.marka === m.id && x.durum !== "yayinda").length,
      raporEksik: ic.some((x) => x.marka === m.id && x.ay === gecenAy && x.durum === "yayinda") && !ra.some((x) => x.marka === m.id && x.ay === gecenAy) ? gecenAy : null
    })) };
  }
  if (yontem === "GET" && p[0] === "yedek") return { surum: 1, zaman: simdi, kayitlar: Object.fromEntries(await Promise.all(["marka", ...TOPLULUK, "raporveri", "ayar"].map(async (t) => [t, await depo.liste(t)]))) };
  if (p[0] === "ayar" && p[1] === "kontrol") {
    if (yontem === "PUT") {
      const m = [].concat(govde.maddeler || []).map((x) => String(x).trim().slice(0, 200)).filter(Boolean).slice(0, 40);
      await depo.yaz("ayar", { id: "kontrol", maddeler: m });
      return { maddeler: m.length ? m : KONTROL };
    }
    return { maddeler: ((L) => L?.length ? L : KONTROL)((await depo.al("ayar", "kontrol"))?.maddeler?.filter(Boolean)) };
  }
  if (yontem === "POST" && p[0] === "ayar" && p[1] === "takvim") {
    const e = await depo.al("ayar", "takvim"), y = e && !govde.yenile ? e : { id: "takvim", anahtar: kimlik(24) };
    if (y !== e) await depo.yaz("ayar", y);
    return { anahtar: y.anahtar };
  }
  if (yontem === "POST" && p[0] === "erisim") {
    const c = baglantiCoz(govde.url);
    yok(c, LINK_YOK);
    return ek.erisimDene ? ek.erisimDene(c) : { erisim: "bilinmiyor" };
  }
  if (yontem === "POST" && p[0] === "marka" && !p[1]) {
    const v = temizle("marka", govde);
    yok(v.ad, "Marka adını yazın");
    const m = await depo.yaz("marka", { id: kimlik(), revizyonHakki: 2, ...v, ...v.teslimGunu ? { teslimBas: bugun } : {}, olusturma: simdi });
    await depo.yaz("baglanti", { id: kimlik(), marka: m.id, ad: v.kisi || "Onaylayan", rol: "onay", anahtar: kimlik(24), olusturma: simdi });
    return m;
  }
  if (yontem === "PUT" && p[0] === "marka" && p[1]) {
    const m = await markaDenetle(p[1]), v = temizle("marka", govde);
    yok(!("ad" in v) || v.ad, "Marka adını yazın");
    if (v.teslimGunu && !m.teslimGunu) v.teslimBas = bugun;
    return alanYaz("marka", m.id, null, v);
  }
  if (yontem === "DELETE" && p[0] === "marka" && p[1]) {
    const m = await markaDenetle(p[1]);
    yok(govde.onay === m.ad, "Silmek için marka adını yazın");
    await depo.markaSil(m.id);
    await depo.sil("marka", m.id);
    return { tamam: true };
  }
  if (yontem === "POST" && p[0] === "donem" && p[3] === "geriAc") {
    const [marka, ay] = [p[1], p[2]];
    await markaDenetle(marka);
    const d = await depo.al("donem", marka + ":" + ay), z = d?.sonKarar?.zaman;
    const l = (await depo.liste("icerik", { marka })).filter((i) => i.ay === ay && z && i.karar === z && ["onayli", "revizyon"].includes(i.durum));
    yok(l.length, "Geri açılacak paket yok.", 409);
    await depo.yazToplu([...l.map((i) => ["icerik", { ...i, durum: "onayda", isaret: i.guncel === z && !i.sonIsaret?.varsayilan ? { ...i.sonIsaret, guncel: simdi, ...i.sonIsaret?.tur === "onay" ? { acik: true } : {} } : { notlar: i.sonIsaret?.notlar || [] }, karar: null, guncel: simdi, rv: (i.rv || 0) + 1 }]), ...l.map((i) => ["olay", olay({ marka, icerik: i.id, tur: "durum", metin: "onayda" })])]);
    await donemYaz(marka, ay, { revizyon: Math.max(0, (d.revizyon || 0) - (d.sonKarar.rev ? 1 : 0)), sonKarar: null, ...d.turlar?.length ? { turlar: [...d.turlar.slice(0, -1), (({ karar, rev, ...x }) => x)(d.turlar.at(-1))] } : {} });
    return { sayi: l.length };
  }
  if (yontem === "POST" && p[0] === "marka" && p[2] === "gonder") {
    await markaDenetle(p[1]);
    const idler = new Set([].concat(govde.idler || []));
    const I = await depo.liste("icerik", { marka: p[1] }), sec = I.filter((i) => idler.has(i.id) && (i.durum === "taslak" || i.durum === "revizyon")), aylar = new Set(sec.map((i) => i.ay)), disarida = I.filter((i) => i.durum === "revizyon" && aylar.has(i.ay) && !idler.has(i.id)).length;
    yok(!disarida, `Revizyondaki ${disarida} içerik daha var. Revizyon tek paket olarak, hepsi birlikte gönderilir.`, 409);
    const l = sec.map((i) => ({ ...i, durum: "onayda", isaret: null, gonderim: simdi, guncel: simdi, rv: (i.rv || 0) + 1 }));
    const m = await depo.al("marka", p[1]);
    await depo.yazToplu([...l.flatMap((i) => [["icerik", i], ["olay", olay({ marka: p[1], icerik: i.id, tur: "gonderim", metin: "" })]])]);
    for (const ay of aylar) {
      const d = await depo.al("donem", p[1] + ":" + ay), son = d?.turlar?.at(-1), t = !son && teslimTarihi(m, ay, d);
      if (son && !son.karar && !I.some((i) => i.ay === ay && i.durum === "onayda")) {
        await donemYaz(p[1], ay, { turlar: [...d.turlar.slice(0, -1), { ...son, gonderim: simdi }], hatirlatma: null });
        continue;
      }
      if (son ? !son.karar : sec.some((i) => i.ay === ay && i.durum === "revizyon")) continue;
      await donemYaz(p[1], ay, { turlar: [...d?.turlar || [], { gonderim: simdi, ...t ? { teslim: t } : {} }], hatirlatma: null });
    }
    return { icerikler: l };
  }
  if (yontem === "POST" && p[0] === "marka" && p[2] === "diz") {
    await markaDenetle(p[1]);
    const S = [].concat(govde.satirlar || []).slice(0, 200), I = new Map((await depo.liste("icerik", { marka: p[1] })).map((i) => [i.id, i])), O = [];
    let sayi2 = 0, atlanan = 0;
    for (const x of S) {
      const i = I.get(x?.id), v = temizle("icerik", { tarih: x?.tarih, saat: x?.saat });
      if (!i || i.durum === "yayinda" || !v.tarih || i.tarih === v.tarih && (i.saat || null) === (v.saat || null)) continue;
      if ("eski" in x && (x.eski || null) !== (i.tarih || null)) {
        atlanan++;
        continue;
      }
      const acik = ["taslak", "onayda"].includes(i.durum);
      if (!await depo.yazKosullu("icerik", { ...i, tarih: v.tarih, saat: v.saat || null, ...acik ? { guncel: simdi } : {}, ...isareti(i) ? { isaret: { ...i.isaret, guncel: simdi } } : {}, rv: (i.rv || 0) + 1 }, i.rv)) {
        atlanan++;
        continue;
      }
      sayi2++;
      if (i.tarih !== v.tarih && ["onayda", "onayli"].includes(i.durum)) O.push(["olay", olay({ marka: p[1], icerik: i.id, tur: "tarih", metin: `${i.tarih || ""}>${v.tarih}` })]);
    }
    if (O.length) await depo.yazToplu(O);
    return { sayi: sayi2, atlanan };
  }
  if (yontem === "POST" && p[0] === "marka" && p[2] === "sorumlu") {
    await markaDenetle(p[1]);
    const { sorumlu } = temizle("icerik", { sorumlu: govde.sorumlu }), idler = [].concat(govde.idler || []).map(String).slice(0, 500);
    yok(sorumlu, "Sorumlunun adını yazın");
    return { sayi: await depo.sorumluYaz(p[1], idler, sorumlu) };
  }
  if (yontem === "POST" && p[0] === "marka" && p[2] === "toplu") {
    await markaDenetle(p[1]);
    const s = [], t = [];
    const satirlar = [].concat(govde.satirlar || []);
    yok(satirlar.length && satirlar.length <= 100, "Bir seferde 1 ile 100 arasında satır ekleyebilirsiniz");
    const hazir = satirlar.map((x, n) => ({ v: temizle("icerik", { ...x, ...x.tarih && !x.ay ? { ay: String(x.tarih).slice(0, 7) } : {}, sira: x.sira ?? n }), l: [].concat(x.linkler || []).slice(0, 20).map((x2, k) => linkCoz(x2, k)) }));
    for (const { v, l } of hazir) {
      yok(v.ay, "Ayı seçin");
      const i = { id: kimlik(), marka: p[1], tip: "post", ...v, durum: govde.yayinlandi === true ? "yayinda" : "taslak", olusturma: simdi, guncel: simdi };
      s.push(i);
      for (const k of l) t.push({ id: kimlik(), marka: p[1], ...k, icerik: i.id, surum: 1, olusturma: simdi });
    }
    await depo.yazToplu([...s.map((x) => ["icerik", x]), ...t.map((x) => ["teslim", x])]);
    return { icerikler: s, teslimler: t };
  }
  if (yontem === "POST" && p[0] === "icerik" && p[2] === "durum") {
    const i = await depo.al("icerik", p[1]);
    yok(i, ICERIK_YOK, 404);
    yok(DURUMLAR.includes(govde.durum), TAZELE);
    yok(govde.durum !== "onayli", "Müşterinin onayını “Kararı kaydet” ile, kimin verdiğini yazarak kaydedin");
    if (govde.durum === i.durum) return i;
    yok(!(i.durum === "revizyon" && govde.durum === "onayda"), "Revizyondaki içerik, ayın paketiyle birlikte gönderilir.", 409);
    yok(govde.rv === void 0 || (govde.rv || 0) === (i.rv || 0), "Bu içerik az önce değişti. Son hâlini görüp tekrar deneyin.", 409);
    const y = await icerikYaz(i, { ...i, durum: govde.durum, isaret: null, guncel: simdi, ...govde.durum === "onayda" ? { gonderim: simdi } : {} });
    await olayYaz({ marka: i.marka, icerik: i.id, tur: "durum", metin: govde.durum, ic: govde.durum === "taslak" });
    return y;
  }
  const tur = p[0];
  if (["icerik", "teslim", "etkinlik", "baglanti", "bulusma"].includes(tur)) {
    if (yontem === "POST" && !p[1]) {
      await markaDenetle(govde.marka);
      const v = temizle(tur, govde);
      let yeni = { id: kimlik(), marka: govde.marka, ...v, olusturma: simdi };
      if (tur === "icerik") {
        yok(v.ay, "Ayı seçin");
        yok(v.baslik, "Başlığı yazın");
        yeni = { tip: "post", ...yeni, durum: "taslak", guncel: simdi };
      }
      if (tur === "etkinlik") yok(v.ad && (v.tarih || v.belirsiz), "Adını ve tarihini yazın. Tarih belli değilse yaklaşık zamanı yazın.");
      if (tur === "bulusma") {
        yok(v.ad && v.tarih, "Adını ve tarihini yazın");
        yeni = { tur: "sunum", ...yeni };
      }
      if (tur === "baglanti") {
        yok(v.ad, "Kişinin adını yazın");
        yeni = { rol: "onay", ...yeni, anahtar: kimlik(24) };
      }
      if (tur === "teslim") {
        const L = [].concat(govde.linkler || []).slice(0, 20).map((u) => linkCoz(u));
        if (L.length) Object.assign(yeni, L[0]);
        yok(yeni.url, "Linki yapıştırın");
        if (v.icerik) {
          const i = await depo.al("icerik", v.icerik);
          yok(i && i.marka === govde.marka, ICERIK_YOK, 404);
          const T = await depo.liste("teslim", { marka: i.marka }), mevcut = guncelSurum(T, i.id);
          yeni.surum = govde.yeniSurum ? mevcut + 1 : Math.max(mevcut, 1);
          const bas2 = T.filter((x) => x.icerik === i.id && (x.surum || 1) === yeni.surum).length;
          const hepsi = (L.length ? L : [{ url: yeni.url }]).map((x, n) => ({ ...yeni, id: kimlik(), ...n ? { kapak: null, erisim: null, video: null } : {}, ...x, sira: bas2 + n }));
          await depo.yazToplu(hepsi.map((x) => ["teslim", x]));
          await icerikDegisti(depo, icerikYaz, olayYaz, i, simdi, govde.yeniSurum && mevcut ? `v${yeni.surum}` : null);
          return { teslimler: hepsi };
        }
        await depo.yaz("teslim", yeni);
        return { teslimler: [yeni] };
      }
      return depo.yaz(tur, yeni);
    }
    const e = p[1] && await depo.al(tur, p[1]);
    yok(e, "Kayıt bulunamadı; silinmiş olabilir. Sayfayı yenileyin.", 404);
    if (yontem === "POST" && tur === "teslim" && p[2] === "denetle") {
      const { erisim, onKapak, oran, cins, sure, kod, hiz } = ek.erisimDene ? await ek.erisimDene(baglantiCoz(e.url), e) : { erisim: "bilinmiyor" }, son = await depo.al(tur, e.id);
      yok(son, "Kayıt bulunamadı; silinmiş olabilir. Sayfayı yenileyin.", 404);
      if (son.url !== e.url) return son;
      return depo.yaz(tur, { ...son, erisim, ...onKapak ? { onKapak } : {}, ...oran ? { oran } : {}, ...cins ? { cins, sure, kod, hiz } : {}, ...erisim === "acik" ? { kirik: null } : {} });
    }
    if (yontem === "PUT") {
      const v = temizle(tur, govde);
      if (tur === "teslim") {
        delete v.icerik;
        delete v.surum;
        if ("url" in v) {
          yok(v.url, "Linki yapıştırın");
          v.kirik = null;
          if (v.url !== e.url) {
            Object.assign(v, { onKapak: null, oran: null, cins: null, sure: null, kod: null, hiz: null, olcum: null });
            if (!("video" in v)) v.video = null;
          }
        }
      }
      if (tur === "icerik") {
        yok(cakismaz(e, v), "Siz düzenlerken bu içerik değişti. Pencereyi kapatıp son hâlini açın; yazdıklarınızı önce kopyalayın.", 409);
        yok(!("baslik" in v) || v.baslik, "Başlığı yazın");
        yok(!("ay" in v) || v.ay, "Ayı seçin");
        const metinDegisti = ["metin", "metin2"].some((k) => k in v && (v[k] || "") !== (e[k] || ""));
        const gorunur = Object.keys(v).some((k) => !["icNot", "sorumlu", "sira", "no", "iz"].includes(k) && JSON.stringify(v[k] ?? null) !== JSON.stringify(e[k] ?? null));
        const y = { ...e, ...v, ...gorunur ? { guncel: simdi } : {}, ...metinDegisti && e.durum === "revizyon" ? { hazir: simdi } : {} };
        const kucuk = metinDegisti && govde.kucuk === true, donus = metinDegisti && e.durum === "onayli" && !kucuk;
        if (donus) Object.assign(y, await yenidenAc(depo, e, simdi));
        const son = await icerikYaz(e, y);
        if ("tarih" in v && v.tarih !== e.tarih && ["onayda", "onayli"].includes(e.durum)) await olayYaz({ marka: e.marka, icerik: e.id, tur: "tarih", metin: `${e.tarih || ""}>${v.tarih || ""}` });
        if (kucuk && e.durum === "onayli") await olayYaz({ marka: e.marka, icerik: e.id, tur: "duzeltme", metin: "" });
        if (donus) await olayYaz({ marka: e.marka, icerik: e.id, tur: "yenidenOnay", metin: "Onaydan sonra metin değişti" });
        return son;
      }
      if (tur === "teslim" && e.icerik && ["url", "kapak", "sira"].some((k) => k in v && (v[k] ?? null) !== (e[k] ?? null))) {
        const i = await depo.al("icerik", e.icerik);
        if (i) await icerikDegisti(depo, icerikYaz, olayYaz, i, simdi, null);
      }
      if (tur === "bulusma") return alanYaz(tur, e.id, null, v);
      return depo.yaz(tur, { ...e, ...v });
    }
    if (yontem === "POST" && tur === "baglanti" && p[2] === "yenile") return depo.yaz(tur, { ...e, anahtar: kimlik(24), takvim: null, rv: (e.rv || 0) + 1 });
    if (yontem === "DELETE") {
      if (tur === "icerik") {
        await depo.icerikSil(e.id);
        return { tamam: true };
      }
      await depo.sil(tur, e.id);
      if (tur === "teslim" && e.icerik) {
        const i = await depo.al("icerik", e.icerik);
        if (i) await icerikDegisti(depo, icerikYaz, olayYaz, i, simdi, null);
      }
      return { tamam: true };
    }
  }
  throw new Hata(404, "Aradığınız kayıt bulunamadı. Sayfayı yenileyin.");
}
async function yenidenAc(depo, i, simdi) {
  const rev = (await depo.liste("icerik", { marka: i.marka })).some((x) => x.ay === i.ay && x.durum === "revizyon");
  return rev ? { durum: "revizyon", hazir: simdi } : { durum: "onayda", gonderim: simdi, isaret: null };
}
async function icerikDegisti(depo, icerikYaz, olayYaz, i, simdi, surum) {
  const y = { ...i, guncel: simdi, ...i.durum === "revizyon" ? { hazir: simdi } : {}, ...i.durum === "onayli" ? await yenidenAc(depo, i, simdi) : {} };
  await icerikYaz(i, y);
  if (surum || y.durum !== i.durum) await olayYaz({ marka: i.marka, icerik: i.id, tur: surum ? "surum" : "yenidenOnay", metin: surum || "Onaydan sonra dosyalar değişti", ic: i.durum === "taslak" });
}

// src/depo.js
function d1Depo(db) {
  const coz3 = (r) => r ? JSON.parse(r.veri) : null;
  const ekle = (tur, veri) => db.prepare(`INSERT INTO kayit(tur,id,marka,veri,guncel) VALUES(?,?,?,?,?)
        ON CONFLICT(tur,id) DO UPDATE SET marka=excluded.marka, veri=excluded.veri, guncel=excluded.guncel`).bind(tur, veri.id, veri.marka || null, JSON.stringify(veri), (/* @__PURE__ */ new Date()).toISOString());
  return {
    async al(tur, id) {
      return coz3(await db.prepare("SELECT veri FROM kayit WHERE tur=? AND id=?").bind(tur, id).first());
    },
    async liste(tur, { marka } = {}) {
      const s = marka ? db.prepare("SELECT veri FROM kayit WHERE tur=? AND marka=?").bind(tur, marka) : db.prepare("SELECT veri FROM kayit WHERE tur=?").bind(tur);
      return (await s.all()).results.map(coz3);
    },
    async yaz(tur, veri) {
      await ekle(tur, veri).run();
      return veri;
    },
    // Hepsi yazılır ya da hiçbiri. Kayıtlar tek JSON değeriyle gider: yüzlerce kayıt da ücretsiz planın istek başına 50 sorgusuna sığar.
    async yazToplu(l) {
      const z = (/* @__PURE__ */ new Date()).toISOString(), P = [[]];
      let boy = 0;
      for (const [tur, veri] of l) {
        const r = [tur, veri.id, veri.marka || null, JSON.stringify(veri)];
        if (boy && boy + r[3].length > 4e5) {
          P.push([]);
          boy = 0;
        }
        P.at(-1).push(r);
        boy += r[3].length;
      }
      if (l.length) await db.batch(P.map((p) => db.prepare(`INSERT INTO kayit(tur,id,marka,veri,guncel)
        SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),json_extract(value,'$[3]'),? FROM json_each(?) WHERE true
        ON CONFLICT(tur,id) DO UPDATE SET marka=excluded.marka, veri=excluded.veri, guncel=excluded.guncel`).bind(z, JSON.stringify(p))));
    },
    // Arada başkası yazdıysa dokunmaz ve false döner.
    async yazKosullu(tur, veri, rv) {
      const y = await db.prepare("UPDATE kayit SET veri=?, guncel=? WHERE tur=? AND id=? AND COALESCE(json_extract(veri,'$.rv'),0)=?").bind(JSON.stringify(veri), (/* @__PURE__ */ new Date()).toISOString(), tur, veri.id, rv || 0).run();
      return y.meta.changes > 0;
    },
    // Kayıt yoksa ekler; arada başkası eklediyse dokunmaz ve false döner.
    async yazYeni(tur, veri) {
      const y = await db.prepare("INSERT INTO kayit(tur,id,marka,veri,guncel) VALUES(?,?,?,?,?) ON CONFLICT(tur,id) DO NOTHING").bind(tur, veri.id, veri.marka || null, JSON.stringify(veri), (/* @__PURE__ */ new Date()).toISOString()).run();
      return y.meta.changes > 0;
    },
    // Tek sorgu: yalnız sorumlusu boş olanlara, yalnız bu alan yazılır; o anda verilen onay ya da yazılan metin ezilmez.
    async sorumluYaz(marka, idler, ad) {
      const y = await db.prepare(`UPDATE kayit SET veri=json_set(veri,'$.sorumlu',?,'$.rv',COALESCE(json_extract(veri,'$.rv'),0)+1), guncel=?
        WHERE tur='icerik' AND marka=? AND id IN (SELECT value FROM json_each(?)) AND TRIM(COALESCE(json_extract(veri,'$.sorumlu'),''))=''`).bind(ad, (/* @__PURE__ */ new Date()).toISOString(), marka, JSON.stringify(idler)).run();
      return y.meta.changes;
    },
    // Yalnız giriş alanlarını günceller; kapatılmış bir link bu yoldan geri açılamaz.
    async girisYaz(id, anahtar3, zaman, gun) {
      await db.prepare("UPDATE kayit SET veri=json_set(veri,'$.sonGiris',?,'$.gun',?) WHERE tur='baglanti' AND id=? AND json_extract(veri,'$.anahtar')=?").bind(zaman, gun, id, anahtar3).run();
    },
    async icerikSil(id) {
      await db.batch([db.prepare("DELETE FROM kayit WHERE tur IN ('teslim','olay') AND json_extract(veri,'$.icerik')=?").bind(id), db.prepare("DELETE FROM kayit WHERE tur='icerik' AND id=?").bind(id)]);
    },
    async sil(tur, id) {
      await db.prepare("DELETE FROM kayit WHERE tur=? AND id=?").bind(tur, id).run();
    },
    async markaSil(marka) {
      await db.prepare("DELETE FROM kayit WHERE marka=?").bind(marka).run();
      await db.prepare("DELETE FROM gorsel WHERE marka=?").bind(marka).run().catch(() => {
      });
    }
  };
}

// src/rapor/sema.js
var HESAP = {
  erisim: { ad: "Erişim", ipucu: "Ay içinde sizi gören hesap sayısı", tekil: true },
  goruntulenme: { ad: "Görüntülenme", ipucu: "İçeriklerin toplam görülme sayısı" },
  etkilesim: { ad: "Etkileşim", ipucu: "Beğeni, yorum, kaydetme ve paylaşım toplamı" },
  etkilesen: { ad: "Etkileşen hesap", ipucu: "İçeriklerinizle etkileşen hesap sayısı", tekil: true },
  begeni: { ad: "Beğeni" },
  yorum: { ad: "Yorum" },
  kaydetme: { ad: "Kaydetme" },
  paylasim: { ad: "Paylaşım" },
  linkTik: { ad: "Profil linkine tıklama", ipucu: "Adres, arama, e-posta ve mesaj düğmeleri" },
  profil: { ad: "Profil ziyareti" },
  yeniTakip: { ad: "Yeni takip" },
  birakan: { ad: "Takibi bırakan" },
  takipci: { ad: "Takipçi", ipucu: "Ay sonundaki sayı", stok: true },
  disErisim: { ad: "Takip etmeyenlerden erişim", tekil: true },
  disGor: { ad: "Takip etmeyenlerden görüntülenme" },
  gorGonderi: { ad: "Gönderilerden görüntülenme" },
  gorReel: { ad: "Reels görüntülenmesi" },
  gorHikaye: { ad: "Hikâye görüntülenmesi" },
  gorReklam: { ad: "Reklam görüntülenmesi" }
};
var REKLAM = {
  mesaj: { ad: "Mesaj", soz: "mesaj", birim: "mesaj başına" },
  takip: { ad: "Yeni takipçi", soz: "yeni takipçi", birim: "takipçi başına" },
  profil: { ad: "Profil ziyareti", soz: "profil ziyareti", birim: "ziyaret başına" },
  tik: { ad: "Link tıklaması", soz: "link tıklaması", birim: "tıklama başına" },
  erisim: { ad: "Erişim", soz: "hesaba ulaştı", birim: "bin hesap başına", bin: 1 },
  goruntulenme: { ad: "Görüntülenme", soz: "görüntülenme", birim: "bin görüntülenme başına", bin: 1 }
};
var EKSIK_AY = "Ayın ilk günleri eksik";
var PARA = { USD: "Dolar", TRY: "Türk lirası", EUR: "Euro" };
var ICERIK = { erisim: "Erişim", goruntulenme: "Görüntülenme", etkilesim: "Etkileşim", begeni: "Beğeni", yorum: "Yorum", kaydetme: "Kaydetme", paylasim: "Paylaşım", izlemeOrt: "Ortalama izleme (sn)" };
var TURLER = ["post", "carousel", "reel", "story"];
var AY = /^\d{4}-(0[1-9]|1[0-2])$/;
var ayEkle2 = (ay, n) => {
  const [y, a] = ay.split("-").map(Number);
  return new Date(Date.UTC(y, a - 1 + n, 1)).toISOString().slice(0, 7);
};
var aySonu = (ay) => new Date(Date.parse(ayEkle2(ay, 1) + "-01T00:00:00Z") - 864e5).toISOString().slice(0, 10);
var gunSayisi = (ay) => +aySonu(ay).slice(8);
var aySiniri = (ay) => [ay, ayEkle2(ay, 1)].map((a) => Date.parse(a + "-01T00:00:00+03:00") / 1e3);
var istanbul = (an) => {
  const d = new Date(new Date(an).getTime() + 3 * 36e5).toISOString();
  return { tarih: d.slice(0, 10), saat: d.slice(11, 16), ay: d.slice(0, 7) };
};
var kesinlesir = (ay) => aySiniri(ay)[1] * 1e3 + 48 * 36e5;
var cekimKesin = (c, ay) => !!c?.bitti && Date.parse(c.basla) >= kesinlesir(ay);
var DONEM = ["erisim", "goruntulenme", "etkilesim", "etkilesen", "begeni", "yorum", "kaydetme", "paylasim", "linkTik", "disErisim", "profil", "disGor", "gorGonderi", "gorReel", "gorHikaye", "gorReklam"];
var yarimMi = (v, ay = v?.ay) => !!v && (v.cekim?.basla && Date.parse(v.cekim.basla) < aySiniri(ay)[1] * 1e3 && Object.keys(v.hesap).every((k) => k === "takipci" || v.hesap[k].k === "meta") || DONEM.some((k) => v.hesap[k]?.k === "meta" && Date.parse(v.hesap[k].z) < aySiniri(ay)[1] * 1e3));
var yarimiAt = (v) => yarimMi(v) ? { ...v, yarim: true, hesap: Object.fromEntries(Object.entries(v.hesap).filter(([k, x]) => !DONEM.includes(k) || x.k !== "meta" || Date.parse(x.z) >= aySiniri(v.ay)[1] * 1e3)) } : v;
var igKodu = (u) => (String(u || "").match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/([\w-]+)/i) || [])[1] || null;
var sayiMi = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
function hesapTemizle(h, k, z) {
  const c = {};
  for (const ad of Object.keys(HESAP)) {
    const v = h?.[ad];
    if (v == null || v === "") continue;
    const d = typeof v === "object" ? v.d : Number(v);
    if (sayiMi(d)) c[ad] = { d, k, z, ...v.not ? { not: String(v.not).slice(0, 120) } : {} };
  }
  return c;
}
var gunMu = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t || "") && !isNaN(Date.parse(t));
var olculer2 = (m) => Object.fromEntries(Object.keys(REKLAM).filter((k) => sayiMi(m?.[k])).map((k) => [k, m[k]]));
function reklamTemizle(r) {
  if (!gunMu(r?.bas) || !sayiMi(r.harcama) || !r.harcama) return null;
  const okumalar = (Array.isArray(r.okumalar) ? r.okumalar : []).filter((o) => gunMu(o?.tarih)).map((o) => ({ tarih: o.tarih, m: olculer2(o.m) })).sort((a, b) => a.tarih.localeCompare(b.tarih)).slice(-31);
  return { id: String(r.id).slice(0, 40), ad: String(r.ad || "Reklam").trim().slice(0, 80), bas: r.bas, bit: gunMu(r.bit) && r.bit >= r.bas ? r.bit : null, para: PARA[r.para] ? r.para : "USD", harcama: r.harcama, ...sayiMi(r.butce) && r.butce ? { butce: r.butce } : {}, ...r.icerik ? { icerik: String(r.icerik).slice(0, 80) } : {}, m: olculer2(r.m), okumalar, ...r.k === "meta" ? { k: "meta" } : {} };
}
var guvenli = (u) => {
  try {
    const x = new URL(u);
    return /^https?:$/.test(x.protocol) ? x.href : null;
  } catch {
    return null;
  }
};
function icerikTemizle(i, k, z) {
  const m = {};
  for (const ad of Object.keys(ICERIK)) {
    const v = i?.m?.[ad];
    if (sayiMi(v)) m[ad] = [v, k];
  }
  const tarih = /^\d{4}-\d{2}-\d{2}$/.test(i?.tarih || "") && !isNaN(Date.parse(i.tarih)) ? i.tarih : null;
  if (!tarih) return null;
  const url = guvenli(i.url);
  return { id: String(i.id || igKodu(url) || `${tarih}-${i.saat || ""}-${String(i.metin || "").slice(0, 24)}`).slice(0, 80), url, tarih, saat: /^\d{2}:\d{2}$/.test(i.saat || "") ? i.saat : null, tip: TURLER.includes(i.tip) ? i.tip : "post", metin: String(i.metin || "").slice(0, 400), ...guvenli(i.gorsel) ? { gorsel: i.gorsel } : {}, z, m };
}
function birlestirVeri(eski, { hesap = {}, icerikler = [], ...ek }) {
  const v = { ...eski, ...ek, hesap: { ...eski.hesap }, icerikler: [...eski.icerikler || []] };
  for (const [ad, y] of Object.entries(hesap)) if (y.k === "elle" || v.hesap[ad]?.k !== "elle") v.hesap[ad] = y;
  for (const y of icerikler) {
    const kod = igKodu(y.url), n = v.icerikler.findIndex((e2) => e2.id === y.id || kod && igKodu(e2.url) === kod);
    if (n < 0) {
      v.icerikler.push(y);
      continue;
    }
    const e = v.icerikler[n], dolu2 = Object.fromEntries(Object.entries(y).filter(([, x]) => x != null && x !== ""));
    v.icerikler[n] = { ...e, ...dolu2, id: e.id, m: { ...e.m, ...y.m } };
  }
  v.icerikler.sort((a, b) => (a.tarih + (a.saat || "")).localeCompare(b.tarih + (b.saat || "")));
  return v;
}

// src/rapor/analiz.js
var AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
var DA = ["Ocakta", "Şubatta", "Martta", "Nisanda", "Mayısta", "Haziranda", "Temmuzda", "Ağustosta", "Eylülde", "Ekimde", "Kasımda", "Aralıkta"];
var YA = ["ocağa", "şubata", "marta", "nisana", "mayısa", "hazirana", "temmuza", "ağustosa", "eylüle", "ekime", "kasıma", "aralığa"];
var LA = ["ocakla", "şubatla", "martla", "nisanla", "mayısla", "haziranla", "temmuzla", "ağustosla", "eylülle", "ekimle", "kasımla", "aralıkla"];
var no = (ay) => +ay.slice(5) - 1;
var BICIM = { post: "Tekli gönderi", carousel: "Kaydırmalı gönderi", reel: "Reels", story: "Hikâye" };
var COK = { post: "tekli gönderiler", carousel: "kaydırmalı gönderiler", reel: "reels videoları", story: "hikâyeler" };
var TUR2 = (t) => BICIM[t].toLocaleLowerCase("tr");
var IN = { post: ["tekli gönderilerin", "tekli gönderilerden"], carousel: ["kaydırmalı gönderilerin", "kaydırmalı gönderilerden"], reel: ["reels videolarının", "reels videolarından"], story: ["hikâyelerin", "hikâyelerden"] };
var YI = { erisim: "erişimi", goruntulenme: "görüntülenmeyi", etkilesim: "etkileşimi", begeni: "beğeniyi" };
var SI = { erisim: "erişimi", goruntulenme: "görüntülenmesi", etkilesim: "etkileşimi", begeni: "beğenisi" };
var SEHIR = Object.fromEntries("İstanbul İzmir Muğla Aydın Eskişehir Diyarbakır Balıkesir Tekirdağ Çanakkale Şanlıurfa Kütahya Elazığ Çorum Iğdır Nevşehir Niğde Kırklareli Muş Ağrı Uşak".split(" ").map((x) => [x.normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i"), x]));
var EN = { erisim: "en çok kişiye ulaşan", goruntulenme: "en çok görüntülenen", etkilesim: "en çok etkileşim alan", begeni: "en çok beğenilen" };
var SOZ = { erisim: "hesaba ulaştık", goruntulenme: "kez görüntülendi", etkilesim: "etkileşim", kayit: "kez kaydedildi ya da paylaşıldı", takipci: "takipçi", medErisim: "hesap, tipik içerik", begeni: "beğeni", profil: "profil ziyareti" };
var para = (n, p = "USD") => n.toLocaleString("tr-TR", { style: "currency", currency: p, minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
var bas = (s) => s.charAt(0).toLocaleUpperCase("tr") + s.slice(1);
var sayi = (n) => Math.round(n).toLocaleString("tr-TR");
var yuzde = (o) => "%" + (Math.abs(o) < 0.1 && o !== 0 ? (o * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 }) : sayi(o * 100));
var yuzdesi = (o) => {
  const y = yuzde(o), n = y.match(/(\d)(0?)$/), on = n[2] && n[1] !== "0";
  return y + "’" + (/^%100$/.test(y) ? "ü" : on ? { 1: "u", 2: "si", 3: "u", 4: "ı", 5: "si", 6: "ı", 7: "i", 8: "i", 9: "ı" }[n[1]] : { 0: "ı", 1: "i", 2: "si", 3: "ü", 4: "ü", 5: "i", 6: "sı", 7: "si", 8: "i", 9: "u" }[y.at(-1)]);
};
var yuzdesine = (o) => {
  const y = yuzdesi(o);
  return y + (/[ıu]$/.test(y) ? "na" : "ne");
};
var vele = (l) => l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} ve ${l.at(-1)}`;
function medyan(l) {
  const d = l.filter((x) => x != null).sort((a, b) => a - b), n = d.length;
  return n ? (d[n - 1 >> 1] + d[n >> 1]) / 2 : null;
}
var degisim = (yeni, eski) => yeni == null || !eski ? null : (yeni - eski) / eski;
var TOPLANIR = ["begeni", "yorum", "kaydetme", "paylasim", "etkilesim", "goruntulenme"];
var al = (i, ad) => i.m?.[ad]?.[0] ?? null;
var akis = (v) => (v?.icerikler || []).filter((i) => i.tip !== "story");
function ucAyOrt(V, ay, ad, v) {
  const l = [1, 2, 3].map((n) => hesapDegeri(V(ayEkle2(ay, -n)), ad));
  if (!v || l.some((x) => !x || kiyas(v, x, ad).neden)) return null;
  return l.reduce((a, x) => a + x.d, 0) / 3;
}
var kpOran = (i) => {
  const e = al(i, "erisim"), k = al(i, "kaydetme"), p = al(i, "paylasim");
  return e && k != null && p != null ? (k + p) / e : null;
};
function hesapDegeri(v, ad) {
  if (!v) return null;
  if (ad === "medErisim") {
    const l2 = akis(v).map((i) => al(i, "erisim")).filter((x) => x != null);
    return l2.length >= 3 ? { d: medyan(l2), k: "icerik", n: l2.length } : null;
  }
  if (v.hesap?.[ad]) return v.hesap[ad];
  if (!TOPLANIR.includes(ad) || v.yarim) return null;
  const I = akis(v), l = I.map((i) => al(i, ad));
  return I.length && l.every((x) => x != null) ? { d: l.reduce((a, b) => a + b, 0), k: "icerik", n: I.length } : null;
}
var GELDI = { meta: "Instagram’dan", csv: "CSV dosyasından", elle: "elle girişten" };
var MOTOR = 3;
var YENI_SAYIM = "2026-12-14";
function kiyas(a, b, ad) {
  if (!a || !b) return { o: null };
  if ([a, b].some((x) => x.not?.startsWith(EKSIK_AY))) return { o: null, neden: "Bir ayın ilk günleri eksik" };
  if (a.k === "icerik" !== (b.k === "icerik")) return { o: null, neden: "İki ay farklı yoldan ölçüldü" };
  if (ad === "etkilesim" && a.k === "meta" && b.k === "meta" && a.z >= YENI_SAYIM !== b.z >= YENI_SAYIM) return { o: null, neden: "Meta sayım yöntemini değiştirdi" };
  return { o: degisim(a.d, b.d) };
}
var sadelestir = (s) => String(s || "").toLocaleLowerCase("tr").replace(/https?:\S+|[#@]\S+/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
var kelime = (s) => new Set(sadelestir(s).split(" ").filter((x) => x.length > 2));
function eslestir(medya, icerikler) {
  const bos = new Set(icerikler), E = /* @__PURE__ */ new Map(), yaz2 = (m, i) => {
    E.set(m.id, i);
    bos.delete(i);
  };
  for (const m of medya) {
    const k = igKodu(m.url), i = k && icerikler.find((x) => igKodu(x.yayinUrl) === k);
    if (i && bos.has(i)) yaz2(m, i);
  }
  const fark2 = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5, aday = [];
  for (const m of medya) if (!E.has(m.id)) for (const i of bos) {
    if (!i.tarih || fark2(m.tarih, i.tarih) > 4 || igKodu(i.yayinUrl)) continue;
    const a = kelime(m.metin), p = (b) => {
      const k = kelime(b);
      return k.size ? [...k].filter((x) => a.has(x)).length / k.size : 0;
    }, puan = Math.max(p(i.baslik), p(String(i.metin || "").slice(0, 200)));
    if (puan >= 0.6) aday.push([puan - fark2(m.tarih, i.tarih) / 100, m, i]);
  }
  for (const [, m, i] of aday.sort((a, b) => b[0] - a[0])) if (!E.has(m.id) && bos.has(i)) yaz2(m, i);
  for (const m of medya) if (!E.has(m.id)) {
    const l = [...bos].filter((i) => i.tarih === m.tarih && i.tip === m.tip && !igKodu(i.yayinUrl)), k = medya.filter((x) => !E.has(x.id) && x.tarih === m.tarih && x.tip === m.tip);
    if (l.length === 1 && k.length === 1) yaz2(m, l[0]);
  }
  return E;
}
var VARSAYILAN = ["erisim", "goruntulenme", "etkilesim", "takipci", "medErisim", "kaydetme", "paylasim", "begeni", "yorum"];
var metrikAdi = (ad) => ad === "medErisim" ? "İçerik başına erişim" : HESAP[ad]?.ad || ad;
var grupla = (l, f) => {
  const g = /* @__PURE__ */ new Map();
  for (const x of l) {
    const k = f(x);
    if (k != null) g.set(k, [...g.get(k) || [], x]);
  }
  return g;
};
function raporHazirla({ marka, ay, veri, gecmis = [], icerikler = [], teslimler = [], etkinlikler = [], donemler = [], oncekiRapor = null, simdi }) {
  const ayar = marka.raporAyar || {}, suruyor = istanbul(simdi).ay <= ay, yarim = !suruyor && yarimMi(veri, ay), kismi = suruyor || yarim, A = new Map(gecmis.map((v) => [v.ay, yarimiAt(v)]));
  A.set(ay, veri);
  const V = (a) => A.get(a), onceki = V(ayEkle2(ay, -1)), gecenYil = V(ayEkle2(ay, -12)), uyarilar = [], S = [];
  const c = (id, metin, dayanak = "") => ({ id, metin, dayanak });
  const hub = icerikler.filter((i) => i.ay === ay && i.durum !== "taslak"), E = eslestir(akis(veri), icerikler.filter((i) => i.tip !== "story" && i.durum === "yayinda"));
  const M = akis(veri).map((i) => ({ ...i, hub: E.get(i.id), kp: kpOran(i) })), kes = (s) => String(s || "").split("\n")[0].trim().replace(/^(.{44}\S*)\s.*$/, "$1…"), baslik = (i) => kes(i.hub?.baslik) || kes(i.metin) || BICIM[i.tip];
  const olcu = [ayar.hedef, "erisim", "goruntulenme", "etkilesim", "begeni"].find((k) => k && k in ICERIK && M.filter((i) => al(i, k) != null).length >= Math.min(3, M.length || 1)) || "erisim", olcuAd = ICERIK[olcu].toLocaleLowerCase("tr");
  const deger = (i) => al(i, olcu), olculen = M.filter((i) => deger(i) != null), med = medyan(olculen.map(deger));
  S.push({ id: "kapak", marka: marka.ad, ay, hesap: marka.hesap || null, kismi });
  const rk = hesapDegeri(veri, "gorReklam")?.d, rt = hesapDegeri(veri, "goruntulenme")?.d, reklamPay = rk && rt && rk <= rt ? rk / rt : 0, reklamSozu = reklamPay ? `Görüntülenmelerin ${yuzdesi(reklamPay)} reklamdan.` : "";
  if (reklamPay >= 0.05 && !veri.reklamlar?.length) uyarilar.push(`${reklamSozu} Harcamayı ve sonucu “Reklam” bölümünden ekleyin ya da Instagram’ı yeniden bağlarken reklam hesabını da seçin.`);
  const secili = [.../* @__PURE__ */ new Set([...ayar.one || [], ...VARSAYILAN])].map((ad) => ({ ad, v: hesapDegeri(veri, ad) })).filter((x) => x.v).slice(0, 4);
  const sayilar = secili.map(({ ad, v }) => {
    const o = hesapDegeri(onceki, ad), k = kismi ? { o: null } : kiyas(v, o, ad);
    if (o && v.k !== o.k && k.o != null) uyarilar.push(`${metrikAdi(ad)} bu ay ${GELDI[v.k]}, geçen ay ${GELDI[o.k]} alındı. İkisi aynı şeyi sayıyorsa kıyas geçerlidir.`);
    return { ad, etiket: metrikAdi(ad), d: v.d, k: v.k, z: v.z || null, onceki: kismi ? null : o?.d ?? null, degisim: k.o, ort3: kismi ? null : ucAyOrt(V, ay, ad, v), not: k.neden || v.not || (v.k === "icerik" ? ad === "medErisim" ? `${v.n} içerik üzerinden` : `${v.n} içeriğin toplamı` : null) };
  });
  let one = null;
  const ozet = [], ana = [ayar.hedef, "erisim", "goruntulenme", "etkilesim", "medErisim"].filter(Boolean).map((ad) => ({ ad, v: hesapDegeri(veri, ad) })).find((x) => x.v) || secili.find((x) => x.ad !== "takipci") || secili[0];
  if (ana) {
    const { ad, v } = ana, a = metrikAdi(ad).toLocaleLowerCase("tr"), o = hesapDegeri(onceki, ad), k = kiyas(v, o, ad);
    const D = `${metrikAdi(ad)}: ${sayi(v.d)}${o ? `; önceki ay ${sayi(o.d)}` : ""}`;
    const ilkAy = !onceki && !gecmis.some((x) => x.ay < ay);
    let n = 0, ust = true;
    for (let i = 1; i < 12; i++) {
      const x = hesapDegeri(V(ayEkle2(ay, -i)), ad);
      if (!x || kiyas(v, x, ad).neden) break;
      n++;
      if (x.d >= v.d) {
        ust = false;
        break;
      }
    }
    if (yarim) ozet.push(c("ozet.ana", `${AYLAR[no(ay)]} verisi henüz tamamlanmadı: ${a} okunabilen günlerde ${sayi(v.d)}.`, `${istanbul(v.z || simdi).tarih.split("-").reverse().join(".")} tarihine kadar okundu. Eksik ay önceki ayla kıyaslanmaz.`));
    else if (kismi) ozet.push(c("ozet.ana", `${AYLAR[no(ay)]} sürüyor: ${a} şimdiye kadar ${sayi(v.d)}.`, `${istanbul(simdi).tarih.split("-").reverse().join(".")} itibarıyla. Ay bitmeden önceki ayla kıyaslanmaz.`));
    else if (k.o == null) ozet.push(c("ozet.ana", ilkAy ? `Bu ilk raporumuz: ${DA[no(ay)].toLocaleLowerCase("tr")} ${a} ${sayi(v.d)}.` : `${DA[no(ay)]} ${a} ${sayi(v.d)} oldu.`, k.neden ? `${D}. ${k.neden}, bu yüzden oran verilmedi.` : ilkAy ? "Kıyas gelecek ay bu sayılarla başlar." : o ? D : "Önceki ayın verisi yok; kıyas yapılmadı."));
    else {
      const soz = (x, tam) => `${metrikAdi(x.ad).toLocaleLowerCase("tr")} ${tam ? YA[no(ayEkle2(ay, -1))] + " göre " : ""}${yuzde(Math.abs(x.o))} ${x.o > 0 ? "arttı" : "azaldı"}`, sabit = (x) => Math.abs(x.o) < 0.03;
      const ben = { ad, o: k.o, v, e: o }, L = ["erisim", "goruntulenme", "etkilesim"].filter((x) => x !== ad).map((x) => {
        const y = hesapDegeri(veri, x), e = hesapDegeri(onceki, x);
        return { ad: x, v: y, e, o: kiyas(y, e, x).o };
      }).filter((x) => x.o != null && x.e.d >= 30).sort((x, y) => Math.abs(y.o) - Math.abs(x.o));
      const bas1 = L[0] && Math.abs(k.o) < 0.1 && Math.abs(L[0].o) >= 0.1 && Math.abs(L[0].o) >= Math.abs(k.o) * 2 ? L[0] : ben, ters = L.find((x) => x !== bas1 && (bas1.o > 0 ? x.o <= -0.03 : x.o >= 0.1)), iki = bas1 === ben ? sabit(ben) ? null : ters : ben;
      one = bas1.ad;
      const D2 = [bas1, iki].filter(Boolean).map((x) => `${metrikAdi(x.ad)}: ${sayi(x.v.d)}; önceki ay ${sayi(x.e.d)}`).join(". ");
      const metin = bas1 === ben && sabit(ben) ? `${DA[no(ay)]} ${a} ${LA[no(ayEkle2(ay, -1))]} aynı seviyede kaldı: ${sayi(v.d)}` : `${DA[no(ay)]} ${soz(bas1, true)}${bas1 === ben && k.o > 0 && ust && n >= 3 ? ` ve son ${n + 1} ayın en yüksek değerine ulaştı` : ""}${iki ? "; " + (sabit(iki) ? `${metrikAdi(iki.ad).toLocaleLowerCase("tr")} aynı seviyede kaldı` : soz(iki)) : ""}`;
      ozet.push(c("ozet.ana", metin + ".", D2));
    }
    const hd = Number(ayar.hedefSayi);
    if (ad === ayar.hedef && hd > 0 && !kismi) ozet.push(c("ozet.hedef", v.d >= hd ? `Aylık ${a} hedefine ulaşıldı.` : `Aylık ${a} hedefinin ${yuzdesine(Math.min(0.99, v.d / hd))} ulaşıldı.`, `Hedef ${sayi(hd)}, gerçekleşen ${sayi(v.d)}`));
    const o3 = kismi || k.o == null ? null : ucAyOrt(V, ay, ad, v), f3 = degisim(v.d, o3);
    if (f3 != null) ozet.push(c("ozet.ort", `${metrikAdi(ad)} önceki üç ayın ortalaması${Math.abs(f3) < 0.03 ? "yla aynı seviyede" : `ndan ${yuzde(Math.abs(f3))} ${f3 > 0 ? "yüksek" : "düşük"}`}.`, `Ortalama ${sayi(o3)}, bu ay ${sayi(v.d)}`));
    const me = hesapDegeri(veri, "medErisim"), me0 = hesapDegeri(onceki, "medErisim"), mk = kismi ? null : kiyas(me, me0, "medErisim").o, gA = ayEkle2(ay, -1);
    if (mk != null && !secili.some((x) => x.ad === "medErisim")) ozet.push(c("ozet.icerik", Math.abs(mk) < 0.03 ? `Tipik bir içeriğin erişimi ${LA[no(gA)]} aynı seviyede.` : `Tipik bir içeriğin erişimi ${YA[no(gA)]} göre ${yuzde(Math.abs(mk))} ${mk > 0 ? "arttı" : "azaldı"}.`, `Bu ay ${sayi(me.d)} (${me.n} içerik), ${DA[no(gA)].toLocaleLowerCase("tr")} ${sayi(me0.d)} (${me0.n} içerik)`));
    const gy = hesapDegeri(gecenYil, ad), kg = kiyas(v, gy, ad);
    if (!kismi && kg.o != null) ozet.push(c("ozet.yil", Math.abs(kg.o) < 0.03 ? `${metrikAdi(ad)} geçen yılın aynı ayıyla aynı seviyede.` : `Geçen yılın aynı ayına göre ${a} ${yuzde(Math.abs(kg.o))} ${kg.o > 0 ? "daha yüksek" : "daha düşük"}.`, `${AYLAR[no(ay)]} ${ay.slice(0, 4) - 1}: ${sayi(gy.d)}`));
  }
  const T = hesapDegeri(veri, "takipci"), T0 = hesapDegeri(onceki, "takipci");
  if (T && T0 && !kismi) {
    const f = T.d - T0.d;
    ozet.push(c("ozet.takipci", f === 0 ? "Takipçi sayısı değişmedi." : `Takipçi sayısı ${sayi(Math.abs(f))} kişi ${f > 0 ? "arttı" : "azaldı"}.`, `${sayi(T0.d)} → ${sayi(T.d)}`));
  }
  const dis = hesapDegeri(veri, "disErisim"), er = hesapDegeri(veri, "erisim");
  const etk = hesapDegeri(veri, "etkilesen");
  if (etk && er?.d && etk.d <= er.d) ozet.push(c("ozet.etkilesen", `Erişilen hesapların ${yuzdesi(etk.d / er.d)} bir içerikle etkileşime geçti.`, `${sayi(etk.d)} / ${sayi(er.d)} hesap`));
  if (dis && er?.d && dis.d <= er.d) ozet.push(c("ozet.dis", `Erişilen hesapların ${yuzdesi(dis.d / er.d)} sizi takip etmiyor.`, `${sayi(dis.d)} / ${sayi(er.d)} hesap`));
  const topKayit = (v) => {
    const k = hesapDegeri(v, "kaydetme"), p = hesapDegeri(v, "paylasim");
    return k && p ? { d: k.d + p.d, k: k.k === p.k ? k.k : "karisik", z: k.z, ...k.not || p.not ? { not: k.not || p.not } : {} } : null;
  };
  const degerli = [ana?.ad !== "takipci" && ana?.ad, "kayit", "takipci", "erisim", "goruntulenme", "etkilesim", "profil"].filter((x, n, l) => x && l.indexOf(x) === n).map((ad) => {
    const v = ad === "kayit" ? topKayit(veri) : hesapDegeri(veri, ad), e = ad === "kayit" ? topKayit(onceki) : hesapDegeri(onceki, ad);
    if (!v || ad === "kayit" && !v.d) return null;
    return { ad, soz: SOZ[ad], d: v.d, ...kismi || !e ? {} : ad === "takipci" ? { fark: v.d - e.d } : ((k) => k.neden || v.k === "karisik" || v.k !== e.k ? {} : { o: k.o, once: e.d })(kiyas(v, e, ad)), ...v.not ? { not: v.not } : {} };
  }).filter(Boolean).slice(0, 3);
  if (ozet[0]?.id === "ozet.ana" && !kismi && degerli.length) {
    const AD2 = { ...Object.fromEntries(["erisim", "goruntulenme", "etkilesim"].map((k) => [k, metrikAdi(k)])), kayit: "Kaydetme ve paylaşma" }, D = degerli.filter((x) => x.o != null && AD2[x.ad] && x.once >= 30), b = D.find((x) => x.ad === ana.ad), en = [...D].sort((x, y) => Math.abs(y.o) - Math.abs(x.o))[0], x1 = b && (Math.abs(b.o) >= 0.1 || en === b || Math.abs(en.o) < 0.1 || Math.abs(en.o) < Math.abs(b.o) * 2) ? b : en;
    const soz = (x, k) => `${k ? AD2[x.ad].toLocaleLowerCase("tr") : AD2[x.ad]} ${Math.abs(x.o) < 0.03 ? "aynı seviyede" : `${yuzde(Math.abs(x.o))} ${x.o > 0 ? "arttı" : "azaldı"}`}`, ters = x1 && D.find((x) => x !== x1 && (x1.o > 0 ? x.o <= -0.03 : x.o >= 0.1)), rekor = x1 === b && b?.o > 0 && ozet[0].metin.match(/son (\d+) ayın en yüksek/);
    ozet[0].oz = !x1 ? !onceki && !gecmis.some((x) => x.ay < ay) ? "İlk raporumuz." : `${reklamPay >= 0.5 && degerli[0].ad === "erisim" ? "Reklamla birlikte " : ""}${sayi(degerli[0].d)} ${SOZ[degerli[0].ad]}.` : ters ? `${soz(x1)}, ${soz(ters, 1)}.` : rekor ? `Son ${rekor[1]} ayın en yüksek ${SI[b.ad]}.` : `${soz(x1)}.`;
  }
  const kaydi = ((ay2) => {
    const L = [];
    if (ana) {
      for (let i = 11; i >= 0; i--) {
        const v = hesapDegeri(V(ayEkle2(ay2, -i)), ana.ad);
        L.push({ ay: ayEkle2(ay2, -i), d: v?.d ?? null, kismi: i === 0 && kismi });
      }
      while (L.length && L[0].d == null) L.shift();
    }
    return L;
  })(ay);
  if (sayilar.length) S.push({ id: "ozet", y: 2, uc: degerli, ...kaydi.filter((x) => x.d != null).length >= 3 ? { egri: { ad: ana.ad, etiket: metrikAdi(ana.ad), cizgi: ana.ad === "takipci", noktalar: kaydi } } : {}, one: sayilar.some((x) => x.ad === one) ? one : sayilar[0].ad, cumleler: ozet, sayilar, not: reklamPay >= 0.05 ? `Toplamlar reklamı da içerir. ${reklamSozu}` : ayar.reklam === "var" || veri.reklamlar?.length ? "Toplamlar reklamla gelenleri de içerebilir." : null });
  const hd2 = (ad) => hesapDegeri(veri, ad)?.d ?? null, pr = hd2("profil"), lt = hd2("linkTik"), es = hd2("etkilesen"), gr = hd2("goruntulenme");
  if (er?.d && (pr || es)) {
    const adim = (ad, soz) => {
      const v = hesapDegeri(veri, ad), e = hesapDegeri(onceki, ad), e0 = hesapDegeri(onceki, "erisim");
      if (!v || v.d > er.d) return null;
      const eo = e && e0?.d && !kismi && !kiyas(v, e, ad).neden ? e.d / e0.d : null;
      return { ad, soz, d: v.d, oran: v.d / er.d, ...eo != null && ad !== "erisim" ? { once: eo } : {} };
    };
    const L = [adim("erisim", "hesap içerikleri gördü"), !pr && adim("etkilesen", "hesap etkileşime geçti"), adim("profil", "kez profile bakıldı"), adim("linkTik", "kez linke tıklandı")].filter(Boolean), yuz = (x) => (x * 100).toLocaleString("tr-TR", { maximumFractionDigits: x < 0.01 ? 1 : 0 });
    if (L.length >= 2) S.push({ id: "yol", y: 2, adimlar: L, ...gr ? { siklik: gr / er.d } : {}, cumleler: [c("yol.ana", pr && pr <= er.d ? `Gören her 100 hesaba ${yuz(pr / er.d)} profil ziyareti düştü.` : `Gören her 100 hesaptan ${yuz(es / er.d)} tanesi etkileşime geçti.`, pr && lt && lt <= pr ? lt / pr < 0.01 ? `${sayi(pr)} profil ziyaretinden ${sayi(lt)} link tıklaması geldi.` : `Profil ziyaretlerinin ${yuzdesi(lt / pr)} link tıklamasına döndü.` : "")] });
  }
  const dg = hd2("disGor"), TG = [["gorGonderi", "Gönderiler"], ["gorReel", "Reels"], ["gorHikaye", "Hikâyeler"], ["gorReklam", "Reklam"]].map(([k, ad]) => ({ k, ad, d: hd2(k) })).filter((x) => x.d), tg = TG.reduce((a, x) => a + x.d, 0);
  const kimde = gr && dg != null && dg <= gr ? { olcu: "Görüntülenme", dis: dg / gr } : dis && er?.d && dis.d <= er.d ? { olcu: "Erişim", dis: dis.d / er.d } : null;
  if (kimde || TG.length > 1) {
    const eg = kimde?.olcu === "Görüntülenme" && !kismi ? ((o) => {
      const a = hesapDegeri(o, "disGor"), b = hesapDegeri(o, "goruntulenme");
      return a && b?.d ? a.d / b.d : null;
    })(onceki) : null, t0 = [...TG].sort((a, b) => b.d - a.d)[0], KIM = kimde?.olcu === "Erişim" ? "Erişilen hesapların" : "Görüntülenmelerin";
    S.push({ id: "kaynak", y: 2, ...kimde ? { kim: { ...kimde, ...eg != null ? { once: eg } : {} } } : {}, turler: TG.length > 1 ? TG.map((x) => ({ ad: x.ad, d: x.d, pay: x.d / tg })) : [], cumleler: [...reklamPay >= 0.5 ? [c("kaynak.reklam", reklamSozu, `Reklam dışında ${sayi(rt - rk)} görüntülenme.`)] : [], kimde ? c("kaynak.kim", kimde.dis >= 0.5 ? `${KIM} ${yuzdesi(kimde.dis)} sizi henüz takip etmeyenlerden.` : `${KIM} ${yuzdesi(1 - kimde.dis)} takipçilerinizden.`) : c("kaynak.tur", `Görüntülenmelerin ${yuzdesi(t0.d / tg)} ${{ gorGonderi: "gönderilerden", gorReel: "reels videolarından", gorHikaye: "hikâyelerden", gorReklam: "reklamdan" }[t0.k]}.`)] });
  }
  const seri = (ad) => {
    const L = [];
    for (let i = 11; i >= 0; i--) {
      const a = ayEkle2(ay, -i), v = hesapDegeri(V(a), ad);
      L.push({ ay: a, d: v?.d ?? null, kismi: a === ay && kismi });
    }
    while (L.length && L[0].d == null) L.shift();
    return L;
  };
  const egAd = ana?.ad, sa = egAd ? seri(egAd) : [], st = seri("takipci"), dolu2 = (l) => l.filter((x) => x.d != null).length;
  if (dolu2(sa) >= 3) {
    const tam = sa.filter((x) => !x.kismi), sonAy = tam.findLast((x) => x.d != null), denk = (x) => x.d != null && !kiyas(hesapDegeri(V(sonAy.ay), egAd), hesapDegeri(V(x.ay), egAd), egAd).neden;
    const kap = tam.filter(denk), ust = kap.reduce((a, b) => b.d > a.d ? b : a), C = [], alti = tam.slice(-6), son3 = alti.slice(-3), once3 = alti.slice(0, -3);
    const ustC = c("egilim.ust", `En yüksek ${metrikAdi(egAd).toLocaleLowerCase("tr")} ${AYLAR[no(ust.ay)].toLocaleLowerCase("tr")} ayında: ${sayi(ust.d)}.`, `${kap.length} ay karşılaştırıldı`);
    if (alti.length === 6 && alti.every(denk)) {
      const or3 = (l) => l.reduce((t, x) => t + x.d, 0) / 3, o = degisim(or3(son3), or3(once3));
      if (o != null) C.push(c("egilim.uc", Math.abs(o) < 0.03 ? `${metrikAdi(egAd)} son üç ayda önceki üç ayla aynı seviyede.` : `${metrikAdi(egAd)} son üç ayda önceki üç aya göre ${yuzde(Math.abs(o))} ${o > 0 ? "arttı" : "azaldı"}.`, `Üç aylık ortalama: ${sayi(or3(once3))} → ${sayi(or3(son3))}`));
    }
    let sn = 0, yon = 0;
    for (let n = tam.length - 1; n > 0 && denk(tam[n]) && denk(tam[n - 1]); n--) {
      const o = degisim(tam[n].d, tam[n - 1].d), y = o == null || Math.abs(o) < 0.03 ? 0 : Math.sign(o);
      if (!y || yon && y !== yon) break;
      yon = y;
      sn++;
    }
    if (sn >= 2 && !C.some((x) => x.id === "egilim.uc" && (/arttı/.test(x.metin) ? yon > 0 : yon < 0))) C.push(c("egilim.seri", `${metrikAdi(egAd)} ${{ 2: "iki", 3: "üç", 4: "dört" }[sn] || sn} aydır art arda ${yon > 0 ? "artıyor" : "azalıyor"}.`, tam.slice(-Math.min(4, sn + 1)).map((x, n) => `${n ? AYLAR[no(x.ay)].toLocaleLowerCase("tr") : AYLAR[no(x.ay)]} ${sayi(x.d)}`).join(", ")));
    const soylendi = C.length && ust.ay === ay && /en yüksek değerine/.test(ozet[0]?.metin);
    const duz = ust.d - Math.min(...kap.map((x) => x.d)) < ust.d * 0.03;
    if (kap.length > 1 && !soylendi) C.push(duz ? c("egilim.ust", `${metrikAdi(egAd)} bu dönemde aynı seviyede.`, `${kap.length} ay karşılaştırıldı`) : ustC);
    const te = st.filter((x) => x.d != null), tf = te.length ? te.at(-1).d - te[0].d : 0, DAN = te.length ? DA[no(te[0].ay)].toLocaleLowerCase("tr") + "n" : "";
    if (te.length >= 3) C.push(c("egilim.takipci", te.at(-1).d === te[0].d ? `Takipçi sayısı ${DAN} bu yana değişmedi.` : Math.abs(tf) < te[0].d * 5e-3 ? `Takipçi sayısı ${DAN} bu yana aynı seviyede.` : `Takipçi sayısı ${DAN} bu yana ${sayi(Math.abs(tf))} kişi ${tf > 0 ? "arttı" : "azaldı"}.`, `${sayi(te[0].d)} → ${sayi(te.at(-1).d)}`));
    S.push({ id: "egilim", seriler: [{ ad: egAd, etiket: metrikAdi(egAd), noktalar: sa }, ...egAd !== "takipci" && dolu2(st) >= 3 ? [{ ad: "takipci", etiket: "Takipçi", cizgi: true, noktalar: st }] : []], cumleler: C });
  }
  const oneriler = [], ogren = [];
  const satirYap = (ad, l, ek = {}) => ({ ad, n: l.length, medyan: medyan(l.map(deger)), kp: l.filter((i) => i.kp != null).length ? medyan(l.map((i) => i.kp)) : null, az: l.filter((i) => deger(i) != null).length < 3, ...ek });
  const karsilastir = (R, on, cogul, ekli) => {
    const Y = R.filter((r) => !r.az && r.medyan != null).sort((a, b) => b.medyan - a.medyan), az = R.filter((r) => r.az && r.n), C = [];
    if (Y.length >= 2) {
      const [a, b] = Y, ustte = az.filter((r) => r.medyan > a.medyan).sort((x, y) => y.medyan - x.medyan)[0], gizliUst = !!ustte;
      const disi = az.filter((r) => r !== ustte), D = disi.length ? `Üçten az içeriği olduğu için kıyasa girmeyen: ${vele(disi.map((r) => on === "format" ? r.ad : `“${r.ad}”`))}.` : "";
      C.push(a.medyan >= b.medyan * 1.15 ? c(on + ".olcu", gizliUst ? `${bas(ekli(a)[0])} ${SI[olcu]} ${ekli(b)[1]} yüksek.` : `İçerik başına en çok ${YI[olcu]} ${cogul(a)}${on === "format" ? "" : " içerikleri"} aldı: ${sayi(a.medyan)}.`, D) : c(on + ".olcu", `${bas(cogul(a))} ile ${cogul(b)} arasında içerik başına ${olcuAd} farkı belirgin değil.`, D));
      if (gizliUst) {
        const e = ustte;
        C.push(c(on + ".erken", `${on === "format" ? e.ad : `“${e.ad}”`} daha yüksek görünüyor ama yalnız ${e.n} içerik var; sonuç çıkarmak için erken.`));
      }
      const K2 = Y.filter((r) => r.kp != null).sort((x, y) => y.kp - x.kp);
      if (K2.length >= 2 && K2[0].kp >= K2[1].kp * 1.15) {
        C.push(c(on + ".kp", `Kaydetme ve paylaşma oranında ${cogul(K2[0])} önde: ${yuzde(K2[0].kp)}.`));
        return { C, bulgu: true, onde: a.medyan >= b.medyan * 1.15 ? a : null, kpOnde: K2[0] };
      }
      return { C, bulgu: a.medyan >= b.medyan * 1.15 || gizliUst, onde: a.medyan >= b.medyan * 1.15 ? a : null };
    }
    if (Y[0]) C.push(c(on + ".az", `Bu ay ${on === "format" ? "türleri" : "sütunları"} karşılaştıracak kadar içerik yok.`, "Kıyas için iki grupta da en az üç içerik gerekir."));
    else if (R.length) C.push(c(on + ".az", `Bu ay ${on === "format" ? "türleri" : "sütunları"} karşılaştıracak kadar içerik yok.`, "Her grupta üçten az içerik var."));
    return { C };
  };
  const F = [...grupla(M, (i) => i.tip)].map(([t, l]) => satirYap(BICIM[t], l, { tip: t })).filter((r) => r.medyan != null).sort((a, b) => b.medyan - a.medyan);
  if (F.length >= 2) {
    const { C, kpOnde, onde, bulgu } = karsilastir(F, "format", (r) => COK[r.tip], (r) => IN[r.tip]);
    S.push({ id: "format", olcu: ICERIK[olcu], satirlar: F, cumleler: C, ...bulgu ? {} : { sakli: true } });
    const x = kpOnde || onde;
    if (x) oneriler.push([2, c("oneri.format", `${BICIM[x.tip]} sayısını artıralım: bu ay ${x.n}, gelecek ay ${x.n + 1}.`, kpOnde ? `Kaydetme ve paylaşma oranı en yüksek tür: ${yuzde(kpOnde.kp)}` : `İçerik başına ${olcuAd}: ${sayi(x.medyan)}`), { kur: { tur: "tip", hedef: { [x.tip]: x.n + 1 } }, plan: [{ baslik: BICIM[x.tip] + ", konu seçilecek", tip: x.tip }] }]);
  }
  const istenen = ayar.sutunlar?.length ? new Set(ayar.sutunlar) : null, P = M.filter((i) => i.hub?.sutun && (!istenen || istenen.has(i.hub.sutun)));
  if (M.length && hub.length && E.size < M.length) uyarilar.push(`${M.length} gönderiden ${M.length - E.size} tanesinin takvimdeki karşılığı bulunamadı: ${M.filter((i) => !i.hub).slice(0, 3).map((i) => `“${baslik(i)}”`).join(", ")}${M.length - E.size > 3 ? " ve diğerleri" : ""}. Bunlar “İçerik sütunları” slaydına girmez; eklemek için takvimdeki içeriğe gönderi linkini yazın.`);
  if (P.length >= 3) {
    const h = Object.fromEntries((marka.sutunlar || []).map((x) => [x.ad, x.hedef])), R = [...grupla(P, (i) => i.hub.sutun)].map(([ad, l]) => satirYap(ad, l, { pay: l.length / P.length, hedef: h[ad] ? h[ad] / 100 : null }));
    if (P.length >= 6) {
      for (const x of marka.sutunlar || []) if (x.hedef && !R.some((r) => r.ad === x.ad) && (!istenen || istenen.has(x.ad))) R.push({ ad: x.ad, n: 0, medyan: null, kp: null, az: true, pay: 0, hedef: x.hedef / 100 });
    }
    R.sort((a, b) => b.pay - a.pay);
    const { C, bulgu } = karsilastir(R, "sutun", (r) => `“${r.ad}”`, (r) => [`“${r.ad}” içeriklerinin`, `“${r.ad}” içeriklerinden`]);
    const sap = R.filter((r) => r.hedef && !istenen && Math.abs(r.pay - r.hedef) >= Math.max(0.08, 1 / P.length)).sort((a, b) => a.pay - a.hedef - (b.pay - b.hedef));
    if (sap[0] && sap[0].pay < sap[0].hedef) {
      const r = sap[0];
      C.push(c("sutun.pay", `“${r.ad}” içerikleri hedeflediğimiz payın altında kaldı.`, `Pay ${yuzde(r.pay)}, hedef ${yuzde(r.hedef)} (${P.length} içerikte ${r.n})`));
      oneriler.push([1, c("oneri.sutun", `“${r.ad}” sütununa en az ${Math.max(r.n + 1, Math.round(r.hedef * P.length))} içerik ayıralım.`, `Bu ay ${r.n} içerik; hedef pay ${yuzde(r.hedef)}`), { kur: { tur: "sutun", ad: r.ad, n: Math.max(r.n + 1, Math.round(r.hedef * P.length)) }, plan: Array.from({ length: Math.min(4, Math.max(r.n + 1, Math.round(r.hedef * P.length)) - r.n) }, () => ({ baslik: r.ad + " içeriği, konu seçilecek", tip: "post", sutun: r.ad })) }]);
    }
    S.push({ id: "sutun", olcu: ICERIK[olcu], satirlar: R, cumleler: C, not: P.length < M.length ? `${M.length} gönderinin ${P.length} tanesi bir sütunla eşleşti.` : null, ...bulgu || C.some((x) => x.id === "sutun.pay") ? {} : { sakli: true } });
  }
  const kt = veri.kitle;
  if (kt && (kt.yas?.length || kt.sehir?.length)) {
    const p = (l) => {
      const t = l.reduce((a, x) => a + x.d, 0);
      return l.map((x) => ({ ad: x.ad, d: x.d, pay: t ? x.d / t : 0 }));
    }, y = p(kt.yas || []), s = [...kt.sehir || []].sort((a, b) => b.d - a.d).slice(0, 5).map((x) => ({ ...x, ad: SEHIR[x.ad] || x.ad })), C = [];
    if (y.length) {
      const b = [...y].sort((a, x) => x.pay - a.pay)[0];
      C.push(c("kitle.yas", `Takipçilerin ${yuzdesi(b.pay)} ${/\+$/.test(b.ad) ? parseInt(b.ad) + " yaş ve üzerinde" : b.ad.replace("-", "⁠-⁠") + " yaşında"}.`, "Yaşı bilinen takipçiler içinde en kalabalık grup"));
    }
    if (s.length) C.push(c("kitle.sehir", `En kalabalık şehir ${s[0].ad}.`, `${sayi(s[0].d)} takipçi`));
    S.push({ id: "kitle", y: 2, yas: y, sehir: s, okundu: kt.z ? istanbul(kt.z).tarih : null, cumleler: C });
  }
  const okunan = (i) => (Date.parse(i.z || simdi) - Date.parse(i.tarih)) / 864e5 >= 7;
  const gorsel = (i) => {
    if (i.gid) return { gid: i.gid };
    const l = i.hub ? teslimler.filter((t2) => t2.icerik === i.hub.id) : [], s = Math.max(0, ...l.map((t2) => t2.surum || 1)), t = l.filter((t2) => (t2.surum || 1) === s).sort((a, b) => (a.sira || 0) - (b.sira || 0))[0];
    return t ? { url: t.url, kapak: t.kapak || (/vimeocdn/.test(t.onKapak || "") ? t.onKapak : null) } : null;
  };
  const hubGorseli = (i) => {
    const g2 = i && gorsel({ ...i, gid: null });
    return !!g2 && !!(g2.kapak || baglantiCoz(g2.url)?.kucuk);
  };
  const kart = (i) => ({ id: i.id, baslik: baslik(i), tarih: i.tarih, tip: i.tip, sutun: i.hub?.sutun || null, url: i.url, g: gorsel(i), m: Object.fromEntries(Object.entries(i.m).map(([k, v]) => [k, v[0]])), kp: i.kp });
  const sirali = [...olculen].sort((a, b) => deger(b) - deger(a)), nIyi = Math.min(5, Math.max(3, Math.floor(olculen.length / 3)));
  let iyi = [];
  if (olculen.length >= 3) {
    iyi = sirali.slice(0, nIyi);
    const C = [], ust = iyi[0];
    C.push(c("iyi.ilk", `Ayın ${EN[olcu]} içeriği: “${baslik(ust)}”.`, `${sayi(deger(ust))} ${olcuAd}${olculen.length >= 5 && med ? `; ayın tipik içeriğinde ${sayi(med)} ${olcuAd}` : ""}`));
    if (olculen.length >= 6) for (const [ad, f, soz] of [["tip", (i) => i.tip, TUR2], ["sutun", (i) => i.hub?.sutun, (x) => `“${x}” sütunundan`]]) {
      const [k, l] = [...grupla(iyi, f)].sort((a, b) => b[1].length - a[1].length)[0] || [];
      if (!k) continue;
      const genel = olculen.filter((i) => f(i) === k).length / olculen.length, pay = l.length / iyi.length;
      if (l.length >= 2 && pay >= 2 / 3 - 1e-9 && pay - genel >= 0.2) {
        C.push(c("iyi.ortak", `Öne çıkan ${iyi.length} içeriğin ${l.length === iyi.length ? "hepsi" : l.length + " tanesi"} ${soz(k)}.`, `Ayın genelinde payı ${yuzde(genel)}`));
        break;
      }
    }
    const son = olculen.length >= 6 && sirali.at(-1), zayif = son && okunan(son) && deger(son) < deger(ust) && !(med && deger(son) < med * 0.6) ? kart(son) : null;
    const kay = (i) => {
      const k = al(i, "kaydetme"), p = al(i, "paylasim");
      return k != null && p != null ? k + p : null;
    }, uc2 = [];
    for (const [ad, f, enAz2, soz] of [[bas(EN[olcu]), deger, 1, olcu === "erisim" ? "hesap" : olcuAd], ["En çok kaydedilip paylaşılan", kay, 5, "kaydetme ve paylaşma"], ["En çok konuşulan", (i) => al(i, "yorum"), 3, "yorum"]]) {
      const e = M.filter((i) => f(i) != null).sort((x, y) => f(y) - f(x))[0];
      if (!e || f(e) < enAz2) continue;
      const var_ = uc2.find((x) => x.id === e.id), s = { ad, d: f(e), soz };
      if (var_) var_.neler.push(s);
      else uc2.push({ id: e.id, neler: [s] });
    }
    for (const i of sirali) {
      if (uc2.length >= 3) break;
      if (!uc2.some((x) => x.id === i.id)) uc2.push({ id: i.id, neler: [{ ad: null, d: deger(i), soz: olcu === "erisim" ? "hesap" : olcuAd }] });
    }
    iyi = [.../* @__PURE__ */ new Set([...iyi, ...uc2.map((x) => M.find((i) => i.id === x.id))])];
    C[0].oz = "En çok karşılık bulanlar";
    S.push({ id: "iyiler", y: 2, uc: uc2, olcu, olcuAd: ICERIK[olcu], icerikler: iyi.map(kart), zayif, cumleler: C });
  }
  if (olculen.length >= 3) {
    const L = (M.length <= 12 ? M : M.filter((i) => sirali.slice(0, 12).includes(i))).map((i) => ({ id: i.id, d: deger(i), etk: olcu === "etkilesim" ? null : al(i, "etkilesim") })), u = sirali[0], f = med ? deger(u) / med - 1 : 0, u2 = degisim(deger(u), deger(sirali[1])), ne = f >= 1 ? `${(f + 1).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} katı` : `${yuzde(f)} üstünde`;
    const b = f < 0.15 ? `Gönderiler birbirine yakın: tipik ${olcuAd} ${sayi(med)}.` : u2 >= 0.15 ? `“${baslik(u)}” tipik gönderinin ${ne}.` : `En yüksek ${olcuAd} tipik gönderinin ${ne}.`;
    S.push({ id: "gonderiler", y: 2, olcuAd: ICERIK[olcu], med, satirlar: L, dahasi: M.length - L.length, icerikler: L.map((x) => {
      const { m: _, kp: __, ...y } = kart(M.find((i) => i.id === x.id));
      return y;
    }), cumleler: [c("gonderi.ana", b)] });
  }
  const TP = ["begeni", "kaydetme", "paylasim", "yorum"].map((k) => ({ k, ad: ICERIK[k], d: hesapDegeri(veri, k)?.d })), tpT = TP.reduce((a, x) => a + (x.d || 0), 0);
  if (TP.every((x) => x.d != null) && tpT >= 20) S.push({ id: "tepki", y: 2, toplam: tpT, tepkiler: TP.map((x) => ({ ...x, pay: x.d / tpT })), cumleler: [c("tepki.ana", `Tepkilerin ${yuzdesi((TP[1].d + TP[2].d) / tpT)} kaydetme ya da paylaşma.`)] });
  const sk = M.filter((i) => i.kp != null).sort((a, b) => b.kp - a.kp), skN = (i) => al(i, "kaydetme") + al(i, "paylasim");
  if (sk.length >= 3 && sk.reduce((a, i) => a + skN(i), 0) >= 10) S.push({ id: "saklanan", y: 2, satirlar: sk.slice(0, 5).map((i) => ({ id: i.id, oran: i.kp, d: skN(i) })), dahasi: Math.max(0, sk.length - 5), icerikler: sk.slice(0, 5).map((i) => {
    const { m: _, kp: __, ...y } = kart(i);
    return y;
  }), cumleler: [c("saklanan.ana", degisim(sk[0].kp, sk[1].kp) >= 0.1 ? `Görenlerin en çok sakladığı iş: “${baslik(sk[0])}”.` : "En çok saklanan işler birbirine yakın.")] });
  const RL = (veri.reklamlar || []).filter((r) => r.harcama > 0), pb = RL.length ? [...grupla(RL, (r) => r.para)].sort((a, b) => b[1].length - a[1].length)[0][0] : null, R1 = RL.filter((r) => r.para === pb);
  if (R1.length) {
    const top = (L, f) => L.reduce((a, r) => a + (f(r) || 0), 0), birim = (L, k) => {
      const T2 = L.filter((r) => r.m[k]), d = top(T2, (r) => r.m[k]);
      return d ? { d, b: top(T2, (r) => r.harcama) / d * (REKLAM[k].bin ? 1e3 : 1) } : null;
    };
    const h = top(R1, (r) => r.harcama), RO = kismi ? [] : (onceki?.reklamlar || []).filter((r) => r.para === pb && r.harcama > 0), son = Object.keys(REKLAM).map((k) => {
      const x = birim(R1, k), e = birim(RO, k);
      return x && { k, d: x.d, birim: x.b, soz: REKLAM[k].soz, ad: REKLAM[k].birim, ...e ? { once: e.b } : {} };
    }).filter(Boolean);
    const is = son.filter((x) => !REKLAM[x.k].bin), one2 = (is.length ? is : son).slice(0, 2), goster = [...is.slice(0, 3), ...son.filter((x) => x.k === "goruntulenme" || x.k === "erisim" && !son.some((y) => y.k === "goruntulenme"))], but = top(R1, (r) => r.butce);
    const tek = R1.length === 1 ? R1[0] : null, ek = tek && ["takip", "mesaj", "profil", "tik", "goruntulenme"].find((k) => tek.okumalar.filter((o) => o.m[k] != null).length >= 3), hi = tek?.icerik && icerikler.find((i) => i.id === tek.icerik), g2 = hi && gorsel({ hub: hi });
    S.push({
      id: "reklam",
      y: 2,
      para: pb,
      harcama: h,
      ...but && R1.every((r) => r.butce) ? { butce: but } : {},
      bas: R1.map((r) => r.bas).sort()[0],
      bit: R1.map((r) => r.bit || r.bas).sort().at(-1),
      sonuclar: goster,
      ...ek ? { okuma: { k: ek, ad: REKLAM[ek].ad, noktalar: tek.okumalar.filter((o) => o.m[ek] != null).map((o) => ({ tarih: o.tarih, d: o.m[ek] })) } } : {},
      ...g2 ? { icerikler: [{ id: "hub-" + hi.id, baslik: kes(hi.baslik), tarih: hi.tarih || null, tip: hi.tip, g: g2 }] } : {},
      satirlar: tek ? [] : R1.map((r) => {
        const k = Object.keys(REKLAM).find((k2) => r.m[k2]);
        return { ad: r.ad, bas: r.bas, bit: r.bit, harcama: r.harcama, ...k ? { k, d: r.m[k], soz: REKLAM[k].soz, birimAd: REKLAM[k].birim, birim: r.harcama / r.m[k] * (REKLAM[k].bin ? 1e3 : 1) } : {} };
      }).sort((a, b) => b.harcama - a.harcama).slice(0, 5),
      ...R1.length > 5 ? { dahasi: R1.length } : {},
      cumleler: [c("reklam.ana", one2.length ? `${para(h, pb)} harcandı; ${vele(one2.map((x) => x.k === "erisim" ? `${sayi(x.d)} hesaba ulaşıldı` : `${sayi(x.d)} ${x.soz}`))}${one2[0].k === "erisim" ? "" : " geldi"}.` : `Reklama ${para(h, pb)} harcandı.`)]
    });
    if (R1.length < RL.length) uyarilar.push("Reklamlar farklı para birimlerinde girilmiş; slaytta yalnız en çok kullanılan birim toplanır.");
    const disi = R1.filter((r) => r.bas > aySonu(ay));
    if (disi.length) uyarilar.push(`${vele(disi.map((r) => `“${r.ad}”`))} bu ay bittikten sonra başlamış. Slaytta kendi tarihiyle görünür.`);
  }
  const kpL = M.filter((i) => i.kp != null), kpMed = medyan(kpL.map((i) => i.kp)), oL = akis(onceki).map(kpOran).filter((x) => x != null), anilan = /* @__PURE__ */ new Map(), an = (x, i) => {
    anilan.set(i.id, kart(i));
    return { ...x, ic: i.id };
  };
  if (kpL.length >= 3) {
    const e = [...kpL].sort((a, b) => b.kp - a.kp)[0];
    if (kpL.length >= 5 && kpMed && e.kp >= kpMed * 1.6 && al(e, "kaydetme") + al(e, "paylasim") >= 10) {
      const D = `Kaydetme ve paylaşma oranı ${yuzde(e.kp)}; ayın tipik içeriğinde ${yuzde(kpMed)}`;
      ogren.push(an(c("ogren.kayit", `En çok kaydedilip paylaşılan konu: “${baslik(e)}”.`, D), e));
      oneriler.push([0, c("oneri.devam", `“${baslik(e)}” konusuna yeni bir ${TUR2(e.tip)} ile devam edelim.`, D), { kur: { tur: "konu", konu: baslik(e) }, plan: [{ baslik: baslik(e).slice(0, 160) + ": devamı", tip: e.tip, sutun: e.hub?.sutun || null }] }]);
    }
    const o = oL.length >= 3 && !kismi ? medyan(oL) : null, f = degisim(kpMed, o), yuz = (kpMed * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 });
    ogren.push(c("ogren.kp", f == null ? `Erişilen her 100 hesaba ${yuz} kaydetme ya da paylaşma düşüyor.` : Math.abs(f) < 0.1 ? `Kaydetme ve paylaşma oranı geçen ayla aynı seviyede: ${yuzde(kpMed)}.` : `Kaydetme ve paylaşma oranı geçen ay ${yuzde(o)}, bu ay ${yuzde(kpMed)}.`, `Tipik içeriğin oranı. Bu ay ${kpL.length} içerik${f == null ? "" : `, geçen ay ${oL.length} içerik`}`));
  }
  if (olculen.length >= 5 && med) {
    const z = sirali.filter((i) => okunan(i) && deger(i) < med * 0.6).slice(-2).reverse();
    if (z.length) ogren.push(an(c("ogren.zayif", `${bas(SI[olcu])} en düşük kalan: ${z.map((i) => `“${baslik(i)}”`).join(" ve ")}.`, `${z.map((i) => sayi(deger(i))).join(" ve ")} ${olcuAd}; ayın tipik içeriği ${sayi(med)}`), z[0]));
  }
  const gunC = [];
  const uc = [0, -1, -2].flatMap((n) => akis(V(ayEkle2(ay, n)))).filter((i) => al(i, olcu) != null);
  if (uc.length >= 12) for (const [f, ad] of [[(i) => [0, 6].includes(new Date(i.tarih).getUTCDay()) ? "Hafta sonu" : "Hafta içi", "gün"], [(i) => !i.saat ? null : i.saat < "12:00" ? "Öğleden önce" : i.saat < "17:00" ? "Öğleden sonra" : "Akşam", "saat"]]) {
    const G = [...grupla(uc, f)].filter(([, l]) => l.length >= 4).map(([k, l]) => ({ k, n: l.length, m: medyan(l.map((i) => al(i, olcu))) })).sort((a, b) => b.m - a.m);
    if (G.length >= 2 && G[0].m >= G[1].m * 1.25) {
      gunC.push(c("gun." + ad, `${G[0].k} yayımlanan içeriklerde ${olcuAd} daha yüksek.`, G.map((g2, n) => `${n ? g2.k.toLocaleLowerCase("tr") : g2.k} ${sayi(g2.m)} (${g2.n} içerik)`).join(", ") + ". Son üç ayın gözlemi; nedenini göstermez."));
      oneriler.push([4, c("oneri.zaman", `Gelecek ay da ${G[0].k.toLocaleLowerCase("tr")} yayın yapıp farkı izleyelim.`, `Son üç ayın tipik içeriği: ${G[0].k.toLocaleLowerCase("tr")} ${sayi(G[0].m)}, ${G[1].k.toLocaleLowerCase("tr")} ${sayi(G[1].m)} ${olcuAd}`)]);
      break;
    }
  }
  if (uc.length >= 12) {
    const G = grupla(uc, (i) => (new Date(i.tarih).getUTCDay() + 6) % 7), R = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"].map((ad, n) => ({ ad, n: G.get(n)?.length || 0, medyan: medyan((G.get(n) || []).map((i) => al(i, olcu))), az: (G.get(n)?.length || 0) < 3 }));
    const farkli = gunC.length > 0;
    if (!farkli) gunC.push(c("gun.yok", "Hafta içi ile hafta sonu, sabah ile akşam arasında belirgin bir fark yok.", `Son üç ay, ${uc.length} içerik`));
    if (R.filter((r) => !r.az).length >= 2) S.push({ id: "gun", olcu: ICERIK[olcu], satirlar: R, cumleler: gunC, not: `Son üç ayın ${uc.length} içeriği. Üçten az içerik olan günler soluk.`, sakli: true });
    if (farkli) ogren.push(c("ogren.gun", gunC[0].metin, gunC[0].dayanak));
  }
  const hik = (veri.icerikler || []).filter((i) => i.tip === "story" && al(i, "erisim") != null);
  if (hik.length >= 3 && ogren.length < 4) ogren.push(c("ogren.hikaye", `Tipik bir hikâye ${sayi(medyan(hik.map((i) => al(i, "erisim"))))} hesaba ulaştı.`, `${hik.length} hikâye. Günlük kayıttan; son saatler eksik olabilir`));
  const H = marka.aylikSayi ? {} : marka.aylikHedef || {}, yay = hub.filter((i) => i.durum === "yayinda"), igden = !yay.length && M.length > 0, say = (t) => igden ? (veri.icerikler || []).filter((i) => i.tip === t).length : Math.max(yay.filter((i) => i.tip === t).length, t === "story" ? (veri.icerikler || []).filter((i) => i.tip === t).length : 0);
  const hedefVar = Object.values(H).some(Boolean), K = Object.keys(BICIM).map((t) => ({ tip: t, ad: BICIM[t], hedef: hedefVar ? H[t] || 0 : hub.filter((i) => i.tip === t).length, yayin: say(t) })).filter((r) => (r.hedef || r.yayin) && !(igden && r.tip === "story" && !r.yayin));
  const sifir = !!veri.cekim?.bitti && !(veri.icerikler || []).length && !yay.length;
  const adayI = [...iyi, ...M.filter((i) => !iyi.includes(i))].filter((i) => i.gorsel || gorsel(i)).slice(0, 15), izgara = M.filter((i) => adayI.includes(i));
  let kapsam = null;
  if (K.length && K.some((r) => r.yayin) || sifir) {
    const h = K.reduce((a, r) => a + r.hedef, 0), y = K.reduce((a, r) => a + r.yayin, 0), eks = K.filter((r) => r.yayin < r.hedef), faz = K.filter((r) => r.hedef && r.yayin > r.hedef || h && !r.hedef && r.yayin), C = [], D = sifir || igden ? "Instagram verisinden sayıldı" : "Yayımlandı olarak işaretlenen içerikler sayıldı";
    const say2 = (l, f) => l.map((r) => `${Math.abs(f(r))} ${TUR2(r.tip)}`).join(", ").replace(/, ([^,]*)$/, " ve $1"), eksS = say2(eks, (r) => r.hedef - r.yayin), fazS = say2(faz, (r) => r.yayin - r.hedef), tane = igden && !K.some((r) => r.tip === "story") ? "gönderi" : "içerik";
    if (sifir) C.push(c("kapsam.toplam", `${DA[no(ay)]} ${kismi ? "şimdiye kadar " : ""}içerik yayımlanmadı.`, h ? `Planda ${h} içerik vardı. ${D}` : D));
    else if (!h) C.push(c("kapsam.toplam", `${DA[no(ay)]} ${kismi ? "şimdiye kadar " : ""}${y} ${tane} yayımlandı.`, D));
    else if (kismi) C.push(c("kapsam.toplam", `${h} içerik planlandı, şimdiye kadar ${y} içerik yayımlandı.`, D));
    else if (!eks.length) C.push(c("kapsam.toplam", `${h === 1 ? "Planlanan içerik" : `Planlanan ${h} içeriğin tamamı`} yayımlandı${y > h ? `, ${y - h} içerik de eklendi` : ""}.`, D));
    else {
      C.push(c("kapsam.toplam", y === h ? `Planlanan sayı tutuldu: ${h} içerik. Türlerin dağılımı değişti.` : `${h} içerik planlandı, ${y} içerik yayımlandı.`, D));
      C.push(c("kapsam.eksik", `Plana göre ${eksS} eksik${fazS ? `, ${fazS} fazla` : ""}.`));
    }
    if (eks.length && !kismi) oneriler.push([3, c("oneri.kapsam", sifir ? `Plandaki ${h} içeriği gelecek ayın takvimine yerleştirelim.` : `Eksik kalan ${eksS} için gelecek ayın planında yer açalım.`, eks.map((r) => `${r.ad}: ${r.yayin} / ${r.hedef}`).join("; ")), { kur: { tur: "tip", hedef: Object.fromEntries(eks.map((r) => [r.tip, r.hedef])) }, plan: eks.flatMap((r) => Array.from({ length: r.hedef - r.yayin }, () => ({ baslik: r.ad + ", konu seçilecek", tip: r.tip }))).slice(0, 12) }]);
    C[0].oz = sifir ? void 0 : h > y ? `${h} içerikten ${y} tanesi yayımlandı.` : `${y} ${tane} yayımlandı.`;
    if (kismi || sifir) delete C[0].oz;
    kapsam = { id: "kapsam", y: 2, satirlar: K, hedef: h, yayin: y, cumleler: C, ...izgara.length ? { icerikler: izgara.map((i) => {
      const { m: _, kp: __, ...x } = kart(i);
      return x;
    }), dahasi: M.length - izgara.length } : {} };
    S.splice(1 + S.findIndex((s) => s.id === ["egilim", "ozet", "kapak"].find((d) => S.some((x) => x.id === d))), 0, kapsam);
    const iy = S.findIndex((s) => s.id === "iyiler");
    if (iy > 0) S.splice(S.indexOf(kapsam) + 1, 0, ...S.splice(iy, 1));
  }
  if (izgara.length) S.push({ id: "secim", cumleler: [] });
  const once = !kismi && oncekiRapor?.durum === "yayinda" && oncekiRapor.ay === ayEkle2(ay, -1) ? (oncekiRapor.yayin?.slaytlar || []).find((s) => s.id === "gelecek")?.cumleler || [] : [], planli = oncekiRapor?.duzen?.plan || {}, takip = [];
  const sonucu = (i) => {
    const m = M.find((x) => x.hub?.id === i.id);
    return m && deger(m) != null ? `“${baslik(m)}”: ${sayi(deger(m))} ${olcuAd}${med && olculen.length >= 5 ? `; ayın tipik içeriği ${sayi(med)}` : ""}` : `“${i.baslik}” yayımlandı`;
  };
  for (const x of once) {
    const bagli = (planli[x.id] || []).map((id) => icerikler.find((i) => i.id === id)).filter(Boolean), cikan = bagli.filter((i) => i.durum === "yayinda");
    if (bagli.length) {
      takip.push({ metin: x.metin, durum: cikan.length === bagli.length ? "yapildi" : cikan.length ? "kismen" : "bekliyor", sonuc: cikan.length ? cikan.slice(0, 2).map(sonucu).join(". ") : "Planda, henüz yayımlanmadı" });
      continue;
    }
    const k = x.kur;
    if (!k || !M.length && !yay.length) continue;
    if (k.tur === "konu") {
      const w = [...kelime(k.konu)], m = w.length ? M.find((i) => {
        const s = kelime(baslik(i) + " " + i.metin);
        return w.every((y) => s.has(y));
      }) : null;
      if (m) takip.push({ metin: x.metin, durum: "yapildi", sonuc: `“${baslik(m)}”: ${deger(m) == null ? "yayımlandı" : `${sayi(deger(m))} ${olcuAd}`}${deger(m) != null && med && olculen.length >= 5 ? `; ayın tipik içeriği ${sayi(med)}` : ""}` });
    }
    if (k.tur === "tip") {
      const L = Object.entries(k.hedef).filter(([t]) => BICIM[t]), tam = L.filter(([t, n]) => say(t) >= n).length;
      if (L.length) takip.push({ metin: x.metin, durum: tam === L.length ? "yapildi" : tam ? "kismen" : "yapilmadi", sonuc: L.map(([t, n]) => `${BICIM[t]}: hedef ${n}, yayımlanan ${say(t)}`).join("; ") });
    }
    if (k.tur === "sutun" && P.length) {
      const n = P.filter((i) => i.hub.sutun === k.ad).length;
      takip.push({ metin: x.metin, durum: n >= k.n ? "yapildi" : "yapilmadi", sonuc: `“${k.ad}”: hedef ${k.n}, yayımlanan ${n}` });
    }
  }
  if (takip.length) {
    const n = takip.filter((x) => x.durum === "yapildi").length;
    S.push({ id: "takip", satirlar: takip, cumleler: [c("takip.ana", n === takip.length ? n === 1 ? "Geçen ayki önerimiz uygulandı." : `Geçen ayki ${n} önerinin tamamı uygulandı.` : n ? `Geçen ayki ${takip.length} önerinin ${n} tanesi uygulandı.` : takip.length === 1 ? "Geçen ayki önerimiz bu ay uygulanamadı." : `Geçen ayki ${takip.length} öneri bu ay tam uygulanamadı.`, once.length > takip.length ? `${once.length - takip.length} önerinin sonucu veriden okunamadı` : "")] });
  }
  if (ogren.length) S.push({ id: "ogrendik", cumleler: ogren, icerikler: [...anilan.values()] });
  const g = ayEkle2(ay, 1), tk = etkinlikler.filter((e) => e.tarih && e.tarih <= aySonu(g) && (e.bitis || e.tarih) >= g + "-01").sort((a, b) => a.tarih.localeCompare(b.tarih)).slice(0, 6).map(({ tarih, bitis, ad, yer }) => ({ tarih, bitis: bitis || null, ad, yer: yer || null })), odak = donemler.find((d) => d.ay === g)?.odak || null;
  const doluGun = new Set(icerikler.filter((i) => i.ay === g).map((i) => i.tarih));
  let sonGun = 6;
  const bosGun = () => {
    for (let n = sonGun; n <= 28; n++) {
      const t = `${g}-${String(n).padStart(2, "0")}`;
      if (![0, 6].includes(new Date(t).getUTCDay()) && !doluGun.has(t)) {
        doluGun.add(t);
        sonGun = n + 4;
        return t;
      }
    }
    return null;
  };
  const tipH = oneriler.find((x) => x[1].id === "oneri.format")?.[2].kur.hedef || {}, ks = oneriler.findIndex((x) => x[1].id === "oneri.kapsam");
  if (ks >= 0 && Object.entries(oneriler[ks][2].kur.hedef).every(([t, n]) => tipH[t] >= n)) oneriler.splice(ks, 1);
  const oneri = oneriler.sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, x, e]) => ({ ...x, ...e ? { kur: e.kur, plan: e.plan.map((p) => ({ ...p, tarih: bosGun() })) } : {} }));
  const OZ = { "oneri.devam": (k) => `“${k.konu}” konusuna devam`, "oneri.format": (k) => Object.entries(k.hedef).map(([t]) => `Bir ${TUR2(t)} daha`)[0], "oneri.sutun": (k) => `“${k.ad}” için en az ${k.n} içerik`, "oneri.kapsam": () => "Bu ay eksik kalanları tamamlamak", "oneri.zaman": () => null };
  for (const x of oneri) {
    const z = x.kur && OZ[x.id]?.(x.kur);
    if (z) x.oz = z;
  }
  const gelen = icerikler.filter((i) => i.ay === g && i.durum !== "taslak" && i.tip !== "story").sort((a, b) => (a.tarih || "9999").localeCompare(b.tarih || "9999")).map((i) => ({ id: "hub-" + i.id, baslik: kes(i.baslik), tarih: i.tarih || null, tip: i.tip, g: gorsel({ hub: i }) })).filter((i) => i.g).slice(0, 4);
  const bosG = !(oneri.length || tk.length || odak || gelen.length);
  S.push({ id: "gelecek", y: 2, ...gelen.length ? { icerikler: gelen } : {}, ay: g, cumleler: oneri, takvim: tk, odak, ...bosG ? { sakli: true } : {} });
  if (bosG) uyarilar.push("Bu veriden öneri çıkmadı. “Gelecek ay” slaydına kendi önerinizi yazarsanız sunuma eklenir.");
  const SIRA = ["kapak", "ozet", "yol", "kaynak", "kitle", "egilim", "kapsam", "iyiler", "gonderiler", "tepki", "saklanan", "secim", "reklam", "format", "sutun", "gun", "takip", "ogrendik", "gelecek"];
  S.sort((a, b) => SIRA.indexOf(a.id) - SIRA.indexOf(b.id));
  for (const s of S) if (["egilim", "format", "sutun", "gun", "takip", "ogrendik"].includes(s.id)) s.sakli = true;
  if (yarim) uyarilar.push(`Instagram verisi ${AYLAR[no(ay)].toLocaleLowerCase("tr")} ayı bitmeden alınmış; ay eksik. Yayımlamadan önce “Yeniden al” deyin.`);
  else if (!suruyor && veri.cekim && Date.parse(veri.cekim.basla) < kesinlesir(ay)) uyarilar.push("Instagram verisi ayın son günleri kesinleşmeden alınmış. Ayın 3’ünden sonra yeniden alın.");
  if (suruyor) uyarilar.push("Ay henüz bitmedi. Sayılar ay kapanınca yeniden alınmalı.");
  if (!hesapDegeri(veri, "erisim")) uyarilar.push("Hesap erişimi yok. Aynı kişi birden çok içeriği görebildiği için gönderilerden toplanamaz; sayıyı elle girebilirsiniz.");
  uyarilar.push(...veri.uyarilar || []);
  const AD = ["erisim", "goruntulenme", "etkilesim", "takipci", "begeni", "yorum", "kaydetme", "paylasim"], aylar = [];
  for (let i = 11; i >= 0; i--) {
    const a = ayEkle2(ay, -i);
    if (V(a)) aylar.push({ ay: a, ...Object.fromEntries(AD.map((k) => [k, hesapDegeri(V(a), k)?.d ?? null])) });
  }
  return { ay, uretim: simdi, motor: MOTOR, kismi, slaytlar: S, uyarilar: [...new Set(uyarilar)], tablo: { aylar, icerikler: [...M].reverse().map((i) => {
    const { g: _, ...k } = kart(i);
    return k;
  }) }, gorselGerek: [...new Set([...iyi, ...sk.slice(0, 5), ...[...anilan.keys()].map((id) => M.find((i) => i.id === id)), ...izgara].filter((i) => !i.gid && i.gorsel && !hubGorseli(i)).map((i) => i.id))] };
}
function uygula(sonuc, duzen = {}, { gizliler = false } = {}) {
  const C = duzen.cumle || {}, G = duzen.gizli || {}, Y = duzen.yorum || {};
  const sira = duzen.sira || [], yer = (s, n) => s.id === "kapak" ? -1 : sira.includes(s.id) ? sira.indexOf(s.id) : sira.length + n;
  const L = sonuc.slaytlar.map((s, n) => [yer(s, n), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const kaynak = new Map(sonuc.slaytlar.filter((s) => ["kapsam", "iyiler"].includes(s.id)).flatMap((s) => s.icerikler || []).map((i) => [i.id, i])), secim = (duzen.secim || []).filter((x) => kaynak.has(x.id)).map((x) => {
    const { m, kp, ...i } = kaynak.get(x.id);
    return { ...i, neden: x.neden || "" };
  });
  const kapali = (s) => G[s.id] ?? (s.id === "secim" ? !secim.length : !!s.sakli && !Y[s.id]);
  return L.filter((s) => gizliler || !kapali(s) && (s.id !== "secim" || secim.length)).map(({ sakli, ...s }) => {
    const y = { ...s, ...kapali({ ...s, sakli }) ? { gizli: true, ...G[s.id] == null ? { sakli: true } : {} } : {}, ...Y[s.id] ? { yorum: Y[s.id] } : {}, ...duzen.baslik?.[s.id] ? { baslik: duzen.baslik[s.id] } : {} };
    if (s.id === "secim") y.icerikler = secim;
    if (s.cumleler) y.cumleler = s.cumleler.map((x) => {
      const d = C[x.id];
      return d ? { ...x, ...d.metin != null && x.oz ? { oz: void 0 } : {}, metin: d.metin ?? x.metin, ...d.metin != null && x.kur ? { kur: null } : {}, ...d.gizli ? { gizli: true } : {}, ...gizliler && d.metin != null ? { duzenli: true, ...d.asil !== (x.oz || x.metin) ? { yeni: x.oz || x.metin } : {} } : {} } : x;
    }).filter((x) => gizliler || !x.gizli);
    return y;
  });
}
var musteriTablosu = (t, duzen, ayIcin) => !t || duzen?.tabloGizli ? null : { aylar: t.aylar.filter((x) => ayIcin(x.ay)), icerikler: t.icerikler.map(({ sutun, kp, ...i }) => i) };
function yayinKopyasi(r, simdi, aylar = []) {
  const { ay, kismi, tablo } = r.sonuc, acik = /* @__PURE__ */ new Set([...aylar, ay]);
  return { id: r.id, marka: r.marka, ay, durum: "yayinda", kismi: !!kismi, surum: (r.yayin?.surum || 0) + 1, yayinTarihi: simdi, slaytlar: uygula(r.sonuc, r.duzen), tablo: musteriTablosu(tablo, r.duzen, (a) => acik.has(a)) };
}

// src/rapor/meta.js
var KOK = "https://graph.instagram.com/";
var KOK_FB = "https://graph.facebook.com/";
var GUN30 = 30 * 86400;
var HESAP_M = { reach: "erisim", views: "goruntulenme", accounts_engaged: "etkilesen", total_interactions: "etkilesim", likes: "begeni", comments: "yorum", saves: "kaydetme", shares: "paylasim", profile_links_taps: "linkTik" };
var TEKIL = ["reach", "accounts_engaged"];
var ICERIK_M = { reach: "erisim", views: "goruntulenme", likes: "begeni", comments: "yorum", saved: "kaydetme", shares: "paylasim", total_interactions: "etkilesim" };
var HIKAYE_M = { reach: "erisim", views: "goruntulenme", shares: "paylasim", total_interactions: "etkilesim" };
var ALAN = "id,caption,media_type,permalink,timestamp,thumbnail_url,media_url";
var MetaHata = class extends Error {
  constructor(m, kod) {
    super(m);
    this.kod = kod;
  }
};
var ButceBitti = class extends Error {
};
function metaIstemcisi({ jeton, hesapId = null, fb = !!hesapId, getir = (...a) => fetch(...a), butce = { ag: 45 }, surum = "v26.0" }) {
  return async function al3(yol, p = {}, surumlu = true) {
    if (butce.ag < 1) throw new ButceBitti("İstek hakkı doldu");
    butce.ag--;
    let y, v;
    const tam = hesapId ? yol.replace(/^me(?=\/|$)/, hesapId) : yol;
    try {
      y = await getir((fb ? KOK_FB : KOK) + (surumlu ? surum + "/" : "") + tam + "?" + new URLSearchParams({ ...p, access_token: jeton }), { signal: AbortSignal.timeout(2e4) });
      v = await y.json();
    } catch {
      throw new MetaHata("Instagram yanıt vermedi. Biraz sonra tekrar deneyin.", 0);
    }
    if (y.ok && !v.error) return v;
    const k = v.error?.code;
    throw new MetaHata(k === 190 ? "Instagram bağlantısı geçersiz ya da süresi dolmuş. Yeni anahtarla yeniden bağlayın." : k === 10 || k >= 200 && k < 300 ? "Instagram bu sayıları vermedi. Bağlantıda istatistik izni eksik olabilir ya da görüntüleyen sayısı çok az." : [4, 17, 32, 613].includes(k) ? "Instagram istek sınırına ulaşıldı. Bir saat sonra tekrar deneyin." : `Instagram isteği reddetti (kod ${k ?? y.status}). Biraz sonra tekrar deneyin; sürerse hesabı yeniden bağlayın.`, k ?? y.status);
  };
}
var ciddi = (e) => e instanceof ButceBitti || !(e instanceof MetaHata) || [0, 4, 17, 32, 190, 613].includes(e.kod);
var hesapBilgisi = (al3) => al3("me", { fields: "username,followers_count,profile_picture_url" });
async function fbHesaplari(al3) {
  const izin = (await al3("me/permissions")).data || [], var_ = (ad) => izin.some((x) => x.permission === ad && x.status === "granted");
  const eksik = izin.length ? ["instagram_basic", "instagram_manage_insights"].filter((x) => !var_(x)) : [];
  if (eksik.length) throw new MetaHata(`Meta’daki yapılandırmada şu izin eksik ya da verilmedi: ${eksik.join(", ")}. Ekleyip yeniden bağlanın.`, 10);
  let L;
  const NOT = "Meta hangi Instagram hesabının seçildiğini vermedi. Yapılandırmaya business_management iznini ekleyip yeniden bağlanın ve izin ekranında hesabı işaretleyin.";
  try {
    L = (await al3("me/assigned_instagram_accounts", { fields: "id,username", limit: 100 })).data || [];
  } catch (e) {
    if (!(e instanceof MetaHata) || ![10, 100].includes(e.kod) && !(e.kod >= 200 && e.kod < 300)) throw e;
    throw new MetaHata(`${NOT} (kod ${e.kod})`, e.kod);
  }
  if (!L.length) throw new MetaHata(NOT, 100);
  return L;
}
async function reklamHesaplari(al3) {
  for (const y of ["me/assigned_ad_accounts", "me/adaccounts"]) try {
    const L = (await al3(y, { fields: "id,currency", limit: 10 })).data || [];
    if (L.length) return L.slice(0, 3).map((x) => ({ id: String(x.id), para: x.currency || null }));
  } catch {
  }
  return [];
}
async function reklamCek(al3, hesaplar, igId, ay, simdi) {
  const L = [], uyari = [], bugun = istanbul(simdi).tarih, son = aySonu(ay) < bugun ? aySonu(ay) : bugun;
  for (const h of hesaplar) try {
    const R = (await al3(h.id + "/insights", { level: "ad", fields: "ad_id,ad_name,spend,reach,impressions,inline_link_clicks,actions,account_currency", time_range: JSON.stringify({ since: ay + "-01", until: son }), sort: "spend_descending", limit: 50 })).data || [];
    if (!R.length) continue;
    const kim = await al3("", { ids: R.map((r) => r.ad_id).join(","), fields: "created_time,creative{instagram_user_id}" });
    for (const r of R) {
      const a = kim[r.ad_id], ig = a?.creative?.instagram_user_id, para2 = r.account_currency || h.para;
      if (!(+r.spend > 0) || ig && String(ig) !== String(igId)) continue;
      if (!PARA[para2]) {
        uyari.push(`${para2} ile ödenen reklamlar alınmadı; elle ekleyin.`);
        continue;
      }
      const acildi = a?.created_time ? istanbul(a.created_time).tarih : null, n = (x) => x == null ? void 0 : Number(x), mesaj = r.actions?.find((x) => x.action_type === "onsite_conversion.messaging_conversation_started_7d")?.value;
      L.push({ id: "m" + r.ad_id, k: "meta", ad: r.ad_name, para: para2, harcama: +r.spend, bas: acildi > ay + "-01" && acildi <= son ? acildi : ay + "-01", bit: son, m: { erisim: n(r.reach), goruntulenme: n(r.impressions), tik: n(r.inline_link_clicks), mesaj: n(mesaj) } });
    }
  } catch (e) {
    if (!(e instanceof MetaHata) || [0, 4, 17, 32, 190, 613].includes(e.kod)) throw e;
    uyari.push(`Reklam verisi alınamadı (kod ${e.kod}). Meta’daki yapılandırmada ads_read izni ve reklam hesabı seçimi gerekir.`);
  }
  return { reklamlar: L.sort((a, b) => b.harcama - a.harcama).slice(0, 20), uyari: [...new Set(uyari)] };
}
async function jetonYenile(al3, simdi) {
  const y = await al3("refresh_access_token", { grant_type: "ig_refresh_token" }, false);
  return y.access_token ? { jeton: y.access_token, bitis: new Date(Date.parse(simdi) + (y.expires_in || 60 * 86400) * 1e3).toISOString() } : null;
}
var toplam = (d) => d?.total_value?.value ?? null;
var kirilim = (d) => Object.fromEntries((d?.total_value?.breakdowns?.[0]?.results || []).map((r) => [r.dimension_values?.[0], r.value]));
async function metrikler(al3, yol, adlar, p, uyari) {
  try {
    return (await al3(yol, { ...p, metric: adlar.join(",") })).data || [];
  } catch (e) {
    if (ciddi(e)) throw e;
    if (adlar.length === 1) {
      uyari.push(`Instagram “${HESAP[HESAP_M[adlar[0]] || ICERIK_M[adlar[0]]]?.ad || adlar[0]}” sayısını vermedi.`);
      return [];
    }
    const n = adlar.length >> 1;
    return [...await metrikler(al3, yol, adlar.slice(0, n), p, uyari), ...await metrikler(al3, yol, adlar.slice(n), p, uyari)];
  }
}
var dusenGun = (ay, simdi) => Math.max(0, Math.ceil((Date.parse(simdi) / 1e3 - 90 * 86400 - aySiniri(ay)[0]) / 86400));
async function hesapCek(al3, ay, simdi) {
  let [bas2, son] = aySiniri(ay);
  const bit = Math.min(son, Math.floor(Date.parse(simdi) / 1e3)), uyari = [], h = {}, p = { period: "day", metric_type: "total_value" };
  const dusen = dusenGun(ay, simdi);
  bas2 += dusen * 86400;
  if (dusen > 3) return { hesap: {}, uyari: ["Bu ayın hesap toplamları Instagram’da artık durmuyor; yalnız gönderiler alındı."] };
  const ilk = { ...p, since: bas2, until: Math.min(bit, bas2 + GUN30) }, ek = bit > bas2 + GUN30;
  const eksik = dusen ? `${EKSIK_AY}, ${dusen + 1}. günden sayıldı` : null, not = ek && gunSayisi(ay) > 30 ? "Ayın ilk 30 günü" : null, koy = (ad, d, n) => {
    if (d != null) h[ad] = { d, ...eksik || n ? { not: eksik || n } : {} };
  };
  for (const d of await metrikler(al3, "me/insights", Object.keys(HESAP_M), ilk, uyari)) if (HESAP_M[d.name]) koy(HESAP_M[d.name], toplam(d), TEKIL.includes(d.name) && not);
  if (ek) {
    const g = Object.fromEntries((await metrikler(al3, "me/insights", Object.keys(HESAP_M).filter((m) => !TEKIL.includes(m)), { ...p, since: bas2 + GUN30, until: bit }, uyari)).map((d) => [HESAP_M[d.name], toplam(d)]));
    for (const [m, ad] of Object.entries(HESAP_M)) if (h[ad] && !TEKIL.includes(m)) {
      if (g[ad] != null) h[ad].d += g[ad];
      else h[ad].not = "Ayın ilk 30 günü";
    }
  }
  const dis = await metrikler(al3, "me/insights", ["reach"], { ...ilk, breakdown: "follow_type" }, uyari);
  koy("disErisim", kirilim(dis[0]).NON_FOLLOWER, not);
  const parca2 = async (q) => {
    const T = {};
    for (const a of ek ? [{ since: bas2, until: bas2 + GUN30 }, { since: bas2 + GUN30, until: bit }] : [{ since: bas2, until: ilk.until }]) {
      const y = await al3("me/insights", { ...p, ...a, ...q }), k = q.breakdown ? kirilim(y.data?.[0]) : { hepsi: toplam(y.data?.[0] || {}) };
      for (const [ad, d] of Object.entries(k)) if (typeof d === "number") T[ad] = (T[ad] || 0) + d;
    }
    return T;
  };
  const dene = async (q) => {
    try {
      return await parca2(q);
    } catch (e) {
      if (ciddi(e)) throw e;
      return {};
    }
  };
  if (h.goruntulenme) {
    const kim = await dene({ metric: "views", breakdown: "follow_type" }), tur = await dene({ metric: "views", breakdown: "media_product_type" }), yer = { gorReklam: /^AD/, gorReel: /REEL/, gorHikaye: /STORY/, gorGonderi: /FEED|POST|CAROUSEL/ };
    if (kim.NON_FOLLOWER != null && kim.FOLLOWER != null) koy("disGor", kim.NON_FOLLOWER);
    for (const [ad, d] of Object.entries(tur)) {
      const k = Object.keys(yer).find((y) => yer[y].test(ad));
      if (k) h[k] = { d: (h[k]?.d || 0) + d, ...eksik ? { not: eksik } : {} };
    }
  }
  if (!h.profil) koy("profil", (await dene({ metric: "profile_views" })).hepsi);
  return { hesap: h, uyari };
}
async function kitleCek(al3, simdi) {
  const o = {};
  for (const [b, ad] of [["age", "yas"], ["city", "sehir"]]) {
    try {
      const y = await al3("me/insights", { metric: "follower_demographics", period: "lifetime", timeframe: "this_month", metric_type: "total_value", breakdown: b }), l = Object.entries(kirilim(y.data?.[0])).map(([a, d]) => ({ ad: a.split(",")[0], d })).filter((x) => x.d > 0);
      if (l.length) o[ad] = b === "age" ? l.sort((a, c) => a.ad.localeCompare(c.ad)) : l.sort((a, c) => c.d - a.d).slice(0, 10);
    } catch (e) {
      if (ciddi(e)) throw e;
    }
  }
  return Object.keys(o).length ? { ...o, z: simdi } : null;
}
var degerler = (liste, harita) => {
  const m = {};
  for (const d of liste || []) {
    const v = d.total_value?.value ?? d.values?.[0]?.value;
    if (harita[d.name] && typeof v === "number") m[harita[d.name]] = v;
  }
  return m;
};
var tipi = (g) => /\/reels?\//.test(g.permalink || "") || g.media_type === "VIDEO" ? "reel" : g.media_type === "CAROUSEL_ALBUM" ? "carousel" : "post";
var satir = (g, m, tip, z) => {
  const t = istanbul(g.timestamp);
  return { ay: t.ay, i: icerikTemizle({ id: g.id, url: g.permalink, tarih: t.tarih, saat: t.saat, tip: tip || tipi(g), metin: g.caption, gorsel: g.thumbnail_url || (g.media_type === "VIDEO" ? null : g.media_url), m }, "meta", z) };
};
async function icerikCek(al3, ay, simdi, atla = /* @__PURE__ */ new Set()) {
  const L = [], uyari = [], sinir = aySiniri(ay)[0] * 1e3, m = Object.keys(ICERIK_M).join(",");
  let ic = true, sonra, sayfa = 0;
  do {
    const p = { limit: ic ? 25 : 50, ...sonra ? { after: sonra } : {} };
    let y;
    try {
      y = await al3("me/media", { ...p, fields: ALAN + (ic ? `,insights.metric(${m})` : "") });
    } catch (e) {
      if (ciddi(e) || !ic) throw e;
      ic = false;
      continue;
    }
    for (const g of y.data || []) if (istanbul(g.timestamp).ay === ay) L.push(g);
    const d = y.data || [];
    sonra = d.length && d.every((g) => Date.parse(g.timestamp) < sinir) ? null : y.paging?.next ? y.paging.cursors?.after : null;
  } while ((sonra || !ic && !sayfa) && ++sayfa < 12);
  const icerikler = [];
  let kalan = 0;
  for (const g of L) {
    let v = degerler(g.insights?.data, ICERIK_M);
    if (!Object.keys(v).length) {
      if (atla.has(g.id) || atla.has(igKodu(g.permalink))) continue;
      try {
        v = degerler(await metrikler(al3, g.id + "/insights", Object.keys(ICERIK_M), {}, uyari), ICERIK_M);
      } catch (e) {
        if (e instanceof ButceBitti) {
          kalan++;
          continue;
        }
        if (ciddi(e)) throw e;
      }
    }
    const s = satir(g, v, null, simdi).i;
    if (s) icerikler.push(s);
  }
  return { icerikler, kalan, uyari: [...new Set(uyari)] };
}
async function hikayeCek(al3, simdi) {
  const O = {};
  for (const g of (await al3("me/stories", { fields: ALAN })).data || []) {
    let v = {};
    try {
      v = degerler((await al3(g.id + "/insights", { metric: Object.keys(HIKAYE_M).join(",") })).data, HIKAYE_M);
    } catch (e) {
      if (e instanceof ButceBitti) break;
      if (ciddi(e)) throw e;
    }
    const s = satir(g, v, "story", simdi);
    if (s.i) (O[s.ay] ||= []).push(s.i);
  }
  return O;
}
var hesapSemasi = (h, z) => hesapTemizle(h, "meta", z);
var GORSEL_BOY = 14e5;
var GORSEL = /(^|\.)(cdninstagram\.com|fbcdn\.net)$/;
async function gorselAl(url, getir, butce) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || !GORSEL.test(u.hostname) || butce.ag < 1) return null;
  butce.ag--;
  try {
    const y = await getir(u.href, { redirect: "manual", signal: AbortSignal.timeout(1e4) }), t = (y.headers.get("content-type") || "").split(";")[0];
    if (!y.ok || !/^image\/(jpeg|png|webp)$/.test(t) || Number(y.headers.get("content-length") || 0) > GORSEL_BOY) {
      await y.body?.cancel().catch(() => {
      });
      return null;
    }
    const b = new Uint8Array(await y.arrayBuffer());
    if (b.length > GORSEL_BOY) return null;
    if (b.toBase64) return `data:${t};base64,${b.toBase64()}`;
    let s = "";
    for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
    return `data:${t};base64,${btoa(s)}`;
  } catch {
    return null;
  }
}

// src/rapor/sifre.js
var enc = new TextEncoder();
var yaz = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
var oku = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
var sifreHazir = (env) => typeof env?.IG_SIFRE === "string" && env.IG_SIFRE.length >= 24;
var anahtar = async (env) => crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", enc.encode("hub-ig:" + env.IG_SIFRE)), "AES-GCM", false, ["encrypt", "decrypt"]);
async function sifrele(env, metin, marka) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv: yaz(iv), g: yaz(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(marka) }, await anahtar(env), enc.encode(metin))) };
}
async function sifreCoz(env, s, marka) {
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: oku(s.iv), additionalData: enc.encode(marka) }, await anahtar(env), oku(s.g)));
  } catch {
    return null;
  }
}

// src/rapor/baglan.js
var UYGULAMA = "_uygulama";
var DONUS = "/ig/donus";
var IZIN = ["instagram_business_basic", "instagram_business_manage_insights"];
var enc2 = new TextEncoder();
var b64y = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function uygulamaAl(env, depo) {
  if (env.IG_APP_ID && env.IG_APP_SECRET) return { kimlik: String(env.IG_APP_ID), gizli: String(env.IG_APP_SECRET), ayar: env.IG_CONFIG_ID ? String(env.IG_CONFIG_ID) : null };
  const u = await depo.al("iganahtar", UYGULAMA), gizli = u && await sifreCoz(env, u.sifreli, UYGULAMA);
  return gizli ? { kimlik: u.kimlik, gizli, ayar: u.ayar || null } : null;
}
var anahtar2 = (env) => crypto.subtle.importKey("raw", enc2.encode("hub-ig-baglan:" + env.IG_SIFRE), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
async function imzala(env, veri) {
  const g = b64y(enc2.encode(JSON.stringify(veri)));
  return g + "." + b64y(await crypto.subtle.sign("HMAC", await anahtar2(env), enc2.encode(g)));
}
async function imzaCoz(env, s, tur, simdi) {
  try {
    const [g, i] = String(s || "").split(".");
    if (!await crypto.subtle.verify("HMAC", await anahtar2(env), b64(i), enc2.encode(g))) return null;
    const v = JSON.parse(new TextDecoder().decode(b64(g)));
    return v.tur === tur && v.son > simdi ? v : null;
  } catch {
    return null;
  }
}
var FB_SURUM = "v26.0";
var izinAdresi = ({ kimlik: kimlik2, ayar }, donus, durum, surum = FB_SURUM) => ayar ? `https://www.facebook.com/${surum}/dialog/oauth?` + new URLSearchParams({ client_id: kimlik2, config_id: ayar, redirect_uri: donus, response_type: "code", override_default_response_type: "true", prompt: "login", state: durum }) : "https://www.instagram.com/oauth/authorize?" + new URLSearchParams({ client_id: kimlik2, redirect_uri: donus, response_type: "code", scope: IZIN.join(","), state: durum });
var YANLIS_GIZLI = "App secret yanlış. Meta’da App settings → Basic sayfasında Show’a basıp App secret’ı yeniden kopyalayın, hub’da Diğer → Meta uygulaması alanına girin.";
async function gizliDene({ kimlik: kimlik2, gizli, getir, surum = FB_SURUM }) {
  try {
    const y = await getir(`https://graph.facebook.com/${surum}/oauth/access_token?` + new URLSearchParams({ client_id: kimlik2, client_secret: gizli, grant_type: "client_credentials" }), { signal: AbortSignal.timeout(1e4) }), no2 = (await y.json()).error?.code;
    return no2 === 1 ? YANLIS_GIZLI : no2 === 101 ? "App ID yanlış. Meta’da App settings → Basic sayfasındaki App ID’yi kopyalayın." : null;
  } catch {
    return null;
  }
}
async function koduCevir({ kimlik: kimlik2, gizli, ayar, kod, donus, simdi, getir, surum = FB_SURUM }) {
  const al3 = async (adres2, o) => {
    let y, v;
    try {
      y = await getir(adres2, { ...o, signal: AbortSignal.timeout(2e4) });
      v = await y.json();
    } catch {
      throw new MetaHata("Instagram yanıt vermedi. Biraz sonra tekrar deneyin.", 0);
    }
    if (!y.ok || v.error || v.error_type) {
      const no2 = v.error?.code ?? v.code ?? y.status;
      if (ayar && no2 === 1) throw new MetaHata(YANLIS_GIZLI + " (kod 1)", no2);
      throw new MetaHata(`Instagram bağlantıyı tamamlamadı. Meta uygulamasının kimliğini, gizli anahtarını ve dönüş adresini kontrol edip tekrar deneyin. (kod ${Number(no2) || 0})`, no2);
    }
    return v;
  };
  if (ayar) {
    const f = await al3(`https://graph.facebook.com/${surum}/oauth/access_token?` + new URLSearchParams({ client_id: kimlik2, client_secret: gizli, redirect_uri: donus, code: String(kod).replace(/#_$/, "") }));
    if (!f.access_token) throw new MetaHata("Instagram bağlantıyı tamamlamadı. Tekrar deneyin.", 0);
    return { jeton: f.access_token, fb: true, bitis: f.expires_in ? new Date(Date.parse(simdi) + f.expires_in * 1e3).toISOString() : null };
  }
  const k = await al3("https://api.instagram.com/oauth/access_token", { method: "POST", body: new URLSearchParams({ client_id: kimlik2, client_secret: gizli, grant_type: "authorization_code", redirect_uri: donus, code: String(kod).replace(/#_$/, "") }) }), b = Array.isArray(k.data) ? k.data[0] : k, izin = b?.permissions && [].concat(b.permissions).join(",");
  if (izin && !IZIN.every((x) => izin.includes(x))) throw new MetaHata("İstatistik izni verilmedi. Yeniden bağlanıp bütün izinleri açık bırakın.", 10);
  const u = await al3("https://graph.instagram.com/access_token?" + new URLSearchParams({ grant_type: "ig_exchange_token", client_secret: gizli, access_token: b?.access_token || "" }));
  if (!u.access_token) throw new MetaHata("Instagram bağlantıyı tamamlamadı. Tekrar deneyin.", 0);
  return { jeton: u.access_token, bitis: new Date(Date.parse(simdi) + (u.expires_in || 60 * 86400) * 1e3).toISOString() };
}

// src/sunucu-ek.js
var yok2 = (k, m, kod = 400) => {
  if (!k) throw new Hata(kod, m);
};
var kimlikli = (marka, ay) => marka + ":" + ay;
var bosVeri = (marka, ay) => ({ id: kimlikli(marka, ay), marka, ay, hesap: {}, icerikler: [] });
var dolu = (v) => !!v && (Object.keys(v.hesap).length > 0 || v.icerikler.length > 0 || v.reklamlar?.length > 0);
async function veriYaz(depo, marka, ay, degistir, eski) {
  for (let n = 0; n < 4; n++) {
    const e = eski !== void 0 && !n ? eski : await depo.al("raporveri", kimlikli(marka, ay)), v = { ...degistir(e || bosVeri(marka, ay)), rv: (e?.rv || 0) + 1 };
    if (!e) {
      await depo.yaz("raporveri", v);
      return v;
    }
    if (await depo.yazKosullu("raporveri", v, e.rv)) return v;
  }
  throw new Hata(409, "Bu ayın verisi az önce değişti. Tekrar deneyin.");
}
async function bagYaz(depo, b, ek) {
  const v = { ...b, ...ek, rv: (b.rv || 0) + 1 };
  return await depo.yazKosullu("iganahtar", v, b.rv) ? v : null;
}
var acikBag = (b) => b ? { hesap: b.hesap, bitis: b.bitis, zaman: b.zaman, gunluk: b.gunluk || null, hata: b.hata || null, gecmis: b.gecmis || [], reklam: b.igId ? !!b.rek?.length : null } : null;
var KURULU = "Instagram bağlantısının kurulumu eksik (IG_SIFRE). Kurulum belgesindeki rapor adımını tamamlayın.";
async function bagla({ env, depo, m, jeton, bitis, fb = jeton.startsWith("EAA"), baglayan, simdi, getir, butce, yine }) {
  const surum = env.IG_SURUM || void 0, marka = m.hesap?.replace(/^@/, "").toLowerCase();
  let b, igId = null, rek = [];
  try {
    if (fb) {
      const L = await fbHesaplari(metaIstemcisi({ jeton, fb: true, getir, butce, surum })), h = L.length === 1 ? L[0] : L.find((x) => x.username?.toLowerCase() === marka);
      yok2(h, `Bu izin birden çok hesabı kapsıyor (${L.slice(0, 8).map((x) => "@" + x.username).join(", ")}). ${marka ? `Markada @${marka} yazıyor.` : ""} Marka ayarına doğru hesap adını yazıp yeniden bağlanın.`, 409);
      igId = String(h.id);
      rek = await reklamHesaplari(metaIstemcisi({ jeton, fb: true, getir, butce, surum }));
    }
    b = await hesapBilgisi(metaIstemcisi({ jeton, hesapId: igId, getir, butce, surum }));
  } catch (e) {
    if (e instanceof Hata) throw e;
    throw new Hata(400, e.message);
  }
  yok2(b.username, "Instagram hesap adını vermedi. Hesabın profesyonel (işletme ya da içerik üretici) olduğunu kontrol edin.");
  const ad = marka;
  yok2(!ad || ad === b.username.toLowerCase() || yine, `Instagram’da açık olan hesap @${b.username}; markada @${ad} yazıyor. Doğru hesaba geçip tekrar deneyin ya da marka ayarındaki hesap adını düzeltin.`, 409);
  const buAy = istanbul(simdi).ay, kayit = { id: m.id, marka: m.id, sifreli: await sifrele(env, jeton, m.id), hesap: b.username, ...igId ? { igId, rek } : {}, bitis: igId ? bitis || null : bitis || new Date(Date.parse(simdi) + 60 * 864e5).toISOString(), zaman: simdi, yenilendi: simdi, baglayan, gecmis: [-1, -2, -3].map((n) => ayEkle2(buAy, n)), rv: 1 + Math.floor(Math.random() * 2 ** 40) };
  await depo.yaz("iganahtar", kayit);
  const g = m.hesap ? null : await depo.al("marka", m.id);
  if (g && !g.hesap) await depo.yazKosullu("marka", { ...g, hesap: b.username, rv: (g.rv || 0) + 1 }, g.rv);
  return acikBag(kayit);
}
async function gecmistenDus(depo, marka, ay) {
  for (let n = 0; n < 3; n++) {
    const b = await depo.al("iganahtar", marka);
    if (!b?.gecmis?.includes(ay) || await bagYaz(depo, b, { gecmis: b.gecmis.filter((x) => x !== ay) })) return;
  }
}
async function igYolu({ env, depo, url, cerez: cerez2, simdi = (/* @__PURE__ */ new Date()).toISOString(), getir = (...a) => fetch(...a) }) {
  const t = Date.parse(simdi), q = url.searchParams, olmadi = (mesaj, v) => ({ tamam: false, mesaj, marka: v?.m, ekip: v?.e });
  if (!sifreHazir(env)) return olmadi(KURULU);
  const u = await uygulamaAl(env, depo), donus = url.origin + DONUS, d = await imzaCoz(env, q.get(url.pathname === DONUS ? "state" : "d"), url.pathname === DONUS ? "donus" : "davet", t);
  if (!d) return olmadi("Bu bağlantının süresi dolmuş ya da eksik kopyalanmış. GRIYER’den yenisini isteyin.");
  if (!u) return olmadi("Meta uygulaması henüz tanımlanmadı.", d);
  const [m, bag] = await Promise.all([depo.al("marka", d.m), depo.al("iganahtar", d.m)]);
  if (!m || m.arsiv) return olmadi("Bu marka artık açık değil.");
  if (bag && !bag.hata && Date.parse(bag.zaman) >= d.z) return { tamam: true, mesaj: `@${bag.hesap} bağlı. Yapılacak başka bir şey yok.`, marka: d.m, ekip: d.e };
  if (url.pathname !== DONUS) {
    const n = crypto.randomUUID();
    return { git: izinAdresi(u, donus, await imzala(env, { ...d, tur: "donus", son: t + 36e5, n }), env.IG_SURUM || void 0), cerez: n };
  }
  if (!cerez2 || cerez2 !== d.n) return olmadi("Bağlantıyı açtığınız tarayıcıda tamamlamanız gerekiyor. Aynı linki yeniden açıp deneyin.", d);
  if (!q.get("code")) return olmadi("İzin verilmedi, hesap bağlanmadı. İsterseniz aynı linkle yeniden deneyebilirsiniz.", d);
  try {
    const y = await koduCevir({ ...u, kod: q.get("code"), donus, simdi, getir, surum: env.IG_SURUM || void 0 }), b = await bagla({ env, depo, m, ...y, baglayan: d.e || "Davet", simdi, getir, butce: { ag: 7 } });
    return { tamam: true, mesaj: `@${b.hesap} bağlandı.`, marka: d.m, ekip: d.e };
  } catch (e) {
    if (!(e instanceof Hata) && e.kod === void 0) {
      console.error(e.name);
      return olmadi("Bağlantı tamamlanamadı. Biraz sonra tekrar deneyin.", d);
    }
    return olmadi(e.message, d);
  }
}
var GORSEL2 = 15;
var GORSEL_TOPLAM = 8e6;
async function uret({ depo, marka, ay, simdi, veri, getir, butce, gorselSinir = GORSEL2 }) {
  const V = await depo.liste("raporveri", { marka: marka.id }), n = V.findIndex((v) => v.ay === ay);
  veri ||= V[n];
  yok2(dolu(veri), "Bu ay için veri yok. Önce Instagram’dan alın, CSV yükleyin ya da elle girin.");
  const [icerikler, teslimler, etkinlikler, donemler, eski, oncekiRapor] = await Promise.all([...["icerik", "teslim", "etkinlik", "donem"].map((t) => depo.liste(t, { marka: marka.id })), depo.al("rapor", kimlikli(marka.id, ay)), depo.al("rapor", kimlikli(marka.id, ayEkle2(ay, -1)))]);
  const hesapla = () => raporHazirla({ marka, ay, veri, gecmis: V.filter((v) => v.ay !== ay), icerikler, teslimler, etkinlikler, donemler, oncekiRapor, simdi });
  let sonuc = hesapla(), son = eski;
  if (getir) {
    const G = [];
    for (const i of sonuc.gorselGerek.slice(0, gorselSinir).map((id) => veri.icerikler.find((i2) => i2.id === id))) {
      const g = await gorselAl(i.gorsel, getir, butce);
      if (g) {
        i.gid = i.id;
        G.push(["raporgorsel", { id: marka.id + ":" + i.id, marka: marka.id, gid: i.id, g }]);
      }
    }
    if (G.length) {
      const gid = new Set(G.map((x) => x[1].gid));
      await depo.yazToplu(G);
      veri = await veriYaz(depo, marka.id, ay, (v) => ({ ...v, icerikler: v.icerikler.map((i) => gid.has(i.id) ? { ...i, gid: i.id } : i) }));
      sonuc = hesapla();
      son = void 0;
    }
  }
  delete sonuc.gorselGerek;
  for (let n2 = 0; n2 < 3; n2++) {
    const e = son === void 0 ? await depo.al("rapor", kimlikli(marka.id, ay)) : son;
    son = void 0;
    const r = { olusturma: simdi, durum: "taslak", duzen: {}, ...e || {}, id: kimlikli(marka.id, ay), marka: marka.id, ay, sonuc, guncel: simdi, rv: (e?.rv || 0) + 1 };
    if (!e) {
      await depo.yaz("rapor", r);
      return r;
    }
    if (await depo.yazKosullu("rapor", r, e.rv)) return r;
  }
  throw new Hata(409, "Rapor az önce değişti. Son hâlini görüp tekrar deneyin.");
}
async function istemci({ env, bag, getir, butce }) {
  yok2(bag, "Önce Instagram hesabını bağlayın.");
  yok2(sifreHazir(env), KURULU);
  const jeton = await sifreCoz(env, bag.sifreli, bag.marka);
  yok2(jeton, "Kayıtlı Instagram anahtarı okunamadı. Hesabı yeniden bağlayın.", 409);
  const al3 = metaIstemcisi({ jeton, hesapId: bag.igId, getir, butce, surum: env.IG_SURUM || void 0 });
  if (bag.igId && bag.rek?.length) al3.reklam = (ay, simdi) => reklamCek(al3, bag.rek, bag.igId, ay, simdi);
  al3.resim = (u) => gorselAl(u, getir, butce);
  return al3;
}
function reklamKat(eski, yeni, bugun) {
  if (eski.some((r) => r.k !== "meta")) return eski;
  return yeni.map((r) => {
    const e = eski.find((x) => x.id === r.id), m = { ...e?.m, ...Object.fromEntries(Object.entries(r.m).filter((x) => x[1] != null)) };
    return reklamTemizle({ ...r, m, okumalar: [...(e?.okumalar || []).filter((o) => o.tarih !== bugun), { tarih: bugun, m }] });
  }).filter(Boolean);
}
async function logoYaz(depo, marka, g) {
  if (!g || g.length > 12e4) return;
  const m = await depo.al("marka", marka);
  if (m && !m.logo && m.profilFoto !== g) await depo.yazKosullu("marka", { ...m, profilFoto: g, rv: (m.rv || 0) + 1 }, m.rv);
}
var eksikAy = (v, simdi) => !!v?.cekim?.bitti && v.cekim.v !== 2 && !v.hesap.erisim && [1, 2, 3].includes(dusenGun(v.ay, simdi));
async function ayCek({ depo, al: al3, marka, ay, simdi }) {
  const ilk = await depo.al("raporveri", kimlikli(marka, ay)), veri = ilk || bosVeri(marka, ay), buAy = istanbul(simdi).ay, eski = veri.cekim, gelen = [];
  const devam = eski && !eski.bitti && Date.parse(simdi) - Date.parse(eski.basla) < 36e5 * 20 && (Date.parse(eski.basla) >= kesinlesir(ay) || Date.parse(simdi) < kesinlesir(ay));
  const cekim = { v: 2, basla: devam ? eski.basla : simdi, zaman: simdi, bitti: false, hesap: devam && eski.hesap, kalan: 0 };
  let reklam = null;
  const uyari = new Set(devam ? veri.uyarilar : []);
  try {
    if (!cekim.hesap) {
      const h = await hesapCek(al3, ay, simdi);
      h.uyari.forEach((x) => uyari.add(x));
      for (const k of Object.keys(h.hesap)) if (h.hesap[k].not?.startsWith(EKSIK_AY) && veri.hesap[k]) delete h.hesap[k];
      const b = await hesapBilgisi(al3), ek = {};
      if (b.profile_picture_url) await logoYaz(depo, marka, await al3.resim(b.profile_picture_url));
      if (typeof b.followers_count === "number" && (ay === buAy || ay === ayEkle2(buAy, -1) && !veri.hesap.takipci)) h.hesap.takipci = { d: b.followers_count, ...ay === buAy ? {} : { not: istanbul(simdi).tarih.split("-").reverse().join(".") + " sayısı" } };
      if (ay >= ayEkle2(buAy, -1)) {
        const k = await kitleCek(al3, simdi);
        if (k) ek.kitle = k;
      }
      gelen.push({ hesap: hesapSemasi(h.hesap, simdi), ...ek });
      cekim.hesap = true;
    }
    const atla = new Set(devam ? veri.icerikler.filter((i) => i.z >= cekim.basla).flatMap((i) => [i.id, igKodu(i.url)]).filter(Boolean) : []), y = await icerikCek(al3, ay, simdi, atla);
    gelen.push({ icerikler: y.icerikler });
    y.uyari.forEach((x) => uyari.add(x));
    cekim.kalan = y.kalan;
    if (!y.kalan && al3.reklam) {
      const r = await al3.reklam(ay, simdi);
      r.uyari.forEach((x) => uyari.add(x));
      reklam = r.reklamlar;
    }
    cekim.bitti = !y.kalan;
  } catch (e) {
    if (!(e instanceof ButceBitti)) throw e;
  }
  return veriYaz(depo, marka, ay, (v) => ({ ...gelen.reduce(birlestirVeri, v), ...reklam ? { reklamlar: reklamKat(v.reklamlar || [], reklam, istanbul(simdi).tarih) } : {}, cekim, uyarilar: [...uyari] }), ilk);
}
var uzantilar = (env, ctx, ek = {}) => [async ({ depo, kim, yontem, p, govde, simdi, ekip, markaDenetle }) => {
  if (p[0] !== "rapor") return void 0;
  const getir = ek.getir || ((...a) => fetch(...a)), butce = { ag: 45 };
  if (yontem === "GET" && p[2] === "gorseller") {
    const r2 = await depo.al("rapor", p[1]);
    yok2(r2 && (ekip || r2.marka === kim.marka && r2.durum === "yayinda" && r2.yayin), "Aradığınız kayıt bulunamadı. Sayfayı yenileyin.", 404);
    await markaDenetle(r2.marka);
    const kim2 = (x) => (x?.slaytlar || []).flatMap((s) => s.icerikler || []).map((i) => i.g?.gid).filter(Boolean), once = (x) => [...x?.slaytlar || []].sort((a, c) => (c.id === "iyiler") - (a.id === "iyiler")), idler = [.../* @__PURE__ */ new Set([...kim2({ slaytlar: once(r2.yayin) }), ...ekip ? kim2({ slaytlar: once(r2.sonuc) }) : []])].slice(0, GORSEL2 + 3);
    const l = await Promise.all(idler.map((id) => depo.al("raporgorsel", r2.marka + ":" + id)));
    let top = 0;
    return Object.fromEntries(l.filter((x) => x && (top += x.g.length) <= GORSEL_TOPLAM).map((x) => [x.gid, x.g]));
  }
  yok2(ekip, "Aradığınız kayıt bulunamadı. Sayfayı yenileyin.", 404);
  if (yontem === "POST" && p[1] === "gorsel") {
    const m = await markaDenetle(govde.marka), e = await depo.al("raporgorsel", m.id + ":" + govde.gid), g = String(govde.g || "");
    yok2(e && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(g) && g.length < e.g.length, "Görsel küçültülemedi.");
    await depo.yaz("raporgorsel", { ...e, g });
    return { tamam: true };
  }
  const ayiDenetle = () => {
    yok2(AY.test(govde.ay || ""), "Ayı 2026-11 gibi yazın");
    yok2(govde.ay <= istanbul(simdi).ay, "Gelecek ay için veri alınamaz");
    return govde.ay;
  };
  if (yontem === "GET" && p[1] === "kaynak" && p[2]) {
    await markaDenetle(p[2]);
    const [b, V, u] = await Promise.all([depo.al("iganahtar", p[2]), depo.liste("raporveri", { marka: p[2] }), sifreHazir(env) && uygulamaAl(env, depo)]);
    return { sifreHazir: sifreHazir(env), uygulama: !!u, bag: b && { ...acikBag(b), gecmis: [.../* @__PURE__ */ new Set([...b.gecmis || [], ...V.filter((v) => eksikAy(v, simdi)).map((v) => v.ay)])] }, aylar: V.filter(dolu).map((v) => ({ ay: v.ay, hesap: v.hesap, icerik: v.icerikler.length, kaynaklar: [.../* @__PURE__ */ new Set([...Object.values(v.hesap).map((x) => x.k), ...v.icerikler.flatMap((i) => Object.values(i.m).map((x) => x[1]))])], cekim: v.cekim || null, reklamlar: v.reklamlar || [] })).sort((a, c) => c.ay.localeCompare(a.ay)) };
  }
  if (yontem === "POST" && p[1] === "bagla") {
    const m = await markaDenetle(govde.marka), jeton = String(govde.anahtar || "").trim();
    yok2(sifreHazir(env), KURULU);
    yok2(/^[\w-]{20,600}$/.test(jeton), "Anahtar eksik ya da hatalı görünüyor. Tamamını kopyalayın.");
    return bagla({ env, depo, m, jeton, baglayan: kim.ad, simdi, getir, butce, yine: govde.yine });
  }
  if (yontem === "POST" && p[1] === "uygulama") {
    yok2(sifreHazir(env), KURULU);
    const kimlik2 = String(govde.kimlik || "").trim(), gizli = String(govde.gizli || "").trim(), ayar = String(govde.ayar || "").trim();
    yok2(!ayar || /^\d{6,25}$/.test(ayar), "Yapılandırma numarası yalnız rakamlardan oluşur.");
    yok2(/^\d{6,25}$/.test(kimlik2), "Uygulama kimliği yalnız rakamlardan oluşur.");
    yok2(/^[\w-]{16,120}$/.test(gizli), "Gizli anahtar eksik ya da hatalı görünüyor. Tamamını kopyalayın.");
    const yanlis = ayar && await gizliDene({ kimlik: kimlik2, gizli, getir, surum: env.IG_SURUM || void 0 });
    yok2(!yanlis, yanlis);
    await depo.yaz("iganahtar", { id: UYGULAMA, marka: UYGULAMA, kimlik: kimlik2, ayar: ayar || null, sifreli: await sifrele(env, gizli, UYGULAMA), zaman: simdi });
    return { uygulama: true };
  }
  if (yontem === "POST" && p[1] === "davet") {
    const m = await markaDenetle(govde.marka), t = Date.parse(simdi);
    yok2(sifreHazir(env), KURULU);
    yok2(await uygulamaAl(env, depo), "Önce Meta uygulamasını tanımlayın.");
    return { yol: "/ig/bagla?d=" + await imzala(env, { tur: "davet", m: m.id, z: t, son: t + (govde.musteri ? 7 * 864e5 : 6e5), ...govde.musteri ? {} : { e: kim.ad } }) };
  }
  if (yontem === "POST" && p[1] === "ayir") {
    const m = await markaDenetle(govde.marka);
    await depo.sil("iganahtar", m.id);
    return { tamam: true };
  }
  if (yontem === "POST" && p[1] === "cek") {
    const m = await markaDenetle(govde.marka), ay = ayiDenetle(), bag = await depo.al("iganahtar", m.id), al3 = await istemci({ env, bag, getir, butce });
    try {
      const v = await ayCek({ depo, al: al3, marka: m.id, ay, simdi });
      if (bag.hata) await bagYaz(depo, bag, { hata: null });
      if (v.cekim.bitti) await gecmistenDus(depo, m.id, ay);
      return { bitti: v.cekim.bitti, kalan: v.cekim.kalan, icerik: v.icerikler.length };
    } catch (e) {
      if (e.kod === 190) await bagYaz(depo, bag, { hata: e.message });
      if (e instanceof Hata) throw e;
      if (e.kod === void 0) console.error(e);
      throw new Hata(502, e.kod !== void 0 ? e.message : "Instagram verisi okunamadı. Biraz sonra tekrar deneyin.");
    }
  }
  if (yontem === "POST" && p[1] === "veri") {
    const m = await markaDenetle(govde.marka), ay = ayiDenetle(), k = govde.k === "csv" ? "csv" : "elle";
    yok2(!govde.icerikler || Array.isArray(govde.icerikler) && govde.icerikler.length <= 2e3, "Dosyada 2.000’den çok satır var. Bölerek yükleyin.");
    const V = new Map((await depo.liste("raporveri", { marka: m.id })).map((v) => [v.ay, v])), OKUNAN = new Map(V), al3 = (a) => V.get(a) || bosVeri(m.id, a), degisen = /* @__PURE__ */ new Map();
    const koy = (a, f) => {
      V.set(a, f(al3(a)));
      degisen.set(a, [...degisen.get(a) || [], f]);
    };
    const h = hesapTemizle(govde.hesap, k, simdi);
    if (Object.keys(h).length) koy(ay, (v) => birlestirVeri(v, { hesap: h }));
    if (k === "elle") {
      for (const ad of Object.keys(HESAP)) if (govde.hesap?.[ad] === null && al3(ay).hesap[ad]?.k === "elle") koy(ay, (v) => {
        const { [ad]: _, ...hesap } = v.hesap;
        return _?.k === "elle" ? { ...v, hesap } : v;
      });
    }
    const G = {};
    let n = 0;
    for (const x of govde.icerikler || []) {
      const i = icerikTemizle(x, k, simdi);
      if (i && i.tarih <= gunu(simdi)) {
        (G[i.tarih.slice(0, 7)] ||= []).push(i);
        n++;
      }
    }
    yok2(Object.keys(G).length <= 24, "Dosya 24 aydan uzun. Bölerek yükleyin.");
    for (const [a, icerikler] of Object.entries(G)) koy(a, (v) => birlestirVeri(v, { icerikler }));
    yok2(degisen.size, "Kaydedilecek sayı yok. En az bir alan doldurun.");
    for (const a of degisen.keys()) yok2(V.get(a).icerikler.length <= 500, `${(/* @__PURE__ */ new Date(a + "-01")).toLocaleDateString("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" })} için 500’den çok gönderi var. Dosyayı kontrol edin.`);
    for (const [a, L] of degisen) await veriYaz(depo, m.id, a, (v) => L.reduce((x, f) => f(x), v), OKUNAN.get(a) || null);
    return { aylar: [...degisen.keys()].sort(), icerik: n };
  }
  if (yontem === "POST" && p[1] === "reklam") {
    const m = await markaDenetle(govde.marka), ay = ayiDenetle(), g = govde.reklam || {}, id = g.id ? String(g.id) : "r" + crypto.randomUUID().slice(0, 8);
    if (govde.sil) {
      const v2 = await veriYaz(depo, m.id, ay, (v3) => ({ ...v3, reklamlar: (v3.reklamlar || []).filter((r2) => r2.id !== String(govde.sil)) }));
      return { reklamlar: v2.reklamlar };
    }
    yok2(reklamTemizle({ ...g, id }), "Başlangıç gününü ve harcanan tutarı yazın.");
    if (g.icerik) {
      const i = await depo.al("icerik", String(g.icerik));
      yok2(i && i.marka === m.id, "Seçilen içerik bulunamadı.");
    }
    const v = await veriYaz(depo, m.id, ay, (v2) => {
      const L = v2.reklamlar || [], e = L.find((r3) => r3.id === id), bugun = gunu(simdi), r2 = reklamTemizle({ ...g, id, k: e?.k, okumalar: g.okumalar || [...(e?.okumalar || []).filter((o) => o.tarih !== bugun), { tarih: bugun, m: g.m }] });
      yok2(e || L.length < 20, "Bir aya en çok 20 reklam girilir.");
      return { ...v2, reklamlar: e ? L.map((x) => x.id === id ? r2 : x) : [...L, r2] };
    });
    return { reklamlar: v.reklamlar };
  }
  if (yontem === "POST" && p[1] === "uret") {
    const m = await markaDenetle(govde.marka);
    return uret({ depo, marka: m, ay: ayiDenetle(), simdi, getir, butce });
  }
  const r = p[1] && await depo.al("rapor", p[1]);
  yok2(r, "Rapor bulunamadı; silinmiş olabilir. Sayfayı yenileyin.", 404);
  await markaDenetle(r.marka);
  const yaz2 = async (y) => {
    const v = { ...y, rv: (r.rv || 0) + 1 };
    yok2(await depo.yazKosullu("rapor", v, r.rv), "Rapor az önce değişti. Son hâlini görüp tekrar deneyin.", 409);
    return v;
  };
  if (yontem === "PUT") {
    const d = { ...r.duzen }, sinirli = (o, n) => Object.fromEntries(Object.entries(o || {}).slice(0, 80).map(([k, v]) => [k.slice(0, 40), n(v)]).filter((x) => x[1] != null)), metin = (u) => (v) => v == null || v === "" ? null : String(v).slice(0, u);
    if (govde.sira) d.sira = [].concat(govde.sira).map(String).slice(0, 30);
    if (govde.gizli) d.gizli = Object.fromEntries(Object.entries({ ...d.gizli, ...sinirli(govde.gizli, (v) => !!v) }));
    for (const [ad, u] of [["baslik", 240], ["yorum", 700]]) if (govde[ad]) d[ad] = Object.fromEntries(Object.entries({ ...d[ad], ...Object.fromEntries(Object.entries(govde[ad]).slice(0, 30).map(([k, v]) => [k.slice(0, 40), metin(u)(v)])) }).filter((x) => x[1]));
    if (govde.cumle) {
      d.cumle = { ...d.cumle };
      for (const [k, v] of Object.entries(govde.cumle).slice(0, 80)) {
        if (!v) delete d.cumle[k];
        else d.cumle[k.slice(0, 60)] = { ...v.metin != null ? { metin: String(v.metin).slice(0, 600), asil: String(v.asil || "").slice(0, 600) } : {}, ...v.gizli ? { gizli: true } : {} };
      }
    }
    if (govde.plan) {
      const I = new Set((await depo.liste("icerik", { marka: r.marka })).map((i) => i.id));
      d.plan = { ...d.plan };
      for (const [k, v] of Object.entries(govde.plan).slice(0, 10)) d.plan[k.slice(0, 40)] = [].concat(v || []).map(String).filter((id) => I.has(id)).slice(0, 12);
    }
    if (Array.isArray(govde.secim)) d.secim = govde.secim.slice(0, 3).filter((x) => x?.id).map((x) => ({ id: String(x.id).slice(0, 80), neden: String(x.neden || "").trim().slice(0, 160) }));
    if ("tabloGizli" in govde) d.tabloGizli = !!govde.tabloGizli;
    return yaz2({ ...r, duzen: d, ..."icNot" in govde ? { icNot: String(govde.icNot || "").slice(0, 4e3) } : {}, guncel: simdi });
  }
  if (yontem === "POST" && p[2] === "yayimla") {
    yok2(!r.sonuc.kismi || govde.yine, "Ay henüz bitmedi; sayılar değişecek. Yayımlamayı yeniden açıp “Ay bitmeden yayımla”yı seçin.", 409);
    const aylar = (await depo.liste("rapor", { marka: r.marka })).filter((x) => x.durum === "yayinda").map((x) => x.ay);
    return yaz2({ ...r, durum: "yayinda", yayin: yayinKopyasi(r, simdi, aylar), yayimlayan: kim.ad, guncel: simdi });
  }
  if (yontem === "POST" && p[2] === "geri") return yaz2({ ...r, durum: "taslak", guncel: simdi });
  if (yontem === "DELETE") {
    yok2(r.durum !== "yayinda", "Rapor yayında. Silmek için önce yayından kaldırın.", 409);
    await depo.sil("rapor", r.id);
    return { tamam: true };
  }
  throw new Hata(404, "Aradığınız kayıt bulunamadı. Sayfayı yenileyin.");
}];
function sayan(depo, b) {
  const s = { ...depo };
  for (const ad of ["al", "liste", "yaz", "yazKosullu", "sil"]) s[ad] = (...a) => {
    b.db--;
    return depo[ad](...a);
  };
  s.yazToplu = (l) => {
    b.db -= l.length;
    return depo.yazToplu(l);
  };
  return s;
}
async function zamanli(env, ek = {}) {
  if (!env.DB && !ek.depo) return { atlandi: "veritabanı yok" };
  if (!sifreHazir(env)) return { atlandi: "IG_SIFRE yok" };
  const simdi = ek.simdi || (/* @__PURE__ */ new Date()).toISOString(), { tarih, ay: buAy } = istanbul(simdi), gun = +tarih.slice(8), onceki = ayEkle2(buAy, -1), butce = { ag: 45, db: 46 }, getir = ek.getir || ((...a) => fetch(...a));
  const depo = sayan(ek.depo || d1Depo(env.DB), butce), sonuc = { gunluk: [], rapor: [], hata: [], kaldi: [] };
  const M = new Map((await depo.liste("marka")).map((m) => [m.id, m])), B = (await depo.liste("iganahtar")).filter((b) => M.has(b.marka) && !M.get(b.marka).arsiv), hazir = [];
  const son = (b) => [b.gunluk || "", b.denendi || ""].sort()[1];
  B.sort((a, c) => son(a).localeCompare(son(c)));
  const pencere = gun >= 3 && gun <= 12, pay = pencere && gun >= 6 && B.some((b) => b.rapor !== onceki) ? { ag: 28, db: 30 } : { ag: 0, db: 0 };
  for (const ilk of B) {
    let b = ilk;
    if (butce.db < 2) {
      sonuc.kaldi.push(b.marka);
      continue;
    }
    try {
      let al3 = await istemci({ env, bag: b, getir, butce });
      if (Date.parse(simdi) - Date.parse(b.gunluk || 0) > 5 * 36e5) {
        if (butce.ag < 6 + pay.ag || butce.db < 8 + pay.db) {
          sonuc.kaldi.push(b.marka);
          if (pay.ag) hazir.push({ b, al: al3 });
          continue;
        }
        if (!b.igId && Date.parse(b.bitis) - Date.parse(simdi) < 25 * 864e5 && Date.parse(simdi) - Date.parse(b.yenilendi) > 25 * 36e5) {
          const j = await jetonYenile(al3, simdi);
          if (j) {
            const y2 = await bagYaz(depo, b, { sifreli: await sifrele(env, j.jeton, b.marka), bitis: j.bitis, yenilendi: simdi });
            if (!y2) continue;
            b = y2;
            al3 = await istemci({ env, bag: b, getir, butce });
          }
        }
        const h = await hesapBilgisi(al3), H = await hikayeCek(al3, simdi), D = {};
        if (typeof h.followers_count === "number") {
          D[buAy] = { hesap: hesapSemasi({ takipci: h.followers_count }, simdi) };
          if (gun === 1) D[onceki] = D[buAy];
        }
        for (const [a, icerikler] of Object.entries(H)) D[a] = { ...D[a], icerikler };
        for (const [a, d] of Object.entries(D)) await veriYaz(depo, b.marka, a, (v) => birlestirVeri(v, d));
        const y = await bagYaz(depo, b, { hesap: h.username || b.hesap, gunluk: simdi, hata: null });
        if (!y) continue;
        b = y;
        sonuc.gunluk.push(b.marka);
      }
      hazir.push({ b, al: al3 });
    } catch (e) {
      sonuc.hata.push({ marka: b.marka, hata: e.message });
      if (butce.db > 0 && !(e instanceof ButceBitti)) await bagYaz(depo, b, { hata: e.message, denendi: simdi });
    }
  }
  if (pencere) for (const { b, al: al3 } of hazir.filter((x) => x.b.rapor !== onceki).sort((a, c) => (a.b.denendi || "").localeCompare(c.b.denendi || ""))) {
    if (butce.ag < 12 || butce.db < 22) {
      sonuc.kaldi.push(b.marka);
      continue;
    }
    try {
      const v = await depo.al("raporveri", kimlikli(b.marka, onceki));
      const tam = cekimKesin(v?.cekim, onceki);
      if (tam && v.cekim.taslak) {
        await bagYaz(depo, b, { rapor: onceki });
        continue;
      }
      const y = tam ? v : await ayCek({ depo, al: al3, marka: b.marka, ay: onceki, simdi });
      if (!y.cekim.bitti) {
        sonuc.kaldi.push(b.marka);
        continue;
      }
      const r = await depo.al("rapor", kimlikli(b.marka, onceki));
      if (r?.durum !== "yayinda" && dolu(y)) {
        await uret({ depo, marka: M.get(b.marka), ay: onceki, simdi, getir, butce, gorselSinir: Math.max(0, Math.min(GORSEL2, butce.ag - 12, butce.db - 14)) });
        sonuc.rapor.push(b.marka);
      }
      await veriYaz(depo, b.marka, onceki, (v2) => ({ ...v2, cekim: { ...v2.cekim, taslak: true } }));
      await bagYaz(depo, b, { rapor: onceki, denendi: null });
    } catch (e) {
      sonuc.hata.push({ marka: b.marka, hata: e.message });
      if (butce.db > 0 && !(e instanceof ButceBitti)) await bagYaz(depo, b, { hata: e.message, denendi: simdi });
    }
  }
  for (const { b } of hazir) for (const ay of [-2, -3].map((n) => ayEkle2(buAy, n)).filter((a) => [1, 2, 3].includes(dusenGun(a, simdi)))) {
    if (butce.ag < 16 || butce.db < 16) continue;
    try {
      if (eksikAy(await depo.al("raporveri", kimlikli(b.marka, ay)), simdi)) await ayCek({ depo, al: await istemci({ env, bag: b, getir, butce }), marka: b.marka, ay, simdi });
    } catch (e) {
      if (!(e instanceof ButceBitti)) sonuc.hata.push({ marka: b.marka, hata: e.message });
    }
  }
  for (const { b } of hazir) {
    const son2 = await (butce.db >= 16 && b.gecmis?.length ? depo.al("iganahtar", b.marka) : null), ay = son2?.gecmis?.[0];
    if (!ay || butce.ag < 16 || ay === onceki && butce.db < 22) continue;
    try {
      const v = await depo.al("raporveri", kimlikli(b.marka, ay)), y = cekimKesin(v?.cekim, ay) ? v : await ayCek({ depo, al: await istemci({ env, bag: son2, getir, butce }), marka: b.marka, ay, simdi });
      if (!y.cekim.bitti) continue;
      if (ay === onceki && cekimKesin(y.cekim, ay) && dolu(y) && !await depo.al("rapor", kimlikli(b.marka, ay))) {
        await uret({ depo, marka: M.get(b.marka), ay, simdi, getir, butce, gorselSinir: Math.max(0, Math.min(GORSEL2, butce.ag - 2, butce.db - 14)) });
        sonuc.rapor.push(b.marka);
      }
      await bagYaz(depo, son2, { gecmis: son2.gecmis.filter((x) => x !== ay) });
    } catch (e) {
      if (!(e instanceof ButceBitti)) {
        sonuc.hata.push({ marka: b.marka, hata: e.message });
        if (butce.db > 0) await bagYaz(depo, son2, { hata: e.message, denendi: simdi });
      }
    }
  }
  return sonuc;
}

// src/ics.js
var AY2 = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
var ayAdi = (ay) => AY2[ay.slice(5) - 1];
var TUR3 = { workshop: "Workshop", sunum: "Sunum", toplanti: "Toplantı", cekim: "Çekim" };
var kac = (t) => String(t || "").replace(/\\/g, "\\\\").replace(/[;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
var katla = (s) => {
  const B = new TextEncoder(), L = [""];
  let n = 0;
  for (const c of s) {
    const b = B.encode(c).length;
    if (n + b > 73) {
      L.push(" ");
      n = 1;
    }
    L[L.length - 1] += c;
    n += b;
  }
  return L.join("\r\n");
};
function sonTarihler(b, bugun, ekip) {
  const L = [], m = b.marka, D = b.donemler || [], on = ekip ? m.ad + ": " : "GRIYER: ", ekle = (id, tarih, ad, ek) => tarih && L.push({ id: `${m.id}-${id}`, tarih, ad: on + ad, ...ek });
  const P = paketler({ icerikler: b.icerikler, donemler: D, hazirlanan: acilanAylar(m, D, bugun) }, bugun);
  for (const p of P.filter((p2) => p2.ay >= bugun.slice(0, 7) && !["tamam", "yayin"].includes(p2.hal))) {
    const d = D.find((x) => x.ay === p.ay), t = tarihler(m, p.ay, d), a = ayAdi(p.ay), g = dongu(p, { marka: m, donem: d, bugun });
    if (p.hal === "onay") ekle(p.ay + "-donus", g.son, ekip ? `${a} için müşteri dönüşü` : `${a} paketi için son gün`);
    else if (p.hal === "revizyon") ekle(p.ay + "-revizyon", g.son, ekip ? `${a} revizyonu gidiyor` : `${a} revizyonu geliyor`);
    else if (p.hal === "hazirlik" && t) {
      if (ekip) {
        ekle(p.ay + "-iste", t.iste, `${a} notlarını isteyin`);
        ekle(p.ay + "-ic", t.ic, `${a} iç bitiş`);
      }
      ekle(p.ay + "-kilit", t.kilit, ekip ? `${a} notları kapanıyor` : `${a} için notlarınızın son günü`);
      ekle(p.ay + "-teslim", t.teslim, ekip ? `${a} teslimi` : `${a} paketi onayınıza geliyor`);
      if (!ekip) ekle(p.ay + "-donus", donusSonu(m, t.teslim), `${a} paketi için son gün`);
    }
  }
  for (const i of b.icerikler) if (i.tarih && i.tarih >= gunEkle(bugun, -30) && ["onayli", "yayinda"].includes(i.durum)) ekle("y-" + i.id, i.tarih, (ekip ? "" : "Yayın, ") + i.baslik, i.saat ? { saat: i.saat } : {});
  for (const x of b.bulusmalar || []) ekle("b-" + x.id, x.tarih, `${TUR3[x.tur] || "Toplantı"}, ${x.ad}`, x.saat ? { saat: x.saat, dakika: x.tur === "cekim" ? 240 : 60 } : {});
  for (const x of b.etkinlikler || []) if (x.tarih) ekle("e-" + x.id, x.tarih, x.ad, { bitis: x.bitis, not: x.yer });
  return L;
}
function icsYaz(ad, olaylar, simdi) {
  const g = (t) => t.replace(/-/g, ""), damga = simdi.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const utc = (t, s, dk = 0) => new Date(Date.parse(`${t}T${s}:00+03:00`) + dk * 6e4).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GRIYER//Hub//TR",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:" + kac(ad),
    "REFRESH-INTERVAL;VALUE=DURATION:PT6H",
    "X-PUBLISHED-TTL:PT6H",
    ...olaylar.flatMap((o) => ["BEGIN:VEVENT", `UID:${o.id}@griyer-hub`, "DTSTAMP:" + damga, ...o.saat && /^\d\d:\d\d$/.test(o.saat) ? ["DTSTART:" + utc(o.tarih, o.saat), "DTEND:" + utc(o.tarih, o.saat, o.dakika || 15)] : ["DTSTART;VALUE=DATE:" + g(o.tarih), "DTEND;VALUE=DATE:" + g(gunEkle(o.bitis || o.tarih, 1))], "SUMMARY:" + kac(o.ad), ...o.not ? ["DESCRIPTION:" + kac(o.not)] : [], "TRANSP:TRANSPARENT", "END:VEVENT"]),
    "END:VCALENDAR",
    ""
  ].map(katla).join("\r\n");
}

// src/plan.js
var cozHtml = (s) => s.replace(/<[^>]+>/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();
function klasorCoz(h) {
  if (!/flip-entries|class="flip-/.test(h)) return null;
  const l = [];
  for (const b of h.split('<div class="flip-entry"').slice(1)) {
    const id = (b.match(/id="entry-([\w-]+)"/) || [])[1], ad = (b.match(/flip-entry-title">([\s\S]*?)<\/div>/) || [])[1];
    if (id && ad) l.push({ id, ad: cozHtml(ad).normalize("NFC"), klasor: /drive\/folders\//.test((b.match(/href="([^"]+)"/) || [])[1] || "") });
  }
  return { ad: cozHtml((h.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || ""), l };
}

// src/plan-sunucu.js
var ID = /^[\w-]{15,100}$/;
var KAPALI = "Klasör açılamadı. Drive’da paylaşımı “Bağlantıya sahip olan herkes, görüntüleyebilir” yapıp tekrar deneyin.";
async function klasor(id) {
  let y;
  try {
    y = await fetch(`https://drive.google.com/embeddedfolderview?id=${id}`, { redirect: "manual", headers: { "accept-language": "tr" }, signal: AbortSignal.timeout(12e3) });
  } catch {
    throw new Hata(502, "Drive yanıt vermedi. Biraz sonra tekrar deneyin.");
  }
  const k = y.ok ? klasorCoz(await y.text()) : null;
  if (!k) throw new Hata(y.status >= 500 || y.status === 429 ? 502 : 400, y.status >= 500 || y.status === 429 ? "Drive yanıt vermedi. Biraz sonra tekrar deneyin." : KAPALI);
  return k;
}
var utf8 = (s) => {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0))).normalize("NFC");
  } catch {
    return s;
  }
};
async function pdf(id, parca2) {
  let y;
  try {
    y = await fetch(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, { headers: /^bytes=\d+-\d*$/.test(parca2 || "") ? { range: parca2 } : {}, signal: AbortSignal.timeout(9e4) });
  } catch {
    throw new Hata(502, "Plan dosyası Drive’dan indirilemedi. Tekrar deneyin.");
  }
  const ad = y.headers.get("content-disposition") || "";
  if (!y.ok || !ad) {
    await y.body?.cancel();
    throw new Hata(400, "Plan dosyası açılamadı. Paylaşımının “Bağlantıya sahip olan herkes” olduğunu kontrol edin.");
  }
  if (!/\.pdf"?\s*(;|$)/i.test(ad)) {
    await y.body?.cancel();
    throw new Hata(400, "Plan dosyası PDF olmalı.");
  }
  const gec = Object.fromEntries(["content-length", "content-range", "accept-ranges"].filter((k) => y.headers.get(k)).map((k) => [k, y.headers.get(k)]));
  return new Response(y.body, { status: y.status === 206 ? 206 : 200, headers: { ...gec, "content-type": "application/octet-stream", "content-disposition": "attachment", "cache-control": "no-store", "x-content-type-options": "nosniff", "x-ad": encodeURIComponent(utf8((ad.match(/filename="([^"]+)"/) || [])[1] || "")) } });
}
async function planApi(env, kim, yontem, yol, govde, url, depo, parca2) {
  if (!/^(plan\/(klasor|pdf)|gorsel)$/.test(yol)) return null;
  if (kim.rol !== "ekip") throw new Hata(404, "Aradığınız kayıt bulunamadı. Sayfayı yenileyin.");
  if (yol === "gorsel") {
    if (yontem !== "POST") return null;
    if (!await depo.al("marka", govde.marka)) throw new Hata(404, "Marka bulunamadı.");
    const v = String(govde.veri || "");
    if (!/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(v)) throw new Hata(400, "Yalnız JPEG görsel yüklenebilir.");
    if (v.length > 18e5) throw new Hata(413, "Görsel çok büyük.");
    const id2 = kimlik(24);
    await env.DB.prepare("INSERT INTO gorsel(id,marka,veri,guncel) VALUES(?,?,?,?)").bind(id2, govde.marka, v, (/* @__PURE__ */ new Date()).toISOString()).run();
    return { url: `${url.origin}/g/${id2}.jpg` };
  }
  const id = url.searchParams.get("id") || "";
  if (yontem !== "GET" || !ID.test(id)) throw new Hata(400, "Drive linki okunamadı.");
  return yol === "plan/klasor" ? klasor(id) : pdf(id, parca2);
}
var coz = (v) => {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(v);
  const s = atob(v), b = new Uint8Array(s.length);
  for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
  return b;
};
async function gorselVer(env, id) {
  const s = await env.DB?.prepare("SELECT veri FROM gorsel WHERE id=?").bind(id).first().catch(() => null);
  if (!s) return new Response("Görsel bulunamadı", { status: 404 });
  const b = coz(s.veri);
  return new Response(b, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff", "x-robots-tag": "noindex", "content-security-policy": "default-src 'none'" } });
}

// src/video.js
var ILK = 262144;
var SON2 = 4e6;
var BAS_SINIR = 13e5;
var yazi = new TextDecoder("latin1");
var adres = (id, rk) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t${rk ? "&resourcekey=" + rk : ""}`;
var b642 = (b) => {
  if (b.toBase64) return b.toBase64();
  let s = "";
  for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return btoa(s);
};
var coz2 = (v) => Uint8Array.fromBase64 ? Uint8Array.fromBase64(v) : Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
var goru = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
function* kutular(b, p, son, toplam2 = son) {
  const g = goru(b);
  while (p + 8 <= Math.min(son, b.length)) {
    let n = g.getUint32(p), ic = p + 8;
    if (n === 1) {
      if (p + 16 > b.length) return;
      n = Number(g.getBigUint64(p + 8));
      ic = p + 16;
    } else if (n === 0) n = toplam2 - p;
    if (n < ic - p) return;
    yield { tur: yazi.decode(b.subarray(p + 4, p + 8)), bas: p, ic, son: p + n };
    p += n;
  }
}
var bul = (b, k, ...yol) => yol.reduce((x, t) => {
  if (x) {
    for (const y of kutular(b, x.ic, x.son)) if (y.tur === t) return y;
  }
  return null;
}, k);
function moovOku(m) {
  const g = goru(m), kok = [...kutular(m, 0, m.length)][0], y = {};
  if (kok?.tur !== "moov") return y;
  let gk = "", sk = "";
  for (const k of kutular(m, kok.ic, kok.son)) {
    if (k.tur === "mvhd") {
      const v = m[k.ic], o = g.getUint32(k.ic + (v ? 20 : 12)), s = v ? Number(g.getBigUint64(k.ic + 24)) : g.getUint32(k.ic + 16);
      if (o && s) y.sure = Math.round(s / o * 10) / 10;
    }
    if (k.tur !== "trak") continue;
    const h = bul(m, k, "mdia", "hdlr"), t = bul(m, k, "tkhd"), d = bul(m, k, "mdia", "minf", "stbl", "stsd");
    if (!h || !d) continue;
    const cins = yazi.decode(m.subarray(h.ic + 8, h.ic + 12)), kod = yazi.decode(m.subarray(d.ic + 12, d.ic + 16));
    if (cins === "soun") sk ||= kod;
    if (cins === "vide" && t && !gk) {
      gk = kod;
      const q = t.ic + (m[t.ic] ? 52 : 40), w = g.getUint32(q + 36) >>> 16, b = g.getUint32(q + 40) >>> 16, yan = g.getInt32(q) === 0 && g.getInt32(q + 4) !== 0;
      if (w && b) y.oran = yan ? `${b}/${w}` : `${w}/${b}`;
    }
  }
  y.kod = [/^(avc[13]|av01|vp0[89])$/.test(gk) ? "" : /^(hvc1|hev1)$/.test(gk) ? "hevc" : "yok", !sk || /^(mp4a|\.mp3|Opus)$/.test(sk) ? "" : "pcm"].filter(Boolean).join("+");
  return y;
}
function moovKaydir(m, bas2, son, kay) {
  const y = m.slice(), g = goru(y), gez = (k) => {
    for (const x of kutular(y, k.ic, k.son)) {
      if (["trak", "mdia", "minf", "stbl"].includes(x.tur)) gez(x);
      else if (x.tur === "stco" || x.tur === "co64") {
        const uz = x.tur === "co64", n = g.getUint32(x.ic + 4);
        for (let i = 0, p = x.ic + 8; i < n; i++, p += uz ? 8 : 4) {
          const v = uz ? Number(g.getBigUint64(p)) : g.getUint32(p);
          if (v >= bas2 && v < son) uz ? g.setBigUint64(p, BigInt(v + kay)) : g.setUint32(p, v + kay);
        }
      }
    }
  };
  gez([...kutular(y, 0, y.length)][0]);
  return y;
}
async function parca(getir, id, rk, a, b) {
  const y = await getir(adres(id, rk), { headers: { range: `bytes=${a}-${b ?? ""}` }, redirect: "follow" }), ad = y.headers.get("content-disposition") || "", boy = +(y.headers.get("content-range")?.split("/")[1] || 0);
  if (!y.ok || !ad) {
    await y.body?.cancel();
    return null;
  }
  return { y, boy, ad, tip: y.headers.get("content-type") || "", son: y.headers.get("last-modified") || "" };
}
async function kunyeCikar(getir, id, rk) {
  const p = await parca(getir, id, rk, 0, ILK - 1);
  if (!p) return null;
  const uz = (p.ad.match(/\.(\w{2,5})"?\s*(?:;|$)/) || [])[1]?.toLowerCase() || "", k = { id, boy: p.boy, son: p.son };
  k.cins = /^video\//.test(p.tip) || /^(mp4|mov|m4v|webm)$/.test(uz) ? "video" : /^image\//.test(p.tip) || /^(jpe?g|png|webp|gif|heic)$/.test(uz) ? "gorsel" : "diger";
  if (k.cins !== "video" || p.y.status !== 206 || !p.boy) {
    await p.y.body?.cancel();
    return k;
  }
  let b = new Uint8Array(await p.y.arrayBuffer()), taban = 0, x = null, ftyp = 0, yer = 0;
  if (yazi.decode(b.subarray(4, 8)) !== "ftyp") return { ...k, kod: uz === "webm" ? "" : "yok" };
  for (let n2 = 0; n2 < 2 && !x; n2++) {
    for (const q of kutular(b, 0, p.boy - taban)) {
      if (q.tur === "ftyp") ftyp = q.son;
      yer = taban + q.son;
      if (q.tur === "moov") {
        x = q;
        break;
      }
    }
    if (x || yer >= p.boy) break;
    const s = await parca(getir, id, rk, yer, Math.min(p.boy, yer + SON2) - 1);
    if (!s) return k;
    b = new Uint8Array(await s.y.arrayBuffer());
    taban = yer;
  }
  if (!x) return k;
  const bas2 = taban + x.bas, n = x.son - x.bas;
  let m = b.subarray(x.bas, x.son);
  if (m.length < n) {
    if (n > BAS_SINIR) return { ...k, ...moovOku(m) };
    const s = await parca(getir, id, rk, bas2, bas2 + n - 1);
    if (!s) return k;
    m = new Uint8Array(await s.y.arrayBuffer());
    if (m.length !== n) return k;
  }
  Object.assign(k, moovOku(m));
  if (n > BAS_SINIR || ftyp > ILK) return k;
  if (taban) {
    const f = new Uint8Array(await (await parca(getir, id, rk, 0, ftyp - 1)).y.arrayBuffer()), y = new Uint8Array(ftyp + n);
    y.set(f);
    y.set(moovKaydir(m, ftyp, bas2, n), ftyp);
    return { ...k, kay: [ftyp, bas2, n], bas: b642(y) };
  }
  return { ...k, bas: b642(b.subarray(0, x.son)) };
}
function parcala(k, H, a, b) {
  const [f, m, n] = k.kay || [H, k.boy, 0], y = [], ekle = (x, s, t, fark2) => {
    const p = Math.max(a, s), q = Math.min(b, t - 1);
    if (p <= q) y.push({ [x]: [p - fark2, q - fark2] });
  };
  ekle("bas", 0, H, 0);
  ekle("uzak", H, m + n, n);
  if (n) ekle("uzak", m + n, k.boy, 0);
  return y;
}
function aralik(h, boy) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(h || "");
  if (!m || !m[1] && !m[2]) return null;
  const a = m[1] ? +m[1] : Math.max(0, boy - m[2]), b = m[1] && m[2] ? Math.min(+m[2], boy - 1) : boy - 1;
  return a > b || a >= boy ? false : [a, b];
}
var bellek = /* @__PURE__ */ new Map();
var DK = 6e5;
var sakla = (k, v) => {
  bellek.delete(k);
  bellek.set(k, { v, t: Date.now() });
  if (bellek.size > 60) bellek.delete(bellek.keys().next().value);
  return v;
};
var al2 = (k) => {
  const x = bellek.get(k);
  return x && Date.now() - x.t < DK ? x.v : null;
};
var alanlar = (k) => ({ cins: k.cins, oran: k.oran || null, sure: k.sure || null, kod: k.kod || null, hiz: k.sure ? Math.round(k.boy * 8e-6 / k.sure) || 1 : null });
async function olc(env, depo, getir, url, marka) {
  const c = baglantiCoz(url);
  if (c?.tur !== "drive") return null;
  const k = await kunyeCikar(getir, c.id, rkOf(url)).catch(() => null), a = k && alanlar(k);
  if (k?.cins === "video") await depo.yaz("video", { ...k, marka });
  await env.DB.prepare("UPDATE kayit SET veri=json_patch(veri,?) WHERE tur='teslim' AND json_extract(veri,'$.url')=?").bind(JSON.stringify(a ? { ...a, olcum: null } : { olcum: (/* @__PURE__ */ new Date()).toISOString() }), url).run();
  bellek.clear();
  return k;
}
var rkOf = (u) => {
  try {
    const v = new URL(u).searchParams.get("resourcekey") || "";
    return /^[\w-]+$/.test(v) ? v : "";
  } catch {
    return "";
  }
};
async function hazirla(env, depo, getir, marka) {
  const dun = new Date(Date.now() - 864e5).toISOString(), T = (await depo.liste("teslim", { marka })).filter((t) => !t.cins && !(t.olcum > dun) && baglantiCoz(t.url)?.tur === "drive"), U = [...new Set(T.map((t) => t.url))], S = U.slice(0, 4);
  const K = new Map(await Promise.all(S.map(async (u) => [u, await olc(env, depo, getir, u, marka)])));
  return { kalan: U.length - S.length, teslimler: T.filter((t) => K.get(t.url)).map((t) => ({ id: t.id, ...alanlar(K.get(t.url)) })) };
}
async function videoVer(env, depo, r, ctx, teslim, dosya, getir = (...a) => fetch(...a)) {
  const ek = { "cache-control": "no-store", "x-content-type-options": "nosniff", "x-robots-tag": "noindex" }, red = (kod, s) => new Response(s, { status: kod, headers: ek });
  if (!env.DB || !["GET", "HEAD"].includes(r.method)) return red(405, "Desteklenmiyor");
  const uyar = (x) => x && baglantiCoz(x.url)?.id === dosya;
  let t = al2("t" + teslim);
  if (!uyar(t)) t = sakla("t" + teslim, await depo.al("teslim", teslim));
  if (!uyar(t)) {
    bellek.delete("t" + teslim);
    return red(404, "Video bulunamadı");
  }
  const yukle = (v) => v && sakla("v" + dosya, { ...v, bas: v.bas ? coz2(v.bas) : new Uint8Array() });
  let k = al2("v" + dosya) || yukle(await depo.al("video", dosya));
  if (!k) {
    const y = await olc(env, depo, getir, t.url, t.marka);
    if (!y) return red(502, "Drive videoyu vermedi");
    if (y.cins !== "video" || !y.boy) return red(415, "Bu dosya video değil");
    k = yukle(y);
  }
  const surum = `"${dosya.slice(0, 12)}-${k.boy}-${Date.parse(k.son) || 0}"`, ist = r.headers.get("if-range") && r.headers.get("if-range") !== surum ? null : aralik(r.headers.get("range"), k.boy);
  const bas2 = { "content-type": "video/mp4", "accept-ranges": "bytes", etag: surum, "cache-control": "private, max-age=86400", "x-content-type-options": "nosniff", "x-robots-tag": "noindex", "cross-origin-resource-policy": "same-origin", "content-security-policy": "default-src 'none'" };
  if (ist === false) return new Response(null, { status: 416, headers: { ...ek, "content-range": `bytes */${k.boy}` } });
  if (!ist && r.headers.get("if-none-match") === surum) return new Response(null, { status: 304, headers: bas2 });
  const [a, b] = ist || [0, k.boy - 1], n = b - a + 1, durum = { status: ist ? 206 : 200, headers: { ...bas2, "content-length": String(n), ...ist ? { "content-range": `bytes ${a}-${b}/${k.boy}` } : {} } };
  if (r.method === "HEAD") return new Response(null, durum);
  const P = parcala(k, k.bas.length, a, b), uzak = async ([x, y]) => {
    const p = await parca(getir, dosya, rkOf(t.url), x, y);
    if (p && p.y.status === 206 && p.boy === k.boy && p.son === k.son) return p.y.body;
    await p?.y.body?.cancel();
    if (p) {
      await depo.sil("video", dosya);
      bellek.delete("v" + dosya);
    }
    return null;
  };
  if (P.length === 1) {
    if (P[0].bas) return new Response(k.bas.slice(P[0].bas[0], P[0].bas[1] + 1), durum);
    const g = await uzak(P[0].uzak);
    return g ? new Response(g, durum) : red(502, "Drive videoyu vermedi");
  }
  const { readable, writable } = globalThis.FixedLengthStream ? new FixedLengthStream(n) : new TransformStream(), ilk = P.find((x) => x.uzak), govde = uzak(ilk.uzak);
  govde.catch(() => {
  });
  const akit = (async () => {
    try {
      for (const x of P) {
        if (x.bas) {
          const w = writable.getWriter();
          await w.write(k.bas.slice(x.bas[0], x.bas[1] + 1));
          w.releaseLock();
          continue;
        }
        const g = await (x === ilk ? govde : uzak(x.uzak));
        if (!g) throw new Error("Drive");
        await g.pipeTo(writable, { preventClose: true, preventAbort: true });
      }
      await writable.close();
    } catch (e) {
      govde.then((g) => g && !g.locked && g.cancel()).catch(() => {
      });
      await writable.abort(e).catch(() => {
      });
    }
  })();
  ctx?.waitUntil?.(akit);
  return new Response(readable, durum);
}

// src/worker.js
var json = (v, durum = 200, ek = {}) => new Response(JSON.stringify(v), { status: durum, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...ek } });
var enc3 = new TextEncoder();
var b643 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
var b64y2 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var cerez = (r, ad) => (r.headers.get("cookie") || "").split(/;\s*/).map((x) => x.split("=")).find((x) => x[0] === ad)?.[1];
var jwks = { zaman: 0, takim: "", keys: [] };
async function anahtarlar(kok, kid) {
  const yas = Date.now() - jwks.zaman, ayni2 = jwks.takim === kok;
  if (!ayni2 || yas > 36e5 || yas > 6e4 && !jwks.keys.some((k) => k.kid === kid)) {
    const y = await (await fetch(kok + "/cdn-cgi/access/certs")).json();
    if (Array.isArray(y.keys)) jwks = { zaman: Date.now(), takim: kok, keys: y.keys };
  }
  return jwks.takim === kok ? jwks.keys : [];
}
async function accessKimligi(r, env) {
  const jeton = r.headers.get("cf-access-jwt-assertion") || cerez(r, "CF_Authorization");
  if (!jeton || !env.ACCESS_TAKIM || !env.ACCESS_AUD) return null;
  try {
    const [h, g, i] = jeton.split("."), baslik = JSON.parse(new TextDecoder().decode(b643(h))), veri = JSON.parse(new TextDecoder().decode(b643(g)));
    const kok = `https://${env.ACCESS_TAKIM}.cloudflareaccess.com`;
    if (baslik.alg !== "RS256" || veri.iss !== kok || ![].concat(veri.aud).includes(env.ACCESS_AUD) || !(veri.exp * 1e3 > Date.now())) return null;
    const k = (await anahtarlar(kok, baslik.kid)).find((x) => x.kid === baslik.kid);
    if (!k) return null;
    const anahtar3 = await crypto.subtle.importKey("jwk", k, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", anahtar3, b643(i), enc3.encode(h + "." + g))) return null;
    const ad = String(veri.email || "Ekip").split("@")[0];
    return { rol: "ekip", ad: ad.charAt(0).toLocaleUpperCase("tr") + ad.slice(1) };
  } catch {
    return null;
  }
}
var hmac = async (env, ne) => crypto.subtle.importKey("raw", enc3.encode("hub-oturum:" + env.EKIP_SIFRE), { name: "HMAC", hash: "SHA-256" }, false, [ne]);
async function oturumYap(env, ad) {
  const g = b64y2(enc3.encode(JSON.stringify({ ad, son: Date.now() + 30 * 864e5 })));
  return g + "." + b64y2(await crypto.subtle.sign("HMAC", await hmac(env, "sign"), enc3.encode(g)));
}
async function oturumOku(r, env) {
  const c = cerez(r, "hub_ekip");
  if (!c || !sifreVar(env)) return null;
  try {
    const [g, i] = c.split(".");
    if (!await crypto.subtle.verify("HMAC", await hmac(env, "verify"), b643(i), enc3.encode(g))) return null;
    const v = JSON.parse(new TextDecoder().decode(b643(g)));
    return v.son > Date.now() ? { rol: "ekip", ad: v.ad } : null;
  } catch {
    return null;
  }
}
var sifreVar = (env) => typeof env.EKIP_SIFRE === "string" && env.EKIP_SIFRE.length >= 12;
async function esitMi(a, b) {
  const [x, y] = (await Promise.all([a, b].map((s) => crypto.subtle.digest("SHA-256", enc3.encode(s))))).map((z) => new Uint8Array(z));
  let f = 0;
  for (let i = 0; i < 32; i++) f |= x[i] ^ y[i];
  return f === 0;
}
async function musteriKimligi(r, depo, env) {
  const a = r.headers.get("x-hub-anahtar");
  if (!a || !/^[\w-]{32}$/.test(a)) return null;
  const s = await env.DB.prepare("SELECT veri FROM kayit WHERE tur='baglanti' AND json_extract(veri,'$.anahtar')=?").bind(a).first();
  if (!s) return null;
  const k = JSON.parse(s.veri), m = await depo.al("marka", k.marka);
  return m && !m.arsiv ? { rol: k.rol, ad: k.ad, marka: k.marka, baglanti: k.id } : null;
}
async function erisimDene(c) {
  const o = (kok, u) => `${kok}?format=json&url=${encodeURIComponent(u)}`, bilinmiyor = { erisim: "bilinmiyor" };
  const hedef = c.tur === "drive" || c.tur === "drive-klasor" || c.tur.startsWith("google-") ? c.kucuk || c.cerceve : { youtube: o("https://www.youtube.com/oembed", "https://www.youtube.com/watch?v=" + c.id), vimeo: o("https://vimeo.com/api/oembed.json", c.url) + "&width=1280", figma: o("https://www.figma.com/api/oembed", c.url) }[c.tur];
  if (!hedef) return bilinmiyor;
  try {
    const y = await fetch(hedef, { redirect: "manual", signal: AbortSignal.timeout(6e3) });
    if (y.status >= 300 && y.status < 400) return { erisim: /accounts\.google|ServiceLogin|\/login/.test(y.headers.get("location") || "") ? "kapali" : "acik" };
    if (!y.ok) return [401, 403, 404].includes(y.status) ? { erisim: "kapali" } : bilinmiyor;
    const v = /json/.test(y.headers.get("content-type") || "") ? await y.json().catch(() => null) : null, k = guvenliUrl(v?.thumbnail_url);
    return { erisim: "acik", ...v?.title ? { baslik: String(v.title).slice(0, 200) } : {}, ...k?.protocol === "https:" && k.href.length < 1500 ? { onKapak: k.href } : {}, ...c.tur === "vimeo" && v?.width > 0 && v?.height > 0 ? { oran: `${Math.round(v.width)}/${Math.round(v.height)}` } : {} };
  } catch {
    return bilinmiyor;
  }
}
var CERCEVE = "https://drive.google.com https://docs.google.com https://embed.figma.com https://www.figma.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.instagram.com";
var GUVENLIK = {
  "content-security-policy": `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' https:; font-src 'self'; connect-src 'self'; frame-src ${CERCEVE}; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow",
  "x-frame-options": "DENY"
};
async function api(r, env, url, ctx) {
  if (!env.DB) return json({ hata: "Veritabanı bağlı değil. Kurulum belgesindeki D1 adımını tamamlayın." }, 503);
  const depo = d1Depo(env.DB), yol = url.pathname.slice(5);
  if (r.method !== "GET" && r.headers.get("x-hub") !== "1") return json({ hata: "Bu işlem yapılamadı. Sayfayı yenileyip tekrar deneyin." }, 403);
  if (Number(r.headers.get("content-length") || 0) > 6e6) return json({ hata: "Dosya çok büyük. Bölerek yükleyin." }, 413);
  let govde = {};
  if (r.method !== "GET") {
    try {
      govde = JSON.parse(await r.text() || "{}");
    } catch {
      return json({ hata: "Bu işlem yapılamadı. Sayfayı yenileyip tekrar deneyin." }, 400);
    }
    if (!govde || typeof govde !== "object") govde = {};
  }
  if (yol === "giris" && r.method === "POST") {
    if (!sifreVar(env)) return json({ hata: "Şifreyle giriş kapalı." }, 403);
    if (!await esitMi(String(govde.sifre || ""), env.EKIP_SIFRE)) {
      await new Promise((t) => setTimeout(t, 700));
      return json({ hata: "Şifre yanlış. Tekrar deneyin." }, 401);
    }
    const ad = String(govde.ad || "").trim().slice(0, 40) || "Ekip";
    return json({ rol: "ekip", ad }, 200, { "set-cookie": `hub_ekip=${await oturumYap(env, ad)}; Path=/; HttpOnly; ${url.protocol === "https:" ? "Secure; " : ""}SameSite=Lax; Max-Age=2592000` });
  }
  if (yol === "cikis" && r.method === "POST") return json({ tamam: true, git: cerez(r, "CF_Authorization") ? "/cdn-cgi/access/logout" : null }, 200, { "set-cookie": "hub_ekip=; Path=/; HttpOnly; Max-Age=0" });
  const linkli = r.headers.has("x-hub-anahtar");
  let kim;
  try {
    const ekipKim = await accessKimligi(r, env) || await oturumOku(r, env);
    kim = linkli ? await musteriKimligi(r, depo, env) : ekipKim;
    if (linkli && kim && ekipKim) kim.onizleme = true;
  } catch (e) {
    console.error(e);
    return json({ hata: "Veritabanı okunamadı. Kurulum belgesindeki tablo adımını kontrol edin." }, 503);
  }
  if (!kim) return json({ hata: linkli ? "Bu link artık geçerli değil. GRIYER’den yeni link isteyin." : "Bu sayfa GRIYER ekibi içindir. Müşteriyseniz size gönderilen linki açın.", sifreyle: sifreVar(env), access: !!(env.ACCESS_TAKIM && env.ACCESS_AUD) }, 401);
  try {
    const p = await planApi(env, kim, r.method, yol, govde, url, depo, r.headers.get("range"));
    if (p) return p instanceof Response ? p : json(p);
    const getir = (...a) => fetch(...a);
    if (yol === "video/hazirla" && r.method === "POST" && kim.rol === "ekip") return json(await hazirla(env, depo, getir, String(govde.marka || "")));
    const dene = async (c, t) => {
      const y = await erisimDene(c);
      if (!t?.url || c.tur !== "drive" || y.erisim !== "acik") return y;
      const k = await olc(env, depo, getir, t.url, t.marka);
      return k ? { ...y, ...alanlar(k) } : y;
    };
    return json(await istek(depo, kim, r.method, yol, govde, { erisimDene: dene, uzantilar: uzantilar(env, ctx) }));
  } catch (e) {
    if (e instanceof Hata) return json({ hata: e.message }, e.kod);
    console.error(e);
    return json({ hata: "Beklenmeyen bir sorun oldu. Tekrar deneyin." }, 500);
  }
}
async function takvimVer(env, anahtar3, url) {
  const yok3 = () => new Response("Takvim bulunamadı", { status: 404, headers: { "cache-control": "no-store" } });
  if (!env.DB) return yok3();
  const depo = d1Depo(env.DB), T = ["icerik", "donem", "bulusma", "etkinlik"], simdi = /* @__PURE__ */ new Date(), bugun = gunu(simdi);
  const s = await env.DB.prepare("SELECT tur, veri FROM kayit WHERE (tur='baglanti' AND json_extract(veri,'$.takvim')=?1) OR (tur='ayar' AND id='takvim' AND json_extract(veri,'$.anahtar')=?1)").bind(anahtar3).first();
  if (!s) return yok3();
  const ekip = s.tur === "ayar", k = JSON.parse(s.veri), M = (ekip ? await depo.liste("marka") : [await depo.al("marka", k.marka)]).filter((m) => m && !m.arsiv);
  if (!M.length && !ekip) return yok3();
  const V = await Promise.all(T.map((t) => depo.liste(t, ekip ? {} : { marka: k.marka }))), al3 = (n, m) => V[n].filter((x) => x.marka === m.id);
  const L = M.flatMap((m) => sonTarihler({ marka: m, icerikler: al3(0, m), donemler: al3(1, m), bulusmalar: al3(2, m), etkinlikler: al3(3, m) }, bugun, ekip));
  if (ekip) for (let n = 0, t = bugun; n < 3; n++) {
    const tarih = toplantiGunu(t);
    L.push({ id: "aylik-" + tarih, tarih, ad: "Aylık toplantı: bütün markalar", not: url + "/ekip#toplanti" });
    t = gunEkle(tarih, 7);
  }
  return new Response(icsYaz(ekip ? "GRIYER sosyal medya" : `GRIYER, ${M[0].ad}`, L, simdi), { headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "private, max-age=900", "x-content-type-options": "nosniff", "x-robots-tag": "noindex" } });
}
var kacis = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
async function instagram(r, env, url) {
  const guvenli2 = { ...GUVENLIK, "cache-control": "no-store", "referrer-policy": "no-referrer" }, y = env.DB ? await igYolu({ env, depo: d1Depo(env.DB), url, cerez: cerez(r, "hub_ig") }).catch((e) => {
    console.error(e.name);
    return { mesaj: "Bağlantı şu anda açılamadı. Biraz sonra tekrar deneyin." };
  }) : { mesaj: "Veritabanı bağlı değil." }, son = `Path=/ig; HttpOnly; ${url.protocol === "https:" ? "Secure; " : ""}SameSite=Lax`;
  if (y.git) return new Response(null, { status: 302, headers: { ...guvenli2, location: y.git, "set-cookie": `hub_ig=${y.cerez}; ${son}; Max-Age=3600` } });
  return new Response(`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Instagram · GRIYER</title><link rel="stylesheet" href="/stil.css"></head><body><main><div class="karsila sakin"><div><p class="buyuk">${y.tamam ? "Instagram bağlandı" : "Instagram bağlanmadı"}</p><p>${kacis(y.mesaj)}</p>${y.ekip && y.marka ? `<a class="dugme ana iri" href="/ekip#${kacis(encodeURIComponent(y.marka))}.raporlar">Raporlara dön</a>` : y.tamam ? "<p>Bu sayfayı kapatabilirsiniz.</p>" : ""}</div></div></main></body></html>`, { status: y.tamam ? 200 : 400, headers: { ...guvenli2, "content-type": "text/html; charset=utf-8", "set-cookie": `hub_ig=; ${son}; Max-Age=0` } });
}
var worker_default = {
  async fetch(r, env, ctx) {
    const url = new URL(r.url);
    if (url.pathname.startsWith("/api/")) return api(r, env, url, ctx);
    if (r.method === "GET" && (url.pathname === "/ig/bagla" || url.pathname === "/ig/donus")) return instagram(r, env, url);
    const tk = r.method === "GET" && url.pathname.match(/^\/takvim\/([\w-]{32})\.ics$/);
    if (tk) return takvimVer(env, tk[1], url.origin);
    const g = url.pathname.match(/^\/g\/([\w-]{32})\.jpg$/);
    if (g) return gorselVer(env, g[1]);
    const v = url.pathname.match(/^\/v\/([\w-]{1,40})\/([\w-]{15,100})$/);
    if (v) return videoVer(env, env.DB && d1Depo(env.DB), r, ctx, v[1], v[2]);
    let y = await env.ASSETS.fetch(r);
    if (y.status === 404 && ["GET", "HEAD"].includes(r.method) && !/\.\w+$/.test(url.pathname)) y = await env.ASSETS.fetch(new Request(new URL("/", url), { method: r.method, headers: r.headers }));
    y = new Response(y.body, y);
    for (const [k, v2] of Object.entries(GUVENLIK)) y.headers.set(k, v2);
    return y;
  },
  async scheduled(olay, env, ctx) {
    ctx.waitUntil(zamanli(env));
  }
};
export {
  worker_default as default,
  erisimDene
};
