"use strict";
// Alamat halaman dan pilihan bahasa. Tanpa /id = Inggris (/matches), dengan /id = Indonesia (/id/laga).
// Di dalam kode, halaman selalu disebut dengan nama Indonesianya: "" (depan), "laga", "laga/liverpool-vs-coventry-city", "simulasi/...".
const Alamat = (() => {
  const EN = { laga: "matches", pencari: "finder", simulasi: "simulator", tim: "teams", live: "live", riwayat: "history", rapor: "accuracy" }, NAMA = Object.fromEntries(Object.entries(EN).flatMap(([i, e]) => [[i, i], [e, i]]));
  const dasar = /^(\/pro)?(\/id)?(?=\/|$)/.exec(location.pathname)[0], ind = dasar.endsWith("/id"), lain = ind ? dasar.slice(0, -3) : dasar + "/id"; let peta = {};
  const susun = (d, h) => { const [p, ...k] = h.split("/"); return (d + (p ? "/" + [d.endsWith("/id") ? p : EN[p] || p, ...k].join("/") : "")) || "/"; };
  const A = {
    ke: h => susun(dasar, NAMA[h] || h),
    // jalur -> nama dalam kode; null bila bukan halaman situs ini
    baca(jalur) {
      if (jalur !== dasar && !jalur.startsWith(dasar + "/")) return null;
      const [p, ...k] = jalur.slice(dasar.length).replace(/^\/|\/$/g, "").split("/"); return !p ? "" : NAMA[p] ? [NAMA[p], ...k].join("/") : null;
    },
    kini: () => A.baca(location.pathname) ?? "",
    lain: () => susun(lain, A.kini()),
    tambah(p) { EN[p] = NAMA[p] = p; },
    buka(url, ganti) { history[ganti ? "replaceState" : "pushState"](null, "", url); dispatchEvent(new Event("pindah")); },
    // nama laga di alamat; dua laga dengan tim yang sama dibedakan dengan tanggalnya
    namai(L) {
      peta = {}; const rapi = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ø/g, "o").replace(/ß/g, "ss").replace(/ı/g, "i").replace(/ł/g, "l").replace(/æ/g, "ae").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      for (const m of [...L].sort((a, b) => a.start.localeCompare(b.start))) { let s = `${rapi(m.home)}-vs-${rapi(m.away)}`; if (peta[s]) s += "-" + m.start.slice(0, 10); m.slug = s; peta[s] = m.id; }
    },
    id: k => peta[k] || k,
    laga: m => A.ke(`laga/${m.slug || m.id}`),
    // tautan lama: #/matches, #/m/<kode>
    lama() { const x = /^#\/(.*)$/.exec(location.hash); if (!x) return; const [p, ...k] = x[1].split("/"), h = p === "m" ? "laga" : NAMA[p]; history.replaceState(null, "", A.ke(h ? [h, ...k].join("/") : "")); },
  };
  return A;
})();
{
  if (document.currentScript.dataset.hal) Alamat.tambah(document.currentScript.dataset.hal);      // halaman tambahan di Pro
  Alamat.lama();
  // kunjungan pertama mengikuti bahasa browser, setelah itu pilihan pengunjung
  let pilihan = null; try { pilihan = localStorage.getItem("bahasa"); } catch { }
  if (!/^(\/pro)?\/id(\/|$)/.test(location.pathname) && (pilihan || navigator.language || "").toLowerCase().startsWith("id")) location.replace(Alamat.lain());
  addEventListener("popstate", () => { Alamat.lama(); dispatchEvent(new Event("pindah")); });
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]"); if (!a) return;
    if (a.closest(".bhs")) { try { localStorage.setItem("bahasa", a.hreflang); } catch { } a.href = Alamat.lain(); return; }      // tetap di halaman yang sama
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target || a.hasAttribute("download") || a.origin !== location.origin || a.hash || Alamat.baca(a.pathname) === null) return;
    e.preventDefault(); if (a.pathname !== location.pathname) Alamat.buka(a.pathname);
  });
}
