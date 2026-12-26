// src/baglanti.js
var SAYI = /^\d+$/;
function guvenliUrl(ham) {
  try {
    const u = new URL(String(ham || "").trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u : null;
  } catch {
    return null;
  }
}
function baglantiCoz(ham) {
  const u = guvenliUrl(ham);
  if (!u) return null;
  const ev = u.hostname.replace(/^www\./, ""), yol = u.pathname, url = u.href;
  let m;
  if (ev === "drive.google.com") {
    if (m = yol.match(/\/folders\/([\w-]+)/))
      return { tur: "drive-klasor", ad: "Drive klasörü", id: m[1], url, cerceve: `https://drive.google.com/embeddedfolderview?id=${m[1]}#grid` };
    const id = (yol.match(/\/d\/([\w-]+)/) || [])[1] || (/^[\w-]+$/.test(u.searchParams.get("id") || "") ? u.searchParams.get("id") : null);
    if (id) return {
      tur: "drive",
      ad: "Drive",
      id,
      url,
      cerceve: `https://drive.google.com/file/d/${id}/preview`,
      gorsel: `https://drive.google.com/thumbnail?id=${id}&sz=w2000`,
      kucuk: `https://drive.google.com/thumbnail?id=${id}&sz=w600`,
      indir: `https://drive.google.com/uc?export=download&id=${id}`
    };
  }
  if (ev === "docs.google.com" && (m = yol.match(/^\/(document|presentation|spreadsheets)\/d\/([\w-]+)/)) && m[2] !== "e") {
    const ad = { document: "Google Docs", presentation: "Google Slides", spreadsheets: "Google Sheets" }[m[1]];
    return {
      tur: "google-" + m[1],
      ad,
      id: m[2],
      url,
      oran: m[1] === "presentation" ? "16/9" : void 0,
      cerceve: `https://docs.google.com/${m[1]}/d/${m[2]}/${m[1] === "presentation" ? "embed?rm=minimal" : "preview"}`,
      kucuk: `https://drive.google.com/thumbnail?id=${m[2]}&sz=w600`
    };
  }
  if (ev === "figma.com" && (m = yol.match(/^\/(design|file|proto|board|slides|deck)\/([\w]+)/))) {
    const tip = m[1] === "file" ? "design" : m[1];
    const q = new URLSearchParams({ "embed-host": "griyer" });
    for (const k of ["node-id", "page-id", "starting-point-node-id", "scaling", "content-scaling"]) if (u.searchParams.get(k)) q.set(k, u.searchParams.get(k));
    if (tip === "proto") {
      q.set("hide-ui", "1");
      if (!q.has("scaling")) q.set("scaling", "contain");
    } else q.set("footer", "false");
    return { tur: "figma", ad: tip === "proto" ? "Figma prototip" : "Figma", id: m[2], url, cerceve: `https://embed.figma.com/${tip}/${m[2]}/hub?${q}` };
  }
  const yt = ev === "youtu.be" ? yol.slice(1).split("/")[0] : ev.endsWith("youtube.com") ? u.searchParams.get("v") || (yol.match(/^\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1] : null;
  if (yt && /^[\w-]{6,}$/.test(yt)) {
    return {
      tur: "youtube",
      ad: "YouTube",
      id: yt,
      url,
      oran: yol.startsWith("/shorts") ? "9/16" : "16/9",
      cerceve: `https://www.youtube-nocookie.com/embed/${yt}?rel=0`,
      kucuk: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`
    };
  }
  if (ev === "vimeo.com" || ev === "player.vimeo.com") {
    const p = yol.split("/").filter(Boolean), i = p.findIndex((x) => SAYI.test(x));
    if (i >= 0) {
      const h = u.searchParams.get("h") || (/^[\da-f]{6,}$/.test(p[i + 1] || "") ? p[i + 1] : "");
      return { tur: "vimeo", ad: "Vimeo", id: p[i], url, oran: "16/9", cerceve: `https://player.vimeo.com/video/${p[i]}${h ? "?h=" + encodeURIComponent(h) : ""}` };
    }
  }
  if (ev === "instagram.com" && (m = yol.match(/\/(p|reel|tv)\/([\w-]+)/)))
    return { tur: "instagram", ad: "Instagram", id: m[2], url, cerceve: `https://www.instagram.com/${m[1]}/${m[2]}/embed` };
  if (ev === "dropbox.com") {
    const d = new URL(url);
    d.searchParams.delete("dl");
    d.searchParams.set("raw", "1");
    if (/\.(png|jpe?g|webp|gif)$/i.test(yol)) return { tur: "gorsel", ad: "Dropbox", url, gorsel: d.href, kucuk: d.href };
    if (/\.(mp4|mov|webm)$/i.test(yol)) return { tur: "video", ad: "Dropbox", url, video: d.href };
    return { tur: "baglanti", ad: "Dropbox", url };
  }
  if (/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(yol)) return { tur: "gorsel", ad: "Görsel", url, gorsel: url, kucuk: url };
  if (/\.(mp4|webm|mov)$/i.test(yol)) return { tur: "video", ad: "Video", url, video: url };
  if (/\.pdf$/i.test(yol)) return { tur: "pdf", ad: "PDF", url, cerceve: url };
  return { tur: "baglanti", ad: ev, url };
}

// src/cekirdek.js
var DURUMLAR = ["taslak", "onayda", "revizyon", "onayli", "yayinda"];
var TIPLER = ["post", "carousel", "reel", "story"];
var EKIP_TURLERI = {
  marka: { ad: 120, hesap: 60, kisi: 120, dil: 5, revizyonHakki: "sayi", aylikHedef: "nesne", odak: "nesne", sutunlar: "nesne", ton: 2e3, kitle: 2e3, hesaplar: "nesne", arsiv: "mantik", raporAyar: "nesne" },
  icerik: { ay: 7, tarih: 10, saat: 5, tip: 12, baslik: 200, metin: 6e3, metin2: 6e3, platform: "nesne", sutun: 80, icNot: 4e3, kredi: 1e3, yayinUrl: "url", sorumlu: 80, sira: "sayi" },
  teslim: { icerik: 40, surum: "sayi", sira: "sayi", url: "url", baslik: 200, bolum: 60, erisim: 20, aciklama: 1e3, kapak: "url" },
  etkinlik: { tarih: 10, bitis: 10, belirsiz: 60, ad: 200, yer: 200, not: 2e3 },
  baglanti: { ad: 120, rol: 10 }
};
var Hata = class extends Error {
  constructor(kod, mesaj) {
    super(mesaj);
    this.kod = kod;
  }
};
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
      yok(Number.isFinite(c[k]), k + " sayı olmalı");
    } else if (t === "mantik") c[k] = !!v;
    else if (t === "url") {
      const u = guvenliUrl(v);
      yok(u, "Geçerli bir bağlantı yapıştırın (https://…)");
      c[k] = u.href;
    } else {
      yok(JSON.stringify(v).length < 2e4, k + " çok uzun");
      c[k] = v;
    }
  }
  if (c.ay) yok(/^\d{4}-(0[1-9]|1[0-2])$/.test(c.ay), "Ay YYYY-AA biçiminde olmalı");
  for (const k of ["tarih", "bitis"]) if (c[k]) yok(/^\d{4}-\d{2}-\d{2}$/.test(c[k]) && !isNaN(Date.parse(c[k])), "Tarih geçersiz");
  if (c.tip) yok(TIPLER.includes(c.tip), "Bilinmeyen içerik türü");
  if (c.rol) yok(["onay", "izle"].includes(c.rol), "Bilinmeyen rol");
  return c;
}
var guncelSurum = (teslimler, icerikId) => teslimler.reduce((m, t) => t.icerik === icerikId && (t.surum || 1) > m ? t.surum || 1 : m, 0);
function markaOzeti(b, bugun) {
  const say = (d) => b.icerikler.filter((i) => i.durum === d).length;
  const onayda = b.icerikler.filter((i) => i.durum === "onayda");
  const enEski = onayda.map((i) => i.gonderim).filter(Boolean).sort()[0] || null;
  return {
    taslak: say("taslak"),
    onayda: onayda.length,
    revizyon: say("revizyon"),
    onayli: say("onayli"),
    yayinda: say("yayinda"),
    geciken: b.icerikler.filter((i) => i.tarih && i.tarih < bugun && i.durum !== "yayinda").length,
    enEski,
    siradaki: b.icerikler.filter((i) => i.tarih && i.tarih >= bugun && i.durum !== "yayinda").sort((a, c) => a.tarih.localeCompare(c.tarih))[0]?.tarih || null,
    kirik: b.teslimler.filter((t) => t.kirik || t.erisim === "kapali").length
  };
}
var TOPLULUK = ["icerik", "teslim", "olay", "etkinlik", "rapor", "baglanti", "donem"];
async function paket(depo, marka) {
  const [icerikler, teslimler, olaylar, etkinlikler, raporlar, baglantilar, donemler] = await Promise.all(TOPLULUK.map((t) => depo.liste(t, { marka })));
  return { icerikler, teslimler, olaylar, etkinlikler, raporlar, baglantilar, donemler };
}
function musteriPaketi(b) {
  const gorunen = b.icerikler.filter((i) => i.durum !== "taslak");
  const idler = new Set(gorunen.map((i) => i.id));
  return {
    icerikler: gorunen.map(({ icNot, sorumlu, ...i }) => i),
    teslimler: b.teslimler.filter((t) => !t.icerik || idler.has(t.icerik)).map(({ erisim, kirik, ...t }) => t),
    olaylar: b.olaylar.filter((o) => !o.ic && (!o.icerik || idler.has(o.icerik))),
    etkinlikler: b.etkinlikler,
    raporlar: b.raporlar.filter((r) => r.durum === "yayinda").map((r) => r.yayin || r),
    donemler: b.donemler,
    baglantilar: []
  };
}
var musteriMarkasi = ({ raporAyar, arsiv, ...m }) => m;
async function istek(depo, kim, yontem, yol, govde = {}, ek = {}) {
  const simdi = (ek.simdi ? ek.simdi() : /* @__PURE__ */ new Date()).toISOString(), bugun = simdi.slice(0, 10);
  const p = yol.split("/").filter(Boolean), ekip = kim.rol === "ekip";
  govde = govde && typeof govde === "object" ? govde : {};
  const olayYaz = (o) => depo.yaz("olay", { id: kimlik(), zaman: simdi, kim: kim.ad, rol: ekip ? "ekip" : "musteri", ...o });
  const markaDenetle = async (id) => {
    yok(ekip || kim.marka === id, "Bu markaya erişiminiz yok", 403);
    const m = await depo.al("marka", id);
    yok(m, "Marka bulunamadı", 404);
    return m;
  };
  for (const u of ek.uzantilar || []) {
    const s = await u({ depo, kim, yontem, p, govde, simdi, bugun, ekip, markaDenetle, olayYaz, paket });
    if (s !== void 0) return s;
  }
  if (yontem === "GET" && p[0] === "ben") return { rol: kim.rol, ad: kim.ad, marka: kim.marka || null };
  if (yontem === "GET" && p[0] === "marka" && p[1]) {
    const marka = await markaDenetle(p[1]), b = await paket(depo, p[1]);
    if (ekip) return { marka, ...b, ozet: markaOzeti(b, bugun), bugun };
    if (kim.baglanti) {
      const k = await depo.al("baglanti", kim.baglanti);
      if (k && (k.sonGiris || "").slice(0, 10) !== bugun) await depo.yaz("baglanti", { ...k, sonGiris: simdi, gun: (k.gun || 0) + 1 });
    }
    return { marka: musteriMarkasi(marka), ...musteriPaketi(b), bugun };
  }
  if (yontem === "POST" && p[0] === "icerik" && p[2] === "olay") {
    const i = await depo.al("icerik", p[1]);
    yok(i, "İçerik bulunamadı", 404);
    await markaDenetle(i.marka);
    yok(ekip || i.durum !== "taslak", "İçerik bulunamadı", 404);
    const { tur: tur2 } = govde, metin = String(govde.metin || "").trim().slice(0, 4e3);
    const teslimler = await depo.liste("teslim", { marka: i.marka }), surum = guncelSurum(teslimler, i.id);
    if (tur2 === "yorum") {
      yok(metin, "Not boş olamaz");
      return { olay: await olayYaz({ marka: i.marka, icerik: i.id, tur: tur2, metin, surum, ic: ekip && !!govde.ic }), icerik: i };
    }
    yok(tur2 === "onay" || tur2 === "revizyon", "Bilinmeyen işlem");
    yok(kim.rol !== "izle", "Bu link yalnız görüntüleme içindir", 403);
    yok(["onayda", "onayli", "revizyon"].includes(i.durum), "Bu içerik karar beklemiyor", 409);
    yok(Number(govde.surum || 0) === surum, "Siz bakarken yeni bir sürüm eklendi. Yenisini görüp tekrar karar verin.", 409);
    yok(!govde.guncel || govde.guncel === i.guncel, "Siz bakarken içerik güncellendi. Son hâlini görüp tekrar karar verin.", 409);
    if (tur2 === "revizyon") yok(metin, "Neyin değişmesini istediğinizi kısaca yazın");
    const o = { marka: i.marka, icerik: i.id, tur: tur2, metin, surum };
    if (ekip) o.adina = String(govde.adina || "").slice(0, 120) || "Müşteri";
    const olay = await olayYaz(o);
    const y = { ...i, durum: tur2 === "onay" ? "onayli" : "revizyon", karar: simdi };
    if (tur2 === "revizyon") y.revizyonSayisi = (i.revizyonSayisi || 0) + 1;
    return { olay, icerik: await depo.yaz("icerik", y) };
  }
  if (yontem === "PUT" && p[0] === "donem" && p[1]) {
    const [marka, ay] = [p[1], p[2]];
    await markaDenetle(marka);
    yok(/^\d{4}-(0[1-9]|1[0-2])$/.test(ay || ""), "Ay geçersiz");
    yok(kim.rol !== "izle", "Bu link yalnız görüntüleme içindir", 403);
    const id = marka + ":" + ay, e = await depo.al("donem", id) || { id, marka, ay }, y = { ...e };
    if ("brief" in govde) {
      y.brief = String(govde.brief || "").slice(0, 6e3);
      y.briefKim = kim.ad;
      y.briefZaman = simdi;
    }
    if (ekip && "odak" in govde) y.odak = String(govde.odak || "").slice(0, 1e3);
    if (ekip && "klasor" in govde) {
      const u = govde.klasor ? guvenliUrl(govde.klasor) : null;
      yok(!govde.klasor || u, "Geçerli bir bağlantı yapıştırın (https://…)");
      y.klasor = u ? u.href : null;
    }
    return depo.yaz("donem", y);
  }
  if (yontem === "POST" && p[0] === "teslim" && p[2] === "kirik") {
    const t = await depo.al("teslim", p[1]);
    yok(t, "Teslim bulunamadı", 404);
    await markaDenetle(t.marka);
    if (t.icerik && !ekip) yok((await depo.al("icerik", t.icerik))?.durum !== "taslak", "Teslim bulunamadı", 404);
    await depo.yaz("teslim", { ...t, kirik: simdi });
    return { tamam: true };
  }
  yok(ekip, "Bulunamadı", 404);
  if (yontem === "GET" && p[0] === "markalar") {
    const [markalar, ...t] = await Promise.all([depo.liste("marka"), ...TOPLULUK.map((x) => depo.liste(x))]);
    const [ic, te, , , ra, ba] = t;
    return { bugun, markalar: markalar.map((m) => ({
      ...m,
      ozet: markaOzeti({ icerikler: ic.filter((x) => x.marka === m.id), teslimler: te.filter((x) => x.marka === m.id) }, bugun),
      sonGiris: ba.filter((x) => x.marka === m.id).map((x) => x.sonGiris).filter(Boolean).sort().pop() || null,
      raporTaslak: ra.filter((x) => x.marka === m.id && x.durum !== "yayinda").length
    })) };
  }
  if (yontem === "GET" && p[0] === "yedek") return { surum: 1, zaman: simdi, kayitlar: Object.fromEntries(await Promise.all(["marka", ...TOPLULUK].map(async (t) => [t, await depo.liste(t)]))) };
  if (yontem === "POST" && p[0] === "erisim") {
    const c = baglantiCoz(govde.url);
    yok(c, "Geçerli bir bağlantı yapıştırın (https://…)");
    return { erisim: ek.erisimDene ? await ek.erisimDene(c) : "bilinmiyor" };
  }
  if (yontem === "POST" && p[0] === "marka" && !p[1]) {
    const v = temizle("marka", govde);
    yok(v.ad, "Marka adı gerekli");
    const m = await depo.yaz("marka", { id: kimlik(), revizyonHakki: 2, ...v, olusturma: simdi });
    await depo.yaz("baglanti", { id: kimlik(), marka: m.id, ad: v.kisi || "Onaylayan", rol: "onay", anahtar: kimlik(24), olusturma: simdi });
    return m;
  }
  if (yontem === "PUT" && p[0] === "marka" && p[1]) {
    const m = await markaDenetle(p[1]), v = temizle("marka", govde);
    yok(!("ad" in v) || v.ad, "Marka adı gerekli");
    return depo.yaz("marka", { ...m, ...v });
  }
  if (yontem === "DELETE" && p[0] === "marka" && p[1]) {
    const m = await markaDenetle(p[1]);
    yok(govde.onay === m.ad, "Silmek için marka adını yazın");
    await depo.markaSil(m.id);
    await depo.sil("marka", m.id);
    return { tamam: true };
  }
  if (yontem === "POST" && p[0] === "marka" && p[2] === "gonder") {
    await markaDenetle(p[1]);
    const sonuc = [];
    for (const id of [].concat(govde.idler || []).slice(0, 200)) {
      const i = await depo.al("icerik", id);
      if (i && i.marka === p[1] && (i.durum === "taslak" || i.durum === "revizyon")) {
        await olayYaz({ marka: p[1], icerik: id, tur: "gonderim", metin: "" });
        sonuc.push(await depo.yaz("icerik", { ...i, durum: "onayda", gonderim: simdi, guncel: simdi }));
      }
    }
    return { icerikler: sonuc };
  }
  if (yontem === "POST" && p[0] === "marka" && p[2] === "toplu") {
    await markaDenetle(p[1]);
    const s = [], t = [];
    const satirlar = [].concat(govde.satirlar || []);
    yok(satirlar.length && satirlar.length <= 100, "1–100 satır ekleyebilirsiniz");
    const hazir = satirlar.map((x, n) => ({ v: temizle("icerik", { ...x, sira: x.sira ?? n }), l: [].concat(x.linkler || []).slice(0, 20).map((url, k) => temizle("teslim", { url, sira: k })) }));
    for (const { v, l } of hazir) {
      yok(v.ay, "Ay gerekli");
      const i = await depo.yaz("icerik", { id: kimlik(), marka: p[1], tip: "post", ...v, durum: "taslak", olusturma: simdi, guncel: simdi });
      s.push(i);
      for (const k of l) t.push(await depo.yaz("teslim", { id: kimlik(), marka: p[1], ...k, icerik: i.id, surum: 1, olusturma: simdi }));
    }
    return { icerikler: s, teslimler: t };
  }
  if (yontem === "POST" && p[0] === "icerik" && p[2] === "durum") {
    const i = await depo.al("icerik", p[1]);
    yok(i, "İçerik bulunamadı", 404);
    yok(DURUMLAR.includes(govde.durum), "Bilinmeyen durum");
    yok(govde.durum !== "onayli", 'Onay, "Onayı kaydet" ile kimin verdiği yazılarak işlenir');
    if (govde.durum === i.durum) return i;
    await olayYaz({ marka: i.marka, icerik: i.id, tur: "durum", metin: govde.durum, ic: govde.durum === "taslak" });
    return depo.yaz("icerik", { ...i, durum: govde.durum, guncel: simdi, ...govde.durum === "onayda" ? { gonderim: simdi } : {} });
  }
  const tur = p[0];
  if (["icerik", "teslim", "etkinlik", "baglanti"].includes(tur)) {
    if (yontem === "POST" && !p[1]) {
      await markaDenetle(govde.marka);
      const v = temizle(tur, govde);
      let yeni = { id: kimlik(), marka: govde.marka, ...v, olusturma: simdi };
      if (tur === "icerik") {
        yok(v.ay, "Ay gerekli");
        yok(v.baslik, "Başlık gerekli");
        yeni = { tip: "post", ...yeni, durum: "taslak", guncel: simdi };
      }
      if (tur === "etkinlik") yok(v.ad && (v.tarih || v.belirsiz), 'Ad ve tarih (ya da "tahmini zaman") gerekli');
      if (tur === "baglanti") {
        yok(v.ad, "Kişi adı gerekli");
        yeni = { rol: "onay", ...yeni, anahtar: kimlik(24) };
      }
      if (tur === "teslim") {
        yok(v.url, "Bağlantı gerekli");
        if (v.icerik) {
          const i = await depo.al("icerik", v.icerik);
          yok(i && i.marka === govde.marka, "İçerik bulunamadı", 404);
          const mevcut = guncelSurum(await depo.liste("teslim", { marka: i.marka }), i.id);
          yeni.surum = govde.yeniSurum ? mevcut + 1 : Math.max(mevcut, 1);
          await icerikDegisti(depo, olayYaz, i, simdi, govde.yeniSurum && mevcut ? `v${yeni.surum}` : null);
        }
      }
      return depo.yaz(tur, yeni);
    }
    const e = p[1] && await depo.al(tur, p[1]);
    yok(e, "Kayıt bulunamadı", 404);
    if (yontem === "PUT") {
      const v = temizle(tur, govde);
      if (tur === "teslim") {
        delete v.icerik;
        delete v.surum;
        if ("url" in v) {
          yok(v.url, "Bağlantı gerekli");
          v.kirik = null;
        }
      }
      if (tur === "icerik") {
        yok(!("baslik" in v) || v.baslik, "Başlık gerekli");
        yok(!("ay" in v) || v.ay, "Ay gerekli");
        const metinDegisti = ["metin", "metin2"].some((k) => k in v && (v[k] || "") !== (e[k] || ""));
        const y = { ...e, ...v, guncel: simdi };
        if (metinDegisti && e.durum === "onayli") {
          y.durum = "onayda";
          y.gonderim = simdi;
          await olayYaz({ marka: e.marka, icerik: e.id, tur: "yenidenOnay", metin: "Onaydan sonra metin değişti" });
        }
        return depo.yaz(tur, y);
      }
      if (tur === "teslim" && v.url && v.url !== e.url && e.icerik) {
        const i = await depo.al("icerik", e.icerik);
        if (i) await icerikDegisti(depo, olayYaz, i, simdi, null);
      }
      return depo.yaz(tur, { ...e, ...v });
    }
    if (yontem === "POST" && tur === "baglanti" && p[2] === "yenile") return depo.yaz(tur, { ...e, anahtar: kimlik(24), sonGiris: null });
    if (yontem === "DELETE") {
      await depo.sil(tur, e.id);
      if (tur === "icerik") {
        for (const t of ["teslim", "olay"]) for (const k of await depo.liste(t, { marka: e.marka })) if (k.icerik === e.id) await depo.sil(t, k.id);
      }
      return { tamam: true };
    }
  }
  throw new Hata(404, "Bulunamadı");
}
async function icerikDegisti(depo, olayYaz, i, simdi, surum) {
  const y = { ...i, guncel: simdi };
  if (i.durum === "onayli" || i.durum === "revizyon" && surum) {
    y.durum = "onayda";
    y.gonderim = simdi;
  }
  if (surum || y.durum !== i.durum) await olayYaz({ marka: i.marka, icerik: i.id, tur: surum ? "surum" : "yenidenOnay", metin: surum || "Onaydan sonra görsel değişti", ic: i.durum === "taslak" });
  await depo.yaz("icerik", y);
}

