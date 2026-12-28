"use strict";
// Hitungan untuk Pencari dan Simulasi. Peluang tetap dari Python (kartu.py); di sini hanya menghitung riwayat dan mengundi skor.
const Alat = {
  RHO: -.05,                                                         // sama dengan predict_v5.RHO (diuji di test_ui.py)
  tim: q => ["1", "home"].includes(q.mk) ? "home" : ["2", "away"].includes(q.mk) ? "away" : "",        // pilihan ini milik tim mana; "" = kedua tim
  // selisih terhadap garis dari sudut pandang tim pilihan. >0 kena, <0 meleset, 0 uang kembali
  selisih(q, gf, ga) {
    if (q.mk === "over") return gf + ga - q.garis; if (q.mk === "under") return q.garis - gf - ga;
    if (q.mk === "btts") return gf > 0 && ga > 0 ? 1 : -1;
    if (q.mk === "X") return gf === ga ? 1 : -1; if (q.mk === "1" || q.mk === "2") return gf > ga ? 1 : -1;
    return gf - ga + (q.mk === "home" ? q.garis : -q.garis);
  },
  hitung(q, G) { let x = 0, n = 0; for (const [a, b] of G || []) { const d = Alat.selisih(q, a, b); if (!d) continue; n++; if (d > 0) x++; } return { x, n, r: n ? x / n : null }; },
  // riwayat satu pilihan. Handicap/pemenang: tim itu saja. Jumlah gol/seri: laga kedua tim digabung
  riwayat(q, h, a, h2h = []) {
    const t = Alat.tim(q), P = t ? [t === "home" ? h : a] : [h, a], g = k => P.flatMap(x => x?.[k] || []);
    return { l10: Alat.hitung(q, g("g10")), mus: Alat.hitung(q, g("gm")), h2h: Alat.hitung(q, h2h.map(x => t === "away" ? [x[2], x[1]] : [x[1], x[2]])), batang: g("g10").map(([x, y]) => [t ? x - y : x + y, Alat.selisih(q, x, y)]) };
  },
  nilai: p => p >= .6 ? "A" : p >= .55 ? "B" : p >= .5 ? "C" : "D",

  // ---- simulasi: tabel peluang skor yang sama dengan model, lalu diundi
  tabel(lh, la, n = 13) {
    const P = l => { const r = [Math.exp(-l)]; for (let k = 1; k < n; k++) r.push(r[k - 1] * l / k); return r; }, h = P(lh), a = P(la), R = Alat.RHO, T = []; let j = 0;
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { let p = h[x] * a[y]; if (!x && !y) p *= 1 - lh * la * R; else if (!x && y === 1) p *= 1 + lh * R; else if (x === 1 && !y) p *= 1 + la * R; else if (x === 1 && y === 1) p *= 1 - R; j += p; T.push([x, y, p]); }
    return T.map(([x, y, p]) => [x, y, p / j]);
  },
  undi(T, acak = Math.random) { let r = acak(); for (const [x, y, p] of T) if ((r -= p) < 0) return [x, y]; return [0, 0]; },
  gol: ([h, a], acak = Math.random) => [...Array(h).fill("home"), ...Array(a).fill("away")].map(s => ({ s, menit: 1 + Math.floor(acak() * 90) })).sort((x, y) => x.menit - y.menit),
  banyak(T, N, acak = Math.random) {
    const skor = {}, p = [0, 0, 0], total = Array(7).fill(0);
    for (let i = 0; i < N; i++) { const [h, a] = Alat.undi(T, acak); skor[`${h}-${a}`] = (skor[`${h}-${a}`] || 0) + 1; p[h > a ? 0 : h === a ? 1 : 2]++; total[Math.min(h + a, 6)]++; }
    return { N, p: p.map(x => x / N), total: total.map(x => x / N), skor: Object.entries(skor).sort((a, b) => b[1] - a[1]).map(([k, x]) => [k, x / N]) };
  },
};
if (typeof module !== "undefined") module.exports = Alat;
