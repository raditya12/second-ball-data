"use strict";
// Animasi & warna klub. Hanya hiasan: tanpa file ini (atau bila perangkat minta "kurangi gerakan") isi halaman tetap lengkap.
const Gerak = {
  diam: matchMedia("(prefers-reduced-motion: reduce)"), W: new Map(), tabLama: {},

  // ---- warna klub, dibaca dari logonya
  hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255; const x = Math.max(r, g, b), n = Math.min(r, g, b), d = x - n, l = (x + n) / 2;
    return [!d ? 0 : 60 * (x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4), d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
  },
  // piksel RGBA -> sampai 2 warna dominan [h, s, l]; logo hitam-putih -> []
  dominan(px) {
    const K = Array.from({ length: 18 }, () => [0, 0, 0, 0, 0]); let isi = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 200) continue; isi++;
      const [h, s, l] = Gerak.hsl(px[i], px[i + 1], px[i + 2]); if (s < .35 || l < .12 || l > .8) continue;
      const k = K[Math.floor(h / 20) % 18], r = h * Math.PI / 180; k[0] += s; k[1] += Math.cos(r) * s; k[2] += Math.sin(r) * s; k[3] += s * s; k[4] += l * s;
    }
    return K.filter(k => k[0] > isi * .06).sort((a, b) => b[0] - a[0]).slice(0, 2).map(k => [(Math.atan2(k[2], k[1]) * 180 / Math.PI + 360) % 360, k[3] / k[0], k[4] / k[0]]);
  },
  // dua warna yang selalu bisa dibedakan di bar
  pasangan(H, A) {
    const beda = (x, y) => { const d = Math.abs(x[0] - y[0]); return Math.min(d, 360 - d) > 32; }, abu = [224, .16, .34];
    const h = H[0] || abu; let a = A[0] || (H[0] ? abu : [224, .14, .62]), terang = !H[0] && !A[0];
    if (H[0] && A[0] && !beda(h, a)) { const c = A.find(x => beda(h, x)); if (c) a = c; else terang = true; }
    const w = ([x, s, l], t) => `hsl(${Math.round(x)} ${Math.round(Math.min(s, .85) * 100)}% ${Math.round(t ? 66 : Math.max(.3, Math.min(l, x > 40 && x < 75 ? .46 : .44)) * 100)}%)`;
    return [w(h), w(a, terang)];
  },
  baca(id) {
    if (!id) return Promise.resolve([]);
    if (!Gerak.W.has(id)) Gerak.W.set(id, new Promise(ok => {
      const g = new Image(); g.onerror = () => ok([]);
      g.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(g, 0, 0, 32, 32); ok(Gerak.dominan(x.getImageData(0, 0, 32, 32).data)); } catch { ok([]); } };
      g.src = `/s/logo/${id}.png`;
    }));
    return Gerak.W.get(id);
  },
  warnai(akar) {
    for (const e of akar.querySelectorAll("[data-h]:not([data-jadi])")) {
      e.dataset.jadi = ""; Promise.all([Gerak.baca(e.dataset.h), Gerak.baca(e.dataset.a)]).then(([h, a]) => { const [x, y] = Gerak.pasangan(h, a); e.style.setProperty("--h", x); e.style.setProperty("--a", y); });
    }
  },

  // ---- gerak
  hitung(e, dari = 0, ms = 750) {
    const n = e.firstChild, akhir = n?.nodeValue, m = akhir?.match(/-?\d+(\.\d+)?/); if (!m || Gerak.diam.matches) return;
    const ke = +m[0], d = (m[1] || ".").length - 1, t0 = performance.now(); if (ke === dari) return;
    const f = t => { const x = Math.min(1, (t - t0) / ms), y = 1 - (1 - x) ** 4; n.nodeValue = x < 1 ? akhir.replace(m[0], (dari + (ke - dari) * y).toFixed(d)) : akhir; if (x < 1 && e.isConnected) requestAnimationFrame(f); };
    n.nodeValue = akhir.replace(m[0], dari.toFixed(d)); requestAnimationFrame(f);
  },
  JENIS: [
    [".m,.panel,.kuat,.kosong", [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], 460, 40],
    [".pb,.jl u,.yakin u", [{ clipPath: "inset(0 100% 0 0 round 9px)" }, { clipPath: "inset(0 0 0 0 round 9px)" }], 900, 45],
    [".pita i", [{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "none" }], 320, 22],
    ["svg.kal circle", [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }], 520, 40],
    [".balok", [{ height: 0 }, {}], 900, 80],
  ],
  mata: new IntersectionObserver(E => {
    const urut = {};
    for (const x of E) {
      if (!x.isIntersecting) continue; const e = x.target; Gerak.mata.unobserve(e); if (e.matches(".hit")) { Gerak.hitung(e); continue; }
      const i = Gerak.JENIS.findIndex(j => e.matches(j[0])), j = Gerak.JENIS[i]; urut[i] = (urut[i] ?? -1) + 1;
      e.animate(j[1], { duration: j[2], delay: Math.min(urut[i], i === 2 ? 60 : 9) * j[3], easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
    }
  }),
  // dipanggil sekali tiap ganti halaman, bukan tiap gambar ulang
  masuk(akar) {
    Gerak.mata.disconnect(); if (Gerak.diam.matches) return;
    akar.querySelectorAll([...Gerak.JENIS.map(j => j[0]), ".hit"].join()).forEach(e => Gerak.mata.observe(e));
  },
  // garis pindai + langkah model, sekali per kunjungan. Angkanya sudah ada sejak awal, ini hanya cara menampilkannya.
  langkah(hero, tombol) {
    let sudah; try { sudah = sessionStorage.getItem("langkah"); sessionStorage.setItem("langkah", "1"); } catch { }
    if (!hero || sudah || Gerak.diam.matches) { tombol?.remove(); return; }
    const A = [], ms = 420, mulai = 900, gerak = (e, k, o) => { const a = e.animate(k, { fill: "backwards", easing: "cubic-bezier(.16,1,.3,1)", ...o }); A.push(a); return a; };
    hero.querySelectorAll(".langkah li").forEach((e, i) => { gerak(e, [{ opacity: .25 }, { opacity: 1 }], { delay: mulai + i * ms, duration: 260 }); gerak(e.lastElementChild, [{ opacity: 0, transform: "translateX(14px)" }, { opacity: 1, transform: "none" }], { delay: mulai + i * ms + 120, duration: 420 }); });
    gerak(hero.querySelector(".akhir"), [{ opacity: 0, transform: "translateY(16px) scale(.94)" }, { opacity: 1, transform: "none" }], { delay: mulai + 4 * ms + 60, duration: 620 }).finished.catch(() => { }).then(() => { tombol.remove(); });
    gerak(hero.querySelector("h1"), [{ filter: "blur(14px)", opacity: .3 }, { filter: "blur(0)", opacity: 1 }], { delay: 250, duration: 1100 });
    gerak(hero.querySelector(".pindai"), [{ top: "0%", opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .92 }, { top: "100%", opacity: 0 }], { delay: 200, duration: mulai + 4 * ms - 200, easing: "cubic-bezier(.4,0,.4,1)" });
    tombol.onclick = () => A.forEach(a => a.finish());
  },
  // penanda tab bergeser dari pilihan lama ke yang baru
  tab(akar) {
    for (const t of akar.querySelectorAll(".tab,.atas")) {
      const e = t.querySelector('[aria-pressed="true"],[aria-current],.aktif'), k = t.getAttribute("aria-label") || t.className; if (!e) continue;
      const kini = [e.offsetLeft, e.offsetWidth], lama = Gerak.tabLama[k]; Gerak.tabLama[k] = kini;
      if (lama && lama[0] !== kini[0] && !Gerak.diam.matches) e.animate([{ transform: `translateX(${lama[0] - kini[0]}px) scaleX(${lama[1] / kini[1]})` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.16,1,.3,1)", pseudoElement: "::before" });
    }
  },
  sisa(ms) {
    const en = globalThis.document?.documentElement?.lang === "en"; if (ms <= 0) return en ? "Kicked off" : "Sudah mulai"; const s = Math.floor(ms / 1000), h = Math.floor(s / 86400), j = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, d = x => String(x).padStart(2, "0");
    return h ? en ? `${h}d ${j}h` : `${h} hari ${j} jam` : `${d(j)}:${d(m)}:${d(s % 60)}`;
  },
  detak() { for (const e of document.querySelectorAll("[data-mundur]")) { const t = Gerak.sisa(new Date(e.dataset.mundur) - Date.now()); if (e.textContent !== t) e.textContent = t; } },
  pasang(isi) {
    const f = () => { Gerak.warnai(isi); Gerak.tab(document); Gerak.detak(); };
    TigaD.miring(isi);
    new MutationObserver(f).observe(isi, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-pressed"] }); setInterval(Gerak.detak, 1000); f();
  },
  // ganti halaman; kartu yang ditekan terbang dan membesar jadi halaman laga (logonya ikut), dan sebaliknya
  // hanya kartu besar (.panel) yang terbang; tautan kecil akan tertarik jadi tulisan raksasa
  pindah(gambar, id) {
    if (!document.startViewTransition || Gerak.diam.matches || document.hidden) return gambar();
    const akar = document.documentElement, nama = v => { const k = id ? document.querySelector(`#isi a.panel.m[data-m="${CSS.escape(id)}"]`) : null; if (k) { k.style.viewTransitionName = v ? "kartu" : ""; if (v) akar.classList.add("terbang"); } k?.querySelectorAll("[data-l]").forEach(e => { e.style.viewTransitionName = v ? `logo-${e.dataset.l}` : ""; }); };
    nama(true); const t = document.startViewTransition(() => { gambar(); nama(true); });
    t.ready.catch(() => { }); t.finished.catch(() => { }).then(() => { nama(false); akar.classList.remove("terbang"); });
  },
};
if (typeof module !== "undefined") module.exports = Gerak;