// src/depo.js
function d1Depo(db) {
  const coz = (r) => r ? JSON.parse(r.veri) : null;
  return {
    async al(tur, id) {
      return coz(await db.prepare("SELECT veri FROM kayit WHERE tur=? AND id=?").bind(tur, id).first());
    },
    async liste(tur, { marka } = {}) {
      const s = marka ? db.prepare("SELECT veri FROM kayit WHERE tur=? AND marka=?").bind(tur, marka) : db.prepare("SELECT veri FROM kayit WHERE tur=?").bind(tur);
      return (await s.all()).results.map(coz);
    },
    async yaz(tur, veri) {
      await db.prepare(`INSERT INTO kayit(tur,id,marka,veri,guncel) VALUES(?,?,?,?,?)
        ON CONFLICT(tur,id) DO UPDATE SET marka=excluded.marka, veri=excluded.veri, guncel=excluded.guncel`).bind(tur, veri.id, veri.marka || null, JSON.stringify(veri), (/* @__PURE__ */ new Date()).toISOString()).run();
      return veri;
    },
    async sil(tur, id) {
      await db.prepare("DELETE FROM kayit WHERE tur=? AND id=?").bind(tur, id).run();
    },
    async markaSil(marka) {
      await db.prepare("DELETE FROM kayit WHERE marka=?").bind(marka).run();
    }
  };
}

