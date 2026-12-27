// src/baglanti.js
var SAYI = /^\d+$/;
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
  if (/\.pdf$/i.test(yol)) return { tur: "pdf", ad: "PDF", url };
  return { tur: "baglanti", ad: ev, url };
}
var AY = ["oca", "şub", "mar", "nis", "may", "haz", "tem", "ağu", "eyl", "eki", "kas", "ara"];
var AY_AD = "(?:ocak|oca|şubat|şub|mart|mar|nisan|nis|mayıs|may|haziran|haz|temmuz|tem|ağustos|ağu|eylül|eyl|ekim|eki|kasım|kas|aralık|ara)";
var GUN = "(?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar|pzt|sal|çar|per|cum|cmt|paz)";
var TUR = { reel: "reels?|video", carousel: "carousel|kaydırmalı", story: "story|hikâye|hikaye", post: "post|tek görsel" };
var SON = "(?=$|[\\s,;:|)\\]–-])";
var ON = "(?:^|(?<=[\\s,;:|(\\[–-]))";
var TARIH = `(?:${GUN}[\\s,]+)?(?:(?<y1>\\d{4})-(?<a1>\\d{2})-(?<g1>\\d{2})|(?<g2>\\d{1,2})[./](?<a2>\\d{1,2})(?:[./](?<y2>\\d{4}|\\d{2}))?\\.?|(?<g3>\\d{1,2})\\s+(?<ad>${AY_AD})(?:\\s+(?<y3>\\d{4}))?)(?:[\\s,]+${GUN})?`;
var kalip = (s, uc) => new RegExp(uc === "bas" ? `^[(\\[]?(?:${s})[)\\]]?${SON}` : `${ON}[(\\[]?(?:${s})[)\\]]?$`, "iu");
var KALIP = Object.fromEntries(["bas", "son"].map((u) => [u, { tarih: kalip(TARIH, u), saat: kalip("(?:saat\\s+)?(?<sa>[01]?\\d|2[0-3]):(?<dk>[0-5]\\d)", u), tur: Object.entries(TUR).map(([k, v]) => [k, kalip(v, u)]) }]));
var BASLIK = new RegExp(`^(?:${AY_AD}\\s*(?:\\d{4})?\\s*(?:(?:ayı\\s+)?(?:içerik|plan|takvim|paylaşım)\\p{L}*)*)\\s*:?$`, "iu");
var SUS_BAS = /^(?:[\s\-–—|:;,•*_#>.]+|\[[ xX]?\]|\d{1,2}[).](?=\s)|\p{Extended_Pictographic}[\u{FE0F}\u{200D}\p{Extended_Pictographic}]*)/u;
var SUS_SON = /(?:[\s\-–—|:;,•*_]+|\p{Extended_Pictographic}\u{FE0F}?)$/u;
function topluCoz(metin) {
  const cikti = [];
  for (let s of String(metin || "").split(/\r?\n/)) {
    s = s.trim().replace(/^\[?\d{1,2}[./]\d{1,2}[./]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\]?\s*[-–]?\s*[^:\d]{1,40}:\s*/, "").replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, "$1 $2").replace(/(^|[\s(])((?:(?:drive|docs)\.google\.com|(?:www\.)?(?:figma|youtube|vimeo|dropbox)\.com|youtu\.be)\/)/gi, "$1https://$2");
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
        for (const [ad, r] of k.tur) if (r.test(t)) {
          tip = ad;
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

// src/arayuz/yardimci.js
var Ham = class {
  constructor(s) {
    this.s = s;
  }
};
var ham = (s) => new Ham(s);
var kac = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var cevir = (v) => v instanceof Ham ? v.s : Array.isArray(v) ? v.map(cevir).join("") : v === false || v == null ? "" : kac(v);
var html = (p, ...v) => new Ham(p.reduce((a, s, i) => a + s + (i < v.length ? cevir(v[i]) : ""), ""));
var AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
var GUNLER = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
var ayAdi = (ay) => {
  const [y, a] = ay.split("-");
  return AYLAR[a - 1] + " " + y;
};
var ayKay = (ay, n) => {
  const [y, a] = ay.split("-").map(Number), d = new Date(Date.UTC(y, a - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
var gun = (t) => t.length > 10 ? new Date(t).toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" }) : t;
var tarih = (t) => t ? gun(t).split("-").reverse().join(".") : "";
var kisaTarih = (t) => {
  if (!t) return "";
  const g = gun(t);
  return +g.slice(8, 10) + " " + AYLAR[+g.slice(5, 7) - 1].slice(0, 3);
};
var haftaGunu = (t) => ((/* @__PURE__ */ new Date(t + "T00:00:00Z")).getUTCDay() + 6) % 7;
var gunFarki = (a, b) => Math.round((Date.parse(gun(b)) - Date.parse(gun(a))) / 864e5);
var yakin = (t, bugun) => {
  const f = gunFarki(bugun, t);
  return f === 0 ? "bugün" : f === 1 ? "yarın" : f === -1 ? "dün" : f > 0 ? f + " gün sonra" : -f + " gün önce";
};
var saat = (z) => new Date(z).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
var DURUM = { taslak: "Taslak", onayda: "Onayda", revizyon: "Revizyonda", onayli: "Onaylandı", yayinda: "Yayında" };
var TIP = { post: "Post", carousel: "Kaydırmalı", reel: "Reels", story: "Hikâye" };
var durumEt = (d) => html`<span class="durum d-${d}"><i></i>${DURUM[d]}</span>`;
var bellek = (() => {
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
var zam;
function bildir(metin, hata = false) {
  const e = document.getElementById("bildirim");
  e.textContent = metin;
  e.className = "acik" + (hata ? " hata" : "");
  clearTimeout(zam);
  zam = setTimeout(() => {
    e.className = "";
  }, hata ? 6e3 : 3200);
}
async function kopyala(metin) {
  try {
    await navigator.clipboard.writeText(metin);
    bildir("Kopyalandı");
  } catch {
    const t = document.createElement("textarea");
    t.value = metin;
    (document.querySelector("dialog[open]") || document.body).append(t);
    t.select();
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
  d.addEventListener("input", () => {
    kirli = true;
  });
  const kapat = () => {
    d.close();
  };
  d.addEventListener("close", () => d.remove());
  let uyarildi = false;
  d.addEventListener("cancel", (e) => {
    const h = d.querySelector(".form-hata");
    if (e.target === d && kirli && h && !uyarildi) {
      e.preventDefault();
      uyarildi = true;
      h.textContent = "Yazdıklarınız kaydedilmedi. Kapatmak için Esc’e yeniden basın.";
    }
  });
  d.addEventListener("click", (e) => {
    if (e.target.closest("[data-kapat]") || e.target === d && !kirli) kapat();
  });
  d.showModal();
  acildi?.(d, kapat);
  (d.querySelector("input:not([type=checkbox]),textarea,select") || d.querySelector(".ana"))?.focus({ preventScroll: true });
  return { d, kapat };
}
function form({ baslik, alanlar, dugme = "Kaydet", not, kaydet, sil, degisti }) {
  const alan = (a) => {
    const o = { id: "f-" + a.ad, name: a.ad }, zor = a.zorunlu ? ham("required") : "";
    const g = a.tip === "secim" ? html`<select id="${o.id}" name="${a.ad}">${a.secenek.map(([v, t]) => html`<option value="${v}" ${v === (a.deger ?? "") ? ham("selected") : ""}>${t}</option>`)}</select>` : a.tip === "metin" ? html`<textarea id="${o.id}" name="${a.ad}" rows="${a.satir || 4}" placeholder="${a.ornek || ""}" ${zor}>${a.deger ?? ""}</textarea>` : html`<input id="${o.id}" name="${a.ad}" type="${a.tip || "text"}" value="${a.deger ?? ""}" placeholder="${a.ornek || ""}" ${zor} ${a.tip === "number" ? ham('min="0" step="any"') : ""} ${a.tip === "url" ? ham('inputmode="url" autocapitalize="off"') : ""}>`;
    return html`<div class="alan ${a.yarim ? "yarim" : ""}"><label for="${o.id}">${a.etiket}</label>${g}${a.ipucu ? html`<small>${a.ipucu}</small>` : ""}<div data-ek="${a.ad}"></div></div>`;
  };
  return pencere(html`<form method="dialog" class="form"><header><h2>${baslik}</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header>
    ${not ? html`<p class="soluk">${not}</p>` : ""}<div class="alanlar">${alanlar.map(alan)}</div><p class="form-hata" role="alert"></p>
    <footer>${sil ? html`<button type="button" class="dugme sil">${sil.etiket || "Sil"}</button>` : ""}<span class="bosluk"></span><button type="button" class="dugme" data-kapat>Vazgeç</button><button class="dugme ana">${dugme}</button></footer></form>`, {
    acildi(d, kapat) {
      const f = d.querySelector("form"), al = () => Object.fromEntries(new FormData(f)), h = d.querySelector(".form-hata"), ana = d.querySelector(".ana"), ilk = al();
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (ana.disabled) return;
        ana.disabled = true;
        h.textContent = "";
        try {
          const v = al();
          await kaydet(v, d, Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== ilk[k])));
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
          kapat();
        } catch (x) {
          h.textContent = x.message;
        }
      });
      if (degisti) f.addEventListener("input", (e) => degisti(e.target.name, al(), d));
    }
  });
}

// src/arayuz/onizleme.js
var gomulebilir = true;
var img = (src, sinif, alt) => html`<img src="${src}" class="${sinif}" alt="${alt || ""}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
function kucuk(t, sinif = "") {
  if (!t) return html`<span class="kucuk bos ${sinif}"><b>Görsel bekleniyor</b></span>`;
  const c = baglantiCoz(t.url) || { ad: "Bağlantı" }, g = t.kapak || c.kucuk;
  return html`<span class="kucuk ${sinif}"><b>${c.ad}</b>${g ? img(g, "", t.baslik) : ""}</span>`;
}
var kaynakta = (t, c) => html`<a class="dugme" href="${t.url}" target="_blank" rel="noopener">Kaynağında aç</a>`;
function buyuk(t, tip) {
  const c = baglantiCoz(t.url);
  if (!c) return html`<div class="kare kart"><p>Bağlantı okunamadı.</p></div>`;
  const dikey = tip === "reel" || tip === "story", oran = dikey ? "9/16" : c.oran;
  if (c.video) return html`<div class="kare"><video src="${c.video}" controls playsinline preload="metadata" ${t.kapak ? html`poster="${t.kapak}"` : ""}></video></div>`;
  const duragan = !dikey && (tip === "post" || tip === "carousel");
  const g = !gomulebilir && t.kapak ? t.kapak : c.tur === "gorsel" ? t.kapak || c.gorsel : duragan && c.tur === "drive" ? c.gorsel : !gomulebilir || !c.cerceve ? t.kapak : null;
  if (g) return html`<div class="kare" ${c.cerceve && gomulebilir ? html`data-yedek="${c.cerceve}"` : ""}>${img(g, "tam", t.baslik)}${!gomulebilir && c.cerceve && !duragan ? html`<span class="rozet">${c.ad}: canlı sistemde burada oynar</span>` : ""}</div>`;
  if (c.cerceve && gomulebilir) return html`<div class="kare cerceve ${dikey ? "dikey" : ""}" style="${oran ? "aspect-ratio:" + oran : ""}"><iframe src="${c.cerceve}" title="${t.baslik || c.ad}" loading="lazy" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
  return html`<div class="kare kart"><p>${c.ad}</p>${kaynakta(t, c)}</div>`;
}
function sahne(liste, tip) {
  if (!liste.length) return html`<div class="sahne"><div class="kare kart"><p>Bu içeriğin görseli henüz eklenmedi.</p></div></div>`;
  const t = liste[0], c = baglantiCoz(t.url) || {};
  return html`<div class="sahne" tabindex="0" aria-label="Önizleme">
    <div class="serit">${liste.map((x) => html`<div class="yaprak">${buyuk(x, tip)}</div>`)}</div>
    ${liste.length > 1 ? html`<button class="ok sol" data-is="kaydir" data-yon="-1" aria-label="Önceki görsel">←</button><button class="ok sag" data-is="kaydir" data-yon="1" aria-label="Sonraki görsel">→</button><span class="sayac">1 / ${liste.length}</span>` : ""}
  </div><div class="sahne-alt" data-idler="${liste.map((x) => x.id).join(" ")}">${kaynakta(t, c)}<button class="dugme" data-is="tamekran">Tam ekran</button><button class="yazi" data-is="kirik" data-id="${t.id}">Önizleme açılmıyor mu?</button></div>`;
}
function gorselHatasi(e) {
  const i = e.target;
  if (i.tagName !== "IMG") return;
  const k = i.closest(".kare");
  i.remove();
  if (!k) return;
  if (k.dataset.yedek) {
    k.classList.add("cerceve");
    const f = document.createElement("iframe");
    f.src = k.dataset.yedek;
    f.allowFullscreen = true;
    f.title = "Önizleme";
    k.append(f);
  } else {
    k.classList.add("kart");
    k.textContent = "Görsel açılamadı.";
  }
}
function telefonda(i, liste, marka) {
  const t = liste[0], c = t && baglantiCoz(t.url), g = t && (t.kapak || c?.gorsel || c?.kucuk), m = i.metin || "", kisa = m.length > 125;
  return html`<div class="telefon ${i.tip === "reel" || i.tip === "story" ? "dikey" : ""}"><div class="tel-ust"><i>${(marka.ad || "?")[0]}</i><b>${marka.hesap || marka.ad}</b></div>
    <div class="tel-gorsel">${g ? img(g, "", i.baslik) : html`<span>Görsel yok</span>`}${liste.length > 1 ? html`<em>1/${liste.length}</em>` : ""}</div>
    <p><b>${marka.hesap || marka.ad}</b> ${m.slice(0, 125)}${kisa ? html`<span class="soluk">… devamı</span>` : ""}</p></div>
    <p class="soluk orta">İlk 125 karakter akışta görünür; kalanı “devamı”na basınca açılır.</p>`;
}

// src/cekirdek.js
function yanitBekleyen(olaylar) {
  const son = {};
  for (const o of [...olaylar].sort((a, c) => a.zaman.localeCompare(c.zaman))) {
    if (!o.icerik) continue;
    if (o.rol === "musteri" && o.tur === "yorum") son[o.icerik] = o;
    else if (o.rol === "ekip" && (o.tur === "yorum" && !o.ic || ["cozuldu", "surum", "gonderim"].includes(o.tur))) delete son[o.icerik];
  }
  return Object.values(son);
}

// src/arayuz/ekranlar.js
var kapali = /* @__PURE__ */ new Set();
var sayfa = (baslik, sag, icerik2, ek = "") => html`<article class="sayfa ${ek}"><header class="sayfa-ust"><h1>${baslik}</h1><div class="sayfa-sag">${sag}</div></header>${icerik2}</article>`;
var bolum = (no, baslik, icerik2, ozet = "") => html`<details class="bolum" data-b="${baslik}" ${kapali.has(baslik) ? "" : "open"}><summary><h2>${no} · ${baslik}</h2><span class="ozet">${ozet}</span></summary><div class="govde">${icerik2}</div></details>`;
var panel = (baslik, rozet, arac, icerik2) => html`<article class="sayfa panel"><header class="panel-ust"><div class="panel-ad"><h1>${baslik}</h1>${rozet ? html`<span class="rozetcik">${rozet}</span>` : ""}</div>${arac}</header>${icerik2}</article>`;
var iki = (sol, sag, ek = "") => html`<div class="iki ${ek}">${sol}<section class="kuyu" aria-label="Önizleme">${sag}</section></div>`;
var satir = ({ ic, deger, git: git2, sinif = "" }) => {
  const g = html`<span class="ic">${ic}</span><span class="deger">${deger}</span>`;
  return git2 ? html`<a class="satir ${sinif}" href="${git2}">${g}</a>` : html`<div class="satir ${sinif}">${g}</div>`;
};
var bos = (t, alt, d = "") => html`<div class="bosluk-kart"><p>${t}</p>${alt ? html`<p class="soluk">${alt}</p>` : ""}${d}</div>`;
var surumler = (s, i) => {
  const l = s.teslimler.filter((t) => t.icerik === i.id).sort((a, b) => (a.surum || 1) - (b.surum || 1) || (a.sira || 0) - (b.sira || 0) || String(a.olusturma).localeCompare(b.olusturma));
  const son = l.length ? Math.max(...l.map((t) => t.surum || 1)) : 0;
  return { son, hepsi: l, al: (v) => l.filter((t) => (t.surum || 1) === v), kapak: l.find((t) => (t.surum || 1) === son) };
};
var sirala = (l) => [...l].sort((a, b) => (a.tarih || "9999").localeCompare(b.tarih || "9999") || (a.saat || "").localeCompare(b.saat || "") || (a.sira || 0) - (b.sira || 0));
var bekleyenler = (s) => sirala(s.icerikler.filter((i) => i.durum === "onayda"));
var git = (s, ...p) => "#" + (s.ekip ? [s.marka.id, ...p] : p).join(".");
var icerikSatiri = (s, i, deger) => {
  const v = surumler(s, i), n = v.al(v.son).length;
  return satir({
    git: git(s, "icerik", i.id),
    sinif: "icerik-satir",
    deger: deger ?? durumEt(i.durum),
    ic: html`${kucuk(v.kapak)}<span class="yazi-kol"><b>${i.baslik}</b><small>${TIP[i.tip]}${n > 1 ? ` · ${n} görsel` : ""}${i.tarih ? ` · ${kisaTarih(i.tarih)}${i.saat ? " " + i.saat : ""}` : " · tarih yok"}${v.son > 1 ? ` · v${v.son}` : ""}</small></span>`
  });
};
var levha = (s, i, n) => {
  const v = surumler(s, i), k = v.al(v.son).length;
  return html`<a class="levha" href="${git(s, "icerik", i.id)}"><span class="levha-ad"><b>${n} · ${i.baslik}</b><span>${i.tarih ? kisaTarih(i.tarih) : "tarih yok"}</span></span><span class="levha-g">${kucuk(v.kapak)}${k > 1 ? html`<em>1/${k}</em>` : ""}</span><span class="levha-alt">${durumEt(i.durum)}<span>${TIP[i.tip]}${v.son > 1 ? " · v" + v.son : ""}</span></span></a>`;
};
var levhalar = (s, l, yok) => l.length ? html`<div class="levhalar">${l.map((i, n) => levha(s, i, n + 1))}</div>` : html`<p class="kuyu-bos">${yok}</p>`;
function simdi(s) {
  const b = bekleyenler(s), rev = s.icerikler.filter((i) => i.durum === "revizyon"), izle = s.ben.rol === "izle";
  const yakinda = sirala(s.icerikler.filter((i) => i.durum === "onayli" && i.tarih && i.tarih >= s.bugun)).slice(0, 4);
  const rapor = [...s.raporlar].sort((a, c) => c.ay.localeCompare(a.ay))[0];
  const dosya = [...s.teslimler].filter((t) => !t.icerik).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma)).slice(0, 3);
  const gelecek = ayKay(s.bugun.slice(0, 7), 1), d = s.donemler.find((x) => x.ay === gelecek), ilk = b[0];
  let no = 0;
  const B = [], zaman = (i) => i.tarih ? html`<b>${yakin(i.tarih, s.bugun)}</b><small>${tarih(i.tarih)}</small>` : "tarih yok";
  if (b.length) B.push(bolum(++no, izle ? "Onay bekleyenler" : "Kararınızı bekleyenler", b.map((i) => icerikSatiri(s, i, zaman(i))), `${b.length} içerik`));
  if (yakinda.length) B.push(bolum(++no, "Sırada yayımlanacaklar", yakinda.map((i) => icerikSatiri(s, i, zaman(i))), yakin(yakinda[0].tarih, s.bugun)));
  if (rev.length) B.push(bolum(++no, "GRIYER üzerinde çalışıyor", sirala(rev).map((i) => icerikSatiri(s, i)), `${rev.length} revizyon`));
  if (rapor) B.push(bolum(++no, "Son rapor", satir({ git: git(s, "raporlar", rapor.id), ic: html`<span class="yazi-kol"><b>${ayAdi(rapor.ay)} raporu</b><small>Sunum olarak açılır</small></span>`, deger: "Aç" }), ayAdi(rapor.ay)));
  if (dosya.length) B.push(bolum(++no, "Son eklenen dosyalar", dosya.map((t) => dosyaSatiri(t)), kisaTarih(dosya[0].olusturma)));
  if (!izle || d?.brief) B.push(bolum(++no, `${ayAdi(gelecek)} için öncelikleriniz`, briefKutusu(s, gelecek, d), d?.brief ? "yazıldı" : "boş"));
  const bas = b.length ? izle ? `${b.length} içerik onayda` : `${b.length} içerik kararınızı bekliyor` : "Sizi bekleyen iş yok";
  const alt = b.length ? (ilk.tarih ? `İlk yayın ${yakin(ilk.tarih, s.bugun)}, ${tarih(ilk.tarih)}.` : "") + (izle ? "" : ` Hepsine bakmak yaklaşık ${Math.max(1, Math.round(b.length * 0.4))} dakika.`) : yakinda[0] ? `Sıradaki yayın ${yakin(yakinda[0].tarih, s.bugun)}: ${yakinda[0].baslik}` : "Yeni içerik hazır olduğunda burada göreceksiniz.";
  return iki(panel(bas, "", html`<p class="soluk">${alt}</p>${b.length ? html`<a class="dugme ana iri" href="${git(s, "karar")}">${izle ? "İçeriklere bak" : "Şimdi incele"}</a>` : ""}`, B), levhalar(s, b.length ? b : [...yakinda, ...sirala(rev)], "Yeni içerik geldiğinde önizlemesi burada görünür."));
}
var briefKutusu = (s, ay, d) => html`<div class="brief">${d?.brief ? html`<p class="oku">${d.brief}</p><small class="soluk">${d.briefKim}, ${saat(d.briefZaman)}</small>` : html`<p class="soluk">${s.ekip ? "Müşteri henüz öncelik yazmadı." : "Lansman, fuar, ürün, duyuru… Bir iki cümle yeter; planı buna göre kurarız."}</p>`}
  ${s.ben.rol !== "izle" ? html`<button class="dugme" data-is="brief" data-ay="${ay}">${d?.brief ? "Düzenle" : "Yaz"}</button>` : ""}</div>`;
function karar(s, id) {
  const sira = bekleyenler(s), i = id ? s.icerikler.find((x) => x.id === id) : sira[0];
  if (!i) return html`<div class="karsila sakin"><div><p class="buyuk">Hepsi tamam</p><p>Bekleyen karar kalmadı. Teşekkürler.</p><a class="dugme ana iri" href="${git(s, "icerik")}">Ayın tamamını gör</a></div></div>`;
  return detay(s, i, sira);
}
var OLAY = { gonderim: "onaya gönderdi", surum: "yeni sürüm ekledi", durum: "durumu değiştirdi", yenidenOnay: "yeniden onaya aldı", cozuldu: "notu yanıtlandı saydı", onay: "onayladı", revizyon: "revizyon istedi", yorum: "" };
function detay(s, i, sira) {
  const v = surumler(s, i), secili = Math.min(s.surum || v.son, v.son), liste = v.al(secili), n = sira ? sira.findIndex((x) => x.id === i.id) : -1;
  const kararli = s.ben.rol !== "izle" && (i.durum === "onayda" || i.durum === "onayli"), hak = s.marka.revizyonHakki, eski = secili < v.son;
  const olay = s.olaylar.filter((o) => o.icerik === i.id).sort((a, b) => a.zaman.localeCompare(b.zaman));
  const M = s.ekip && s.duzen !== false;
  let no = 0;
  return html`<div class="iki detay"><aside class="sayfa panel">
      <header class="panel-ust"><div class="panel-ad"><h1>${i.baslik}</h1>${durumEt(i.durum)}</div><p class="soluk">${TIP[i.tip]}${i.sutun ? " · " + i.sutun : ""}</p>
      ${M ? html`<div class="ekip-eylem"><button class="dugme" data-is="icerikDuzenle" data-id="${i.id}">Düzenle</button>
        ${i.durum === "taslak" || i.durum === "revizyon" ? html`<button class="dugme ana" data-is="gonder" data-id="${i.id}">Onaya gönder</button>` : ""}
        ${["onayda", "revizyon"].includes(i.durum) ? html`<button class="dugme" data-is="onayKaydet" data-id="${i.id}">Dışarıdan gelen kararı kaydet</button>` : ""}${i.durum === "onayda" ? html`<button class="dugme" data-is="durum" data-id="${i.id}" data-v="taslak">Geri çek</button>` : ""}
        ${i.durum === "onayli" ? html`<button class="dugme ana" data-is="yayinla" data-id="${i.id}">Yayımlandı</button>` : ""}
        ${i.durum === "yayinda" ? html`<button class="dugme" data-is="durum" data-id="${i.id}" data-v="onayda">Yeniden onaya al</button>` : ""}</div>` : ""}</header>
      ${bolum(++no, "Metin", html`<div class="metin">${i.metin ? html`<p>${i.metin}</p><button class="yazi" data-is="kopyalaMetin" data-k="metin">Metni kopyala</button>` : html`<p class="soluk">Metin henüz eklenmedi.</p>`}
        ${i.metin2 ? html`<h3>English</h3><p lang="en">${i.metin2}</p><button class="yazi" data-is="kopyalaMetin" data-k="metin2">Copy text</button>` : ""}
        ${i.kredi ? html`<h3>Krediler</h3><p>${i.kredi}</p>` : ""}</div>`, i.metin ? `${i.metin.length} karakter` : "boş")}
      ${bolum(++no, "Yayın", html`<dl class="bilgi"><div><dt>Tarih</dt><dd>${i.tarih ? `${tarih(i.tarih)}${i.saat ? ", " + i.saat : ""}` : "Belli değil"}</dd></div>
        ${(i.platform || []).length ? html`<div><dt>Hesaplar</dt><dd>${i.platform.join(", ")}</dd></div>` : ""}
        ${hak && (i.revizyonSayisi || kararli) ? html`<div><dt>Revizyon</dt><dd>${i.revizyonSayisi || 0} / ${hak} kullanıldı</dd></div>` : ""}
        ${i.yayinUrl ? html`<div><dt>Yayında</dt><dd><a href="${i.yayinUrl}" target="_blank" rel="noopener">Gönderiyi aç</a></dd></div>` : ""}</dl>`, i.tarih ? kisaTarih(i.tarih) : "tarih yok")}
      ${s.ekip && i.icNot ? bolum(++no, "İç not", html`<p class="oku">${i.icNot}</p>`, "müşteri görmez") : ""}
      ${olay.length || s.ben.rol !== "izle" ? bolum(++no, "Notlar ve kararlar", html`${s.ekip && yanitBekleyen(s.olaylar).some((o) => o.icerik === i.id) ? html`<p class="bekler">Müşterinin notu yanıt bekliyor. <button class="yazi" data-is="cozuldu" data-id="${i.id}">Yanıtlandı say</button></p>` : ""}<div class="akis">${olay.map((o) => html`<div class="olay ${o.tur} ${o.ic ? "ic" : ""}"><p><b>${o.adina || o.kim}</b> ${o.tur === "tarih" ? `yayın tarihini ${o.metin.split(">").map((x) => tarih(x) || "belirsiz").join(" → ")} yaptı` : o.tur === "durum" ? `durumu “${DURUM[o.metin] || o.metin}” yaptı` : OLAY[o.tur]}${o.surum && (o.tur === "onay" || o.tur === "revizyon") ? ` · v${o.surum}` : ""}${o.adina ? html`<small> (${o.kim} kaydetti)</small>` : ""}${o.ic && o.tur === "yorum" ? html`<small> iç not</small>` : ""}<time>${saat(o.zaman)}</time></p>${o.metin && !["durum", "surum", "tarih"].includes(o.tur) ? html`<p class="soz">${o.metin}</p>` : ""}</div>`)}
        ${s.ben.rol !== "izle" ? html`<form data-form="yorum" data-id="${i.id}"><label class="gizli" for="yorum">Not yazın</label><textarea id="yorum" name="metin" rows="2" placeholder="Not yazın"></textarea><div>${s.ekip ? html`<label class="kutu"><input type="checkbox" name="ic"> Müşteri görmesin</label>` : ""}<span class="bosluk"></span><button class="dugme">Gönder</button></div></form>` : ""}</div>`, olay.length || "") : ""}
      ${!s.ekip && kararli ? html`<div class="karar-bar">${eski ? html`<p>Eski sürüme bakıyorsunuz.</p><button class="dugme ana" data-is="surum" data-v="${v.son}">v${v.son} sürümüne geç</button>` : html`<button class="dugme" data-is="revizyon" data-id="${i.id}">Revizyon iste</button>${i.durum === "onayda" ? html`<button class="dugme ana" data-is="onayla" data-id="${i.id}">Onayla</button>` : html`<span class="tamam">Onayladınız</span>`}`}</div>` : ""}
    </aside>
    <section class="kuyu detay-sol" aria-label="Önizleme">
      <div class="detay-bar"><a class="dugme" href="${git(s, sira ? "simdi" : "icerik")}">← ${sira ? "Şimdi" : ayAdi(i.ay)}</a>
        ${v.son > 1 ? html`<span class="parcali">${Array.from({ length: v.son }, (_, k) => html`<button data-is="surum" data-v="${k + 1}" aria-pressed="${k + 1 === secili}">v${k + 1}</button>`)}</span>` : ""}
        ${v.son ? html`<span class="parcali"><button data-is="gorunum" data-v="dosya" aria-pressed="${s.gorunum !== "telefon"}">Dosya</button><button data-is="gorunum" data-v="telefon" aria-pressed="${s.gorunum === "telefon"}">Akışta</button></span>` : ""}
        <span class="bosluk"></span>${n >= 0 && sira.length > 1 ? html`<span class="soluk">${n + 1} / ${sira.length}</span><a class="dugme simge" aria-label="Önceki içerik" href="${git(s, "karar", sira[(n - 1 + sira.length) % sira.length].id)}">←</a><a class="dugme simge" aria-label="Sonraki içerik" href="${git(s, "karar", sira[(n + 1) % sira.length].id)}">→</a>` : ""}</div>
      ${s.gorunum === "telefon" ? telefonda(i, liste, s.marka) : sahne(liste, i.tip)}
      ${M ? html`<div class="ekip-dosya"><button class="dugme" data-is="teslimEkle" data-id="${i.id}">+ Dosya linki</button>${v.son ? html`<button class="dugme" data-is="teslimEkle" data-id="${i.id}" data-yeni="1">+ Yeni sürüm (v${v.son + 1})</button>` : ""}
        ${liste.map((t, k) => html`<button class="yazi" data-is="teslimDuzenle" data-id="${t.id}">${k + 1}. dosya${t.kirik ? " · müşteride açılmadı" : t.erisim === "kapali" ? " · paylaşıma kapalı" : ""}</button>`)}${v.son ? html`<button class="yazi" data-is="denetleHepsi" data-id="${i.id}">Paylaşımı yeniden denetle</button>` : ""}</div>` : ""}
    </section></div>`;
}
function icerik(s) {
  const ay = s.ay, l = sirala(s.icerikler.filter((i) => i.ay === ay)), d = s.donemler.find((x) => x.ay === ay) || {};
  const taslak = l.filter((i) => i.durum === "taslak"), hedef = s.marka.aylikHedef || {}, H = Object.entries(hedef).filter(([, n]) => +n);
  const izgara = s.kip === "izgara", tablo = s.ekip && s.kip === "tablo";
  const arac = html`<div class="araclar">${aySec(ay)}<span class="parcali"><button data-is="kip" data-v="liste" aria-pressed="${!izgara && !tablo}">Görseller</button><button data-is="kip" data-v="izgara" aria-pressed="${izgara}">Profil ızgarası</button>${s.ekip ? html`<button data-is="kip" data-v="tablo" aria-pressed="${tablo}">Tablo</button>` : ""}</span></div>
    ${s.ekip ? html`<div class="araclar"><button class="dugme" data-is="icerikEkle">+ İçerik</button><button class="dugme" data-is="toplu">Toplu ekle</button>${taslak.length ? html`<button class="dugme ana" data-is="gonderToplu">Onaya gönder (${taslak.length})</button>` : ""}</div>` : ""}`;
  let no = 0;
  const B = [];
  if (d.odak || s.ekip) B.push(bolum(++no, "Ayın odağı", html`<div class="brief">${d.odak ? html`<p class="oku">${d.odak}</p>` : html`<p class="soluk">Bu ay neyi anlatıyoruz? Müşteri içeriklere bakmadan önce bunu okur.</p>`}${s.ekip ? html`<button class="dugme" data-is="odak">${d.odak || d.klasor ? "Düzenle" : "Yaz"}</button>` : ""}</div>`, d.odak ? "" : "boş"));
  for (const [ad, g] of [["Akış", l.filter((i) => i.tip !== "story")], ["Hikâyeler", l.filter((i) => i.tip === "story")]]) if (g.length) B.push(bolum(++no, ad, g.map((i) => icerikSatiri(s, i)), `${g.length} içerik`));
  if (l.length && H.length) {
    const say = H.map(([k, n]) => [k, n, l.filter((i) => i.tip === k).length]);
    B.push(bolum(++no, "Aylık kapsam", html`<div class="sayilar">${say.map(([k, n, v]) => html`<span><small>${TIP[k] || k}</small><b>${v} / ${n}</b></span>`)}</div>`, say.every((x) => x[2] >= x[1]) ? "tamam" : `${say.reduce((q, x) => q + Math.max(0, x[1] - x[2]), 0)} eksik`));
  }
  if (d.klasor) B.push(bolum(++no, "Plan klasörü", html`<a class="dugme" href="${d.klasor}" target="_blank" rel="noopener">Klasörü aç</a>`, baglantiCoz(d.klasor)?.ad));
  if (d.brief) B.push(bolum(++no, "Müşterinin öncelikleri", briefKutusu(s, ay, d), d.briefKim));
  if (!l.length && !d.klasor) B.push(s.ekip ? bos(`${ayAdi(ay)} henüz boş.`, "En hızlısı: Drive linklerini satır satır yapıştırmak. Başlık, tarih ve tür kendiliğinden ayrılır.", html`<button class="dugme ana" data-is="toplu">Toplu ekle</button>`) : bos(`${ayAdi(ay)} planı hazırlanıyor.`, "Hazır olduğunda size haber vereceğiz."));
  const hepsi = izgara ? sirala(s.icerikler.filter((i) => i.tip !== "story" && i.ay <= ay)).reverse() : [];
  const sag = tablo ? ayTablosu(s, l) : izgara ? html`<div class="izgara-sar"><div class="izgara-ust"><i>${s.marka.ad[0]}</i><div><b>${s.marka.hesap || s.marka.ad}</b><small>Planlanan içerikler yayımlandığında profil böyle görünür.</small></div></div>${hepsi.length ? html`<div class="izgara">${hepsi.slice(0, 60).map((i) => html`<a href="${git(s, "icerik", i.id)}" class="${i.durum === "yayinda" ? "" : "planli"}" aria-label="${i.baslik}, ${DURUM[i.durum]}">${kucuk(surumler(s, i).kapak)}<span>${i.tarih ? kisaTarih(i.tarih) : DURUM[i.durum]}</span></a>`)}</div>` : bos("Izgarada gösterilecek içerik yok.")}</div>` : html`${d.klasor ? html`<div class="klasor"><p class="levha-ad"><b>Plan klasörü</b></p>${sahne([{ id: "klasor", url: d.klasor, baslik: ayAdi(ay) + " planı" }], "")}</div>` : ""}${l.length || !d.klasor ? levhalar(s, l, "Bu ayın görselleri burada görünecek.") : ""}`;
  return iki(panel("İçerik", l.length ? `${l.length} içerik` : "", arac, B), sag, izgara || tablo ? "izgarada" : "");
}
var ayTablosu = (s, l) => l.length ? html`<p class="levha-ad"><b>Ay tablosu</b><span>Hücreden çıkınca kaydedilir</span></p><div class="ay-tablo">${l.map((i) => {
  const h = (k, tip, ad) => html`<input type="${tip}" data-hucre="${k}" value="${i[k] || ""}" aria-label="${ad}: ${i.baslik}">`;
  return html`<div class="ay-satir" data-id="${i.id}"><a href="${git(s, "icerik", i.id)}" aria-label="${i.baslik} içeriğini aç">${kucuk(surumler(s, i).kapak)}</a><div class="ay-kunye">${h("baslik", "text", "Başlık")}<div>${h("tarih", "date", "Yayın tarihi")}${h("saat", "time", "Saat")}<select data-hucre="tip" aria-label="Tür: ${i.baslik}">${Object.entries(TIP).map(([k, ad]) => html`<option value="${k}" ${k === i.tip ? ham("selected") : ""}>${ad}</option>`)}</select></div><div class="ay-durum">${durumEt(i.durum)}<small role="status"></small></div></div><textarea data-hucre="metin" rows="4" placeholder="Metin" aria-label="Metin: ${i.baslik}">${i.metin || ""}</textarea></div>`;
})}</div>` : html`<p class="kuyu-bos">Bu ay boş. “Toplu ekle” ile başlayın.</p>`;
var aySec = (ay) => html`<span class="ay-sec"><button class="simge" data-is="ay" data-n="-1" aria-label="Önceki ay">←</button><b>${ayAdi(ay)}</b><button class="simge" data-is="ay" data-n="1" aria-label="Sonraki ay">→</button></span>`;
function takvim(s) {
  const ay = s.ay, ilk = ay + "-01", gun2 = new Date(Date.UTC(+ay.slice(0, 4), +ay.slice(5), 0)).getUTCDate(), on = haftaGunu(ilk);
  const T = (n) => ay + "-" + String(n).padStart(2, "0"), E = s.etkinlikler, belirsiz = E.filter((e) => !e.tarih);
  const gunluk = (t) => ({ i: sirala(s.icerikler.filter((x) => x.tarih === t)), e: E.filter((x) => x.tarih && x.tarih <= t && (x.bitis || x.tarih) >= t) });
  const etk = (e) => html`<button class="etk" data-is="${s.ekip ? "etkinlikDuzenle" : "etkinlik"}" data-id="${e.id}">${e.ad}</button>`;
  const ic = (i) => html`<a class="ic ${i.durum}" href="${git(s, "icerik", i.id)}">${kucuk(surumler(s, i).kapak)}<span>${i.saat ? i.saat + " " : ""}${i.baslik}</span></a>`;
  const G = Array.from({ length: gun2 }, (_, k) => ({ n: k + 1, t: T(k + 1), ...gunluk(T(k + 1)) }));
  return sayfa("Takvim", html`${s.ekip ? html`<button class="dugme" data-is="etkinlikEkle">+ Etkinlik</button>` : ""}${aySec(ay)}`, html`<div class="takvim"><div class="gun-ad">${GUNLER.map((g) => html`<span>${g}</span>`)}</div><div class="gunler">${Array.from({ length: on }, () => html`<div class="gun dis"></div>`)}${G.map((g) => html`<div class="gun ${g.t === s.bugun ? "bugun" : ""} ${g.i.length || g.e.length ? "" : "bosgun"}">${s.ekip ? html`<button class="gun-no" data-is="icerikEkle" data-tarih="${g.t}" aria-label="${tarih(g.t)} gününe içerik ekle">${g.n}<em>${GUNLER[haftaGunu(g.t)]}</em><i>+</i></button>` : html`<b>${g.n}<em>${GUNLER[haftaGunu(g.t)]}</em></b>`}${g.e.map(etk)}${g.i.map(ic)}</div>`)}</div>
      ${G.every((g) => !g.i.length && !g.e.length) ? html`<p class="soluk bos-ay">Bu ay için planlanmış bir şey yok.</p>` : ""}</div>
      ${belirsiz.length ? bolum(1, "Tarihi kesinleşmeyenler", html`${belirsiz.map((e) => html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>${e.ad}</b><small>${e.yer || ""}</small></span></span><span class="deger">${e.belirsiz}${s.ekip ? html` <button class="yazi" data-is="etkinlikDuzenle" data-id="${e.id}">Düzenle</button>` : ""}</span></div>`)}`, `${belirsiz.length} etkinlik`) : ""}`);
}
function strateji(s) {
  const m = s.marka, B = [], e = s.ekip, odak = m.odak || [], sutun = m.sutunlar || [];
  let no = 0;
  const don = s.icerikler.filter((i) => i.sutun && i.ay >= ayKay(s.bugun.slice(0, 7), -2) && i.ay <= s.bugun.slice(0, 7));
  const dos = s.teslimler.filter((t) => !t.icerik && t.bolum === "Strateji");
  if (odak.length) B.push(bolum(++no, "Odak konular", odak.map((o) => satir({ ic: html`<span class="yazi-kol"><b>${o.ad}</b>${o.not ? html`<small>${o.not}</small>` : ""}</span>`, deger: o.donem || "" })), `${odak.length} konu`));
  if (m.kitle) B.push(bolum(++no, "Hedef kitle", html`<p class="oku">${m.kitle}</p>`));
  if (m.ton) B.push(bolum(++no, "Dil ve ton", html`<p class="oku">${m.ton}</p>`));
  if ((m.hesaplar || []).length) B.push(bolum(++no, "Hesaplar", m.hesaplar.map((h) => satir({ ic: html`<span class="yazi-kol"><b>${h.ad}</b>${h.not ? html`<small>${h.not}</small>` : ""}</span>`, deger: h.platform || "" })), `${m.hesaplar.length} hesap`));
  if (dos.length) B.push(bolum(++no, "Strateji dosyaları", dos.map((t) => dosyaSatiri(t, e)), `${dos.length} dosya`));
  if (!no && !sutun.length) B.push(bos(e ? "Strateji henüz yazılmadı." : "Strateji hazırlanıyor.", e ? "Odak konular ve içerik sütunları yeterli bir başlangıçtır. Boş bölümler müşteriye görünmez." : "", e ? html`<button class="dugme ana" data-is="strateji">Stratejiyi yaz</button>` : ""));
  const sag = html`${sutun.length ? html`<p class="levha-ad"><b>İçerik sütunları</b><span>${don.length ? `son 3 ay, ${don.length} içerik` : "hedefler"}</span></p><div class="kartlar">${sutun.map((o) => {
    const p = don.length ? Math.round(100 * don.filter((i) => i.sutun === o.ad).length / don.length) : null;
    return html`<div class="kart-k"><div class="kart-bas"><b>${o.ad}</b><strong>%${p ?? o.hedef ?? "–"}</strong></div>${p != null && o.hedef ? html`<span class="olcek" role="img" aria-label="Gerçekleşen yüzde ${p}, hedef yüzde ${o.hedef}"><i style="width:${p}%"></i><u style="left:${o.hedef}%"></u></span><small>Hedef %${o.hedef}</small>` : ""}${o.not ? html`<p>${o.not}</p>` : ""}</div>`;
  })}</div>` : ""}
    ${dos.length ? html`<p class="levha-ad"><b>${dos[0].baslik}</b><span>${baglantiCoz(dos[0].url)?.ad}</span></p><div class="klasor">${sahne([dos[0]], "")}</div>` : ""}${!sutun.length && !dos.length ? html`<p class="kuyu-bos">İçerik sütunları ve strateji dosyası burada görünür.</p>` : ""}`;
  return iki(panel("Strateji", "", e && (no || sutun.length) ? html`<div class="araclar"><button class="dugme" data-is="strateji">Düzenle</button></div>` : "", B), sag, "acik");
}
var BOLUMLER = ["Sunum", "Strateji", "Marka varlıkları", "Çekim", "Teslim", "Diğer"];
var dosyaSatiri = (t, ekip, secili) => html`<div class="satir icerik-satir ${secili ? "secili" : ""}"><button class="ic" data-is="dosyaAc" data-id="${t.id}" ${secili ? "aria-current=true" : ""}>${kucuk(t)}<span class="yazi-kol"><b>${t.baslik || baglantiCoz(t.url)?.ad}</b><small>${t.aciklama || baglantiCoz(t.url)?.ad}${ekip && t.kirik ? " · müşteride açılmadı" : ekip && t.erisim === "kapali" ? " · paylaşıma kapalı" : ""}</small></span></button><span class="deger">${kisaTarih(t.olusturma)}${ekip ? html` <button class="yazi" data-is="teslimDuzenle" data-id="${t.id}">Düzenle</button>` : ""}</span></div>`;
function dosyalar(s) {
  const D = s.teslimler.filter((t) => !t.icerik).sort((a, c) => String(c.olusturma).localeCompare(a.olusturma)), B = [], sec = D.find((t) => t.id === s.dosya) || D[0];
  let no = 0;
  for (const b of BOLUMLER) {
    const l = D.filter((t) => (BOLUMLER.includes(t.bolum) ? t.bolum : "Diğer") === b);
    if (l.length) B.push(bolum(++no, b, l.map((t) => dosyaSatiri(t, s.ekip, t === sec)), `${l.length} dosya`));
  }
  const kl = s.donemler.filter((d) => d.klasor).sort((a, b) => b.ay.localeCompare(a.ay));
  if (kl.length) B.push(bolum(++no, "Aylık plan klasörleri", kl.map((d) => html`<a class="satir" href="${d.klasor}" target="_blank" rel="noopener"><span class="ic"><span class="yazi-kol"><b>${ayAdi(d.ay)}</b></span></span><span class="deger">Klasörü aç</span></a>`), `${kl.length} ay`));
  if (!B.length) B.push(bos("Henüz dosya yok.", s.ekip ? "Drive, Figma, YouTube, Vimeo ya da doğrudan dosya linki yapıştırın." : "Sunumlar, çekimler ve marka dosyaları burada toplanacak."));
  return iki(
    panel("Dosyalar", D.length || "", s.ekip ? html`<div class="araclar"><button class="dugme ana" data-is="dosyaEkle">+ Dosya linki</button></div>` : "", B),
    sec ? html`<p class="levha-ad"><b>${sec.baslik}</b><span>${baglantiCoz(sec.url)?.ad} · ${kisaTarih(sec.olusturma)}</span></p><div class="klasor">${sahne([sec], "")}</div>` : html`<p class="kuyu-bos">Seçtiğiniz dosya burada açılır.</p>`
  );
}
function pano(s) {
  const M = s.markalar.filter((m) => !m.arsiv), A = s.markalar.filter((m) => m.arsiv), b = s.bugun, is = [], yol = (m, ...p) => "#" + [m.id, ...p].join(".");
  const topla = (k) => M.flatMap((m) => (m.ozet[k] || []).map((x) => ({ ...x, m })));
  const not = topla("notlar").sort((a, c) => a.zaman.localeCompare(c.zaman)), rev = topla("revizyonlar"), yay = topla("yayinlar").sort((a, c) => (a.tarih + (a.saat || "")).localeCompare(c.tarih + (c.saat || ""))), brf = topla("briefler");
  for (const m of M) {
    const o = m.ozet, bek = o.onayda && o.enEski ? gunFarki(o.enEski, b) : 0, yakinYayin = o.onayda && o.siradaki && gunFarki(b, o.siradaki) <= 2;
    if (o.kirik) is.push({ o: 1, m, t: `${o.kirik} önizleme müşteride açılmıyor`, g: yol(m, "simdi") });
    if (o.geciken) is.push({ o: 2, m, t: `${o.geciken} içeriğin yayın tarihi geçti`, g: yol(m, "simdi") });
    if (o.onayda && (bek >= 3 || yakinYayin)) is.push({ o: yakinYayin ? 0 : 3, m, t: `${o.onayda} içerik ${bek ? bek + " gündür" : "bugünden beri"} onayda`, hatirlat: 1 });
    if (m.raporTaslak) is.push({ o: 4, m, t: "Rapor taslağı kontrol bekliyor", g: yol(m, "raporlar") });
    if (o.taslak) is.push({ o: 5, m, t: `${o.taslak} taslak henüz gönderilmedi`, g: yol(m, "icerik") });
  }
  is.sort((a, c) => a.o - c.o);
  const mesajli = (x) => satir({ git: yol(x.m, "icerik", x.id), ic: html`<span class="yazi-kol"><b>${x.baslik}</b><small>${x.m.ad}${x.kim ? " · " + x.kim : ""}</small>${x.metin ? html`<span class="alinti">${x.metin}</span>` : ""}</span>`, deger: x.zaman ? yakin(x.zaman, b) : x.tarih ? kisaTarih(x.tarih) : "" });
  let no = 0;
  const B = [];
  if (not.length) B.push(bolum(++no, "Yanıt bekleyen notlar", not.map(mesajli), `${not.length} not`));
  if (rev.length) B.push(bolum(++no, "Revizyon istenenler", rev.map(mesajli), `${rev.length} içerik`));
  if (yay.length) B.push(bolum(++no, "Bugün ve yarın yayımlanacaklar", yay.map((x) => satir({ git: yol(x.m, "icerik", x.id), ic: html`<span class="yazi-kol"><b>${x.baslik}</b><small>${x.m.ad}</small></span>`, deger: html`<b>${yakin(x.tarih, b)}</b><small>${x.saat || ""}</small>` })), `${yay.length} yayın`));
  if (brf.length) B.push(bolum(++no, "Yeni müşteri öncelikleri", brf.map((x) => satir({ git: yol(x.m, "icerik", x.ay), ic: html`<span class="yazi-kol"><b>${x.m.ad}: ${ayAdi(x.ay)}</b><small>${x.kim}</small><span class="alinti">${x.metin}</span></span>`, deger: "" })), "son 7 gün"));
  B.push(bolum(++no, "Takip", is.length ? is.slice(0, 14).map((x) => html`<div class="satir"><span class="ic"><span class="yazi-kol"><b>${x.t}</b><small>${x.m.ad}</small></span></span><span class="deger">${x.hatirlat ? html`<button class="dugme" data-is="hatirlat" data-id="${x.m.id}">Hatırlat</button>` : html`<a class="dugme" href="${x.g}">Aç</a>`}</span></div>`) : html`<p class="soluk">Bekleyen iş yok.</p>`, is.length ? `${is.length} iş` : ""));
  if (A.length) B.push(bolum(++no, "Arşiv", A.map((m) => satir({ ic: html`<b>${m.ad}</b>`, deger: html`<button class="dugme" data-is="arsivdenCikar" data-id="${m.id}">Geri al</button>` })), `${A.length} marka`));
  const say = (ad, n) => html`<span class="${n ? "" : "sifir"}"><small>${ad}</small><b>${n}</b></span>`;
  return iki(
    panel("Bugün", tarih(b), "", B),
    html`<div class="levha-ad"><b>Markalar</b><button class="dugme" data-is="markaEkle">+ Marka</button></div>${M.length ? html`<div class="kartlar">${M.map((m) => html`<a class="kart-k" href="#${m.id}.simdi"><div class="kart-bas"><b>${m.ad}</b>${m.ozet.revizyon ? html`<span class="rozetcik">${m.ozet.revizyon} revizyon</span>` : ""}</div><div class="sayilar">${say("Taslak", m.ozet.taslak)}${say("Müşteride", m.ozet.onayda)}${say("Onaylı", m.ozet.onayli)}</div><dl class="bilgi"><div><dt>Sıradaki yayın</dt><dd>${m.ozet.siradaki ? kisaTarih(m.ozet.siradaki) : "plan yok"}</dd></div><div><dt>Müşteri girişi</dt><dd>${m.sonGiris ? yakin(m.sonGiris, b) : "hiç girmedi"}</dd></div></dl></a>`)}</div>` : bos("Henüz marka yok.", "İlk markayı ekleyin; müşteri linki kendiliğinden oluşur.")}`,
    "acik"
  );
}
function ekipSimdi(s) {
  const I = s.icerikler, not = yanitBekleyen(s.olaylar), g = [
    ["Yanıt bekleyen notlar", I.filter((i) => not.some((o) => o.icerik === i.id)), (i) => html`<small class="alinti">${not.find((o) => o.icerik === i.id).metin}</small>`],
    ["Yayın tarihi geçenler", I.filter((i) => i.tarih && i.tarih < s.bugun && i.durum !== "yayinda"), (i) => html`<b>${yakin(i.tarih, s.bugun)}</b>${durumEt(i.durum)}`],
    ["Revizyon istenenler", I.filter((i) => i.durum === "revizyon"), (i) => {
      const o = s.olaylar.filter((x) => x.icerik === i.id && x.tur === "revizyon").pop();
      return o ? html`<small class="alinti">${o.metin}</small>` : durumEt(i.durum);
    }],
    ["Önizlemesi açılmayanlar", I.filter((i) => s.teslimler.some((t) => t.icerik === i.id && (t.kirik || t.erisim === "kapali"))), () => "Paylaşımı kontrol et"],
    ["Müşteride bekleyenler", I.filter((i) => i.durum === "onayda"), (i) => html`<b>${gunFarki(i.gonderim || s.bugun, s.bugun) || "bugün"}${gunFarki(i.gonderim || s.bugun, s.bugun) ? " gündür" : ""}</b><small>${i.tarih ? kisaTarih(i.tarih) + " yayını" : ""}</small>`],
    ["Yayına hazır", I.filter((i) => i.durum === "onayli"), (i) => html`<b>${i.tarih ? yakin(i.tarih, s.bugun) : "tarih yok"}</b>`],
    ["Gönderilmeyi bekleyen taslaklar", I.filter((i) => i.durum === "taslak"), (i) => ayAdi(i.ay)]
  ].filter((x) => x[1].length);
  const ay = ayKay(s.bugun.slice(0, 7), 1), d = s.donemler.find((x) => x.ay === ay), K = s.baglantilar;
  let no = 0;
  const gor = [...new Set(g.flatMap((x) => x[1]))];
  return iki(
    panel(s.marka.ad, s.marka.hesap ? "@" + s.marka.hesap : "", html`<div class="araclar"><button class="dugme ana" data-is="linkler">Müşteri linki</button><button class="dugme" data-is="markaDuzenle">Ayarlar</button></div>`, html`${g.length ? g.map(([ad, l, f]) => bolum(++no, ad, html`${sirala(l).slice(0, 15).map((i) => icerikSatiri(s, i, f(i)))}${ad === "Müşteride bekleyenler" ? html`<button class="dugme" data-is="hatirlat" data-id="${s.marka.id}">Hatırlatma mesajı</button>` : ""}`, `${l.length} içerik`)) : bos("Bu markada açık iş yok.", "", html`<a class="dugme ana" href="${git(s, "icerik")}">İçerik ekle</a>`)}
    ${bolum(++no, `${ayAdi(ay)} öncelikleri`, briefKutusu(s, ay, d), d?.brief ? "yazıldı" : "boş")}
    ${bolum(++no, "Müşteri tarafı", K.map((k) => satir({ ic: html`<span class="yazi-kol"><b>${k.ad}</b><small>${k.rol === "onay" ? "Onaylayan" : "İzleyen"}</small></span>`, deger: k.sonGiris ? html`<b>${yakin(k.sonGiris, s.bugun)}</b><small>${k.gun} farklı gün</small>` : "hiç girmedi" })), `${K.length} kişi`)}`),
    levhalar(s, gor.slice(0, 24), "Açık işlerin görselleri burada görünür.")
  );
}

// src/arayuz/rapor.js
var raporEkrani = () => html`<article class="sayfa"><header class="sayfa-ust"><h1>Raporlar</h1></header><div class="bosluk-kart"><p>Rapor motoru kuruluyor.</p></div></article>`;
var raporEylem = {};

// src/arayuz/uygulama.js
var EKRAN = [["simdi", "Şimdi"], ["icerik", "İçerik"], ["takvim", "Takvim"], ["strateji", "Strateji"], ["dosyalar", "Dosyalar"], ["raporlar", "Raporlar"]];
function baslat({ cagir: cagir2, ben, demo, cikis, kokAdres }) {
  const s = { ben, ekip: ben.rol === "ekip", kip: "liste", gorunum: "dosya", yol: [], markalar: null };
  const kok = document.getElementById("uyg");
  const git2 = (...p) => {
    const h = "#" + (s.ekip && s.marka ? [s.marka.id, ...p] : p).join(".");
    if (location.hash === h) ciz();
    else location.hash = h;
  };
  const bul = (l, id) => s[l].find((x) => x.id === id);
  const koy = (l, x) => {
    if (!x) return;
    const n = s[l].findIndex((y) => y.id === x.id);
    n < 0 ? s[l].push(x) : s[l][n] = x;
  };
  const link = (k) => `${kokAdres || location.origin}/m/${k.anahtar}`;
  async function yukle(id) {
    const y = await cagir2("GET", "marka/" + encodeURIComponent(id));
    if (s.hedef !== void 0 && s.hedef !== id) throw Object.assign(new Error("eski yanıt"), { iptal: true });
    Object.assign(s, y);
    s.ay = s.ay || varsayilanAy();
  }
  function varsayilanAy() {
    const b = s.bugun.slice(0, 7), a = bekleyenler(s)[0]?.ay;
    return a || (s.icerikler.some((i) => i.ay === b) ? b : s.icerikler.map((i) => i.ay).filter((x) => x >= b).sort()[0] || b);
  }
  async function yonlendir() {
    let p;
    try {
      p = decodeURIComponent(location.hash.slice(1)).split(".").filter(Boolean);
    } catch {
      p = [];
    }
    try {
      if (s.ekip) {
        if (!p[0] || p[0] === "markalar") {
          s.hedef = null;
          const y = await cagir2("GET", "markalar");
          if (s.hedef !== null) return;
          s.marka = null;
          Object.assign(s, y);
          s.yol = [];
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
        if (!s.marka) await yukle(ben.marka);
        s.yol = p;
      }
      s.surum = null;
      s.gorunum = "dosya";
      const ic = s.yol[0] === "icerik" && s.yol[1] && bul("icerikler", s.yol[1]);
      if (ic) s.ay = ic.ay;
      else if (/^\d{4}-\d\d$/.test(s.yol[1] || "") && ["icerik", "takvim"].includes(s.yol[0])) s.ay = s.yol[1];
      ciz(true);
    } catch (e) {
      hataCiz(e);
    }
  }
  const hataCiz = (e) => {
    if (e.iptal) return;
    kok.innerHTML = html`<main><div class="karsila sakin"><div><p class="buyuk">Açılamadı</p><p>${e.message}</p><button class="dugme ana" data-is="tekrar">Tekrar dene</button></div></div></main>`.s;
  };
  function ciz(yeni) {
    const e = s.yol[0] || "simdi", id = s.yol[1], pano2 = s.ekip && !s.marka, bek = !pano2 ? bekleyenler(s).length : 0;
    const ekran = pano2 ? pano(s) : e === "karar" ? karar(s, id) : e === "icerik" ? id ? bul("icerikler", id) ? detay(s, bul("icerikler", id)) : icerik(s) : icerik(s) : e === "takvim" ? takvim(s) : e === "strateji" ? strateji(s) : e === "dosyalar" ? dosyalar(s) : e === "raporlar" ? raporEkrani(s, id) : s.ekip ? ekipSimdi(s) : simdi(s);
    const aktif = e === "karar" ? "simdi" : e, bas = s.ekip && s.marka ? s.marka.id + "." : "";
    const kay = document.querySelector(".moduller")?.scrollLeft || 0, taslak = document.getElementById("yorum")?.value;
    const yer = yeni ? [] : [".panel", ".kuyu"].map((x) => document.querySelector(x)?.scrollTop || 0);
    kok.innerHTML = html`<header class="ust"><a class="marka" href="#${s.ekip ? "markalar" : "simdi"}" aria-label="Ana sayfa">GRIYER</a>
      ${pano2 ? html`<span class="modul-adi"><span>04</span> Sosyal Medya</span>` : html`<nav class="moduller" aria-label="Bölümler">${EKRAN.map(([k, ad], n2) => html`<a href="#${bas}${k}" ${aktif === k ? ham('aria-current="page"') : ""}><span>0${n2}</span> ${ad}${k === "simdi" && bek ? html`<em>${bek}</em>` : ""}</a>`)}</nav>`}
      <span class="bosluk"></span>${s.ekip && s.marka ? html`<label class="gizli" for="marka-sec">Marka</label><select id="marka-sec" data-degis="marka">${(s.markalar || []).filter((m) => !m.arsiv || m.id === s.marka.id).map((m) => html`<option value="${m.id}" ${m.id === s.marka.id ? ham("selected") : ""}>${m.ad}</option>`)}</select>` : pano2 ? "" : html`<span class="musteri-adi">${s.marka.ad}</span>`}
      ${demo || ""}${s.ekip && pano2 && cikis ? html`<button class="dugme" data-is="yedek">Yedek al</button><button class="dugme" data-is="cikis">Çıkış</button>` : ""}</header>${ben.onizleme ? html`<p class="serit-onizleme">Müşteri gözüyle önizleme. Ekip oturumunuz açık; işlem yapılmaz, giriş sayılmaz.</p>` : ""}<main class="e-${e}">${ekran}</main>`.s;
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
    if (yeni) scrollTo(0, 0);
    else if (taslak && document.getElementById("yorum")) document.getElementById("yorum").value = taslak;
    document.title = (pano2 ? "Sosyal Medya" : s.marka.ad) + " · GRIYER";
    kok.querySelectorAll(".serit").forEach((x) => x.addEventListener("scroll", () => sayacGuncelle(x), { passive: true }));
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
  const yenile = async () => {
    await yukle(s.marka.id);
    ciz();
  };
  async function kararVer(id, tur, metin, ek = {}) {
    const i = bul("icerikler", id), v = surumler(s, i).son;
    try {
      const y = await cagir2("POST", `icerik/${id}/olay`, { tur, metin, surum: v, guncel: i.guncel, ...ek });
      koy("icerikler", y.icerik);
      koy("olaylar", y.olay);
      return y;
    } catch (e) {
      if (e.kod === 409) await yenile();
      throw e;
    }
  }
  const sonraki = (id) => {
    if (s.yol[0] !== "karar") return ciz();
    const l = bekleyenler(s).filter((x) => x.id !== id);
    l.length ? git2("karar", l[0].id) : git2("karar");
  };
  const icerikAlanlari = (i = {}) => [
    { ad: "baslik", etiket: "Başlık", deger: i.baslik, zorunlu: 1 },
    { ad: "tip", etiket: "Tür", tip: "secim", secenek: Object.entries(TIP), deger: i.tip || "post", yarim: 1 },
    { ad: "ay", etiket: "Ay", tip: "month", deger: i.ay || s.ay, zorunlu: 1, yarim: 1 },
    { ad: "tarih", etiket: "Yayın tarihi", tip: "date", deger: i.tarih, yarim: 1 },
    { ad: "saat", etiket: "Saat", tip: "time", deger: i.saat, yarim: 1 },
    { ad: "metin", etiket: "Metin", tip: "metin", satir: 6, deger: i.metin },
    { ad: "metin2", etiket: "İngilizce metin", tip: "metin", satir: 3, deger: i.metin2, ipucu: "İsteğe bağlı" },
    ...(s.marka.sutunlar || []).length ? [{ ad: "sutun", etiket: "İçerik sütunu", tip: "secim", secenek: [["", "Seçilmedi"], ...s.marka.sutunlar.map((x) => [x.ad, x.ad])], deger: i.sutun || "", yarim: 1 }] : [],
    { ad: "platform", etiket: "Hesaplar", deger: (i.platform || []).join(", "), ornek: "Instagram, LinkedIn", yarim: 1 },
    { ad: "sorumlu", etiket: "Sorumlu", deger: i.sorumlu, ipucu: "Müşteri görmez", yarim: 1 },
    { ad: "kredi", etiket: "Krediler ve etiketler", deger: i.kredi, yarim: 1 },
    { ad: "icNot", etiket: "İç not", tip: "metin", satir: 2, deger: i.icNot, ipucu: "Müşteri görmez" }
  ];
  const icerikVeri = (v) => ({ ...v, platform: (v.platform || "").split(",").map((x) => x.trim()).filter(Boolean) });
  let dene;
  const linkDegisti = (ad, v, d) => {
    if (ad !== "url") return;
    clearTimeout(dene);
    const y = d.querySelector("[data-ek=url]");
    dene = setTimeout(async () => {
      const L = v.url.trim().split(/\s+/), ilk = L[0], c = baglantiCoz(ilk);
      if (!c) {
        y.innerHTML = v.url ? '<p class="uyari">Bağlantı tanınmadı.</p>' : "";
        return;
      }
      y.innerHTML = html`<div class="deneme">${buyuk({ url: ilk }, "post")}</div><p class="erisim">${c.ad}: müşteri açabiliyor mu, bakılıyor…</p>${tekrar(L).map((x) => html`<p class="uyari">${x}</p>`)}`.s;
      const { erisim } = await cagir2("POST", "erisim", { url: ilk }).catch(() => ({ erisim: "bilinmiyor" })), p = y.querySelector(".erisim");
      if (!p) return;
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
    let n = 0;
    for (const t of l) {
      const y = await cagir2("POST", `teslim/${t.id}/denetle`, {}).catch(() => null);
      if (y) {
        koy("teslimler", y);
        if (y.erisim === "kapali") n++;
      }
    }
    if (n) bildir(`${n} dosyayı müşteri açamıyor. Paylaşım ayarını kontrol edin.`, true);
    if (!document.querySelector("dialog[open]")) ciz();
  }
  function teslimFormu({ t, icerik: icerik2, yeniSurum }) {
    const coklu = icerik2 && !t;
    form({
      baslik: t ? "Dosyayı düzenle" : yeniSurum ? "Yeni sürüm ekle" : "Dosya linki ekle",
      not: yeniSurum ? "Yeni sürüm müşteriye yeniden onaya açılır; eski sürüm ve notları saklanır." : null,
      degisti: linkDegisti,
      alanlar: [
        { ad: "url", etiket: "Drive, Figma, YouTube, Vimeo veya dosya linki", tip: coklu ? "metin" : "url", satir: 3, deger: t?.url, zorunlu: 1, ipucu: coklu ? "Kaydırmalı gönderi için her satıra bir link." : null },
        ...icerik2 || t?.icerik ? [] : [{ ad: "baslik", etiket: "Başlık", deger: t?.baslik, zorunlu: 1 }, { ad: "bolum", etiket: "Bölüm", tip: "secim", secenek: BOLUMLER.map((x) => [x, x]), deger: t?.bolum || "Sunum", yarim: 1 }, { ad: "aciklama", etiket: "Kısa açıklama", deger: t?.aciklama, yarim: 1 }],
        { ad: "kapak", etiket: "Kapak görseli linki", tip: "url", deger: t?.kapak, ipucu: "İsteğe bağlı. Figma ve video için listede görünen küçük görsel." }
      ],
      async kaydet(v, d) {
        const erisim = d.dataset.erisim;
        let yeni = [];
        if (t) {
          await cagir2("PUT", "teslim/" + t.id, { ...v, ...erisim ? { erisim } : {} });
        } else {
          const l = coklu ? v.url.split(/\s+/).filter(Boolean) : [v.url], bz = l.find((x) => !baglantiCoz(x));
          if (bz) throw new Error("Bu satır bağlantı değil: " + bz.slice(0, 60));
          yeni = (await cagir2("POST", "teslim", { ...v, url: l[0], linkler: l, marka: s.marka.id, icerik: icerik2?.id, yeniSurum: !!yeniSurum, ...erisim ? { erisim } : {} })).teslimler;
        }
        s.surum = null;
        await yenile();
        bildir("Kaydedildi");
        denetle(t ? [t] : yeni.slice(erisim ? 1 : 0));
        if (yeniSurum && bul("icerikler", icerik2.id)?.durum === "onayda") setTimeout(() => mesaj("surum", 1, s.marka, s.baglantilar), 0);
      },
      sil: t && { yap: async () => {
        await cagir2("DELETE", "teslim/" + t.id);
        await yenile();
      } }
    });
  }
  function mesaj(tur, n, marka, baglantilar) {
    const K = baglantilar.filter((k2) => k2.rol === "onay"), k = K[0] || baglantilar[0];
    if (!k) return bildir("Önce müşteri linki oluşturun", true);
    const m = (x) => {
      const ad = x.ad && x.ad !== "Onaylayan" ? " " + x.ad : "";
      return tur === "surum" ? `Merhaba${ad}, istediğiniz değişiklik yapıldı. Yeni hâlini burada görüp karar verebilirsiniz:
${link(x)}` : tur === "hatirlat" ? `Merhaba${ad}, ${n} içerik kararınızı bekliyor. Tek tek bakıp onaylayabilir ya da not bırakabilirsiniz:
${link(x)}` : tur === "link" ? `Merhaba${ad}, ${marka.ad} sosyal medya sayfanız burada. İçerikler, takvim, dosyalar ve raporlar tek linkte:
${link(x)}` : `Merhaba${ad}, ${n} yeni içerik hazır. Görselleri ve metinleri burada görüp onaylayabilirsiniz:
${link(x)}`;
    };
    pencere(html`<div class="form"><header><h2>${tur === "hatirlat" ? "Hatırlatma mesajı" : "Müşteriye haber verin"}</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header>
      ${K.length > 1 ? html`<div class="alan"><label for="kisi">Kime</label><select id="kisi">${K.map((x, i) => html`<option value="${i}">${x.ad}</option>`)}</select></div>` : ""}
      <div class="alan"><label for="mesaj">Mesaj</label><textarea id="mesaj" rows="5">${m(k)}</textarea></div>
      <footer><span class="bosluk"></span><button class="dugme" data-kopya>Kopyala</button><a class="dugme ana" target="_blank" rel="noopener" data-wa>WhatsApp’ta aç</a></footer></div>`, { acildi(d) {
      const t = d.querySelector("#mesaj"), w = d.querySelector("[data-wa]"), g = () => {
        w.href = "https://wa.me/?text=" + encodeURIComponent(t.value);
      };
      g();
      t.oninput = g;
      d.querySelector("#kisi")?.addEventListener("change", (e) => {
        t.value = m(K[e.target.value]);
        g();
      });
      d.querySelector("[data-kopya]").onclick = () => kopyala(t.value);
    } });
  }
  const satirlarYaz = (l, f) => (l || []).map(f).join("\n"), satirlarOku = (t, f) => (t || "").split("\n").map((x) => x.trim()).filter(Boolean).map((x) => f(x.split("|").map((y) => y.trim())));
  const eksik = (i) => [!surumler(s, i).son && "görsel yok", !i.metin && i.tip !== "story" && "metin yok", !i.tarih && "tarih yok", surumler(s, i).hepsi.some((t) => t.erisim === "kapali") && "paylaşıma kapalı"].filter(Boolean);
  const engel = (e) => e.some((x) => x === "görsel yok" || x === "paylaşıma kapalı");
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
    ay(b) {
      git2(s.yol[0], ayKay(s.ay, +b.dataset.n));
    },
    kip(b) {
      s.kip = b.dataset.v;
      ciz();
    },
    surum(b) {
      s.surum = +b.dataset.v;
      ciz();
    },
    gorunum(b) {
      s.gorunum = b.dataset.v;
      ciz();
    },
    kaydir(b) {
      const x = b.parentElement.querySelector(".serit");
      x.scrollBy({ left: +b.dataset.yon * x.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    },
    tamekran(b) {
      const x = b.closest(".detay-sol, .dosya-pencere, .klasor")?.querySelector(".sahne");
      if (!x) return;
      if (x.requestFullscreen) x.requestFullscreen().catch(() => bildir("Tam ekran bu tarayıcıda açılamadı", true));
      else x.classList.toggle("sahte-tam");
    },
    async kirik(b) {
      if (b.dataset.id === "klasor") return bildir("“Kaynağında aç” ile deneyin");
      await cagir2("POST", `teslim/${b.dataset.id}/kirik`, {});
      b.replaceWith("Teşekkürler, GRIYER’e iletildi.");
    },
    kopyalaMetin(b) {
      const i = bul("icerikler", s.yol[1]) || bekleyenler(s)[0];
      kopyala(i[b.dataset.k]);
    },
    async onayla(b) {
      b.disabled = true;
      try {
        await kararVer(b.dataset.id, "onay");
        bildir("Onaylandı");
        sonraki(b.dataset.id);
      } finally {
        b.disabled = false;
      }
    },
    revizyon(b) {
      const i = bul("icerikler", b.dataset.id), hak = s.marka.revizyonHakki, n = i.revizyonSayisi || 0, gorulen = { surum: surumler(s, i).son, guncel: i.guncel };
      form({
        baslik: "Revizyon iste",
        dugme: "Gönder",
        not: hak && n >= hak ? `Bu içerik için kapsamdaki ${hak} revizyon kullanıldı. İsteğiniz yine iletilir; GRIYER sizinle görüşür.` : null,
        alanlar: [{ ad: "metin", etiket: "Ne değişsin?", tip: "metin", satir: 5, zorunlu: 1, deger: bellek.getItem("hub.rev." + i.id), ornek: "Örneğin: 2. görselde ürün daha yakından görünsün." }],
        // Not, pencere açılırken görülen sürüme aittir; arada yenisi geldiyse yazı saklanır ve önce yenisi gösterilir.
        async kaydet(v) {
          try {
            await kararVer(i.id, "revizyon", v.metin, gorulen);
          } catch (e) {
            bellek.setItem("hub.rev." + i.id, v.metin);
            if (e.kod !== 409) throw e;
            return bildir("Siz yazarken içerik güncellendi. Notunuz saklandı; yeni hâline bakıp tekrar gönderin.", true);
          }
          bellek.removeItem("hub.rev." + i.id);
          bildir("Notunuz iletildi");
          sonraki(i.id);
        }
      });
    },
    onayKaydet(b) {
      form({ baslik: "Dışarıdan gelen kararı kaydet", not: "WhatsApp ya da telefonla gelen karar burada kayda geçsin.", alanlar: [{ ad: "adina", etiket: "Kararı veren", zorunlu: 1, deger: s.marka.kisi, yarim: 1 }, { ad: "tur", etiket: "Karar", tip: "secim", secenek: [["onay", "Onayladı"], ["revizyon", "Revizyon istedi"]], yarim: 1 }, { ad: "metin", etiket: "Not", tip: "metin", satir: 3 }], async kaydet(v) {
        await kararVer(b.dataset.id, v.tur, v.metin, { adina: v.adina });
        ciz();
      } });
    },
    async durum(b) {
      koy("icerikler", await cagir2("POST", `icerik/${b.dataset.id}/durum`, { durum: b.dataset.v }));
      await yenile();
    },
    yayinla(b) {
      form({ baslik: "Yayımlandı olarak işaretle", alanlar: [{ ad: "yayinUrl", etiket: "Gönderi linki", tip: "url", ipucu: "İsteğe bağlı. Rapor, gönderiyi bu linkle eşleştirir." }], dugme: "Yayımlandı", async kaydet(v) {
        if (v.yayinUrl) await cagir2("PUT", "icerik/" + b.dataset.id, v);
        await IS.durum({ dataset: { id: b.dataset.id, v: "yayinda" } });
      } });
    },
    async denetleHepsi(b) {
      b.disabled = true;
      await denetle(surumler(s, bul("icerikler", b.dataset.id)).hepsi);
      bildir("Paylaşımlar yeniden denetlendi");
    },
    async cozuldu(b) {
      koy("olaylar", (await cagir2("POST", `icerik/${b.dataset.id}/olay`, { tur: "cozuldu" })).olay);
      ciz();
    },
    async gonder(b) {
      const e = eksik(bul("icerikler", b.dataset.id));
      if (e.length) return form({ baslik: "Eksiklerle gönderilsin mi?", not: `Bu içerikte ${e.join(", ")}. Müşteri şu hâliyle görecek.`, alanlar: [], dugme: "Yine de gönder", kaydet: () => IS.gonderKesin(b) });
      await IS.gonderKesin(b);
    },
    async gonderKesin(b) {
      await cagir2("POST", `marka/${s.marka.id}/gonder`, { idler: [b.dataset.id] });
      await yenile();
      setTimeout(() => mesaj("yeni", bekleyenler(s).length, s.marka, s.baglantilar), 0);
    },
    gonderToplu() {
      const l = sirala(s.icerikler.filter((i) => i.ay === s.ay && i.durum === "taslak"));
      pencere(html`<form class="form"><header><h2>Onaya gönder</h2><button type="button" class="simge" data-kapat aria-label="Kapat">×</button></header><p class="soluk">İşaretli içerikler müşteriye açılır. Görseli olmayan ya da paylaşıma kapalı olanlar işaretsiz gelir.</p><div class="secimler">${l.map((i) => {
        const e = eksik(i);
        return html`<label class="kutu"><input type="checkbox" value="${i.id}" ${engel(e) ? "" : ham("checked")}> <span>${i.baslik}${e.length ? html`<small>${e.join(", ")}</small>` : ""}</span></label>`;
      })}</div><p class="form-hata" role="alert"></p><footer><span class="bosluk"></span><button class="dugme ana">Gönder</button></footer></form>`, { acildi(d, kapat) {
        d.querySelector("form").onsubmit = async (e) => {
          e.preventDefault();
          const idler = [...d.querySelectorAll("input:checked")].map((x) => x.value);
          if (!idler.length) {
            d.querySelector(".form-hata").textContent = "En az bir içerik seçin.";
            return;
          }
          const g = d.querySelector(".ana");
          if (g.disabled) return;
          g.disabled = true;
          try {
            await cagir2("POST", `marka/${s.marka.id}/gonder`, { idler });
            kapat();
            await yenile();
            mesaj("yeni", idler.length, s.marka, s.baglantilar);
          } catch (x) {
            d.querySelector(".form-hata").textContent = x.message;
            g.disabled = false;
          }
        };
      } });
    },
    async hatirlat(b) {
      const p = s.marka?.id === b.dataset.id ? s : await cagir2("GET", "marka/" + b.dataset.id);
      mesaj("hatirlat", p.icerikler.filter((i) => i.durum === "onayda").length, p.marka, p.baglantilar);
    },
    icerikEkle(b) {
      form({ baslik: "Yeni içerik", degisti: linkDegisti, alanlar: [{ ad: "url", etiket: "Dosya linkleri", tip: "metin", satir: 2, ipucu: "Her satıra bir link. Sonra da eklenebilir." }, ...icerikAlanlari(b?.dataset.tarih ? { tarih: b.dataset.tarih, ay: b.dataset.tarih.slice(0, 7) } : {})], async kaydet({ url, ...v }) {
        const r = await cagir2("POST", `marka/${s.marka.id}/toplu`, { satirlar: [{ ...icerikVeri(v), linkler: url.split(/\s+/).filter(Boolean) }] });
        await yenile();
        git2("icerik", r.icerikler[0].id);
        denetle(r.teslimler);
      } });
    },
    icerikDuzenle(b) {
      const i = bul("icerikler", b.dataset.id);
      form({ baslik: "İçeriği düzenle", not: i.durum === "onayli" ? "Bu içerik onaylı. Metni değiştirirseniz yeniden onaya döner." : i.durum === "onayda" || i.durum === "revizyon" ? "Bu içerik müşteriye açık; değişiklik hemen görünür." : null, alanlar: icerikAlanlari(i), async kaydet(_, d, fark) {
        if (!Object.keys(fark).length) return;
        await cagir2("PUT", "icerik/" + i.id, { ..."platform" in fark ? icerikVeri(fark) : fark, rv: i.rv || 0 });
        await yenile();
      }, sil: { yap: async () => {
        await cagir2("DELETE", "icerik/" + i.id);
        await yukle(s.marka.id);
        git2("icerik");
      } } });
    },
    toplu() {
      const [y, a] = s.ay.split("-").map(Number), oku = (t) => topluCoz(t).map((x) => {
        const ty = x.tarih?.yil || y + (x.tarih && x.tarih.ay - a < -6 ? 1 : x.tarih && x.tarih.ay - a > 6 ? -1 : 0), td = x.tarih && `${ty}-${String(x.tarih.ay).padStart(2, "0")}-${String(x.tarih.gun).padStart(2, "0")}`;
        return { baslik: x.baslik || "Adsız içerik", tip: x.tip || (x.linkler.length > 1 ? "carousel" : "post"), ay: td ? td.slice(0, 7) : s.ay, tarih: td || null, saat: x.saat, linkler: x.linkler };
      });
      form({
        baslik: `${ayAdi(s.ay)}: toplu ekle`,
        not: "Her satır bir içerik. Tarih, tür, başlık ve linkleri istediğiniz sırayla yazın.",
        dugme: "Taslak olarak ekle",
        alanlar: [{ ad: "metin", etiket: "Liste", tip: "metin", satir: 9, zorunlu: 1, deger: bellek.getItem("hub.toplu." + s.marka.id), ornek: `05.${String(a).padStart(2, "0")} reels Showroom turu https://drive.google.com/…
08.${String(a).padStart(2, "0")} post Yeni koleksiyon https://drive.google.com/…` }],
        degisti(_, v, d) {
          bellek.setItem("hub.toplu." + s.marka.id, v.metin);
          d.querySelector("[data-ek=metin]").innerHTML = html`<ul class="on-liste">${oku(v.metin).map((x) => html`<li><b>${x.baslik}</b> <span>${TIP[x.tip]}${x.tarih ? ", " + tarih(x.tarih) : ", tarih yok"}${x.saat ? " " + x.saat : ""}, ${x.linkler.length || "link yok"}${x.linkler.length ? " link" : ""}</span>${tekrar(x.linkler).map((y2) => html`<small class="uyari">${y2}</small>`)}</li>`)}</ul>`.s;
        },
        async kaydet(v) {
          const r = await cagir2("POST", `marka/${s.marka.id}/toplu`, { satirlar: oku(v.metin) });
          bellek.removeItem("hub.toplu." + s.marka.id);
          await yenile();
          bildir(`${r.icerikler.length} taslak eklendi`);
          denetle(r.teslimler);
        }
      });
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
    dosyaAc(b) {
      const t = bul("teslimler", b.dataset.id);
      if (s.yol[0] === "dosyalar" && matchMedia("(min-width:961px)").matches) {
        s.dosya = t.id;
        return ciz();
      }
      pencere(html`<div class="dosya-pencere"><header><h2>${t.baslik}</h2><button class="simge" data-kapat aria-label="Kapat">×</button></header>${sahne([t], "")}</div>`, { sinif: "genis" });
    },
    odak() {
      const d = s.donemler.find((x) => x.ay === s.ay) || {};
      form({ baslik: ayAdi(s.ay), alanlar: [{ ad: "odak", etiket: "Ayın odağı", tip: "metin", satir: 3, deger: d.odak }, { ad: "klasor", etiket: "Drive plan klasörü", tip: "url", deger: d.klasor, ipucu: "İsteğe bağlı. Klasörün içi sayfada açılır." }], async kaydet(v) {
        koy("donemler", await cagir2("PUT", `donem/${s.marka.id}/${s.ay}`, v));
        ciz();
      } });
    },
    brief(b) {
      const d = s.donemler.find((x) => x.ay === b.dataset.ay) || {};
      form({ baslik: `${ayAdi(b.dataset.ay)} öncelikleri`, alanlar: [{ ad: "brief", etiket: "Bu ay neyi öne çıkaralım?", tip: "metin", satir: 6, deger: d.brief, ornek: "Lansman, fuar, ürün, duyuru, kaçınılacak konular…" }], async kaydet(v) {
        koy("donemler", await cagir2("PUT", `donem/${s.marka.id}/${b.dataset.ay}`, v));
        ciz();
        bildir("Kaydedildi");
      } });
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
    strateji() {
      const m = s.marka;
      form({
        baslik: "Strateji",
        not: "Boş bıraktığınız bölüm müşteriye görünmez.",
        alanlar: [
          { ad: "odak", etiket: "Odak konular", tip: "metin", satir: 4, deger: satirlarYaz(m.odak, (o) => [o.ad, o.donem, o.not].map((x) => x || "").join(" | ").replace(/[ |]+$/, "")), ipucu: "Satır başına: konu | dönem | açıklama" },
          { ad: "sutunlar", etiket: "İçerik sütunları", tip: "metin", satir: 4, deger: satirlarYaz(m.sutunlar, (o) => [o.ad, o.hedef, o.not].map((x) => x || "").join(" | ").replace(/[ |]+$/, "")), ipucu: "Satır başına: sütun | hedef yüzde | açıklama" },
          { ad: "kitle", etiket: "Hedef kitle", tip: "metin", satir: 3, deger: m.kitle },
          { ad: "ton", etiket: "Dil ve ton", tip: "metin", satir: 3, deger: m.ton },
          { ad: "hesaplar", etiket: "Hesaplar", tip: "metin", satir: 3, deger: satirlarYaz(m.hesaplar, (o) => [o.ad, o.platform, o.not].map((x) => x || "").join(" | ").replace(/[ |]+$/, "")), ipucu: "Satır başına: hesap | platform | açıklama" }
        ],
        async kaydet(v) {
          s.marka = await cagir2("PUT", "marka/" + m.id, { ...v, odak: satirlarOku(v.odak, ([ad, donem, not]) => ({ ad, donem, not })), sutunlar: satirlarOku(v.sutunlar, ([ad, h, not]) => ({ ad, hedef: parseInt(String(h || "").replace(/\D/g, "")) || null, not })), hesaplar: satirlarOku(v.hesaplar, ([ad, platform, not]) => ({ ad, platform, not })) });
          ciz();
        }
      });
    },
    async arsivdenCikar(b) {
      await cagir2("PUT", "marka/" + b.dataset.id, { arsiv: false });
      await yonlendir();
      bildir("Marka panoya döndü");
    },
    markaEkle() {
      IS.markaDuzenle({ dataset: { yeni: 1 } });
    },
    markaDuzenle(b) {
      const m = b.dataset.yeni ? {} : s.marka, h = m.aylikHedef || {};
      form({
        baslik: m.id ? "Marka ayarları" : "Yeni marka",
        alanlar: [{ ad: "ad", etiket: "Marka adı", deger: m.ad, zorunlu: 1 }, { ad: "hesap", etiket: "Instagram hesabı", deger: m.hesap, ornek: "markaadi", yarim: 1 }, { ad: "kisi", etiket: "Müşteride onay veren", deger: m.kisi, yarim: 1 }, ...Object.entries(TIP).map(([k, t]) => ({ ad: "h_" + k, etiket: `Ayda ${t.toLocaleLowerCase("tr")}`, tip: "number", deger: h[k], yarim: 1 })), { ad: "revizyonHakki", etiket: "İçerik başına revizyon hakkı", tip: "number", deger: m.revizyonHakki ?? 2, yarim: 1 }],
        async kaydet(v) {
          const y = await cagir2(m.id ? "PUT" : "POST", "marka" + (m.id ? "/" + m.id : ""), { ...v, hesap: v.hesap.replace(/^@/, ""), aylikHedef: Object.fromEntries(Object.keys(TIP).map((k) => [k, +v["h_" + k] || 0])) });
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
        <div class="linkler">${s.baglantilar.map((k) => html`<div><b>${k.ad}</b><small>${k.rol === "onay" ? "Onaylayan" : "İzleyen"}</small><span class="bosluk"></span><button class="dugme" data-l="kopya" data-id="${k.id}">Linki kopyala</button><a class="dugme" href="${link(k)}" target="_blank" rel="noopener">Müşteri gözüyle aç</a><button class="yazi" data-l="yenile" data-id="${k.id}">Yenile</button><button class="yazi" data-l="sil" data-id="${k.id}">Sil</button></div>`)}</div>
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
  const ortam = { s, cagir: cagir2, ciz, yenile, git: git2, koy, bul, form, pencere, bildir };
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
      f.querySelector("textarea").value = "";
      ciz();
    } catch (x) {
      bildir(x.message, true);
    } finally {
      g.disabled = false;
    }
  });
  const sira = {};
  document.addEventListener("change", (e) => {
    const h = e.target.dataset.hucre, r = h && e.target.closest(".ay-satir");
    if (!r) return;
    const id = r.dataset.id, n = r.querySelector("[role=status]"), deger = e.target.value, marka = s.marka.id;
    n.className = "";
    n.textContent = "Kaydediliyor…";
    sira[id] = (sira[id] || Promise.resolve()).then(async () => {
      if (s.marka?.id !== marka) return;
      try {
        const y = await cagir2("PUT", "icerik/" + id, { [h]: deger || null, rv: bul("icerikler", id).rv || 0 });
        koy("icerikler", y);
        n.textContent = y.ay !== s.ay ? ayAdi(y.ay) + " planına taşındı" : "Kaydedildi";
        r.querySelector(".durum").outerHTML = durumEt(y.durum).s;
      } catch (x) {
        n.className = "uyari";
        n.textContent = "Kaydedilmedi: " + x.message;
      }
    });
  });
  document.addEventListener("change", (e) => {
    if (e.target.dataset.degis === "marka") location.hash = "#" + e.target.value + "." + (s.yol[0] || "simdi").replace("karar", "simdi");
  });
  document.addEventListener("error", gorselHatasi, true);
  document.addEventListener("keydown", (e) => {
    if (e.target.closest?.("input,textarea,select,dialog") || e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const x = document.querySelector("main .serit");
    if (x && x.children.length > 1) {
      e.preventDefault();
      IS.kaydir({ parentElement: x.parentElement, dataset: { yon: e.key === "ArrowLeft" ? -1 : 1 } });
    }
  });
  document.addEventListener("toggle", (e) => {
    const b = e.target.dataset?.b;
    if (b) e.target.open ? kapali.delete(b) : kapali.add(b);
  }, true);
  addEventListener("hashchange", yonlendir);
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden || !s.marka || document.querySelector("dialog[open]") || document.getElementById("yorum")?.value || document.querySelector(".ay-tablo") || document.fullscreenElement) return;
    try {
      await yenile();
    } catch {
    }
  });
  yonlendir();
  return { s, yonlendir };
}

// src/arayuz/canli.js
var anahtar = (location.pathname.match(/^\/m\/([\w-]+)/) || [])[1];
async function cagir(yontem, yol, govde) {
  let y;
  const h = { "x-hub": "1" };
  if (anahtar) h["x-hub-anahtar"] = anahtar;
  if (govde) h["content-type"] = "application/json";
  try {
    y = await fetch("/api/" + yol, { method: yontem, headers: h, body: yontem === "GET" ? void 0 : JSON.stringify(govde || {}) });
  } catch {
    throw new Error("Bağlantı kurulamadı. İnternetinizi kontrol edin.");
  }
  const v = await y.json().catch(() => ({ hata: "Sunucu yanıt vermedi." }));
  if (!y.ok) {
    const e = new Error(v.hata || "Bir sorun oldu.");
    e.kod = y.status;
    e.sifreyle = v.sifreyle;
    e.access = v.access;
    throw e;
  }
  return v;
}
var uyg = document.getElementById("uyg");
function giris() {
  uyg.innerHTML = html`<main class="giris"><form class="form sayfa"><p class="marka">GRIYER</p><h1>Sosyal Medya</h1><div class="alan"><label for="g-ad">Adınız</label><input id="g-ad" name="ad" required autocomplete="given-name"></div><div class="alan"><label for="g-s">Ekip şifresi</label><input id="g-s" name="sifre" type="password" required autocomplete="current-password"></div><p class="form-hata" role="alert"></p><button class="dugme ana iri">Giriş</button></form></main>`.s;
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
