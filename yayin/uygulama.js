var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/baglanti.js
function guvenliUrl(ham2) {
  try {
    const u = new URL(String(ham2 || "").trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u : null;
  } catch {
    return null;
  }
}
function baglantiCoz(ham2) {
  const u = guvenliUrl(ham2);
  if (!u) return null;
  const ev = u.hostname.replace(/^www\./, ""), yol = u.pathname, url = u.href, p = yol.split("/").filter(Boolean);
  const ait = (d) => ev === d || ev.endsWith("." + d), al = (k, r = ANAHTAR) => {
    const v = u.searchParams.get(k) || "";
    return r.test(v) ? v : "";
  };
  let m;
  if (ev === "drive.google.com" || ev === "drive.usercontent.google.com") {
    const rk = al("resourcekey"), r = rk ? "&resourcekey=" + rk : "";
    const klasor = (yol.match(/\/folders\/([\w-]+)/) || [])[1] || /folderview$/.test(yol) && al("id");
    if (klasor) return { tur: "drive-klasor", ad: "Drive klasörü", id: klasor, url, kaydirir: true, cerceve: `https://drive.google.com/embeddedfolderview?id=${klasor}${r}#grid` };
    const id = (yol.match(/\/d\/([\w-]+)/) || [])[1] || al("id");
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
    const [, tip, yayinli, id] = m, kok2 = `https://docs.google.com/${tip}/d/${yayinli || ""}${id}/`, rk = al("resourcekey"), sunum = tip === "presentation";
    return {
      tur: "google-" + tip,
      ad: { document: "Google Docs", presentation: "Google Slides", spreadsheets: "Google Sheets" }[tip],
      id,
      url,
      kaydirir: true,
      oran: sunum ? "960/569" : void 0,
      cerceve: kok2 + (sunum ? "embed?start=false&loop=false" : yayinli ? tip === "document" ? "pub?embedded=true" : "pubhtml?widget=true" : "preview" + (rk ? "?" : "")) + (rk ? (sunum || yayinli ? "&" : "") + "resourcekey=" + rk : ""),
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
    const b = al("t", /^\d+s?$/) || al("start", SAYI);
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
      const h = al("h", /^[\da-z]+$/i) || (/^[\da-f]{6,}$/.test(p[i + 1] || "") ? p[i + 1] : "");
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
  for (const [adresler, ad2, neden, not] of KART) if (adresler.some(ait)) return { tur: "baglanti", ad: ad2, url, neden, not };
  const oneri = adindan(p.at(-1));
  if (/\.(png|jpe?g|webp|gif|avif|svg)$/i.test(yol)) return { tur: "gorsel", ad: "Görsel", url, oneri, gorsel: url, kucuk: url };
  if (/\.(mp4|webm|mov)$/i.test(yol)) return { tur: "video", ad: "Video", url, oneri, video: url };
  if (/\.pdf$/i.test(yol)) return { tur: "pdf", ad: "PDF", url, oneri, neden: "PDF ayrı sekmede açılıyor.", not: "PDF’in sayfanın içinde açılması için Drive linki kullanın." };
  return { tur: "baglanti", ad: ev, url, neden: "Bu link sayfanın içinde açılmıyor. Kaynağında açıp bakın." };
}
function topluCoz(metin) {
  const cikti = [];
  for (let s of String(metin || "").split(/\r?\n/)) {
    s = s.trim().replace(/^\[?\d{1,2}[./]\d{1,2}[./]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\]?\s*[-–]?\s*[^:\d]{1,40}:\s*/, "").replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, "$1 $2").replace(/(^|[\s(])((?:(?:drive|docs)\.google\.com|(?:www\.)?(?:figma|youtube|vimeo|dropbox|instagram|wetransfer)\.com|(?:app\.|next\.)?frame\.io|f\.io|we\.tl|youtu\.be)\/)/gi, "$1https://$2");
    const linkler = (s.match(/https?:\/\/[^\s,;<>"]+/g) || []).filter(guvenliUrl);
    let t = s;
    for (const l of linkler) t = t.replace(l, " ");
    t = t.trim();
    if (!t && !linkler.length) continue;
    if (!linkler.length && BASLIK.test(t.toLocaleLowerCase("tr").replace(/[*_#]/g, "").trim())) continue;
    let tarih2 = null, saat2 = null, tip = null;
    for (const uc of ["son", "bas"]) for (let eski; eski !== t; ) {
      eski = t;
      t = t.replace(uc === "bas" ? SUS_BAS : SUS_SON, (m2) => uc === "bas" && /^\d/.test(m2) && KALIP.bas.tarih.test(t) ? m2 : "").trim();
      const k = KALIP[uc];
      let m;
      if (!tarih2 && (m = t.match(k.tarih))) {
        const q = m.groups, gun2 = +(q.g1 || q.g2 || q.g3), ay = q.ad ? AY.indexOf(q.ad.toLocaleLowerCase("tr").slice(0, 3)) + 1 : +(q.a1 || q.a2), y = q.y1 || q.y2 || q.y3;
        if (gun2 >= 1 && ay >= 1 && ay <= 12 && gun2 <= new Date(Date.UTC(y ? +y : 2028, ay, 0)).getUTCDate()) {
          tarih2 = { gun: gun2, ay, yil: y ? y.length === 2 ? 2e3 + +y : +y : null };
          t = t.replace(m[0], "").trim();
          continue;
        }
      }
      if (!saat2 && (m = t.match(k.saat))) {
        saat2 = m.groups.sa.padStart(2, "0") + ":" + m.groups.dk;
        t = t.replace(k.saat, "").trim();
        continue;
      }
      if (!tip) {
        for (const [ad2, r] of k.tur) if (r.test(t)) {
          tip = ad2;
          t = t.replace(r, "").trim();
          break;
        }
      }
    }
    const baslik = t.replace(/\*\*|__/g, "").replace(/\s+/g, " ").trim();
    if (!baslik && !tarih2 && !tip && cikti.length) {
      cikti.at(-1).linkler.push(...linkler);
      continue;
    }
    cikti.push({ baslik, linkler, tarih: tarih2, saat: saat2, tip });
  }
  return cikti;
}
var SAYI, ANAHTAR, adindan, KART, AY, AY_AD, GUN, TUR, SON, ON, TARIH, kalip, KALIP, BASLIK, SUS_BAS, SUS_SON;
var init_baglanti = __esm({
  "src/baglanti.js"() {
    SAYI = /^\d+$/;
    ANAHTAR = /^[\w-]+$/;
    adindan = (s) => {
      try {
        return decodeURIComponent(s || "").replace(/\.\w{2,4}$/, "").replace(/[-_+]+/g, " ").trim();
      } catch {
        return "";
      }
    };
    KART = [
      [["frame.io", "f.io"], "Frame.io", "Video, Frame.io’da izleniyor ve notlar orada kalıyor.", "Kapak görseli eklerseniz müşteri burada ne olduğunu görür. Onay videosu için Vimeo ya da Drive linki sayfanın içinde oynar."],
      [["wetransfer.com", "we.tl"], "WeTransfer", "Dosyalar WeTransfer’dan indiriliyor; link bir süre sonra kapanır.", "WeTransfer linki kısa sürede kapanır (ücretsiz planda en çok 3 gün). Kalıcı olması için dosyayı Drive’a koyun."],
      [["onedrive.live.com", "1drv.ms", "sharepoint.com"], "OneDrive", "Dosya kurum hesabıyla OneDrive’da açılıyor.", "Kapak görseli eklerseniz dosyayı açamayan da burada ne olduğunu görür."],
      [["canva.com", "canva.link"], "Canva", "Tasarım Canva’da açılıyor.", "Sayfanın içinde görünmesi için PDF ya da görsel olarak Drive’a koyun."]
    ];
    AY = ["oca", "şub", "mar", "nis", "may", "haz", "tem", "ağu", "eyl", "eki", "kas", "ara"];
    AY_AD = "(?:ocak|oca|şubat|şub|mart|mar|nisan|nis|mayıs|may|haziran|haz|temmuz|tem|ağustos|ağu|eylül|eyl|ekim|eki|kasım|kas|aralık|ara)";
    GUN = "(?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar|pzt|sal|çar|per|cum|cmt|paz)";
    TUR = { reel: "reels?|video", carousel: "carousel|kaydırmalı", story: "story|hikâye|hikaye", post: "post|tekli gönderi|tek görsel" };
    SON = "(?=$|[\\s,;:|)\\]–-])";
    ON = "(?:^|(?<=[\\s,;:|(\\[–-]))";
    TARIH = `(?:${GUN}[\\s,]+)?(?:(?<y1>\\d{4})-(?<a1>\\d{2})-(?<g1>\\d{2})|(?<g2>\\d{1,2})[./](?<a2>\\d{1,2})(?:[./](?<y2>\\d{4}|\\d{2}))?\\.?|(?<g3>\\d{1,2})\\s+(?<ad>${AY_AD})(?:\\s+(?<y3>\\d{4}))?)(?:[\\s,]+${GUN})?`;
    kalip = (s, uc) => new RegExp(uc === "bas" ? `^[(\\[]?(?:${s})[)\\]]?${SON}` : `${ON}[(\\[]?(?:${s})[)\\]]?$`, "iu");
    KALIP = Object.fromEntries(["bas", "son"].map((u) => [u, { tarih: kalip(TARIH, u), saat: kalip("(?:saat\\s+)?(?<sa>[01]?\\d|2[0-3]):(?<dk>[0-5]\\d)", u), tur: Object.entries(TUR).map(([k, v]) => [k, kalip(v, u)]) }]));
    BASLIK = new RegExp(`^(?:${AY_AD}\\s*(?:\\d{4})?\\s*(?:(?:ayı\\s+)?(?:içerik|plan|takvim|paylaşım)\\p{L}*)*)\\s*:?$`, "iu");
    SUS_BAS = /^(?:[\s\-–—|:;,•*_#>.]+|\[[ xX]?\]|\d{1,2}[).](?=\s)|\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)/u;
    SUS_SON = /(?:[\s\-–—|:;,•*_]+|\p{Extended_Pictographic}\u{FE0F}?)$/u;
  }
});

// src/arayuz/hareket.js
function yerTut(k, kaynak) {
  const i = k?.querySelector("img.tam");
  if (!i || i.complete && i.naturalWidth || !kaynak?.naturalWidth) return;
  const kare = k.closest(".kare").getBoundingClientRect(), ust = parseFloat(getComputedStyle(i).maxHeight) || kare.height, o = Math.min(kare.width / kaynak.naturalWidth, ust / kaynak.naturalHeight);
  Object.assign(i.style, { width: `${kaynak.naturalWidth * o}px`, height: `${kaynak.naturalHeight * o}px`, background: `url("${CSS.escape ? kaynak.currentSrc.replace(/["\\]/g, "\\$&") : ""}") center/cover` });
  const bitir = () => {
    i.style.width = i.style.height = i.style.background = "";
  };
  i.addEventListener("load", bitir, { once: true });
  i.addEventListener("error", bitir, { once: true });
}
function gecis(ciz, { yon = "yan", gir, cik } = {}) {
  const kaynak = gir && kucukGorsel(gir), resim = kaynak?.querySelector("img");
  if (!document.startViewTransition || sakin() || kendi && performance.now() - kendi < 1500) {
    kendi = 0;
    ciz();
    yerTut(buyukGorsel(), resim);
    return Promise.resolve();
  }
  suren?.skipTransition();
  const adli = /* @__PURE__ */ new Set(), ad2 = (e, n) => {
    if (e) {
      e.style.viewTransitionName = n;
      adli.add(e);
    }
  }, sil = () => {
    adli.forEach((e) => {
      e.style.viewTransitionName = "";
    });
    adli.clear();
  };
  const kipler = () => yon === "kip" && document.querySelectorAll(".parcali").forEach((x, n) => ad2(x.querySelector("[aria-pressed=true]"), "kip-" + n));
  kipler();
  const ilk = gir ? kaynak : cik ? buyukGorsel() : null;
  if (gorunur(ilk)) ad2(ilk, "gorsel");
  kok.dataset.gecis = yon;
  const g = suren = document.startViewTransition(() => {
    sil();
    ciz();
    kipler();
    const son = gir ? buyukGorsel() : cik ? kucukGorsel(cik) : null;
    yerTut(gir && son, resim);
    if (ilk && gorunur(son)) ad2(son, "gorsel");
  });
  g.ready.catch(() => {
  });
  g.finished.catch(() => {
  }).finally(() => {
    sil();
    if (suren === g) {
      suren = null;
      delete kok.dataset.gecis;
    }
  });
  return g.updateCallbackDone;
}
function acilis(k) {
  if (sakin()) return;
  const B = [...k.querySelectorAll(".ust, .ev-kapak, .ev-logo, .ev > *:not(.ev-kapak,.ev-logo), .panel, .kuyu, .sayfa, .karsila>div, .paket>*, .tek>*")].filter(gorunur).slice(0, 14);
  B.forEach((e, n) => e.animate([{ opacity: 0, translate: "0 14px" }, { opacity: 1, translate: "0 0" }], { duration: 560, delay: Math.min(n * 45, 360), easing: EGRI, fill: "backwards" }));
  k.querySelectorAll(".adim-yol").forEach((e, n) => gorunur(e) && e.animate([{ clipPath: "inset(-4px 100% -4px 0)" }, { clipPath: "inset(-4px 0 -4px 0)" }], { duration: 650, delay: 160 + n * 70, easing: EGRI, fill: "backwards" }));
}
function slaytGir(x, yon) {
  if (sakin() || !x) return;
  x.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  x.animate([{ opacity: 0, translate: `${yon < 0 ? -2.5 : 2.5}vw 0` }, { opacity: 1, translate: "0 0" }], { duration: 480, easing: EGRI });
  grafik(x);
}
function slaytlariIzle(L, anahtar2) {
  if (!globalThis.IntersectionObserver || sakin()) return;
  const g = new IntersectionObserver((G) => G.forEach((x) => {
    if (!x.isIntersecting) return;
    g.unobserve(x.target);
    gorulen.add(x.target.dataset.gir);
    grafik(x.target);
  }), { threshold: 0.2 });
  L.forEach((x, n) => {
    const k = `${anahtar2}:${n}`;
    if (gorulen.has(k) || !x.querySelector(".blok, .rp-cubuk, .rp-egri")) return;
    x.dataset.gir = k;
    g.observe(x);
  });
}
function cekKapat(d, kapat) {
  let y0 = null, dy = 0, t0 = 0;
  const bas = d.querySelector("header");
  if (!bas) return;
  bas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || e.target.closest("button,a,input") || !matchMedia("(max-width:720px)").matches) return;
    y0 = e.clientY;
    t0 = e.timeStamp;
    dy = 0;
    bas.setPointerCapture(e.pointerId);
    d.style.transition = "none";
  });
  bas.addEventListener("pointermove", (e) => {
    if (y0 === null) return;
    dy = Math.max(0, e.clientY - y0);
    d.style.translate = `0 ${dy}px`;
  });
  const birak = (e) => {
    if (y0 === null) return;
    y0 = null;
    d.style.transition = "";
    const hizli = dy > 40 && dy / (e.timeStamp - t0) > 0.6;
    if ((dy > d.offsetHeight * 0.3 || hizli) && kapat() !== false) {
      d.style.translate = "";
      return;
    }
    d.style.translate = "";
  };
  bas.addEventListener("pointerup", birak);
  bas.addEventListener("pointercancel", birak);
}
var az, kok, EGRI, sakin, gorunur, kucukGorsel, buyukGorsel, kendi, suren, cizim, cizildi, grafik, gorulen, bitince;
var init_hareket = __esm({
  "src/arayuz/hareket.js"() {
    az = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
    kok = globalThis.document?.documentElement;
    EGRI = "cubic-bezier(.32,.72,0,1)";
    sakin = () => !!az?.matches || document.hidden;
    gorunur = (e) => {
      if (!e) return false;
      const r = e.getBoundingClientRect();
      return r.width > 20 && r.bottom > 60 && r.top < innerHeight - 20 && r.right > 0 && r.left < innerWidth;
    };
    kucukGorsel = (id) => id && [...document.querySelectorAll(`main a[href$=".${CSS.escape(id)}"] .kucuk, main a[href$="#icerik.${CSS.escape(id)}"] .kucuk, main a[href$="#karar.${CSS.escape(id)}"] .kucuk`)].find(gorunur);
    buyukGorsel = () => [...document.querySelectorAll(".detay-sol .yaprak")].find((y) => {
      const s = y.parentElement;
      return Math.abs(y.offsetLeft - s.offsetLeft - s.scrollLeft) < 8;
    })?.querySelector(".vid, .cerceve, .resim");
    kendi = 0;
    globalThis.addEventListener?.("popstate", (e) => {
      if (e.hasUAVisualTransition) kendi = performance.now();
    });
    suren = null;
    if (kok) {
      const atla = () => suren?.skipTransition();
      for (const o of ["pointerdown", "wheel", "keydown"]) addEventListener(o, atla, { capture: true, passive: true });
      addEventListener("click", (e) => {
        if (e.target !== kok || !e.isTrusted) return;
        const { clientX: x, clientY: y } = e;
        atla();
        const dene2 = (n) => {
          const h = document.elementFromPoint(x, y);
          if (h && h !== kok) {
            const d = h.closest("a,button,label,summary,input,textarea,select") || h;
            d.focus?.({ preventScroll: true });
            d.click();
          } else if (n) requestAnimationFrame(() => dene2(n - 1));
        };
        dene2(6);
      }, true);
    }
    cizim = 0;
    cizildi = () => {
      cizim = performance.now();
    };
    globalThis.document?.addEventListener("load", (e) => {
      const i = e.target;
      if (i.tagName !== "IMG" || sakin() || suren || performance.now() - cizim < 120 || i.style.background) return;
      i.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
    }, true);
    grafik = (k) => {
      k.querySelectorAll(".blok, .rp-cubuk .dolu, .rp-egri").forEach((e, n) => {
        const egri2 = e.matches(".rp-egri");
        e.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: egri2 ? 1100 : 750, delay: 120 + Math.min(n * 55, 500), easing: EGRI, fill: "backwards" });
      });
    };
    gorulen = /* @__PURE__ */ new Set();
    bitince = async (e) => {
      await Promise.allSettled((e.getAnimations?.({ subtree: false }) || []).map((a) => a.finished));
    };
  }
});

// src/arayuz/yardimci.js
function bildir(metin, hata = false, geri2) {
  const e = document.getElementById("bildirim");
  e.textContent = metin;
  if (geri2) {
    const b = document.createElement("button");
    b.textContent = "Geri al" + (tusla ? MAC ? " (⌘Z)" : " (Ctrl+Z)" : "");
    b.setAttribute("aria-keyshortcuts", MAC ? "Meta+Z" : "Control+Z");
    b.onclick = () => {
      sustur(e);
      Promise.resolve().then(geri2).catch((x) => bildir(`Geri alınamadı: ${x.message}`, true));
    };
    e.append(" ", b);
  }
  e.className = "acik" + (hata ? " hata" : "");
  const sure2 = geri2 ? 1e4 : hata ? 6e3 : 3200, bitir = () => {
    if (e.contains(document.activeElement)) zam = setTimeout(bitir, sure2);
    else sustur(e);
  };
  clearTimeout(zam);
  zam = setTimeout(bitir, sure2);
}
async function kopyala(metin) {
  try {
    await navigator.clipboard.writeText(metin);
    bildir("Kopyalandı");
  } catch {
    const t = document.createElement("textarea");
    t.value = metin;
    t.readOnly = true;
    t.style.cssText = "position:fixed;top:0;opacity:0";
    (document.querySelector("dialog[open]") || document.body).append(t);
    t.select();
    t.setSelectionRange(0, metin.length);
    const ok = document.execCommand("copy");
    t.remove();
    bildir(ok ? "Kopyalandı" : "Kopyalanamadı; metni seçip kopyalayın", !ok);
  }
}
function pencere(icerik2, { sinif = "", acildi } = {}) {
  const d = document.createElement("dialog");
  d.className = sinif;
  d.innerHTML = cevir(icerik2);
  document.body.append(d);
  let kirli = false;
  d.addEventListener("input", (e) => {
    if (e.target.type !== "checkbox") kirli = true;
  });
  const kapat = () => {
    d.close();
  }, birak = () => {
    d.dispatchEvent(new Event("birakildi"));
    kapat();
  };
  d.addEventListener("close", async () => {
    d.inert = true;
    await bitince(d);
    d.remove();
  });
  let uyarildi = false;
  const dur = () => {
    const h = d.querySelector(".form-hata");
    if (!kirli || !h || uyarildi) return false;
    uyarildi = true;
    h.textContent = "Yazdıklarınız kaydedilmedi. Yine de kapatmak için bir kez daha basın.";
    return true;
  };
  d.addEventListener("cancel", (e) => {
    if (e.target !== d) return;
    if (dur()) e.preventDefault();
    else d.dispatchEvent(new Event("birakildi"));
  });
  d.addEventListener("gerigel", (e) => {
    e.preventDefault();
    if (!dur()) kapat();
  });
  d.addEventListener("click", (e) => {
    if (e.target.closest("[data-kapat]") ? !dur() : e.target === d && !kirli) birak();
  });
  cekKapat(d, () => dur() ? false : birak());
  d.showModal();
  geriYeri();
  acildi?.(d, kapat);
  (!matchMedia("(pointer:coarse)").matches && d.querySelector("input:not([type=checkbox]),textarea,select") || d.querySelector(".ana"))?.focus({ preventScroll: true });
  return { d, kapat };
}
function form({ baslik, alanlar, dugme = "Kaydet", not, kaydet, sil, degisti, sakla }) {
  const alan = (a) => {
    const o = { id: "f-" + a.ad, name: a.ad }, zor = a.zorunlu ? ham("required") : "";
    const g = a.tip === "satirlar" ? html`<div class="satir-kutular" data-satirlar="${a.ad}">${[...a.deger || [], {}].map((x, n) => satirKutulari(a, n, x))}</div>` : a.tip === "secim" ? html`<select id="${o.id}" name="${a.ad}">${a.secenek.map(([v, t]) => html`<option value="${v}" ${v === (a.deger ?? "") ? ham("selected") : ""}>${t}</option>`)}</select>` : a.tip === "metin" ? html`<textarea id="${o.id}" name="${a.ad}" rows="${a.satir || 4}" placeholder="${a.ornek || ""}" ${zor}>${a.deger ?? ""}</textarea>` : html`<input id="${o.id}" name="${a.ad}" type="${a.tip || "text"}" value="${a.deger ?? ""}" placeholder="${a.ornek || (a.tip === "month" ? "Örneğin 2026-11" : "")}" ${zor} ${a.tip === "number" ? ham('min="0" step="any"') : ""} ${a.tip === "url" ? ham('inputmode="url" autocapitalize="off"') : ""} ${a.oneri ? ham(`list="${o.id}-oneri" autocomplete="off"`) : ""}>${a.oneri ? html`<datalist id="${o.id}-oneri">${a.oneri.map((x) => html`<option value="${x}">`)}</datalist>` : ""}`;
    return html`<div class="alan ${a.yarim ? "yarim" : ""}">${a.tip === "satirlar" ? html`<b class="etiket">${a.etiket}</b>` : html`<label for="${o.id}">${a.etiket}</label>`}${g}${a.ipucu ? html`<small>${a.ipucu}</small>` : ""}<div data-ek="${a.ad}"></div></div>`;
  };
  return pencere(html`<form method="dialog" class="form"><header><h2>${baslik}</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header>
    ${not ? html`<p class="soluk">${not}</p>` : ""}<div class="alanlar">${alanlar.filter((a) => !a.devam).map(alan)}</div>${alanlar.some((a) => a.devam) ? html`<details class="form-devam"><summary>Diğer ayarlar</summary><div class="alanlar">${alanlar.filter((a) => a.devam).map(alan)}</div></details>` : ""}<p class="form-hata" role="alert"></p>
    <footer>${sil ? html`<button type="button" class="dugme sil">${sil.etiket || "Sil"}</button>` : ""}<span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">${dugme}</button></footer></form>`, {
    acildi(d, kapat) {
      const f = d.querySelector("form"), al = () => Object.fromEntries(new FormData(f)), h = d.querySelector(".form-hata"), ana = d.querySelector(".ana"), ilk = al(), yer = "hub.form." + sakla;
      const ekle = (k) => {
        const a = alanlar.find((x) => x.ad === k), y = d.querySelector(`[data-satirlar="${k}"]`);
        y.insertAdjacentHTML("beforeend", satirKutulari(a, y.children.length).s);
      };
      f.addEventListener("input", (e) => {
        const y = e.target.closest(".satir-kutu");
        if (y && !y.nextElementSibling) ekle(y.parentElement.dataset.satirlar);
      });
      if (sakla) {
        const esas = {}, fark3 = () => Object.fromEntries(Object.entries(al()).filter(([k, x]) => x !== (ilk[k] ?? "")).map(([k, x]) => [k, [x, esas[k] ?? ilk[k] ?? ""]]));
        let o;
        try {
          o = JSON.parse(bellek.getItem(yer));
        } catch {
        }
        if (o && Object.keys(o).length) {
          const degisen = /* @__PURE__ */ new Set();
          for (const [k, [x, onceki]] of Object.entries(o)) {
            const [a, n] = k.split(".");
            while (n && n < 50 && !f.elements[k] && f.querySelector(`[data-satirlar="${a}"]`)) ekle(a);
            if (f.elements[k]) f.elements[k].value = x;
            if (onceki == null) continue;
            esas[k] = onceki;
            const simdiki = ilk[k] ?? "";
            if (simdiki !== onceki && simdiki !== x) {
              degisen.add(alanlar.find((y) => y.ad === a).etiket);
              if (!n) d.querySelector(`[data-ek="${k}"]`).innerHTML = html`<p class="uyari">Şu anki hâli: ${simdiki || "boş"}</p>`.s;
            }
          }
          f.querySelector(".alanlar").insertAdjacentHTML("beforebegin", html`<p class="soluk">Yarım kalan yazınız geri geldi.</p>${degisen.size ? html`<p class="uyari">Siz yazdıktan sonra değişti: ${[...degisen].join(", ")}. Kaydederseniz sizin yazdığınız geçer.</p>` : ""}`.s);
          f.dispatchEvent(new Event("input", { bubbles: true }));
        }
        f.addEventListener("input", () => bellek.setItem(yer, JSON.stringify(fark3())));
        d.addEventListener("birakildi", () => bellek.removeItem(yer));
      }
      f.addEventListener("invalid", (e) => e.target.closest("details")?.setAttribute("open", ""), true);
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (ana.disabled) return;
        ana.disabled = true;
        h.textContent = "";
        try {
          const v = al();
          await kaydet(v, d, Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== (ilk[k] ?? ""))));
          if (sakla) bellek.removeItem(yer);
          kapat();
        } catch (x) {
          h.textContent = x.message;
          ana.disabled = false;
        }
      });
      const s = d.querySelector(".sil");
      let emin = false;
      s?.addEventListener("click", async () => {
        if (!emin) {
          emin = true;
          s.textContent = sil.uyari || "Emin misiniz? Geri alınamaz";
          return;
        }
        try {
          await sil.yap();
          if (sakla) bellek.removeItem(yer);
          kapat();
        } catch (x) {
          h.textContent = x.message;
        }
      });
      if (degisti) f.addEventListener("input", (e) => degisti(e.target.name, al(), d));
    }
  });
}
var Ham, ham, kac, cevir, html, AYLAR, GUNLER, ayAdi, ayKay, gun, tarih, kisaTarih, haftaGunu, gunFarki, yakin, saat, DURUM, TIP, durumEt, depo, kisi, ad, bellekKisi, bellek, gezildi, eklendi, adres, geriYeri, geriKarsila, zam, tusla, MAC, sustur, satirKutulari;
var init_yardimci = __esm({
  "src/arayuz/yardimci.js"() {
    init_hareket();
    Ham = class {
      constructor(s) {
        this.s = s;
      }
    };
    ham = (s) => new Ham(s);
    kac = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    cevir = (v) => v instanceof Ham ? v.s : Array.isArray(v) ? v.map(cevir).join("") : v === false || v == null ? "" : kac(v);
    html = (p, ...v) => new Ham(p.reduce((a, s, i) => a + s + (i < v.length ? cevir(v[i]) : ""), ""));
    AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    GUNLER = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
    ayAdi = (ay) => {
      const [y, a] = ay.split("-");
      return AYLAR[a - 1] + " " + y;
    };
    ayKay = (ay, n) => {
      const [y, a] = ay.split("-").map(Number), d = new Date(Date.UTC(y, a - 1 + n, 1));
      return d.toISOString().slice(0, 7);
    };
    gun = (t) => t.length > 10 ? new Date(t).toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" }) : t;
    tarih = (t) => t ? gun(t).split("-").reverse().join(".") : "";
    kisaTarih = (t) => {
      if (!t) return "";
      const g = gun(t);
      return +g.slice(8, 10) + " " + AYLAR[+g.slice(5, 7) - 1].slice(0, 3);
    };
    haftaGunu = (t) => ((/* @__PURE__ */ new Date(t + "T00:00:00Z")).getUTCDay() + 6) % 7;
    gunFarki = (a, b) => Math.round((Date.parse(gun(b)) - Date.parse(gun(a))) / 864e5);
    yakin = (t, bugun) => {
      const f = gunFarki(bugun, t);
      return f === 0 ? "bugün" : f === 1 ? "yarın" : f === -1 ? "dün" : f > 0 ? f + " gün sonra" : -f + " gün önce";
    };
    saat = (z) => new Date(z).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    DURUM = { taslak: "Taslak", onayda: "Onayda", revizyon: "Revizyonda", onayli: "Onaylı", yayinda: "Yayında" };
    TIP = { post: "Tekli", carousel: "Kaydırmalı", reel: "Reels", story: "Hikâye" };
    durumEt = (d) => html`<span class="durum d-${d}"><i></i>${DURUM[d]}</span>`;
    depo = (() => {
      try {
        localStorage.setItem("hub.d", "1");
        return localStorage;
      } catch {
        const m = {};
        return { getItem: (k) => m[k] ?? null, setItem: (k, v) => {
          m[k] = String(v);
        }, removeItem: (k) => {
          delete m[k];
        } };
      }
    })();
    kisi = "";
    ad = (k) => /^hub\.(not|form|toplu|giris)\./.test(k) ? k + "@" + kisi : k;
    bellekKisi = (k) => {
      kisi = k;
    };
    bellek = { getItem: (k) => depo.getItem(ad(k)), setItem: (k, v) => depo.setItem(ad(k), v), removeItem: (k) => depo.removeItem(ad(k)) };
    gezildi = false;
    eklendi = false;
    adres = globalThis.location?.href;
    geriYeri = () => {
      if (!gezildi && !eklendi) {
        history.pushState(null, "", adres = location.href);
        eklendi = true;
      }
    };
    geriKarsila = () => {
      const d = [...document.querySelectorAll("dialog[open]")].pop();
      return !!d && !d.dispatchEvent(new Event("gerigel", { cancelable: true }));
    };
    if (globalThis.window) {
      addEventListener("hashchange", () => {
        gezildi = true;
        adres = location.href;
      });
      addEventListener("popstate", () => {
        if (location.href !== adres || !eklendi) return;
        eklendi = false;
        if (geriKarsila() && document.querySelector("dialog[open]")) geriYeri();
      });
    }
    tusla = false;
    MAC = /Mac|iP(hone|ad)/.test(globalThis.navigator?.platform || "");
    if (globalThis.window) {
      for (const [ad2, v] of [["keydown", true], ["pointerdown", false]]) document.addEventListener(ad2, () => {
        tusla = v;
      }, true);
      document.addEventListener("keydown", (e) => {
        if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== "z" || e.target.closest?.("input,textarea,select") || document.querySelector("dialog[open]")) return;
        const b = document.querySelector("#bildirim.acik button");
        if (b) {
          e.preventDefault();
          b.click();
        }
      });
    }
    sustur = (e) => {
      clearTimeout(zam);
      e.className = "";
      zam = setTimeout(() => e.replaceChildren(), 260);
    };
    satirKutulari = (a, n, o = {}) => html`<div class="satir-kutu">${a.sutunlar.map((c) => html`<input name="${a.ad}.${n}.${c.k}" value="${o[c.k] ?? ""}" placeholder="${c.ornek}" aria-label="${a.etiket}, ${n + 1}. satır: ${c.ornek}" style="flex-grow:${c.pay || 1}" ${c.sayi ? ham('inputmode="numeric"') : ""}>`)}</div>`;
  }
});

// src/plan.js
function ayBul(metin) {
  const r = String(metin || "").match(/(?:^|\D)(0[1-9]|1[0-2])[ ._/-]?(20\d\d)(?:\D|$)/), n = ayAra(metin), y = yilAra(metin);
  return n >= 0 && y ? ayYaz(y, n) : r ? `${r[2]}-${r[1]}` : null;
}
function kapakAyi(metin) {
  const n = ayAra(metin), t = String(metin).match(/(\d{1,2})\s*[.,]\s*(\d{1,2})\s*[.,]\s*(20\d\d)/);
  if (n < 0 || !t) return ayBul(metin);
  const f = n - (+t[2] - 1);
  return ayYaz(+t[3] + (f > 6 ? -1 : f < -6 ? 1 : 0), n);
}
function yilsizAy(metin, bugun) {
  const n = ayAra(metin);
  if (n < 0) return null;
  const y = +bugun.slice(0, 4), a = +bugun.slice(5, 7) - 1;
  return ayYaz(n > a + 1 ? y - 1 : a === 11 && n === 0 ? y + 1 : y, n);
}
function linkleriCoz(metin) {
  const l = [], var_ = /* @__PURE__ */ new Set();
  let ay = null;
  for (const s of String(metin || "").split(/\n/)) {
    const U = [...s.matchAll(/https?:\/\/(?:drive|docs)\.google\.com\/[^\s<>"')\]]+/g)].map((x) => x[0]), ad2 = s.replace(/https?:\S+/g, " ");
    ay = ayBul(ad2) || (ad2.trim() && ayAra(ad2) >= 0 ? null : ay);
    for (const u of U) {
      const f = u.match(/\/folders\/([\w-]{15,})/), d = u.match(/\/file\/d\/([\w-]{15,})/) || u.match(/[?&]id=([\w-]{15,})/), id = (f || d || [])[1];
      if (id && !var_.has(id)) {
        var_.add(id);
        l.push({ id, ay, cins: f ? "klasor" : /\/file\/d\//.test(u) ? "dosya" : "belirsiz" });
      }
    }
  }
  return l;
}
async function aylariBul(listele, id, { enCok: enCok2 = 150 } = {}) {
  let say2 = 0;
  const bak = (i) => {
    if (++say2 > enCok2) throw new Error("Bu klasör çok büyük. Ay klasörlerinin linklerini tek tek yapıştırın.");
    return listele(i);
  }, aylar2 = [];
  async function topla(k, yer, kat, son) {
    const alt = k.l.filter((x) => x.klasor);
    son.dosyalar.push(...k.l.filter((x) => !x.klasor).map((x) => ({ id: x.id, ad: x.ad, yer, cins: cinsi(x.ad) })));
    if (kat >= 4) return;
    await Promise.all(alt.map(async (a) => {
      if (ESKI.test(duz(a.ad.trim()))) return void son.atlanan.push(a.ad);
      const y = yer ? yer + " / " + a.ad : a.ad;
      let c;
      try {
        c = await bak(a.id);
      } catch (e) {
        if (/çok büyük/.test(e.message)) throw e;
        return void son.acilmayan.push(y);
      }
      await topla(c, y, kat + 1, son);
    }));
  }
  async function gez(k, id2, yol, kat) {
    const P = k.l.filter((x) => !x.klasor && cinsi(x.ad) === "pdf"), alt = k.l.filter((x) => x.klasor);
    if (P.some((x) => planPuani(x) >= 20) || P.length && (/plan/.test(duz(k.ad)) || !alt.length)) {
      const s = { id: id2, ad: [...yol, k.ad].join(" / "), dosyalar: [], acilmayan: [], atlanan: [] };
      await topla(k, "", 0, s);
      s.dosyalar.sort((a, b) => a.yer.localeCompare(b.yer, "tr", { numeric: true }));
      s.plan = planSec(s.dosyalar);
      if (s.plan) aylar2.push(s);
      return;
    }
    if (kat >= 4) return;
    const p = alt.filter((x) => /plan/.test(duz(x.ad))), z = p.length ? p : alt.filter((x) => ayAra(x.ad) >= 0 || /\d{4}|^\d{1,2}([^\d]|$)|sosyal|social|teslim/.test(duz(x.ad)));
    await Promise.all((z.length ? z : alt).filter((x) => !ESKI.test(duz(x.ad.trim()))).map(async (a) => {
      let c;
      try {
        c = await bak(a.id);
      } catch (e) {
        if (/çok büyük/.test(e.message)) throw e;
        return;
      }
      await gez(c, a.id, [...yol, k.ad], kat + 1);
    }));
  }
  await gez(await bak(id), id, [], 0);
  return aylar2.map((a) => ({ ...a, ay: ayBul(a.plan.ad) || ayBul(a.ad) }));
}
function kutular(p, w, h, { enAz: enAz2 = [0.05, 0.08], esik = 12 } = {}) {
  const z = [p[0], p[1], p[2]], dolu = new Uint8Array(w * h), g = new Uint8Array(w * h);
  for (let i = 0, k = 0; i < w * h; i++, k += 4) if (Math.max(Math.abs(p[k] - z[0]), Math.abs(p[k + 1] - z[1]), Math.abs(p[k + 2] - z[2])) > esik) dolu[i] = 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (dolu[y * w + x]) for (let b = Math.max(0, y - 1); b <= Math.min(h - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(w - 1, x + 1); a++) g[b * w + a] = 1;
  let K = [];
  const yigin = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (g[i] !== 1) continue;
    let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
    yigin[n++] = i;
    g[i] = 2;
    while (n) {
      const j = yigin[--n], x = j % w, y = (j - x) / w;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x && g[j - 1] === 1) {
        g[j - 1] = 2;
        yigin[n++] = j - 1;
      }
      if (x < w - 1 && g[j + 1] === 1) {
        g[j + 1] = 2;
        yigin[n++] = j + 1;
      }
      if (y && g[j - w] === 1) {
        g[j - w] = 2;
        yigin[n++] = j - w;
      }
      if (y < h - 1 && g[j + w] === 1) {
        g[j + w] = 2;
        yigin[n++] = j + w;
      }
    }
    if (x1 - x0 > 8 && y1 - y0 > 8) K.push({ x0, y0, x1: x1 + 1, y1: y1 + 1 });
  }
  for (let d = true; d; ) {
    d = false;
    for (let i = 0; i < K.length && !d; i++) for (let j = i + 1; j < K.length; j++) {
      const a = K[i], b = K[j];
      if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) {
        K[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) };
        K.splice(j, 1);
        d = true;
        break;
      }
    }
  }
  K = K.filter((k) => k.x1 - k.x0 >= w * enAz2[0] && k.y1 - k.y0 >= h * enAz2[1]);
  const s = [], L = K.sort((a, b) => a.y0 - b.y0);
  for (const k of L) {
    const r = s.find((r2) => k.y0 < r2[0].y0 + (r2[0].y1 - r2[0].y0) / 2);
    if (r) r.push(k);
    else s.push([k]);
  }
  return s.flatMap((r) => r.sort((a, b) => a.x0 - b.x0));
}
function yaziMi(p, w, k) {
  const z = [p[0], p[1], p[2]], N = [];
  let bos2 = 0, n = 0, en = 0, m = z;
  for (let y = k.y0; y < k.y1; y += 2) for (let x = k.x0; x < k.x1; x += 2) {
    const i = (y * w + x) * 4, d = [p[i] - z[0], p[i + 1] - z[1], p[i + 2] - z[2]], u = Math.hypot(...d);
    n++;
    if (u < 24) bos2++;
    else {
      N.push(d);
      if (u > en) {
        en = u;
        m = d;
      }
    }
  }
  if (!N.length || bos2 / n < 0.4 || en < 150) return false;
  const e = m.map((v) => v / en);
  let uyan = 0, dolu = 0;
  for (const d of N) {
    const t = d[0] * e[0] + d[1] * e[1] + d[2] * e[2];
    if (Math.hypot(d[0] - t * e[0], d[1] - t * e[1], d[2] - t * e[2]) < 30) uyan++;
    if (t > en * 0.8) dolu++;
  }
  return uyan / N.length > 0.97 && dolu / N.length > 0.5;
}
function yazisiz(K, p, w) {
  const Y = new Set(K.filter((k) => yaziMi(p, w, k))), alan = (k) => (k.x1 - k.x0) * (k.y1 - k.y0), oran = (k) => (k.x1 - k.x0) / (k.y1 - k.y0), ana = K.filter((k) => !Y.has(k)).sort((a, b) => alan(b) - alan(a))[0];
  return Y.size && ana ? K.filter((k) => !Y.has(k) || Math.abs(oran(k) / oran(ana) - 1) < 0.03) : K;
}
function sutunBasi(p, w, h, K, beklenen = 0.425) {
  const a = K[0], son = Math.round(w * beklenen);
  if (!a || a.x1 >= son) return a ? a.x1 : 0;
  const dolu = (x, y) => {
    const i = (y * w + x) * 4;
    return Math.max(Math.abs(p[i] - p[0]), Math.abs(p[i + 1] - p[1]), Math.abs(p[i + 2] - p[2])) > 60 && !K.some((k) => x >= k.x0 - 4 && x <= k.x1 + 4 && y >= k.y0 - 4 && y <= k.y1 + 4);
  };
  const ilk = Math.round(a.x1 + w * 0.01), y0 = Math.max(0, Math.round(a.y0)), y1 = Math.min(h, Math.round(a.y1));
  let gecen = 0;
  for (let y = y0; y < y1; y++) for (let x = Math.round(son - w * 0.01); x < son + w * 0.01; x++) if (dolu(x, y)) {
    gecen++;
    break;
  }
  if (gecen < (y1 - y0) * 0.03) return son;
  for (let x = ilk; x < son; x++) {
    let n = 0;
    for (let y = y0; y < y1; y++) if (dolu(x, y) && ++n > 3) return Math.max(a.x1, x - Math.round(w * 6e-3));
  }
  return son;
}
function yarila(p, w, h) {
  const W = w >> 1, H = h >> 1, y = new Uint8ClampedArray(W * H * 4), z = [p[0], p[1], p[2]];
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) {
    let en = -1, i = 0;
    for (const [q, r] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const k = ((b * 2 + r) * w + a * 2 + q) * 4, f = Math.max(Math.abs(p[k] - z[0]), Math.abs(p[k + 1] - z[1]), Math.abs(p[k + 2] - z[2]));
      if (f > en) {
        en = f;
        i = k;
      }
    }
    const o = (b * W + a) * 4;
    y[o] = p[i];
    y[o + 1] = p[i + 1];
    y[o + 2] = p[i + 2];
    y[o + 3] = 255;
  }
  return { p: y, w: W, h: H };
}
function bol(K) {
  if (K.length < 2) return K;
  const [a, ...l] = K, r = (a.x1 - a.x0) / (a.y1 - a.y0);
  const taban = l.map((k) => k.y0).sort((p, q) => p - q)[l.length >> 1];
  return [a, ...l.flatMap((k) => {
    const w = k.x1 - k.x0, h = k.y1 - k.y0, fazla = h / (w / r);
    if (l.length > 1 && fazla > 1.02 && fazla < 1.16) {
      const b = Math.round(w / r), alt = Math.abs(k.y0 - taban) < h * 0.02;
      return [{ ...k, ...alt ? { y1: k.y0 + b } : { y0: k.y1 - b }, bolundu: true, etiketli: true }];
    }
    const n = Math.round(w / h / r);
    if (n < 2 || n > 20 || Math.abs(w / h / r / n - 1) > 0.03) return [k];
    const e = w / n, p = e * 6e-3;
    return Array.from({ length: n }, (_, i) => ({ x0: Math.round(k.x0 + i * e + (i ? p : 0)), x1: Math.round(k.x0 + (i + 1) * e - (i < n - 1 ? p : 0)), y0: k.y0, y1: k.y1, bolundu: true }));
  })];
}
function esle(K) {
  if (K.length < 4) return K;
  const [a, ...l] = K, r = (a.x1 - a.x0) / (a.y1 - a.y0), en = (k) => k.x1 - k.x0, boy = (k) => k.y1 - k.y0, H = Math.max(...l.map(boy)), W = H * r;
  const tam = l.filter((k) => Math.abs(en(k) / W - 1) < 0.015 && Math.abs(boy(k) / H - 1) < 0.015);
  if (tam.length < 2 || tam.length === l.length || tam.some((k) => Math.abs(k.y0 - tam[0].y0) > H * 0.02)) return K;
  const X = tam.map((k) => k.x0).sort((p, q) => p - q), adim = Math.min(...X.slice(1).map((x, i) => (x - X[i]) / Math.max(1, Math.floor((x - X[i]) / W))));
  if (adim > W * 1.25) return K;
  return [a, ...l.map((k) => {
    if (tam.includes(k)) return k;
    const x = X[0] + Math.round((k.x0 + en(k) / 2 - W / 2 - X[0]) / adim) * adim, p = W * 0.02;
    return k.x0 >= x - p && k.x1 <= x + W + p && k.y0 >= tam[0].y0 - p && k.y1 <= tam[0].y1 + p ? { x0: Math.round(x), x1: Math.round(x + W), y0: tam[0].y0, y1: tam[0].y1, bolundu: true } : k;
  })];
}
function birlestir(ana, tr) {
  return ana.map((l) => {
    const e = tr.find((t) => Math.min(t.y1, l.y1) - Math.max(t.y0, l.y0) > (l.y1 - l.y0) / 2);
    if (!e) return l;
    const a = l.text.trim().split(/\s+/), b = e.text.trim().split(/\s+/);
    if (a.length !== b.length) return l;
    const trSatir = /[ışğçöüŞĞÇÖÜ]/.test(e.text);
    return { ...l, text: a.map((s, n) => !/ñ|^[#@]/.test(s) && s !== s.toUpperCase() && say(b[n].replace(/İ/g, /^I/.test(s) && trSatir ? "İ" : "I")) > say(s) && yakin2(s, b[n]) ? b[n] : s).join(" ") };
  });
}
function metinCoz(satirlar) {
  let no2 = null, once = null, metin = "", ic = false, numarasiz = false;
  const L = satirlar.map((l) => ({ ...l, text: l.text.replace(/\s+/g, " ").trim() })).filter((l) => l.text).sort((a, b) => a.y0 - b.y0);
  const boy = L.map((l) => l.y1 - l.y0).sort((a, b) => a - b)[L.length >> 1] || 1, temiz = [];
  for (const l of L) {
    const m = l.text.match(BASLIK2);
    if (m) {
      no2 ??= +m[1];
      if (m[2]) ic = true;
      continue;
    }
    if (/^\W*(?:[iıİI][çcg]erik|reels?) (?:metni|kapa[ğg][ıi]|g[öo]rsel(?:i|leri))\s*:?\s*$/iu.test(l.text)) {
      numarasiz = true;
      continue;
    }
    if (/^[iıİI][çcg]eri[ğg]in (devam|g[öo]rsel)/iu.test(l.text) || /^\W*(video|reels?)\W*$/i.test(l.text)) continue;
    if (l.conf !== void 0 && (l.conf < 40 || l.text.length < 5 && l.conf < 80 && !/^[•*]$/.test(l.text))) continue;
    temiz.push(l);
  }
  for (const l of temiz) {
    let t = l.text;
    if (l.conf !== void 0) t = tani(t).replace(/^(?:[*«»°·+¢]\s*|e\s+(?=\p{Lu})|e(?=\p{Lu}\p{Ll}))/u, "• ");
    t = t.replace(/^•\s*/, "• ");
    const bitisik = once && l.y0 - once.y1 < boy * 0.75;
    metin += !once ? t : once.tek ? t : !bitisik ? "\n\n" + t : /^(?:[#•]|@\S+$)/.test(t) || /^[@#]\S+$/.test(once.t) ? "\n" + t : /\p{Ll}-$/u.test(once.t) && /^\p{Ll}/u.test(t) ? "\b" + t : " " + t;
    once = { y1: l.y1, t, tek: t.trim() === "•" };
  }
  metin = metin.replace(/-\x08/g, "");
  const notlar = [], platform = [], P = [];
  for (const p of metin.split("\n\n").map((p2) => p2.trim()).filter(Boolean)) {
    const n = p.match(/^not\s*:\s*([\s\S]*)/i), e = p.match(/^etiket(?:ler)?\s*:\s*([\s\S]*)/i), f = p.match(/^payla[şs][ıi]lacak platform\w*\s*:\s*([\s\S]*)/iu);
    if (n) {
      if (n[1]) notlar.push(n[1]);
    } else if (e) {
      if (e[1]) notlar.push("Etiketlenecek: " + e[1].replace(/\n/g, " "));
    } else if (f) platform.push(...["Instagram", "Facebook", "LinkedIn", "TikTok", "YouTube", "Pinterest"].filter((x) => duz(f[1]).includes(duz(x))));
    else P.push(p);
  }
  const son = P.join("\n\n");
  return { no: no2, ic, ...numarasiz || platform.length ? { numarasiz: true } : {}, metin: L.some((l) => l.conf !== void 0) ? quDuzelt(son) : son, not: notlar.join("\n"), platform };
}
function adCoz(f) {
  let k = duz(f.ad.replace(/\.\w{2,5}\s*$/, "")).trim(), dil = "", surum = 0;
  const yer = duz(sonKlasor(f.yer));
  for (let m; (m = k.match(/[\s_-]+v\s*_?(\d+)$/)) || (m = k.match(DIL)); ) {
    if (/v\s*_?\d+$/.test(m[0])) surum ||= +m[1];
    else dil ||= m[1];
    k = k.slice(0, m.index).trim();
  }
  dil ||= (yer.match(/^(en|eng|fr|de|ger|es|ru)$/) || yer.match(DIL) || [])[1] || "";
  const sira = k.match(/(?:kaydirmali|carousel)[\s_-]*(\d{1,2})$/);
  return { ...f, cins: f.cins || cinsi(f.ad), kok: k.replace(/[\s_-]+/g, " "), dil: dil === "tr" ? "" : dil, surum, no: gunBul(f.ad, true) ? null : numara(f.ad), ciplak: /^\d{1,3}$/.test(k), kapak: /(kapak|cover)( kopya)?$/.test(k.replace(/[\s_-]+/g, " ")), konum: sira ? +sira[1] : null, ornek: /ornek|referansi?(\s|$)/.test(k.replace(/[_-]+/g, " ") + " " + yer) };
}
function tekle(D) {
  const G = /* @__PURE__ */ new Map(), diger = [];
  for (const f of D) {
    const k = [f.cins, f.kok, f.ciplak ? f.yer : ""].join("|");
    G.has(k) ? G.get(k).push(f) : G.set(k, [f]);
  }
  if (D.some((f) => !f.dil)) {
    for (const [k, g] of G) if (g[0].ciplak && g[0].dil) {
      G.delete(k);
      diger.push(...g);
    }
  }
  const l = [...G.values()].map((g) => {
    const dil = g.some((f) => !f.dil) ? "" : g.some((f) => /^en/.test(f.dil)) ? "en" : g[0].dil, a = g.filter((f) => dil === "en" ? /^en/.test(f.dil) : f.dil === dil).sort((x, y) => y.surum - x.surum || /revizyon/.test(duz(y.yer)) - /revizyon/.test(duz(x.yer)) || x.yer.length - y.yer.length)[0];
    diger.push(...g.filter((f) => f.dil && f.dil !== a.dil && !f.ciplak));
    return a;
  });
  return { l, diger };
}
function eslestir(plan, dosyalar2) {
  const D = dosyalar2.map((f) => adCoz({ ...f, yer: f.yer || "" })).filter((f) => ["video", "gorsel"].includes(f.cins)).sort((a, b) => a.ad.localeCompare(b.ad, "tr", { numeric: true })), { l: T, diger } = tekle(D);
  const L = plan.map((p) => ({ ...p, dosyalar: [], oneri: [] })), hikaye = /* @__PURE__ */ new Map(), gun2 = /* @__PURE__ */ new Map(), kalan = /* @__PURE__ */ new Map(), koy = (m, k, f) => m.has(k) ? m.get(k).push(f) : m.set(k, [f]), bul = (no2) => no2 && L.find((x) => x.no === no2);
  for (const f of T) {
    const klasorNo = f.yer ? klasorNumara(f.yer) : null, hik = HIKAYE.test(duz(f.yer)) || HIKAYE.test(f.kok) && !bul(f.no), ozel = gunBul(f.ad, true);
    if (hik) koy(hikaye, f.yer || f.ad.replace(/\.\w+\s*$/, ""), f);
    else if (ozel) koy(gun2, `${ozel.gun}.${ozel.ay}`, f);
    else if (f.yer && f.ciplak && bul(klasorNo)) {
      const p = bul(klasorNo);
      (p.takim ||= []).push(f);
      p.dosyalar.push(f);
    } else if (!(f.yer && f.ciplak) && bul(f.no)) bul(f.no).dosyalar.push(f);
    else if (f.yer && !f.no && bul(klasorNo)) bul(klasorNo).dosyalar.push(f);
    else koy(kalan, f.yer || f.id, f);
  }
  for (const [k, F] of kalan) {
    const ad2 = duz(F[0].yer ? sonKlasor(F[0].yer) : F[0].kok), sozler = ad2.split(/[^a-z0-9]+/).filter((x) => x.length > 3 && !/^(reels?|video\w*|carousel|kaydirmali|final|post|gorsel|icerik|hazir|marka|bayiler|icin|revizyon|cekim|reklam|global)$/.test(x));
    const ara = (s) => L.filter((x) => duz(x.metin).replace(/[^a-z0-9]/g, "").includes(s)), aday = F[0].ornek ? [] : [...new Set(sozler.map(ara).filter((l) => l.length === 1).flat())];
    if (aday.length === 1 && !aday[0].dosyalar.some((f) => f.cins === "video") && F.length < 6) {
      aday[0].dosyalar.push(...F);
      aday[0].oneri.push(...F.map((f) => f.id));
      kalan.delete(k);
    }
  }
  for (const p of L) {
    if (p.dosyalar.some((f) => f.cins === "video" && !f.ornek)) p.dosyalar = p.dosyalar.filter((f) => !f.ornek);
    if (p.gorseller.length || p.dosyalar.some((f) => f.cins === "video")) p.dosyalar = p.dosyalar.filter((f) => !(f.kapak && f.cins === "gorsel"));
    const V = p.dosyalar.filter((f) => f.cins === "video"), G = p.dosyalar.filter((f) => f.cins === "gorsel"), az2 = !p.takim && G.length && G.length + V.length < p.gorseller.length;
    if (az2) p.dosyalar = V;
    const adet = p.takim ? p.takim.length : (az2 ? 0 : G.length) || p.gorseller.length, reels = p.reel || /reels/i.test(p.not || "");
    p.tip = adet > 1 ? "carousel" : V.length || reels ? "reel" : "post";
    const baska = diger.filter((f) => f.no === p.no && f.cins === "video").map((f) => f.dil === "ger" ? "DE" : f.dil.slice(0, 2).toUpperCase());
    p.uyari = [!V.length && (reels || /video/i.test(p.not || "")) ? "Planda video yazıyor ama klasörde bu numarayla video yok" : "", p.oneri.length ? "Numarasız dosya, adından eşleştirildi: " + p.dosyalar.filter((f) => p.oneri.includes(f.id)).map((f) => f.ad).join(", ") : "", V.length && V.every((f) => f.ornek) ? "Video adında “örnek” ya da “referans” geçiyor; asıl dosya olmayabilir" : "", kareler(p).belirsiz ? "Videonun kaydırmalıdaki yeri yazmıyor; sona kondu, sırasını kontrol edin" : "", az2 ? `Klasörde ${G.length} görsel var, planda ${p.gorseller.length}; plandakiler kullanıldı` : "", !p.metin ? "Metin yok ya da okunamadı" : "", !adet && !V.length ? "Görsel bulunamadı" : "", p.numaraUyari || ""].filter(Boolean);
    p.bilgi = baska.length ? `Öteki diller eklenmedi: ${[...new Set(baska)].join(", ")}` : "";
  }
  const paket = (ad2, F, ek) => ({ ad: ad2.replace(/_/g, " ").replace(/\s+/g, " ").trim(), dosyalar: F, tarih: gunBul(ad2), ...ek }), sade2 = (f) => f.ad.replace(/\.\w+\s*$/, "").replace(/([\s_-]+(v\d+|tr|en|post))+$/i, "");
  return { icerikler: L, hikayeler: [...[...hikaye].map(([ad2, F]) => paket(sonKlasor(ad2), F, { tip: "story" })), ...[...gun2.values()].map((F) => paket(sade2(F[0]), F, { tarih: gunBul(F[0].ad, true), tip: F.some((f) => f.cins === "video") ? "reel" : F.length > 1 ? "carousel" : "post" }))], kalan: [...kalan.values()].map((F) => ({ ad: F[0].yer || F[0].ad, dosyalar: F })) };
}
function kareler(p, tip = p.tip || (p.gorseller.length > 1 ? "carousel" : ""), D = p.dosyalar) {
  const V = D.filter((f) => f.cins === "video"), G = D.filter((f) => f.cins === "gorsel"), kes2 = p.gorseller.map((_, g) => ({ g }));
  if (p.takim?.length && D === p.dosyalar) return { l: p.takim.map((f) => ({ f })) };
  if (tip !== "carousel" && V.length) return { l: V.map((f, k) => k === 0 && kes2[0] ? { f, g: 0 } : { f }) };
  const l = G.length ? G.map((f) => ({ f })) : kes2, kal = [];
  if (tip !== "carousel" && !V.length) return { l };
  for (const f of V) {
    const n = f.konum || (f.kapak ? 1 : 0);
    if (n && n <= l.length && l[n - 1].f?.cins !== "video") l[n - 1] = { f, ...l[n - 1].g === void 0 ? {} : { g: l[n - 1].g } };
    else kal.push(f);
  }
  const yer = l.map((x, n) => x.f === void 0 && p.gorseller[x.g]?.video ? n : -1).filter((n) => n >= 0);
  if (kal.length && kal.length === yer.length) {
    yer.forEach((n, k) => {
      l[n] = { f: kal[k], g: l[n].g };
    });
    return { l };
  }
  return { l: [...l, ...kal.map((f) => ({ f }))], belirsiz: !!kal.length && !!l.length };
}
function gunBul(s, basta) {
  const m = duz(s).match(basta ? /^\s*(\d{1,2})[\s_]+([a-z]+)/ : /(?:^|\D)(\d{1,2})\s+([a-z]+)/), n = m ? AYLAR2.findIndex((x) => duz(x) === m[2]) : -1;
  return n >= 0 && +m[1] >= 1 && +m[1] <= 31 ? { gun: +m[1], ay: n + 1 } : null;
}
function yay(ay, gunler, sayi2, ilk = "") {
  const [y, a] = ay.split("-").map(Number), G = [];
  for (let g = 1; g <= new Date(Date.UTC(y, a, 0)).getUTCDate(); g++) {
    const t = `${ay}-${String(g).padStart(2, "0")}`;
    if (t >= ilk && gunler.includes(new Date(t).getUTCDay() || 7)) G.push(t);
  }
  return Array.from({ length: sayi2 }, (_, k) => (G.length >= sayi2 ? G[Math.floor(k * G.length / sayi2)] : G[k]) || null);
}
var AYLAR2, duz, uzanti, cinsi, MONTHS, ayAra, yilAra, ayYaz, surumu, YAN2, planPuani, planSec, ESKI, OZEL, say, yakin2, BASLIK2, tani, quDuzelt, baslikBul, numara, klasorNumara, HIKAYE, DIL, sonKlasor, izi2, metinIzi, ayniIz;
var init_plan = __esm({
  "src/plan.js"() {
    AYLAR2 = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
    duz = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[ıİ]/g, "i").toLowerCase();
    uzanti = (ad2) => (ad2.match(/\.(\w{2,5})\s*$/) || [])[1]?.toLowerCase() || "";
    cinsi = (ad2) => {
      const u = uzanti(ad2);
      return /^(mp4|mov|m4v|webm|avi)$/.test(u) ? "video" : /^(jpe?g|png|webp|gif|heic|tiff?)$/.test(u) ? "gorsel" : u === "pdf" ? "pdf" : "diger";
    };
    MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
    ayAra = (s) => {
      const a = duz(s), b = (L) => L.findIndex((x) => new RegExp(`(^|[^a-z])${duz(x)}([^a-z]|$)`).test(a)), n = b(AYLAR2);
      return n >= 0 ? n : b(MONTHS);
    };
    yilAra = (s) => (String(s).match(/(?:^|\D)(20\d\d)(?:\D|$)/) || [])[1];
    ayYaz = (y, n) => `${y}-${String(n + 1).padStart(2, "0")}`;
    surumu = (ad2) => +(duz(ad2).match(/(?:^|[_\s-])v\s*_?(\d+)/) || [])[1] || 0;
    YAN2 = /kalan|materyal|material|ihtiyac|ceviri|translation|moodboard|low ?size|metin\.pdf$|[_\s]ek\.pdf$/;
    planPuani = (f) => {
      if (cinsi(f.ad) !== "pdf") return -1;
      const a = duz(f.ad), rev = /revizyon|revision/.test(duz(f.yer));
      return Math.max(0, (ayAra(f.ad) >= 0 ? 100 : 0) + (/plan|icerik/.test(a) ? 20 : 0) + (rev ? 0.5 : f.yer ? -60 : 0) - (YAN2.test(a) ? 40 : 0) + surumu(f.ad));
    };
    planSec = (l) => l.filter((f) => planPuani(f) >= 0).sort((a, b) => planPuani(b) - planPuani(a))[0] || null;
    ESKI = /^(x+|old|eski.*|ars[i]v.*|archive|alternatif.*|.*[_\s]alternatif(ler)?|iptal.*)$/;
    OZEL = /[ışğçöüİŞĞÇÖÜ]/g;
    say = (s) => (s.match(OZEL) || []).length;
    yakin2 = (a, b) => {
      const x = duz(a), y = duz(b);
      if (x === y) return true;
      if (x.length !== y.length || x.length < 5) return false;
      let f = 0;
      for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) f++;
      return f <= 1;
    };
    BASLIK2 = /^\W*(\d{1,2})[\s_.:-]*(?:[iıİI1l|]{0,2}[çcg]erik|content|(?:reels?|post|story|carousel)(?=\s+(?:metn|kapa|g[öo]rs|text|cover)))\s*([iıİI1l|]{1,2}[çcg]\s)?\s*(?:metni?|g[öo]rsel(?:i|leri)?|kapa[ğg][ıi]|text|visual|cover)?/iu;
    tani = (t) => {
      t = t.replace(/^[([{]?[OA0Q©]?(?<=^[([{][OA0Q©]|^©)(?=[a-z][\w.]{3,}$)/, "@");
      if (/#\p{L}/u.test(t)) t = t.split(" ").map((s) => s.replace(/^[H+4#](?=\p{Lu})|^#0(?=\p{Ll})/u, (m) => m === "#0" ? "#O" : "#").replace(/İ/g, "I")).join(" ");
      t = t.replace(/(^|\s)4100(?=\s(?:geri|doğal|yenilenebilir|recycled|renewable))/g, "$1%100").replace(/\s+[&©®¢]+$/, "");
      if (!/[ışğçöü]/.test(t)) t = t.replace(/(?<=\p{Ll}[,;]? )İ(?=\p{Ll})/gu, "i").replace(/İ(?=(?:t|n|s|ts|f|nto)\b)/g, "I");
      return t.replace(/\b(uni|techni|anti|bouti|mysti|criti|physi)gue(s?)\b/gi, "$1que$2").replace(/GRİYER/g, "GRIYER");
    };
    quDuzelt = (m) => {
      const q = new Set(duz(m).match(/[a-z]*qu[a-z]*/g) || []);
      m = m.replace(/\p{Lu}*İ\p{Lu}*/gu, (s) => s.length > 1 && new RegExp("#" + s.replace(/İ/g, "I") + "(?![\\p{L}])", "u").test(m) ? s.replace(/İ/g, "I") : s);
      return q.size ? m.replace(/\p{L}*gu\p{L}*/gu, (s) => {
        const k = duz(s).replace("gu", "qu");
        return [...q].some((x) => x === k || x.endsWith(k) && k.length > 5) ? s.replace("gu", "qu") : s;
      }) : m;
    };
    baslikBul = (metin) => {
      const p = metin.split("\n").find((x) => x.trim() && !/^[#@]/.test(x.trim())) || "";
      const b = p.replace(/^•\s*/, "").replace(/[.…]+$/, "").trim();
      return b.length > 90 ? b.slice(0, 87).replace(/\s+\S*$/, "") + "…" : b;
    };
    numara = (ad2) => {
      const m = ad2.trim().match(/^(\d{1,2})(?=[\s_.-]|$)(?!\.\d)/);
      return m && +m[1] ? +m[1] : null;
    };
    klasorNumara = (y) => {
      const a = duz(sonKlasor(y));
      return /^\d{1,2}\s*-\s*\d|^\d{1,2}[.\s_]*(gun|day)/.test(a) ? null : numara(a);
    };
    HIKAYE = /story|stories|hikaye/;
    DIL = /[\s_(-]+(tr|en|eng|fr|de|ger|es|ru)\)?$/;
    sonKlasor = (y) => (y || "").split(" / ").pop();
    izi2 = (p) => {
      let s = "";
      for (let y = 0; y < 8; y++) {
        let b = 0;
        for (let x = 0; x < 8; x++) b = b * 2 + (p[y * 9 + x] > p[y * 9 + x + 1] + 2 ? 1 : 0);
        s += b.toString(16).padStart(2, "0");
      }
      return s;
    };
    metinIzi = (s) => {
      let h = 5381;
      for (const c of String(s || "").replace(/\s+/g, " ").trim()) h = (h * 33 ^ c.codePointAt(0)) >>> 0;
      return h.toString(16);
    };
    ayniIz = (a, b) => {
      const x = String(a || "").split("."), y = String(b || "").split(".");
      return x.length === y.length && x.every((s, n) => {
        let f = 0;
        for (let i = 0; i < 16; i += 2) {
          let d = parseInt(s.slice(i, i + 2), 16) ^ parseInt(y[n].slice(i, i + 2), 16);
          while (d) {
            f += d & 1;
            d >>= 1;
          }
        }
        return f <= 8;
      });
    };
  }
});

// src/arayuz/plan.js
var plan_exports = {};
__export(plan_exports, {
  planAl: () => planAl,
  planOku: () => planOku
});
async function kes(sayfa2, k) {
  const w = k.x1 - k.x0, h = k.y1 - k.y0, o = Math.min(1, 1080 / w), c = tuval(w * o, h * o), x = c.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.drawImage(sayfa2, k.x0, k.y0, w, h, 0, 0, c.width, c.height);
  const i = tuval(9, 8), y = i.getContext("2d", { willReadFrequently: true });
  y.imageSmoothingQuality = "high";
  y.drawImage(c, 0, 0, 9, 8);
  const p = y.getImageData(0, 0, 9, 8).data, gri = Array.from({ length: 72 }, (_, n) => 0.3 * p[n * 4] + 0.59 * p[n * 4 + 1] + 0.11 * p[n * 4 + 2]);
  let b;
  for (const q of [0.88, 0.78, 0.65, 0.5]) {
    b = await blob(c, q);
    if (b.size < 12e5) break;
  }
  return { b, url: URL.createObjectURL(b), iz: izi2(gri) };
}
function incelt(x, k, z) {
  const w = k.x1 - k.x0, h = k.y1 - k.y0, p = x.getImageData(k.x0, k.y0, w, h).data, dolu = (a, b) => {
    const i = (b * w + a) * 4;
    return Math.max(Math.abs(p[i] - z[0]), Math.abs(p[i + 1] - z[1]), Math.abs(p[i + 2] - z[2])) > 14;
  };
  const satir2 = (y) => {
    let n = 0;
    for (let a = 0; a < w; a += 3) if (dolu(a, y)) n++;
    return n * 3 > w * 0.04;
  }, sutun = (a) => {
    let n = 0;
    for (let y = 0; y < h; y += 3) if (dolu(a, y)) n++;
    return n * 3 > h * 0.04;
  };
  let y0 = 0, y1 = h - 1, x0 = 0, x1 = w - 1;
  while (y0 < y1 && !satir2(y0)) y0++;
  while (y1 > y0 && !satir2(y1)) y1--;
  while (x0 < x1 && !sutun(x0)) x0++;
  while (x1 > x0 && !sutun(x1)) x1--;
  return { x0: k.x0 + x0 + 2, y0: k.y0 + y0 + 2, x1: k.x0 + x1 - 1, y1: k.y0 + y1 - 1 };
}
function uzat(x, k, z, alt) {
  const w = k.x1 - k.x0, h = Math.min(alt, k.y1 + Math.round((k.y1 - k.y0) * 0.2)) - k.y1;
  if (h < 12) return k;
  const p = x.getImageData(k.x0, k.y1, w, h).data;
  let y = 0;
  for (; y < h; y++) {
    let n = 0;
    for (let a = 0; a < w; a += 3) {
      const i = (y * w + a) * 4;
      if (Math.abs(p[i] - z[0]) + Math.abs(p[i + 1] - z[1]) + Math.abs(p[i + 2] - z[2]) >= 4) n++;
    }
    if (n * 3 < w * 0.4) break;
  }
  return y > 12 ? { ...k, y1: k.y1 + y - 1 } : k;
}
async function tanima() {
  if (!okuyucu) okuyucu = (async () => {
    const { createWorker } = (await import(ARAC + "metin.js")).default, o = { workerPath: ARAC + "metin-isci.js", corePath: ARAC + "cekirdek", langPath: ARAC + "dil", workerBlobURL: false, gzip: true, errorHandler() {
    } };
    return Promise.all([createWorker(["tur", "eng", "spa"], 1, o), createWorker("tur", 1, o)]);
  })();
  try {
    return await okuyucu;
  } catch (e) {
    okuyucu = null;
    throw e;
  }
}
function pdfSatirlari(t, g, x0) {
  const S = [];
  for (const i of t.items) {
    if (!i.str?.trim()) continue;
    const [a, y] = g.convertToViewportPoint(i.transform[4], i.transform[5]), b = Math.hypot(i.transform[2], i.transform[3]) * g.scale;
    if (a < x0) continue;
    const s = S.find((s2) => Math.abs(s2.y1 - y) < b * 0.4);
    if (s) s.p.push([a, i.str, a + i.width * g.scale]);
    else S.push({ y0: y - b, y1: y, b, p: [[a, i.str, a + i.width * g.scale]] });
  }
  return S.map((s) => ({ y0: s.y0, y1: s.y1, text: s.p.sort((a, b) => a[0] - b[0]).reduce((m, [a, str, son], n) => {
    const once = s.p[n - 1];
    return m + (once && a - once[2] > s.b * 0.15 && !/\s$/.test(m) ? " " : "") + str;
  }, "") }));
}
async function kucult2(b, en) {
  const r = await createImageBitmap(b);
  if (r.width <= en) return b;
  const c = tuval(en, r.height * en / r.width), x = c.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.drawImage(r, 0, 0, c.width, c.height);
  r.close();
  return blob(c, 0.8);
}
async function planOku(kaynak, { ilerle = () => {
}, surer = () => true } = {}) {
  const P = await import(ARAC + "pdf.js").catch(() => {
    throw Object.assign(new Error("Okuma aracı yüklenemedi. Hub’ı kurulum komutuyla güncelleyip tekrar deneyin."), { goster: true });
  });
  P.GlobalWorkerOptions.workerSrc = ARAC + "pdf-isci.js";
  const is = P.getDocument({ ...typeof kaynak === "string" ? { url: kaynak, rangeChunkSize: 1 << 21, disableAutoFetch: true, disableStream: true } : { data: kaynak }, isEvalSupported: false, maxImageSize: -1, wasmUrl: new URL(ARAC + "cozucu/", location.href).href, iccUrl: new URL(ARAC + "cozucu/", location.href).href }), L = [];
  let ay = null;
  try {
    const d = await is.promise;
    for (let n = 1; n <= d.numPages; n++) {
      if (!surer()) throw new Error("Durduruldu");
      ilerle(n, d.numPages);
      const s = await d.getPage(n), boy = s.getViewport({ scale: 1 }), g = s.getViewport({ scale: Math.max(8800 / boy.width, boy.width > 8800 ? 1 : 0) }), c = tuval(g.width, g.height), x = c.getContext("2d", { willReadFrequently: true });
      await s.render({ canvas: c, viewport: g, background: "#fff" }).promise;
      const yazi = await s.getTextContent(), I = P.OPS, liste = await s.getOperatorList();
      let m = [1, 0, 0, 1, 0, 0];
      const yigin = [];
      let duzResim = false;
      liste.fnArray.forEach((f, k) => {
        const a = liste.argsArray[k];
        if (f === I.save) yigin.push(m);
        else if (f === I.restore) m = yigin.pop() || m;
        else if (f === I.transform) m = P.Util.transform(m, a);
        else if (f === I.paintImageXObject && Math.abs(m[0] * m[3]) > boy.width * boy.height * 0.85) duzResim = true;
      });
      const resimden = duzResim || !yazi.items.some((i) => /\S/.test(i.str || "")), kc = tuval(2200, c.height * 2200 / c.width), kx = kc.getContext("2d", { willReadFrequently: true });
      kx.imageSmoothingQuality = "high";
      kx.drawImage(c, 0, 0, kc.width, kc.height);
      const bosalt = () => {
        s.cleanup();
        c.width = c.height = 0;
      }, { p: pk, w: kw, h: kh } = yarila(kx.getImageData(0, 0, kc.width, kc.height).data, kc.width, kc.height), o = kw / c.width, z = [pk[0], pk[1], pk[2]];
      if (z[0] + z[1] + z[2] < 480) {
        if (n === 1) {
          let t = yazi.items.map((i) => i.str).join(" ");
          if (resimden) {
            const y = tuval(2200, c.height * 2200 / c.width), yx = y.getContext("2d");
            yx.filter = "grayscale(1)";
            yx.drawImage(c, 0, 0, y.width, y.height);
            const q = yx.getImageData(0, 0, y.width, y.height);
            for (let k = 0; k < q.data.length; k += 4) q.data[k] = q.data[k + 1] = q.data[k + 2] = q.data[k] > 200 ? 0 : 255;
            yx.putImageData(q, 0, 0);
            t = (await (await tanima())[0].recognize(y)).data.text;
          }
          ay = kapakAyi(t);
        }
        bosalt();
        continue;
      }
      const K = esle(bol(yazisiz(kutular(pk, kw, kh), pk, kw).map((k) => incelt(x, { x0: Math.max(0, Math.floor(k.x0 / o) - 6), y0: Math.max(0, Math.floor(k.y0 / o) - 6), x1: Math.min(c.width, Math.ceil(k.x1 / o) + 6), y1: Math.min(c.height, Math.ceil(k.y1 / o) + 6) }, z)))).map((k, _, T) => k.bolundu ? k : uzat(x, k, z, Math.min(c.height, ...T.filter((t) => t.y0 > k.y1).map((t) => t.y0 - 8))));
      const son = { sayfa: n, gorseller: [] }, sagda = K[0] && K[0].x1 < c.width * 0.7 ? sutunBasi(pk, kw, kh, K.map((k) => ({ x0: k.x0 * o, x1: k.x1 * o, y0: k.y0 * o, y1: k.y1 * o }))) / o : 0;
      let sag, sol = { no: null, not: "" }, etiket = [], reel = false;
      const isaret = (l, olc) => {
        for (const w of l) {
          if (/^\W*video\W*$/i.test(w.text)) etiket.push({ x: (w.x0 + w.x1) / 2 / olc, y0: w.y0 / olc, y1: w.y1 / olc });
          if (/^\W*reels?\W*$/i.test(w.text)) reel = true;
        }
      };
      if (!resimden) {
        const oge = yazi.items.filter((i) => i.str?.trim()).map((i) => {
          const [a, y] = g.convertToViewportPoint(i.transform[4], i.transform[5]);
          return { text: i.str, x0: a, x1: a + i.width * g.scale, y0: y - Math.hypot(i.transform[2], i.transform[3]) * g.scale, y1: y, i };
        });
        sag = metinCoz(pdfSatirlari(yazi, g, sagda));
        isaret(oge, 1);
        if (sagda) sol = metinCoz(pdfSatirlari({ items: oge.filter((q) => q.x0 < sagda).map((q) => q.i) }, g, 0));
      } else if (!(K[0] && K[0].x1 - K[0].x0 > c.width * 0.9)) {
        const w = await tanima(), oy = Math.min(1, 5400 / c.width), hazirla2 = (x0, son2, oy2) => {
          const t = tuval((c.width - x0) * oy2, c.height * oy2), tx = t.getContext("2d");
          tx.imageSmoothingQuality = "high";
          tx.filter = "grayscale(1)";
          tx.drawImage(c, x0, 0, c.width - x0, c.height, 0, 0, t.width, t.height);
          tx.filter = "none";
          tx.fillStyle = `rgb(${z})`;
          for (const k of K) tx.fillRect((k.x0 - x0 - 8) * oy2, (k.y0 - 8) * oy2, (k.x1 - k.x0 + 16) * oy2, (k.y1 - k.y0 + 16) * oy2);
          son2?.(tx);
          return t;
        };
        const oku = async (x0) => {
          const t = hazirla2(x0, null, oy), r = await Promise.all(w.map((q) => q.recognize(t, {}, { blocks: true })));
          return { ...metinCoz(birlestir(satirlari(r[0]), satirlari(r[1]))), t };
        };
        const sagIs = oku(sagda);
        let solIs;
        if (sagda) solIs = (async () => {
          const alt = Math.min(c.height, ...K.slice(1).filter((k) => k.y0 > K[0].y1).map((k) => k.y0 - c.height * 0.06)), os = Math.min(1, 3400 / c.width), t = hazirla2(0, (tx) => tx.fillRect(sagda * os + 6, 0, c.width, alt * os), os), r = await w[1].recognize(t, {}, { blocks: true });
          isaret((r.data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words))).map((q) => ({ text: q.text, ...q.bbox })), os);
          sol = metinCoz(satirlari(r));
        })();
        sag = await sagIs;
        await solIs;
        if (sag.no == null && !sag.metin && sagda) sag = await oku(0);
        if (sag.metin && K.length) {
          const kk = tuval(sag.t.width / 2, sag.t.height / 2);
          kk.getContext("2d").drawImage(sag.t, 0, 0, kk.width, kk.height);
          son.yazi = await goruntu2(kk, 0.7);
        }
      } else {
        bosalt();
        continue;
      }
      const gecti = (no3) => L.some((y) => y.no === no3);
      let no2 = sol.no ?? sag.no;
      if (sol.no != null && sag.no != null && sol.no !== sag.no) {
        no2 = !gecti(sol.no) ? sol.no : sag.no;
        son.numaraUyari = `Planda görsel başlığı ${sol.no}, metin başlığı ${sag.no}; ${no2} kabul edildi`;
      }
      if (no2 == null && (sag.numarasiz || sol.numarasiz) && sag.metin && K.length && K.length < 12) no2 = (L.at(-1)?.no || 0) + 1;
      if (no2 == null && sag.metin.length > 60 && K.length && K.length < 9 && L.length) no2 = L.at(-1).no + 1;
      if (no2 != null) {
        for (const k of K) {
          const e2 = (v) => v.x > k.x0 && v.x < k.x1 && (v.y0 < k.y0 + 20 && k.y0 - v.y1 < c.height * 0.06 || v.y1 > k.y1 - 20 && v.y0 - k.y1 < c.height * 0.05);
          son.gorseller.push({ ...await kes(c, k), video: K[0] !== k && (!!k.etiketli || etiket.some(e2)) });
        }
        const not = [sag.not, sol.not].filter(Boolean).join("\n"), e = L.find((y) => y.no === no2), ic = sag.ic && sag.metin ? "Görselin içindeki metin: " + sag.metin : "";
        if (e) {
          for (const y of son.gorseller) if (!e.gorseller.some((q) => ayniIz(q.iz, y.iz))) e.gorseller.push(y);
          else URL.revokeObjectURL(y.url);
          if (!sag.ic && sag.metin && sag.metin !== e.metin) {
            e.metin = [e.metin, sag.metin].filter(Boolean).join("\n\n");
            e.yazi ||= son.yazi;
          }
          e.not = [e.not, not, ic].filter(Boolean).join("\n");
          e.reel ||= reel;
          e.numaraUyari ||= son.numaraUyari;
        } else L.push({ ...son, no: no2, metin: sag.ic ? "" : sag.metin, not: [not, ic].filter(Boolean).join("\n"), platform: sag.platform, reel });
      }
      bosalt();
    }
  } finally {
    await is.destroy();
  }
  return { ay, icerikler: L.sort((a, b) => a.no - b.no) };
}
function planAl({ s, cagir: cagir2, bitti }) {
  pencere(html`<form class="form plan"><header><h2>Drive’dan planı al</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><div class="plan-govde"></div>
    <p class="form-hata" role="alert"></p><p class="plan-durum" role="status"></p><footer><button type="button" class="dugme" data-geri hidden>← Aylar</button><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Kapat</button><button class="dugme ana">Ayları bul</button></footer></form>`, { sinif: "plan-pencere", acildi(d, kapat) {
    const f = d.querySelector("form"), hata = d.querySelector(".form-hata"), durum3 = d.querySelector(".plan-durum"), ana = d.querySelector(".ana"), geri2 = d.querySelector("[data-geri]"), govde = d.querySelector(".plan-govde"), de = (t) => {
      durum3.textContent = t;
    };
    let asama = "link", R = null, adresler = [], aylar2 = (s.marka.planlar || []).map((a) => ({ ...a }));
    const eklenen = { icerikler: [], teslimler: [], surum: 0, ay: null }, birak = () => {
      adresler.forEach((u) => URL.revokeObjectURL(u));
      adresler = [];
      R = null;
    };
    d.addEventListener("close", () => {
      birak();
      if (eklenen.ay) bitti(eklenen);
    });
    const mevcut = (i, h) => s.icerikler.find((e) => e.ay === R.ay && (h ? e.no == null && e.baslik === i.ad : e.no === i.no)), gorselIzi = (e) => String(e.iz || "").split("|")[0], yaziIzi = (e) => String(e.iz || "").split("|")[1];
    const dosyaYeni = (i, e) => i.dosyalar.some((y) => !s.teslimler.some((t) => t.icerik === e.id && t.url.includes(y.id))), sirali2 = () => aylar2.sort((a, b) => (b.ay || "9999").localeCompare(a.ay || "9999"));
    const sakla = () => cagir2("PUT", "marka/" + s.marka.id, { planlar: sirali2().slice(0, 120).map(({ id, ay, ad: ad2 }) => ({ id, ay, ad: ad2 })) }).then((m) => {
      s.marka.planlar = m.planlar;
    }, () => {
    });
    function linkEkrani() {
      asama = "link";
      birak();
      geri2.hidden = !aylar2.length;
      ana.hidden = false;
      ana.disabled = false;
      ana.textContent = "Ayları bul";
      de("");
      const k = s.donemler.find((x) => x.ay === s.ay)?.klasor || "";
      govde.innerHTML = html`<div class="alan"><label for="pl-k">Drive linkleri</label><textarea id="pl-k" name="linkler" rows="6" spellcheck="false" autocapitalize="off" placeholder="https://drive.google.com/drive/folders/…">${!aylar2.length && /drive\.google/.test(k) ? k : ""}</textarea></div>
        <ul class="plan-ipucu soluk"><li>Tek ay: <b>05_Plan</b> klasörünün linki yeter.</li><li>Bütün aylar: Notion’daki “Monthly Content Plans” sayfasını seçip kopyalayın, buraya yapıştırın. Linkleri hub ayıklar.</li><li>Markanın üst klasörünü verirseniz ayları içinden bulur; yeni ay açılınca link gerekmez.</li><li>Paylaşım “Bağlantıya sahip olan herkes” olmalı.</li></ul>`.s;
      f.elements.linkler.focus();
    }
    const listele = (id) => cagir2("GET", "plan/klasor?id=" + id);
    async function aylariAl(linkler) {
      let n = 0, bulunan = 0;
      const kapali2 = [], is = [...linkler], bos2 = [];
      de(`Klasörlere bakılıyor… 0 / ${linkler.length}`);
      await Promise.all(Array.from({ length: Math.min(PARALEL, linkler.length) }, async () => {
        for (let l; l = is.shift(); ) {
          let B = null, neden;
          if (l.cins !== "dosya") try {
            B = await aylariBul(listele, l.id);
          } catch (e) {
            neden = e.message;
          }
          if (!B && l.cins !== "klasor") {
            const y = await fetch("/api/plan/pdf?id=" + l.id, { headers: { "x-hub": "1", range: "bytes=0-9" } }), ad2 = decodeURIComponent(y.headers.get("x-ad") || "");
            y.body?.cancel();
            if (y.ok) B = [{ id: l.id, ad: "", dosyalar: [], acilmayan: [], atlanan: [], plan: { id: l.id, ad: ad2 }, ay: ayBul(ad2), tekPdf: true }];
          }
          if (!B) kapali2.push(`${l.ay ? ayAdi(l.ay) : l.id.slice(0, 8) + "…"}: ${neden || "açılamadı"}`);
          else if (!B.length) bos2.push(l.ay ? ayAdi(l.ay) : l.id.slice(0, 8) + "…");
          for (const b of B || []) {
            bulunan++;
            const e = aylar2.find((a) => a.id === b.id), y = { id: b.id, ad: b.plan.ad, ay: b.ay || (B.length === 1 ? l.ay : null) || e?.ay || null, k: b, kaynak: l.id };
            if (e) Object.assign(e, y);
            else aylar2.push(y);
          }
          de(`Klasörlere bakılıyor… ${++n} / ${linkler.length}`);
        }
      }));
      for (const l of linkler) if (!aylar2.some((a) => a.id === l.id) && aylar2.some((a) => a.kaynak === l.id && a.id !== l.id)) aylar2.push({ id: l.id, ay: null, ad: "/" });
      hata.textContent = [kapali2.length && `Açılamayan link: ${kapali2.join(" · ")}`, bos2.length && `Plan PDF’i bulunamayan link: ${bos2.join(", ")}`].filter(Boolean).join("  ");
      if (bulunan) await sakla();
      return bulunan;
    }
    function ayEkrani() {
      asama = "aylar";
      birak();
      geri2.hidden = true;
      ana.hidden = true;
      de("");
      const G = sirali2().filter((a) => a.ad !== "/"), var_ = (a) => s.icerikler.filter((i) => i.ay === a.ay && i.no != null).length;
      govde.innerHTML = html`<p class="soluk">Bir ay seçin; plan okunur, eklemeden önce kontrol edersiniz.</p><div class="plan-aylar">${G.map((a) => html`<div class="plan-ay"><span><b>${a.ay ? ayAdi(a.ay) : "Ay okunacak"}</b><small>${a.ad}</small></span><span class="soluk">${var_(a) ? var_(a) + " içerik hub’da" : "eklenmedi"}</span><button type="button" class="dugme" data-oku="${a.id}">${var_(a) ? "Yeniden oku" : "Planı oku"}</button></div>`)}</div><p><button type="button" class="dugme" data-yeni>Link ekle</button>${aylar2.some((a) => a.ad === "/") ? html` <button type="button" class="dugme" data-tazele>Yeni ay var mı?</button>` : ""}</p>`.s;
      d.scrollTop = 0;
    }
    async function oku(a) {
      de("Klasör okunuyor…");
      const k = a.k || (await aylariBul(listele, a.id).catch(async (e) => {
        const y3 = await fetch("/api/plan/pdf?id=" + a.id, { headers: { "x-hub": "1", range: "bytes=0-9" } });
        y3.body?.cancel();
        if (!y3.ok) throw e;
        return [{ id: a.id, dosyalar: [], acilmayan: [], atlanan: [], plan: { id: a.id, ad: a.ad } }];
      }))[0];
      a.k = null;
      if (!k) throw new Error("Klasörde plan PDF’i bulunamadı.");
      const adres3 = "/api/plan/pdf?id=" + k.plan.id, y = await fetch(adres3, { headers: { "x-hub": "1", range: "bytes=0-9" } });
      if (!y.ok) throw new Error((await y.json().catch(() => ({}))).hata || "Plan indirilemedi. Tekrar deneyin.");
      y.body?.cancel();
      const boy = +(y.headers.get("content-range") || "").split("/")[1] || 0;
      let P;
      de(`${k.plan.ad} indiriliyor…${boy ? ` ${Math.round(boy / 1e6)} MB` : ""}`);
      const veri = boy > BUYUK ? adres3 : await fetch(adres3, { headers: { "x-hub": "1" } }).then((r) => r.ok ? r.arrayBuffer() : Promise.reject()).then((b) => new Uint8Array(b), () => {
        throw new Error("Plan indirilemedi. Tekrar deneyin.");
      });
      try {
        P = await planOku(veri, { surer: () => d.open && asama === "okuyor", ilerle: (n, t) => de(`${k.plan.ad} · sayfa ${n} / ${t} okunuyor… Bu pencereyi açık tutun.`) });
      } catch (e) {
        if (!d.open || asama !== "okuyor") return;
        console.error(e?.stack || e);
        if (e.goster) throw e;
        throw new Error("Plan okunamadı. Bağlantınızı kontrol edip tekrar deneyin; sürerse PDF’i Figma’dan yeniden dışa aktarın.");
      }
      const L = P.icerikler;
      adresler = L.flatMap((x) => [x.yazi, ...x.gorseller.map((g) => g.url)]).filter(Boolean);
      if (!d.open || asama !== "okuyor") return birak();
      if (!L.length) throw new Error("PDF’te numaralı içerik bulunamadı. Sayfa başlığı “01_İçerik Metni” gibi olmalı.");
      const ay = P.ay || a.ay || ayBul(k.plan.ad) || yilsizAy(k.plan.ad, s.bugun) || s.ay;
      R = { ...eslestir(L, k.dosyalar.filter((x) => x.id !== k.plan.id && cinsi(x.ad) !== "pdf")), acilmayan: k.acilmayan, atlanan: k.atlanan, ay, a, klasor: k.dosyalar.length ? a.id : null, ayNot: P.ay && a.ay && P.ay !== a.ay ? `Plan kapağında ${ayAdi(P.ay)} yazıyor, listede ${ayAdi(a.ay)}. Kapaktaki ay seçildi; yanlışsa düzeltin.` : "" };
      const [y1, a1] = s.bugun.split("-").map(Number), [y2, a2] = ay.split("-").map(Number);
      R.yayinlandi = (y1 - y2) * 12 + a1 - a2 > 3;
      kontrol();
    }
    function kontrol() {
      asama = "kontrol";
      geri2.hidden = false;
      ana.hidden = false;
      const kucukler = (i) => html`<div class="plan-kucuk">${i.takim || i.dosyalar.some((x) => x.cins === "gorsel") ? "" : i.gorseller.map((g) => html`<span class="${g.video ? "video" : ""}"><img src="${g.url}" alt=""></span>`)}${i.dosyalar.map((x) => html`<figure><img src="${KP(x.id)}" alt="" referrerpolicy="no-referrer"><figcaption>${x.cins === "video" ? "▶ " : ""}${x.ad}</figcaption></figure>`)}</div>`;
      const satir2 = (i, a, h) => {
        const e = mevcut(i, h), iz = (i.gorseller || []).map((g) => g.iz).join("."), yazi = metinIzi(i.metin), gorselAyni = e && (h || !e.iz || ayniIz(gorselIzi(e), iz)) && !dosyaYeni(i, e), yaziAyni = e && (h || (e.iz ? yaziIzi(e) === yazi : (e.metin || "") === i.metin)), ayni = gorselAyni && yaziAyni, elle = e?.iz && !yaziAyni && metinIzi(e.metin) !== yaziIzi(e);
        i.izler = h ? null : iz + "|" + yazi;
        i.e = e;
        i.gorselAyni = gorselAyni;
        return html`<section class="plan-satir" data-a="${a}"><header><b>${h ? i.tip === "story" ? "Hikâye" : "Özel gün" : String(i.no).padStart(2, "0")}</b><select name="${a}.yap" aria-label="Ne yapılsın">${e ? html`<option value="atla" ${ayni ? ham("selected") : ""}>Dokunma, hub’da var</option><option value="yeni" ${ayni ? "" : ham("selected")}>Yeni sürüm olarak ekle</option>` : html`<option value="ekle">Ekle</option><option value="atla">Ekleme</option>`}</select>${e ? html`<span class="soluk">${ayni ? "Değişiklik yok" : [!gorselAyni && "görseller", !yaziAyni && "metin"].filter(Boolean).join(" ve ") + " değişmiş"}</span>` : ""}</header>${elle ? html`<p class="uyari">Bu metin hub’da elle düzeltilmiş; buradaki metin onun yerine geçer.</p>` : ""}
          ${kucukler(i)}<div class="plan-alan"><input name="${a}.baslik" value="${e ? e.baslik : h ? i.ad : baslikBul(i.metin) || "Adsız içerik"}" aria-label="Başlık" required><select name="${a}.tip" aria-label="Tür">${Object.entries(TIP).map(([k, t]) => html`<option value="${k}" ${k === i.tip ? ham("selected") : ""}>${t}</option>`)}</select><input type="date" name="${a}.tarih" aria-label="Yayın tarihi" value="${e?.tarih || (h && i.tarih && +R.ay.slice(5) === i.tarih.ay ? `${R.ay}-${String(i.tarih.gun).padStart(2, "0")}` : "")}"></div>
          <textarea name="${a}.metin" rows="${h ? 2 : 7}" aria-label="Metin" placeholder="Metin">${h && e ? e.metin || "" : i.metin || ""}</textarea>${i.yazi ? html`<details><summary>PDF’teki yazıyla karşılaştır</summary><img src="${i.yazi}" alt="PDF’teki metin"></details>` : ""}${(i.uyari || []).map((u) => html`<p class="uyari">${u}</p>`)}${i.bilgi ? html`<p class="soluk">${i.bilgi}</p>` : ""}${i.not ? html`<p class="soluk">Ekip notu olarak kalır: ${i.not}</p>` : ""}</section>`;
      };
      R.hikayeler.forEach((h) => {
        h.gorseller = [];
        h.metin ||= "";
      });
      govde.innerHTML = html`<div class="plan-ust"><div class="alan"><label for="pl-ay">Hangi ayın planı?</label><input type="month" id="pl-ay" name="ay" value="${R.ay}" required placeholder="Örneğin 2026-11"></div><fieldset><legend>Yayın günleri (isteğe bağlı)</legend><div class="plan-gun">${GUNLER2.map((g, n) => html`<label><input type="checkbox" name="gun" value="${n + 1}">${g}</label>`)}</div></fieldset></div>
        <label class="tik"><input type="checkbox" name="yayinlandi" ${R.yayinlandi ? ham("checked") : ""}> Bu ay yayımlandı; arşive ekle, müşteriden onay istenmesin</label>${R.ayNot ? html`<p class="uyari">${R.ayNot}</p>` : ""}<p class="soluk">Günleri seçerseniz tarihler aya sırayla dağıtılır; sonra tek tek değiştirebilirsiniz.</p>${R.atlanan.length ? html`<p class="soluk">Bakılmayan eski klasörler: ${R.atlanan.join(", ")}</p>` : ""}${R.acilmayan.length ? html`<p class="uyari">Bu alt klasörler açılamadı: ${R.acilmayan.join(", ")}. Paylaşımlarını kontrol edin.</p>` : ""}
        ${R.icerikler.map((i, n) => satir2(i, "i" + n))}${R.hikayeler.map((i, n) => satir2(i, "h" + n, true))}
        ${R.kalan.length ? html`<section class="plan-satir"><header><b>Eşleşmeyen dosyalar</b></header><p class="soluk">Ait olduğu numarayı seçin, ayrı içerik yapın ya da boş bırakın.</p>${R.kalan.map((x, n) => html`<div class="plan-kalan"><span>${x.ad}${x.dosyalar.length > 1 ? html` <small class="soluk">${x.dosyalar.length} dosya</small>` : ""}</span><select name="kalan.${n}" aria-label="${x.ad} ne yapılsın"><option value="">Ekleme</option><option value="yeni">Ayrı içerik yap</option>${R.icerikler.map((i, k) => html`<option value="${k}">${String(i.no).padStart(2, "0")}</option>`)}</select></div>`)}</section>` : ""}`.s;
      say2();
      de("");
      d.scrollTop = 0;
      govde.scrollTop = 0;
    }
    const kayitlar = () => {
      const v = new FormData(f);
      return [...R.icerikler.map((i, n) => ["i" + n, i]), ...R.hikayeler.map((i, n) => ["h" + n, i])].map(([a, i]) => ({ a, i, yap: v.get(a + ".yap"), baslik: v.get(a + ".baslik").trim(), tip: v.get(a + ".tip"), tarih: v.get(a + ".tarih") || null, metin: v.get(a + ".metin").trim() }));
    };
    const ayri = () => R.kalan.filter((x, n) => f.elements["kalan." + n].value === "yeni"), say2 = () => {
      const L = kayitlar(), e = L.filter((x) => x.yap === "ekle").length + ayri().length, y = L.filter((x) => x.yap === "yeni").length;
      ana.disabled = !(e + y);
      ana.textContent = [e && (f.elements.yayinlandi.checked ? `${e} içeriği arşive ekle` : `${e} taslak ekle`), y && `${y} yeni sürüm`].filter(Boolean).join(" · ") || "Eklenecek içerik yok";
      f.querySelectorAll(".plan-satir[data-a]").forEach((x) => x.classList.toggle("atlandi", L.find((k) => k.a === x.dataset.a).yap === "atla"));
    };
    async function ekle() {
      const v = new FormData(f), ay = v.get("ay"), L = kayitlar().filter((x) => x.yap !== "atla");
      for (const x of ayri()) L.push({ a: "k", yap: "ekle", baslik: x.ad.split(" / ").pop().replace(/\.\w{2,5}\s*$/, "").replace(/_/g, " ").slice(0, 200), tip: x.dosyalar.length > 1 ? "carousel" : x.dosyalar[0].cins === "video" ? "reel" : "post", tarih: null, metin: "", i: { gorseller: [], dosyalar: x.dosyalar } });
      if (!/^\d{4}-\d{2}$/.test(ay)) throw new Error("Ayı 2026-11 gibi yazın.");
      const disari = L.find((x) => x.tarih && x.tarih.slice(0, 7) !== ay);
      if (disari) throw new Error(`“${disari.baslik}” tarihi ${ayAdi(ay)} dışında. Tarihi ya da ayı düzeltin.`);
      const ek = {};
      R.kalan.forEach((x, n2) => {
        const k = v.get("kalan." + n2);
        if (k !== "yeni" && k !== "" && k != null) (ek[k] ||= []).push(...x.dosyalar);
      });
      const arsiv = v.get("yayinlandi") === "on";
      const is = L.flatMap((x) => {
        const e = x.a[0] === "i" && ek[x.a.slice(1)] || [];
        x.ek = e.length;
        x.kare = kareler(x.i, x.tip, e.length ? [...x.i.dosyalar, ...e] : x.i.dosyalar).l.slice(0, 20);
        if (x.yap === "yeni" && x.i.gorselAyni && !e.length) x.kare = [];
        return x.kare.filter((y) => y.g !== void 0).map((y) => x.i.gorseller[y.g]).filter((g) => !g.adres);
      });
      let n = 0;
      de(is.length ? `Görseller yükleniyor… 0 / ${is.length}` : "Ekleniyor…");
      await Promise.all(Array.from({ length: 4 }, async () => {
        for (let g; g = is.shift(); ) {
          g.adres = (await cagir2("POST", "gorsel", { marka: s.marka.id, veri: await b64(arsiv ? await kucult2(g.b, 720) : g.b) })).url;
          de(`Görseller yükleniyor… ${++n} / ${n + is.length}`);
        }
      }));
      de("Ekleniyor…");
      const link = (x) => x.kare.map(({ f: y, g }) => y ? { url: DR(y.id), ...y.cins === "video" ? { video: true } : {}, ...g === void 0 ? {} : { kapak: x.i.gorseller[g].adres } } : { url: x.i.gorseller[g].adres });
      const veri = (x) => ({ baslik: x.baslik, tip: x.tip, tarih: x.tarih, metin: x.metin, no: x.i.no ?? null, iz: x.i.izler || null, ...x.i.platform?.length ? { platform: x.i.platform } : {}, ...x.i.not ? { icNot: x.i.not } : {} }), yeni = L.filter((x) => x.yap === "ekle"), surum = L.filter((x) => x.yap === "yeni");
      let r = { icerikler: [], teslimler: [] };
      for (const x of surum) {
        const { icNot, ...g } = veri(x), T = link(x), e = x.i.e, farkli = !x.i.gorselAyni || x.ek;
        if (farkli && T.length && !x.i.eklendi) {
          r.teslimler.push(...(await cagir2("POST", "teslim", { marka: s.marka.id, icerik: e.id, linkler: T, yeniSurum: true })).teslimler);
          x.i.eklendi = true;
        }
        await cagir2("PUT", "icerik/" + e.id, { ...g, ay });
      }
      if (yeni.length) {
        const y = await cagir2("POST", `marka/${s.marka.id}/toplu`, { yayinlandi: arsiv, satirlar: yeni.map((x, k) => ({ ...veri(x), ay, sira: x.i.no ?? 50 + k, linkler: link(x) })) });
        r = { icerikler: y.icerikler, teslimler: [...r.teslimler, ...y.teslimler] };
      }
      eklenen.icerikler.push(...r.icerikler);
      eklenen.teslimler.push(...r.teslimler);
      eklenen.surum += surum.length;
      eklenen.ay = ay;
      s.icerikler.push(...r.icerikler.filter((i) => !s.icerikler.some((e) => e.id === i.id)));
      s.teslimler.push(...r.teslimler.filter((i) => !s.teslimler.some((e) => e.id === i.id)));
      const a = aylar2.find((x) => x.id === R.a.id);
      if (a && a.ay !== ay) {
        a.ay = ay;
        await sakla();
      }
      if (aylar2.some((a2) => a2.ad !== "/" && a2.ay && !s.icerikler.some((i) => i.ay === a2.ay && i.no != null))) {
        ayEkrani();
        de(`${ayAdi(ay)} eklendi. Sıradaki ayı seçebilir ya da kapatabilirsiniz.`);
      } else kapat();
    }
    f.addEventListener("change", (e) => {
      if (!R) return;
      if (e.target.name === "gun") {
        const G = [...f.querySelectorAll("[name=gun]:checked")].map((x) => +x.value), L = [...f.querySelectorAll(".plan-satir[data-a^=i]:not(.atlandi) [type=date]")], ay = f.elements.ay.value;
        if (G.length) yay(ay, G, L.length, ay < s.bugun.slice(0, 7) ? "" : s.bugun).forEach((t, n) => {
          L[n].value = t || "";
        });
        de(G.length && L.some((x) => !x.value) ? "Seçilen günler yetmedi; kalan tarihleri elle yazın." : "");
      }
      if (e.target.name === "ay" && e.target.value) {
        R.ay = e.target.value;
        kontrol();
        return;
      }
      if (e.target.name === "yayinlandi") R.yayinlandi = e.target.checked;
      say2();
    });
    const kosul = async (is) => {
      if (ana.disabled && asama !== "aylar") return;
      ana.disabled = true;
      hata.textContent = "";
      f.classList.add("mesgul");
      try {
        await is();
      } catch (x) {
        hata.textContent = x.message;
        de("");
        if (asama === "okuyor") {
          const m = x.message;
          aylar2.length > 1 ? ayEkrani() : linkEkrani();
          hata.textContent = m;
        }
      } finally {
        f.classList.remove("mesgul");
        if (R) say2();
        else ana.disabled = false;
      }
    };
    const okut = (a) => kosul(async () => {
      asama = "okuyor";
      geri2.hidden = false;
      ana.hidden = true;
      govde.innerHTML = html`<p class="soluk">${a.ay ? ayAdi(a.ay) + " planı" : "Plan"} okunuyor. 12 içerik yaklaşık bir dakika sürer.</p>`.s;
      await oku(a);
    });
    d.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b === geri2) {
        hata.textContent = "";
        ana.disabled = false;
        ayEkrani();
      }
      if (b.dataset.yeni !== void 0) linkEkrani();
      if (b.dataset.oku) okut(aylar2.find((a) => a.id === b.dataset.oku));
      if (b.dataset.tazele !== void 0) kosul(async () => {
        const once = aylar2.length;
        await aylariAl(aylar2.filter((a) => a.ad === "/").map((a) => ({ id: a.id, cins: "klasor" })));
        const m = hata.textContent;
        ayEkrani();
        hata.textContent = m;
        de(aylar2.length > once ? `${aylar2.length - once} yeni ay bulundu` : "Yeni ay yok");
      });
    });
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      kosul(async () => {
        if (asama === "kontrol") return ekle();
        if (asama !== "link") return;
        const L = linkleriCoz(f.elements.linkler.value);
        if (!L.length) throw new Error("Drive klasörünün linkini yapıştırın.");
        if (!await aylariAl(L)) {
          de("");
          if (!hata.textContent) hata.textContent = "Bu linklerde plan PDF’i bulunamadı.";
          return;
        }
        const G = aylar2.filter((a) => a.ad !== "/");
        if (L.length === 1 && G.filter((a) => a.kaynak === L[0].id).length === 1) {
          const a = G.find((a2) => a2.kaynak === L[0].id);
          setTimeout(() => okut(a));
          return;
        }
        const m = hata.textContent;
        ayEkrani();
        hata.textContent = m;
      });
    });
    aylar2.length ? ayEkrani() : linkEkrani();
  } });
}
var ARAC, b64, tuval, blob, okuyucu, satirlari, goruntu2, DR, KP, PARALEL, BUYUK, GUNLER2;
var init_plan2 = __esm({
  "src/arayuz/plan.js"() {
    init_baglanti();
    init_plan();
    init_yardimci();
    ARAC = "/arac/";
    b64 = (b) => new Promise((ok, no2) => {
      const f = new FileReader();
      f.onload = () => ok(f.result.split(",")[1]);
      f.onerror = no2;
      f.readAsDataURL(b);
    });
    tuval = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) });
    blob = (c, q) => new Promise((ok) => c.toBlob(ok, "image/jpeg", q));
    satirlari = (r) => (r.data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).map((l) => ({ text: l.text, conf: l.confidence, y0: l.bbox.y0, y1: l.bbox.y1 }));
    goruntu2 = async (c, q) => URL.createObjectURL(await blob(c, q));
    DR = (id) => `https://drive.google.com/file/d/${id}/view`;
    KP = (id) => `https://drive.google.com/thumbnail?id=${id}&sz=w300`;
    PARALEL = 8;
    BUYUK = 9e7;
    GUNLER2 = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  }
});

// src/arayuz/uygulama.js
init_baglanti();

// src/cekirdek.js
init_baglanti();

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
var revizyonSonu = (karar2) => isGunuEkle(gunu(karar2), DUZEN.revizyon);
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
    const S = ["not", "hazirlik", "onay", "yayin"], simdi2 = { not: 0, kilit: 0, hazirlik: 1, onay: 2, revizyon: 2, yayin: 3, tamam: 4 }[adim];
    const ilk = p.siradaki || p.yayinIlk || p.ay + "-01", bitis = simdi2 < 3 && (["onay", "revizyon"].includes(adim) ? son : t && donusSonu(marka, t.teslim)), yayin = bitis && ilk <= bitis ? isGunuEkle(bitis, 1) : ilk;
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
      adimlar: S.map((k, n) => ({ k, hal: n < simdi2 ? "bitti" : n === simdi2 ? "simdi" : "sonra", tarih: k === "not" ? gitti && t?.kilit > gitti ? null : t?.kilit : k === "hazirlik" ? gitti || t?.teslim : k === "onay" ? p.hal === "onay" && p.bas ? donusSonu(marka, p.bas) : p.hal === "revizyon" && p.bas ? revizyonSonu(p.bas) : t && donusSonu(marka, t.teslim) : yayin }))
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

// src/cekirdek.js
var gunu = (z) => new Date(z).toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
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
var revizyonHazir = (i) => i.durum === "revizyon" && !!i.karar && (("hazir" in i ? i.hazir : i.guncel) || "") > i.karar;
var gunuKacti = (i, bugun) => i.durum === "onayli" && !!i.tarih && i.tarih < bugun && !!i.karar && i.sonIsaret?.rol !== "ekip" && i.tarih < gunu(i.karar);
var enAz = (l) => l.filter(Boolean).sort()[0] || null;
var enCok = (l) => l.filter(Boolean).sort().pop() || null;
function paketler({ icerikler, donemler = [], hazirlanan = [] }, bugun) {
  const aylar2 = [.../* @__PURE__ */ new Set([...icerikler.map((i) => i.ay), ...hazirlanan])].filter(Boolean).sort();
  return aylar2.map((ay) => {
    const I = icerikler.filter((i) => i.ay === ay), D = (d) => I.filter((i) => i.durum === d), O = D("onayda"), R = D("revizyon"), Y = D("yayinda"), A = D("onayli"), T = D("taslak"), acik2 = I.length - T.length;
    const hal = O.length ? "onay" : R.length ? "revizyon" : !acik2 ? "hazirlik" : Y.length === I.length ? "tamam" : Y.length ? "yayin" : "onayli", is = O.map(isareti).filter(Boolean);
    const son = O.flatMap((i) => [i.isaret?.tur && i.isaret, ...notlari(i)]).filter((x) => x?.zaman).sort((a, c) => a.zaman.localeCompare(c.zaman)).pop();
    const bas = hal === "onay" ? enAz(O.map((i) => i.gonderim)) : hal === "revizyon" ? enCok(R.map((i) => i.karar)) : hal === "onayli" ? enCok(A.map((i) => i.karar)) : null;
    return {
      ay,
      hal,
      toplam: I.length,
      acik: acik2,
      onayda: O.length,
      bakilan: is.length,
      degisiklik: is.filter((x) => x.tur === "revizyon").length,
      revizyon: R.length,
      hazir: R.filter(revizyonHazir).length,
      onayli: A.length,
      yayinda: Y.length,
      taslak: T.length,
      son: son ? { kim: son.adina || son.kim, zaman: son.zaman } : null,
      bas,
      gun: bas ? Math.max(0, Math.round((Date.parse(bugun) - Date.parse(gunu(bas))) / 864e5)) : 0,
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
var sadeAd = (x) => String(x || "").normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("tr").replace(/ı/g, "i");
var adSozleri = (x) => sadeAd(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").split(/[^a-z0-9]+/).filter(Boolean);
var sorumluMu = (sorumlu, ad2) => {
  const b = adSozleri(ad2);
  return !!b.length && String(sorumlu || "").split(/[,;&]/).some((x) => {
    const a = adSozleri(x);
    return !!a.length && (a.join(" ") === b.join(" ") || (a.length === 1 || b.length === 1) && a[0] === b[0]);
  });
};
var isSirala = (l) => [...l].sort((a, c) => a.sira - c.sira || (a.tarih || "9999").localeCompare(c.tarih || "9999") || (a.saat || "").localeCompare(c.saat || ""));
var kararlari = (b) => String(b.karar || "").split("\n").map((x) => x.replace(/^[-•*\s]+/, "").trim()).filter(Boolean);

// src/arayuz/uygulama.js
init_hareket();
init_yardimci();

// src/arayuz/onizleme.js
init_baglanti();
init_yardimci();
var gomulebilir = true;
var img = (src, sinif, alt) => html`<img src="${src}" class="${sinif}" alt="${alt || ""}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
var acik = /* @__PURE__ */ new Map();
var kapakOf = (t) => t.kapak || t.onKapak;
function kucuk(t, sinif = "") {
  if (!t) return html`<span class="kucuk bos ${sinif}"><b>Görsel bekleniyor</b></span>`;
  const c = baglantiCoz(t.url) || { ad: "Link" }, g = kapakOf(t) || c.kucuk;
  return html`<span class="kucuk ${sinif}"><b>${c.ad}</b>${g ? img(g, "", t.baslik) : ""}</span>`;
}
var kaynakta = (t, c) => html`<a class="dugme" href="${t.url}" target="_blank" rel="noopener">Kaynağında aç</a>`;
var videoMu = (t, c, tip) => !!c?.video || c?.tur === "drive" && (t.cins ? t.cins === "video" : !!t.video || tip === "reel" || tip === "story");
var dene = globalThis.document?.createElement("video");
var firefox = /firefox/i.test(globalThis.navigator?.userAgent || "");
var oynar = (k) => !k || !k.includes("yok") && (!k.includes("hevc") || !!dene?.canPlayType('video/mp4; codecs="hvc1.1.6.L123.B0"')) && (!k.includes("pcm") || !firefox);
var sure = (n) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
function oynatici(t, c, dikey) {
  const kare = c.gorsel?.replace("sz=w2000", "sz=w1000"), k = kapakOf(t) || kare, oran = t.oran || c.oran;
  return html`<div class="kare cerceve oranli vid" data-t="${t.id}" data-oran="${oran ? 1 : ""}" style="--oran:${oran || (dikey ? "9/16" : "4/5")}">${kare && !oran && k !== kare ? html`<img class="fon olcu" src="${kare}" alt="" hidden referrerpolicy="no-referrer">` : ""}${k ? html`<img class="fon" src="${k}" alt="${t.baslik || ""}" data-kare="${kare || ""}" referrerpolicy="no-referrer" decoding="async">` : ""}
    <video data-src="${c.video || `/v/${t.id}/${c.id}`}" playsinline preload="none"></video><button class="oynat" data-is="oynat" aria-label="Videoyu oynat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg></button>${t.sure ? html`<span class="sure">${sure(t.sure)}</span>` : ""}<span class="cark" aria-hidden="true"></span>${c.cerceve ? html`<button class="dugme hafif" data-is="hafif">Bağlantı yavaş. Hafif sürümü aç</button>` : ""}</div>`;
}
var yaz = (k, w, h) => {
  if (k && w && h) {
    k.style.setProperty("--oran", `${w}/${h}`);
    k.dataset.oran = 1;
  }
};
function gorselGeldi(e) {
  const i = e.target;
  if (i.tagName !== "IMG" || !i.classList.contains("fon")) return;
  const k = i.closest(".vid");
  if (!k) return;
  const r = i.naturalWidth / i.naturalHeight, kare = i.dataset.kare, kendi2 = i.classList.contains("olcu") || kare === i.getAttribute("src");
  if (kendi2 && !k.dataset.oran) yaz(k, i.naturalWidth, i.naturalHeight);
  if (i.classList.contains("olcu")) return kapakUydur(k);
  if (!kendi2) {
    i.dataset.r = r;
    kapakUydur(k);
  }
}
function kapakUydur(k) {
  const i = k.querySelector(".fon[data-r]"), [w, h] = k.style.getPropertyValue("--oran").split("/");
  if (i && k.dataset.oran && i.dataset.kare && Math.abs(i.dataset.r / (w / h) - 1) > 0.03) {
    i.removeAttribute("data-r");
    i.src = i.dataset.kare;
  }
}
var takili = [];
var bagla = (v, on) => {
  if (!v) return;
  if (!v.getAttribute("src")) {
    v.src = v.dataset.src;
    takili.push(v);
  }
  v.preload = navigator.connection?.saveData ? "none" : on;
  if (takili.length > 5) {
    const n = takili.findIndex((x) => x.paused && x !== v && !x.closest(".gorunur"));
    if (n >= 0) {
      const [x] = takili.splice(n, 1);
      x.removeAttribute("src");
      x.load();
      x.closest(".vid")?.classList.remove("basladi", "kareli");
    }
  }
};
var yaprakVideosu = (y) => y?.querySelector?.(".vid video");
var videoGoz = globalThis.IntersectionObserver && new IntersectionObserver((l) => {
  for (const { target: k, intersectionRatio: r } of l) {
    const v = k.querySelector("video");
    if (!v) continue;
    k.classList.toggle("gorunur", r >= 0.5);
    if (r >= 0.5) {
      bagla(v, "auto");
      bagla(yaprakVideosu(k.closest(".yaprak")?.nextElementSibling), "metadata");
    } else if (r < 0.2 && !document.fullscreenElement && !v.webkitDisplayingFullscreen) v.pause();
  }
}, { threshold: [0, 0.2, 0.5] });
var durum = (k, ...a) => {
  clearTimeout(k.bekler);
  clearTimeout(k.yavas);
  k.classList.remove("yukleniyor", "yavas");
  if (a[0]) {
    k.bekler = setTimeout(() => k.classList.add("yukleniyor"), 350);
    k.yavas = setTimeout(() => k.classList.add("yavas"), 9e3);
  }
};
function oynat(k) {
  const v = k.querySelector("video");
  bagla(v, "auto");
  k.classList.add("basladi");
  v.controls = true;
  if (v.readyState < 3) durum(k, 1);
  v.play()?.catch((e) => {
    if (e.name === "NotAllowedError") {
      k.classList.remove("basladi");
      v.controls = false;
      durum(k);
    }
  });
  v.focus({ preventScroll: true });
}
function hafif(k) {
  const t = acik.get(k.dataset.t), c = t && baglantiCoz(t.url), ust = k.parentElement;
  if (!c?.cerceve) return;
  const v = k.querySelector("video");
  v.pause();
  v.removeAttribute("src");
  v.load();
  durum(k);
  k.outerHTML = cerceve({ ...t, oran: k.dataset.oran ? k.style.getPropertyValue("--oran") : t.oran }, c, true).s;
  izle(ust);
}
function videoOlayi(e) {
  const v = e.target, k = v.tagName === "VIDEO" && v.closest(".vid");
  if (!k) return;
  if (e.type === "loadedmetadata") {
    if (v.videoWidth) {
      yaz(k, v.videoWidth, v.videoHeight);
      kapakUydur(k);
    } else hafif(k);
  } else if (e.type === "loadeddata") k.classList.add("kareli");
  else if (e.type === "play") document.querySelectorAll(".vid video").forEach((x) => x !== v && x.pause());
  else if (e.type === "waiting") durum(k, !v.paused);
  else if (e.type === "ended") {
    if (document.fullscreenElement !== v && !v.webkitDisplayingFullscreen) {
      k.classList.remove("basladi");
      v.controls = false;
    }
    durum(k);
  } else {
    if (e.type === "playing") k.classList.add("kareli");
    durum(k);
  }
}
var VIDEO_OLAY = ["loadedmetadata", "loadeddata", "play", "waiting", "playing", "pause", "seeked", "canplay", "ended"];
var videoSakla = (kok2) => [...kok2.querySelectorAll(".vid.basladi video")].map((v) => ({ src: v.dataset.src, an: v.currentTime, oynuyor: !v.paused, ses: v.muted }));
var videoSurdur = (kok2, l) => l.forEach((x) => {
  const v = kok2.querySelector(`.vid:not(.basladi) video[data-src="${CSS.escape(x.src)}"]`);
  if (!v) return;
  bagla(v, "auto");
  v.muted = x.ses;
  v.currentTime = x.an;
  if (x.oynuyor) oynat(v.closest(".vid"));
  else {
    v.closest(".vid").classList.add("basladi");
    v.controls = true;
  }
});
function cerceve(t, c, dikey) {
  const oran = t.oran || (dikey ? "9/16" : c.oran), k = kapakOf(t) || c.kucuk;
  return html`<div class="kare cerceve ${oran ? "oranli" : ""}" style="${oran ? "--oran:" + oran : ""}"><div class="bekle">${k ? img(k, "fon") : ""}<p class="bekle-ilk">${c.ad} açılıyor…</p><div class="bekle-gec"><p>${c.ad} yanıt vermedi. İnternet bağlantınız ya da şirket ağınız engelliyor olabilir.</p><span>${kaynakta(t, c)}<button class="dugme" data-is="yenidenDene">Tekrar dene</button></span></div></div>
    <iframe data-src="${c.cerceve}" title="${t.baslik || c.ad}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>${c.kaydirir && !dikey ? html`<button class="kalkan" data-is="buyut" data-id="${t.id}"><span>Büyütüp gezin</span></button>` : ""}</div>`;
}
var kart = (t, c) => html`<div class="kare kart"><b>${c.ad}</b>${gomulebilir || !c.cerceve ? c.neden ? html`<p>${c.neden}</p>` : "" : html`<p>Canlı sistemde burada açılır.</p>`}${kaynakta(t, c)}</div>`;
function buyuk(t, tip, isaret = []) {
  const c = baglantiCoz(t.url);
  if (!c) return html`<div class="kare kart"><p>Link okunamadı.</p></div>`;
  const dikey = tip === "reel" || tip === "story", kapak = kapakOf(t);
  acik.set(String(t.id), t);
  const vid = videoMu(t, c, tip);
  if (vid && (c.video || gomulebilir && t.id && oynar(t.kod))) return oynatici(t, c, dikey);
  const duragan = !vid && (t.cins === "gorsel" || !t.cins && !dikey && (tip === "post" || tip === "carousel"));
  const g = !gomulebilir && kapak ? kapak : c.tur === "gorsel" ? t.kapak || c.gorsel : duragan && c.tur === "drive" ? c.gorsel : !gomulebilir || !c.cerceve ? kapak : null;
  if (g) return html`<div class="kare" data-t="${t.id}"><span class="resim" data-t="${t.id}">${img(g, "tam", t.baslik)}${isaret.filter((o) => o.nokta.t === t.id).map((o) => html`<button class="nokta" data-is="nokta" data-o="${o.id}" style="left:${o.nokta.x}%;top:${o.nokta.y}%" aria-label="${o.no}. işaret: ${o.metin}">${o.no}</button>`)}</span>${!gomulebilir && c.cerceve && !duragan ? html`<span class="rozet">${c.ad}: canlı sistemde burada ${c.kaydirir ? "açılır" : "oynar"}</span>` : c.neden ? html`<a class="rozet" href="${t.url}" target="_blank" rel="noopener">${c.ad} · ayrı sekmede aç</a>` : ""}</div>`;
  return c.cerceve && gomulebilir ? cerceve(t, c, dikey) : kart(t, c);
}
var SURE = 12e3;
function baslatCerceve(k) {
  const f = k.querySelector("iframe");
  clearTimeout(k.sayac);
  k.classList.remove("acildi", "gec");
  f.onload = () => {
    clearTimeout(k.sayac);
    k.classList.remove("gec");
    k.classList.add("acildi");
  };
  f.src = f.dataset.src;
  k.sayac = setTimeout(() => k.classList.add("gec"), SURE);
}
var goz = globalThis.IntersectionObserver && new IntersectionObserver((l) => {
  for (const x of l) if (x.isIntersecting) {
    goz.unobserve(x.target);
    baslatCerceve(x.target);
  }
}, { threshold: 0.01 });
var izle = (kok2) => {
  kok2.querySelectorAll(".vid:not([data-izle])").forEach((k) => {
    k.dataset.izle = 1;
    videoGoz ? videoGoz.observe(k) : bagla(k.querySelector("video"), "metadata");
  });
  kok2.querySelectorAll("iframe[data-src]:not([src])").forEach((f) => goz ? goz.observe(f.closest(".kare")) : baslatCerceve(f.closest(".kare")));
};
function sahne(liste, tip, isaret, isaretlenir) {
  if (!liste.length) return html`<div class="sahne"><div class="kare kart"><p>Bu içeriğin görseli henüz eklenmedi.</p></div></div>`;
  const t = liste[0], c = baglantiCoz(t.url) || {};
  return html`<div class="sahne" tabindex="0" aria-label="Önizleme" data-imza="${JSON.stringify([tip, liste.map((x) => [x.id, x.url, x.kapak, x.onKapak, videoMu(x, baglantiCoz(x.url), tip)])])}">
    <div class="serit">${liste.map((x) => html`<div class="yaprak">${buyuk(x, tip, isaret)}</div>`)}</div>
    ${liste.length > 1 ? html`<button class="ok sol" data-is="kaydir" data-yon="-1" aria-label="Önceki görsel">←</button><button class="ok sag" data-is="kaydir" data-yon="1" aria-label="Sonraki görsel">→</button><span class="sayac">1 / ${liste.length}</span>` : ""}
    <button class="tam-kapat" data-is="tamkapat" aria-label="Tam ekrandan çık">×</button>
  </div><div class="sahne-alt" data-idler="${liste.map((x) => x.id).join(" ")}">${kaynakta(t, c)}<button class="dugme" data-is="tamekran">Tam ekran</button>${isaretlenir ? html`<button class="dugme" data-is="isaretle" aria-pressed="false">Görselde işaretle</button>` : ""}<button class="yazi" data-is="kirik" data-id="${t.id}">Açılmıyor mu?</button></div>`;
}
function gorselHatasi(e) {
  const i = e.target;
  if (i.tagName !== "IMG" && i.tagName !== "VIDEO") return;
  const k = i.closest(".kare");
  if (!k || i.classList.contains("fon")) {
    if (i.dataset.kare && i.dataset.kare !== i.getAttribute("src")) i.src = i.dataset.kare;
    else i.remove();
    return;
  }
  if (i.tagName === "VIDEO" && k.classList.contains("vid")) {
    if (!i.getAttribute("src")) return;
    if (!i.dataset.deneme) {
      const an = i.currentTime;
      i.dataset.deneme = 1;
      setTimeout(() => {
        if (!i.isConnected) return;
        i.load();
        if (an) i.currentTime = an;
        if (k.classList.contains("basladi")) oynat(k);
      }, 900);
      return;
    }
    const y = baglantiCoz(acik.get(k.dataset.t)?.url);
    if (y?.cerceve && gomulebilir) return hafif(k);
  }
  const t = acik.get(k.dataset.t), c = t && baglantiCoz(t.url), ust = k.parentElement;
  if (!c) return;
  k.outerHTML = (c.cerceve && gomulebilir ? cerceve(t, c) : kart(t, c.neden || c.cerceve ? c : { ...c, neden: i.tagName === "VIDEO" ? "Bu video tarayıcıda oynatılamadı." : "Görsel burada açılamadı." })).s;
  izle(ust);
}
function telefonda(i, liste, marka) {
  const m = i.metin || "", kes2 = m.length > 125 ? Math.max(m.lastIndexOf(" ", 125), 80) : m.length;
  const g = (t) => {
    const c = baglantiCoz(t.url), u = kapakOf(t) || c?.gorsel || c?.kucuk;
    return html`<div class="yaprak">${u ? img(u, "", i.baslik) : html`<span>${c?.ad || "Görsel yok"}</span>`}</div>`;
  };
  return html`<div class="telefon ${i.tip === "reel" || i.tip === "story" ? "dikey" : ""}"><div class="tel-ust"><i>${(marka.ad || "?")[0]}</i><b>${marka.hesap || marka.ad}</b></div>
    <div class="tel-gorsel"><div class="serit">${liste.length ? liste.map(g) : html`<div class="yaprak">Görsel yok</div>`}</div>${liste.length > 1 ? html`<span class="sayac">1 / ${liste.length}</span><button class="ok sol" data-is="kaydir" data-yon="-1" aria-label="Önceki görsel">←</button><button class="ok sag" data-is="kaydir" data-yon="1" aria-label="Sonraki görsel">→</button>` : ""}</div>
    <p><b>${marka.hesap || marka.ad}</b> ${m.slice(0, kes2)}${kes2 < m.length ? html`<button class="devam" data-is="devam">… devamı</button><span hidden>${m.slice(kes2)}</span>` : ""}</p></div>
    <p class="soluk orta">Akışta metnin yaklaşık ilk 125 karakteri görünür.</p>`;
}

// src/arayuz/ekranlar.js
init_yardimci();
init_baglanti();
var kapali = /* @__PURE__ */ new Set();
var geri = (s, ad2 = "Ana sayfa", ...yol) => html`<a class="geri" href="${git(s, ...yol.length ? yol : ["simdi"])}"><span aria-hidden="true">←</span> ${ad2}</a>`;
var sayfa = (baslik, sag, icerik2, ek = "", ust = "") => html`<article class="sayfa ${ek}"><header class="sayfa-ust"><div class="ust-ad">${ust}<h1>${baslik}</h1></div><div class="sayfa-sag">${sag}</div></header>${icerik2}</article>`;
var bolum = (no2, baslik, icerik2, ozet = "") => html`<details class="bolum" data-b="${baslik}" ${kapali.has(baslik) ? "" : "open"}><summary><h2>${baslik}</h2>${ozet === "" ? "" : html`<span class="ozet">${ozet}</span>`}</summary><div class="govde">${icerik2}</div></details>`;
var panel = (s, baslik, rozet, arac, icerik2, ust = geri(s)) => html`<article class="sayfa panel"><header class="panel-ust">${ust}<div class="panel-ad"><h1>${baslik}</h1>${rozet ? html`<span class="rozetcik">${rozet}</span>` : ""}</div>${arac}</header>${icerik2}</article>`;
var iki = (sol, sag, ek = "") => html`<div class="iki ${ek}">${sol}<section class="kuyu" aria-label="Önizleme">${sag}</section></div>`;
var satir = ({ ic, deger, git: git3, sinif = "" }) => {
  const g = html`<span class="ic">${ic}</span><span class="deger">${deger}</span>`;
  return git3 ? html`<a class="satir ${sinif}" href="${git3}">${g}</a>` : html`<div class="satir ${sinif}">${g}</div>`;
};
var bos = (t, alt, d = "") => html`<div class="bosluk-kart"><p>${t}</p>${alt ? html`<p class="soluk">${alt}</p>` : ""}${d}</div>`;
var surumler = (s, i) => {
  const l = s.teslimler.filter((t) => t.icerik === i.id).sort((a, b) => (a.surum || 1) - (b.surum || 1) || (a.sira || 0) - (b.sira || 0) || String(a.olusturma).localeCompare(b.olusturma));
  const son = l.length ? Math.max(...l.map((t) => t.surum || 1)) : 0;
  return { son, hepsi: l, al: (v) => l.filter((t) => (t.surum || 1) === v), kapak: l.find((t) => (t.surum || 1) === son) };
};
var sirala = (l) => [...l].sort((a, b) => (a.tarih || "9999").localeCompare(b.tarih || "9999") || (a.saat || "").localeCompare(b.saat || "") || (a.sira || 0) - (b.sira || 0));
var bosBolum = (s, k) => {
  const dosya = s.teslimler.filter((t) => !t.icerik);
  return k === "strateji" ? !s.bulusmalar.length && !dosya.some((t) => t.bolum === "Strateji" || t.bolum === "Sunum") : k === "dosyalar" ? !dosya.length && !s.donemler.some((d) => d.klasor) : k === "raporlar" ? !s.raporlar.length : false;
};
var paketGunu = (s, ay) => gundem(s, s.bugun).find((p) => p.ay === ay) || paketler(s, s.bugun).find((p) => p.ay === ay);
var bekleyenler = (s) => sirala(s.icerikler.filter((i) => i.durum === "onayda"));
var paketIci = (s, ay) => bekleyenler(s).filter((i) => i.ay === ay);
var bakilmayan = (s, ay) => paketIci(s, ay).filter((i) => !isareti(i));
var siradaPaket = (s) => gundem(s, s.bugun).filter((p) => p.hal === (s.ekip ? "revizyon" : "onay")).length;
var kararEt = (s, i) => {
  const k = !s.ekip && s.ben.rol !== "izle" && isareti(i);
  return k ? html`<span class="durum d-onayli">${k.tur === "onay" ? "Onayladınız" : "Değişiklik istediniz"}</span>` : !s.ekip && s.ben.rol !== "izle" && notlari(i).length ? html`<span class="durum d-onayda">Not var, karar bekliyor</span>` : durumEt(i.durum);
};
var notOzeti = (s, i) => [...notlari(i).map((n) => `${n.kim}: ${n.metin}`), ...acikIsaret(s, i, surumler(s, i).son).map((o) => `Görselde: ${o.metin}`)].join("\n");
function ekipAdlari(s) {
  const A = /* @__PURE__ */ new Map();
  for (const x of [s.ben.ad, ...(s.icerikler || []).map((i) => i.sorumlu), ...(s.markalar || []).flatMap((m) => m.ozet.sorumlular)]) if (x && !A.has(sadeAd(x))) A.set(sadeAd(x), x);
  return [...A.values()];
}
var kirp = (l, n = 5) => l.length <= n + 1 ? l : html`${l.slice(0, n)}<details class="devami"><summary>${l.length - n} tane daha</summary>${l.slice(n)}</details>`;
var acikIsaret = (s, i, v) => s.olaylar.filter((o) => o.icerik === i.id && o.nokta && o.surum === v && o.rol === "musteri" && o.zaman > (i.karar || ""));
var git = (s, ...p) => "#" + (s.ekip ? [s.marka.id, ...p] : p).join(".");
var icerikSatiri = (s, i, deger, ekran = "icerik", alinti = "") => {
  const v = surumler(s, i), n = v.al(v.son).length;
  return satir({
    git: git(s, ekran, i.id),
    sinif: "icerik-satir",
    deger: deger ?? kararEt(s, i),
    ic: html`${kucuk(v.kapak)}<span class="yazi-kol"><b>${i.baslik}</b><small>${TIP[i.tip]}${n > 1 ? ` · ${n} görsel` : ""}${i.tarih ? ` · ${kisaTarih(i.tarih)}${i.saat ? " " + i.saat : ""}` : " · tarih yok"}${v.son > 1 ? ` · v${v.son}` : ""}</small>${alinti ? html`<span class="alinti">${alinti}</span>` : ""}</span>`
  });
};
var levha = (s, i, ekran = "icerik", alt) => {
  const v = surumler(s, i), k = v.al(v.son).length, tur = k > 1 ? `1/${k}` : ["reel", "story"].includes(i.tip) ? TIP[i.tip] : "";
  return html`<a class="levha" href="${git(s, ekran, i.id)}"><span class="levha-g">${kucuk(v.kapak)}${tur ? html`<em>${tur}</em>` : ""}</span><b class="levha-is">${i.baslik}</b><span class="levha-alt">${alt ?? html`${kararEt(s, i)}<span>${i.tarih ? kisaTarih(i.tarih) : "tarih yok"}</span>`}</span></a>`;
};
var levhalar = (s, l, yok, ekran, alt) => {
  const D = (L) => html`<div class="levhalar">${L.map((i) => levha(s, i, ekran, alt?.(i)))}</div>`;
  return !l.length ? html`<p class="kuyu-bos">${yok}</p>` : l.length <= 12 ? D(l) : html`${D(l.slice(0, 12))}<details class="devami"><summary>${l.length - 12} tane daha</summary>${D(l.slice(12))}</details>`;
};
var kume = (ad2, icerik2, eylem = "") => html`<div class="kume"><div class="levha-ad"><h2>${ad2}</h2>${eylem}</div>${icerik2}</div>`;
var HAFTA = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
var gunAdi = (t) => t ? `${+t.slice(8)} ${AYLAR[+t.slice(5, 7) - 1]} ${HAFTA[haftaGunu(t)]}` : "";
function paketHali(p, { ekip, izle: izle2, bugun }) {
  const g = p.d || {}, t = g.t, bugunSon = g.son === bugun, sonGun = g.son && gunAdi(g.son), kacinci = p.kullanilan ? `${p.kullanilan}. revizyon` : "Revizyon", yayin = p.siradaki && yakin(p.siradaki, bugun), S = {
    not: ["taslak", ekip ? "Not istenecek" : "Notlarınız", [ekip ? g.kalan > 0 ? `${sonGun} günü isteyin` : "bugün isteyin" : `${gunAdi(t?.kilit)} gününe kadar iletin`, t && `teslim ${kisaTarih(t.teslim)}`]],
    kilit: [ekip ? "taslak" : "onayda", ekip ? "Not bekleniyor" : "Notlarınız", [ekip ? `${sonGun} günü kapanıyor` : `bu ay için istekleriniz varsa ${sonGun} gününe kadar yazın`]],
    hazirlik: ["taslak", "Hazırlanıyor", [ekip ? g.notsuz && "not istenmedi" : g.notVar && "notlarınız bizde", ekip && p.taslak && `${p.taslak} taslak`, t ? ekip ? g.gecikti ? `teslim ${-g.kalan} gün geçti` : g.son === t.teslim ? `teslim ${gunAdi(t.teslim)}` : `iç bitiş ${kisaTarih(t.ic)}, teslim ${kisaTarih(t.teslim)}` : t.teslim >= bugun ? `${gunAdi(t.teslim)} günü onayınıza gelecek` : "" : ""]],
    onay: ["onayda", ekip ? "Müşteride" : izle2 ? "Onayda" : "Onayınızda", [ekip ? g.gecikti ? `dönüş ${-g.kalan} gün geçti` : bugunSon ? "dönüş için son gün bugün" : `dönüş ${sonGun}` : g.gecikti ? "yayın takvimi için dönüşünüzü bekliyoruz" : bugunSon ? "bugün son gün" : sonGun && `${sonGun} gününe kadar`, p.bakilan ? `${p.bakilan}/${p.onayda} içeriğe bakıldı` : `${p.onayda} içerik`, !ekip && p.ilkYayin >= bugun && `ilk yayın ${kisaTarih(p.ilkYayin)}`, p.son && `son bakan ${p.son.kim}, ${yakin(gunu(p.son.zaman), bugun)}`]],
    revizyon: ["revizyon", "Revizyonda", [ekip ? kacinci : g.gecikti ? `${kacinci} üzerinde çalışıyoruz` : `${sonGun} günü onayınıza dönecek`, ekip && (g.gecikti ? `${-g.kalan} gün geçti` : `son gün ${sonGun}`), ekip && `${p.hazir}/${p.revizyon} hazır`]],
    onayli: ["onayli", "Onaylandı", [p.bas && `onay ${yakin(gunu(p.bas), bugun)} geldi`, yayin && `ilk yayın ${yayin}`]],
    yayin: ["yayinda", "Yayında", [`${p.yayinda}/${p.acik} yayımlandı`, yayin && `sıradaki ${yayin}`]],
    tamam: ["yayinda", "Tamamlandı", [`${p.yayinda} içerik yayımlandı`]]
  }[p.hal === "hazirlik" && ["not", "kilit"].includes(g.adim) ? g.adim : p.hal];
  return { sinif: S[0], ad: S[1], gec: ekip && g.gecikti, soz: [...S[2], ekip && p.iz && ["onay", "hazirlik"].includes(p.hal) && `${yakin(gunu(p.iz.zaman), bugun)} yazıldı${p.iz.kim ? ", " + p.iz.kim : ""}`, ekip && p.tarihsiz && `${p.tarihsiz} içerik yayın günü bekliyor`, ekip && p.geciken && `${p.geciken} yayın işaretlenmedi`, ekip && p.taslak && p.hal !== "hazirlik" && `${p.taslak} taslak gönderilmedi`].filter(Boolean).join(" · "), oran: p.hal === "onay" && p.bakilan ? p.bakilan / p.onayda : p.hal === "yayin" ? p.yayinda / p.acik : p.hal === "revizyon" && ekip ? p.hazir / p.revizyon : null };
}
var sozu = (soz2, ek = "") => {
  const [a, ...b] = String(soz2 || "").split(" · ");
  return html`<span class="gundem-soz"><b>${a}</b>${b.length ? html`<small>${b.join(" · ")}</small>` : ""}${ek}</span>`;
};
var menu = (ad2, L) => html`<details class="menu"><summary class="dugme">${ad2}</summary><div>${L}</div></details>`;
var ADIM = { not: "Notlar", hazirlik: "Hazırlık", onay: "Onay", yayin: "Yayın" };
var adimlar = (p, oran) => !p.d?.t ? "" : html`<ol class="adim-yol" aria-label="Ayın adımları" ${oran ? ham(`style="--o:${Math.round(100 * oran)}%"`) : ""}>${p.d.adimlar.map((a) => html`<li class="${a.hal}" ${a.hal === "simdi" ? ham('aria-current="step"') : ""}><b>${p.hal === "revizyon" && a.k === "onay" ? "Revizyon" : ADIM[a.k]}</b><small>${a.tarih ? kisaTarih(a.tarih) : ""}</small></li>`)}</ol>`;
var halRozeti = (h) => html`<span class="durum d-${h.sinif}">${h.ad}</span>`;
var paketeGir = (s, p) => {
  const k = bakilmayan(s, p.ay);
  return html`<a class="dugme ana" href="${git(s, "karar", k.length ? k[0].id : p.ay)}">${!k.length ? p.degisiklik ? "Paketi gönder" : "Ayı onayla" : p.bakilan ? "Devam et" : "İncele"}</a>`;
};
var paketEylemi = (s, p, ayda) => {
  if (!s.ekip && ["not", "kilit"].includes(p.d?.adim) && s.marka.muhatap) return html`<span class="gundem-kime">${muhatap(s.marka)}</span>`;
  if (!s.ekip) return p.hal === "onay" && s.ben.rol !== "izle" ? paketeGir(s, p) : "";
  const d = (is, ad2, ana) => html`<button class="dugme ${ana ? "ana" : ""}" data-is="${is}" data-id="${s.marka.id}" data-ay="${p.ay}">${ad2}</button>`, ac = (ad2) => html`<a class="dugme" href="${git(s, "icerik", p.ay)}">${ad2}</a>`;
  if (p.d?.adim === "not" && p.d.kalan <= 0) return d("notIste", "Not iste", true);
  if (p.d?.adim === "kilit") return d("notIste", "Hatırlat");
  if (!ayda && p.tarihsiz) return d("diz", "Yayınları diz");
  if (!ayda) return p.hal === "onay" ? d("hatirlat", "Hatırlat") : p.geciken ? d("yayinlaToplu", "Yayımlananları işaretle") : p.hal === "revizyon" ? ac("Revizyonu aç") : p.hal === "hazirlik" ? ac("Planı aç") : "";
  return html`${p.hal === "onay" ? html`${d("hatirlat", "Hatırlat")}${d("paketKarar", "Kararı kaydet")}` : ""}${p.geciken ? d("yayinlaToplu", "Yayımlananları işaretle") : ""}${p.hal === "hazirlik" && p.toplam && p.ay <= s.bugun.slice(0, 7) ? html`<button class="dugme" data-is="yayinlaToplu" data-v="disari" data-ay="${p.ay}">Zaten yayımlandı</button>` : ""}${p.hal !== "onay" && !p.yayinda && s.donemler.find((x) => x.ay === p.ay)?.sonKarar ? d("paketGeri", "Müşteriye geri aç") : ""}${p.revizyon || p.taslak ? d("gonderToplu", p.revizyon ? `Revizyonu gönder (${p.revizyon})` : `Onaya gönder (${p.taslak})`, p.hal !== "onay") : ""}`;
};
function gundemBolumu(s) {
  const L = gundem(s, s.bugun).slice(0, 5), once = ayKay(s.bugun.slice(0, 7), -1), bul = s.bulusmalar.filter((x) => x.tarih >= s.bugun).sort((a, c) => a.tarih.localeCompare(c.tarih)).slice(0, 2), rapor = [...s.raporlar].filter((x) => !s.ekip || x.ay >= once).sort((a, c) => c.ay.localeCompare(a.ay))[0], K = s.ekip ? s.baglantilar : [];
  const satirla = (ay, adres3, h, eylem, yol = "") => html`<li class="${h.gec ? "gec" : ""}"><a class="gundem-ay" href="${adres3}">${ayAdi(ay)}</a>${halRozeti(h)}${sozu(h.soz, h.oran != null && !(yol && h.ad !== "Yayında") ? html`<i class="gundem-cizgi" aria-hidden="true"><u style="width:${Math.round(100 * h.oran)}%"></u></i>` : "")}<span class="gundem-eylem">${eylem}</span>${yol}</li>`;
  const taslakR = s.ekip && rapor && rapor.durum !== "yayinda";
  return html`<section class="gundem"><h2 class="ev-serit">Gündem</h2>${L.length || rapor || bul.length ? html`<ul>${L.map((p) => satirla(p.ay, git(s, "icerik", p.ay), paketHali(p, { ekip: s.ekip, izle: s.ben.rol === "izle", bugun: s.bugun }), paketEylemi(s, p), adimlar(p)))}
    ${rapor ? satirla(rapor.ay, git(s, "raporlar", rapor.id), { sinif: taslakR ? "taslak" : "yayinda", ad: taslakR ? "Rapor taslak" : "Rapor hazır", soz: taslakR ? "yayımlanmadan önce kontrol bekliyor" : rapor.slaytlar?.find((x) => x.id === "ozet")?.cumleler?.map((c) => c.oz || c.metin)[0] || "aylık sosyal medya raporu" }, html`<a class="dugme" href="${git(s, "raporlar", rapor.id)}">Raporu aç</a>`) : ""}
    ${bul.map((x) => html`<li><a class="gundem-ay" href="${git(s, x.tur === "cekim" ? "takvim" : "strateji")}">${BULUSMA_ADI[x.tur]}</a><span class="durum">${yakin(x.tarih, s.bugun)}</span><span class="gundem-soz">${x.ad} · ${gunAdi(x.tarih)}${x.saat ? ", " + x.saat : ""}</span></li>`)}</ul>` : html`<p class="gundem-bos">${s.ekip ? html`Açık iş yok. <a href="${git(s, "icerik")}">İçerik ekleyin</a>` : "Şu an açık bir iş yok. Yeni ay hazırlanmaya başladığında burada göreceksiniz."}</p>`}
    ${K.length ? html`<p class="gundem-alt">${K.map((k) => `${k.ad} ${k.sonGiris ? `${yakin(k.sonGiris, s.bugun)} girdi` : "hiç girmedi"}`).join(" · ")}</p>` : ""}</section>`;
}
var gorseli = (t) => t.kapak || t.onKapak || baglantiCoz(t.url)?.kucuk;
function anaEkran(s, arac = "") {
  const m = s.marka, e = s.ekip, F = (b) => s.teslimler.filter((t) => !t.icerik && dosyaBolumu(t) === b).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma));
  const G = sirala(s.icerikler).reverse().map((i) => surumler(s, i).kapak).filter((t) => t && gorseli(t)), aylar2 = [.../* @__PURE__ */ new Set([...s.icerikler.map((i) => i.ay), ...s.donemler.filter((d) => d.klasor).map((d) => d.ay)])].sort().reverse(), son = aylar2.includes(s.ay) ? s.ay : aylar2[0];
  const kart2 = (ad2, adres3, alti, g) => html`<a class="ev-kart" href="${adres3}"><span class="ev-kart-g">${g ? kucuk(g) : ""}</span><b>${ad2}</b><small>${alti}</small></a>`;
  const arsiv = (yol, n) => {
    const b = ARSIV[yol], l = F(b[0]);
    return l.length || e ? kart2(b[1], git(s, "dosyalar", yol), l.length ? `${l.length} dosya` : "Henüz boş", l.find(gorseli) || (l.length ? G[n] : null)) : "";
  };
  const dugme = (ad2, adres3, sag = "", bosMu) => bosMu && !e ? "" : html`<a class="ev-dugme ${bosMu ? "bos" : ""}" href="${adres3}"><b>${ad2}</b><small>${sag}</small></a>`;
  const dosya = (t) => html`<button class="ev-dugme" data-is="dosyaAc" data-id="${t.id}"><b>${t.baslik || baglantiCoz(t.url)?.ad}</b><small>${baglantiCoz(t.url)?.ad || ""}</small></button>`;
  const rapor = [...s.raporlar].sort((a, c) => c.ay.localeCompare(a.ay)), str = stratejiYolu(s);
  return html`<article class="ev"><div class="ev-kapak ${m.kapak || G.length ? "" : "duz"}" aria-hidden="true">${m.kapak ? kucuk({ url: m.kapak }) : G.slice(0, 7).map((t) => kucuk(t))}</div>
    <div class="ev-ic"><span class="ev-logo" aria-hidden="true">${m.logo ? kucuk({ url: m.logo }) : m.profilFoto ? html`<span class="kucuk"><img src="${m.profilFoto}" alt=""></span>` : m.ad.slice(0, 1).toLocaleUpperCase("tr")}</span>
    <header class="ev-bas"><h1>${m.ad} - Social Media HUB</h1>${arac}</header>
    ${gundemBolumu(s)}
    <div class="ev-iki"><section><h2 class="ev-serit">Aylık İçerik</h2><div class="ev-kartlar">${kart2("Aylık İçerik Planları", git(s, "icerik", ...son ? [son] : []), son ? ayAdi(son) : "Henüz boş", G[0])}${arsiv("cekim", 1)}${arsiv("materyal", 2)}</div>
      ${aylar2.length > 1 ? html`<nav class="ev-aylar" aria-label="Aylar">${aylar2.slice(0, 6).map((a) => html`<a href="${git(s, "icerik", a)}">${ayAdi(a)}</a>`)}</nav>` : ""}</section>
    ${s.ekip || str.length || rapor.length ? html`<section><h2 class="ev-serit">Strateji ve Raporlar</h2><nav class="ev-dugmeler" aria-label="Strateji ve raporlar">${dugme("Strateji", git(s, "strateji"), str[0] ? kisaTarih(str[0].olusturma) : "", !str.length)}${str.filter((t) => t.url).slice(0, 3).map(dosya)}${dugme("Raporlar", git(s, "raporlar"), rapor[0] ? ayAdi(rapor[0].ay) : "", !rapor.length)}</nav></section>` : ""}</div>
    ${nasil(s)}</div></article>`;
}
var simdi = (s) => anaEkran(s);
var GUN_UZUN = (g) => [...g].sort().map((n) => HAFTA[n]).join(", ");
var yayinDuzeni = (m) => ({ gunler: (m.yayinGun?.length ? m.yayinGun : [1, 3]).map(Number), saat: m.yayinSaat || "16:30" });
function nasil(s) {
  const m = s.marka, y = yayinDuzeni(m), hak = m.revizyonHakki ?? 2, gun2 = +m.donusGun || DUZEN.donus, tg = +m.teslimGunu;
  const L = [
    ["Notlar", `Paketten iki hafta önce ayın notlarını sorarız. ${DUZEN.bekle + DUZEN.ek} iş günü içinde yazdıklarınız o aya girer; sonrakiler bir sonraki aya yazılır.`],
    ["Hazırlık", tg ? `Paket her ayın ${tg}. günü onayınıza gelir. Tarih değişirse burada yeni günü görürsünüz.` : "Paket hazır olunca onayınıza gelir."],
    ["Onay", `${gun2} iş günü içinde hepsine bakıp paketi bir kez gönderirsiniz. Değişiklikler ${DUZEN.revizyon} iş gününde döner; ayda ${hak} revizyon paketi vardır.`],
    ["Yayın", `${GUN_UZUN(y.gunler)}, saat ${y.saat.replace(":", ".")}. Yalnız onayladığınız içerik yayımlanır; dönüş gecikirse yayın günü kayar.`]
  ];
  return html`<details class="ev-nasil" ${!s.ekip && !s.icerikler.some((i) => i.karar) ? ham("open") : ""}><summary>Nasıl çalışıyoruz</summary><ol>${L.map(([ad2, t]) => html`<li><b>${ad2}</b><p>${t}</p></li>`)}</ol>
    <p class="ev-nasil-alt">${m.muhatap ? html`<span>Muhatabınız ${muhatap(m)}</span>` : ""}<button class="yazi" data-is="takvimLinki">Takvimime ekle</button></p></details>`;
}
var muhatap = (m) => {
  const [ad2, ...x] = String(m.muhatap || "").split(",").map((t) => t.trim()), v = x.join(" "), tel = v.replace(/[^\d+]/g, "");
  return html`<b>${ad2}</b>${/@/.test(v) ? html` <a href="mailto:${v}">${v}</a>` : tel.length > 9 ? html` <a href="https://wa.me/${tel.replace(/^\+/, "").replace(/^0(?=5)/, "90")}" target="_blank" rel="noopener">WhatsApp</a>` : ""}`;
};
function karar(s, id) {
  const i = id && s.icerikler.find((x) => x.id === id), ayMi = /^\d{4}-\d\d$/.test(id || ""), ilk = gundem(s, s.bugun).find((p2) => p2.hal === "onay");
  if (i) return detay(s, i, i.durum === "onayda" ? paketIci(s, i.ay) : null);
  const p = ayMi ? paketGunu(s, id) : ilk;
  if (id && !ayMi) return html`<div class="karsila sakin"><div><p class="buyuk">Bu içerik artık burada değil</p><p>Geri çekilmiş ya da silinmiş olabilir.</p><a class="dugme ana iri" href="${ilk ? git(s, "karar", ilk.ay) : git(s, "simdi")}">${ilk ? `${ayAdi(ilk.ay)} paketine dön` : "Ana sayfaya dön"}</a></div></div>`;
  if (!p || p.hal !== "onay") {
    const h = p && paketHali(p, { bugun: s.bugun });
    return html`<div class="karsila sakin"><div>${s.gonderildi && s.gonderildi === p?.ay ? html`<svg class="tamam" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32"/><path d="M20 33l8.5 8.5L45 24" pathLength="1"/></svg>` : ""}<p class="buyuk">${s.gonderildi && s.gonderildi === p?.ay ? p.hal === "revizyon" ? "Paket bize ulaştı. Teşekkürler." : `${ayAdi(p.ay)} yayın için onaylandı. Teşekkürler.` : p ? `${ayAdi(p.ay)}: ${h.ad}` : "Sizi bekleyen paket yok"}</p><p>${p?.hal === "revizyon" ? `Notlarınızın hepsini birlikte çalışıyoruz. ${p.d?.son && !p.d.gecikti ? `Paket ${gunAdi(p.d.son)} günü yeniden onayınıza gelecek.` : "Bitince paket yeniden onayınıza gelecek."}` : p?.siradaki ? `İlk yayın ${gunAdi(p.siradaki)}. Yayın takvimine göre paylaşılacak.` : p ? "Bütün içerikler onaylı. Yayın takvimine göre paylaşılacak." : ""}</p><a class="dugme ana iri" href="${git(s, "simdi")}">Ana sayfaya dön</a>${p ? html`<p><button class="yazi" data-is="takvimLinki">Takvimime ekle</button></p>` : ""}</div></div>`;
  }
  return paketOzeti(s, p);
}
function paketOzeti(s, p) {
  const L = paketIci(s, p.ay), kalan = bakilmayan(s, p.ay), D = L.filter((i) => isareti(i)?.tur === "revizyon"), O = L.filter((i) => isareti(i)?.tur === "onay"), hak = s.marka.revizyonHakki, izle2 = s.ben.rol === "izle" || s.ekip;
  const grup = (ad2, l, deger) => l.length ? html`<section><h2>${ad2} <small>${l.length}</small></h2>${l.map((i) => icerikSatiri(s, i, deger, "karar", notOzeti(s, i)))}</section>` : "";
  const yayina = !kalan.length && !D.length, soz2 = yayina ? `${L.length} içerik bu hâliyle yayına girecek.` : hak && p.kullanilan >= hak ? `Bu ay için ${hak} revizyon paketi kullanıldı. Notlarınız yine iletilir; nasıl ilerleyeceğimizi birlikte konuşuruz.` : `Bütün değişiklikleri tek seferde çalışacağız. Bu, ${hak > 1 ? `${hak} revizyon hakkınızdan ${["birincisi", "ikincisi", "üçüncüsü"][p.kullanilan] || "sonuncusu"}` : `bu ayın ${p.kullanilan + 1}. revizyonu`}.`;
  return html`<div class="paket"><header>${geri(s)}<h1>${ayAdi(p.ay)} paketi</h1><p>${kalan.length ? kalan.length === L.length ? `${L.length} içerik. Her birini onaylayın ya da değişiklik notu bırakın; hepsi bitince paketi bir kez gönderirsiniz.${p.d?.son && !p.d.gecikti ? ` Son gün ${gunAdi(p.d.son)}.` : ""}` : `${L.length} içeriğin ${L.length - kalan.length} tanesine baktınız. ${p.son ? `En son ${p.son.kim} baktı, ${saat(p.son.zaman)}. ` : ""}Siz ya da ekibinizden biri buradan devam edebilir.` : yayina ? "Hepsini onayladınız, değişiklik isteğiniz yok. Yayına girecek içerikler aşağıda; ayı tek seferde onaylayın." : "Hepsine baktınız. Göndermeden önce değişiklik isteklerinizi son bir kez gözden geçirin."}</p></header>
    ${grup("Bakmadıklarınız", kalan, "Bak")}${grup("Değişiklik istedikleriniz", D, "Değiştir")}${O.length ? html`<section><h2>Onayladıklarınız <small>${O.length}</small></h2><p class="soluk onayli-soz">Bu hâliyle yayına girecek.${s.marka.muhatap ? html` Bir şey değişecekse: ${muhatap(s.marka)}` : ""}</p><div class="levhalar onayli-dizi">${O.map((i) => levha(s, i, "karar", html`<span>${i.tarih ? `${kisaTarih(i.tarih)}${i.saat ? " " + i.saat : ""}` : "tarih yok"}</span><span class="onay-im">✓ ${isareti(i).adina || isareti(i).kim || "Onaylandı"}</span>`))}</div></section>` : ""}
    ${izle2 ? "" : html`<footer class="karar-bar">${kalan.length ? html`<a class="dugme ana" href="${git(s, "karar", kalan[0].id)}">${kalan.length === L.length ? "İncelemeye başla" : `Kalan ${kalan.length} içeriğe bak`}</a>` : html`<p>${soz2}</p><button class="dugme ana" data-is="paketGonder" data-ay="${p.ay}">${yayina ? "Ayı yayın için onayla" : "Paketi gönder"}</button>`}</footer>`}</div>`;
}
var OLAY = { yapildi: "değişikliği yapıldı saydı", duzeltme: "küçük bir yazım düzeltmesi yaptı", geriAl: "kararını geri aldı", gonderim: "onaya gönderdi", surum: "yeni sürüm ekledi", durum: "durumu değiştirdi", yenidenOnay: "yeniden onaya aldı", cozuldu: "notu yanıtlandı saydı", onay: "onayladı", revizyon: "revizyon istedi", yorum: "" };
var isaretler = (olay, v) => olay.filter((o) => o.nokta && o.surum === v).map((o, k) => ({ ...o, no: k + 1 }));
function detay(s, i, sira) {
  const v = surumler(s, i), secili = Math.min(s.surum || v.son, v.son), liste = v.al(secili), n = sira ? sira.findIndex((x) => x.id === i.id) : -1;
  const kilit = !s.ekip && s.ben.rol !== "izle" && kilitli(i), kararli = s.ben.rol !== "izle" && i.durum === "onayda" && !kilit, isr = isareti(i), eski = secili < v.son;
  const olay = s.olaylar.filter((o) => o.icerik === i.id).sort((a, b) => a.zaman.localeCompare(b.zaman));
  const M = s.ekip && s.duzen !== false, isaret = isaretler(olay, secili), revIste = !s.ekip && kararli && !eski && isr?.tur !== "revizyon" && acikIsaret(s, i, v.son).length, notlu = !s.ekip && kararli && (acikIsaret(s, i, v.son).length || notlari(i).length), iste = notlu && isr?.tur !== "revizyon";
  const istenen = i.durum !== "yayinda" ? olay.filter((o) => o.tur === "revizyon" && o.metin && (o.surum < v.son || i.durum === "onayda" && o.zaman < i.gonderim)).pop() : null, yanit = istenen && olay.filter((o) => o.rol === "ekip" && o.tur === "yorum" && !o.ic && o.zaman > istenen.zaman).pop();
  let no2 = 0;
  const benimNot = !s.ekip && notlari(i).find((n2) => n2.benim)?.metin || "";
  return html`<div class="iki detay ${M ? "ekipli" : ""}"><aside class="sayfa panel">
      <header class="panel-ust"><div class="panel-ad"><h1>${i.baslik}</h1>${kararEt(s, i)}</div><p class="soluk">${TIP[i.tip]}</p>
      ${M ? html`<div class="ekip-eylem"><button class="dugme" data-is="icerikDuzenle" data-id="${i.id}">Düzenle</button>
        ${i.durum === "revizyon" ? html`<button class="dugme ana" data-is="teslimEkle" data-id="${i.id}" data-yeni="1">+ Yeni sürüm (v${v.son + 1})</button>` : ""}
        ${i.durum === "onayda" ? html`<button class="dugme" data-is="onayKaydet" data-id="${i.id}">Kararı kaydet</button><button class="dugme" data-is="durum" data-id="${i.id}" data-v="taslak">Geri çek</button>` : ""}
        ${i.durum === "onayli" ? html`<button class="dugme ana" data-is="yayinla" data-id="${i.id}">Yayımlandı</button>` : ""}
        ${i.durum === "yayinda" ? html`<button class="dugme" data-is="durum" data-id="${i.id}" data-v="onayda">Yeniden onaya al</button>` : ""}</div>${i.durum === "taslak" || i.durum === "revizyon" ? html`<p class="soluk paket-notu">${i.durum === "revizyon" ? "Yeni sürüm müşteriye revizyon paketiyle birlikte gider." : "Müşteriye ayın paketiyle birlikte gider."} <a href="${git(s, "icerik", i.ay)}">${ayAdi(i.ay)} paketi</a></p>` : isr ? html`<p class="soluk paket-notu">${isr.adina || isr.kim} ${isr.tur === "onay" ? "onay işaretledi" : "değişiklik istedi"}. Paket gönderilince kesinleşir.</p>` : ""}` : ""}</header>
      ${istenen ? html`<div class="istenen"><p><b>${s.ekip ? "İstenen" : "İstediğiniz"}</b>${istenen.metin}</p>${yanit ? html`<p><b>${s.ekip ? "Yanıtımız" : "Yaptığımız"}</b>${yanit.metin}</p>` : ""}${istenen.surum >= v.son ? "" : secili === v.son ? html`<button class="yazi" data-is="surum" data-v="${istenen.surum}">Önceki hâlini göster (v${istenen.surum})</button>` : html`<button class="yazi" data-is="surum" data-v="${v.son}">Yeni hâline dön (v${v.son})</button>`}</div>` : ""}
      ${bolum(++no2, "Metin", html`<div class="metin">${i.metin ? html`<p>${i.metin}</p><button class="yazi" data-is="kopyalaMetin" data-k="metin">Metni kopyala</button>` : html`<p class="soluk">Metin henüz eklenmedi.</p>`}
        ${i.metin2 ? html`<h3>İngilizce</h3><p lang="en">${i.metin2}</p><button class="yazi" data-is="kopyalaMetin" data-k="metin2">İngilizce metni kopyala</button>` : ""}
        ${i.kredi ? html`<h3>Krediler</h3><p>${i.kredi}</p>` : ""}</div>`)}
      ${bolum(++no2, "Yayın", html`<dl class="bilgi"><div><dt>Tarih</dt><dd>${i.tarih ? `${tarih(i.tarih)}${i.saat ? ", " + i.saat : ""}` : "Belli değil"}</dd></div>
        ${(i.platform || []).length ? html`<div><dt>Hesaplar</dt><dd>${i.platform.join(", ")}</dd></div>` : ""}
        ${s.ekip && i.sorumlu ? html`<div><dt>Sorumlu</dt><dd>${i.sorumlu}</dd></div>` : ""}
        ${i.yayinUrl ? html`<div><dt>Yayında</dt><dd><a href="${i.yayinUrl}" target="_blank" rel="noopener">Gönderiyi aç</a></dd></div>` : ""}</dl>`)}
      ${s.ekip && i.icNot ? bolum(++no2, "İç not", html`<p class="oku">${i.icNot}</p>`, "müşteri görmez") : ""}
      ${olay.length || s.ekip || kararli || notlari(i).length ? bolum(++no2, "Notlar ve kararlar", html`${s.ekip && !["revizyon", "onayda"].includes(i.durum) && yanitBekleyen(s.olaylar).some((o) => o.icerik === i.id) ? html`<p class="bekler">Müşterinin notu yanıt bekliyor. <button class="yazi" data-is="cozuldu" data-id="${i.id}">Yanıtlandı say</button></p>` : ""}<div class="akis">${olay.map((o) => html`<div data-olay="${o.id}" class="olay ${o.tur} ${o.ic ? "ic" : ""}"><p><b>${o.adina || o.kim}</b> ${o.tur === "tarih" ? `yayın tarihini ${o.metin.split(">").map((x) => tarih(x) || "belirsiz").join(" → ")} yaptı` : o.tur === "durum" && o.metin === "onayda" ? "yeniden onaya aldı" : o.tur === "durum" ? `durumu “${DURUM[o.metin] || o.metin}” yaptı` : OLAY[o.tur]}${o.surum && (o.tur === "onay" || o.tur === "revizyon") ? ` · v${o.surum}` : ""}${o.adina ? html`<small> (${o.kim} kaydetti)</small>` : ""}${o.ic && o.tur === "yorum" ? html`<small> iç not</small>` : ""}<time>${saat(o.zaman)}</time></p>${o.metin && !["durum", "surum", "tarih"].includes(o.tur) ? html`<p class="soz">${o.nokta ? html`<button class="nokta-no" data-is="noktaGit" data-o="${o.id}" data-v="${o.surum}" aria-label="İşareti görselde göster">${isaretler(olay, o.surum).find((x) => x.id === o.id).no}</button> ` : ""}${o.metin}</p>` : ""}${!s.ekip && kararli && o.nokta && o.rol === "musteri" && o.zaman > (i.karar || "") ? html`<button class="yazi" data-is="isaretSil" data-id="${i.id}" data-not="${o.id}">İşareti kaldır</button>` : ""}</div>`)}
        ${s.ekip || kararli ? html`${notlari(i).filter((n2) => !n2.benim).map((n2) => html`<div class="olay taslak-not"><p><b>${n2.kim}</b> not yazdı${kararli && !s.ekip ? html` <button class="yazi" data-is="notSil" data-id="${i.id}" data-not="${n2.id}">Notu kaldır</button>` : ""}<time>${saat(n2.zaman)}</time></p><p class="soz">${n2.metin}</p></div>`)}<form data-form="yorum" data-id="${i.id}"><label class="${s.ekip ? "gizli" : ""}" for="yorum">${s.ekip ? "Not yazın" : "Notunuz"}</label><textarea id="yorum" name="metin" rows="${s.ekip ? 2 : 3}" data-ilk="${benimNot}" placeholder="${s.ekip ? "Not yazın" : "Yazdıkça kaydedilir"}">${bellek.getItem("hub.not." + i.id) ?? benimNot}</textarea>${s.ekip ? "" : html`<small class="soluk" role="status" data-not-durum>${benimNot ? "Kaydedildi. Ekibinizden linki olan herkes görür." : ""}</small>`}${s.ekip ? html`<div><label class="kutu"><input type="checkbox" name="ic"> Müşteri görmesin</label><span class="bosluk"></span><button class="dugme">Gönder</button></div>` : ""}</form>` : ""}</div>`, olay.length || "") : ""}
      ${!s.ekip && kararli ? html`<div class="karar-bar">${eski ? html`<p>Eski sürüme bakıyorsunuz.</p><button class="dugme ana" data-is="surum" data-v="${v.son}">v${v.son} sürümüne geç</button>` : html`<button class="dugme ${iste ? "ana" : ""}" data-is="revizyon" data-id="${i.id}" aria-pressed="${String(isr?.tur === "revizyon")}">${isr?.tur === "revizyon" ? "✓ Değişiklik istediniz" : `Değişiklik iste${revIste ? ` (${revIste} işaret)` : ""}`}</button><button class="dugme ${notlu || isr ? "" : "ana"}" data-is="onayla" data-id="${i.id}" aria-disabled="${String(!!notlu)}" aria-pressed="${String(isr?.tur === "onay")}">${isr?.tur === "onay" ? "✓ Onayladınız" : "Onayla"}</button>`}</div>` : kilit ? html`<div class="karar-bar"><p class="onay-im">✓ Onaylandı, yayına girecek</p>${((k) => html`<a class="dugme" href="${git(s, "karar", k ? k.id : i.ay)}">${k ? "Sıradakine bak" : "Pakete dön"}</a>`)(bakilmayan(s, i.ay)[0])}</div>` : !s.ekip && i.durum === "revizyon" ? html`<p class="paket-notu soluk">Bu içerik revizyonda. Ayın bütün değişiklikleri birlikte tamamlanıp tek paket olarak onayınıza gelecek.</p>` : ""}
    </aside>
    <section class="kuyu detay-sol" aria-label="Önizleme">
      <div class="detay-bar">${(([ad2, ...y]) => html`<a class="dugme" href="${["markalar", "toplanti"].includes(y[0]) ? "#" + y[0] : git(s, ...y)}" aria-label="${ad2}, geri dön">←<span class="geri-ad"> ${ad2}</span></a>`)(sira ? [`${ayAdi(i.ay)} paketi`, "karar", i.ay] : GELDI[s.geldi?.[0]] ? [GELDI[s.geldi[0]], ...s.geldi] : [ayAdi(i.ay), "icerik", i.ay])}
        ${v.son > 1 ? html`<span class="parcali">${Array.from({ length: v.son }, (_, k) => html`<button data-is="surum" data-v="${k + 1}" aria-pressed="${String(k + 1 === secili)}">v${k + 1}</button>`)}</span>` : ""}
        ${v.son ? html`<span class="parcali gorunumler"><button data-is="gorunum" data-v="dosya" aria-pressed="${String(s.gorunum !== "telefon")}">Dosya</button><button data-is="gorunum" data-v="telefon" aria-pressed="${String(s.gorunum === "telefon")}">Akışta</button></span>` : ""}
        <span class="bosluk"></span>${n >= 0 && sira.length > 1 ? html`<span class="soluk">İçerik ${n + 1} / ${sira.length}</span><a class="dugme simge" aria-label="Önceki içerik" href="${git(s, "karar", sira[(n - 1 + sira.length) % sira.length].id)}">←</a><a class="dugme simge" aria-label="Sonraki içerik" href="${git(s, "karar", sira[(n + 1) % sira.length].id)}">→</a>` : ""}</div>
      ${n >= 0 && sira.length > 1 ? html`<div class="sira-cizgi" aria-hidden="true">${((B) => sira.map((x, k) => html`<i class="${k === n ? "simdi" : B.includes(x) ? "" : "bitti"}"></i>`))(bakilmayan(s, i.ay))}</div>` : ""}
      <p class="detay-ad"><b>${i.baslik}</b><span>${[i.tarih && kisaTarih(i.tarih), TIP[i.tip]].filter(Boolean).join(" · ")}</span></p>
      ${M && !v.son ? html`<div class="kare kart"><p>Bu içeriğin görseli henüz eklenmedi.</p><button class="dugme ana" data-is="teslimEkle" data-id="${i.id}">+ Dosya linki</button></div>` : s.gorunum === "telefon" ? telefonda(i, liste, s.marka) : sahne(liste, i.tip, isaret, s.ben.rol !== "izle" && !eski && (kararli || s.ekip && ["onayli", "revizyon"].includes(i.durum)))}
      ${M && v.son ? html`<div class="ekip-dosya"><button class="dugme" data-is="teslimEkle" data-id="${i.id}">+ Dosya linki</button>${i.durum !== "revizyon" ? html`<button class="dugme" data-is="teslimEkle" data-id="${i.id}" data-yeni="1">+ Yeni sürüm (v${v.son + 1})</button>` : ""}
        ${liste.map((t, k) => html`<button class="yazi" data-is="teslimDuzenle" data-id="${t.id}">${k + 1}. dosya${t.kirik ? " · müşteride açılmadı" : t.erisim === "kapali" ? " · paylaşıma kapalı" : ""}</button>`)}<button class="yazi" data-is="denetleHepsi" data-id="${i.id}">Erişimi denetle</button></div>` : ""}
    </section></div>`;
}
var GELDI = { simdi: "Ana sayfa", takvim: "Takvim", raporlar: "Rapor", markalar: "Bütün markalar", toplanti: "Aylık toplantı" };
function icerik(s) {
  const ay = s.ay, l = sirala(s.icerikler.filter((i) => i.ay === ay)), d = s.donemler.find((x) => x.ay === ay) || {};
  const pk = paketGunu(s, ay), ph = pk && paketHali(pk, { ekip: s.ekip, izle: s.ben.rol === "izle", bugun: s.bugun });
  const hedef = +s.marka.aylikSayi || Object.values(s.marka.aylikHedef || {}).reduce((a, n) => a + (+n || 0), 0);
  const izgara = s.kip === "izgara", tablo = s.ekip && s.kip === "tablo";
  const arac = html`<div class="araclar">${aySec(s, icerikAylari(s))}<span class="parcali"><button data-is="kip" data-v="liste" aria-pressed="${String(!izgara && !tablo)}">Görseller</button><button data-is="kip" data-v="izgara" aria-pressed="${String(izgara)}">Profil ızgarası</button>${s.ekip ? html`<button data-is="kip" data-v="tablo" aria-pressed="${String(tablo)}">Tablo</button>` : ""}</span></div>
    ${s.ekip ? html`<div class="araclar"><button class="dugme" data-is="icerikEkle">+ İçerik</button>${menu("Diğer", html`${s.demo ? "" : html`<button data-is="planAl">Drive’dan planı al</button>`}<button data-is="toplu">Toplu ekle</button>${l.some((i) => i.durum !== "yayinda") ? html`<button data-is="diz">Yayınları diz</button>` : ""}`)}</div>` : ""}`;
  const say2 = s.ekip && l.length ? [[l.length, hedef]] : [];
  const paketCubugu = pk ? html`<div class="ay-paket ${ph.gec ? "gec" : ""}">${halRozeti(ph)}${sozu(ph.soz + (s.ekip && d.kontrol && pk.hal !== "hazirlik" ? ` · kontrol eden ${d.kontrol.kim}` : ""))}<span class="bosluk"></span>${paketEylemi(s, pk, true)}${adimlar(pk, ph.oran)}</div>` : "";
  const notlu = s.ekip ? yanitBekleyen(s.olaylar).filter((o) => l.some((i) => i.id === o.icerik && !["revizyon", "onayda"].includes(i.durum))) : [], rev = s.ekip ? l.filter((i) => i.durum === "revizyon") : [], sonNot = (i) => s.olaylar.filter((o) => o.icerik === i.id && o.tur === "revizyon").sort((a, c) => a.zaman.localeCompare(c.zaman)).pop()?.metin;
  const kirikler = acilmayanlar(s.teslimler), acilmaz = s.ekip ? l.filter((i) => kirikler.has(i.id)) : [];
  const calisma = s.ekip ? html`${rev.length ? kume("Revizyon listesi", html`<div class="ay-liste">${rev.map((i) => html`<div class="yapilacak">${icerikSatiri(s, i, revizyonHazir(i) ? html`<b>Hazır</b>` : "", "icerik", sonNot(i))}${revizyonHazir(i) ? "" : html`<button class="dugme" data-is="yapildi" data-id="${i.id}">Yapıldı</button>`}</div>`)}</div>`) : ""}${notlu.length ? kume("Onayla gelen notlar", html`<div class="ay-liste">${notlu.map((o) => icerikSatiri(s, l.find((i) => i.id === o.icerik), "Yanıtla", "icerik", o.metin))}</div>`) : ""}${acilmaz.length ? kume("Müşteride açılmayan dosyalar", html`<div class="ay-liste">${acilmaz.map((i) => icerikSatiri(s, i, "Paylaşımı kontrol et"))}</div>`) : ""}` : "";
  const kapandi = pk?.d?.t && s.bugun > pk.d.t.kilit;
  const sayi2 = say2.map(([v, n]) => html`<span class="ay-say soluk" title="${Object.entries(TIP).map(([k, ad2]) => [ad2, l.filter((i) => i.tip === k).length]).filter((x) => x[1]).map((x) => x.join(" ")).join(", ")}">${n ? `${v}/${n}` : v} içerik</span>`);
  const ust = d.odak || s.ekip || say2.length ? html`<div class="ay-bilgi">${d.odak ? html`<div class="ay-notu"><h2>${s.ekip ? "Müşterinin notları" : "Notlarınız"}</h2><p class="oku">${d.odak}</p></div>` : ""}${s.ekip && d.yon ? html`<div class="ay-notu"><h2>Kreatif yön <small>müşteri görmez</small></h2><p class="oku">${d.yon}</p></div>` : ""}${s.ekip ? html`<div class="ay-sag"><button class="yazi" data-is="odak">${d.odak || d.yon || d.klasor ? "Notları düzenle" : "+ Ayın notları"}</button>${sayi2}</div>` : d.odak && s.marka.muhatap && !kapandi ? html`<p class="soluk">Eksik varsa: ${muhatap(s.marka)}</p>` : ""}</div>` : "";
  const yok = l.length || d.klasor ? "" : s.ekip ? bos(`${ayAdi(ay)} henüz boş.`, "", html`<div class="araclar">${s.demo ? html`<button class="dugme ana" data-is="toplu">Toplu ekle</button>` : html`<button class="dugme ana" data-is="planAl">Drive’dan planı al</button>`}${yakinAy(s, icerikAylari(s), "icerik")}</div>`) : bos(`${ayAdi(ay)} planı hazırlanıyor.`, "", yakinAy(s, icerikAylari(s), "icerik"));
  const hepsi = izgara ? sirala(s.icerikler.filter((i) => i.tip !== "story" && i.ay <= ay)).reverse() : [];
  const sag = tablo ? ayTablosu(s, l) : izgara ? html`<div class="izgara-sar"><div class="izgara-ust"><i>${s.marka.ad[0]}</i><div><b>${s.marka.hesap || s.marka.ad}</b></div></div>${hepsi.length ? html`<div class="izgara">${hepsi.slice(0, 60).map((i) => html`<a href="${git(s, "icerik", i.id)}" class="${i.durum === "yayinda" ? "" : "planli"}" aria-label="${i.baslik}, ${DURUM[i.durum]}">${kucuk(surumler(s, i).kapak)}<span>${i.tarih ? kisaTarih(i.tarih) : DURUM[i.durum]}</span></a>`)}</div>` : bos("Izgarada gösterilecek içerik yok.")}</div>` : html`${calisma}${l.length ? rev.length || notlu.length || acilmaz.length ? kume("Bütün içerikler", levhalar(s, l)) : levhalar(s, l) : ""}${d.klasor ? kume("Plan klasörü", sahne([planKlasoru(d)], "")) : ""}`;
  return html`<div class="tek"><header class="tek-ust"><div class="ust-ad">${geri(s)}<h1>İçerik</h1></div>${arac}</header>${paketCubugu}${ust}<section class="kuyu" aria-label="Ayın içerikleri">${yok || sag}</section></div>`;
}
var KAYITSIZ = html`Kaydedilmedi. <button class="yazi" data-is="hucreDene">Tekrar dene</button>`;
var kayitsiz = (c) => c === void 0 ? KAYITSIZ : html`Başkası bunu “${String(c || "boş").slice(0, 80)}” yaptı. <button class="yazi" data-is="hucreDene">Benimkini yaz</button> <button class="yazi" data-is="hucreBirak">Onunkini al</button>`;
var sorumlusuz = (s) => s.icerikler.filter((i) => i.ay === s.ay && !i.sorumlu && !s.hucre?.[i.id]?.sorumlu);
var ayTablosu = (s, l) => l.length ? html`<p class="levha-ad ay-ust"><span>Kendiliğinden kaydedilir</span><button class="dugme" data-is="sorumluAta" ${sorumlusuz(s).length ? "" : ham("hidden")}>Boş olanların sorumlusu</button></p><datalist id="ekip-adlari">${ekipAdlari(s).map((x) => html`<option value="${x}">`)}</datalist><div class="ay-tablo">${l.map((i) => {
  const y = s.hucre?.[i.id] || {}, g = (k) => s.gorulen?.[i.id]?.[k] ?? i[k] ?? "", h = (k, tip, ad2, ek = "") => html`<input type="${tip}" ${ek} data-hucre="${k}" data-gorulen="${g(k)}" value="${y[k] ?? i[k] ?? ""}" aria-label="${ad2}: ${i.baslik}">`;
  return html`<div class="ay-satir" data-id="${i.id}"><a href="${git(s, "icerik", i.id)}" aria-label="${i.baslik} içeriğini aç">${kucuk(surumler(s, i).kapak)}</a><div class="ay-kunye">${h("baslik", "text", "Başlık")}<div>${h("tarih", "date", "Yayın tarihi")}${h("saat", "time", "Saat")}<select data-hucre="tip" data-gorulen="${g("tip")}" aria-label="Tür: ${i.baslik}">${Object.entries(TIP).map(([k, ad2]) => html`<option value="${k}" ${k === (y.tip ?? i.tip) ? ham("selected") : ""}>${ad2}</option>`)}</select></div><div class="ay-durum">${durumEt(i.durum)}${h("sorumlu", "text", "Sorumlu", ham('list="ekip-adlari" placeholder="Sorumlu" autocomplete="off"'))}<small role="status" class="${Object.keys(y).length ? "uyari" : ""}">${Object.keys(y).length ? kayitsiz(Object.values(s.cakis?.[i.id] || {})[0]) : ""}</small></div></div><textarea data-hucre="metin" data-gorulen="${g("metin")}" rows="4" placeholder="Metin" aria-label="Metin: ${i.baslik}">${y.metin ?? i.metin ?? ""}</textarea>${i.durum === "revizyon" ? ((n) => n ? html`<p class="alinti ay-istek">${n}</p>` : "")(s.olaylar.filter((o) => o.icerik === i.id && o.tur === "revizyon").sort((a, c) => a.zaman.localeCompare(c.zaman)).pop()?.metin) : ""}<details class="ay-ek" ${i.metin2 || i.kredi ? ham("open") : ""}><summary>İngilizce ve krediler</summary>${[["metin2", "İngilizce metin"], ["kredi", "Krediler ve etiketler"]].map(([k, ad2]) => html`<textarea data-hucre="${k}" data-gorulen="${g(k)}" rows="2" placeholder="${ad2}" aria-label="${ad2}: ${i.baslik}">${y[k] ?? i[k] ?? ""}</textarea>`)}</details></div>`;
})}</div>` : html`<p class="kuyu-bos">Bu ay boş. “Toplu ekle” ile başlayın.</p>`;
var icerikAylari = (s) => [.../* @__PURE__ */ new Set([...s.icerikler.map((i) => i.ay), ...s.donemler.filter((d) => d.klasor || d.odak).map((d) => d.ay), ...gundem(s, s.bugun).map((p) => p.ay)])].filter(Boolean).sort();
var takvimAylari = (s) => [...new Set([...s.icerikler, ...s.etkinlikler, ...sonGunler(s)].flatMap((x) => [x.tarih, x.bitis]).filter(Boolean).map((t) => t.slice(0, 7)))].sort();
var aySec = (s, dolu) => {
  const b = s.bugun.slice(0, 7), A = [...dolu, b].sort(), son = (n) => !s.ekip && (n < 0 ? s.ay <= A[0] : s.ay >= A.at(-1)), ok = (n, ad2, im) => html`<button class="simge" data-is="ay" data-n="${n}" aria-label="${ad2}" ${son(n) ? ham("disabled") : ""}>${im}</button>`;
  return html`<span class="ay-sec">${ok(-1, "Önceki ay", "←")}<b>${ayAdi(s.ay)}</b>${ok(1, "Sonraki ay", "→")}</span>`;
};
var yakinAy = (s, dolu, ekran) => {
  const n = (a) => +a.slice(0, 4) * 12 + +a.slice(5), y = dolu.filter((a) => a !== s.ay).sort((a, c) => Math.abs(n(a) - n(s.ay)) - Math.abs(n(c) - n(s.ay)))[0];
  return y ? html`<a class="dugme" href="${git(s, ekran, y)}">${ayAdi(y)} ${ekran === "takvim" ? "takvimini" : "planını"} aç</a>` : "";
};
function sonGunler(s) {
  const L = [], e = s.ekip, k = (tarih2, ad2, git_, siz) => tarih2 && L.push({ tarih: tarih2, ad: ad2, git: git_, siz });
  for (const p of gundem(s, s.bugun)) {
    const g = p.d, t = g.t, a = AYLAR[+p.ay.slice(5) - 1], y = git(s, "icerik", p.ay);
    if (p.hal === "onay") k(g.son, `${a}: ${e ? "müşteri dönüşü" : "onay için son gün"}`, e ? y : git(s, "karar", p.ay), !e);
    else if (p.hal === "revizyon") k(g.son, `${a} revizyonu ${e ? "gidiyor" : "geliyor"}`, y, e);
    else if (p.hal === "hazirlik" && t) {
      if (e) {
        k(t.iste, `${a} notlarını iste`, y);
        k(t.ic, `${a} iç bitiş`, y);
      }
      k(t.kilit, `${a} notları ${e ? "kapanıyor" : "için son gün"}`, y);
      k(t.teslim, `${a} ${e ? "teslimi" : "paketi geliyor"}`, y);
    }
  }
  for (const b of s.bulusmalar) k(b.tarih, `${BULUSMA_ADI[b.tur]}: ${b.ad}`, b.tur === "cekim" ? "" : git(s, "strateji")), b.tur === "cekim" && b.tarih && (L.at(-1).cekim = b.id);
  return L;
}
function takvim(s) {
  const ay = s.ay, ilk = ay + "-01", gun2 = new Date(Date.UTC(+ay.slice(0, 4), +ay.slice(5), 0)).getUTCDate(), on = haftaGunu(ilk);
  const T = (n) => ay + "-" + String(n).padStart(2, "0"), E = s.etkinlikler, belirsiz = E.filter((e) => !e.tarih);
  const gunluk = (t) => ({ i: sirala(s.icerikler.filter((x) => x.tarih === t)), e: E.filter((x) => x.tarih && x.tarih <= t && (x.bitis || x.tarih) >= t) });
  const etk = (e, t) => html`<button class="etk ${e.tarih < t && t.slice(8) !== "01" ? "surer" : ""}" data-is="${s.ekip ? "etkinlikDuzenle" : "etkinlik"}" data-id="${e.id}">${e.ad}${e.bitis && e.bitis !== e.tarih ? html`<span class="etk-son">, ${kisaTarih(e.bitis)} gününe kadar</span>` : ""}</button>`;
  const ic = (i) => html`<a class="ic ${!s.ekip && isareti(i) ? "bakildi" : i.durum} ${!s.ekip && i.durum === "revizyon" ? "belirsiz" : ""}" draggable="${String(s.ekip && i.durum !== "yayinda")}" data-tasi="${i.id}" href="${git(s, "icerik", i.id)}">${kucuk(surumler(s, i).kapak)}<span>${i.saat ? i.saat + " " : ""}${i.baslik}</span>${kararEt(s, i)}</a>`;
  const SG = sonGunler(s), G = Array.from({ length: gun2 }, (_, k) => ({ n: k + 1, t: T(k + 1), ...gunluk(T(k + 1)), son: SG.filter((x) => x.tarih === T(k + 1)) }));
  const gecen = ay === s.bugun.slice(0, 7) ? G.filter((g) => g.t < s.bugun && (g.i.length || g.e.length || g.son.length)).length : 0;
  return sayfa("Takvim", html`${aySec(s, takvimAylari(s))}${s.ekip ? html`<button class="dugme" data-is="bulusma" data-tur="cekim">+ Çekim</button><button class="dugme" data-is="etkinlikEkle">+ Etkinlik</button>` : ""}<button class="dugme" data-is="takvimLinki">Takvimime ekle</button>`, html`<div class="takvim ${gecen && !s.gecmis ? "kisa" : ""}">${gecen && !s.gecmis ? html`<button class="dugme gecen" data-is="gecmis">Geçen günler (${gecen})</button>` : ""}<div class="gun-ad">${GUNLER.map((g) => html`<span>${g}</span>`)}</div><div class="gunler">${Array.from({ length: on }, () => html`<div class="gun dis"></div>`)}${G.map((g) => html`<div class="gun ${g.t === s.bugun ? "bugun" : g.t < s.bugun ? "gecmis" : ""} ${g.i.length || g.e.length || g.son.length ? "" : "bosgun"}" data-gun="${g.t}">${s.ekip ? html`<button class="gun-no" data-is="icerikEkle" data-tarih="${g.t}" aria-label="${tarih(g.t)} gününe içerik ekle">${g.n}<em>${GUNLER[haftaGunu(g.t)]}</em><i>+</i></button>` : html`<b>${g.n}<em>${GUNLER[haftaGunu(g.t)]}</em></b>`}${g.son.map((x) => x.cekim ? html`<button class="son-gun" data-is="${s.ekip ? "bulusma" : "cekim"}" data-id="${x.cekim}">${x.ad}</button>` : html`<a class="son-gun ${x.siz ? "siz" : ""}" href="${x.git}">${x.ad}</a>`)}${g.e.map((e) => etk(e, g.t))}${g.i.map(ic)}</div>`)}</div>
      ${G.every((g) => !g.i.length && !g.e.length && !g.son.length) ? html`<p class="soluk bos-ay">Bu ay için planlanmış bir şey yok. ${yakinAy(s, takvimAylari(s), "takvim")}</p>` : ""}</div>
      ${belirsiz.length ? bolum(1, "Tarihi kesinleşmeyenler", html`${belirsiz.map((e) => html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>${e.ad}</b><small>${e.yer || ""}</small></span></span><span class="deger">${e.belirsiz}${s.ekip ? html` <button class="yazi" data-is="etkinlikDuzenle" data-id="${e.id}">Düzenle</button>` : ""}</span></div>`)}`) : ""}`, "", geri(s));
}
var BULUSMA_ADI = { workshop: "Workshop", sunum: "Sunum", toplanti: "Toplantı", cekim: "Çekim" };
var stratejiYolu = (s) => [...s.bulusmalar.filter((b) => b.tur !== "cekim").map((b) => ({ id: b.id, url: b.url || null, baslik: b.ad, olusturma: b.tarih, tur: BULUSMA_ADI[b.tur], saat: b.saat, karar: b.karar, bulusma: true })), ...s.teslimler.filter((t) => !t.icerik && ["Strateji", "Sunum"].includes(t.bolum)).map((t) => ({ ...t, tur: t.bolum === "Sunum" ? "Sunum" : "Dosya" }))].sort((a, c) => String(c.olusturma).slice(0, 10).localeCompare(String(a.olusturma).slice(0, 10)));
function strateji(s) {
  const e = s.ekip, L = dosyaListesi(s, "strateji"), gecen = L.filter((b) => String(b.olusturma).slice(0, 10) <= s.bugun), sec = L.find((t) => t.id === s.dosya) || gecen.find((t) => t.url) || gecen[0] || L[0], B = [];
  const K = gecen.flatMap((b) => kararlari(b).map((k) => ({ k, b }))), satirla = (b) => html`<div class="satir yol-satir ${b === sec ? "secili" : ""}"><button class="ic" data-is="dosyaAc" data-id="${b.id}" ${b === sec ? "aria-current=true" : ""}><time>${kisaTarih(b.olusturma)}<small>${String(b.olusturma).slice(0, 4)}</small></time><span class="yazi-kol"><b>${b.baslik || baglantiCoz(b.url)?.ad}</b><small>${b.tur}${kararlari(b).length ? ` · ${kararlari(b).length} karar` : ""}${e && b.erisim === "kapali" ? " · paylaşıma kapalı" : ""}</small></span></button></div>`;
  const ileri = L.filter((b) => !gecen.includes(b)).reverse();
  if (K.length) B.push(bolum(0, "Geçerli kararlar", html`<ul class="kararlar">${kirp(K.map(({ k, b }) => html`<li>${k}<button class="yazi" data-is="dosyaAc" data-id="${b.id}">${kisaTarih(b.olusturma)}</button></li>`), 6)}</ul>`));
  if (ileri.length) B.push(bolum(0, "Sıradaki", ileri.map(satirla)));
  if (gecen.length) B.push(bolum(0, "Sunumlar ve buluşmalar", kirp(gecen.map(satirla), 8)));
  if (!L.length) B.push(bos(e ? "Strateji ayı burada başlar." : "Strateji hazırlanıyor.", e ? "Workshop, sunum ya da toplantıyı ekleyin. Sunum sayfada açılır, çıkan kararlar en üstte durur." : "Sunumlar ve aldığımız kararlar burada toplanacak."));
  const kr = sec ? kararlari(sec) : [], no2 = L.indexOf(sec);
  const sag = !sec ? html`<p class="kuyu-bos">Seçtiğiniz sunum burada açılır.</p>` : html`${kr.length ? html`<section class="karar-kart"><h2>${sec.tur}, ${gunAdi(String(sec.olusturma).slice(0, 10))}</h2><ul>${kr.map((k) => html`<li>${k}</li>`)}</ul></section>` : ""}${sec.url ? dosyaGorunumu(L, sec, false, e) : html`<div class="dosya-bar"><b>${sec.baslik}</b><span class="soluk">${sec.tur} · ${gunAdi(sec.olusturma)}${sec.saat ? ", " + sec.saat : ""}</span><span class="bosluk"></span>${e ? html`<button class="yazi" data-is="bulusma" data-id="${sec.id}">Düzenle</button>` : ""}${L.length > 1 ? html`<button class="simge" data-is="dosyaGit" data-yon="-1" aria-label="Önceki" ${no2 ? "" : ham("disabled")}>←</button><button class="simge" data-is="dosyaGit" data-yon="1" aria-label="Sonraki">→</button>` : ""}</div>${kr.length ? "" : html`<p class="kuyu-bos">${sec.olusturma > s.bugun ? "Bu buluşma henüz yapılmadı." : e ? "Karar ya da sunum linki eklenmedi." : "Sunumu yakında burada olacak."}</p>`}`}`;
  return iki(panel(s, "Strateji", "", e ? html`<div class="araclar"><button class="dugme ana" data-is="bulusma">+ Buluşma</button></div>` : "", B), sag, "acik");
}
var BOLUMLER = ["Sunum", "Strateji", "Marka varlıkları", "Çekim", "Teslim", "Diğer"];
var dosyaSatiri = (t, ekip, secili) => html`<div class="satir icerik-satir ${secili ? "secili" : ""}"><button class="ic" data-is="dosyaAc" data-id="${t.id}" ${secili ? "aria-current=true" : ""}>${kucuk(t)}<span class="yazi-kol"><b>${t.baslik || baglantiCoz(t.url)?.ad}</b><small>${t.aciklama || baglantiCoz(t.url)?.ad}${ekip && t.kirik ? " · müşteride açılmadı" : ekip && t.erisim === "kapali" ? " · paylaşıma kapalı" : ""}</small></span></button><span class="deger">${kisaTarih(t.olusturma)}</span></div>`;
var ARSIV = { cekim: ["Çekim", "Çekim Arşivi"], materyal: ["Marka varlıkları", "Materyal Arşivi"], sunum: ["Sunum", "Sunumlar"] };
var dosyaBolumu = (t) => BOLUMLER.includes(t.bolum) ? t.bolum : "Diğer";
var planKlasoru = (d) => ({ id: "klasor-" + d.ay, url: d.klasor, baslik: ayAdi(d.ay) + " planı" });
function dosyaListesi(s, ekran) {
  const D = s.teslimler.filter((t) => !t.icerik).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma));
  if (ekran === "strateji") return stratejiYolu(s);
  const ars = ekran === "dosyalar" && ARSIV[s.yol[1]];
  if (ars) return D.filter((t) => dosyaBolumu(t) === ars[0]);
  return [...BOLUMLER.filter((b) => !["Sunum", "Strateji"].includes(b)).flatMap((b) => D.filter((t) => dosyaBolumu(t) === b)), ...s.donemler.filter((d) => d.klasor).sort((a, b) => b.ay.localeCompare(a.ay)).map(planKlasoru)];
}
var dosyaGorunumu = (L, t, kapat, ekip) => {
  const n = L.findIndex((x) => x.id === t.id), ad2 = baglantiCoz(t.url)?.ad;
  return html`<div class="dosya-bar"><b>${t.baslik || ad2}</b><span class="soluk">${ad2}${t.olusturma ? " · " + kisaTarih(t.olusturma) : ""}</span><span class="bosluk"></span>${ekip && t.olusturma ? html`<button class="yazi" data-is="${t.bulusma ? "bulusma" : "teslimDuzenle"}" data-id="${t.id}">Düzenle</button>` : ""}${L.length > 1 ? html`<span class="soluk">${n + 1} / ${L.length}</span><button class="simge" data-is="dosyaGit" data-yon="-1" aria-label="Önceki dosya">←</button><button class="simge" data-is="dosyaGit" data-yon="1" aria-label="Sonraki dosya">→</button>` : ""}${kapat ? html`<button class="simge" data-kapat aria-label="Kapat">×</button>` : ""}</div><div class="klasor">${sahne([t], "")}</div>`;
};
function dosyalar(s) {
  const ars = ARSIV[s.yol[1]], L = dosyaListesi(s, "dosyalar"), D = L.filter((t) => t.olusturma), B = [], sec = L.find((t) => t.id === s.dosya) || [...D].sort((a, c) => String(c.olusturma).localeCompare(a.olusturma))[0] || L[0];
  let no2 = 0;
  for (const b of BOLUMLER) {
    const l = D.filter((t) => dosyaBolumu(t) === b);
    if (l.length) B.push(bolum(++no2, b, l.map((t) => dosyaSatiri(t, s.ekip, t === sec))));
  }
  const kl = L.filter((t) => !t.olusturma);
  if (kl.length) B.push(bolum(++no2, "Aylık plan klasörleri", kl.map((t) => dosyaSatiri(t, false, t === sec))));
  const sn = ars ? 0 : s.teslimler.filter((t) => !t.icerik && ["Sunum", "Strateji"].includes(t.bolum)).length;
  if (sn) B.push(html`<p class="dosya-yon"><a href="${git(s, "strateji")}">${sn} sunum Strateji’de</a></p>`);
  if (!B.length) B.push(bos(ars ? "Bu arşiv henüz boş." : "Henüz dosya yok.", s.ekip ? "Drive, Figma, YouTube, Vimeo ya da doğrudan dosya linki yapıştırın." : "Sunumlar, çekimler ve marka dosyaları burada toplanacak."));
  return iki(
    panel(s, ars ? ars[1] : "Dosyalar", "", s.ekip || ars ? html`<div class="araclar">${s.ekip ? html`<button class="dugme ana" data-is="dosyaEkle">+ Dosya linki</button>` : ""}${ars ? html`<a class="dugme" href="${git(s, "dosyalar")}">Bütün dosyalar</a>` : ""}</div>` : "", B),
    sec ? dosyaGorunumu(L, sec, false, s.ekip) : html`<p class="kuyu-bos">Seçtiğiniz dosya burada açılır.</p>`
  );
}
var ayi = (x) => ayAdi(x.ay).split(" ")[0];
var YAP = {
  yayin: (x) => x.gec ? "Yayımlandıysa işaretleyin" : "Bugün yayımlayın",
  revizyon: (x) => `${ayi(x)} revizyonunu tamamlayın`,
  not: () => "Müşterinin notunu yanıtlayın",
  paylasim: () => "Dosyanın paylaşımını açın",
  gonder: (x) => `${ayi(x)} paketini gönderin`,
  onay: (x) => `${ayi(x)} onayını hatırlatın`,
  eksik: (x) => x.eksik.length > 1 ? "Görseli ve metni ekleyin" : x.eksik[0] === "görsel yok" ? "Görseli ekleyin" : "Metni yazın"
};
var PAKETTE = /* @__PURE__ */ new Set(["revizyon", "onay", "gonder"]);
function isSatirlari(l, b, yol, adli) {
  const G = /* @__PURE__ */ new Map();
  for (const x of l) {
    x.gec = !!x.tarih && x.sira === 0 && x.tarih < b;
    const k = PAKETTE.has(x.ne) ? [x.m.id, x.ay, x.ne].join() : x.gec && !x.metin ? [x.m.id, x.sira, YAP[x.ne](x)].join() : x.id;
    G.has(k) ? G.get(k).push(x) : G.set(k, [x]);
  }
  return kirp([...G.values()].map((g) => {
    const x = g[0], n = g.length - 1, kim = adli && g.every((y) => y.sorumlu) ? [...new Set(g.map((y) => y.sorumlu))].join(", ") : "", bek = Math.max(...g.map((y) => y.bekler)), paketli = PAKETTE.has(x.ne);
    const ic = html`<span class="yazi-kol"><b>${YAP[x.ne](x)}</b><small>${paketli ? `${n + 1} içerik` : html`${x.baslik}${n ? ` ve ${n} içerik daha` : ""}`} · ${x.m.ad}${kim ? " · " + kim : ""}${x.ne === "onay" && bek ? ` · ${bek} gündür müşteride` : ""}${x.ne === "yayin" && !n ? x.gec ? ` · ${gunFarki(x.tarih, b)} gün gecikti` : x.saat ? ` · ${x.saat}` : "" : ""}</small>${x.metin && !paketli ? html`<span class="alinti">${x.kim}: ${x.metin}</span>` : ""}</span>`;
    const git3 = paketli ? yol(x.m, "icerik", x.ay) : n ? yol(x.m, "simdi") : yol(x.m, "icerik", x.id), gun2 = x.tarih && gunFarki(x.tarih, b);
    if (x.ne === "onay") return html`<div class="satir"><a class="ic" href="${git3}">${ic}</a><span class="deger"><button class="dugme" data-is="hatirlat" data-id="${x.m.id}" data-ay="${x.ay}">Hatırlat</button></span></div>`;
    const son = x.ne === "revizyon" && x.m.ozet.paketler.find((p) => p.ay === x.ay)?.d;
    if (son?.son) return satir({ git: git3, ic, deger: son.gecikti ? html`<b>${-son.kalan} gün gecikti</b>` : html`<b>${yakin(son.son, b)}</b><small>son gün</small>` });
    if (x.ne === "yayin" && !n) return html`<div class="satir"><a class="ic" href="${git3}">${ic}</a><span class="deger"><button class="dugme" data-is="yayimAc" data-m="${x.m.id}" data-id="${x.id}">${x.gec ? "İşaretle" : "Yayımla"}</button></span></div>`;
    return satir({ git: git3, ic, deger: !x.tarih ? "tarih yok" : x.gec ? html`<b>${gun2} gün gecikti</b>` : html`<b>${yakin(x.tarih, b)}</b><small>${gun2 ? kisaTarih(x.tarih) + " yayını" : x.saat || ""}</small>` });
  }), 8);
}
var gecikme = (m, bugun) => m.ozet.paketler.filter((p) => paketHali(p, { ekip: true, bugun }).gec).length;
var siraMarka = (s) => s.markalar.filter((m) => !m.arsiv).map((m, n) => [gecikme(m, s.bugun), n, m]).sort((a, c) => c[0] - a[0] || a[1] - c[1]).map((x) => x[2]);
function pano(s) {
  const M = siraMarka(s), A = s.markalar.filter((m) => m.arsiv), b = s.bugun, is = [], yol = (m, ...p) => "#" + [m.id, ...p].join(".");
  const topla = (k) => M.flatMap((m) => (m.ozet[k] || []).map((x) => ({ ...x, m })));
  for (const m of M) {
    const o = m.ozet;
    if (o.kirik) is.push({ o: 1, m, t: `${o.kirik} dosyayı müşteri açamıyor`, g: yol(m, "dosyalar") });
  }
  const topluca = (l, t, ek, o, ekran) => l.length && is.push({ o, t: `${l.length} markanın ${t}`, alt: html`${ek}${l.map((m, n) => html`${n ? ", " : ""}<a href="${yol(m, ekran)}">${m.ad}</a>`)}` });
  topluca(M.filter((m) => m.raporEksik), "geçen ay raporu yok", "", 4, "raporlar");
  topluca(M.filter((m) => m.raporTaslak), "raporu yayımlanmayı bekliyor", "", 4, "raporlar");
  topluca(M.filter((m) => !m.muhatap), "stüdyo muhatabı yazılmadı", "müşteri kime yazacağını göremiyor: ", 3, "simdi");
  const sustu = (p) => p.iz && gunFarki(gunu(p.iz.zaman), b) < 2;
  for (const m of M) for (const p of m.ozet.paketler) {
    if (p.tarihsiz) is.push({ o: 0, m, t: `${p.tarihsiz} onaylı içerik yayın günü bekliyor`, alt: ayi(p), g: yol(m, "icerik", p.ay) });
    const g = p.d;
    if (!g?.t && !["onay", "revizyon"].includes(p.hal)) {
      if (p.hal === "hazirlik" && p.toplam && p.ay <= b.slice(0, 7)) is.push({ o: 0, m, t: `${ayi(p)} içerikleri hâlâ taslak`, alt: `${p.toplam} içerik`, g: yol(m, "icerik", p.ay) });
      continue;
    }
    const a = ayi(p), y = yol(m, "icerik", p.ay);
    if (p.hal === "revizyon" && p.kullanilan > 2) is.push({ o: -1, m, t: `${a} paketi ${p.kullanilan}. turda`, alt: "iki tur aşıldı; ne istendiğini birlikte netleştirin", g: y });
    if (["onay", "revizyon"].includes(p.hal) && g.son && p.yayinIlk && p.yayinIlk <= g.son) is.push({ o: 1, m, t: p.yayinIlk < b ? `${kisaTarih(p.yayinIlk)} yayını kaçtı, günleri kaydırın` : `${kisaTarih(p.yayinIlk)} yayını yetişmeyebilir`, alt: `${a} ${p.hal === "onay" ? "dönüşünün" : "revizyonunun"} son günü ${kisaTarih(g.son)}`, g: y });
    if (g.adim === "not" && g.kalan <= 0) is.push({ o: 0, m, t: `${a} notlarını isteyin`, alt: `teslim ${kisaTarih(g.t.teslim)}`, g: y, is: "notIste", ay: p.ay, ad: "Not iste" });
    else if (g.adim === "kilit" && b >= g.t.hatirlat) !sustu(p) && is.push({ o: 0, m, t: `${a} notlarını hatırlatın`, alt: `${kisaTarih(g.t.kilit)} günü kapanıyor`, g: y, is: "notIste", ay: p.ay, ad: "Hatırlat" });
    else if (g.adim === "hazirlik" && g.t && b >= gunEkle(g.t.ic, -2)) is.push({ o: g.t.teslim < b ? -1 : 0, m, t: b > g.t.teslim ? `${a} teslimi ${-g.kalan} gün gecikti` : b > g.t.ic ? `${a} teslimi ${yakin(g.t.teslim, b)}` : `${a} iç bitiş ${yakin(g.t.ic, b)}`, alt: p.toplam ? `${p.toplam} içerik taslak` : "henüz içerik yok", g: y, gec: b > g.t.teslim });
  }
  const tg = toplantiGunu(b), hep = 60;
  if (M.length && gunFarki(b, tg) <= 3) is.push({ o: -3, t: `Aylık toplantı ${yakin(tg, b)}`, alt: "markalar sırayla; geçen ay, gelecek ayın yönü", git: "#toplanti", ad: "Aç" });
  for (const m of M) {
    const u = m.ozet.bulusma;
    if (u.son && !u.ileri && gunFarki(u.son, b) > hep) is.push({ o: 2, m, t: "Hizalama toplantısı zamanı", alt: `son buluşma ${kisaTarih(u.son)}`, g: yol(m, "strateji") });
  }
  const gunsuz = M.filter((m) => !m.teslimGunu);
  if (gunsuz.length) is.push({ o: -2, t: `${gunsuz.length} markanın teslim günü yazılmadı`, alt: "not isteme, iç bitiş ve dönüş tarihleri ondan çıkar", is: "teslimGunleri", ad: "Günleri yaz" });
  is.sort((a, c) => a.o - c.o);
  const benim = bellek.getItem("hub.isler") === "benim", isler = isSirala(topla("isler")), sahipsiz = isler.filter((x) => !x.sorumlu), gor = benim ? isler.filter((x) => sorumluMu(x.sorumlu, s.ben.ad)) : isler;
  let no2 = 0;
  const B = [];
  if (M.length) B.push(bolum(++no2, "Yapılacaklar", html`${gor.length ? isSatirlari(gor, b, yol, !benim) : html`<p class="soluk">${benim ? `Üzerinizde bekleyen iş yok. Sorumlusu “${s.ben.ad}” olan işler burada toplanır.` : "Bekleyen iş yok."}</p>`}
    ${benim && sahipsiz.length ? html`<details class="devami kalir"><summary>Sorumlusu olmayan ${sahipsiz.length} içerik</summary>${isSatirlari(sahipsiz, b, yol)}</details>` : ""}`, benim || !sahipsiz.length ? "" : `${sahipsiz.length} sorumlusuz`));
  if (is.length) B.push(bolum(++no2, "Ayın akışı", kirp(is.map((x) => html`<div class="satir">${x.g ? html`<a class="ic" href="${x.g}"><span class="yazi-kol"><b>${x.t}</b><small>${x.m.ad}${x.alt ? " · " + x.alt : ""}</small></span></a>` : html`<span class="ic"><span class="yazi-kol"><b>${x.t}</b><small>${x.alt}</small></span></span>`}<span class="deger">${x.git ? html`<a class="dugme" href="${x.git}">${x.ad}</a>` : x.is ? html`<button class="dugme" data-is="${x.is}" data-id="${x.m?.id || ""}" data-ay="${x.ay}">${x.ad}</button>` : x.gec ? html`<b>gecikti</b>` : ""}</span></div>`), 8)));
  if (A.length) B.push(bolum(++no2, "Arşiv", A.map((m) => satir({ ic: html`<b>${m.ad}</b>`, deger: html`<button class="dugme" data-is="arsivdenCikar" data-id="${m.id}">Arşivden çıkar</button>` }))));
  if (!M.length) B.push(bos("Buradan başlayın.", "Marka ekleyin, ayın içeriklerini liste olarak yapıştırın, onaya gönderin. Her gün yapılacaklar bu sütunda toplanır.", html`<button class="dugme ana" data-is="markaDuzenle" data-yeni="1">+ İlk markayı ekle</button>`));
  const sira = topla("siradakiler"), yedi = Array.from({ length: 7 }, (_, n) => gunEkle(b, n)), G = yedi.map((t) => sira.filter((x) => x.tarih === t).sort((a, c) => (a.saat || "").localeCompare(c.saat || "")));
  const yakinlar = html`<p class="levha-ad"><b>Önümüzdeki yedi gün</b></p>${G.some((l) => l.length) ? html`<div class="hafta">${yedi.map((t, n) => html`<section class="${G[n].length ? "" : "bosgun"}"><h3>${n ? GUNLER[haftaGunu(t)] : "Bugün"} <small>${kisaTarih(t)}</small></h3>${G[n].map((x) => html`<a href="${yol(x.m, "icerik", x.id)}">${kucuk(x.kapak)}<b>${x.baslik}</b><small>${x.m.ad}${x.saat ? html` <span>${x.saat}</span>` : ""}</small>${x.durum === "onayli" ? "" : durumEt(x.durum)}</a>`)}</section>`)}</div>` : html`<p class="soluk">Bu hafta yayın yok.</p>`}`;
  return iki(
    panel(s, "Bugün", gunAdi(b), M.length ? html`<span class="parcali" role="group" aria-label="Kimin işleri">${[["herkes", "Herkes"], ["benim", "Benim işlerim"]].map(([k, ad2]) => html`<button data-is="isler" data-v="${k}" aria-pressed="${String(benim === (k === "benim"))}">${ad2}</button>`)}</span>` : "", B, ""),
    html`<div class="levha-ad"><b>Markalar</b><span class="araclar">${M.length ? html`<a class="dugme" href="#toplanti">Aylık toplantı</a><button class="dugme" data-is="takvimLinki">Takvimime ekle</button><button class="dugme" data-is="markaDuzenle" data-yeni="1">+ Marka</button>` : ""}</span></div>${M.length ? html`<div class="kartlar">${M.map((m) => html`<a class="kart-k" href="#${m.id}.simdi"><div class="kart-bas"><b>${m.ad}</b></div><ul class="kart-gundem">${m.ozet.paketler.length ? m.ozet.paketler.slice(0, 3).map((p) => {
      const h = paketHali(p, { ekip: true, bugun: b });
      return html`<li class="${h.gec ? "gec" : ""}"><b>${ayi(p)}</b>${halRozeti(h)}<small>${h.soz}</small></li>`;
    }) : html`<li><small>Sırada hazırlanan ay yok</small></li>`}</ul>${m.ozet.paketler.length ? html`<dl class="bilgi"><div><dt>Onaylı yayın</dt><dd>${m.ozet.stok >= 1 ? `${Math.round(m.ozet.stok)} hafta yeter` : m.ozet.stok > 0 ? "bir haftadan az" : ((t) => t ? `ilk yayın ${kisaTarih(t)}` : "yok")(m.ozet.paketler.map((p) => p.siradaki).filter(Boolean).sort()[0])}</dd></div></dl>` : ""}</a>`)}</div>${yakinlar}` : html`<p class="kuyu-bos">Markalar ve haftanın yayınları burada görünür.</p>`}`,
    "acik"
  );
}
function toplanti(s) {
  const M = siraMarka(s), n = Math.max(0, M.findIndex((m2) => m2.id === s.toplantida)), m = M[n], yazildi = M.filter((x) => x.ozet.toplanti.gelecek.yon).length;
  const liste = M.map((x, k) => {
    const t = x.ozet.toplanti, gec = gecikme(x, s.bugun);
    return html`<div class="satir ${k === n ? "secili" : ""}"><button class="ic" data-is="toplantiGit" data-v="${x.id}" ${k === n ? "aria-current=true" : ""}><span class="yazi-kol"><b>${x.ad}</b><small>${ayi(t.gelecek)}${gec ? " · geciken iş var" : ""}</small></span></button><span class="deger">${t.gelecek.yon ? "✓" : ""}</span></div>`;
  });
  const olcu = M.map((x) => x.ozet.toplanti.gecen?.olcu).filter((x) => x?.gec != null), az2 = M.filter((x) => x.ozet.stok < 2).length, uc = M.filter((x) => x.ozet.toplanti.gecen?.tur > 2).length;
  const genel = [olcu.length && `Zamanında teslim: ${olcu.filter((x) => !x.gec).length}/${olcu.length}`, az2 && `Onaylı yayını iki haftadan az: ${az2} marka`, uc && `Üçüncü tura giren: ${uc} marka`].filter(Boolean);
  const sol = panel(s, "Aylık toplantı", M.length ? `${yazildi}/${M.length}` : "", genel.length ? html`<ul class="toplanti-genel">${genel.map((x) => html`<li>${x}</li>`)}</ul>` : "", html`<div class="govde toplanti-liste">${liste}</div>`, html`<a class="geri" href="#markalar"><span aria-hidden="true">←</span> Bütün markalar</a>`);
  if (!m) return iki(sol, html`<p class="kuyu-bos">Önce marka ekleyin.</p>`, "acik");
  const { gecen: g, gelecek: y, olculer: O, yon: gy } = m.ozet.toplanti, o = g?.olcu, yol = (...p) => "#" + [m.id, ...p].join("."), ort = (k) => {
    const l = O.map((x) => x[k]).filter((x) => x != null);
    return l.length ? l.reduce((a, b) => a + b) / l.length : null;
  };
  const say2 = (ad2, v, alt) => html`<div><dt>${ad2}</dt><dd>${v ?? "–"}</dd>${alt ? html`<small>${alt}</small>` : ""}</div>`, gunSay = (v) => v == null ? null : v < 0.5 ? "aynı gün" : `${Math.round(v)} gün`, ortSoz = (k, f) => O.length > 1 && ort(k) != null ? `son ${O.length} ayda ortalama ${f(ort(k))}` : "";
  return iki(sol, html`<article class="toplanti" data-marka="${m.id}"><header><h2>${m.ad}</h2><span class="bosluk"></span><span class="soluk">${n + 1} / ${M.length}</span><button class="simge" data-is="toplantiGit" data-v="${M[(n - 1 + M.length) % M.length].id}" aria-label="Önceki marka">←</button><button class="simge" data-is="toplantiGit" data-v="${M[(n + 1) % M.length].id}" aria-label="Sonraki marka">→</button></header>
    ${((L) => L.length ? html`<ul class="toplanti-gec">${L.map((p) => html`<li><a href="${yol("icerik", p.ay)}">${ayi(p)}</a> ${paketHali(p, { ekip: true, bugun: s.bugun }).soz}</li>`)}</ul>` : "")(m.ozet.paketler.filter((p) => paketHali(p, { ekip: true, bugun: s.bugun }).gec))}
    ${g ? html`<section><div class="levha-ad"><h3>Geçen teslim: ${ayAdi(g.ay)}</h3><a href="${yol("icerik", g.ay)}">Hepsini aç</a></div><div class="toplanti-serit">${g.kapaklar.map((k) => html`<a href="${yol("icerik", k.id)}" aria-label="${k.baslik}">${kucuk(k.kapak)}</a>`)}</div>
      ${!o && !O.length && !g.tur ? "" : html`<dl class="sayilar">${say2("Teslim", o?.gec == null ? null : o.gec ? `${o.gec} gün geç` : "zamanında", ortSoz("gec", (v) => v < 0.5 ? "zamanında" : `${Math.round(v)} gün geç`))}${say2("Müşteri dönüşü", gunSay(o?.donus)?.replace(" gün", " iş günü"), ortSoz("donus", (v) => `${Math.round(v)} iş günü`))}${say2("Revizyon", o ? `${o.tur} tur` : g.tur ? `${g.tur} tur` : g.hal === "onay" ? "müşteride" : "0 tur", ortSoz("tur", (v) => `${v.toFixed(1).replace(".", ",")} tur`))}</dl>`}</section>` : ""}
    ${gy ? html`<section class="gecen-yon"><h3>${ayAdi(gy.ay)} için verilen yön</h3><p class="oku">${gy.yon}</p><span class="parcali" role="group" aria-label="Yön tuttu mu">${[["oldu", "Oldu"], ["kismen", "Kısmen"], ["olmadi", "Olmadı"]].map(([k, ad2]) => html`<button data-is="yonSonuc" data-id="${m.id}" data-ay="${gy.ay}" data-v="${k}" aria-pressed="${String(gy.sonuc === k)}">${ad2}</button>`)}</span></section>` : ""}
    ${m.ozet.toplanti.kararlar.length ? html`<section><div class="levha-ad"><h3>Geçerli kararlar</h3><a href="${yol("strateji")}">Stratejiyi aç</a></div><ul class="kararlar">${m.ozet.toplanti.kararlar.map((k) => html`<li>${k}</li>`)}</ul></section>` : ""}
    <section><div class="levha-ad"><h3>Gelecek ay: ${ayAdi(y.ay)}</h3><a href="${yol("icerik", y.ay)}">Planı aç</a></div><p class="soluk">${y.teslim ? `Teslim ${gunAdi(y.teslim)}` : "Teslim günü yazılmadı"}${y.toplam ? ` · ${y.toplam} içerik var` : ""}</p>
      <div class="toplanti-cift"><div class="toplanti-not"><label for="t-odak">Müşterinin notları</label><textarea id="t-odak" data-toplanti="odak" data-ay="${y.ay}" rows="4" placeholder="Lansman, fuar, öne çıkacak ürün">${y.odak}</textarea></div>
      <div class="toplanti-not"><label for="t-yon">Kreatif yön <small>müşteri görmez</small></label><textarea id="t-yon" data-toplanti="yon" data-ay="${y.ay}" rows="4" placeholder="Geçen aydan ne sürsün, ne değişsin; bu ay neyi deneyelim">${y.yon}</textarea></div></div>
      <p class="soluk" role="status" data-toplanti-durum>Yazdıkça kaydedilir; tasarımcı ayın sayfasında görür.</p></section></article>`, "acik");
}
function ekipSimdi(s) {
  const ilkLink = s.icerikler.some((i) => i.durum === "onayda") && !s.baglantilar.some((k) => k.sonGiris);
  return anaEkran(s, html`<div class="araclar"><a class="dugme" href="#markalar">← Bütün markalar</a><button class="dugme ${ilkLink ? "ana" : ""}" data-is="linkler">Müşteri linki</button><button class="dugme" data-is="markaDuzenle">Ayarlar</button></div>`);
}

// src/arayuz/rapor.js
init_hareket();
init_yardimci();
init_baglanti();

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
var PARA = { USD: "Dolar", TRY: "Türk lirası", EUR: "Euro" };
var ICERIK = { erisim: "Erişim", goruntulenme: "Görüntülenme", etkilesim: "Etkileşim", begeni: "Beğeni", yorum: "Yorum", kaydetme: "Kaydetme", paylasim: "Paylaşım", izlemeOrt: "Ortalama izleme (sn)" };
var KAYNAK = { meta: "Meta", csv: "CSV", elle: "Elle girildi", icerik: "İçeriklerin toplamı" };
var istanbul = (an) => {
  const d = new Date(new Date(an).getTime() + 3 * 36e5).toISOString();
  return { tarih: d.slice(0, 10), saat: d.slice(11, 16), ay: d.slice(0, 7) };
};
var igKodu = (u) => (String(u || "").match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/([\w-]+)/i) || [])[1] || null;

// src/rapor/analiz.js
init_baglanti();
var YA = ["ocağa", "şubata", "marta", "nisana", "mayısa", "hazirana", "temmuza", "ağustosa", "eylüle", "ekime", "kasıma", "aralığa"];
var no = (ay) => +ay.slice(5) - 1;
var ayaDogru = (ay) => YA[no(ay)];
var SEHIR = Object.fromEntries("İstanbul İzmir Muğla Aydın Eskişehir Diyarbakır Balıkesir Tekirdağ Çanakkale Şanlıurfa Kütahya Elazığ Çorum Iğdır Nevşehir Niğde Kırklareli Muş Ağrı Uşak".split(" ").map((x) => [x.normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i"), x]));
var para = (n, p = "USD") => n.toLocaleString("tr-TR", { style: "currency", currency: p, minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
var sayi = (n) => Math.round(n).toLocaleString("tr-TR");
var kisa = (n) => n >= 1e6 ? (n / 1e6).toLocaleString("tr-TR", { maximumFractionDigits: 1 }) + " mn" : n >= 1e5 ? sayi(n / 1e3) + " bin" : sayi(n);
var yuzde = (o) => "%" + (Math.abs(o) < 0.1 && o !== 0 ? (o * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 }) : sayi(o * 100));
var MOTOR = 3;
function uygula(sonuc, duzen = {}, { gizliler = false } = {}) {
  const C = duzen.cumle || {}, G = duzen.gizli || {}, Y = duzen.yorum || {};
  const sira = duzen.sira || [], yer = (s, n) => s.id === "kapak" ? -1 : sira.includes(s.id) ? sira.indexOf(s.id) : sira.length + n;
  const L = sonuc.slaytlar.map((s, n) => [yer(s, n), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const kaynak = new Map(sonuc.slaytlar.filter((s) => ["kapsam", "iyiler"].includes(s.id)).flatMap((s) => s.icerikler || []).map((i) => [i.id, i])), secim2 = (duzen.secim || []).filter((x) => kaynak.has(x.id)).map((x) => {
    const { m, kp, ...i } = kaynak.get(x.id);
    return { ...i, neden: x.neden || "" };
  });
  const kapali2 = (s) => G[s.id] ?? (s.id === "secim" ? !secim2.length : !!s.sakli && !Y[s.id]);
  return L.filter((s) => gizliler || !kapali2(s) && (s.id !== "secim" || secim2.length)).map(({ sakli, ...s }) => {
    const y = { ...s, ...kapali2({ ...s, sakli }) ? { gizli: true, ...G[s.id] == null ? { sakli: true } : {} } : {}, ...Y[s.id] ? { yorum: Y[s.id] } : {}, ...duzen.baslik?.[s.id] ? { baslik: duzen.baslik[s.id] } : {} };
    if (s.id === "secim") y.icerikler = secim2;
    if (s.cumleler) y.cumleler = s.cumleler.map((x) => {
      const d = C[x.id];
      return d ? { ...x, ...d.metin != null && x.oz ? { oz: void 0 } : {}, metin: d.metin ?? x.metin, ...d.metin != null && x.kur ? { kur: null } : {}, ...d.gizli ? { gizli: true } : {}, ...gizliler && d.metin != null ? { duzenli: true, ...d.asil !== (x.oz || x.metin) ? { yeni: x.oz || x.metin } : {} } : {} } : x;
    }).filter((x) => gizliler || !x.gizli);
    return y;
  });
}
var musteriTablosu = (t, duzen, ayIcin) => !t || duzen?.tabloGizli ? null : { aylar: t.aylar.filter((x) => ayIcin(x.ay)), icerikler: t.icerikler.map(({ sutun, kp, ...i }) => i) };
function degistiMi(r) {
  if (!r.yayin) return false;
  const y = r.yayin.tablo, A = new Set((y?.aylar || []).map((x) => x.ay));
  return JSON.stringify([uygula(r.sonuc, r.duzen), musteriTablosu(r.sonuc.tablo, r.duzen, (a) => A.has(a))]) !== JSON.stringify([r.yayin.slaytlar, musteriTablosu(y, null, () => true)]);
}
function kisaOzet(slaytlar) {
  const b = (id, n = 0) => slaytlar.find((s) => s.id === id)?.cumleler?.[n]?.metin, S = [((c) => c?.oz || c?.metin)(slaytlar.find((s) => s.id === "ozet")?.cumleler?.[0]), slaytlar.find((s) => s.id === "ozet")?.cumleler?.find((x) => /^ozet\.(hedef|ort)$/.test(x.id))?.metin, b("iyiler") || b("kapsam"), b("ogrendik")].filter(Boolean);
  const O = slaytlar.find((s) => s.id === "gelecek")?.cumleler?.[0]?.metin;
  if (O) S.push("Önerimiz: " + O);
  return [...new Set(S)].slice(0, 5);
}
function konusmaNotlari(slaytlar) {
  const N = {}, L = slaytlar.filter((s) => !s.gizli);
  for (const s of L) {
    const C = s.cumleler || [], b = (id) => C.find((x) => x.id === id && !x.gizli), m = s.sayilar?.find((x) => x.ad === s.one) || s.sayilar?.[0], d = m?.degisim;
    const n = {
      kapak: () => ({ soyle: `${L.length} slayt var. Sırayı baştan söyleyin: önce ayın sonucu, sonra yayımlananlar${L.some((x) => x.id === "gelecek") ? ", en son gelecek ay için kararlar" : ""}.` }),
      ozet: () => {
        const ic = b("ozet.icerik"), neden = `Sayılar nedenini göstermez; tahmininiz varsa tahmin olduğunu söyleyin.${ic ? ` Yanına koyabileceğiniz bilgi, tipik içeriğin erişimi: ${ic.dayanak.charAt(0).toLocaleLowerCase("tr") + ic.dayanak.slice(1)}.` : ""}`;
        if (d == null) return { soyle: "Bu ay kıyas yok. İlk sayıyı söyleyin ve gelecek ay neyle karşılaştıracağınızı anlatın.", soru: "“Bu iyi mi?” Tek ayla söylenemez; hedef belirlemek için iyi bir an." };
        return d <= -0.03 ? { soyle: "Düşüşü ilk siz söyleyin, yumuşatmayın. Sonra ne yapacağınızı son slaytta göstereceğinizi belirtin.", soru: `“Neden düştü?” ${neden}` } : d >= 0.03 ? { soyle: "Başlığı okuyun, ilk sayıda durun. Ötekileri tek tek okumayın.", soru: `“Neden arttı?” ${neden}` } : { soyle: "Sonucun değişmediğini açıkça söyleyin; küçük oynamaları başarı gibi anlatmayın.", soru: `“Neden aynı?” ${neden}` };
      },
      egilim: () => ({ soyle: "Tek aya değil, sütunların genel gidişine baktırın. Siyah sütun bu ay.", ...s.seriler?.some((x) => x.noktalar.some((p) => p.d == null)) ? { soru: "“Boş ay neden boş?” O ayın verisi yok; sıfır demek değil." } : {} }),
      secim: () => ({ soyle: "Burada sayı konuşmayın. İşi açın, neden seçtiğinizi kendi sözünüzle anlatın." }),
      kapsam: () => ({ soyle: s.hedef > s.yayin ? `${s.hedef - s.yayin} içerik eksik kaldı. Kimin yüzünden olduğunu tartışmadan gelecek ayın planına bağlayın.` : "Kısa geçin; işin kendisi bir sonraki slaytta." }),
      iyiler: () => ({ soyle: `“${s.icerikler[0].baslik}” içeriğini açıp gösterin; üç içeriğin üç ayrı karşılığı var, birbirleriyle yarıştırmayın.`, soru: "“Hep bundan yapalım mı?” Tek ayın sonucu; gelecek ay bir kez daha deneyip bakılır." }),
      format: () => ({ soyle: `Başlığı anlatın, tabloyu satır satır okumayın.${s.satirlar.some((r) => r.az) ? " Soluk satırlarda üçten az içerik var; sonuç çıkarmayın." : ""}`, ...s.satirlar.some((r) => r.kp != null) && !(s.id === "sutun" && N.format) ? { soru: "“Oran nedir?” İçeriği kaydeden ve paylaşanların, içeriğe erişen hesaplara oranı." } : {} }),
      yol: () => ({ soyle: "Gören, bakan, tıklayan: yukarıdan aşağı okuyun. Oranı söyleyin, sayıyı okumayın.", soru: "“Tıklama neden az?” Instagram’da link yalnız profilde ve hikâyede durur; profil ziyareti daha anlamlı bir işarettir." }),
      kaynak: () => ({ soyle: "Takip etmeyenlerin payı yeni insanlara ulaşıldığını gösterir. Reklam verildiyse bu payı büyütür, söyleyin." }),
      gonderiler: () => ({ soyle: "Düşük kalanı savunmayın. Her işin görevi çok görülmek değil; hangisi neden yapıldı, onu anlatın." }),
      reklam: () => ({ soyle: `Önce harcanan parayı, sonra ne getirdiğini söyleyin. Organik sayılarla toplamayın.`, soru: `“Pahalı mı?” ${s.sonuclar?.some((x) => x.once != null) ? "Geçen ayın birim maliyeti yanında yazıyor." : "Tek ayla söylenemez; gelecek ayın reklamı bu birim maliyetle karşılaştırılır."}` }),
      kitle: () => ({ soyle: "Müşteriye sorun: hedeflediğiniz kitle bu mu?" }),
      tepki: () => ({ soyle: "Beğenide oyalanmayın. Kaydeden geri dönmek, paylaşan başkasına göstermek istemiştir; bunu anlatın." }),
      saklanan: () => ({ soyle: "Az kişinin görüp çoğunun sakladığı iş burada öne çıkar; en çok görülenle aynı olmayabilir." }),
      gun: () => ({ soyle: "Bunun bir gözlem olduğunu, neden göstermediğini söyleyin." }),
      takip: () => ({ soyle: s.satirlar.every((x) => x.durum === "yapildi") ? "Her önerinin sonucunu tek cümleyle söyleyin." : "Uygulanmayanı atlamayın: hâlâ gerekli mi, birlikte karar verin." }),
      ogrendik: () => ({ soyle: `Başlıkta durun; gelecek ayın önerileri buradan çıkıyor.${b("ogren.zayif") ? " Zayıf kalan içeriği savunmayın, sayıyı söyleyip geçin." : ""}` }),
      gelecek: () => ({ soyle: C.length ? `Toplantıdan ${C.length > 1 ? "her öneri için" : "öneri için"} “evet” ya da “hayır” ile çıkın. Kabul edileni aynı gün plana ekleyin.` : "Takvimdeki tarihleri birlikte doğrulayın." })
    };
    n.sutun = n.format;
    if (n[s.id]) N[s.id] = n[s.id]();
  }
  return N;
}

// src/rapor/csv.js
function baytCoz(bayt) {
  const b = new Uint8Array(bayt);
  if (b[0] === 255 && b[1] === 254) return new TextDecoder("utf-16le").decode(b);
  if (b[0] === 254 && b[1] === 255) return new TextDecoder("utf-16be").decode(b);
  const ilk = b.slice(0, 400), sifir = (p) => ilk.filter((x, n) => n % 2 === p && x === 0).length;
  if (ilk.length > 8 && sifir(1) > ilk.length * 0.35) return new TextDecoder("utf-16le").decode(b);
  if (ilk.length > 8 && sifir(0) > ilk.length * 0.35) return new TextDecoder("utf-16be").decode(b);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(b);
  } catch {
    return new TextDecoder("windows-1254").decode(b);
  }
}
function tabloCoz(metin) {
  let t = metin.replace(/^\uFEFF/, ""), ayir;
  const sep = t.match(/^"?sep=(.)"?\r?\n/i);
  if (sep) {
    ayir = sep[1];
    t = t.slice(sep[0].length);
  }
  if (!ayir) {
    const say2 = { ",": 0, ";": 0, "	": 0 };
    let tirnak = false, dolu = false;
    for (const c of t) {
      if (c === '"') tirnak = !tirnak;
      else if (!tirnak && c in say2) say2[c]++;
      else if (!tirnak && c === "\n") {
        if (dolu && Object.values(say2).some(Boolean)) break;
      }
      if (c.trim()) dolu = true;
    }
    ayir = Object.entries(say2).sort((a, b) => b[1] - a[1])[0][0];
  }
  const S = [];
  let s = [], h = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          h += '"';
          i++;
        } else q = false;
      } else h += c;
    } else if (c === '"' && !h.trim()) {
      q = true;
      h = "";
    } else if (c === ayir) {
      s.push(h);
      h = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      s.push(h);
      S.push(s);
      s = [];
      h = "";
    } else h += c;
  }
  if (h || s.length) {
    s.push(h);
    S.push(s);
  }
  return S.map((x) => x.map((y) => y.trim())).filter((x) => x.some(Boolean));
}
function sayiCoz(v) {
  let t = String(v ?? "").trim().replace(/[\s\u00A0\u202F'’]/g, "");
  if (!t || /^(-+|–|—|n\/?a|yok|null)$/i.test(t)) return null;
  const c = t.match(/^%?([\d.,]+)(k|b|bin|m|mn|milyon)?%?$/i);
  if (!c) return null;
  let n = c[1];
  const kat = { k: 1e3, b: 1e3, bin: 1e3, m: 1e6, mn: 1e6, milyon: 1e6 }[(c[2] || "").toLowerCase()] || 1;
  const nokta = n.lastIndexOf("."), virgul = n.lastIndexOf(",");
  if (nokta >= 0 && virgul >= 0) {
    const on = nokta > virgul ? "." : ",";
    n = n.split(on === "." ? "," : ".").join("").replace(on, ".");
  } else if (nokta >= 0 || virgul >= 0) {
    const a = nokta >= 0 ? "." : ",", p = n.split(a);
    n = kat === 1 && p[0] !== "0" && p[0].length <= 3 && p.slice(1).every((x) => x.length === 3) ? p.join("") : p.length === 2 ? p.join(".") : NaN;
  }
  const s = Number(n) * kat;
  return Number.isFinite(s) ? Math.round(s * 1e3) / 1e3 : null;
}
var TR_AY = { oca: 1, sub: 2, mar: 3, nis: 4, may: 5, haz: 6, tem: 7, agu: 8, eyl: 9, eki: 10, kas: 11, ara: 12, jan: 1, feb: 2, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
var sade = (s) => String(s || "").toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
function tarihParca(v) {
  const t = String(v || "").trim();
  let c;
  const sa = t.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap]\.?m\.?|öö|ös)?/i);
  let saat2 = null;
  if (sa) {
    let h = +sa[1];
    const e = (sa[3] || "").toLowerCase();
    if (/^(p|ös)/.test(e) && h < 12) h += 12;
    if (/^(a|öö)/.test(e) && h === 12) h = 0;
    if (h < 24) saat2 = String(h).padStart(2, "0") + ":" + sa[2];
  }
  if (c = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)) return { y: +c[1], a: +c[2], g: +c[3], saat: saat2 };
  if (c = t.match(/^(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})/)) return { bir: +c[1], iki: +c[3], y: +c[4] < 100 ? 2e3 + +c[4] : +c[4], nokta: c[2] === ".", saat: saat2 };
  const s = sade(t);
  if ((c = s.match(/^(\d{1,2}) ([a-z]{3})[a-z]* (\d{4})/)) && TR_AY[c[2]]) return { y: +c[3], a: TR_AY[c[2]], g: +c[1], saat: saat2 };
  if ((c = s.match(/^([a-z]{3})[a-z]* (\d{1,2}) (\d{4})/)) && TR_AY[c[1]]) return { y: +c[3], a: TR_AY[c[1]], g: +c[2], saat: saat2 };
  return null;
}
function tarihSutunu(degerler, { ay, ingilizce } = {}) {
  const P = degerler.map(tarihParca), B = P.filter((p) => p?.bir != null);
  let gunOnce = null;
  if (B.some((p) => p.nokta) || B.some((p) => p.bir > 12)) gunOnce = true;
  else if (B.some((p) => p.iki > 12)) gunOnce = false;
  let belirsiz = false;
  if (gunOnce === null && B.length) {
    const say2 = (g) => B.filter((p) => `${p.y}-${String(g ? p.iki : p.bir).padStart(2, "0")}` === ay).length, d = say2(true), m = say2(false);
    belirsiz = d === m;
    gunOnce = d === m ? !ingilizce : d > m;
  }
  return { gunOnce, belirsiz, tarihler: P.map((p) => {
    if (!p) return null;
    const a = p.a ?? (gunOnce ? p.iki : p.bir), g = p.g ?? (gunOnce ? p.bir : p.iki), t = `${p.y}-${String(a).padStart(2, "0")}-${String(g).padStart(2, "0")}`, d = /* @__PURE__ */ new Date(t + "T00:00:00Z");
    return !isNaN(d) && d.toISOString().slice(0, 10) === t ? { tarih: t, saat: p.saat } : null;
  }) };
}
var ALANLAR = { tarih: "Yayın zamanı", metin: "Metin", url: "Gönderi linki", id: "Gönderi kimliği", tip: "Tür", erisim: "Erişim", goruntulenme: "Görüntülenme", begeni: "Beğeni", yorum: "Yorum", kaydetme: "Kaydetme", paylasim: "Paylaşım", etkilesim: "Etkileşim toplamı" };
var ES = {
  tarih: ["publish time", "published", "post time", "date published", "created time", "yayinlanma zamani", "yayinlanma tarihi", "yayin tarihi", "yayin zamani", "yayimlanma zamani", "olusturulma tarihi", "paylasim tarihi", "paylasilma zamani"],
  metin: ["description", "caption", "title", "post message", "aciklama", "aciklama metni", "baslik", "metin", "gonderi metni"],
  url: ["permalink", "post url", "link", "url", "kalici baglanti", "sabit baglanti", "baglanti", "gonderi baglantisi", "gonderi linki"],
  id: ["post id", "media id", "gonderi kimligi", "gonderi no", "gonderi id"],
  tip: ["post type", "media type", "type", "content type", "gonderi turu", "icerik turu", "tur", "medya turu"],
  erisim: ["reach", "accounts reached", "erisim", "erisilen hesaplar", "erisilen hesap", "post reach", "erisim sayisi"],
  goruntulenme: ["views", "impressions", "plays", "goruntulenme", "goruntulemeler", "goruntuleme", "goruntulenmeler", "goruntulenme sayisi", "goruntuleme sayisi", "izlenme", "gosterimler"],
  begeni: ["likes", "reactions", "like count", "begeni", "begeniler", "begenmeler", "begenme sayisi", "begeni sayisi", "ifadeler"],
  yorum: ["comments", "comment count", "yorum", "yorumlar", "yorum sayisi"],
  kaydetme: ["saves", "saved", "kaydetme", "kaydetmeler", "kaydedilenler", "kaydedilme", "kaydetme sayisi", "kaydedilme sayisi", "kayitlar"],
  paylasim: ["shares", "share count", "paylasim", "paylasimlar", "paylasma sayisi", "paylasim sayisi", "paylasmalar"],
  etkilesim: ["interactions", "total interactions", "engagement", "content interactions", "etkilesim", "etkilesimler", "toplam etkilesim", "icerik etkilesimleri"]
};
function eslemeBul(basliklar, hatirlanan = {}) {
  const e = {};
  basliklar.forEach((b, n) => {
    const h = hatirlanan[sade(b)];
    if (h && h in ALANLAR && !(h in e)) e[h] = n;
  });
  for (const [alan, adlar] of Object.entries(ES)) if (!(alan in e)) for (const a of adlar) {
    const n = basliklar.findIndex((b) => sade(b) === a && !hatirlanan[a]);
    if (n >= 0) {
      e[alan] = n;
      break;
    }
  }
  return e;
}
var tipCoz = (v, url) => {
  const t = sade(v);
  return /story|hikaye/.test(t) ? "story" : /reel|video/.test(t) || /\/reels?\//.test(url || "") ? "reel" : /carousel|album|kaydirmali|dongu/.test(t) ? "carousel" : "post";
};
function icerikOku(tablo, { ay, hatirlanan, esleme } = {}) {
  const skor = tablo.slice(0, 10).map((s) => Object.keys(eslemeBul(s, hatirlanan)).length), bas = Math.max(0, skor.indexOf(Math.max(...skor, 0)));
  const basliklar = tablo[bas] || [], S = tablo.slice(bas + 1), e = esleme || eslemeBul(basliklar, hatirlanan), al = (s, a) => a in e ? s[e[a]] ?? "" : "";
  const T = tarihSutunu(S.map((s) => al(s, "tarih")), { ay, ingilizce: basliklar.some((b) => /^(publish time|reach|permalink|post type)$/i.test(b)) });
  const icerikler = [], atlanan = { tarihsiz: 0, facebook: 0 };
  S.forEach((s, n) => {
    const url = al(s, "url");
    if (/facebook\.com|fb\.watch/.test(url)) {
      atlanan.facebook++;
      return;
    }
    if (!T.tarihler[n]) {
      atlanan.tarihsiz++;
      return;
    }
    const m = {};
    for (const k of ["erisim", "goruntulenme", "begeni", "yorum", "kaydetme", "paylasim", "etkilesim"]) {
      const v = sayiCoz(al(s, k));
      if (v != null) m[k] = v;
    }
    const id = al(s, "id");
    icerikler.push({ id: igKodu(url) || (/^\d{6,}$/.test(id) ? id : null), url: url || null, ...T.tarihler[n], tip: tipCoz(al(s, "tip"), url), metin: al(s, "metin"), m });
  });
  const kullanilan = new Set(Object.values(e));
  return { basliklar, esleme: e, icerikler, atlanan, tarihBelirsiz: T.belirsiz, gunOnce: T.gunOnce, tanimayan: basliklar.map((b, n) => ({ b, n })).filter((x) => x.b && !kullanilan.has(x.n) && S.some((s) => sayiCoz(s[x.n]) != null)).map((x) => x.b), eksik: Object.keys(ALANLAR).filter((a) => !(a in e)) };
}
var GUNLUK = { views: "goruntulenme", goruntulemeler: "goruntulenme", goruntulenme: "goruntulenme", "instagram profile visits": "profil", "profile visits": "profil", visits: "profil", ziyaretler: "profil", "instagram profil ziyaretleri": "profil", follows: "yeniTakip", "instagram follows": "yeniTakip", "new followers": "yeniTakip", takipler: "yeniTakip", "yeni takipciler": "yeniTakip", interactions: "etkilesim", "content interactions": "etkilesim", etkilesimler: "etkilesim", "icerik etkilesimleri": "etkilesim", "link clicks": "linkTik", "baglanti tiklamalari": "linkTik" };
function gunlukOku(tablo, ay) {
  const hesap = {}, atlanan = [];
  let ad2 = null;
  for (let n = 0; n < tablo.length; n++) {
    const dolu = tablo[n].filter(Boolean);
    if (dolu.length === 1 && !tarihParca(dolu[0])) {
      ad2 = dolu[0];
      continue;
    }
    if (!ad2 || !/^(date|tarih)$/.test(sade(tablo[n][0]))) continue;
    const S = [];
    while (tablo[n + 1] && tarihParca(tablo[n + 1][0])) S.push(tablo[++n]);
    const T = tarihSutunu(S.map((s) => s[0]), { ay }), alan = GUNLUK[sade(ad2)];
    if (!alan) {
      atlanan.push(ad2);
      ad2 = null;
      continue;
    }
    const v = S.filter((_, i) => T.tarihler[i]?.tarih.startsWith(ay)).map((s) => sayiCoz(s[1])).filter((x) => x != null);
    if (v.length) hesap[alan] = v.reduce((a, b) => a + b, 0);
    ad2 = null;
  }
  return { hesap, atlanan };
}

// src/arayuz/rapor.js
for (const b of ["Ay ay sayılar", "Bütün gönderiler", "Önerileri plana ekle", "Gelen sayılar", "Eklenebilir slaytlar", "Diğer"]) kapali.add(b);
var SLAYT = { kapak: "Kapak", ozet: "Ayın özeti", egilim: "Eğilim", format: "İçerik türleri", sutun: "İçerik sütunları", kitle: "Takipçiler", tepki: "Tepkiler", saklanan: "En çok saklananlar", iyiler: "Öne çıkanlar", gun: "Yayın günü", takip: "Geçen ayın önerileri", ogrendik: "Ne öğrendik", kapsam: "Bu ay yayımlananlar", secim: "Stüdyonun seçimi", yol: "Görmekten harekete", kaynak: "Kim gördü", gonderiler: "Gönderi gönderi", reklam: "Reklam", gelecek: "Gelecek ay" };
var ACIK = { erisim: "Sizi en az bir kez gören hesap sayısı", goruntulenme: "Toplam görülme; aynı kişi yeniden sayılır", etkilesim: "Beğeni, yorum, kaydetme ve paylaşım", takipci: "Ay sonundaki takipçi sayısı", medErisim: "Ayın tipik içeriğine ulaşan hesap sayısı", kaydetme: "İçeriği sonra bakmak için saklayanlar", paylasim: "İçeriği başkasına gönderenler" };
var PAY = ["disGor", "gorGonderi", "gorReel", "gorHikaye"];
var ORTA = "Değerler tipik içeriğindir: sıralamada tam ortada kalan. Çok yayılan tek bir içerik bunu değiştirmez.";
var tut = (t) => String(t ?? "").replace(/ → /g, " → ").replace(/(^|[\s(])([%\d][\d.,]*) (?=\p{L})/gu, "$1$2 ").replace(/(bu|geçen|gelecek) ay (?=[%\d])/gi, "$1 ay ").replace(/^(.{18,}\s\S{1,10}) (\S{1,10})$/s, "$1 $2");
var kisaAy = (ay) => AYLAR[+ay.slice(5) - 1].slice(0, 3);
var git2 = (s, ...p) => "#" + (s.ekip ? [s.marka.id, ...p] : p).join(".");
var cubuk = (o, { hedef, soluk } = {}) => html`<svg class="rp-cubuk ${soluk ? "soluk" : ""}" aria-hidden="true"><rect class="ray" width="100%" height="100%" rx="4"/>${o > 0 ? html`<rect class="dolu" width="${Math.max(1, Math.min(100, o * 100)).toFixed(1)}%" height="100%" rx="4"/>` : ""}${hedef != null ? html`<rect class="hedef" x="${Math.min(99.4, hedef * 100).toFixed(1)}%" width="3" height="100%"/>` : ""}</svg>`;
function egilimSvg(sr, G, Y, sinif) {
  const N = sr.noktalar, V = N.map((x2) => x2.d).filter((x2) => x2 != null), tepeD = Math.max(...V), dip = Math.min(...V), bosluk = sr.cizgi ? Math.max(0, tepeD * 0.08 - (tepeD - dip)) / 2 : 0, ust = tepeD + bosluk, alt = sr.cizgi ? dip - bosluk : 0, pay = 32, tab = 30, h = Y - pay - tab, en = G / N.length;
  const x = (n) => en * n + en / 2, y = (d) => pay + h - (ust === alt ? h / 2 : (d - alt) / (ust - alt) * h * (sr.cizgi ? 0.8 : 1) + (sr.cizgi ? h * 0.1 : 0)), son = N.length - 1, tepe = N.findIndex((p) => p.d === tepeD);
  const yaz2 = (n) => N[n].d != null && (en > 72 || n === son || n === tepe && son - n > 1 || n === 0 && tepe > 1), kol = Math.min(en - 10, en * 0.9);
  const cap = (n) => n === son && en < 72 ? "end" : n === 0 && en < 72 ? "start" : "middle", cx = (n) => n === son && en < 72 ? G : n === 0 && en < 72 ? 0 : x(n);
  const isaret = sr.cizgi ? html`<path d="${N.map((p, n) => p.d == null ? "" : `${n && N[n - 1].d != null ? "L" : "M"}${x(n).toFixed(1)} ${y(p.d).toFixed(1)}`).join("")}" class="cizgi"/>${N.map((p, n) => p.d == null ? "" : html`<circle cx="${x(n)}" cy="${y(p.d)}" r="${n === son ? 5 : 3.5}" class="${n === son ? "rp-nokta son" : "rp-nokta"}"/>`)}` : N.map((p, n) => p.d == null ? "" : html`<path d="M${x(n) - kol / 2} ${pay + h}V${Math.min(pay + h - 1, y(p.d))}h${kol}V${pay + h}z" class="${n === son ? "sutun son" : "sutun"} ${p.kismi ? "kismi" : ""}"/>`);
  return html`<svg class="rp-egri ${sinif}" viewBox="0 0 ${G} ${Y}" role="img" aria-label="${sr.etiket}: ${N.map((p) => `${ayAdi(p.ay)} ${p.d == null ? "veri yok" : sayi(p.d)}`).join(", ")}"><line x1="0" x2="${G}" y1="${pay + h}" y2="${pay + h}" class="taban"/>${isaret}
    ${N.map((p, n) => html`<g><title>${ayAdi(p.ay)}: ${p.d == null ? "veri yok" : sayi(p.d)}</title><rect x="${en * n}" width="${en}" height="${Y}" fill="transparent"/>${yaz2(n) ? html`<text x="${cx(n)}" y="${y(p.d) - (sr.cizgi ? 13 : 10)}" text-anchor="${cap(n)}" class="deg">${kisa(p.d)}</text>` : ""}${en > 46 || (son - n) % 2 === 0 ? html`<text x="${x(n)}" y="${Y - 8}" text-anchor="middle" class="${n === son ? "ay son" : "ay"}">${kisaAy(p.ay)}</text>` : ""}${p.d == null ? html`<text x="${x(n)}" y="${pay + h - 8}" text-anchor="middle" class="ay">–</text>` : ""}</g>`)}</svg>`;
}
var egri = (sr, yarim) => html`<figure class="rp-grafik"><figcaption>${sr.etiket}, aylara göre</figcaption>${egilimSvg(sr, 640, yarim ? 200 : 380, "genis")}${egilimSvg(sr, 330, yarim ? 130 : 200, "dar")}</figure>`;
var fark2 = (o, ay) => o == null ? "" : html`<span class="rp-fark">${o === 0 ? "değişmedi" : `${o > 0 ? "↑" : "↓"} ${yuzde(Math.abs(o))}`}<i>${ayaDogru(ayKay(ay, -1))} göre</i></span>`;
var kanit = (t) => t ? html`<p class="rp-kanit">${tut(t)}</p>` : "";
function dayanagi(s, c, resimli) {
  const t = c?.dayanak || "";
  if (s.id === "ozet") {
    const N = [...t.matchAll(/önceki ay ([\d.]*\d)/g)].map((x) => x[1]);
    return N.length && N.every((n) => s.sayilar.some((x) => x.degisim != null && sayi(x.onceki) === n)) ? "" : t;
  }
  if (s.id === "iyiler" && !resimli) return t.replace(/^[\d.]+ [^;]+(; |$)/, "").replace(/^./, (x) => x.toLocaleUpperCase("tr"));
  return t;
}
var kartlar = (L, sinif = "") => L.length ? html`<ul class="rp-notlar ${sinif}">${L.map((c) => html`<li><b>${tut(c.metin)}</b>${c.dayanak ? html`<small>${tut(c.dayanak)}</small>` : ""}</li>`)}</ul>` : "";
var yorum = (s) => s.yorum ? html`<p class="rp-yorum">${s.yorum}</p>` : "";
var adres2 = (i, G, buyuk2) => {
  if (!i?.g) return null;
  if (i.g.gid) return G?.[i.g.gid] || null;
  const c = baglantiCoz(i.g.url);
  return i.g.kapak || buyuk2 && c?.gorsel || c?.kucuk || null;
};
var gorselKutu = (i, G, buyuk2) => {
  const a = adres2(i, G, buyuk2);
  return html`<span class="kucuk"><b>${TIP[i.tip]}</b>${a ? html`<img src="${a}" alt="${buyuk2 ? i.baslik : ""}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ""}</span>`;
};
function izgaraOlcu(n, G = 55, Y = 44, a = 0.9) {
  let en = [1, 0];
  for (let c = 1; c <= Math.min(n, 8); c++) {
    const s = Math.ceil(n / c), w = Math.min((G - (c - 1) * a) / c, (Y - (s - 1) * a) / s * 0.8);
    if (w > en[1]) en = [c, w];
  }
  return en;
}
function mozaik(n, G = 92.8, Y = 38, a = 0.9) {
  let en = [n, 0, 0, 1], puan = 0;
  for (const s of [1, 2]) for (let b = 0; b <= (s === 2 ? Math.min(2, n - 1) : 0); b++) {
    const c = Math.ceil((n + 3 * b) / s);
    if (b && (n + 3 * b) % 2) continue;
    const w = Math.min((G - (c - 1) * a) / c, (Y - (s - 1) * a) / s * 0.8), p = (n + 3 * b) * w * w * (c * w + (c - 1) * a) / G;
    if (p > puan) {
      puan = p;
      en = [c, w, b, s];
    }
  }
  return en;
}
var kunye = (i) => [TIP[i.tip], kisaTarih(i.tarih), i.kp != null && `kaydetme ve paylaşma ${yuzde(i.kp)}`].filter(Boolean).join(" · ");
function grupTablosu(s) {
  const enb = Math.max(...s.satirlar.map((r) => r.medyan || 0), 1), kp = s.satirlar.some((r) => r.kp != null), alt = (r) => [r.n ? `${r.n} içerik` : "içerik yok", r.az && r.n && "örnek az", r.pay != null && r.hedef && `pay ${yuzde(r.pay)}, hedef ${yuzde(r.hedef)}`].filter(Boolean).join(" · ");
  return html`<div class="rp-tablo ${kp ? "uc" : ""}"><p class="rp-tablo-ad"><span></span>${kp ? html`<span>Kaydetme ve<br>paylaşma oranı</span>` : ""}<span>İçerik başına<br>${s.olcu.toLocaleLowerCase("tr")}</span></p>${s.satirlar.map((r) => html`<div class="rp-sira ${r.az ? "az" : ""}"><span class="ad">${r.ad}<small>${alt(r)}</small></span>${kp ? html`<b class="ikincil">${r.kp == null ? "–" : yuzde(r.kp)}</b>` : ""}<b>${r.medyan == null ? "–" : sayi(r.medyan)}</b>${cubuk((r.medyan || 0) / enb, { soluk: r.az })}</div>`)}</div><p class="rp-dip">${ORTA}${kp ? " Oran, erişime göredir." : ""}</p>`;
}
var oneriYeri = (c) => {
  const P = c.plan || [];
  return P.length ? html`<em><span>${P.length > 1 ? `${P.length} içerik` : TIP[P[0].tip]}</span>${P[0].tarih ? html` <span>${kisaTarih(P[0].tarih)}${P.length > 1 ? " ve sonrası" : ""}</span>` : ""}</em>` : "";
};
var DURUMU = { yapildi: "Uygulandı", kismen: "Kısmen", bekliyor: "Planda", yapilmadi: "Uygulanmadı" };
var GOVDE = {
  ozet: (s) => html`<div class="rp-sayilar">${s.sayilar.map((x, n) => html`<div class="${(s.one ? x.ad === s.one : !n) ? "kara" : ""}"><span>${x.etiket}</span><strong>${kisa(x.d)}</strong>${fark2(x.degisim, s.ay)}${x.degisim != null && x.onceki != null ? html`<small class="once">${AYLAR[+ayKay(s.ay, -1).slice(5) - 1]}: ${sayi(x.onceki)}</small>` : ""}<small class="acik">${/^[\d.]+ sayısı$/.test(x.not || "") ? x.not.replace(" sayısı", " tarihinde okundu") : html`${ACIK[x.ad] || ""}${x.not ? html`<br>${x.not}` : ""}`}</small></div>`)}</div>${kartlar(s.alt, "satirda")}${s.not ? html`<p class="rp-dip">${s.not}</p>` : ""}`,
  egilim: (s) => html`<div class="rp-grafikler">${s.seriler.map((x) => egri(x, s.seriler.length > 1))}</div>`,
  format: grupTablosu,
  sutun: (s) => html`${grupTablosu(s)}${s.not ? html`<p class="rp-dip">${s.not}</p>` : ""}`,
  gun: (s) => html`${grupTablosu(s)}<p class="rp-dip">${s.not}</p>`,
  kitle: (s) => html`<div class="rp-cift">${[["Yaş", s.yas], ["Şehir", s.sehir]].filter((x) => x[1].length).map(([ad2, l]) => {
    const e = Math.max(...l.map((x) => x.d));
    return html`<div class="rp-tablo"><p class="rp-tablo-ad">${ad2}</p>${l.map((x) => html`<div class="rp-sira"><span class="ad">${x.ad}</span><b>${ad2 === "Yaş" ? yuzde(x.pay) : sayi(x.d)}</b>${cubuk(x.d / e)}</div>`)}</div>`;
  })}</div>`,
  iyiler: (s, G) => {
    const L = s.icerikler.slice(1), var_ = L.some((i) => adres2(i, G));
    return html`<ol class="rp-iyiler n${L.length} ${var_ ? "" : "yazili"}">${L.map((i) => {
      const g = html`${var_ ? gorselKutu(i, G, true) : ""}<span class="yazi"><b>${i.baslik}</b><strong>${sayi(i.m[s.olcu])}<i>${s.olcuAd.toLocaleLowerCase("tr")}</i></strong><small>${TIP[i.tip]} · ${kisaTarih(i.tarih)}</small></span>`;
      return html`<li>${i.url ? html`<a href="${i.url}" target="_blank" rel="noopener">${g}</a>` : g}</li>`;
    })}</ol>${s.zayif ? html`<p class="rp-dip">En az karşılık alan: <b>${s.zayif.baslik}</b>, ${sayi(s.zayif.m[s.olcu])} ${s.olcuAd.toLocaleLowerCase("tr")}.</p>` : ""}`;
  },
  ogrendik: (s, G) => html`${s.alt.length ? html`<ul class="rp-notlar izgara n${Math.min(4, s.alt.length)}">${s.alt.map((c) => {
    const i = c.ic && c.ic !== s.cumleler[0]?.ic && s.icerikler?.find((x) => x.id === c.ic);
    return html`<li>${i && adres2(i, G) ? gorselKutu(i, G) : ""}<b>${tut(c.metin)}</b><small>${tut(c.dayanak)}</small></li>`;
  })}</ul>` : ""}${s.cumleler.some((c) => /^ogren\.(kp|kayit)$/.test(c.id)) ? html`<p class="rp-dip">Kaydetme ve paylaşma: içeriği yeniden bakmak için saklayanlar ve başkasına gönderenler.</p>` : ""}`,
  takip: (s) => html`<ul class="rp-takip">${s.satirlar.map((x) => html`<li><span class="rp-durum ${x.durum}">${DURUMU[x.durum]}</span><b>${tut(x.metin)}</b><small>${tut(x.sonuc)}</small></li>`)}</ul>`,
  kapsam: (s, G) => {
    const L = (s.icerikler || []).filter((i) => adres2(i, G));
    if (L.length) {
      const [c, w] = izgaraOlcu(L.length);
      return html`<div class="rp-ay" style="--c:${c};--w:${w.toFixed(2)}">${L.map((i) => gorselKutu(i, G, w > 14))}</div>${s.dahasi ? html`<p class="rp-dip saga">ve ${s.dahasi} içerik daha</p>` : ""}`;
    }
    return s.satirlar.length ? html`<div class="rp-kapsam"><div class="kara"><strong>${s.yayin}</strong><span>${s.hedef ? `/ ${s.hedef} içerik` : "içerik"}</span></div><div class="rp-tablo">${s.satirlar.map((r) => html`<div class="rp-sira"><span class="ad">${r.ad}</span><b>${r.yayin}${r.hedef ? ` / ${r.hedef}` : ""}</b>${cubuk(r.hedef ? r.yayin / r.hedef : 1)}</div>`)}</div></div>` : "";
  },
  gelecek: (s) => html`<div class="rp-gelecek">${s.hepsi.length ? html`<ol class="rp-adimlar">${s.hepsi.map((c, n) => html`<li><i>${n + 1}</i><span><b>${tut(c.metin)}</b><small>${tut(c.dayanak)}</small></span>${oneriYeri(c)}</li>`)}</ol>` : ""}${s.odak || s.takvim.length ? html`<div class="rp-takvim">${s.odak ? html`<div><span>Ayın odağı</span><p>${s.odak}</p></div>` : ""}${s.takvim.length ? html`<div><span>Takvimde</span>${s.takvim.map((t) => html`<p><b>${t.ad}</b> ${kisaTarih(t.tarih)}${t.bitis ? " – " + kisaTarih(t.bitis) : ""}${t.yer ? ", " + t.yer : ""}</p>`)}</div>` : ""}</div>` : ""}</div>`
};
var DE = ["Ocakta", "Şubatta", "Martta", "Nisanda", "Mayısta", "Haziranda", "Temmuzda", "Ağustosta", "Eylülde", "Ekimde", "Kasımda", "Aralıkta"];
var et = (x) => x ? html`<p class="rp-et">↓ (${x})</p>` : "";
var blok = (o) => html`<i class="blok" style="--o:${Math.max(0, Math.min(1, o || 0)).toFixed(4)}"></i>`;
var oranYaz = (o) => o > 0 && o < 1e-3 ? "%0,1’den az" : o < 0.01 ? "%" + (o * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 }) : yuzde(o);
var isKarti = (i, G, ust, alt) => html`<figure class="rp-is">${et(ust)}${gorselKutu(i, G, true)}<figcaption>${alt}</figcaption></figure>`;
var YENI = {
  ozet: (s) => {
    const dip = [s.cumleler.find((c) => c.id === "ozet.hedef")?.metin, s.not].filter(Boolean).join(" · "), kiyasli = s.uc.some((x) => x.o != null || x.fark != null);
    return html`<ul class="rp-uc">${s.uc.map((x) => html`<li>${et(x.soz)}<strong>${kisa(x.d)}</strong>${x.o != null ? html`<b class="${x.o > 0 ? "arti" : ""}">${Math.abs(x.o) < 5e-3 ? "değişmedi" : `${x.o > 0 ? "↑" : "↓"} ${yuzde(Math.abs(x.o))}`}</b>` : x.fark != null ? html`<b class="${x.fark > 0 ? "arti" : ""}">${x.fark === 0 ? "değişmedi" : `${x.fark > 0 ? "+" : "−"}${sayi(Math.abs(x.fark))}`}</b>` : ""}${x.not ? html`<small>${x.not}</small>` : ""}</li>`)}</ul>${s.egri ? html`<div class="rp-tek">${egilimSvg(s.egri, 1e3, 230, "genis")}${egilimSvg(s.egri, 330, 180, "dar")}</div>` : ""}${kiyasli || dip ? html`<p class="rp-dip">${[kiyasli && `Değişim ${ayaDogru(ayKay(s.ay, -1))} göre`, s.egri && `Grafik: aylık ${s.egri.etiket.toLocaleLowerCase("tr")}`, dip].filter(Boolean).join(" · ")}</p>` : ""}`;
  },
  kapsam: (s, G) => {
    const L = (s.icerikler || []).filter((i) => adres2(i, G));
    if (!L.length) return GOVDE.kapsam(s, G);
    const [c, w, b, n] = mozaik(L.length, 96.8), B = new Set([...s.once || [], ...L.map((i) => i.id)].filter((id) => L.some((i) => i.id === id)).filter((x, k, l) => l.indexOf(x) === k).slice(0, b));
    return html`<div class="rp-ay rp-mozaik" style="--c:${c};--w:${w.toFixed(2)};--n:${n}">${L.map((i) => html`<span class="${B.has(i.id) ? "iri" : ""}">${gorselKutu(i, G, w > 14 || B.has(i.id))}</span>`)}</div>`;
  },
  kitle: (s) => {
    const e = Math.max(...s.yas.map((x) => x.pay), 0.01), m = Math.max(...s.sehir.map((x) => x.d), 1);
    return html`<div class="rp-kaynak ${s.yas.length && s.sehir.length ? "" : "tekli"}">${s.yas.length ? html`<div class="rp-yas">${et("yaş")}<div>${s.yas.map((x) => html`<div class="${x.pay === e ? "tepe" : ""}"><b>${x.pay < 0.01 ? "%1’den az" : yuzde(x.pay)}</b><i style="--o:${(x.pay / e).toFixed(4)}"></i><span>${x.ad.replace("-", "–")}</span></div>`)}</div></div>` : ""}${s.sehir.length ? html`<div class="rp-pay">${et("takipçi, şehre göre")}${s.sehir.map((x) => html`<div><b>${x.ad}</b><div>${blok(x.d / m)}</div><strong>${sayi(x.d)}</strong></div>`)}</div>` : ""}</div>${s.okundu ? html`<p class="rp-dip">Takipçilerin ${tarih(s.okundu)} günkü dağılımı.</p>` : ""}`;
  },
  tepki: (s) => html`<div class="rp-tepki"><div class="bant" aria-hidden="true">${s.tepkiler.map((x) => html`<i class="${x.k}" style="flex:${x.pay}"></i>`)}</div><ul class="rp-uc n4">${s.tepkiler.map((x) => html`<li class="${x.k}">${et(x.ad)}<strong>${kisa(x.d)}</strong><b>${yuzde(x.pay)}</b></li>`)}</ul></div><p class="rp-dip">Bu ay gelen ${sayi(s.toplam)} tepkinin dağılımı.</p>`,
  saklanan: (s, G) => {
    const e = Math.max(...s.satirlar.map((x) => x.oran), 1e-6), I = new Map(s.icerikler.map((i) => [i.id, i])), var_ = s.icerikler.some((i) => adres2(i, G));
    return html`<ol class="rp-sakla ${var_ ? "" : "yazili"}">${s.satirlar.map((x) => {
      const i = I.get(x.id);
      return html`<li>${var_ ? gorselKutu(i, G) : ""}<span><b>${i.baslik}</b><small>${TIP[i.tip]}, ${kisaTarih(i.tarih)}</small></span><div>${blok(x.oran / e)}<strong>${oranYaz(x.oran)}<small>${sayi(x.d)} kez</small></strong></div></li>`;
    })}</ol><p class="rp-dip">Oran: kaydetme ve paylaşma sayısının, gönderiyi gören hesap sayısına bölümü.${s.dahasi ? ` En yüksek ${s.satirlar.length} gönderi gösteriliyor.` : ""}</p>`;
  },
  yol: (s) => html`<div class="rp-yol">${s.adimlar.map((x, n) => html`<div><span>${x.soz}</span><strong>${kisa(x.d)}</strong><div>${blok(n ? x.oran : 1)}${n ? html`<b>${oranYaz(x.oran)}${x.once != null ? html`<small>${kisaAy(ayKay(s.ay, -1))} ${yuzde(x.once)}</small>` : ""}</b>` : ""}</div></div>`)}</div><p class="rp-dip">${[s.cumleler[0]?.dayanak, s.siklik && `Bir hesap içeriklerinizi ay içinde ortalama ${s.siklik.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} kez gördü.`, "Yüzdeler, içerikleri gören hesaplara göredir."].filter(Boolean).join(" ")}</p>`,
  kaynak: (s) => {
    const k = s.kim, e = Math.max(...s.turler.map((x) => x.pay), 0.01), K = k && [["Takip etmeyenler", k.dis, k.once], ["Takipçiler", 1 - k.dis]];
    return html`<div class="rp-kaynak ${k && s.turler.length ? "" : "tekli"}">${k ? html`<div class="rp-kim ${Math.min(k.dis, 1 - k.dis) < 0.1 ? "yatik" : ""}">${et("kim gördü")}<div class="serit" aria-hidden="true">${K.map(([ad2, o]) => html`<i style="flex:${o}"><span>${ad2}</span></i>`)}</div><dl>${K.map(([ad2, o, once]) => html`<div><dt>${ad2}</dt><dd>${yuzde(o)}${once != null ? html`<small>${kisaAy(ayKay(s.ay, -1))} ${yuzde(once)}</small>` : ""}</dd></div>`)}</dl></div>` : ""}${s.turler.length ? html`<div class="rp-pay">${et("görüntülenme, içerik türüne göre")}${s.turler.map((x) => html`<div><b>${x.ad}</b><div>${blok(x.pay / e)}</div><strong>${yuzde(x.pay)}</strong></div>`)}</div>` : ""}</div>`;
  },
  gonderiler: (s, G) => {
    const e = Math.max(...s.satirlar.map((x) => x.d || 0), 1), n = s.satirlar.length, bos2 = s.satirlar.some((x) => x.d == null), I = new Map(s.icerikler.map((i) => [i.id, i])), var_ = s.icerikler.some((i) => adres2(i, G));
    return html`<ol class="rp-gonderi ${n > 8 ? "cok" : n < 5 ? "az" : ""} ${var_ ? "" : "yazili"}" style="--n:${n};--k:${n < 5 ? 23.1 : n <= 6 ? 15 : 13}">${s.satirlar.map((x) => {
      const i = I.get(x.id);
      return html`<li class="${x.d === e ? "tepe" : ""}"><div class="kol"><b>${x.d == null ? "–" : kisa(x.d)}</b><i style="--o:${((x.d || 0) / e).toFixed(4)}"></i></div>${var_ ? gorselKutu(i, G) : ""}<div class="bilgi">${var_ ? "" : html`<b>${i.baslik}</b>`}<span>${kisaTarih(i.tarih)}</span>${x.etk != null ? html`<small>${sayi(x.etk)} etkileşim</small>` : ""}</div></li>`;
    })}</ol><p class="rp-dip">${[`Sütunlar: ${s.olcuAd.toLocaleLowerCase("tr")}. Tipik gönderi, tam ortada kalan: ${sayi(s.med)}.`, bos2 && "Çizgi olanlarda sayı alınamadı.", s.dahasi && `En yüksek ${n} gönderi gösteriliyor.`].filter(Boolean).join(" ")}</p>`;
  },
  reklam: (s) => {
    const tar = `${kisaTarih(s.bas)}${s.bit && s.bit !== s.bas ? " – " + kisaTarih(s.bit) : ""}`, o = s.okuma, e = o && Math.max(...o.noktalar.map((x) => x.d), 1);
    return html`<ul class="rp-uc rp-donus n${s.sonuclar.length}">${s.sonuclar.map((x) => html`<li>${et(x.soz)}<strong>${kisa(x.d)}</strong><b>${para(x.birim, s.para)}<i>${x.ad}</i>${x.once != null ? html`<i>geçen ay ${para(x.once, s.para)}</i>` : ""}</b></li>`)}</ul>${o ? html`<figure class="rp-okuma"><figcaption class="rp-et">↓ (${o.ad.toLocaleLowerCase("tr")}, reklam başından beri)</figcaption><div>${o.noktalar.slice(-10).map((x, n, L) => html`<div class="${n === L.length - 1 ? "son" : ""}"><b>${sayi(x.d)}</b><i style="--o:${(x.d / e).toFixed(4)}"></i><span>${kisaTarih(x.tarih)}</span></div>`)}</div></figure>` : ""}${s.satirlar.length ? html`<div class="rp-reklamlar">${et("reklam başına")}${s.satirlar.map((r) => html`<div><b>${r.ad}</b><span>${kisaTarih(r.bas)}${r.bit ? " – " + kisaTarih(r.bit) : ""}</span><span>${para(r.harcama, s.para)}</span><span>${r.k ? `${sayi(r.d)} ${r.soz}` : ""}</span><strong>${r.k ? html`${para(r.birim, s.para)}<i>${r.birimAd}</i>` : ""}</strong></div>`)}</div>` : ""}<p class="rp-dip">${[`Reklam ${tar} arasında yayındaydı.`, s.butce && `Bütçe ${para(s.butce, s.para)}.`, s.dahasi && `${s.dahasi} reklamdan en çok harcanan ${s.satirlar.length} tanesi listeleniyor.`, "Bu sonuçlar organik sayılarla toplanmaz."].filter(Boolean).join(" ")}</p>`;
  },
  secim: (s, G) => html`<div class="rp-isler n${s.icerikler.length}">${s.icerikler.map((i) => isKarti(i, G, TIP[i.tip], html`<b>${i.baslik}</b>${i.neden ? html`<span>${i.neden}</span>` : ""}`))}</div>`,
  iyiler: (s, G) => html`<div class="rp-isler n${s.uc.length}">${s.uc.map((x) => {
    const i = s.icerikler.find((y) => y.id === x.id), n = x.neler[0];
    return isKarti(i, G, x.neler.map((y) => y.ad).filter(Boolean).map((t, k) => k ? t.replace(/^En/, "en") : t).join(", ") || TIP[i.tip], html`<strong>${sayi(n.d)}<i>${n.soz}</i></strong><b>${i.url ? html`<a href="${i.url}" target="_blank" rel="noopener">${i.baslik}</a>` : i.baslik}</b>`);
  })}</div>`,
  gelecek: (s, G) => {
    const L = (s.icerikler || []).filter((i) => adres2(i, G));
    return html`<div class="rp-sirada ${!L.length ? "yalin" : s.odak || s.hepsi.length || s.takvim.length ? "" : "yalniz"}"><div>${s.odak ? html`<p class="rp-odak">${s.odak}</p>` : ""}${s.hepsi.length ? html`<ol>${s.hepsi.map((c, n) => html`<li><i>${n + 1}</i><b>${tut(soz(c))}</b></li>`)}</ol>` : ""}${s.takvim.length ? html`<ul>${s.takvim.slice(0, 3).map((t) => html`<li><span>${kisaTarih(t.tarih)}</span><b>${t.ad}</b></li>`)}</ul>` : ""}</div>${L.length ? html`<div class="rp-gelen n${L.length}">${L.map((i) => gorselKutu(i, G, true))}</div>` : ""}</div>`;
  }
};
var soz = (c) => c?.oz || c?.metin || "";
var YAN = /* @__PURE__ */ new Set(["egilim", "format", "sutun", "gun", "kitle", "kapsam"]);
var kunyeSatiri = (r, ad2, n) => html`<p class="rp-ust"><span>GRIYER®</span><span>${ad2}</span><span>${r.markaAd} · ${ayAdi(r.ay)}</span><span>${n ? String(n).padStart(2, "0") : ""}</span></p>`;
function slayt(s, r, G, no2 = 1) {
  if (s.id === "kapak") {
    const M = new Map(["secim", "iyiler", "kapsam"].flatMap((id) => r.slaytlar.find((x) => x.id === id && !x.gizli)?.icerikler || []).filter((i) => adres2(i, G)).map((i) => [i.id, i])), L = [...M.values()].slice(0, 1), t = s.baslik || AYLAR[+s.ay.slice(5) - 1];
    return html`<section class="rp-s rp-t-kapak ${L.length ? "resimli" : ""}" data-s="kapak">${L.length ? html`<div class="rp-resim n${L.length}" aria-hidden="true">${L.map((i) => gorselKutu(i, G, true))}</div>` : ""}<div class="rp-ic"><p class="rp-ust"><span>GRIYER®</span><span>Aylık sosyal medya raporu</span><span>${s.hesap ? "@" + s.hesap.replace(/^@/, "") : ""}</span><span>${s.ay.slice(0, 4)}</span></p><div class="rp-kapak-ust"><p class="rp-kapak-alt">${s.marka}</p>${yorum(s)}</div><div><h2 style="--t:${Math.min(21, 150 / t.length).toFixed(1)}">${t}</h2></div></div></section>`;
  }
  if (s.y === 2 || s.id === "secim") {
    const C2 = s.cumleler || [], h = s.id === "gelecek" ? s.baslik || `${DE[+s.ay.slice(5) - 1]} sırada` : s.id === "secim" ? s.baslik || SLAYT.secim : soz(C2[0]) || SLAYT[s.id], tur = s.id === "kapsam" && (s.icerikler || []).some((i) => adres2(i, G)) ? s.satirlar.filter((x) => x.yayin).map((x) => `${x.yayin} ${TIP[x.tip].toLocaleLowerCase("tr")}`).join("  ·  ") : s.id === "kitle" && C2[1] ? soz(C2[1]) : "";
    const acik2 = (id) => r.slaytlar.find((x) => x.id === id && !x.gizli), iyi = acik2("iyiler"), is_ = s.id === "reklam" && !s.satirlar.length ? (s.icerikler || []).find((i) => adres2(i, G)) : null, once = [...(acik2("secim")?.icerikler || []).map((i) => i.id), ...(iyi?.uc || []).map((x) => x.id)];
    return html`<section class="rp-s rp-y rp-t-${s.id} ${is_ ? "resimli" : ""} ${s.id === "ozet" && !s.egri ? "dev" : ""}" data-s="${s.id}">${is_ ? html`<div class="rp-resim n1" aria-hidden="true">${gorselKutu(is_, G, true)}</div>` : ""}<div class="rp-ic">${kunyeSatiri(r, s.id === "secim" ? "Sayıdan bağımsız" : SLAYT[s.id])}<div class="rp-bas"><span class="rp-no" aria-hidden="true">${String(no2).padStart(2, "0")}</span><div><h2 class="${h.length > 60 ? "uzun" : ""}">${tut(h)}${tur ? html`<small>${tur}</small>` : ""}</h2>${yorum(s)}</div></div><div class="rp-govde">${YENI[s.id]({ ...s, ay: s.ay || r.ay, hepsi: C2, alt: [], once }, G)}</div></div></section>`;
  }
  const C = s.cumleler || [], ilk = C[0], g = s.id === "gelecek", v = { ...s, ay: s.ay || r.ay, alt: C.slice(1), hepsi: C }, b = g ? s.baslik || `${ayAdi(s.ay)} için ${C.length > 1 ? "önerilerimiz" : C.length || !(s.takvim.length || s.odak) ? "önerimiz" : "takvim"}` : ilk?.metin || SLAYT[s.id];
  const bas_ = s.id === "iyiler" ? s.icerikler[0] : s.id === "ogrendik" && ilk?.ic ? s.icerikler?.find((i) => i.id === ilk.ic && adres2(i, G)) : null, ay = s.id === "kapsam" && (s.icerikler || []).some((i) => adres2(i, G));
  const resim = bas_ ? html`<div class="rp-resim n1 ${adres2(bas_, G) ? "" : "rakam"}">${adres2(bas_, G) ? gorselKutu(bas_, G, true) : html`<strong>${kisa(bas_.m[s.olcu])}</strong><span>${s.olcuAd.toLocaleLowerCase("tr")}</span>`}</div>` : "";
  const bas = html`<div class="rp-bas"><h2 class="${b.length > 95 ? "uzun" : ""}">${tut(b)}</h2>${g ? "" : kanit(dayanagi(s, ilk, bas_ && adres2(bas_, G)))}${s.id === "iyiler" ? html`<p class="rp-kanit">${kunye(bas_)}</p>` : ""}${YAN.has(s.id) ? kartlar(v.alt.slice(0, 3)) : s.id === "iyiler" ? kartlar(v.alt.slice(0, 1)) : ""}${ay ? html`<dl class="rp-turler">${s.satirlar.map((x) => html`<div><dt>${x.ad}</dt><dd>${x.yayin}${x.hedef ? html`<i> / ${x.hedef}</i>` : ""}</dd></div>`)}</dl>` : ""}${yorum(s)}</div>`;
  const yuk = (s.yorum || "").length + Math.max(0, b.length - 110);
  return html`<section class="rp-s rp-t-${s.id} ${YAN.has(s.id) ? "yan" : ""} ${bas_ ? "resimli" : ""} ${yuk > 480 ? "cok-sik" : yuk > 260 ? "sik" : ""}" data-s="${s.id}">${resim}<div class="rp-ic">${kunyeSatiri(r, SLAYT[s.id], no2)}${bas}<div class="rp-govde">${GOVDE[s.id](v, G)}</div></div></section>`;
}
function sigdir(L) {
  const dar = matchMedia("(max-width:720px)").matches;
  const tasar = (x) => {
    const ic = x.querySelector(".rp-ic"), alt = ic.getBoundingClientRect().bottom - parseFloat(getComputedStyle(ic).paddingBottom) + 1;
    return [...ic.children].some((c) => c.getBoundingClientRect().bottom > alt || [...c.children].some((y) => y.getBoundingClientRect().bottom > alt));
  };
  for (const x of L) {
    x.style.removeProperty("--k");
    if (dar || !x.clientHeight) continue;
    x.classList.remove("sik", "cok-sik");
    for (let k = 1; k > 0.5 && tasar(x); k -= 0.03) x.style.setProperty("--k", (k - 0.03).toFixed(2));
  }
}
var slaytHtml = (r, G) => r.slaytlar.map((x, n) => slayt(x, r, G, n + 1));
function goruntu(s, r) {
  const S = r.slaytlar || uygula(r.sonuc, r.duzen);
  return { ay: r.ay, markaAd: S.find((x) => x.id === "kapak")?.marka || s.marka.ad, slaytlar: S, tablo: r.tablo || r.sonuc?.tablo, kismi: r.kismi ?? r.sonuc?.kismi };
}
var sirali = (s) => [...s.raporlar].sort((a, b) => b.ay.localeCompare(a.ay));
var secim = (s, id) => {
  const L = sirali(s), r = L.find((x) => x.id === id), ay = r?.ay || (s.ekip && /^\d{4}-\d\d$/.test(id?.split(":")[1] || "") ? id.split(":")[1] : null);
  return r ? { r, ay } : ay ? { ay } : { r: L[0], ay: L[0]?.ay || ayKay(istanbul(Date.now()).ay, -1) };
};
var gidler = (r) => (r?.slaytlar || []).flatMap((x) => x.icerikler || []).some((i) => i.g?.gid);
function raporEkrani(s, id) {
  const { r, ay } = secim(s, id), v = r && goruntu(s, r), G = r && s.rpG?.[r.id];
  const eksik = s.ekip && s.rp?.marka !== s.marka.id || r && !G && gidler(v);
  if (eksik && !s.rpBekle) setTimeout(() => document.querySelector("[data-is=rpYukle]")?.click(), 0);
  setTimeout(() => {
    const y = () => sigdir(document.querySelectorAll(".rp-liste .rp-s"));
    y();
    document.fonts?.ready.then(y);
    slaytlariIzle([...document.querySelectorAll(".rp-liste .rp-s")], location.hash);
  }, 0);
  const gizliDugme = html`<button hidden data-is="rpYukle" data-id="${r?.id || ""}"></button>`;
  const sol = s.ekip ? ekipPaneli(s, r, ay) : musteriPaneli(s, r, v);
  const sag = v ? html`<div class="rp-liste">${v.slaytlar.map((x, n) => html`<div class="rp-levha" id="rp-${x.id}">${s.ekip ? html`<div class="levha-ad"><b>${n + 1} · ${SLAYT[x.id]}</b>${slaytEylem(r, x, n, v.slaytlar.length)}</div>` : ""}${slayt(x, v, G, n + 1)}</div>`)}</div>${html`<div class="sayfa rp-tablolar">${tablolar(v, 1)}</div>`}` : html`<div class="kuyu-bos"><div><p>${s.ekip ? `${ayAdi(ay)} raporu henüz hazırlanmadı.` : "Yayımlanan raporlar burada açılır."}</p></div></div>`;
  return html`<div class="iki acik rp">${gizliDugme}${sol}<section class="kuyu" aria-label="Rapor slaytları">${sag}</section></div>`;
}
var slaytEylem = (r, x, n, son) => {
  const b = (is, t, ek = "", ad2 = "") => html`<button class="${ad2 ? "simge" : "yazi"}" data-is="${is}" data-id="${r.id}" data-s="${x.id}" ${ham(ek)} ${ad2 ? ham(`aria-label="${SLAYT[x.id]} ${ad2}"`) : ""}>${t}</button>`;
  return html`<span class="rp-eylem">${x.id === "kapak" ? "" : html`${b("rpTasi", "↑", `data-y="-1" ${n < 2 ? "disabled" : ""}`, "yukarı")}${b("rpTasi", "↓", `data-y="1" ${n === son - 1 ? "disabled" : ""}`, "aşağı")}`}${x.id === "secim" ? b("rpSec", "Seçimi değiştir") : ""}${b("rpDuzenle", "Düzenle")}${x.id === "kapak" ? "" : b("rpGizle", "Gizle", 'data-v="1"')}</span>`;
};
var aylar = (s, secili, ek = []) => {
  const L = [...sirali(s), ...ek].sort((a, b) => b.ay.localeCompare(a.ay));
  return html`<nav class="rp-aylar" aria-label="Raporlar">${L.map((r) => html`<a href="${git2(s, "raporlar", r.id)}" ${r.id === secili ? ham('aria-current="page"') : ""} class="${s.ekip && r.durum !== "yayinda" ? "taslak" : ""}" ${s.ekip ? html`title="${r.durum === "yayinda" ? "Yayında" : r.durum ? "Taslak" : "Veri var"}"` : ""}>${kisaAy(r.ay)}${r.ay.slice(0, 4) === s.bugun.slice(0, 4) ? "" : " " + r.ay.slice(2, 4)}</a>`)}${s.ekip ? html`<button data-is="rpYeni" aria-label="Başka ay">+</button>` : ""}</nav>`;
};
var durum2 = (r) => html`<span class="durum ${r.durum === "yayinda" ? "d-yayinda" : ""}">${!r.durum ? "Veri var" : r.durum !== "yayinda" ? "Taslak" : degistiMi(r) ? "Yayında, değişiklik var" : "Yayında"}</span>`;
var sunDugmeleri = (ana) => html`<button class="dugme ${ana ? "ana" : ""}" data-is="rpSun">Tam ekran aç</button><button class="dugme" data-is="rpPdf">PDF</button>`;
var tablolar = (v, no2) => v?.tablo ? [
  v.tablo.aylar.length > 1 ? bolum(no2++, "Ay ay sayılar", html`<div class="rp-kaydir"><table><thead><tr><th>Ay</th>${["erisim", "goruntulenme", "etkilesim", "takipci"].map((k) => html`<th>${HESAP[k].ad}</th>`)}</tr></thead><tbody>${[...v.tablo.aylar].reverse().map((a) => html`<tr><th>${kisaAy(a.ay)} ${a.ay.slice(0, 4)}</th>${["erisim", "goruntulenme", "etkilesim", "takipci"].map((k) => html`<td>${a[k] == null ? "veri yok" : sayi(a[k])}</td>`)}</tr>`)}</tbody></table></div>`, `${v.tablo.aylar.length} ay`) : "",
  v.tablo.icerikler.length ? bolum(no2++, "Bütün gönderiler", html`<div class="rp-kaydir"><table><thead><tr><th>Gönderi</th>${["erisim", "etkilesim", "kaydetme", "paylasim"].map((k) => html`<th>${ICERIK[k]}</th>`)}</tr></thead><tbody>${v.tablo.icerikler.map((i) => html`<tr><th>${i.url ? html`<a href="${i.url}" target="_blank" rel="noopener">${i.baslik}</a>` : i.baslik}<small>${kisaTarih(i.tarih)} · ${TIP[i.tip]}</small></th>${["erisim", "etkilesim", "kaydetme", "paylasim"].map((k) => html`<td>${i.m[k] == null ? "–" : sayi(i.m[k])}</td>`)}</tr>`)}</tbody></table></div>`, `${v.tablo.icerikler.length} gönderi`) : ""
] : "";
function musteriPaneli(s, r, v) {
  if (!r) return html`<article class="sayfa panel"><header class="panel-ust">${geri(s)}<h1>Raporlar</h1><p class="soluk">İlk raporunuz yayımlandığında burada olacak.</p></header></article>`;
  return html`<article class="sayfa panel"><header class="panel-ust">${geri(s)}<div class="panel-ad"><h1>${ayAdi(r.ay)} raporu</h1></div>${s.raporlar.length > 1 ? aylar(s, r.id) : ""}<div class="araclar">${sunDugmeleri(true)}</div></header></article>`;
}
var yayimsizAylar = (s, r) => [...new Set(uygula(r.sonuc, r.duzen).flatMap((x) => x.id === "egilim" ? x.seriler : x.id === "ozet" && x.egri ? [x.egri] : []).flatMap((x) => x.noktalar).filter((n) => n.d != null && n.ay < r.ay && !s.raporlar.some((x) => x.ay === n.ay && x.durum === "yayinda")).map((n) => n.ay))].sort();
var ayListesi = (L) => L.map((a, n) => L[n + 1]?.slice(0, 4) === a.slice(0, 4) ? AYLAR[a.slice(5) - 1] : ayAdi(a)).join(", ");
function ekipPaneli(s, r, ay) {
  const K = s.rp?.marka === s.marka.id ? s.rp : null, kay = K?.aylar.find((x) => x.ay === ay), bag = K?.bag, S = r ? uygula(r.sonuc, r.duzen, { gizliler: true }) : [], deg = r && degistiMi(r), yayinda = r?.durum === "yayinda", id = r?.id || "";
  const verili = (K?.aylar || []).filter((a) => !s.raporlar.some((x) => x.ay === a.ay)).slice(0, 6).map((a) => ({ id: s.marka.id + ":" + a.ay, ay: a.ay }));
  let no2 = 1;
  const acikta = r ? yayimsizAylar(s, r) : [];
  const D = S.filter((x) => x.gizli && !["secim", "sutun"].includes(x.id)), sec = S.find((x) => x.id === "secim"), aliniyor = s.rpAliniyor === s.marka.id;
  const insta = !K ? html`<p class="soluk">Bakılıyor…</p>` : bag ? html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>@${bag.hesap}</b><small>${aliniyor ? "Son ayların verisi alınıyor…" : kay?.cekim && !kay.cekim.bitti ? "Veri yarım kaldı" : bag.gunluk ? `Son okuma ${kisaTarih(bag.gunluk)}` : "Bağlı"}</small></span></span><span class="deger"><button class="dugme" data-is="rpCek" data-ay="${ay}" ${aliniyor ? ham("disabled") : ""}>${kay?.cekim?.bitti ? "Yenile" : "Veriyi al"}</button></span></div>${bag.hata ? html`<p class="uyari">${bag.hata}</p><button class="dugme ana" data-is="${K.uygulama ? "rpInsta" : "rpBagla"}">Yeniden bağla</button>` : ""}` : html`<p>Bir kez bağlayın, rapor her ay kendiliğinden hazırlansın.</p><div class="araclar">${K.uygulama ? html`<button class="dugme ${r && !yayinda ? "" : "ana"}" data-is="rpInsta">Instagram ile bağlan</button><button class="dugme" data-is="rpDavet">Müşteriye link gönder</button>` : html`<button class="dugme ${r ? "" : "ana"}" data-is="rpUygulama">Instagram’ı kur</button>`}</div>`;
  return html`<article class="sayfa panel"><header class="panel-ust">${geri(s)}<div class="panel-ad"><h1>${ayAdi(ay)} raporu</h1>${r ? durum2(r) : ""}</div>${aylar(s, r?.id || s.marka.id + ":" + ay, verili)}
      <div class="araclar">${r ? html`${!yayinda || deg ? html`<button class="dugme ana" data-is="rpYayimla" data-id="${id}">${yayinda ? "Değişikliği yayımla" : "Yayımla"}</button>` : ""}${sunDugmeleri(false)}${yayinda ? html`<button class="dugme" data-is="rpKisa" data-id="${id}">Müşteriye gönder</button>` : ""}` : kay ? html`<button class="dugme ana" data-is="rpUret" data-ay="${ay}">Raporu hazırla</button>` : ""}</div>
      ${acikta.length && (!yayinda || deg) ? html`<small class="rp-acikta">Eğilim grafiği, raporu yayımlanmamış ${acikta.length > 1 ? "şu ayların toplamlarını" : "şu ayın toplamını"} da gösterir: ${ayListesi(acikta)}.</small>` : ""}</header>
    ${r?.sonuc.uyarilar.length ? html`<div class="rp-uyari"><b>Kontrol edin</b>${r.sonuc.uyarilar.map((u) => html`<p>${u}</p>`)}</div>` : ""}
    ${sec && (sec.gizli || !sec.icerikler.length) ? bolum(no2++, "Stüdyonun seçimi", sec.icerikler.length ? html`<button class="rp-secili" data-is="rpSec" data-id="${id}" aria-label="Seçimi değiştir">${sec.icerikler.map((i) => gorselKutu(i, s.rpG?.[id]))}</button>` : html`<p>Sayıdan bağımsız, gurur duyduğunuz en çok üç iş.</p><button class="dugme" data-is="rpSec" data-id="${id}">İşleri seç</button>`) : ""}
    ${bolum(no2++, "Instagram", insta)}
    ${K && (kay?.reklamlar?.length || bag?.reklam === false && K.uygulama) ? bolum(no2++, "Reklam", html`${(kay?.reklamlar || []).map((x) => html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>${x.ad}</b><small>${kisaTarih(x.bas)}${x.bit ? " – " + kisaTarih(x.bit) : ""} · ${para(x.harcama, x.para)}</small></span></span><span class="deger">${x.k === "meta" ? "" : html`<button class="yazi" data-is="rpReklamSil" data-ay="${ay}" data-r="${x.id}">Sil</button>`}<button class="dugme" data-is="rpReklam" data-ay="${ay}" data-r="${x.id}">Güncelle</button></span></div>`)}<button class="dugme" data-is="rpReklam" data-ay="${ay}">Reklam ekle</button>${bag?.reklam === false && K.uygulama ? html`<p class="soluk">Reklam sonuçları kendiliğinden gelsin isterseniz bir kez yeniden bağlanın; izin ekranında reklam hesabını da seçin.</p><button class="dugme" data-is="rpInsta">Reklam hesabını bağla</button>` : ""}`) : ""}
    ${r && (D.length || r.duzen.tabloGizli) ? bolum(no2++, "Eklenebilir slaytlar", html`<div class="rp-ekle">${D.map((x) => html`<button class="dugme" data-is="rpGizle" data-id="${id}" data-s="${x.id}" data-v="">+ ${SLAYT[x.id]}</button>`)}${r.duzen.tabloGizli ? html`<button class="dugme" data-is="rpTablo" data-id="${id}" data-v="">+ Ayrıntı tabloları</button>` : ""}</div>`) : ""}
    ${r && oneriBolumu(s, r) ? bolum(no2++, "Önerileri plana ekle", oneriBolumu(s, r), `${S.find((x) => x.id === "gelecek").cumleler.filter((c) => !c.gizli && c.plan).length}`) : ""}
    ${bolum(no2++, "Diğer", html`<div class="rp-diger">${r ? html`<button data-is="rpNotlar" data-id="${id}">Konuşma notları</button>${r.icNot ? html`<button data-is="rpNot" data-id="${id}">İç not</button>` : ""}<button data-is="rpUret" data-ay="${ay}">Yeniden hesapla</button>` : ""}<button data-is="rpCsv" data-ay="${ay}">Meta dosyası yükle (CSV)</button><button data-is="rpElle" data-ay="${ay}">Sayıları elle gir</button>${K && !kay?.reklamlar?.length ? html`<button data-is="rpReklam" data-ay="${ay}">Reklam ekle</button>` : ""}<button data-is="rpAyar">Rapor ayarı</button>${r && !r.duzen.tabloGizli ? html`<button data-is="rpTablo" data-id="${id}" data-v="1">Ayrıntı tablolarını müşteriden gizle</button>` : ""}${K?.sifreHazir ? html`${K.uygulama ? html`<button data-is="rpUygulama">Meta uygulaması</button>` : ""}${bag ? "" : html`<button data-is="rpBagla">Erişim anahtarıyla bağla</button>`}` : ""}${bag ? html`<button data-is="rpAyir">Instagram bağlantısını kaldır</button>` : ""}${yayinda ? html`<button data-is="rpGeri" data-id="${id}">Yayından kaldır</button>` : r ? html`<button data-is="rpSil" data-id="${id}">Taslağı sil</button>` : ""}</div>`)}
    ${kay ? bolum(no2++, "Gelen sayılar", html`<div class="rp-veri"><dl>${Object.keys(HESAP).filter((k) => kay.hesap[k]).map((k) => html`<div><dt>${HESAP[k].ad}</dt><dd>${sayi(kay.hesap[k].d)}<small>${KAYNAK[kay.hesap[k].k]}, ${kisaTarih(kay.hesap[k].z)}</small></dd></div>`)}<div><dt>Gönderi ve hikâye</dt><dd>${kay.icerik || "yok"}</dd></div></dl></div>`) : ""}
</article>`;
}
function oneriBolumu(s, r) {
  const g = uygula(r.sonuc, r.duzen).find((x) => x.id === "gelecek"), L = (g?.cumleler || []).filter((c) => c.plan?.length);
  if (!L.length) return null;
  const gecti = g.ay < s.bugun.slice(0, 7);
  return html`<p class="soluk">${gecti ? `${ayAdi(g.ay)} geride kaldı; öneriler artık plana eklenmez.` : `${ayAdi(g.ay)} planına taslak olarak girer.`}</p>${L.map((c) => {
    const I = (r.duzen.plan?.[c.id] || []).map((id) => s.icerikler.find((i) => i.id === id)).filter(Boolean);
    return html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>${c.metin}</b><small>${I.length ? I.map((i) => i.baslik + (i.tarih ? ", " + kisaTarih(i.tarih) : "")).join(" · ") : c.plan.map((p) => TIP[p.tip]).join(", ")}</small></span></span><span class="deger">${I.length ? html`<a class="dugme" href="#${s.marka.id}.icerik.${I[0].id}">Planda, aç</a>` : gecti ? "" : html`<button class="dugme" data-is="rpPlanla" data-id="${r.id}" data-c="${c.id}">Plana ekle</button>`}</span></div>`;
  })}`;
}
function kisaPencere(s, r, link) {
  const L = s.baglantilar;
  const m = (k) => `Merhaba${k?.ad && k.ad !== "Onaylayan" ? " " + k.ad : ""},

${s.marka.ad} için ${ayAdi(r.ay)} raporu hazır. Kısaca:

${kisaOzet(r.yayin.slaytlar).map((x) => "• " + x).join("\n")}${k ? `

Raporun tamamı:
${link(k)}#raporlar.${r.id}` : ""}`;
  pencere(html`<div class="form"><header><h2>Müşteriye gönder</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header>${L.length ? "" : html`<p class="uyari">Bu markanın müşteri linki yok; mesaj linksiz gider.</p>`}
    ${L.length > 1 ? html`<div class="alan"><label for="rp-kisi">Kime</label><select id="rp-kisi">${L.map((x, i) => html`<option value="${i}">${x.ad}</option>`)}</select></div>` : ""}
    <div class="alan"><label for="rp-mesaj">Mesaj</label><textarea id="rp-mesaj" rows="13">${m(L[0])}</textarea></div>
    <footer><span class="bosluk"></span><button class="dugme" data-kopya>Kopyala</button><a class="dugme ana" target="_blank" rel="noopener" data-wa>WhatsApp’ta aç</a></footer></div>`, { acildi(d) {
    const t = d.querySelector("textarea"), w = d.querySelector("[data-wa]"), g = () => {
      w.href = "https://wa.me/?text=" + encodeURIComponent(t.value);
    };
    g();
    t.oninput = g;
    d.querySelector("select")?.addEventListener("change", (e) => {
      t.value = m(L[e.target.value]);
      g();
    });
    d.querySelector("[data-kopya]").onclick = () => kopyala(t.value);
  } });
}
function notPenceresi(s, r) {
  const v = goruntu(s, r), K = konusmaNotlari(v.slaytlar), t = v.slaytlar.filter((x) => K[x.id]).map((x) => `${v.slaytlar.indexOf(x) + 1}. ${SLAYT[x.id]}${x.cumleler?.length && x.id !== "gelecek" ? `: ${x.cumleler[0].oz || x.cumleler[0].metin}` : ""}
${K[x.id].soyle}${K[x.id].soru ? `
Sorulursa: ${K[x.id].soru}` : ""}`).join("\n\n");
  pencere(html`<div class="form"><header><h2>Konuşma notları</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">Yalnız ekip görür. Kopyalayıp telefonunuzda açın; ekranınızı paylaşırken bu pencereyi kapatın.</p><div class="alan"><label for="rp-notlar">${ayAdi(r.ay)}</label><textarea id="rp-notlar" rows="16" readonly>${t}</textarea></div><footer><span class="bosluk"></span><button class="dugme ana" data-kopya>Kopyala</button></footer></div>`, { acildi(d) {
    d.querySelector("[data-kopya]").onclick = () => kopyala(t);
  } });
}
function sun(s, r) {
  const v = goruntu(s, r), once = document.activeElement, d = document.createElement("dialog");
  d.className = "rp-sunum";
  d.setAttribute("aria-label", ayAdi(v.ay) + " raporu, sunum");
  d.innerHTML = html`<div class="rp-sahne" tabindex="-1"><div class="rp-film">${slaytHtml(v, s.rpG?.[r.id])}</div><nav><button data-y="-1" aria-label="Önceki slayt">←</button><span class="rp-sayac" aria-live="polite"></span><button data-y="1" aria-label="Sonraki slayt">→</button><button data-kapat aria-label="Sunumu kapat">×</button></nav></div>`.s;
  for (const i of d.querySelectorAll("img")) i.loading = "eager";
  document.body.append(d);
  d.showModal();
  geriYeri();
  const sahne2 = d.firstElementChild, film = sahne2.firstElementChild, L = [...film.children], dikey = () => matchMedia("(max-width:720px)").matches;
  let n = 0, bas = null;
  const goster = (y) => {
    n = Math.max(0, Math.min(L.length - 1, y));
    L.forEach((x, k) => {
      x.classList.toggle("acik", k === n);
      if (k === n) sigdir([x]);
      x.inert = !dikey() && k !== n;
    });
    d.querySelector(".rp-sayac").textContent = `${n + 1} / ${L.length}`;
    if (dikey()) L[n].scrollIntoView({ block: "start" });
  };
  const kapat = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {
    });
    d.close();
    d.remove();
    removeEventListener("resize", yenile);
    (once?.isConnected ? once : document.querySelector("[data-is=rpSun]"))?.focus({ preventScroll: true });
  };
  const yenile = () => goster(n), git22 = (y) => {
    const o = n;
    goster(n + y);
    if (n !== o && !dikey()) slaytGir(L[n], y);
  };
  d.addEventListener("keydown", (e) => {
    const y = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, " ": 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (e.key === " " && e.target.closest("button,a")) return;
    if (y) {
      e.preventDefault();
      git22(y);
    } else if (e.key === "Home") goster(0);
    else if (e.key === "End") goster(L.length - 1);
    else if (e.key === "f") tam();
  });
  for (const ad2 of ["cancel", "gerigel"]) d.addEventListener(ad2, (e) => {
    e.preventDefault();
    kapat();
  });
  d.addEventListener("click", (e) => {
    e.stopPropagation();
    const b = e.target.closest("button");
    if (b?.dataset.y) git22(+b.dataset.y);
    else if (b) kapat();
    else if (!dikey() && !e.target.closest("a")) git22(e.clientX < innerWidth / 3 ? -1 : 1);
  });
  sahne2.addEventListener("touchstart", (e) => {
    bas = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null;
  }, { passive: true });
  sahne2.addEventListener("touchend", (e) => {
    if (!bas || dikey()) return;
    const x = e.changedTouches[0].clientX - bas[0], y = e.changedTouches[0].clientY - bas[1];
    bas = null;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y)) {
      e.preventDefault();
      git22(x < 0 ? 1 : -1);
    }
  });
  film.addEventListener("scroll", () => {
    if (!dikey()) return;
    const y = film.scrollTop + film.clientHeight / 2, k = L.filter((x) => x.offsetTop <= y).length - 1;
    if (k >= 0 && k !== n) {
      n = k;
      d.querySelector(".rp-sayac").textContent = `${n + 1} / ${L.length}`;
    }
  }, { passive: true });
  let sayac;
  const nav = d.querySelector("nav"), uyan = () => {
    nav.classList.remove("uyku");
    clearTimeout(sayac);
    sayac = setTimeout(() => nav.classList.add("uyku"), 2200);
  };
  for (const ad2 of ["pointermove", "pointerdown", "focusin"]) d.addEventListener(ad2, uyan);
  uyan();
  let tamdi = false;
  const tam = () => sahne2.requestFullscreen?.().then(() => {
    tamdi = true;
  }).catch(() => {
  });
  sahne2.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && tamdi && d.open) kapat();
  });
  addEventListener("resize", yenile);
  goster(0);
  if (dikey()) slaytlariIzle(L, "sunum" + Date.now());
  else slaytGir(L[0], 1);
  sahne2.focus();
  if (!dikey()) tam();
}
var baskiHazirla = null;
if (typeof addEventListener === "function") {
  addEventListener("beforeprint", () => {
    const L = document.querySelectorAll("main .rp-liste .rp-s");
    if (!L.length) return;
    document.querySelector(".rp-baski")?.remove();
    const k = document.createElement("div");
    k.className = "rp-baski";
    for (const x of L) k.append(x.cloneNode(true));
    document.body.append(k);
    document.documentElement.classList.add("rp-basiliyor");
    baskiHazirla = document.title;
  });
  addEventListener("afterprint", () => {
    document.querySelector(".rp-baski")?.remove();
    document.documentElement.classList.remove("rp-basiliyor");
    if (baskiHazirla) document.title = baskiHazirla;
    baskiHazirla = null;
  });
}
function csvPenceresi({ s, cagir: cagir2, yenile }, ay, bitti) {
  let T = [], son = null, esleme = null;
  const hat = s.marka.raporAyar?.esleme || {};
  const ciz = (d) => {
    const y = d.querySelector(".rp-csv"), ana = d.querySelector(".ana");
    son = null;
    ana.disabled = true;
    if (!T.length) {
      y.innerHTML = "";
      return;
    }
    const P = [];
    for (const { ad: ad2, tablo } of T) {
      const ic = icerikOku(tablo, { ay, hatirlanan: hat, esleme: esleme?.[ad2] }), g = gunlukOku(tablo, ay);
      P.push({ ad: ad2, tablo, ic: ic.icerikler.length || Object.keys(ic.esleme).length > 3 && !Object.keys(g.hesap).length || esleme?.[ad2] ? ic : null, g });
    }
    son = P;
    const n = P.reduce((a, p) => a + (p.ic?.icerikler.length || 0), 0), hs = Object.assign({}, ...P.map((p) => p.g.hesap));
    ana.disabled = !n && !Object.keys(hs).length;
    y.innerHTML = html`${P.map((p) => {
      const I = p.ic?.icerikler || [], A = {};
      for (const i of I) A[i.tarih.slice(0, 7)] = (A[i.tarih.slice(0, 7)] || 0) + 1;
      const sf = p.ic && p.ic.icerikler.length && !I.some((i) => Object.keys(i.m).length);
      return html`<div class="rp-dosya"><b>${p.ad}</b>${p.ic ? html`<p>${I.length} gönderi okundu${Object.keys(A).length ? ": " + Object.entries(A).sort().map(([a, k]) => `${ayAdi(a)} ${k}`).join(", ") : ""}.</p>${p.ic.atlanan.tarihsiz ? html`<p class="uyari">${p.ic.atlanan.tarihsiz} satırın tarihi okunamadı, alınmayacak.</p>` : ""}${p.ic.atlanan.facebook ? html`<p>${p.ic.atlanan.facebook} Facebook satırı atlandı.</p>` : ""}${p.ic.tarihBelirsiz ? html`<p class="uyari">Tarihler gün/ay ya da ay/gün olabilir; aşağıdaki dağılımı kontrol edin.</p>` : ""}${sf ? html`<p class="uyari">Sayı sütunları tanınmadı. Aşağıda hangi sütunun ne olduğunu seçin.</p>` : ""}
        <details ${sf || !I.length || esleme?.[p.ad] ? ham("open") : ""}><summary>Dosyadaki sütunlar</summary><div class="alanlar">${Object.entries(ALANLAR).map(([k, t]) => html`<div class="alan yarim"><label>${t}<select data-dosya="${p.ad}" data-alan="${k}"><option value="">Dosyada yok</option>${p.ic.basliklar.map((b, m) => b ? html`<option value="${m}" ${p.ic.esleme[k] === m ? ham("selected") : ""}>${b}</option>` : "")}</select></label></div>`)}</div></details>` : ""}
        ${Object.keys(p.g.hesap).length ? html`<p>Hesap değerleri: ${Object.entries(p.g.hesap).map(([k, v]) => `${HESAP[k].ad} ${sayi(v)}`).join(", ")}.</p>` : ""}${p.g.atlanan.length ? html`<p class="soluk">Alınmayan: ${p.g.atlanan.join(", ")}. Günlük erişim toplanamaz; aylık erişimi elle girin.</p>` : ""}${!p.ic && !Object.keys(p.g.hesap).length ? html`<p class="uyari">Bu dosyada ${ayAdi(ay)} için okunabilir veri bulunamadı.</p>` : ""}</div>`;
    })}`.s;
  };
  pencere(html`<form class="form"><header><h2>Meta dosyası yükle</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header>
    <p class="soluk">Meta Business Suite → İstatistikler → İçerik → Dışa aktar. Birden çok dosya seçebilirsiniz; satırlar kendi ayına yerleşir.</p>
    <input type="file" accept=".csv,.tsv,.txt,text/csv" multiple aria-label="CSV dosyaları"><div class="rp-csv" aria-live="polite"></div><p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana" disabled>Kaydet ve raporu hazırla</button></footer></form>`, { sinif: "rp-csv-pencere", acildi(d, kapat) {
    const h = d.querySelector(".form-hata");
    d.querySelector("input[type=file]").onchange = async (e) => {
      h.textContent = "";
      esleme = null;
      try {
        T = await Promise.all([...e.target.files].map(async (f) => {
          if (f.size > 4e6) throw new Error(f.name + " çok büyük (en çok 4 MB).");
          if (/\.xlsx?$/i.test(f.name)) throw new Error("Excel dosyasını CSV olarak kaydedip yükleyin.");
          return { ad: f.name, tablo: tabloCoz(baytCoz(await f.arrayBuffer())) };
        }));
        ciz(d);
      } catch (x) {
        T = [];
        ciz(d);
        h.textContent = x.message;
      }
    };
    d.addEventListener("change", (e) => {
      const { dosya, alan } = e.target.dataset;
      if (!alan) return;
      const p = son.find((x) => x.ad === dosya);
      esleme = { ...esleme, [dosya]: { ...p.ic.esleme } };
      if (e.target.value === "") delete esleme[dosya][alan];
      else esleme[dosya][alan] = +e.target.value;
      ciz(d);
    });
    d.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      const ana = d.querySelector(".ana");
      ana.disabled = true;
      h.textContent = "";
      try {
        const icerikler = son.flatMap((p) => p.ic?.icerikler || []), hesap = Object.assign({}, ...son.map((p) => p.g.hesap));
        const y = await cagir2("POST", "rapor/veri", { marka: s.marka.id, ay, k: "csv", icerikler, hesap });
        if (esleme) {
          const m = { ...hat };
          for (const p of son) if (esleme[p.ad]) {
            const oto = eslemeBul(p.ic.basliklar);
            for (const [k, i] of Object.entries(p.ic.esleme)) if (oto[k] !== i) m[sade(p.ic.basliklar[i])] = k;
          }
          await cagir2("PUT", "marka/" + s.marka.id, { raporAyar: { ...s.marka.raporAyar, esleme: m } });
        }
        await bitti(y);
        kapat();
      } catch (x) {
        h.textContent = x.message;
        ana.disabled = false;
      }
    };
  } });
}
var tazele = async (o) => {
  o.s.rp = null;
  await o.yenile();
};
async function hazirla(o, ay) {
  const r = await o.cagir("POST", "rapor/uret", { marka: o.s.marka.id, ay });
  if (o.s.rpG) delete o.s.rpG[r.id];
  await tazele(o);
  o.git("raporlar", r.id);
  return r;
}
var duzenle = async (o, id, v) => {
  o.koy("raporlar", await o.cagir("PUT", "rapor/" + id, v));
  o.ciz();
};
async function cek(o, marka, ay, ara) {
  let y, son = Infinity;
  for (let n = 0; n < 12; n++) {
    y = await o.cagir("POST", "rapor/cek", { marka, ay });
    if (y.bitti || n > 1 && y.kalan >= son) break;
    son = y.kalan || Infinity;
    ara?.(y);
  }
  return y;
}
async function gecmisiAl(o, m) {
  const { s } = o, buAy = s.bugun.slice(0, 7), L = s.rp.bag.gecmis, burada = () => s.marka?.id === m;
  s.rpAliniyor = m;
  if (burada()) o.ciz();
  let tamam = true;
  try {
    for (const ay of L) {
      const y = await cek(o, m, ay);
      if (!y.bitti) {
        tamam = false;
        break;
      }
    }
    if (tamam && burada() && L.includes(ayKay(buAy, -1)) && !s.raporlar.some((x) => x.ay === ayKay(buAy, -1))) {
      await o.cagir("POST", "rapor/uret", { marka: m, ay: ayKay(buAy, -1) });
      bildir(`${ayAdi(ayKay(buAy, -1))} raporu hazır`);
    }
  } catch (e) {
    tamam = false;
    bildir(e.message, true);
  }
  if (tamam) s.rpAliniyor = null;
  if (burada()) {
    const K = await o.cagir("GET", "rapor/kaynak/" + m).catch(() => null);
    if (K) s.rp = { marka: m, ...K };
    await o.yenile();
  }
  if (!tamam) {
    s.rpAliniyor = "durdu";
    if (burada()) o.ciz();
  }
}
function secPenceresi(o, r) {
  const K = [...new Map(r.sonuc.slaytlar.filter((x) => ["kapsam", "iyiler"].includes(x.id)).flatMap((x) => x.icerikler || []).map((i) => [i.id, i])).values()], G = o.s.rpG?.[r.id];
  let sec = (r.duzen.secim || []).filter((x) => K.some((i) => i.id === x.id)).map((x) => ({ ...x }));
  pencere(html`<form class="form"><header><h2>Stüdyonun seçimi</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">En çok üç iş. Raporda sayı görünmez.</p><div class="rp-secici">${K.map((i) => html`<button type="button" data-i="${i.id}" aria-pressed="false" aria-label="${i.baslik}">${gorselKutu(i, G)}<i></i></button>`)}</div><div class="rp-neden"></div><p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">Kaydet</button></footer></form>`, { sinif: "rp-csv-pencere", acildi(d, kapat) {
    const h = d.querySelector(".form-hata"), yaz2 = () => {
      d.querySelectorAll("[data-i]").forEach((b) => {
        const n = sec.findIndex((x) => x.id === b.dataset.i);
        b.setAttribute("aria-pressed", n >= 0);
        b.querySelector("i").textContent = n >= 0 ? n + 1 : "";
      });
      d.querySelector(".rp-neden").innerHTML = html`${sec.map((x, n) => html`<div class="alan"><label for="rp-n${n}">${n + 1} · ${K.find((i) => i.id === x.id).baslik}</label><input id="rp-n${n}" data-n="${n}" maxlength="160" value="${x.neden}" placeholder="Neden bu iş? Tek cümle"></div>`)}`.s;
    };
    d.addEventListener("click", (e) => {
      const b = e.target.closest("[data-i]");
      if (!b) return;
      const n = sec.findIndex((x) => x.id === b.dataset.i);
      h.textContent = "";
      if (n >= 0) sec.splice(n, 1);
      else if (sec.length < 3) sec.push({ id: b.dataset.i, neden: "" });
      else {
        h.textContent = "En çok üç iş seçebilirsiniz.";
        return;
      }
      yaz2();
    });
    d.addEventListener("input", (e) => {
      if (e.target.dataset.n) sec[e.target.dataset.n].neden = e.target.value;
    });
    d.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      const ana = d.querySelector(".ana");
      ana.disabled = true;
      try {
        await duzenle(o, r.id, { secim: sec, ...sec.length && r.duzen.gizli?.secim ? { gizli: { secim: false } } : {} });
        kapat();
      } catch (x) {
        h.textContent = x.message;
        ana.disabled = false;
      }
    };
    yaz2();
  } });
}
var tazelenen = /* @__PURE__ */ new Set();
var eskidi = (s, r) => s.ekip && !s.demo && r.durum !== "yayinda" && !tazelenen.has(r.id) && r.sonuc && (r.sonuc.motor !== MOTOR || (s.rp?.aylar || []).some((a) => a.ay <= r.ay && a.cekim?.bitti && a.cekim.zaman > r.sonuc.uretim));
async function kucult(o, marka, G) {
  for (const [gid, g] of Object.entries(G)) if (g.length > 45e4) try {
    const i = new Image();
    i.src = g;
    await i.decode();
    const n = Math.min(1, 1080 / i.naturalWidth), t = document.createElement("canvas");
    t.width = Math.round(i.naturalWidth * n);
    t.height = Math.round(i.naturalHeight * n);
    t.getContext("2d").drawImage(i, 0, 0, t.width, t.height);
    const y = t.toDataURL("image/jpeg", 0.84);
    if (y.length < g.length * 0.8) await o.cagir("POST", "rapor/gorsel", { marka, gid, g: y });
  } catch {
  }
}
var raporEylem = {
  rpSec(o, b) {
    secPenceresi(o, o.bul("raporlar", b.dataset.id));
  },
  async rpInsta(o, b) {
    b.disabled = true;
    try {
      const y = await o.cagir("POST", "rapor/davet", { marka: o.s.marka.id });
      if (y.bagli) {
        await tazele(o);
        bildir(`@${y.bagli} bağlandı`);
      } else location.href = y.yol;
    } catch (e) {
      b.disabled = false;
      throw e;
    }
  },
  async rpDavet({ s, cagir: cagir2 }) {
    const { yol } = await cagir2("POST", "rapor/davet", { marka: s.marka.id, musteri: true }), m = `Merhaba,

${s.marka.ad} için aylık raporları doğrudan Instagram verisinden hazırlayabilmemiz için hesabınızı bir kez bağlamanız yeterli. Yalnız istatistikleri okuruz; paylaşım yapamayız, mesajlarınızı göremeyiz.

${location.origin}${yol}`;
    pencere(html`<div class="form"><header><h2>Müşteri bağlasın</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">Link 7 gün geçerlidir.</p><div class="alan"><label for="rp-davet">Mesaj</label><textarea id="rp-davet" rows="9">${m}</textarea></div><footer><span class="bosluk"></span><button class="dugme" data-kopya>Kopyala</button><a class="dugme ana" target="_blank" rel="noopener" data-wa>WhatsApp’ta aç</a></footer></div>`, { acildi(d) {
      const t = d.querySelector("textarea"), w = d.querySelector("[data-wa]"), g = () => {
        w.href = "https://wa.me/?text=" + encodeURIComponent(t.value);
      };
      g();
      t.oninput = g;
      d.querySelector("[data-kopya]").onclick = () => kopyala(t.value);
    } });
  },
  rpUygulama(o) {
    if (o.s.rp && !o.s.rp.sifreHazir) return bildir("Önce sunucuda IG_SIFRE tanımlanmalı: docs/RAPOR.md", true);
    o.form({
      baslik: "Meta uygulaması",
      not: "Bir kez kurulur, bütün markalarda kullanılır. Meta’da: Use cases → Instagram → API setup with Unified login. Dönüş adresini orada Redirect URL alanına kaydedin.",
      alanlar: [{ ad: "donus", etiket: "Dönüş adresi (redirect URI)", deger: location.origin + "/ig/donus" }, { ad: "kimlik", etiket: "App ID", zorunlu: 1, ipucu: "App settings → Basic" }, { ad: "gizli", etiket: "App secret", tip: "password", zorunlu: 1, ipucu: "Aynı sayfada. Şifreli saklanır, bir daha gösterilmez." }, { ad: "ayar", etiket: "Configuration ID", ipucu: "Create new configuration deyince çıkan numara. Yalnız eski tip uygulamada (Instagram login) boş bırakın." }],
      async kaydet(v) {
        await o.cagir("POST", "rapor/uygulama", { kimlik: v.kimlik, gizli: v.gizli, ayar: v.ayar });
        await tazele(o);
        bildir("Kaydedildi. Artık markaları bağlayabilirsiniz.");
      }
    });
  },
  async rpYukle(o, b) {
    const { s, cagir: cagir2, ciz, bul } = o;
    if (s.rpBekle) return;
    s.rpBekle = true;
    const m = s.marka.id, id = b.dataset.id;
    try {
      if (s.ekip && s.rp?.marka !== m) {
        const y = await cagir2("GET", "rapor/kaynak/" + m);
        s.rp = { marka: m, ...y };
      }
      const r = id && bul("raporlar", id);
      if (r && !s.rpG?.[id]) {
        const g = gidler(goruntu(s, r)) ? await cagir2("GET", `rapor/${id}/gorseller`) : {};
        s.rpG = { ...s.rpG, [id]: g };
        if (s.ekip) kucult(o, m, g);
      }
      if (r && eskidi(s, r)) {
        tazelenen.add(id);
        await cagir2("POST", "rapor/uret", { marka: m, ay: r.ay });
        delete s.rpG[id];
        if (s.marka?.id === m) await o.yenile();
      }
    } catch (e) {
      bildir(e.message, true);
      if (s.ekip && s.rp?.marka !== m) s.rp = { marka: m, sifreHazir: false, bag: null, aylar: [] };
      if (id) s.rpG = { ...s.rpG, [id]: s.rpG?.[id] || {} };
    } finally {
      s.rpBekle = false;
    }
    if (s.marka?.id === m && s.yol[0] === "raporlar") ciz();
    if (s.ekip && s.rp?.marka === m && s.rp.bag?.gecmis?.length && !s.rp.bag.hata && !s.rpAliniyor) gecmisiAl(o, m);
  },
  rpSun({ s }) {
    const { r } = secim(s, s.yol[1]);
    if (r) sun(s, r);
  },
  // Görseller hazırsa beklenmez: iPhone yazdırmayı dokunuştan hemen sonra ister.
  async rpPdf() {
    const I = [...document.querySelectorAll(".rp-liste img")];
    for (const i of I) i.loading = "eager";
    if (I.some((i) => !i.complete)) await Promise.race([Promise.all(I.map((i) => i.decode().catch(() => {
    }))), new Promise((t) => setTimeout(t, 8e3))]);
    print();
  },
  rpYeni({ s, form: form2, git: git3 }) {
    form2({ baslik: "Hangi ay?", dugme: "Aç", alanlar: [{ ad: "ay", etiket: "Ay", tip: "month", deger: ayKay(s.bugun.slice(0, 7), -1), zorunlu: 1 }], kaydet(v) {
      if (!/^\d{4}-\d\d$/.test(v.ay)) throw new Error("Ayı 2026-11 gibi yazın.");
      if (v.ay > s.bugun.slice(0, 7)) throw new Error("Gelecek ay için rapor hazırlanamaz.");
      git3("raporlar", s.marka.id + ":" + v.ay);
    } });
  },
  rpBagla(o) {
    const { s, cagir: cagir2, form: form2 } = o, ay = secim(s, s.yol[1]).ay;
    form2({
      baslik: "Erişim anahtarıyla bağla",
      not: "Meta’da bu hesap için üretilen anahtarı yapıştırın. Şifreli saklanır, bir daha gösterilmez.",
      dugme: "Bağla",
      alanlar: [{ ad: "anahtar", etiket: "Erişim anahtarı", tip: "password", zorunlu: 1 }, { ad: "yine", etiket: "Hesap adı markadakiyle aynı değilse", tip: "secim", secenek: [["", "Bağlama, beni uyar"], ["1", "Yine de bağla"]] }],
      async kaydet(v) {
        const y = await cagir2("POST", "rapor/bagla", { marka: s.marka.id, anahtar: v.anahtar, yine: !!v.yine });
        await tazele(o);
        bildir(`@${y.hesap} bağlandı. ${ayAdi(ay)} verisini alabilirsiniz.`);
      }
    });
  },
  async rpAyir(o, b) {
    if (!b.dataset.emin) {
      b.dataset.emin = 1;
      b.textContent = "Emin misiniz? Alınmış veriler kalır";
      return;
    }
    await o.cagir("POST", "rapor/ayir", { marka: o.s.marka.id });
    await tazele(o);
    bildir("Bağlantı kaldırıldı");
  },
  async rpCek(o, b) {
    const ay = b.dataset.ay;
    b.disabled = true;
    b.textContent = "Alınıyor…";
    try {
      const y = await cek(o, o.s.marka.id, ay, (y2) => {
        b.textContent = y2.kalan ? `${y2.kalan} gönderi kaldı…` : "Alınıyor…";
      });
      await hazirla(o, ay);
      bildir(y.bitti ? `${ayAdi(ay)} verisi alındı, rapor hazır` : "Verinin bir bölümü alındı; biraz sonra tekrar deneyin", !y.bitti);
    } catch (e) {
      await tazele(o);
      throw e;
    }
  },
  rpCsv(o, b) {
    const ay = b.dataset.ay;
    csvPenceresi(o, ay, async (y) => {
      await hazirla(o, y.aylar.includes(ay) ? ay : y.aylar.at(-1));
      bildir("Veri eklendi, rapor hazır");
    });
  },
  rpElle(o, b) {
    const ay = b.dataset.ay, h = o.s.rp?.aylar?.find((x) => x.ay === ay)?.hesap || {};
    o.form({
      baslik: `${ayAdi(ay)}: elle giriş`,
      not: "Bilmediğiniz alanı boş bırakın; boş alan sıfır sayılmaz. Elle girilen değerin üzerine Instagram ya da CSV yazmaz.",
      dugme: "Kaydet ve raporu hazırla",
      alanlar: ["takipci", "erisim", "goruntulenme", "etkilesim", "begeni", "yorum", "kaydetme", "paylasim", "profil", "linkTik", "yeniTakip", "birakan", ...PAY].map((k) => ({ ad: k, etiket: HESAP[k].ad, yarim: 1, deger: h[k]?.d ?? "", ipucu: h[k] ? KAYNAK[h[k].k] : PAY.includes(k) ? "Yüzde de yazabilirsiniz: %72,4" : HESAP[k].ipucu })),
      async kaydet(_, d, f) {
        const hesap = {};
        for (const [k, v] of Object.entries(f)) {
          if (!v.trim()) {
            hesap[k] = null;
            continue;
          }
          hesap[k] = sayiCoz(v);
          if (PAY.includes(k) && /%/.test(v) && hesap[k] != null) {
            const t = sayiCoz(f.goruntulenme);
            if (t == null) throw new Error("Yüzde yazmak için Görüntülenme alanını da doldurun.");
            hesap[k] = Math.round(t * hesap[k] / 100);
          }
          if (hesap[k] == null) throw new Error(`${HESAP[k].ad}: “${v}” sayı olarak okunamadı. Örneğin 1250 yazın.`);
        }
        if (!Object.keys(hesap).length) return;
        await o.cagir("POST", "rapor/veri", { marka: o.s.marka.id, ay, k: "elle", hesap });
        await hazirla(o, ay);
        bildir("Kaydedildi, rapor hazır");
      }
    });
  },
  /** Reklam sonucu elle girilir. Aynı reklam sonra yeniden kaydedilince o günün okuması eklenir, grafik kendiliğinden çizilir. */
  rpReklam(o, b) {
    const { s } = o, ay = b.dataset.ay, r = (s.rp?.aylar?.find((x) => x.ay === ay)?.reklamlar || []).find((x) => x.id === b.dataset.r) || { m: {} }, yaz2 = (v) => v == null ? "" : String(v).replace(".", ","), oku = (v, ad2) => {
      if (!String(v || "").trim()) return null;
      const n = sayiCoz(v);
      if (n == null) throw new Error(`${ad2}: “${v}” sayı olarak okunamadı.`);
      return n;
    };
    const I = s.icerikler.filter((i) => i.durum === "yayinda" && i.ay <= ay && i.ay >= ayKay(ay, -3)).sort((a, c) => (c.tarih || c.ay).localeCompare(a.tarih || a.ay));
    o.form({
      baslik: r.id ? "Reklamı güncelle" : "Reklam ekle",
      not: "Instagram’da Reklamları yönet ekranındaki sayıları yazın. Reklam sürerken arada güncellerseniz raporda gelişimi de çizilir.",
      dugme: "Kaydet ve raporu hazırla",
      alanlar: [
        { ad: "ad", etiket: "Reklamın adı", deger: r.ad, ornek: "Yaz koleksiyonu", zorunlu: 1, yarim: 1 },
        { ad: "icerik", etiket: "Öne çıkarılan gönderi", tip: "secim", secenek: [["", "Seçilmedi"], ...I.map((i) => [i.id, i.baslik])], deger: r.icerik || "", yarim: 1 },
        { ad: "bas", etiket: "Başlangıç", tip: "date", deger: r.bas, zorunlu: 1, yarim: 1 },
        { ad: "bit", etiket: "Bitiş", tip: "date", deger: r.bit, yarim: 1 },
        { ad: "harcama", etiket: "Harcanan", deger: yaz2(r.harcama), ornek: "1.250", zorunlu: 1, yarim: 1 },
        { ad: "para", etiket: "Para birimi", tip: "secim", secenek: Object.entries(PARA), deger: r.para || "USD", yarim: 1 },
        { ad: "butce", etiket: "Bütçe", deger: yaz2(r.butce), yarim: 1 },
        ...["goruntulenme", "erisim", "profil", "takip", "tik", "mesaj"].map((k) => ({ ad: k, etiket: REKLAM[k].ad, deger: r.m[k] ?? "", yarim: 1 }))
      ],
      async kaydet(v, d, f) {
        const m = {};
        for (const k of Object.keys(REKLAM)) {
          const n = oku(f[k], REKLAM[k].ad);
          if (n != null) m[k] = n;
        }
        await o.cagir("POST", "rapor/reklam", { marka: s.marka.id, ay, reklam: { ...r.id ? { id: r.id } : {}, ad: f.ad, icerik: f.icerik || null, bas: f.bas, bit: f.bit || null, para: f.para, harcama: oku(f.harcama, "Harcanan"), butce: oku(f.butce, "Bütçe"), m } });
        await hazirla(o, ay);
        bildir("Reklam rapora eklendi");
      }
    });
  },
  async rpReklamSil(o, b) {
    if (!b.dataset.emin) {
      b.dataset.emin = 1;
      b.textContent = "Emin misiniz?";
      return;
    }
    await o.cagir("POST", "rapor/reklam", { marka: o.s.marka.id, ay: b.dataset.ay, sil: b.dataset.r });
    await hazirla(o, b.dataset.ay);
    bildir("Reklam silindi");
  },
  async rpUret(o, b) {
    await hazirla(o, b.dataset.ay);
    bildir("Rapor hazır. Okuyup düzenleyin, sonra yayımlayın.");
  },
  rpKisa(o, b) {
    const r = o.bul("raporlar", b.dataset.id);
    if (r?.yayin) kisaPencere(o.s, r, o.link);
  },
  rpNotlar(o, b) {
    const r = o.bul("raporlar", b.dataset.id);
    if (o.s.ekip && r) notPenceresi(o.s, r);
  },
  async rpPlanla(o, b) {
    const { s, cagir: cagir2 } = o, id = b.dataset.id, r = o.bul("raporlar", id), g = uygula(r.sonuc, r.duzen).find((x) => x.id === "gelecek"), c = g.cumleler.find((x) => x.id === b.dataset.c);
    b.disabled = true;
    const kaynak = `${ayAdi(r.ay)} raporundan: ${c.metin} ${c.dayanak || ""}`.trim();
    await o.yenile();
    const var_ = s.icerikler.filter((i) => i.ay === g.ay && i.icNot === kaynak);
    const { icerikler } = var_.length ? { icerikler: var_ } : await cagir2("POST", `marka/${s.marka.id}/toplu`, { satirlar: c.plan.map((p) => ({ baslik: p.baslik, tip: p.tip, ay: g.ay, ...p.sutun ? { sutun: p.sutun } : {}, ...p.tarih > s.bugun ? { tarih: p.tarih } : {}, platform: ["Instagram"], icNot: kaynak })) });
    o.koy("raporlar", await cagir2("PUT", "rapor/" + id, { plan: { [c.id]: icerikler.map((i) => i.id) } }));
    await o.yenile();
    bildir(`${ayAdi(g.ay)} planına ${icerikler.length} taslak eklendi`);
  },
  async rpGizle(o, b) {
    await duzenle(o, b.dataset.id, { gizli: { [b.dataset.s]: !!b.dataset.v } });
  },
  async rpTablo(o, b) {
    await duzenle(o, b.dataset.id, { tabloGizli: !!b.dataset.v });
  },
  async rpTasi(o, b) {
    const r = o.bul("raporlar", b.dataset.id), L = uygula(r.sonuc, r.duzen, { gizliler: true }).map((x) => x.id).filter((x) => x !== "kapak"), n = L.indexOf(b.dataset.s), y = n + +b.dataset.y;
    if (y < 0 || y >= L.length) return;
    [L[n], L[y]] = [L[y], L[n]];
    await duzenle(o, r.id, { sira: L });
  },
  rpDuzenle(o, b) {
    const r = o.bul("raporlar", b.dataset.id), id = b.dataset.s, x = uygula(r.sonuc, r.duzen, { gizliler: true }).find((y) => y.id === id), asil = Object.fromEntries((r.sonuc.slaytlar.find((y) => y.id === id).cumleler || []).map((c) => [c.id, soz(c)])), C = x.y === 2 && id !== "gelecek" ? (x.cumleler || []).slice(0, 1) : x.cumleler || [], baslikli = ["kapak", "gelecek", "secim"].includes(id);
    o.form({
      baslik: SLAYT[id],
      not: C.length > 1 ? "Boş bıraktığınız cümle gösterilmez." : null,
      alanlar: [...baslikli ? [{ ad: "baslik", etiket: "Başlık", deger: x.baslik, ornek: id === "kapak" ? ayAdi(r.ay) : id === "secim" ? SLAYT.secim : `${DE[+x.ay.slice(5) - 1]} sırada` }] : [], ...C.map((c, n) => ({ ad: "c" + n, etiket: n || baslikli ? `Cümle ${n + 1}` : "Başlık", tip: "metin", satir: 2, deger: c.gizli ? "" : soz(c), ipucu: c.gizli ? `Gizli: ${asil[c.id]}` : c.yeni ? `Veri değişti. Önerilen yeni cümle: ${c.yeni}` : c.dayanak })), { ad: "yorum", etiket: "Yorumunuz", tip: "metin", satir: 3, deger: x.yorum, ipucu: "İsteğe bağlı." }],
      async kaydet(_, d, f) {
        const v = {}, cumle = {};
        for (const [k, t] of Object.entries(f)) {
          if (k === "baslik") v.baslik = { [id]: t.trim() };
          else if (k === "yorum") v.yorum = { [id]: t.trim() };
          else {
            const c = C[+k.slice(1)];
            cumle[c.id] = !t.trim() ? { gizli: true } : t.trim() === asil[c.id] ? null : { metin: t.trim(), asil: asil[c.id] };
          }
        }
        if (Object.keys(cumle).length) v.cumle = cumle;
        if (Object.keys(v).length) await duzenle(o, r.id, v);
      },
      sil: { etiket: "İlk hâline dön", uyari: "Emin misiniz? Düzenlemeniz silinir", yap: () => duzenle(o, r.id, { baslik: { [id]: "" }, yorum: { [id]: "" }, cumle: Object.fromEntries(C.map((c) => [c.id, null])) }) }
    });
  },
  rpNot(o, b) {
    const r = o.bul("raporlar", b.dataset.id);
    o.form({ baslik: "İç not", alanlar: [{ ad: "icNot", etiket: "Müşteri görmez", tip: "metin", satir: 5, deger: r.icNot }], kaydet: (v) => duzenle(o, r.id, v) });
  },
  rpYayimla(o, b) {
    const r = o.bul("raporlar", b.dataset.id), kismi = r.sonuc.kismi, u = r.sonuc.uyarilar;
    pencere(html`<form class="form"><header><h2>${ayAdi(r.ay)} raporunu yayımla</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p>Müşteri raporu şu anki hâliyle görür; sonraki değişiklikler yeniden yayımlayana kadar yansımaz.</p>${u.length ? html`<div class="rp-uyari"><b>Yayımlamadan önce</b>${u.map((x) => html`<p>${x}</p>`)}</div>` : ""}<p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">${kismi ? "Ay bitmeden yayımla" : "Yayımla"}</button></footer></form>`, { acildi(d, kapat) {
      d.querySelector("form").onsubmit = async (e) => {
        e.preventDefault();
        const a = d.querySelector(".ana");
        a.disabled = true;
        try {
          o.koy("raporlar", await o.cagir("POST", `rapor/${r.id}/yayimla`, { yine: !!kismi }));
          kapat();
          o.ciz();
          bildir("Yayımlandı. Müşteri linkinde görünüyor.");
          kisaPencere(o.s, o.bul("raporlar", r.id), o.link);
        } catch (x) {
          d.querySelector(".form-hata").textContent = x.message;
          a.disabled = false;
        }
      };
    } });
  },
  async rpGeri(o, b) {
    if (!b.dataset.emin) {
      b.dataset.emin = 1;
      b.textContent = "Emin misiniz? Müşteri raporu göremez";
      return;
    }
    o.koy("raporlar", await o.cagir("POST", `rapor/${b.dataset.id}/geri`, {}));
    o.ciz();
    bildir("Yayından kaldırıldı");
  },
  async rpSil(o, b) {
    if (!b.dataset.emin) {
      b.dataset.emin = 1;
      b.textContent = "Emin misiniz? Veri kalır, düzenleme silinir";
      return;
    }
    await o.cagir("DELETE", "rapor/" + b.dataset.id);
    await tazele(o);
    bildir("Taslak silindi");
  },
  rpAyar(o) {
    const m = o.s.marka, a = m.raporAyar || {}, S = ["erisim", "goruntulenme", "etkilesim"];
    o.form({
      baslik: "Rapor ayarı",
      not: "Sonraki hesaplamada geçerli olur; yayımlanmış raporlar değişmez.",
      alanlar: [
        { ad: "hedef", etiket: "Ana ölçü", tip: "secim", secenek: S.map((k) => [k, HESAP[k].ad]), deger: a.hedef || "erisim", ipucu: "Özet, eğilim ve karşılaştırmalar bu ölçüyle yazılır.", yarim: 1 },
        { ad: "hedefSayi", etiket: "Aylık hedef", tip: "number", deger: a.hedefSayi, ipucu: "Boşsa raporda hedef geçmez.", yarim: 1 },
        { ad: "reklam", etiket: "Reklam", tip: "secim", secenek: [["", "Yok"], ["var", "Reklam verilen içerik var"]], deger: a.reklam || "", ipucu: "Varsa raporda sayıların reklamı da içerebileceği yazar." }
      ],
      async kaydet(v) {
        o.s.marka = await o.cagir("PUT", "marka/" + m.id, { raporAyar: { ...a, hedef: v.hedef, hedefSayi: +v.hedefSayi || null, reklam: v.reklam || null } });
        o.ciz();
      }
    });
  }
};

// src/arayuz/uygulama.js
var EKRAN = [["simdi", "Ana sayfa"], ["icerik", "İçerik"], ["takvim", "Takvim"], ["strateji", "Strateji"], ["dosyalar", "Dosyalar"], ["raporlar", "Raporlar"]];
function baslat({ cagir: cagir2, ben, demo, cikis, kokAdres }) {
  const s = { ben, demo: !!demo, ekip: ben.rol === "ekip", kip: "liste", gorunum: "dosya", yol: [], markalar: null };
  const kok2 = document.getElementById("uyg");
  bellekKisi([ben.rol === "ekip" ? "ekip" : "link", ben.baglanti || ben.ad, ...ben.onizleme ? ["onizleme"] : []].join("."));
  DURUM.onayda = s.ekip ? "Müşteride" : ben.rol === "izle" ? "Onayda" : "Onayınızda";
  const git3 = (...p) => {
    const h = "#" + (s.ekip && s.marka ? [s.marka.id, ...p] : p).join(".");
    if (location.hash === h) ciz();
    else location.hash = h;
  };
  const degistir = (...p) => {
    const h = "#" + (s.ekip && s.marka ? [s.marka.id, ...p] : p).join(".");
    if (location.hash === h) ciz();
    else location.replace(h);
  };
  const bul = (l, id) => s[l].find((x) => x.id === id);
  const koy = (l, x) => {
    if (!x || x.marka && x.marka !== s.marka?.id) return;
    const n = s[l].findIndex((y) => y.id === x.id);
    n < 0 ? s[l].push(x) : s[l][n] = x;
  };
  const link = (k) => `${kokAdres || location.origin}/m/${k.anahtar}`;
  async function yukle(id, uygun) {
    const y = await cagir2("GET", "marka/" + encodeURIComponent(id));
    if (s.hedef !== void 0 && s.hedef !== id || uygun && !uygun()) throw Object.assign(new Error("eski yanıt"), { iptal: true });
    Object.assign(s, y);
    s.ay = s.ay || varsayilanAy();
    const once = s.imza;
    s.imza = JSON.stringify(y);
    if (s.ekip && !demo) videoHazirla(id);
    return s.imza !== once;
  }
  const olculen = /* @__PURE__ */ new Set();
  async function videoHazirla(id) {
    if (olculen.has(id) || !s.teslimler.some((t) => !t.cins && /drive\.google/.test(t.url))) return;
    olculen.add(id);
    try {
      for (let kalan = 1, n = 0; kalan && n < 200 && s.marka?.id === id; n++) {
        const y = await cagir2("POST", "video/hazirla", { marka: id });
        kalan = y.kalan;
        if (s.marka?.id === id) for (const t of y.teslimler) {
          const x = bul("teslimler", t.id);
          if (x) Object.assign(x, t);
        }
      }
    } catch {
    }
    olculen.delete(id);
  }
  function varsayilanAy() {
    const b = s.bugun.slice(0, 7), a = bekleyenler(s)[0]?.ay;
    return a || (s.icerikler.some((i) => i.ay === b) ? b : s.icerikler.map((i) => i.ay).filter((x) => x >= b).sort()[0] || (s.ekip && +s.bugun.slice(8) > 20 ? ayKay(b, 1) : b));
  }
  const yerler = /* @__PURE__ */ new Map();
  let geriMi = false;
  document.addEventListener("click", (e) => kok2.querySelectorAll(".menu[open]").forEach((m) => {
    if (!m.contains(e.target) || e.target.closest(".menu>div button")) m.open = false;
  }));
  document.addEventListener("keydown", (e) => {
    const m = e.key === "Escape" && kok2.querySelector(".menu[open]");
    if (m) {
      m.open = false;
      m.querySelector("summary").focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest?.('a[href^="#"]')) yerler.set(location.hash, { y: scrollY, p: kok2.querySelector(".panel")?.scrollTop || 0, k: kok2.querySelector(".kuyu")?.scrollTop || 0, acik: [...kok2.querySelectorAll("main .devami")].map((d) => d.open) });
    if (e.target.closest?.(".geri, .detay-bar>a:first-child")) geriMi = true;
  }, true);
  addEventListener("popstate", () => {
    if (!tiklandi) geriMi = true;
  });
  let tiklandi = false;
  document.addEventListener("click", () => {
    tiklandi = true;
    setTimeout(() => {
      tiklandi = false;
    }, 50);
  }, true);
  async function yonlendir() {
    let p;
    try {
      p = decodeURIComponent(location.hash.slice(1)).split(".").filter(Boolean);
    } catch {
      p = [];
    }
    kok2.classList.add("bekliyor");
    const onceYol = s.marka ? s.yol : s.ekip && s.markalar ? [s.yol[0] || "markalar"] : null;
    try {
      if (s.ekip) {
        if (!p[0] || p[0] === "markalar") {
          s.hedef = null;
          const y2 = await cagir2("GET", "markalar");
          if (s.hedef !== null) return;
          s.marka = null;
          Object.assign(s, y2);
          s.yol = [];
          return ciz(true);
        }
        if (p[0] === "toplanti") {
          s.hedef = null;
          const y2 = await cagir2("GET", "markalar");
          if (s.hedef !== null) return;
          s.marka = null;
          Object.assign(s, y2);
          s.yol = ["toplanti"];
          return ciz(true);
        }
        s.hedef = p[0];
        if (s.marka?.id !== p[0]) {
          s.ay = null;
          s.surum = null;
          await yukle(p[0]);
          if (!s.markalar) s.markalar = (await cagir2("GET", "markalar")).markalar;
        }
        s.yol = p.slice(1);
      } else {
        if (!s.marka) {
          await yukle(ben.marka);
        }
        s.yol = p;
      }
      const icte = (y2) => ["icerik", "karar"].includes(y2?.[0]) && y2[1] && !/^\d{4}-\d\d$/.test(y2[1]);
      if (icte(s.yol)) {
        if (!icte(onceYol)) s.geldi = onceYol && (onceYol.length ? onceYol : ["simdi"]);
      } else s.geldi = null;
      if (s.geldi?.[0] === "takvim" && s.ay) s.geldi = ["takvim", s.ay];
      s.surum = null;
      s.gorunum = "dosya";
      const ic = s.yol[0] === "icerik" && s.yol[1] && bul("icerikler", s.yol[1]);
      if (ic) s.ay = ic.ay;
      else if (/^\d{4}-\d\d$/.test(s.yol[1] || "") && ["icerik", "takvim"].includes(s.yol[0])) s.ay = s.yol[1];
      await ciz(true);
      const y = document.getElementById("yorum");
      if (!s.ekip && y?.value.trim() && !y.dataset.ilk) notSaati = setTimeout(notuKaydet, 900);
    } catch (e) {
      hataCiz(e);
    } finally {
      kok2.classList.remove("bekliyor");
    }
  }
  const hataCiz = (e) => {
    if (e.iptal) return;
    kok2.innerHTML = html`<main><div class="karsila sakin"><div><p class="buyuk">Açılamadı</p><p>${e.message}</p><div class="araclar"><button class="dugme" data-is="tekrar">Tekrar dene</button><a class="dugme" href="#${s.ekip ? "markalar" : "simdi"}">${s.ekip ? "Bütün markalar" : "Ana sayfa"}</a></div></div></div></main>`.s;
  };
  let tusla2 = false;
  document.addEventListener("keydown", () => {
    tusla2 = true;
  }, true);
  document.addEventListener("pointerdown", () => {
    tusla2 = false;
  }, true);
  let onceki = null;
  function ciz(yeni, kip) {
    if (!yeni) return kip ? gecis(() => cizHemen(), { yon: "kip" }) : cizHemen();
    const p = s.yol, ic = ["icerik", "karar"].includes(p[0]) && p[1] && !/^\d{4}-\d\d$/.test(p[1]) ? p[1] : null, n = { m: s.marka?.id || "", e: p[0] || "", ic, ay: s.ay || "", t: s.toplantida }, o = onceki, geri2 = geriMi;
    onceki = n;
    if (!o) {
      cizHemen(true);
      acilis(kok2);
      return;
    }
    const yer = (id) => {
      const i = bul("icerikler", id);
      return i ? `${i.ay} ${i.tarih || "9"} ${String(s.icerikler.indexOf(i)).padStart(4, "0")}` : "";
    }, ayniMarka = o.m === n.m;
    const yon = geri2 || o.m && !n.m ? "geri" : !o.m && n.m ? "ileri" : !ayniMarka ? "yan" : n.ic && o.ic ? yer(n.ic) < yer(o.ic) ? "geri" : "ileri" : n.ic ? "ileri" : o.ic ? "geri" : n.e === o.e && n.ay !== o.ay ? n.ay < o.ay ? "geri" : "ileri" : "yan";
    return gecis(() => cizHemen(true), { yon, gir: ayniMarka && n.ic && !o.ic ? n.ic : null, cik: ayniMarka && o.ic && !n.ic ? o.ic : null });
  }
  function cizHemen(yeni) {
    cizildi();
    const e = s.yol[0] || "simdi", id = s.yol[1], pano2 = s.ekip && !s.marka, bek = pano2 || ben.rol === "izle" ? 0 : siradaPaket(s);
    const ekran = pano2 ? e === "toplanti" ? toplanti(s) : pano(s) : e === "karar" ? karar(s, id) : e === "icerik" ? id ? bul("icerikler", id) ? detay(s, bul("icerikler", id)) : icerik(s) : icerik(s) : e === "takvim" ? takvim(s) : e === "strateji" ? strateji(s) : e === "dosyalar" ? dosyalar(s) : e === "raporlar" ? raporEkrani(s, id) : s.ekip ? ekipSimdi(s) : simdi(s);
    const aktif = e === "karar" ? "simdi" : e, bas = s.ekip && s.marka ? s.marka.id + "." : "";
    const kay = document.querySelector(".moduller")?.scrollLeft || 0, od = document.activeElement?.closest?.("main [data-is], .ust a"), odak = od && (od.dataset.is ? `[data-is="${od.dataset.is}"]` + ["v", "n", "id", "ay"].map((k) => od.dataset[k] !== void 0 ? `[data-${k}="${CSS.escape(od.dataset[k])}"]` : "").join("") : `.ust a[href="${od.getAttribute("href")}"]`), klavyede = tusla2 || document.activeElement !== document.body;
    const kaydi = yeni ? 0 : document.querySelector(".detay-sol .serit")?.scrollLeft || 0;
    const yer = yeni ? [] : [".panel", ".kuyu"].map((x) => document.querySelector(x)?.scrollTop || 0);
    const yf = kok2.querySelector("[data-form=yorum]"), yk = yf?.querySelector("#yorum"), not = yf && { id: yf.dataset.id, ic: yf.querySelector("[name=ic]")?.checked, yer: document.activeElement === yk && [yk.selectionStart, yk.selectionEnd] };
    const canli = document.body.moveBefore && kok2.querySelector(".kuyu .sahne:has(iframe[src],video[src])");
    if (canli) document.body.moveBefore(canli, null);
    const videolar = canli || yeni ? [] : videoSakla(kok2);
    kok2.innerHTML = html`<header class="ust"><a class="marka" href="#${s.ekip ? "markalar" : "simdi"}" aria-label="Ana sayfa">GRIYER</a>
      ${pano2 ? html`<span class="modul-adi"><span>04</span> Sosyal Medya</span>` : html`<nav class="moduller" aria-label="Bölümler">${EKRAN.filter(([k]) => s.ekip || k === aktif || !bosBolum(s, k)).map(([k, ad2], n2) => html`<a href="#${bas}${k}" ${aktif === k ? ham('aria-current="page"') : ""}><span>0${n2}</span> ${ad2}${k === "simdi" && bek ? html`<em>${bek}</em>` : ""}</a>`)}</nav>`}
      <span class="bosluk"></span>${s.ekip && s.marka ? html`<label class="gizli" for="marka-sec">Marka</label><select id="marka-sec" data-degis="marka">${(s.markalar || []).filter((m) => !m.arsiv || m.id === s.marka.id).map((m) => html`<option value="${m.id}" ${m.id === s.marka.id ? ham("selected") : ""}>${m.ad}</option>`)}</select>` : pano2 ? "" : html`<span class="musteri-adi">${s.marka.ad}</span>`}
      ${demo || ""}${s.ekip && pano2 && cikis ? html`<button class="dugme" data-is="yedek">Yedek al</button><button class="dugme" data-is="cikis">Çıkış</button>` : ""}</header>${ben.onizleme ? html`<p class="serit-onizleme">Müşteri gözüyle önizleme. Ekip oturumunuz açık; işlem yapılmaz, giriş sayılmaz.</p>` : ""}<main class="e-${e} ${s.ekip ? "ekip" : ""}">${ekran}</main>`.s;
    if (canli) {
      const y = [...kok2.querySelectorAll(".sahne")].find((x) => x.dataset.imza === canli.dataset.imza);
      canli.classList.remove("isaret-kip");
      if (y) {
        y.parentNode.moveBefore(canli, y);
        y.remove();
      } else canli.remove();
    }
    izle(kok2);
    videoSurdur(kok2, videolar);
    document.body.classList.toggle("kararli", !!kok2.querySelector(".karar-bar"));
    const n = document.querySelector(".moduller");
    if (n) {
      n.scrollLeft = kay;
      if (yeni) {
        const a = n.querySelector("[aria-current]");
        if (a) n.scrollLeft = a.offsetLeft - n.clientWidth / 2 + a.clientWidth / 2;
      }
    }
    yer.forEach((y, k) => {
      const x = document.querySelector([".panel", ".kuyu"][k]);
      if (x) x.scrollTop = y;
    });
    if (kaydi) {
      const x = kok2.querySelector(".detay-sol .serit");
      if (x) {
        x.scrollTo({ left: kaydi, behavior: "instant" });
        requestAnimationFrame(() => sayacGuncelle(x));
      }
    }
    if (yeni) {
      const y = geriMi && yerler.get(location.hash);
      if (y) {
        kok2.querySelectorAll("main .devami").forEach((d, n2) => {
          d.open = y.acik[n2];
        });
        scrollTo(0, y.y);
        const p = kok2.querySelector(".panel"), k = kok2.querySelector(".kuyu");
        if (p) p.scrollTop = y.p;
        if (k) k.scrollTop = y.k;
      } else scrollTo(0, 0);
      geriMi = false;
    }
    if (klavyede && !document.querySelector("dialog[open]")) {
      const x = odak && kok2.querySelector(odak) || yeni && kok2.querySelector("main h1");
      if (x) {
        if (x.tagName === "H1") x.tabIndex = -1;
        x.focus({ preventScroll: true });
      }
    }
    const yn = not && kok2.querySelector(`[data-form=yorum][data-id="${CSS.escape(not.id)}"]`);
    if (yn) {
      if (not.ic) yn.querySelector("[name=ic]").checked = true;
      if (not.yer && !document.querySelector("dialog[open]")) {
        const x = yn.querySelector("#yorum");
        x.focus({ preventScroll: true });
        x.setSelectionRange(...not.yer);
      }
    }
    document.title = (pano2 ? "Sosyal Medya" : s.marka.ad) + " · GRIYER";
    kok2.querySelectorAll(".serit").forEach((x) => {
      x.onscroll = () => sayacGuncelle(x);
    });
  }
  function sayacGuncelle(x) {
    const n = Math.round(x.scrollLeft / x.clientWidth), c = x.parentElement.querySelector(".sayac"), alt = x.parentElement.nextElementSibling;
    if (c) c.textContent = `${n + 1} / ${x.children.length}`;
    const id = alt?.dataset?.idler?.split(" ")[n], t = id && bul("teslimler", id);
    if (t) {
      alt.querySelector("a").href = t.url;
      alt.querySelector("[data-is=kirik]").dataset.id = t.id;
    }
  }
  const hucrede = () => !!document.activeElement?.closest?.(".ay-tablo");
  const panoYenile = async () => {
    Object.assign(s, await cagir2("GET", "markalar"));
    ciz();
  };
  const yenile = async () => {
    await yukle(s.marka.id);
    ciz();
  };
  function secPencere({ baslik, not, liste, dugme, yap, ek = "", acildi }) {
    pencere(html`<form class="form"><header><h2>${baslik}</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">${not}</p><div class="secimler">${liste.map((x) => html`<label class="kutu"><input type="checkbox" value="${x.id}" ${x.secili ? ham("checked") : ""} ${x.sabit ? ham("disabled") : ""}> <span>${x.ad}${x.alt ? html`<small class="${x.uyari ? "uyari" : ""}">${x.alt}</small>` : ""}</span></label>`)}</div>${ek}<p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">${dugme}</button></footer></form>`, { acildi(d, kapat) {
      acildi?.(d);
      const h = d.querySelector(".form-hata"), g = d.querySelector(".ana");
      d.querySelector("form").onsubmit = async (e) => {
        e.preventDefault();
        const idler = [...d.querySelectorAll(".secimler input:checked")].map((x) => x.value);
        if (!idler.length) {
          h.textContent = "En az bir içerik seçin.";
          return;
        }
        if (g.disabled) return;
        g.disabled = true;
        try {
          await yap(idler, kapat, d);
        } catch (x) {
          h.textContent = x.message;
          h.scrollIntoView({ block: "center" });
          g.disabled = false;
        }
      };
    } });
  }
  async function kararVer(id, tur, metin, ek = {}) {
    const i = bul("icerikler", id), v = surumler(s, i).son;
    try {
      const y = await cagir2("POST", `icerik/${id}/olay`, { tur, metin, surum: v, guncel: i.guncel, ...ek });
      koy("icerikler", y.icerik);
      return y;
    } catch (e) {
      if (e.kod === 409) await yenile();
      throw e;
    }
  }
  let kilit = 0;
  const kilitle = () => {
    kilit = Date.now() + 900;
    setTimeout(() => document.querySelectorAll(".karar-bar button").forEach((b) => {
      b.disabled = true;
      setTimeout(() => {
        b.disabled = false;
      }, 850);
    }), 0);
  };
  const notAl = (id, y) => {
    const i = bul("icerikler", id);
    if (i) koy("icerikler", { ...i, isaret: y.isaret });
  };
  let notSaati, notSirasi = Promise.resolve(true);
  const notuKaydet = () => {
    clearTimeout(notSaati);
    const y = document.getElementById("yorum");
    if (s.ekip || !y || !y.closest("form")) return notSirasi;
    const id = y.closest("form").dataset.id, metin = y.value.trim();
    return notSirasi = notSirasi.catch(() => {
    }).then(async () => {
      const durum3 = (t) => {
        const d = document.querySelector(`[data-form=yorum][data-id="${CSS.escape(id)}"] [data-not-durum]`);
        if (d) d.textContent = t;
      }, burada = () => document.querySelector(`[data-form=yorum][data-id="${CSS.escape(id)}"] #yorum`), once = notlari(bul("icerikler", id) || {}).find((n) => n.benim)?.metin || "";
      if (metin === once) {
        if ((burada()?.value.trim() ?? metin) === metin) bellek.removeItem("hub.not." + id);
        return true;
      }
      durum3("Kaydediliyor…");
      try {
        notAl(id, (await cagir2("POST", `icerik/${id}/olay`, { tur: "not", metin, once })).icerik);
        const x = burada();
        if (x) x.dataset.ilk = metin;
        if (!x || x.value.trim() === metin) bellek.removeItem("hub.not." + id);
        durum3(metin ? "Kaydedildi. Ekibinizden linki olan herkes görür." : "");
        return true;
      } catch (e) {
        if (e.kod === 409) {
          const x = burada();
          if (x) bellek.setItem("hub.not." + id, x.value);
          await yukle(s.marka.id).catch(() => {
          });
          const simdiki = notlari(bul("icerikler", id) || {}).find((n) => n.benim)?.metin;
          durum3(simdiki !== void 0 ? `Bu linkle başka biri de yazdı: “${simdiki}”. Yazmayı sürdürürseniz sizinki geçer.` : e.message);
        } else durum3("Kaydedilemedi; yazdığınız bu cihazda duruyor.");
        bildir(e.message, true);
        return false;
      }
    });
  };
  const dugmeleriAyarla = (id, metin) => {
    const i = bul("icerikler", id), o = document.querySelector(".karar-bar [data-is=onayla]"), r = document.querySelector(".karar-bar [data-is=revizyon]");
    if (!i || !o || !r) return;
    const notlu = !!(metin || notlari(i).some((n) => !n.benim) || acikIsaret(s, i, surumler(s, i).son).length), karar2 = [o, r].some((x) => x.getAttribute("aria-pressed") === "true");
    o.setAttribute("aria-disabled", notlu);
    o.classList.toggle("ana", !notlu && !karar2);
    r.classList.toggle("ana", notlu && !karar2);
  };
  const oldu = (b, t) => {
    if (!b.isConnected) return;
    b.textContent = t;
    b.classList.add("oldu");
    navigator.vibrate?.(8);
  };
  const sonraki = (id) => {
    kilitle();
    const i = bul("icerikler", id), L = paketIci(s, i.ay), n = L.findIndex((x) => x.id === id), y = [...L.slice(n + 1), ...L.slice(0, n)].find((x) => bakilmayan(s, i.ay).includes(x));
    degistir("karar", y ? y.id : i.ay);
  };
  const icerikAlanlari = (i = {}) => [
    { ad: "baslik", etiket: "Başlık", deger: i.baslik, zorunlu: 1 },
    { ad: "tip", etiket: "Tür", tip: "secim", secenek: Object.entries(TIP), deger: i.tip || "post", yarim: 1 },
    { ad: "ay", etiket: "Ay", tip: "month", deger: i.ay || s.ay, zorunlu: 1, yarim: 1 },
    { ad: "tarih", etiket: "Yayın tarihi", tip: "date", deger: i.tarih, yarim: 1 },
    { ad: "saat", etiket: "Saat", tip: "time", deger: i.saat, yarim: 1 },
    { ad: "metin", etiket: "Metin", tip: "metin", satir: 6, deger: i.metin },
    { ad: "metin2", etiket: "İngilizce metin", tip: "metin", satir: 3, deger: i.metin2, ipucu: "İsteğe bağlı" },
    { ad: "platform", etiket: "Hesaplar", deger: (i.platform || []).join(", "), ornek: "Instagram, LinkedIn", yarim: 1 },
    { ad: "sorumlu", etiket: "Sorumlu", deger: i.sorumlu, oneri: ekipAdlari(s), ipucu: "Müşteri görmez", yarim: 1 },
    { ad: "kredi", etiket: "Krediler ve etiketler", deger: i.kredi, yarim: 1 },
    { ad: "icNot", etiket: "İç not", tip: "metin", satir: 2, deger: i.icNot, ipucu: "Müşteri görmez" }
  ];
  const icerikVeri = (v) => ({ ...v, platform: (v.platform || "").split(",").map((x) => x.trim()).filter(Boolean) });
  const alanKaydet = (yol, kayit, son, goster) => {
    const rv = kayit.rv || 0, gorulen2 = {}, esit = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
    return async (d, v) => {
      for (const k of Object.keys(v)) if (!(k in gorulen2)) gorulen2[k] = kayit[k] ?? null;
      try {
        return await cagir2("PUT", yol, { ...v, rv, gorulen: Object.fromEntries(Object.keys(v).map((k) => [k, gorulen2[k]])) });
      } catch (e) {
        if (e.kod !== 409) throw e;
        try {
          await yukle(s.marka.id);
        } catch {
          throw e;
        }
        const y = son() || {}, G = Object.keys(v).filter((k) => !esit(y[k], gorulen2[k])).flatMap((k) => {
          const g = goster(k, y[k], gorulen2[k]);
          gorulen2[k] = y[k] ?? null;
          return g;
        });
        if (!G.length) throw e;
        for (const [ad2, , metin] of G) d.querySelector(`[data-ek="${ad2}"]`).innerHTML = html`<p class="uyari oku">Şu anki hâli: ${metin || "boş"}</p>`.s;
        d.querySelector(".form-hata").classList.add("cakisti");
        d.querySelector(`[data-ek="${G[0][0]}"]`).scrollIntoView({ block: "center" });
        throw new Error(`Siz yazarken başkası da değiştirdi: ${[...new Set(G.map((x) => x[1]))].join(", ")}. Yazdığınız duruyor; yeniden “Kaydet”e basarsanız sizinki geçer.`);
      }
    };
  };
  let dene2;
  const linkDegisti = (ad2, v, d) => {
    if (ad2 !== "url" && ad2 !== "klasor") return;
    clearTimeout(dene2);
    const y = d.querySelector(`[data-ek=${ad2}]`);
    dene2 = setTimeout(async () => {
      const L = v[ad2].trim().split(/\s+/), ilk = L[0], c = baglantiCoz(ilk);
      if (!c) {
        y.innerHTML = v[ad2] ? '<p class="uyari">Link tanınmadı. https:// ile başlayan adresi yapıştırın.</p>' : "";
        return;
      }
      y.innerHTML = html`<div class="deneme">${buyuk({ url: ilk }, "post")}</div><p class="erisim" data-url="${ilk}">${c.ad}: müşteri açabiliyor mu, bakılıyor…</p>${c.not ? html`<p class="uyari">${c.not}</p>` : ""}${(ad2 === "klasor" ? s.donemler.filter((x) => x.klasor && x.ay !== s.ay && anahtar2(x.klasor) === anahtar2(ilk)).map((x) => `Bu klasör ${ayAdi(x.ay)} planında da kullanılıyor; doğru ay mı?`) : tekrar(L)).map((x) => html`<p class="uyari">${x}</p>`)}`.s;
      izle(y);
      const isim = (x) => {
        const b = d.querySelector("[name=baslik]");
        if (x && b && !b.value) b.value = x;
      };
      isim(c.oneri);
      const { erisim, baslik } = await cagir2("POST", "erisim", { url: ilk }).catch(() => ({ erisim: "bilinmiyor" })), p = y.querySelector(".erisim");
      if (!p || p.dataset.url !== ilk) return;
      isim(baslik);
      d.dataset.erisim = erisim;
      p.className = "erisim " + erisim;
      p.textContent = erisim === "acik" ? `${c.ad}: müşteri açabiliyor.` : erisim === "kapali" ? c.tur === "figma" ? "Müşteri açamıyor. Figma’da Share > Anyone with the link > can view seçin." : c.tur.startsWith("drive") || c.tur.startsWith("google") ? "Müşteri açamıyor. Drive’da Paylaş > Bağlantıya sahip olan herkes > Görüntüleyen seçin." : "Müşteri açamıyor. Paylaşım ayarını kontrol edin." : `${c.ad}: erişim buradan denetlenemedi; gizli pencerede bir kez açıp bakın.`;
    }, 450);
  };
  const anahtar2 = (u) => {
    const c = baglantiCoz(u);
    return c ? c.id ? c.tur + c.id : c.url : u;
  };
  function tekrar(L) {
    const h = new Map(s.teslimler.map((t) => [anahtar2(t.url), t]));
    return L.filter(Boolean).map((u) => h.get(anahtar2(u))).filter(Boolean).map((t) => `Bu dosya zaten var: ${t.icerik && bul("icerikler", t.icerik)?.baslik || t.baslik || "başka bir içerik"}`);
  }
  async function denetle(l) {
    let n = 0, agir = 0, hevc = 0;
    for (const t of l) {
      const y = await cagir2("POST", `teslim/${t.id}/denetle`, {}).catch(() => null);
      if (y) {
        koy("teslimler", y);
        if (y.erisim === "kapali") n++;
        else if (/hevc|yok/.test(y.kod || "")) hevc++;
        else if (y.hiz > 25) agir++;
      }
    }
    if (n) bildir(`${n} dosyayı müşteri açamıyor. Paylaşım ayarını kontrol edin.`, true);
    else if (hevc) bildir(`${hevc} video her bilgisayarda açılmaz. H.264 olarak dışa aktarıp yükleyin.`, true);
    else if (agir) bildir(`${agir} video telefonda geç açılabilir. 10-15 Mbps ile dışa aktarırsanız hızlanır.`, true);
    if (!document.querySelector("dialog[open]") && !hucrede()) ciz();
  }
  function teslimFormu({ t, icerik: icerik2, yeniSurum }) {
    const coklu = icerik2 && !t;
    form({
      baslik: t ? "Dosyayı düzenle" : yeniSurum ? "Yeni sürüm ekle" : "Dosya linki ekle",
      not: yeniSurum ? icerik2.durum === "revizyon" ? "Müşteri yeni sürümü, revizyon paketini gönderdiğinizde görür. Eski sürüm ve notları saklanır." : icerik2.durum === "taslak" ? "Eski sürüm saklanır." : "Yeni sürüm müşteriye yeniden onaya açılır; eski sürüm ve notları saklanır." : null,
      degisti: linkDegisti,
      alanlar: [
        { ad: "url", etiket: "Drive, Figma, Vimeo, YouTube veya dosya linki", tip: coklu ? "metin" : "url", satir: 3, deger: t?.url, zorunlu: 1, ipucu: coklu ? "Kaydırmalı gönderi için her satıra bir link." : null },
        ...icerik2 || t?.icerik ? [] : [{ ad: "baslik", etiket: "Başlık", deger: t?.baslik, zorunlu: 1 }, { ad: "bolum", etiket: "Bölüm", tip: "secim", secenek: BOLUMLER.map((x) => [x, x]), deger: t?.bolum || ARSIV[s.yol[0] === "dosyalar" && s.yol[1]]?.[0] || "Sunum", yarim: 1 }, { ad: "aciklama", etiket: "Kısa açıklama", deger: t?.aciklama, yarim: 1 }],
        { ad: "kapak", etiket: "Kapak görseli linki", tip: "url", deger: t?.kapak, ipucu: "İsteğe bağlı. Listede ve dosya açılamadığında görünür." }
      ],
      async kaydet(v, d) {
        const erisim = d.dataset.erisim;
        let yeni = [];
        if (t) {
          await cagir2("PUT", "teslim/" + t.id, { ...v, ...erisim ? { erisim } : {} });
        } else {
          const l = coklu ? v.url.split(/\s+/).filter(Boolean) : [v.url], bz = l.find((x) => !baglantiCoz(x));
          if (bz) throw new Error("Bu satır link değil: " + bz.slice(0, 60));
          yeni = (await cagir2("POST", "teslim", { ...v, url: l[0], linkler: l, marka: s.marka.id, icerik: icerik2?.id, yeniSurum: !!yeniSurum, ...erisim ? { erisim } : {} })).teslimler;
        }
        s.surum = null;
        await yenile();
        bildir("Kaydedildi");
        denetle(t ? [t] : yeni);
      },
      sil: t && { yap: async () => {
        await cagir2("DELETE", "teslim/" + t.id);
        await yenile();
      } }
    });
  }
  function mesaj(tur, n, marka, baglantilar, iz) {
    const K = baglantilar.filter((k2) => k2.rol === "onay"), k = K[0] || baglantilar[0];
    if (!k) return bildir("Önce müşteri linki oluşturun", true);
    const ay = ayAdi(n.ay), a = ay.split(" ")[0], nere = (x) => link(x) + "#karar." + n.ay, son = n.son ? ` Son gün ${gunAdi(n.son)}.` : "";
    const m = (x) => {
      const ad2 = x.ad && x.ad !== "Onaylayan" ? " " + x.ad : "";
      return {
        not: () => `Merhaba${ad2}, ${a} içeriklerini hazırlamaya başlıyoruz. O ay öne çıkmasını istediğiniz ürün, proje, etkinlik ya da tarih varsa ${n.son ? gunAdi(n.son) + " gününe kadar " : ""}bu mesaja yazmanız yeterli. Yazmazsanız stratejimize göre ilerleriz.${n.teslim ? ` Paket ${gunAdi(n.teslim)} günü onayınıza gelecek.` : ""}`,
        notHatirlat: () => `Merhaba${ad2}, ${a} için eklemek istediğiniz bir şey var mı? Notları ${n.son ? gunAdi(n.son) + " günü" : "yarın"} kapatıp tasarıma geçiyoruz. Sonradan gelenleri bir sonraki aya yazarız.`,
        hatirlat: () => `Merhaba${ad2}, ${ay} paketi onayınızı bekliyor${n.bakilan ? `; ${n.sayi} içeriğin ${n.bakilan} tanesine baktınız` : ` (${n.sayi} içerik)`}.${n.gecti ? " Yayın takvimini korumak için bugün bakabilirseniz çok iyi olur." : son} Hepsine baktıktan sonra paketi tek seferde gönderebilirsiniz:
${nere(x)}`,
        yeni: () => `Merhaba${ad2}, ${ay} ${n.rev ? "revizyonu tamamlandı" : "içerikleri hazır"} (${n.sayi} içerik).${son}${n.ilk && n.son && n.ilk <= n.son ? ` İlk yayın ${gunAdi(n.ilk)}; ondan önce bakabilirseniz takvim kaymaz.` : ""} Her birini onaylayıp ya da notunuzu bırakıp, hepsi bitince paketi tek seferde gönderebilirsiniz:
${nere(x)}`
      }[tur]();
    };
    const yazildi = () => {
      if (iz) cagir2("POST", `donem/${marka.id}/${n.ay}/iz`, { ne: iz }).then(async () => {
        iz = null;
        if (s.marka) await yukle(s.marka.id);
        else Object.assign(s, await cagir2("GET", "markalar"));
        if (!document.querySelector("dialog[open]")) ciz();
      }).catch(() => {
      });
    };
    pencere(html`<div class="form"><header><h2>${{ not: `${a} notlarını isteyin`, notHatirlat: "Notları hatırlatın", hatirlat: "Onayı hatırlatın", yeni: "Müşteriye haber verin" }[tur]}</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header>
      ${K.length > 1 ? html`<div class="alan"><label for="kisi">Kime</label><select id="kisi">${K.map((x, i) => html`<option value="${i}">${x.ad}</option>`)}</select></div>` : ""}
      <div class="alan"><label for="mesaj">Mesaj</label><textarea id="mesaj" rows="9">${m(k)}</textarea></div>
      <footer><span class="bosluk"></span><button class="dugme" data-kopya>Kopyala</button><a class="dugme" data-eposta>E-posta</a><a class="dugme ana" target="_blank" rel="noopener" data-wa>WhatsApp’ta aç</a></footer></div>`, { acildi(d) {
      const t = d.querySelector("#mesaj"), w = d.querySelector("[data-wa]"), g = () => {
        const m2 = encodeURIComponent(t.value);
        w.href = "https://wa.me/?text=" + m2;
        d.querySelector("[data-eposta]").href = `mailto:?subject=${encodeURIComponent(marka.ad + " sosyal medya")}&body=${m2.replace(/%0A/g, "%0D%0A")}`;
      };
      g();
      t.oninput = g;
      d.querySelector("#kisi")?.addEventListener("change", (e) => {
        t.value = m(K[e.target.value]);
        g();
      });
      d.querySelector("[data-kopya]").onclick = () => {
        kopyala(t.value);
        yazildi();
      };
      w.addEventListener("click", yazildi);
      d.querySelector("[data-eposta]").addEventListener("click", yazildi);
      d.addEventListener("close", () => {
        if (!iz) ciz();
      });
    } });
  }
  const eksik = (i) => eksikler(i, s.teslimler);
  const engel = (e) => e.some((x) => x !== "tarih yok");
  function dosyaPenceresi(L, t) {
    let n = L.findIndex((x) => x.id === t.id);
    const goster = (d) => {
      d.innerHTML = html`<div class="dosya-pencere">${dosyaGorunumu(L, L[n], true, s.ekip)}</div>`.s;
      izle(d);
    };
    pencere("", { sinif: "genis", acildi(d) {
      goster(d);
      d.addEventListener("click", (e) => {
        const b = e.target.closest("[data-is=dosyaGit]");
        if (!b) return;
        e.stopPropagation();
        n = (n + +b.dataset.yon + L.length) % L.length;
        goster(d);
        d.querySelector(`[data-is=dosyaGit][data-yon="${b.dataset.yon}"]`).focus();
      });
    } });
  }
  const IS = {
    tekrar: () => yonlendir(),
    cikis: () => cikis(),
    async yedek() {
      const y = await cagir2("GET", "yedek"), a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(y, null, 1)], { type: "application/json" }));
      a.download = `griyer-hub-yedek-${y.zaman.slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
    },
    isler(b) {
      bellek.setItem("hub.isler", b.dataset.v);
      ciz(false, true);
    },
    ay(b) {
      git3(s.yol[0], ayKay(s.ay, +b.dataset.n));
    },
    kip(b) {
      s.kip = b.dataset.v;
      ciz(false, true);
    },
    surum(b) {
      s.surum = +b.dataset.v;
      ciz(false, true);
    },
    gorunum(b) {
      s.gorunum = b.dataset.v;
      ciz(false, true);
    },
    kaydir(b) {
      const x = b.parentElement.querySelector(".serit");
      x.scrollBy({ left: +b.dataset.yon * x.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    },
    tamekran(b) {
      const x = b.closest(".klasor, .detay-sol, .dosya-pencere")?.querySelector(".sahne");
      if (!x) return;
      if (x.requestFullscreen) x.requestFullscreen().catch(() => bildir("Tam ekran bu tarayıcıda açılamadı", true));
      else x.classList.toggle("sahte-tam");
    },
    isaretle(b) {
      const x = b.closest(".detay-sol").querySelector(".sahne"), a = x.classList.toggle("isaret-kip");
      b.setAttribute("aria-pressed", a);
      b.textContent = a ? "Vazgeç" : "Görselde işaretle";
      if (a) bildir("Görselde değişmesini istediğiniz yeri seçin");
    },
    nokta(b) {
      const x = document.querySelector(`[data-olay="${b.dataset.o}"]`);
      x?.closest("details")?.setAttribute("open", "");
      x?.scrollIntoView({ block: "center" });
      x?.classList.add("parla");
      setTimeout(() => x?.classList.remove("parla"), 1600);
    },
    noktaGit(b) {
      const v = +b.dataset.v;
      s.gorunum = "dosya";
      if (v !== (s.surum || surumler(s, bul("icerikler", bul("olaylar", b.dataset.o).icerik)).son)) s.surum = v;
      ciz();
      const n = kok2.querySelector(`.nokta[data-o="${b.dataset.o}"]`);
      if (!n) return bildir("İşaretin olduğu görsel artık yok");
      const r = n.closest(".serit");
      r.scrollTo({ left: n.closest(".yaprak").offsetLeft - r.offsetLeft, behavior: "instant" });
      r.scrollIntoView({ block: "nearest" });
      n.classList.add("parla");
    },
    tamkapat() {
      document.fullscreenElement ? document.exitFullscreen() : document.querySelector(".sahte-tam")?.classList.remove("sahte-tam");
    },
    devam(b) {
      b.nextElementSibling.hidden = false;
      b.remove();
    },
    gecmis() {
      s.gecmis = true;
      ciz();
    },
    kirik(b) {
      const id = b.dataset.id, t = acik.get(id), c = baglantiCoz(t?.url) || {}, google = /^(drive|google)/.test(c.tur);
      pencere(html`<div class="form"><header><h2>Önizleme açılmıyor mu?</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><ol class="adimlar"><li>“Kaynağında aç” ile deneyin. Orada açılıyorsa ağınız ya da tarayıcınız yalnız önizlemeyi engelliyordur; dosyaya oradan bakabilirsiniz.</li><li>${google ? "Google “Erişim izni gerekiyor” diyorsa dosya size açılmamıştır; izin istemeyin, bize bildirin." : c.tur === "figma" ? "Figma giriş istiyorsa dosya size açılmamıştır; hesap açmayın, bize bildirin." : "Orada da açılmıyorsa bize bildirin."}</li></ol><footer><span class="bosluk"></span><a class="dugme" href="${t?.url || ""}" target="_blank" rel="noopener">Kaynağında aç</a>${s.ekip || t?.bulusma || id.startsWith("klasor") ? "" : html`<button class="dugme ana" data-bildir>GRIYER’e bildir</button>`}</footer></div>`, { acildi(d, kapat) {
        d.querySelector("[data-bildir]")?.addEventListener("click", async () => {
          try {
            await cagir2("POST", `teslim/${id}/kirik`, {});
            kapat();
            bildir("İletildi, bakıyoruz");
          } catch (x) {
            bildir(x.message, true);
          }
        });
      } });
    },
    kopyalaMetin(b) {
      const i = bul("icerikler", s.yol[1]) || bekleyenler(s)[0];
      kopyala(i[b.dataset.k]);
    },
    async onayla(b) {
      if (Date.now() < kilit) return;
      const id = b.dataset.id;
      if (!await notuKaydet()) return;
      const i = bul("icerikler", id);
      if (notlari(i).length || acikIsaret(s, i, surumler(s, i).son).length) return bildir("Not varken onaylanmaz. “Değişiklik iste”ye basın ya da notu kaldırın.");
      b.disabled = true;
      try {
        await kararVer(id, "onay", "");
        oldu(b, "✓ Onaylandı");
        sonraki(id);
      } finally {
        b.disabled = false;
      }
    },
    async revizyon(b) {
      if (Date.now() < kilit) return;
      const id = b.dataset.id, y = document.getElementById("yorum");
      if (!await notuKaydet()) return;
      const i = bul("icerikler", id);
      if (!y?.value.trim() && !notlari(i).length && !acikIsaret(s, i, surumler(s, i).son).length) {
        y?.closest("details")?.setAttribute("open", "");
        y?.focus();
        y?.scrollIntoView({ block: "center" });
        return bildir("Önce neyin değişmesini istediğinizi yazın");
      }
      b.disabled = true;
      try {
        await kararVer(id, "revizyon", "");
        oldu(b, "✓ Not alındı");
        sonraki(id);
      } finally {
        b.disabled = false;
      }
    },
    async isaretSil(b) {
      const y = await cagir2("POST", `icerik/${b.dataset.id}/olay`, { tur: "isaretSil", not: b.dataset.not });
      s.olaylar = s.olaylar.filter((o) => o.id !== b.dataset.not);
      notAl(b.dataset.id, y.icerik);
      ciz();
    },
    async notSil(b) {
      notAl(b.dataset.id, (await cagir2("POST", `icerik/${b.dataset.id}/olay`, { tur: "notSil", not: b.dataset.not })).icerik);
      ciz();
    },
    onayKaydet(b) {
      form({ baslik: "Kararı kaydet", not: "WhatsApp ya da telefonla gelen karar burada kayda geçsin. Ay ekranından paketi kapatınca kesinleşir.", alanlar: [{ ad: "adina", etiket: "Kararı veren", zorunlu: 1, deger: s.marka.kisi, yarim: 1 }, { ad: "tur", etiket: "Karar", tip: "secim", secenek: [["onay", "Onayladı"], ["revizyon", "Revizyon istedi"]], yarim: 1 }, { ad: "metin", etiket: "Not", tip: "metin", satir: 3 }], async kaydet(v) {
        await kararVer(b.dataset.id, v.tur, v.metin, { adina: v.adina });
        ciz();
      } });
    },
    async durum(b) {
      try {
        koy("icerikler", await cagir2("POST", `icerik/${b.dataset.id}/durum`, { durum: b.dataset.v, rv: bul("icerikler", b.dataset.id).rv || 0 }));
      } catch (e) {
        if (e.kod === 409) await yenile();
        throw e;
      }
      await yenile();
    },
    yayinla(b) {
      form({ baslik: "Yayımlandı olarak işaretle", alanlar: [{ ad: "yayinUrl", etiket: "Gönderi linki", tip: "url", ipucu: "İsteğe bağlı. Rapor, gönderiyi bu linkle eşleştirir." }], dugme: "Yayımlandı", async kaydet(v) {
        if (v.yayinUrl) koy("icerikler", await cagir2("PUT", "icerik/" + b.dataset.id, { ...v, rv: bul("icerikler", b.dataset.id).rv || 0 }));
        await IS.durum({ dataset: { id: b.dataset.id, v: "yayinda" } });
      } });
    },
    async denetleHepsi(b) {
      b.disabled = true;
      await denetle(surumler(s, bul("icerikler", b.dataset.id)).hepsi);
      bildir("Paylaşımlar yeniden denetlendi");
    },
    async yayimAc(b) {
      const p = await cagir2("GET", "marka/" + b.dataset.m), i = p.icerikler.find((x) => x.id === b.dataset.id);
      if (i?.durum !== "onayli") {
        await panoYenile();
        return bildir("Bu içerik az önce değişti", true);
      }
      const v = surumler(p, i), D = v.al(v.son), kop = (k, ad2) => i[k] ? html`<div class="yayim-metin"><p class="oku" ${k === "metin2" ? ham('lang="en"') : ""}>${i[k]}</p><button type="button" class="dugme" data-kop="${k}">${ad2}</button></div>` : "";
      pencere(html`<div class="form yayim"><header><h2>${i.baslik}</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">${[p.marka.ad, p.marka.hesap && "@" + p.marka.hesap.replace(/^@/, ""), TIP[i.tip], [kisaTarih(i.tarih), i.saat].filter(Boolean).join(" ")].filter(Boolean).join(" · ")}</p>
        ${D.length ? html`<div class="yayim-dosya">${D.map((t, n) => html`<a href="${t.url}" target="_blank" rel="noopener" aria-label="${n + 1}. dosyayı aç">${kucuk(t)}<span>${D.length > 1 ? n + 1 + ". " : ""}Aç</span></a>`)}</div>` : ""}${kop("metin", "Metni kopyala")}${kop("metin2", "İngilizce metni kopyala")}
        <p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button class="dugme ana" data-tamam>Yayımlandı</button></footer></div>`, { acildi(d, kapat) {
        d.addEventListener("click", (e) => {
          const k = e.target.closest("[data-kop]")?.dataset.kop;
          if (k) kopyala(i[k]);
        });
        const g = d.querySelector("[data-tamam]");
        g.onclick = async () => {
          g.disabled = true;
          try {
            await cagir2("POST", `icerik/${i.id}/durum`, { durum: "yayinda", rv: i.rv || 0 });
            kapat();
            await panoYenile();
            bildir(`${i.baslik} yayında`);
          } catch (x) {
            d.querySelector(".form-hata").textContent = x.message;
            g.disabled = false;
          }
        };
      } });
    },
    yayinlaToplu(b) {
      const disari = b?.dataset.v === "disari", l = sirala(s.icerikler.filter((i) => disari ? i.ay === b.dataset.ay && i.durum === "taslak" : i.durum === "onayli" && i.tarih && i.tarih < s.bugun && !gunuKacti(i, s.bugun)));
      secPencere({ baslik: "Hangileri yayımlandı?", not: "İşaretli içerikler “Yayında” olur ve aylık rapora girer.", dugme: "Yayımlandı", liste: l.map((i) => ({ id: i.id, ad: i.baslik, alt: tarih(i.tarih) || "", secili: !(i.tarih > s.bugun) && !(i.karar && i.tarih < gunu(i.karar)) })), async yap(idler, kapat) {
        let kalan = 0;
        for (const id of idler) try {
          koy("icerikler", await cagir2("POST", `icerik/${id}/durum`, { durum: "yayinda", rv: l.find((i) => i.id === id).rv || 0 }));
        } catch (e) {
          if (e.kod !== 409) throw e;
          kalan++;
        }
        await yenile();
        kapat();
        bildir([idler.length > kalan && `${idler.length - kalan} içerik yayında`, kalan && `${kalan} içerik az önce değiştiği için işaretlenmedi`].filter(Boolean).join("; "), !!kalan);
      } });
    },
    async cozuldu(b) {
      koy("olaylar", (await cagir2("POST", `icerik/${b.dataset.id}/olay`, { tur: "cozuldu" })).olay);
      ciz();
    },
    /** Müşteri paketi gönderir: bütün kararlar o an kesinleşir. */
    async paketGonder(b) {
      b.disabled = true;
      try {
        await cagir2("POST", `donem/${s.marka.id}/${b.dataset.ay}/karar`, {});
        s.gonderildi = b.dataset.ay;
        await yenile();
        scrollTo(0, 0);
      } catch (e) {
        if (e.kod === 409) await yenile();
        throw e;
      } finally {
        b.disabled = false;
      }
    },
    paketKarar(b) {
      const ay = b.dataset.ay, L = paketIci(s, ay), k = bakilmayan(s, ay).length;
      form({
        baslik: `${ayAdi(ay)} kararını kaydet`,
        not: k ? `Değişiklik istenen içerikleri önce tek tek açıp “Kararı kaydet” ile yazın. Karar girilmemiş ${k === L.length ? k : "kalan " + k} içerik onaylı yazılır. Müşteri henüz dönmediyse bunu kullanmayın; hatırlatın ya da yayınları kaydırın.` : "Bütün içeriklere karar verilmiş. Kaydedince paket kapanır.",
        alanlar: [{ ad: "adina", etiket: "Kararı veren", zorunlu: 1, deger: s.marka.kisi }],
        dugme: "Kararı kaydet",
        async kaydet(v) {
          const y = await cagir2("POST", `donem/${s.marka.id}/${ay}/karar`, { adina: v.adina, kalan: "onay" });
          await yenile();
          bildir(y.revizyon ? `${y.revizyon} içerik revizyonda, ${y.onay} içerik onaylı` : `${ayAdi(ay)} onaylandı`);
        }
      });
    },
    paketGeri(b) {
      const ay = b.dataset.ay;
      form({ baslik: `${ayAdi(ay)} paketi geri açılsın mı?`, not: "Müşteri kararlarını yeniden düzenleyip paketi tekrar gönderebilir. Bu gönderim revizyon hakkından düşmez.", alanlar: [], dugme: "Müşteriye geri aç", async kaydet() {
        await cagir2("POST", `donem/${s.marka.id}/${ay}/geriAc`, {});
        await yenile();
      } });
    },
    async gonderToplu(b) {
      const ay = b?.dataset.ay || s.ay, l = sirala(s.icerikler.filter((i) => i.ay === ay && ["taslak", "revizyon"].includes(i.durum))).sort((a, c) => (c.durum === "revizyon") - (a.durum === "revizyon")), rev = l.some((i) => i.durum === "revizyon"), { maddeler } = await cagir2("GET", "ayar/kontrol");
      let uyarildi = false;
      const eksigi = (i) => eksik(i).filter((x) => !(i.durum === "revizyon" && x === "tarih yok")), yapilmayan = l.filter((i) => i.durum === "revizyon" && !revizyonHazir(i)), kontrol = (M) => html`<details class="kontrol"><summary>Kontrol listesi <small>${M.length} madde</small></summary><ul>${M.map((x) => html`<li>${x}</li>`)}</ul><button type="button" class="yazi" data-liste>Listeyi düzenle</button></details><label class="kutu imza"><input type="checkbox" data-imza> <span>Listeden geçtim: ${s.ben.ad}</span></label>`;
      secPencere({
        baslik: rev ? `${ayAdi(ay)} revizyonunu gönder` : `${ayAdi(ay)} paketini gönder`,
        not: rev ? "Revizyondaki içeriklerin hepsi tek paket olarak gider. Taslakları isterseniz ekleyin." : "İşaretli içerikler tek paket olarak müşteriye açılır. Görseli ya da metni eksik, paylaşıma kapalı olanlar işaretsiz gelir.",
        dugme: "Gönder",
        ek: html`<div class="kontrol-yer">${kontrol(maddeler)}</div>`,
        liste: l.map((i) => {
          const e = eksigi(i), r = i.durum === "revizyon";
          if (yapilmayan.includes(i)) e.unshift("istenen değişiklik yapılmadı");
          return { id: i.id, ad: i.baslik, alt: e.join(", "), uyari: 1, secili: r || !rev && !engel(e), sabit: r };
        }),
        acildi(d) {
          d.addEventListener("click", (e) => {
            if (!e.target.closest("[data-liste]")) return;
            form({ baslik: "Kontrol listesi", not: "Bütün markalar için ortaktır. Müşteriden dönen her hata bir satır olsun.", alanlar: [{ ad: "m", etiket: "Her satıra bir madde", tip: "metin", satir: 10, deger: d.querySelectorAll(".kontrol li").length ? [...d.querySelectorAll(".kontrol li")].map((x) => x.textContent).join("\n") : "" }], async kaydet(v) {
              d.querySelector(".kontrol-yer").innerHTML = kontrol((await cagir2("PUT", "ayar/kontrol", { maddeler: v.m.split("\n") })).maddeler).s;
              d.querySelector(".kontrol").open = true;
            } });
          });
        },
        async yap(idler, kapat, d) {
          if (!d.querySelector("[data-imza]").checked) throw new Error("Göndermeden önce listeden geçip işaretleyin.");
          if (yapilmayan.length && !uyarildi) {
            uyarildi = true;
            throw new Error(`${yapilmayan.length} içerikte istenen değişiklik yapılmadı görünüyor. Yaptıysanız ya da nedenini not olarak yazdıysanız bir kez daha “Gönder”e basın.`);
          }
          await cagir2("POST", `marka/${s.marka.id}/gonder`, { idler });
          await cagir2("PUT", `donem/${s.marka.id}/${ay}`, { kontrol: true });
          kapat();
          await yenile();
          mesaj("yeni", { ay, sayi: idler.length, rev, son: paketGunu(s, ay)?.d?.son, ilk: paketGunu(s, ay)?.ilkYayin }, s.marka, s.baglantilar);
        }
      });
    },
    async hatirlat(b) {
      const p = s.marka?.id === b.dataset.id ? s : await cagir2("GET", "marka/" + b.dataset.id), ay = b.dataset.ay, L = paketIci(p, ay), g = paketGunu(p, ay)?.d;
      mesaj("hatirlat", { ay, sayi: L.length, bakilan: L.length - bakilmayan(p, ay).length, son: g?.son, gecti: g?.gecikti }, p.marka, p.baglantilar, "hatirlatma");
    },
    async notIste(b) {
      const p = s.marka?.id === b.dataset.id ? s : await cagir2("GET", "marka/" + b.dataset.id), ay = b.dataset.ay, d = p.donemler.find((x) => x.ay === ay), t = tarihler(p.marka, ay, d);
      mesaj(d?.istendi ? "notHatirlat" : "not", { ay, son: t?.kilit, teslim: t?.teslim }, p.marka, p.baglantilar, d?.istendi ? "hatirlatma" : "istendi");
    },
    async yapildi(b) {
      koy("icerikler", (await cagir2("POST", `icerik/${b.dataset.id}/olay`, { tur: "yapildi" })).icerik);
      await yenile();
    },
    async yonSonuc(b) {
      const g = s.markalar.find((m) => m.id === b.dataset.id).ozet.toplanti.yon, v = g.sonuc === b.dataset.v ? null : b.dataset.v;
      await cagir2("PUT", `donem/${b.dataset.id}/${b.dataset.ay}`, { sonuc: v });
      g.sonuc = v;
      ciz();
    },
    /** Bütün markaların teslim günü tek pencerede yazılır; sonrası kendiliğinden işler. */
    teslimGunleri() {
      const M = s.markalar.filter((m) => !m.arsiv);
      pencere(html`<form class="form"><header><h2>Teslim günleri</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">Paketin müşteriye gittiği gün. “Önceki ay”: Şubat paketi Ocak’ın o günü gider.</p>
        <ul class="gun-liste">${M.map((m) => html`<li data-m="${m.id}"><b>${m.ad}</b><input type="number" inputmode="numeric" min="1" max="31" value="${m.teslimGunu || ""}" placeholder="Gün" aria-label="${m.ad} teslim günü"><select aria-label="${m.ad} teslim ayı">${[["onceki", "Önceki ay"], ["ayni", "Aynı ay"]].map(([k, ad2]) => html`<option value="${k}" ${(m.teslimAy || "onceki") === k ? ham("selected") : ""}>${ad2}</option>`)}</select></li>`)}</ul>
        <p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">Kaydet</button></footer></form>`, { acildi(d, kapat) {
        d.querySelector("form").onsubmit = async (e) => {
          e.preventDefault();
          const g = d.querySelector(".ana");
          if (g.disabled) return;
          g.disabled = true;
          try {
            for (const l of d.querySelectorAll("[data-m]")) {
              const m = M.find((x) => x.id === l.dataset.m), gun2 = +l.querySelector("input").value || null, ay = l.querySelector("select").value;
              if (gun2 !== (m.teslimGunu || null) || gun2 && ay !== (m.teslimAy || "onceki")) await cagir2("PUT", "marka/" + m.id, { teslimGunu: gun2, teslimAy: ay });
            }
            Object.assign(s, await cagir2("GET", "markalar"));
            kapat();
            ciz();
            bildir("Teslim günleri yazıldı");
          } catch (x) {
            d.querySelector(".form-hata").textContent = x.message;
            g.disabled = false;
          }
        };
      } });
    },
    toplantiGit(b) {
      s.toplantida = b.dataset.v;
      ciz(true);
    },
    async takvimLinki() {
      const { anahtar: anahtar3 } = await cagir2("POST", s.ekip ? "ayar/takvim" : "takvim", {}), u = `${kokAdres || location.origin}/takvim/${anahtar3}.ics`;
      pencere(html`<div class="form"><header><h2>Takvimime ekle</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">${s.ekip ? "Bütün markaların not, iç bitiş, teslim, dönüş ve yayın günleri takviminize düşer; değişince kendiliğinden güncellenir. Müşteriye vermeyin." : "Sizi ilgilendiren son günler, buluşmalar ve onaylı yayınlar takviminize düşer; tarih değişirse kendiliğinden güncellenir."}</p><footer><button class="dugme" data-l="kopya">Linki kopyala</button><a class="dugme" href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(u.replace(/^https?/, "webcal"))}" target="_blank" rel="noopener">Google Takvim</a><a class="dugme ana" href="${u.replace(/^https?/, "webcal")}">Telefon takvimi</a></footer></div>`, { acildi(d) {
        d.querySelector("[data-l]").onclick = () => kopyala(u);
      } });
    },
    /** Paketin yayımlanmamış içeriklerini yayın günlerine dağıtır. Yeri sabit olan (14 Şubat gibi) oynamaz; önce önizleme görünür. */
    async diz(b) {
      if (b.dataset.ay) s.ay = b.dataset.ay;
      const ay = s.ay, y = yayinDuzeni(s.marka), l = sirala(s.icerikler.filter((i) => i.ay === ay && i.durum !== "yayinda")), bos2 = l.filter((i) => !i.tarih).length, gec = l.filter((i) => i.tarih && i.tarih < s.bugun).length;
      if (!l.length) return bildir("Dizilecek içerik yok");
      const yarin = gunEkle(s.bugun, 1), ilk = [ay + "-01", yarin].sort()[1], plan = (d) => {
        const f = d.querySelector("form"), G = [...f.querySelectorAll("[name=gun]:checked")].map((x) => +x.value), sabit = new Set([...f.querySelectorAll("[data-sabit]:checked")].map((x) => x.value)), S = /* @__PURE__ */ new Map(), dolu = new Set([...s.icerikler.filter((i) => i.tarih && !l.includes(i)), ...l.filter((i) => sabit.has(i.id))].map((i) => i.tarih));
        let t = f.elements.bas.value || ilk;
        for (const i of l) {
          if (sabit.has(i.id)) {
            S.set(i.id, { tarih: i.tarih, saat: i.saat });
            continue;
          }
          let n = 0;
          while (G.length && (!G.includes(haftaGunu(t)) || dolu.has(t)) && n++ < 400) t = gunEkle(t, 1);
          S.set(i.id, G.length ? { tarih: t, saat: f.elements.saat.value } : { tarih: i.tarih, saat: i.saat });
          if (G.length) t = gunEkle(t, 1);
        }
        return S;
      };
      pencere(html`<form class="form"><header><h2>${ayAdi(ay)} yayınlarını diz</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">${[bos2 && `${bos2} içeriğin günü yok`, gec && `${gec} yayının günü geçti`].filter(Boolean).join(", ") || "Sıra korunur, günler yeniden dağıtılır"}. ${bos2 || gec ? "Günü olanlar yerinde kalır; oynayacakların “Sabit” işaretini kaldırın." : "Yerinde kalacak olanları sabitleyin."}</p>
        <div class="diz-ayar"><span class="parcali" role="group" aria-label="Yayın günleri">${GUNLER.map((g, n) => html`<label><input type="checkbox" name="gun" value="${n}" ${y.gunler.includes(n) ? ham("checked") : ""}>${g}</label>`)}</span><label>Başlangıç <input type="date" name="bas" value="${ilk}" min="${s.bugun}"></label><label>Saat <input type="time" name="saat" value="${y.saat}"></label></div>
        <ul class="diz-liste">${l.map((i) => html`<li data-i="${i.id}"><b>${i.baslik}</b><small></small><label class="kutu"><input type="checkbox" data-sabit value="${i.id}" ${i.tarih ? (bos2 || gec) && (i.tarih >= s.bugun || i.durum === "onayli" && !gunuKacti(i, s.bugun)) ? ham("checked") : "" : ham("disabled")}> Sabit</label></li>`)}</ul><p class="uyari" data-tasan hidden></p><p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">Tarihleri yaz</button></footer></form>`, { acildi(d, kapat) {
        const goster = () => {
          const S = plan(d);
          for (const i of l) {
            const x = S.get(i.id), e = d.querySelector(`[data-i="${i.id}"] small`), ayni = x.tarih === i.tarih;
            e.textContent = `${!ayni && i.tarih ? kisaTarih(i.tarih) + " → " : ""}${x.tarih ? `${kisaTarih(x.tarih)} ${GUNLER[haftaGunu(x.tarih)]}${isGunuMu(x.tarih) || haftaGunu(x.tarih) > 4 ? "" : ", resmî tatil"}` : "gün yok"}`;
            e.className = ayni ? "" : "degisti";
          }
          const n = [...S.values()].filter((x) => x.tarih?.slice(0, 7) > ay).length, u = d.querySelector("[data-tasan]");
          u.hidden = !n;
          u.textContent = `${n} yayın ${ayAdi(ay)} dışına taşıyor. Haftaya bir yayın günü ekleyin ya da içerik sayısını azaltın.`;
        };
        goster();
        d.addEventListener("input", goster);
        const g = d.querySelector(".ana");
        d.querySelector("form").onsubmit = async (e) => {
          e.preventDefault();
          if (g.disabled) return;
          g.disabled = true;
          const S = plan(d), D = l.filter((i) => {
            const x = S.get(i.id);
            return x.tarih !== i.tarih || (x.saat || "") !== (i.saat || "");
          }), once = D.map((i) => ({ id: i.id, eski: S.get(i.id).tarih, tarih: i.tarih, saat: i.saat })), marka = s.marka.id;
          try {
            const { sayi: sayi2, atlanan } = await cagir2("POST", `marka/${marka}/diz`, { satirlar: D.map((i) => ({ id: i.id, eski: i.tarih || null, ...S.get(i.id) })) });
            await yenile();
            kapat();
            bildir((sayi2 ? `${sayi2} yayının günü yazıldı` : "Değişen gün yok") + (atlanan ? `; ${atlanan} içerik bu sırada değiştiği için atlandı` : ""), !!atlanan, sayi2 && once.every((x) => x.tarih) ? async () => {
              await cagir2("POST", `marka/${marka}/diz`, { satirlar: once });
              if (s.marka?.id === marka) await yenile();
            } : void 0);
          } catch (x) {
            d.querySelector(".form-hata").textContent = x.message;
            g.disabled = false;
          }
        };
      } });
    },
    bulusma(b) {
      const x = b.dataset.id ? bul("bulusmalar", b.dataset.id) : {};
      if (!x) return;
      const yaz2 = x.id && alanKaydet("bulusma/" + x.id, x, () => bul("bulusmalar", x.id), (k, v) => [[k, { ad: "konu", url: "link", karar: "kararlar", tarih: "tarih", saat: "saat", tur: "tür" }[k], v]]);
      const cekim = (x.tur || b.dataset.tur) === "cekim", tur = Object.entries(BULUSMA_ADI).filter(([k]) => k !== "cekim");
      form({
        baslik: x.id ? cekim ? "Çekimi düzenle" : "Buluşmayı düzenle" : cekim ? "Yeni çekim" : "Yeni buluşma",
        sakla: x.id ? void 0 : `bulusma.${cekim}.${s.marka.id}`,
        degisti: linkDegisti,
        not: "Müşteri görür. İleri tarihli olan Gündem’de ve takvimde görünür.",
        alanlar: [
          ...cekim ? [] : [{ ad: "tur", etiket: "Tür", tip: "secim", secenek: tur, deger: x.tur || "workshop" }],
          { ad: "ad", etiket: cekim ? "Ne, nerede" : "Konu", deger: x.ad, zorunlu: 1, ornek: cekim ? "Showroom, yeni koleksiyon" : "Marka yönü ve ilk altı ay" },
          { ad: "tarih", etiket: "Tarih", tip: "date", deger: x.tarih || (cekim ? "" : s.bugun), zorunlu: 1, yarim: 1 },
          { ad: "saat", etiket: "Saat", tip: "time", deger: x.saat, yarim: 1 },
          { ad: "url", etiket: cekim ? "Çekim planı linki" : "Sunum linki", tip: "url", deger: x.url, ipucu: cekim ? "" : "Figma, Drive ya da Slides. Sonra da eklenebilir." },
          ...cekim ? [] : [{ ad: "karar", etiket: "Çıkan kararlar", tip: "metin", satir: 5, deger: x.karar, ipucu: "Her satıra bir karar. En üstte, “Geçerli kararlar”da durur." }]
        ],
        async kaydet(v, _, fark3) {
          const y = x.id ? Object.keys(fark3).length ? await yaz2(_, fark3) : x : await cagir2("POST", "bulusma", { ...v, ...cekim ? { tur: "cekim" } : {}, marka: s.marka.id });
          if (!cekim) s.dosya = y.id;
          await yenile();
        },
        sil: x.id && { yap: async () => {
          await cagir2("DELETE", "bulusma/" + x.id);
          s.dosya = null;
          await yenile();
        } }
      });
    },
    cekim(b) {
      const x = bul("bulusmalar", b.dataset.id);
      pencere(html`<div class="form"><header><h2>${x.ad}</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p>Çekim, ${gunAdi(x.tarih)}${x.saat ? ", " + x.saat : ""}</p>${x.url ? html`<footer><a class="dugme" href="${x.url}" target="_blank" rel="noopener">Çekim planını aç</a></footer>` : ""}</div>`);
    },
    icerikEkle(b) {
      form({ baslik: "Yeni içerik", sakla: "yeni." + s.marka.id, degisti: linkDegisti, alanlar: [{ ad: "url", etiket: "Dosya linkleri", tip: "metin", satir: 2, ipucu: "Her satıra bir link. Sonra da eklenebilir." }, ...icerikAlanlari(b?.dataset.tarih ? { tarih: b.dataset.tarih, ay: b.dataset.tarih.slice(0, 7) } : {})], async kaydet({ url, ...v }) {
        const r = await cagir2("POST", `marka/${s.marka.id}/toplu`, { satirlar: [{ ...icerikVeri(v), linkler: url.split(/\s+/).filter(Boolean) }] });
        await yenile();
        git3("icerik", r.icerikler[0].id);
        denetle(r.teslimler);
      } });
    },
    icerikDuzenle(b) {
      const i = bul("icerikler", b.dataset.id);
      form({ baslik: "İçeriği düzenle", sakla: "icerik." + i.id, not: i.durum === "onayli" ? "Bu içerik onaylı." : i.durum === "onayda" || i.durum === "revizyon" ? "Bu içerik müşteriye açık; değişiklik hemen görünür." : null, alanlar: [...i.durum === "onayli" ? [{ ad: "kucuk", etiket: "Metni değiştirirseniz", tip: "secim", secenek: [["", "Yeniden onaya gitsin"], ["1", "Yalnız yazım düzeltmesi, onay kalsın"]] }] : [], ...icerikAlanlari(i)], async kaydet(_, d, { kucuk: kucuk2, ...fark3 }) {
        if (!Object.keys(fark3).length) return;
        await cagir2("PUT", "icerik/" + i.id, { ..."platform" in fark3 ? icerikVeri(fark3) : fark3, ...kucuk2 ? { kucuk: true } : {}, rv: i.rv || 0 });
        await yenile();
      }, sil: { yap: async () => {
        await cagir2("DELETE", "icerik/" + i.id);
        await yukle(s.marka.id);
        git3("icerik");
      } } });
    },
    async planAl() {
      const { planAl: planAl2 } = await Promise.resolve().then(() => (init_plan2(), plan_exports));
      planAl2({ s, cagir: cagir2, async bitti(r) {
        s.ay = r.ay;
        await yenile();
        git3("icerik", r.ay);
        bildir([r.icerikler.length && `${r.icerikler.length} içerik eklendi`, r.surum && `${r.surum} içerik güncellendi`].filter(Boolean).join(", "));
        denetle(r.teslimler);
      } });
    },
    toplu() {
      const [y, a] = s.ay.split("-").map(Number), oku = (t) => ((R) => {
        const A = [...new Set(R.map((x) => x.tarih?.ay).filter(Boolean))], tek = A.length === 1 && A[0] !== a && ((Y) => `${Y}-${String(A[0]).padStart(2, "0")}`)(R.find((x) => x.tarih).tarih.yil || y + (A[0] - a < -6 ? 1 : A[0] - a > 6 ? -1 : 0));
        return R.map((x) => {
          const ty = x.tarih?.yil || y + (x.tarih && x.tarih.ay - a < -6 ? 1 : x.tarih && x.tarih.ay - a > 6 ? -1 : 0), td = x.tarih && `${ty}-${String(x.tarih.ay).padStart(2, "0")}-${String(x.tarih.gun).padStart(2, "0")}`;
          const kay = td && (+td.slice(0, 4) - y) * 12 + +td.slice(5, 7) - a;
          return { baslik: x.baslik || "Adsız içerik", tip: x.tip || (x.linkler.length > 1 ? "carousel" : "post"), ay: td && (Math.abs(kay) > 1 || kay && !R.some((z) => z.tarih?.ay === a)) ? td.slice(0, 7) : !td && tek || s.ay, tarih: td || null, saat: x.saat, linkler: x.linkler };
        });
      })(topluCoz(t));
      form({
        baslik: `${ayAdi(s.ay)}: toplu ekle`,
        not: "Her satır bir içerik. Tarih, tür, başlık ve linkleri istediğiniz sırayla yazın.",
        dugme: "Taslak olarak ekle",
        alanlar: [{ ad: "metin", etiket: "Liste", tip: "metin", satir: 9, zorunlu: 1, deger: bellek.getItem("hub.toplu." + s.marka.id), ornek: `05.${String(a).padStart(2, "0")} reels Showroom turu https://drive.google.com/…
08.${String(a).padStart(2, "0")} post Yeni koleksiyon https://drive.google.com/…` }, { ad: "sorumlu", etiket: "Hepsinin sorumlusu", oneri: ekipAdlari(s), ipucu: "İsteğe bağlı. Müşteri görmez." }],
        degisti(_, v, d) {
          bellek.setItem("hub.toplu." + s.marka.id, v.metin);
          d.querySelector("[data-ek=metin]").innerHTML = html`<ul class="on-liste">${oku(v.metin).map((x) => html`<li><b>${x.baslik}</b> <span>${TIP[x.tip]}${x.tarih ? ", " + tarih(x.tarih) : ", tarih yok"}${x.saat ? " " + x.saat : ""}, ${x.linkler.length || "link yok"}${x.linkler.length ? " link" : ""}${x.ay === s.ay ? "" : `, ${ayAdi(x.ay)} paketi`}</span>${tekrar(x.linkler).map((y2) => html`<small class="uyari">${y2}</small>`)}</li>`)}</ul>`.s;
        },
        async kaydet(v) {
          const r = await cagir2("POST", `marka/${s.marka.id}/toplu`, { satirlar: oku(v.metin).map((x) => ({ ...x, sorumlu: v.sorumlu })) });
          bellek.removeItem("hub.toplu." + s.marka.id);
          s.ay = r.icerikler.some((i) => i.ay === s.ay) ? s.ay : r.icerikler[0].ay;
          await yenile();
          git3("icerik", s.ay);
          bildir([...new Set(r.icerikler.map((i) => i.ay))].sort().map((x) => `${ayAdi(x)}: ${r.icerikler.filter((i) => i.ay === x).length} taslak`).join(", ") + " eklendi");
          denetle(r.teslimler);
        }
      });
    },
    // Yalnız sorumlusu boş olanlara yazılır; bu sırada başkasının yazdığı ad durur.
    sorumluAta() {
      const l = sorumlusuz(s), marka = s.marka.id;
      if (!l.length) return bildir("Bu ayda sorumlusu boş içerik yok");
      form({ baslik: "Boş olanların sorumlusu", not: `${ayAdi(s.ay)} planında sorumlusu yazılmamış ${l.length} içeriğe yazılır. Ötekiler değişmez.`, dugme: "Ata", alanlar: [{ ad: "sorumlu", etiket: "Sorumlu", zorunlu: 1, oneri: ekipAdlari(s), ipucu: "Müşteri görmez" }], async kaydet(v) {
        const { sayi: sayi2 } = await cagir2("POST", `marka/${marka}/sorumlu`, { idler: l.map((i) => i.id), sorumlu: v.sorumlu });
        await yenile();
        bildir(sayi2 ? `${sayi2} içeriğin sorumlusu yazıldı` : "Bu içeriklere bu sırada sorumlu yazılmış; değişiklik yapılmadı");
      } });
    },
    teslimEkle(b) {
      teslimFormu({ icerik: bul("icerikler", b.dataset.id), yeniSurum: !!b.dataset.yeni });
    },
    teslimDuzenle(b) {
      teslimFormu({ t: bul("teslimler", b.dataset.id) });
    },
    dosyaEkle() {
      teslimFormu({});
    },
    // Geniş ekranda dosya sağdaki alanda, telefonda tam boy pencerede açılır.
    dosyaAc(b) {
      const L = dosyaListesi(s, s.yol[0]), t = L.find((x) => x.id === b.dataset.id) || bul("teslimler", b.dataset.id) || stratejiYolu(s).find((x) => x.id === b.dataset.id);
      if (!t) return;
      if (s.yol[0] === "strateji") {
        s.dosya = t.id;
        ciz();
        if (!matchMedia("(min-width:961px)").matches) kok2.querySelector(".kuyu")?.scrollIntoView({ block: "start" });
        return;
      }
      if (!["dosyalar", "strateji"].includes(s.yol[0]) || !matchMedia("(min-width:961px)").matches) return dosyaPenceresi(L.includes(t) ? L : [t], t);
      s.dosya = t.id;
      ciz();
    },
    dosyaGit(b) {
      const L = dosyaListesi(s, s.yol[0]), n = L.findIndex((x) => x.id === (s.yol[0] === "strateji" ? kok2.querySelector(".yol-satir.secili [data-id]")?.dataset.id : kok2.querySelector(".kuyu .sahne-alt [data-is=kirik]")?.dataset.id));
      s.dosya = L[(n + +b.dataset.yon + L.length) % L.length].id;
      ciz();
    },
    buyut(b) {
      const t = acik.get(b.dataset.id), L = dosyaListesi(s, s.yol[0]);
      if (t) dosyaPenceresi(!t.icerik && L.some((x) => x.id === t.id) ? L : [t], t);
    },
    oynat(b) {
      oynat(b.closest(".vid"));
    },
    hafif(b) {
      hafif(b.closest(".vid"));
    },
    yenidenDene(b) {
      baslatCerceve(b.closest(".kare"));
    },
    odak() {
      const ay = s.ay, oku = () => s.donemler.find((x) => x.ay === ay), d = oku() || {}, AD = { odak: "müşterinin notları", yon: "kreatif yön", teslim: "teslim günü", klasor: "plan klasörü" }, t = tarihler(s.marka, ay, d), yaz2 = alanKaydet(`donem/${s.marka.id}/${ay}`, d, oku, (k, x) => [[k, AD[k], x]]);
      form({
        baslik: `${ayAdi(ay)} notları`,
        sakla: `odak.${s.marka.id}.${ay}`,
        not: t && s.bugun > t.kilit ? `Bu ayın notları ${gunAdi(t.kilit)} günü kapandı. Yeni gelen isteği ${ayAdi(ayKay(ay, 1))} ayına yazın; acilse buraya ekleyin.` : null,
        alanlar: [
          { ad: "odak", etiket: "Müşterinin notları", tip: "metin", satir: 4, deger: d.odak, ipucu: "Müşteri görür. E-postadan ya da WhatsApp’tan geleni yapıştırın." },
          { ad: "yon", etiket: "Kreatif yön", tip: "metin", satir: 4, deger: d.yon, ipucu: "Müşteri görmez. Aylık toplantıdan gelir." },
          { ad: "teslim", etiket: "Bu ayın teslim günü", tip: "date", deger: d.teslim || t?.teslim || "", yarim: 1, ipucu: "Kayarsa yalnız burayı değiştirin; öteki tarihler ondan çıkar." },
          { ad: "klasor", etiket: "Drive plan klasörü", tip: "url", deger: d.klasor, yarim: 1 }
        ],
        degisti: linkDegisti,
        async kaydet(_, pen, fark3) {
          if (Object.keys(fark3).length) koy("donemler", await yaz2(pen, fark3));
          await yenile();
        }
      });
    },
    etkinlikEkle() {
      IS.etkinlikDuzenle({ dataset: {} });
    },
    etkinlikDuzenle(b) {
      const e = b.dataset.id ? bul("etkinlikler", b.dataset.id) : {};
      form({ baslik: e.id ? "Etkinliği düzenle" : "Yeni etkinlik", alanlar: [{ ad: "ad", etiket: "Ad", deger: e.ad, zorunlu: 1 }, { ad: "tarih", etiket: "Başlangıç", tip: "date", deger: e.tarih, yarim: 1 }, { ad: "bitis", etiket: "Bitiş", tip: "date", deger: e.bitis, yarim: 1 }, { ad: "belirsiz", etiket: "Tarih belli değilse", deger: e.belirsiz, ornek: "Son çeyrek", yarim: 1 }, { ad: "yer", etiket: "Ülke veya yer", deger: e.yer, yarim: 1 }, { ad: "not", etiket: "Not", tip: "metin", satir: 2, deger: e.not }], async kaydet(v) {
        await cagir2(e.id ? "PUT" : "POST", "etkinlik" + (e.id ? "/" + e.id : ""), { ...v, marka: s.marka.id });
        await yenile();
      }, sil: e.id && { yap: async () => {
        await cagir2("DELETE", "etkinlik/" + e.id);
        await yenile();
      } } });
    },
    etkinlik(b) {
      const e = bul("etkinlikler", b.dataset.id);
      pencere(html`<div class="form"><header><h2>${e.ad}</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p>${tarih(e.tarih)}${e.bitis ? " – " + tarih(e.bitis) : ""}${e.yer ? " · " + e.yer : ""}</p>${e.not ? html`<p>${e.not}</p>` : ""}</div>`);
    },
    async arsivdenCikar(b) {
      await cagir2("PUT", "marka/" + b.dataset.id, { arsiv: false });
      await yonlendir();
      bildir("Marka panoya döndü");
    },
    markaDuzenle(b) {
      const m = b.dataset.yeni ? {} : s.marka, h = m.aylikHedef || {}, alanlar = [
        { ad: "ad", etiket: "Marka adı", deger: m.ad, zorunlu: 1 },
        { ad: "hesap", etiket: "Instagram hesabı", deger: m.hesap, ornek: "markaadi", yarim: 1 },
        { ad: "kisi", etiket: "Müşteride onay veren", deger: m.kisi, yarim: 1 },
        { ad: "teslimGunu", etiket: "Aylık teslim günü", tip: "number", deger: m.teslimGunu, ornek: "Örneğin 15", yarim: 1 },
        { ad: "teslimAy", etiket: "Teslim hangi ayda", tip: "secim", secenek: [["onceki", "Bir önceki ayda"], ["ayni", "Aynı ayın içinde"]], deger: m.teslimAy || "onceki", yarim: 1 },
        { ad: "aylikSayi", etiket: "Ayda kaç içerik", tip: "number", deger: m.aylikSayi || Object.values(h).reduce((a, n) => a + (+n || 0), 0) || "", ornek: "12", yarim: 1 },
        { ad: "muhatap", etiket: "Stüdyodaki muhatabı", deger: m.muhatap, yarim: 1, ornek: "Ad, e-posta ya da telefon", ipucu: "Müşteri sayfasında görünür." },
        { ad: "donusGun", etiket: "Müşteri dönüşü, iş günü", tip: "number", deger: m.donusGun ?? 3, yarim: 1, devam: 1 },
        { ad: "yayinSaat", etiket: "Yayın saati", tip: "time", deger: yayinDuzeni(m).saat, yarim: 1, devam: 1 },
        { ad: "yayinlar", etiket: "Yayın günleri", deger: yayinDuzeni(m).gunler.map((n) => GUNLER[n]).join(", "), ornek: "Sal, Per", yarim: 1, devam: 1 },
        ...m.id ? [{ ad: "logo", etiket: "Logo linki", tip: "url", deger: m.logo, yarim: 1, devam: 1 }, { ad: "kapak", etiket: "Ana sayfa kapağı", tip: "url", deger: m.kapak, ipucu: "Drive’daki yatay bir görselin linki. Boşsa son içerikler görünür.", devam: 1 }] : []
      ];
      const etiket = (k) => alanlar.find((a) => a.ad === k).etiket, yaz2 = alanKaydet("marka/" + m.id, m, () => s.marka, (k, x, eski) => k === "yayinGun" ? [["yayinlar", etiket("yayinlar"), (x || []).map((n) => GUNLER[n]).join(", ")]] : [[k, etiket(k), String(x ?? "")]]);
      form({
        baslik: m.id ? "Marka ayarları" : "Yeni marka",
        alanlar,
        async kaydet(v, d, fark3) {
          const veri = (o) => {
            const y2 = { ...o };
            if ("hesap" in y2) y2.hesap = y2.hesap.replace(/^@/, "");
            if ("yayinlar" in y2) {
              y2.yayinGun = String(y2.yayinlar).toLocaleLowerCase("tr").replace(/pazartesi/g, "pzt").replace(/cumartesi/g, "cmt").split(/[,\s]+/).map((g) => GUNLER.findIndex((x) => g && x.toLocaleLowerCase("tr") === g.toLocaleLowerCase("tr").slice(0, 3))).filter((n) => n >= 0);
              delete y2.yayinlar;
            }
            return y2;
          };
          if (m.id && !Object.keys(fark3).length) return;
          const y = m.id ? await yaz2(d, veri(fark3)) : await cagir2("POST", "marka", veri(v));
          s.markalar = null;
          if (m.id) await yenile();
          else location.hash = "#" + y.id + ".icerik";
        },
        sil: m.id && { etiket: m.arsiv ? "Arşivden çıkar" : "Arşivle", uyari: m.arsiv ? "Panoya dönsün mü?" : "Arşivlensin mi? Sonra geri alınabilir", yap: async () => {
          await cagir2("PUT", "marka/" + m.id, { arsiv: !m.arsiv });
          s.marka = null;
          location.hash = "#markalar";
        } }
      });
    },
    linkler() {
      const cizL = (d) => {
        d.innerHTML = html`<div class="form"><header><h2>Müşteri linkleri</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">Her kişiye kendi linkini verin; kararlar o adla kaydedilir. Linki olan herkes sayfayı açabilir.</p>
        <div class="linkler">${s.baglantilar.map((k) => html`<div><b>${k.ad}</b><small>${k.rol === "onay" ? "Onaylayan" : "İzleyen"}</small><span class="bosluk"></span><button class="dugme" data-l="kopya" data-id="${k.id}">Linki kopyala</button><a class="dugme" href="${link(k)}" target="_blank" rel="noopener">Müşteri gözüyle aç</a><button class="yazi" data-l="yenile" data-id="${k.id}">Linki yenile</button><button class="yazi" data-l="sil" data-id="${k.id}">Sil</button></div>`)}</div>
        <form class="yeni-link"><label class="gizli" for="yl-ad">Ad</label><input id="yl-ad" name="ad" required placeholder="Kişi adı"><label class="gizli" for="yl-rol">Yetki</label><select id="yl-rol" name="rol"><option value="onay">Onaylayan</option><option value="izle">İzleyen</option></select><button class="dugme ana">Ekle</button></form></div>`.s;
      };
      pencere("", { acildi(d) {
        cizL(d);
        const emin = {};
        d.addEventListener("submit", async (e) => {
          e.preventDefault();
          try {
            koy("baglantilar", await cagir2("POST", "baglanti", { marka: s.marka.id, ...Object.fromEntries(new FormData(e.target)) }));
            cizL(d);
          } catch (x) {
            bildir(x.message, true);
          }
        });
        d.addEventListener("click", async (e) => {
          const b = e.target.closest("[data-l]");
          if (!b) return;
          const k = bul("baglantilar", b.dataset.id), t = b.dataset.l;
          if (t === "kopya") return kopyala(link(k));
          if (!emin[t + k.id]) {
            emin[t + k.id] = 1;
            b.textContent = t === "sil" ? "Emin misiniz?" : "Eski link kapanır, emin misiniz?";
            return;
          }
          try {
            if (t === "sil") {
              await cagir2("DELETE", "baglanti/" + k.id);
              s.baglantilar = s.baglantilar.filter((x) => x !== k);
            } else {
              koy("baglantilar", await cagir2("POST", `baglanti/${k.id}/yenile`, {}));
              bildir("Yeni link hazır; eskisi kapandı");
            }
            cizL(d);
          } catch (x) {
            bildir(x.message, true);
          }
        });
      } });
    }
  };
  const duz2 = (x) => String(x ?? "").replace(/\r\n?/g, "\n"), birak = (ad2, id, h) => {
    const y = s[ad2]?.[id];
    if (!y) return;
    delete y[h];
    if (!Object.keys(y).length) delete s[ad2][id];
  }, tut2 = (ad2, id, h, v) => {
    s[ad2] = { ...s[ad2], [id]: { ...s[ad2]?.[id], [h]: v } };
  };
  const cakisan = (id) => Object.keys(s.cakis?.[id] || {})[0], hucreBitti = (id, h) => ["hucre", "cakis", "gorulen"].forEach((ad2) => birak(ad2, id, h));
  IS.hucreBirak = (b) => {
    const id = b.closest(".ay-satir").dataset.id;
    hucreBitti(id, cakisan(id));
    ciz();
  };
  IS.hucreDene = (b) => {
    const r = b.closest(".ay-satir"), id = r.dataset.id, c = cakisan(id);
    for (const h of c ? [c] : Object.keys(s.hucre?.[id] || {})) {
      const x = r.querySelector(`[data-hucre=${h}]`);
      if (c) {
        x.dataset.gorulen = s.cakis[id][h];
        birak("cakis", id, h);
      }
      x.dispatchEvent(new Event("change", { bubbles: true }));
    }
  };
  const ortam = { s, cagir: cagir2, ciz, yenile, git: git3, koy, bul, form, pencere, bildir, link };
  document.addEventListener("click", (e) => {
    const g = e.target.closest?.(".isaret-kip .resim");
    if (!g || e.target.closest(".nokta")) return;
    const k = g.getBoundingClientRect(), yuz = (a, b) => Math.round(Math.min(100, Math.max(0, 100 * a / b)) * 10) / 10, id = document.querySelector("[data-form=yorum]").dataset.id;
    const nokta = { t: g.dataset.t, x: yuz(e.clientX - k.left, k.width), y: yuz(e.clientY - k.top, k.height) }, surum = surumler(s, bul("icerikler", id)).son;
    form({ baslik: "Bu noktaya not", dugme: "Notu bırak", not: s.ekip ? "Müşteri bu notu görür." : null, alanlar: [{ ad: "metin", etiket: "Burada ne değişsin?", tip: "metin", satir: 3, zorunlu: 1 }], async kaydet(v) {
      const y = await cagir2("POST", `icerik/${id}/olay`, { tur: "yorum", metin: v.metin, nokta, surum });
      koy("olaylar", y.olay);
      ciz();
      bildir(s.ekip ? "Not eklendi" : "İşaret eklendi. Hepsi bitince “Değişiklik iste”ye basın.");
    } });
  });
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-is]");
    if (!b) return;
    const f = IS[b.dataset.is] || raporEylem[b.dataset.is];
    if (!f) return;
    if (b.dataset.mesgul) return;
    b.dataset.mesgul = 1;
    try {
      await (IS[b.dataset.is] ? f(b) : f(ortam, b));
    } catch (x) {
      if (!x.iptal) bildir(x.message, true);
    } finally {
      delete b.dataset.mesgul;
    }
  });
  document.addEventListener("submit", async (e) => {
    const f = e.target.closest("[data-form=yorum]");
    if (!f) return;
    e.preventDefault();
    const v = new FormData(f), g = f.querySelector("button");
    if (!v.get("metin").trim() || g.disabled) return;
    g.disabled = true;
    try {
      const y = await cagir2("POST", `icerik/${f.dataset.id}/olay`, { tur: "yorum", metin: v.get("metin"), ic: !!v.get("ic") });
      koy("olaylar", y.olay);
      f.reset();
      f.querySelector("textarea").value = "";
      bellek.removeItem("hub.not." + f.dataset.id);
      ciz();
    } catch (x) {
      bildir(x.message, true);
    } finally {
      g.disabled = false;
    }
  });
  const sira = {}, benim = {};
  document.addEventListener("change", (e) => {
    const h = e.target.dataset.hucre, r = h && e.target.closest(".ay-satir");
    if (!r) return;
    const x = e.target, id = r.dataset.id, n = r.querySelector("[role=status]"), deger = x.value, marka = s.marka.id, ilk = bul("icerikler", id), gorulen2 = x.dataset.gorulen;
    n.className = "";
    n.textContent = "Kaydediliyor…";
    sira[id] = (sira[id] || Promise.resolve()).then(async (once) => {
      const burada = () => s.marka?.id === marka, son = () => [burada() && bul("icerikler", id), once, ilk].filter(Boolean).sort((a, c) => (c.rv || 0) - (a.rv || 0))[0];
      const degisti = () => {
        const v = duz2(son()[h]);
        if (v === duz2(gorulen2) || v === duz2(deger) || v === benim[id + h]) return false;
        tut2("cakis", id, h, v);
        return true;
      };
      const kalan = () => {
        const v = s.hucre?.[id];
        n.className = v ? "uyari" : "";
        if (v) n.innerHTML = kayitsiz(s.cakis?.[id]?.[cakisan(id)]).s;
        return !!v;
      };
      let y;
      try {
        if (degisti()) throw new Error("Başkası değiştirdi");
        y = await cagir2("PUT", "icerik/" + id, { [h]: deger || null, rv: son().rv || 0 });
        koy("icerikler", y);
        hucreBitti(id, h);
        x.dataset.gorulen = benim[id + h] = duz2(y[h]);
        if (!kalan()) {
          n.textContent = y.ay !== s.ay ? ayAdi(y.ay) + " planına taşındı" : "Kaydedildi";
        }
        r.querySelector(".durum").outerHTML = durumEt(y.durum).s;
        if (h === "sorumlu" && burada()) document.querySelector("[data-is=sorumluAta]")?.toggleAttribute("hidden", !sorumlusuz(s).length), document.getElementById("ekip-adlari")?.replaceChildren(...ekipAdlari(s).map((v) => Object.assign(document.createElement("option"), { value: v })));
      } catch (z) {
        tut2("hucre", id, h, deger);
        tut2("gorulen", id, h, gorulen2);
        n.title = z.message;
        if (z.kod === 409 && burada()) {
          await yukle(marka).catch(() => {
          });
          degisti();
        }
        kalan();
        if (!burada()) bildir(`“${ilk.baslik}” kaydedilemedi. Yazdığınız ay tablosunda duruyor.`, true);
      }
      if (!r.isConnected && burada() && !hucrede() && !document.querySelector("dialog[open]")) ciz();
      return y || once;
    });
  });
  document.addEventListener("change", (e) => {
    if (e.target.dataset.degis === "marka") location.hash = "#" + e.target.value + "." + (s.yol[0] || "simdi").replace("karar", "simdi");
  });
  let tasinan = null;
  const hedefGun = (e) => tasinan && e.target.closest?.("[data-gun]"), izSil = () => document.querySelectorAll(".gun.uzerinde").forEach((x) => x.classList.remove("uzerinde"));
  const tasi = async (id, gun2, eski, rv, geri2) => {
    if (eski === gun2) return;
    try {
      const y = await cagir2("PUT", "icerik/" + id, { tarih: gun2, rv, gorulen: { tarih: eski } });
      if (s.marka?.id === y.marka) {
        koy("icerikler", y);
        ciz();
      }
      bildir(`“${y.baslik}” ${tarih(gun2)} gününe alındı`, false, geri2 ? void 0 : () => tasi(id, eski, gun2, y.rv || 0, true));
    } catch (x) {
      if (x.kod !== 409) return bildir(x.message, true);
      if (s.marka) await yenile().catch(() => {
      });
      const i = s.marka && bul("icerikler", id);
      bildir(i && i.tarih !== eski ? `“${i.baslik}” için az önce başkası ${i.tarih ? tarih(i.tarih) + " gününü seçti" : "tarihi kaldırdı"}; taşınmadı. Gerekirse yeniden taşıyın.` : x.message, true);
    }
  };
  document.addEventListener("dragstart", (e) => {
    const a = e.target.closest?.("[data-tasi][draggable=true]");
    tasinan = a?.dataset.tasi || null;
    if (a) {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", a.dataset.tasi);
    }
  });
  document.addEventListener("dragover", (e) => {
    const g = hedefGun(e);
    izSil();
    if (g) {
      e.preventDefault();
      g.classList.add("uzerinde");
    }
  });
  document.addEventListener("drop", (e) => {
    const g = hedefGun(e), id = tasinan;
    izSil();
    tasinan = null;
    if (g) {
      e.preventDefault();
      const i = bul("icerikler", id);
      tasi(id, g.dataset.gun, i.tarih, i.rv || 0);
    }
  });
  document.addEventListener("dragend", () => {
    tasinan = null;
    izSil();
  });
  document.addEventListener("error", gorselHatasi, true);
  document.addEventListener("load", gorselGeldi, true);
  VIDEO_OLAY.forEach((o) => document.addEventListener(o, videoOlayi, true));
  document.addEventListener("input", (e) => {
    if (e.target.id === "yorum") {
      const id = e.target.closest("form").dataset.id;
      e.target.value || !s.ekip ? bellek.setItem("hub.not." + id, e.target.value) : bellek.removeItem("hub.not." + id);
      if (!s.ekip) {
        clearTimeout(notSaati);
        notSaati = setTimeout(notuKaydet, 900);
        dugmeleriAyarla(id, e.target.value.trim());
      }
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") document.querySelector(".sahte-tam")?.classList.remove("sahte-tam");
    if (e.target.closest?.("input,textarea,select,dialog") || e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const x = document.querySelector("main .serit");
    if (x && x.children.length > 1) {
      e.preventDefault();
      IS.kaydir({ parentElement: x.parentElement, dataset: { yon: e.key === "ArrowLeft" ? -1 : 1 } });
    } else {
      const g = document.querySelector(`main .kuyu [data-is=dosyaGit][data-yon="${e.key === "ArrowLeft" ? -1 : 1}"]`);
      if (g?.offsetParent) {
        e.preventDefault();
        IS.dosyaGit(g);
      }
    }
  });
  document.addEventListener("toggle", (e) => {
    const b = e.target.dataset?.b;
    if (b) e.target.open ? kapali.delete(b) : kapali.add(b);
  }, true);
  let toplantiSaati, toplantiSira = Promise.resolve();
  const toplantiKaydet = (x) => {
    clearTimeout(toplantiSaati);
    return toplantiSira = toplantiSira.then(() => toplantiYaz(x));
  };
  const toplantiYaz = async (x) => {
    const id = x.closest(".toplanti")?.dataset.marka, y = s.markalar?.find((m) => m.id === id)?.ozet.toplanti.gelecek, k = x.dataset.toplanti, v = x.value.trim();
    if (!y) return;
    const kayit = y.kayitli ||= { odak: y.odak || "", yon: y.yon || "" };
    if (v === kayit[k]) return;
    const durum3 = (t) => {
      const d = document.querySelector("[data-toplanti-durum]");
      if (d) d.textContent = t;
    }, once = kayit[k];
    y[k] = v;
    durum3("Kaydediliyor…");
    try {
      const d = await cagir2("PUT", `donem/${id}/${x.dataset.ay}`, { [k]: v, rv: y.rv, gorulen: { [k]: once } });
      y.rv = d.rv;
      kayit[k] = v;
      durum3("Kaydedildi");
    } catch (e) {
      durum3(e.kod === 409 ? "Başkası da yazdı. Yazdığınızı kopyalayıp sayfayı yenileyin." : "Bağlantı yok; yeniden denenecek. Bu sayfayı kapatmayın.");
      if (!e.kod) setTimeout(() => toplantiKaydet(document.querySelector(`.toplanti[data-marka="${id}"] [data-toplanti=${k}]`) || x), 5e3);
      else bildir(e.message, true);
    }
  };
  document.addEventListener("input", (e) => {
    if (e.target.dataset?.toplanti) {
      clearTimeout(toplantiSaati);
      toplantiSaati = setTimeout(() => toplantiKaydet(e.target), 800);
    }
  });
  document.addEventListener("focusout", (e) => {
    if (e.target.dataset?.toplanti) toplantiKaydet(e.target);
  });
  document.addEventListener("focusout", (e) => {
    if (e.target.id === "yorum" && !s.ekip && e.target.value.trim() !== e.target.dataset.ilk) notuKaydet();
  });
  addEventListener("pagehide", () => {
    if (!s.ekip) notuKaydet();
    else document.querySelectorAll("[data-toplanti]").forEach(toplantiYaz);
  });
  addEventListener("hashchange", (e) => {
    if (!s.ekip) notuKaydet();
    if (geriKarsila()) return history.pushState(null, "", e.oldURL);
    yonlendir();
  });
  const mesgul = () => !!(document.querySelector("dialog[open], .ay-tablo, .isaret-kip") || ((x) => x && x.value.trim() !== x.dataset.ilk && (x.value || !s.ekip))(document.getElementById("yorum")) || document.fullscreenElement);
  document.addEventListener("visibilitychange", async () => {
    if (!document.hidden && !s.marka && s.hedef === null && !document.querySelector("dialog[open]")) try {
      const y = await cagir2("GET", "markalar");
      if (s.hedef === null && !document.querySelector("dialog[open]") && !document.activeElement?.dataset?.toplanti) {
        Object.assign(s, y);
        ciz();
      }
    } catch {
    }
    if (document.hidden && s.marka && !s.ekip) notuKaydet();
    if (document.hidden || !s.marka || mesgul()) return;
    try {
      if (await yukle(s.marka.id, () => !mesgul())) ciz();
    } catch {
    }
  });
  if (!s.ekip && !demo) setInterval(async () => {
    if (document.hidden || !s.marka || mesgul() || !s.icerikler.some((i) => i.durum === "onayda")) return;
    try {
      if (await yukle(s.marka.id, () => !mesgul())) ciz();
    } catch {
    }
  }, 3e4);
  yonlendir();
  return { s, yonlendir };
}

// src/arayuz/canli.js
init_yardimci();
var anahtar = (location.pathname.match(/^\/m\/([\w-]+)/) || [])[1];
var ayriliyor = false;
addEventListener("pagehide", () => {
  ayriliyor = true;
});
addEventListener("pageshow", () => {
  ayriliyor = false;
});
async function cagir(yontem, yol, govde) {
  let y;
  const h = { "x-hub": "1" };
  if (anahtar) h["x-hub-anahtar"] = anahtar;
  if (govde) h["content-type"] = "application/json";
  try {
    y = await fetch("/api/" + yol, { method: yontem, headers: h, ...yontem === "GET" ? {} : { body: JSON.stringify(govde || {}), keepalive: ayriliyor } });
  } catch {
    throw new Error("Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.");
  }
  const v = await y.json().catch(() => ({ hata: "Yanıt alınamadı. Biraz sonra tekrar deneyin." }));
  if (!y.ok) {
    const e = new Error(y.status === 401 && !anahtar && !["ben", "giris"].includes(yol) ? "Oturumunuz doldu. Yeni sekmede /ekip adresinden giriş yapın, sonra burada tekrar deneyin; yazdıklarınız duruyor." : v.hata || "Bir sorun oldu. Tekrar deneyin.");
    e.kod = y.status;
    e.sifreyle = v.sifreyle;
    e.access = v.access;
    throw e;
  }
  return v;
}
var uyg = document.getElementById("uyg");
function giris() {
  uyg.innerHTML = html`<main class="giris"><form class="form sayfa"><p class="marka">GRIYER</p><h1>Sosyal Medya</h1><div class="alan"><label for="g-ad">Adınız</label><input id="g-ad" name="ad" required autocomplete="given-name"></div><div class="alan"><label for="g-s">Ekip şifresi</label><input id="g-s" name="sifre" type="password" required autocomplete="current-password"></div><p class="form-hata" role="alert"></p><button class="dugme ana iri">Giriş yap</button></form></main>`.s;
  uyg.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await cagir("POST", "giris", Object.fromEntries(new FormData(e.target)));
      location.reload();
    } catch (x) {
      uyg.querySelector(".form-hata").textContent = x.message;
    }
  };
}
try {
  const ben = await cagir("GET", "ben");
  baslat({ cagir, ben, cikis: async () => {
    const y = await cagir("POST", "cikis");
    if (y.git) location.href = y.git;
    else location.reload();
  } });
} catch (e) {
  if (e.kod === 401 && !anahtar && e.sifreyle) giris();
  else uyg.innerHTML = html`<main><div class="karsila sakin"><div><p class="buyuk">${anahtar ? "Bu link açılmıyor" : "Giriş gerekli"}</p><p>${e.message}</p>${!anahtar && e.access ? html`<a class="dugme ana" href="/ekip">Ekip girişi</a>` : ""}</div></div></main>`.s;
}