// src/sunucu-ek.js
var uzantilar = () => [];
async function zamanli() {
}

// src/worker.js
var json = (v, durum = 200, ek = {}) => new Response(JSON.stringify(v), { status: durum, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...ek } });
var enc = new TextEncoder();
var b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
var b64y = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
var cerez = (r, ad) => (r.headers.get("cookie") || "").split(/;\s*/).map((x) => x.split("=")).find((x) => x[0] === ad)?.[1];
var jwks = { zaman: 0, takim: "", keys: [] };
async function accessKimligi(r, env) {
  const jeton = r.headers.get("cf-access-jwt-assertion") || cerez(r, "CF_Authorization");
  if (!jeton || !env.ACCESS_TAKIM || !env.ACCESS_AUD) return null;
  try {
    const [h, g, i] = jeton.split("."), baslik = JSON.parse(new TextDecoder().decode(b64(h))), veri = JSON.parse(new TextDecoder().decode(b64(g)));
    const kok = `https://${env.ACCESS_TAKIM}.cloudflareaccess.com`;
    if (baslik.alg !== "RS256" || veri.iss !== kok || ![].concat(veri.aud).includes(env.ACCESS_AUD) || !(veri.exp * 1e3 > Date.now())) return null;
    if (Date.now() - jwks.zaman > 36e5 || jwks.takim !== kok || !jwks.keys.some((k2) => k2.kid === baslik.kid)) jwks = { zaman: Date.now(), takim: kok, keys: (await (await fetch(kok + "/cdn-cgi/access/certs")).json()).keys };
    const k = jwks.keys.find((x) => x.kid === baslik.kid);
    if (!k) return null;
    const anahtar = await crypto.subtle.importKey("jwk", k, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", anahtar, b64(i), enc.encode(h + "." + g))) return null;
    const ad = String(veri.email || "Ekip").split("@")[0];
    return { rol: "ekip", ad: ad.charAt(0).toLocaleUpperCase("tr") + ad.slice(1) };
  } catch {
    return null;
  }
}
var hmac = async (env, ne) => crypto.subtle.importKey("raw", enc.encode("hub-oturum:" + env.EKIP_SIFRE), { name: "HMAC", hash: "SHA-256" }, false, [ne]);
async function oturumYap(env, ad) {
  const g = b64y(enc.encode(JSON.stringify({ ad, son: Date.now() + 30 * 864e5 })));
  return g + "." + b64y(await crypto.subtle.sign("HMAC", await hmac(env, "sign"), enc.encode(g)));
}
async function oturumOku(r, env) {
  const c = cerez(r, "hub_ekip");
  if (!c || !sifreVar(env)) return null;
  try {
    const [g, i] = c.split(".");
    if (!await crypto.subtle.verify("HMAC", await hmac(env, "verify"), b64(i), enc.encode(g))) return null;
    const v = JSON.parse(new TextDecoder().decode(b64(g)));
    return v.son > Date.now() ? { rol: "ekip", ad: v.ad } : null;
  } catch {
    return null;
  }
}
var sifreVar = (env) => typeof env.EKIP_SIFRE === "string" && env.EKIP_SIFRE.length >= 12;
async function esitMi(a, b) {
  const [x, y] = (await Promise.all([a, b].map((s) => crypto.subtle.digest("SHA-256", enc.encode(s))))).map((z) => new Uint8Array(z));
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
  const hedef = { drive: c.kucuk, "google-presentation": c.kucuk, "google-document": c.kucuk, "google-spreadsheets": c.kucuk, "drive-klasor": c.cerceve, youtube: `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + c.id)}`, vimeo: `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(c.url)}`, figma: `https://www.figma.com/api/oembed?url=${encodeURIComponent(c.url)}` }[c.tur];
  if (!hedef) return "bilinmiyor";
  try {
    const y = await fetch(hedef, { redirect: "manual", signal: AbortSignal.timeout(6e3) });
    if (y.status >= 300 && y.status < 400) return /accounts\.google|ServiceLogin|\/login/.test(y.headers.get("location") || "") ? "kapali" : "acik";
    return y.ok ? "acik" : [401, 403, 404].includes(y.status) ? "kapali" : "bilinmiyor";
  } catch {
    return "bilinmiyor";
  }
}
var CERCEVE = "https://drive.google.com https://docs.google.com https://embed.figma.com https://www.figma.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.instagram.com";
var GUVENLIK = {
  "content-security-policy": `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src https:; font-src 'self'; connect-src 'self'; frame-src ${CERCEVE}; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow",
  "x-frame-options": "DENY"
};
async function api(r, env, url, ctx) {
  if (!env.DB) return json({ hata: "Veritabanı bağlı değil. Kurulum belgesindeki D1 adımını tamamlayın." }, 503);
  const depo = d1Depo(env.DB), yol = url.pathname.slice(5);
  if (r.method !== "GET" && r.headers.get("x-hub") !== "1") return json({ hata: "Geçersiz istek" }, 403);
  if (Number(r.headers.get("content-length") || 0) > 6e6) return json({ hata: "Dosya çok büyük" }, 413);
  let govde = {};
  if (r.method !== "GET") {
    try {
      govde = JSON.parse(await r.text() || "{}");
    } catch {
      return json({ hata: "Geçersiz istek" }, 400);
    }
  }
  if (yol === "giris" && r.method === "POST") {
    if (!sifreVar(env)) return json({ hata: "Şifreyle giriş kapalı." }, 403);
    if (!await esitMi(String(govde.sifre || ""), env.EKIP_SIFRE)) {
      await new Promise((t) => setTimeout(t, 700));
      return json({ hata: "Şifre yanlış." }, 401);
    }
    const ad = String(govde.ad || "").trim().slice(0, 40) || "Ekip";
    return json({ rol: "ekip", ad }, 200, { "set-cookie": `hub_ekip=${await oturumYap(env, ad)}; Path=/; HttpOnly; ${url.protocol === "https:" ? "Secure; " : ""}SameSite=Lax; Max-Age=2592000` });
  }
  if (yol === "cikis" && r.method === "POST") return json({ tamam: true }, 200, { "set-cookie": "hub_ekip=; Path=/; HttpOnly; Max-Age=0" });
  const kim = r.headers.has("x-hub-anahtar") ? await musteriKimligi(r, depo, env) : await accessKimligi(r, env) || await oturumOku(r, env);
  if (!kim) return json({ hata: r.headers.has("x-hub-anahtar") ? "Bu link artık geçerli değil. GRIYER’den yeni link isteyin." : "Giriş gerekli", sifreyle: sifreVar(env) }, 401);
  try {
    return json(await istek(depo, kim, r.method, yol, govde, { erisimDene, uzantilar: uzantilar(env, ctx) }));
  } catch (e) {
    if (e instanceof Hata) return json({ hata: e.message }, e.kod);
    console.error(e);
    return json({ hata: "Beklenmeyen bir sorun oldu. Tekrar deneyin." }, 500);
  }
}
var worker_default = {
  async fetch(r, env, ctx) {
    const url = new URL(r.url);
    if (url.pathname.startsWith("/api/")) return api(r, env, url, ctx);
    let y = await env.ASSETS.fetch(r);
    if (y.status === 404 && r.method === "GET" && !/\.\w+$/.test(url.pathname)) y = await env.ASSETS.fetch(new Request(new URL("/", url), { headers: r.headers }));
    y = new Response(y.body, y);
    for (const [k, v] of Object.entries(GUVENLIK)) y.headers.set(k, v);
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
