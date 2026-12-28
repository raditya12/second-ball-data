"use strict";
// Bola yang bisa dimainkan di halaman Simulasi. Bagian atas = gerak bola (murni, diuji di test_ui.py), bagian bawah = kendali pengguna.
// Lapangan: x = panjang (tuan rumah di kiri, menyerang ke gawang kanan), z = lebar, y = tinggi. Bola & gawang sengaja diperbesar.
const Bola = {
  R: 1.75, G: 60, GX: 52.5, GZ: 9, GY: 7, GD: 6,
  baru: (y = 0) => ({ p: [0, Bola.R + y, 0], v: [0, 0, 0], m: [1, 0, 0, 0, 1, 0, 0, 0, 1], masuk: "", skrip: false, diam: 0, oleh: "" }),

  // maju dt detik. Hasil: "home" / "away" saat bola baru melewati garis gawang (tim yang mencetak), selain itu ""
  langkah(b, dt) { let r = ""; const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) r = Bola.kecil(b, dt / n) || r; return r; },
  kecil(b, h) {
    const { R, G, GX, GZ, GY, GD } = Bola, { p, v } = b, x0 = p[0]; let gol = "";
    if (!b.skrip) { const s = Math.exp(-(b.masuk ? 1.6 : .22) * h); v[0] *= s; v[2] *= s; }
    const rebah = p[1] <= R + 1e-3 && Math.abs(v[1]) < 1e-6; if (!rebah) v[1] -= G * h;
    for (let i = 0; i < 3; i++) p[i] += v[i] * h;
    if (p[1] < R) { p[1] = R; if (v[1] < 0) { v[1] = v[1] < -5 ? -v[1] * .58 : 0; v[0] *= .97; v[2] *= .97; } }
    if (rebah) { const c = Math.hypot(v[0], v[2]), t = c ? Math.max(0, c - 10 * h) / c : 0; v[0] *= t; v[2] *= t; }
    const a = Math.sign(p[0]) || 1, X = Math.abs(p[0]);
    if (!b.masuk && Math.abs(x0) < GX && X >= GX && Math.abs(p[2]) < GZ && p[1] < GY) { b.masuk = gol = a > 0 ? "home" : "away"; b.skrip = false; }
    if (b.masuk) {                                                    // di dalam jaring
      if (X > GX + GD - R + 1.4) { p[0] = a * (GX + GD - R + 1.4); v[0] *= -.1; v[1] *= .5; v[2] *= .4; } else if (X < GX + .4) { p[0] = a * (GX + .4); v[0] = 0; }
      if (Math.abs(p[2]) > GZ - R) { p[2] = Math.sign(p[2]) * (GZ - R); v[2] *= -.2; } if (p[1] > GY - R) { p[1] = GY - R; v[1] = -Math.abs(v[1]) * .2; }
    } else if (!b.skrip) {
      for (const c of [[a * GX, Math.min(GY, p[1]), GZ], [a * GX, Math.min(GY, p[1]), -GZ], [a * GX, GY, Math.max(-GZ, Math.min(GZ, p[2]))]]) {     // tiang & mistar
        const d = p.map((q, i) => q - c[i]), l = Math.hypot(...d), t = R + .25; if (l >= t || !l) continue;
        const n = d.map(q => q / l), s = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; for (let i = 0; i < 3; i++) { p[i] = c[i] + n[i] * t; if (s < 0) v[i] -= 1.6 * s * n[i]; } p[1] = Math.max(R, p[1]);
      }
      if (Math.abs(p[0]) > GX + R && Math.abs(p[2]) < GZ + R && p[1] < GY + R) { if (p[1] > GY) { p[1] = GY + R; v[1] = Math.abs(v[1]) * .3; } else { p[2] = (Math.sign(p[2]) || 1) * (GZ + R); v[2] *= -.3; } }    // jaring dari luar
      for (const [i, m] of [[0, 58], [2, 40]]) if (Math.abs(p[i]) > m) { p[i] = Math.sign(p[i]) * m; v[i] *= -.45; }
    }
    const w = Math.hypot(v[0], v[2]) / R; if (w > .01) Bola.putar(b.m, [v[2] / R / w, 0, -v[0] / R / w], w * h);
    b.diam = rebah && w < .3 ? b.diam + h : 0; return gol;
  },
  putar(m, [x, y, z], a) {
    const c = Math.cos(a), s = Math.sin(a), t = 1 - c, r = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c], o = m.slice();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[i * 3 + j] = r[i * 3] * o[j] + r[i * 3 + 1] * o[3 + j] + r[i * 3 + 2] * o[6 + j];
  },
  // arah [x, z] sedikit dibantu bila memang mengarah ke gawang; s = kekuatan 0..1 (terlalu kuat = melambung)
  tendang(b, [dx, dz], s) {
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (Math.abs(dx) > .15) { const t = (Math.sign(dx) * Bola.GX - b.p[0]) / dx, z = b.p[2] + dz * t; if (t > 0 && Math.abs(z) < 17) { const y = z + (Math.max(-5.5, Math.min(5.5, z)) - z) * .75; dz = (y - b.p[2]) / t; const q = Math.hypot(dx, dz); dx /= q; dz /= q; } }
    const c = 24 + 54 * s; b.v = [dx * c, 6 + 22 * s, dz * c]; b.skrip = false; b.diam = 0;
  },
  // tembakan simulasi: pasti masuk tepat T detik lagi
  tembak(b, sisi, T, acak = Math.random) {
    const a = sisi === "home" ? 1 : -1; if (b.masuk || Math.abs(b.p[0]) > Bola.GX - 3) b.p = [a * 16, Bola.R, acak() * 16 - 8];
    const t = [a * (Bola.GX + .3), 2.2 + acak() * 2.6, acak() * 11 - 5.5]; b.masuk = ""; b.skrip = true; b.oleh = "sim"; b.diam = 0;
    b.v = t.map((x, i) => (x - b.p[i]) / T); b.v[1] += Bola.G * T / 2;
  },
  oper(b, acak = Math.random) {
    const t = [acak() * 68 - 34, acak() * 46 - 23], T = .55 + acak() * .5; b.v = [(t[0] - b.p[0]) / T * .8, Bola.G * T / 2 * (.15 + acak() * .7), (t[1] - b.p[2]) / T * .8]; b.oleh = "oper"; b.diam = 0;
  },

  // ---------------------------------------------------------------- kendali
  KAMERA: [[0, 0, 1], [1.5, .07, 1], [0, .85, 3.2]],                   // putar, naik, jarak: samping, belakang bola, udara
  // hero = bagian halaman yang bisa digeser; el = { bola, arah }; saat = { gol(sisi, oleh), tendang() }
  pasang(hero, el, saat) {
    const J = { b: Bola.baru(), putar: 0, naik: 0, jarak: 1, tuju: [0, 0, 1], oto: 0, kam: [0, 0, 0], kanan: [1, 0], depan: [0, -1], pusat: null, jalan: false, jeda: 0, sejak: 0, el, hero, saat };
    J.kamera = i => { const k = Bola.KAMERA[i], n = Math.round((J.tuju[0] - k[0]) / (2 * Math.PI)) * 2 * Math.PI; J.tuju = [k[0] + n, k[1], k[2]]; Bola.diamkan(); };
    J.tembak = (s, T) => { J.jeda = 0; Bola.tembak(J.b, s, T); };
    J.ulang = () => { J.b = Bola.baru(); J.jeda = 0; };
    const kena = (d, s) => { if (J.b.masuk || J.b.skrip) return; if (d) { Bola.tendang(J.b, d, s); J.b.oleh = "kamu"; J.sejak = 0; saat.tendang(); } else { J.b.v[1] = 27; J.b.oleh = J.b.oleh === "kamu" ? "" : J.b.oleh; J.sejak = 0; } };
    const bidik = e => { const [x, y] = J.pusat || [0, 0], dx = e.clientX - x, dy = e.clientY - y, l = Math.hypot(dx, dy); return { dx, dy, l, s: Math.min(1, l / Math.max(130, Math.min(innerWidth * .4, innerHeight * .34))) }; };
    let g = null;                                                     // gerakan yang sedang berlangsung
    hero.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button || g) return; const bola = e.target.closest("button") === el.bola; if (!bola && e.target.closest("button,a,.papan")) return;
      g = { bola, id: e.pointerId, x: e.clientX, y: e.clientY, aktif: bola }; if (bola) { el.bola.setPointerCapture(e.pointerId); e.preventDefault(); el.bola.focus({ preventScroll: true }); }
    });
    hero.addEventListener("pointermove", e => {
      if (!g || e.pointerId !== g.id) return;
      if (g.bola) { const q = bidik(e), t = q.l > 26; el.arah.hidden = !t; if (t) { const [x, y] = J.pusat, r = hero.getBoundingClientRect(); el.arah.style.cssText = `left:${x - r.left}px;top:${y - r.top}px;width:${q.l}px;transform:rotate(${Math.atan2(q.dy, q.dx)}rad);--k:${q.s}`; } return; }
      if (!g.aktif) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return; g.aktif = true; hero.setPointerCapture(e.pointerId); hero.classList.add("putar"); g.x = e.clientX; g.y = e.clientY; }
      J.tuju[0] -= (e.clientX - g.x) * 3.6 / Math.max(500, innerWidth * .8); if (e.pointerType === "mouse") J.tuju[1] = Math.max(-.04, Math.min(1.25, J.tuju[1] + (e.clientY - g.y) * .0032)); g.x = e.clientX; g.y = e.clientY; Bola.diamkan();
    });
    const lepas = e => {
      if (!g || e.pointerId !== g.id) return; const l = g; g = null; hero.classList.remove("putar"); el.arah.hidden = true; if (!l.bola || e.type === "pointercancel") return;
      const q = bidik(e); if (q.l <= 26) return kena(null); const [a, d] = [J.kanan, J.depan]; kena([a[0] * q.dx - d[0] * q.dy, a[1] * q.dx - d[1] * q.dy], q.s);
    };
    hero.addEventListener("pointerup", lepas); hero.addEventListener("pointercancel", lepas);
    el.bola.addEventListener("click", e => { if (!e.detail) kena(null); });                                   // Enter / spasi
    el.bola.addEventListener("keydown", e => { const a = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (a) { e.preventDefault(); kena([a, (Math.random() - .5) * .16], .62 + Math.random() * .3); } });
    return Stadion.main = J;
  },
  diamkan() { if (!Stadion.raf && Stadion.gl && Stadion.main) Stadion.gambar(0); },                          // mode gambar diam: kamera tetap bisa diputar

  // dipanggil Stadion.gambar tiap gambar
  detik(J, dt) {
    const l = (a, b, k) => a + (b - a) * (dt ? 1 - Math.exp(-dt * k) : 1), b = J.b;
    J.putar = l(J.putar, J.tuju[0], 9); J.naik = l(J.naik, J.tuju[1], 9); J.jarak = l(J.jarak, J.tuju[2], 5); if (!dt) return;
    const gol = Bola.langkah(b, dt); J.sejak += dt;
    if (gol) { Stadion.sorak[gol === "home" ? 0 : 1] = 1; J.saat.gol(gol, b.oleh); J.jeda = 1.7; }
    if (J.jeda > 0 && (J.jeda -= dt) <= 0) { const m = b.m; J.b = Bola.baru(13); J.b.m = m; }
    else if (J.jalan && !b.masuk && !b.skrip && (b.oleh === "kamu" ? b.diam > .5 || J.sejak > 4 : b.diam > .05 || J.sejak > .95)) { Bola.oper(b); J.sejak = 0; }
    else if (!J.jalan && b.diam > 1 && (Math.abs(b.p[0]) > Bola.GX || Math.abs(b.p[2]) > 34)) { J.b = Bola.baru(13); }       // keluar lapangan: kembali ke tengah
    const q = J.b.p, serang = J.jalan && b.oleh === "oper" ? 0 : Math.max(-1, Math.min(1, (Math.abs(J.b.p[0]) - 6) / 26)) * Math.sign(J.b.p[0]);
    const samping = Math.max(0, Math.cos(J.putar)) * Math.max(0, 1 - J.naik * 1.6); J.oto = l(J.oto, serang * .95 * samping * (Math.abs(q[0]) > 6 ? 1 : 0), 2.6);
    J.kam = [l(J.kam[0], q[0], 12), l(J.kam[1], (q[1] - Bola.R) * .45, 5), l(J.kam[2], q[2], 12)];
  },
  // tempelkan tombol pada bola: V = matriks kamera, G = geseran layar
  letak(J, V, G, F, dt) {
    const p = J.b.p, c = i => V[i] * p[0] + V[4 + i] * p[1] + V[8 + i] * p[2] + V[12 + i], w = c(3), W = innerWidth, H = innerHeight, r = J.hero.getBoundingClientRect(), e = J.el.bola;
    const x = ((c(0) / w + G[0]) + 1) / 2 * W, y = (1 - (c(1) / w + G[1])) / 2 * H, d = Math.max(64, Bola.R * F / w * H * 1.15), ada = dt > 0 && w > 0 && x > 0 && x < W && y > r.top && y < r.bottom && !J.b.masuk;
    J.pusat = [x, y]; e.style.visibility = ada ? "visible" : "hidden"; if (ada) { e.style.width = e.style.height = `${d}px`; e.style.transform = `translate(${x - r.left - d / 2}px,${y - r.top - d / 2}px)`; }
  },
};
if (typeof module !== "undefined") module.exports = Bola;
