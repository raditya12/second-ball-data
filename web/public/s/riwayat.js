"use strict";
// Penilaian prediksi. Aturan menang/kalah sama dengan engine.settle (dibandingkan di test_ui.py).
const Riwayat = {
  // 1 menang, .5 menang setengah, 0 uang kembali, -.5 kalah setengah, -1 kalah
  nilai(q, h, a) {
    if ("1X2".includes(q.mk)) return (q.mk === "1" ? h > a : q.mk === "2" ? a > h : h === a) ? 1 : -1;
    const v = { home: h - a + q.garis, away: a - h - q.garis, over: h + a - q.garis, under: q.garis - h - a }[q.mk];
    return Number.isInteger(q.garis * 2) ? Math.sign(v) : (Math.sign(v - .25) + Math.sign(v + .25)) / 2;
  },
  // pencarian bebas: semua kata harus ada di nama tim / liga; aksen, tanda baca, dan "vs" diabaikan
  rata(s) { return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); },
  // f = { cari, lg, hari, status, hasil }; hasil = "kuat+" (menang) / "kuat-" (kalah), hanya laga selesai
  saring(L, f, liga = {}, kini = Date.now()) {
    const kata = Riwayat.rata(f.cari || "").split(" ").filter(k => k && k !== "vs" && k !== "v");
    return L.filter(m => {
      if (f.lg && m.lg !== f.lg || f.hari !== "0" && kini - new Date(m.start) >= f.hari * 864e5 || f.status && m.st !== f.status) return false;
      if (kata.length) { const t = Riwayat.rata(`${m.home} ${m.away} ${liga[m.lg] || ""}`); if (!kata.every(k => t.includes(k))) return false; }
      if (!f.hasil) return true;
      const q = m.pick[f.hasil.slice(0, -1)]; if (!q || !m.skor || m.st !== "selesai") return false;
      const x = Riwayat.nilai(q, ...m.skor); return f.hasil.endsWith("+") ? x > 0 : x < 0;
    });
  },
  // tebakan pemenang dari odds vs dari statistik saja, di laga yang sama
  banding(L) {
    const r = { n: 0, odds: 0, stat: 0, beda: 0, bedaOdds: 0, bedaStat: 0 }, top = p => p.indexOf(Math.max(...p));
    for (const m of L) {
      if (!m.stat || !m.skor) continue; const y = m.skor[0] > m.skor[1] ? 0 : m.skor[0] === m.skor[1] ? 1 : 2, o = top(m.p), s = top(m.stat);
      r.n++; r.odds += o === y; r.stat += s === y; if (o !== s) { r.beda++; r.bedaOdds += o === y; r.bedaStat += s === y; }
    }
    return r;
  },
  rekap(L, jenis) {                  // L = laga selesai dengan skor
    const r = { n: 0, menang: 0, kembali: 0, kalah: 0, p: 0, pl: 0 };
    for (const m of L) {
      const q = m.pick[jenis]; if (!q) continue; const x = Riwayat.nilai(q, ...m.skor);
      r.n++; r.p += q.p; r.pl += x > 0 ? x * (q.rata - 1) : x; r[x > 0 ? "menang" : x < 0 ? "kalah" : "kembali"]++;
    }
    return r;
  },
};
if (typeof module !== "undefined") module.exports = Riwayat;
