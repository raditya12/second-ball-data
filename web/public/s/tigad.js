"use strict";
// Kartu miring mengikuti mouse. Tanpa file ini halaman tetap lengkap.
const TigaD = {
  diam: matchMedia("(prefers-reduced-motion: reduce)"),

  // ---- kartu miring mengikuti mouse (bukan di layar sentuh)
  miring(isi) {
    const bisa = matchMedia("(hover:hover) and (pointer:fine)"); let k = null;
    const lepas = () => { if (k) { k.classList.remove("miring"); k.style.removeProperty("--rx"); k.style.removeProperty("--ry"); k = null; } };
    isi.addEventListener("pointermove", e => {
      if (!bisa.matches || TigaD.diam.matches) return lepas(); const m = e.target.closest(".m"); if (m !== k) lepas(); if (!m) return; k = m;
      const r = m.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      m.classList.add("miring"); for (const [n, v] of [["--rx", `${((.5 - y) * 11).toFixed(2)}deg`], ["--ry", `${((x - .5) * 13).toFixed(2)}deg`], ["--mx", `${(x * 100).toFixed(1)}%`], ["--my", `${(y * 100).toFixed(1)}%`]]) m.style.setProperty(n, v);
    }, { passive: true });
    isi.addEventListener("pointerleave", lepas);
  },

};
