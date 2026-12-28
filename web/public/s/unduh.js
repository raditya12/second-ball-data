"use strict";
// Kartu PNG berbahasa Inggris untuk X. Situs tetap berbahasa Indonesia.
// Sengaja tanpa odds, bandar, handicap, dan pick: hanya peluang dan statistik.
const Unduh = {
  L: 1080, TEPI: 60,
  // tema warna; 0 = merek Played 100. tinta = tuan rumah, merah = warna tamu. gelap: logo klub diberi alas putih
  TEMA: [
    ["#f8cdc3", "#fde9e3", "#1b1420", "#5e4249", "#d99f94", "#c1200f"], ["#14213d", "#22345c", "#f7f3e8", "#b3bfd8", "#4a5c8e", "#ffb52e", 1],
    ["#c6ecd8", "#e8f9f0", "#0f2a22", "#3d6054", "#8fc5ac", "#6a2fc9"], ["#a8121d", "#bd323c", "#ffffff", "#ffd3cd", "#d8666c", "#ffc928", 1],
    ["#ffdc5e", "#fff1b8", "#1d1a10", "#61510f", "#d3ae2f", "#1546c0"], ["#23252b", "#363942", "#f4f4f2", "#b6bac4", "#5f6370", "#4fd6e0", 1],
    ["#bfe0fb", "#e6f3fe", "#0e1f3a", "#3c5677", "#8bbbe2", "#b0175a"], ["#0f4a35", "#1b6047", "#fbf4dc", "#bcd9c8", "#43896d", "#ff9d76", 1],
    ["#dccdf7", "#f2ebfd", "#1f1338", "#57467c", "#b39ddd", "#b62a10"], ["#1b3cba", "#3354d0", "#ffffff", "#d3dcff", "#7088ec", "#ffa9c6", 1],
  ].map(([kertas, muda, tinta, redup, garis, merah, gelap]) => ({ kertas, muda, tinta, redup, garis, merah, gelap: !!gelap })),
  LIGA: { G1: "Super League Greece", T1: "Süper Lig", B1: "Belgian Pro League" },

  // peluang -> bilangan bulat yang jumlahnya pas 100 (sisa terbesar dibulatkan ke atas)
  seratus(p) {
    const j = p.reduce((a, b) => a + b, 0), x = p.map(v => v / j * 100), n = x.map(Math.floor);
    x.map((v, i) => [v - n[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - n.reduce((a, b) => a + b, 0)).forEach(([, i]) => n[i]++);
    return n;
  },

  // "What stands out": satu fakta yang paling jauh dari kebiasaan. nilai = simpangan baku dari rata-rata liga
  // (menang 38%, kalah 37%, 3+ gol & kedua tim cetak gol 53%), jadi "2+ goals 80%" yang biasa saja tidak pernah terpilih.
  sorot(home, away, H, A, [a, s, b]) {
    const K = [], z = (k, n, p) => (k - n * p) / Math.sqrt(n * p * (1 - p)), tambah = (nilai, teks) => K.push({ nilai, teks });
    for (const [t, d, p, lawan] of [[home, H, a, b], [away, A, b, a]]) {
      if (p >= 60) tambah((p - 45) / 8, `${t} win this ${p} times in 100`);
      if (!d || d.l10.n < 10) continue;
      const { n, m, k, o25, btts } = d.l10, L = `last ${n} league games`, unggul = p > lawan && p > s;
      const beda = unggul && m <= 2 ? `, yet they win this ${p} times in 100` : !unggul && p < lawan && m >= 6 ? `, yet they win this only ${p} times in 100` : "";
      tambah(Math.abs(z(m, n, .38)) + (beda ? 1 : 0), (m ? `${t} have won ${m <= 2 ? "only " : ""}${m} of their ${L}` : `${t} have not won any of their ${L}`) + beda);
      tambah(Math.abs(z(k, n, .37)), k ? `${t} have lost ${k <= 2 ? "only " : ""}${k} of their ${L}` : `${t} are unbeaten in their ${L}`);
      const c = x => x ? `${x <= 3 ? "Only " : ""}${x}` : "None";
      tambah(Math.abs(z(o25, n, .53)), `${c(o25)} of the ${L} involving ${t} had 3 or more goals`);
      tambah(Math.abs(z(btts, n, .53)), `Both teams scored in ${btts ? (btts <= 3 ? "only " : "") + btts : "none"} of the ${L} involving ${t}`);
    }
    if (Math.abs(a - b) <= 3) tambah(2, `Almost nothing in it: ${home} win ${a} times in 100, ${away} ${b}`);
    const [t, p] = a >= b ? [home, a] : [away, b]; tambah(0, `${t} win this ${p} times in 100`);
    return K.sort((x, y) => y.nilai - x.nilai)[0].teks;
  },

  // semua teks & angka kartu; murni, diuji di test_ui.py
  data(m, H, A, liga) {
    const d = new Date(m.start), f = (o, x = d) => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", ...o }).format(x);
    const tgl = x => f({ weekday: "short", day: "numeric", month: "short" }, x).replace(",", ""), jam = x => f({ hour: "2-digit", minute: "2-digit", hour12: false }, x), P = x => Math.round(x * 100) + "%";
    const nama = s => s.replace(/ and /g, " & "), des = x => x == null ? "–" : x.toFixed(1);
    const ada = !!(H && A && H.l10.n && A.l10.n), n = ada && H.l10.n === A.l10.n ? H.l10.n : 0;
    const cacah = Unduh.seratus(m.p);
    return {
      kapan: `${tgl(d)}, ${jam(d)} UK time`, liga: Unduh.LIGA[m.lg] || liga, home: nama(m.home), away: nama(m.away), seratus: cacah, sorot: Unduh.sorot(nama(m.home), nama(m.away), H, A, cacah),
      gol: [["2 or more goals", P(m.over["1.5"])], ["3 or more goals", P(m.over["2.5"])], ["Both teams score", P(m.btts)]],
      skor: m.skor.slice(0, 3).map(([h, a, p]) => [`${h}–${a}`, h > a ? "home" : a > h ? "away" : "seri", P(p)]),
      form: ada && {
        judul: n ? `Last ${n} league games` : "Recent league games",
        lima: [H, A].map(t => t.l5.map(x => ({ M: "W", S: "D", K: "L" })[x.h])),
        baris: [["Wins", ...[H, A].map(t => n ? String(t.l10.m) : `${t.l10.m} of ${t.l10.n}`)], ["Goals scored per game", des(H.l10.gf), des(A.l10.gf)], ["Goals conceded per game", des(H.l10.ga), des(A.l10.ga)]],
      },
      kaki: `Forecast from market consensus, ${tgl(new Date(m.waktu))}, ${jam(new Date(m.waktu))} UK. Estimates, not guarantees.`,
    };
  },

  async font() {
    const lat = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122", ext = "U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F";
    Unduh._f ??= Promise.all([["KartuJ", "bc", 600], ["KartuJ", "bc", 700], ["KartuT", "b", 500], ["KartuT", "b", 700]].flatMap(([k, a, w]) => [["latin", lat], ["latin-ext", ext]].map(async ([s, u]) => {
      document.fonts.add(await new FontFace(k, `url(/s/font/${a}-${w}-${s}.woff2)`, { weight: String(w), unicodeRange: u }).load());
    }))).catch(x => { Unduh._f = null; throw x; });
    return Unduh._f;
  },
  gambar: src => src ? new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }) : null,

  async kanvas(d, logo, tema = 0) {
    const [, ...lg] = await Promise.all([Unduh.font(), ...logo.map(Unduh.gambar)]);
    const { L, TEPI: T } = Unduh, W = Unduh.TEMA[tema % Unduh.TEMA.length], R = L - T, c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = L; c.height = d.form ? 1350 : 1120;
    const J = "KartuJ", B = "KartuT", tulis = (t, x, y, px, { f = B, w = 500, col = W.tinta, al = "left", maks } = {}) => {
      g.font = `${w} ${px}px ${f}`; if (maks) while (g.measureText(t).width > maks && px > 20) g.font = `${w} ${--px}px ${f}`;
      g.fillStyle = col; g.textAlign = al; g.fillText(t, x, y); return g.measureText(t).width;
    };
    const garis = (y, a = T, b = R, col = W.tinta, t = 3) => { g.fillStyle = col; g.fillRect(a, y, b - a, t); };
    const titik = (x, y, r, siapa) => {
      g.beginPath(); g.arc(x, y, siapa === "seri" ? r - 1.5 : r, 0, 7); g.fillStyle = { home: W.tinta, seri: W.muda, away: W.merah }[siapa]; g.fill();
      if (siapa === "seri") { g.strokeStyle = W.tinta; g.lineWidth = 3; g.stroke(); }
    };
    // "Played" + tanda 100, bentuk sama dengan foto profil akun X (brand_x/profil.png); x = tepi kanan, t = tinggi angka
    const merek = (x, y, t) => {
      const k = t / 220, X = v => x - (700 - v) * k, Y = v => y - (510 - v) * k;
      g.fillStyle = W.tinta; g.beginPath(); [[196, 290], [196, 510], [142, 510], [142, 352], [98, 372], [98, 318], [150, 290]].forEach(([a, b]) => g.lineTo(X(a), Y(b))); g.fill();
      g.beginPath(); g.arc(X(346), Y(400), 83 * k, 0, 7); g.fillStyle = W.muda; g.fill(); g.strokeStyle = W.tinta; g.lineWidth = 54 * k; g.stroke();
      g.beginPath(); g.arc(X(590), Y(400), 110 * k, 0, 7); g.fillStyle = W.merah; g.fill();
      tulis("Played", X(98) - 9, y, t / .7, { f: J, w: 700, al: "right" });
    };
    g.fillStyle = W.kertas; g.fillRect(0, 0, L, c.height);

    // kepala
    tulis(d.kapan, T, 64, 29, { w: 700 }); tulis(d.liga, R, 64, 29, { w: 700, al: "right" }); if (d.nomor) tulis(d.nomor, L / 2, 64, 29, { w: 700, col: W.redup, al: "center" }); garis(82);
    [[d.home, W.tinta, lg[0], 176], [d.away, W.merah, lg[1], 276]].forEach(([n, col, im, y]) => {
      if (im && W.gelap) { g.fillStyle = "#fff"; g.beginPath(); g.arc(R - 46, y - 34, 46, 0, 7); g.fill(); g.drawImage(im, R - 76, y - 64, 60, 60); }
      else if (im) g.drawImage(im, R - 84, y - 76, 84, 84);
      tulis(n, T - 3, y, 104, { f: J, w: 700, col, maks: R - T - 110 });
    });

    // lapangan: 100 titik = 100 kali laga ini dimainkan
    tulis("If this match were played 100 times", T, 336, 33, { w: 700 });
    const y0 = 354, sel = 44, px = T + (R - T - 20 * sel) / 2, py = y0 + 14, tinggi = 5 * sel + 28;
    g.fillStyle = W.muda; g.fillRect(T, y0, R - T, tinggi); g.strokeStyle = W.garis; g.lineWidth = 3; g.strokeRect(T + 1.5, y0 + 1.5, R - T - 3, tinggi - 3);
    g.beginPath(); g.moveTo(L / 2, y0); g.lineTo(L / 2, y0 + tinggi); g.stroke(); g.beginPath(); g.arc(L / 2, y0 + tinggi / 2, 84, 0, 7); g.stroke();
    g.strokeRect(T + 1.5, y0 + 44, 120, tinggi - 88); g.strokeRect(R - 121.5, y0 + 44, 120, tinggi - 88);
    const [a, s, b] = d.seratus;
    for (let i = 0; i < 100; i++) titik(px + (Math.floor(i / 5) + .5) * sel, py + (i % 5 + .5) * sel, 17, i < a ? "home" : i < a + s ? "seri" : "away");
    const y1 = y0 + tinggi;
    [[a, `${d.home} win`, T, "left", W.tinta], [s, s === 1 ? "draw" : "draws", L / 2, "center", W.tinta], [b, `${d.away} win`, R, "right", W.merah]].forEach(([n, t, x, al, col]) => {
      tulis(String(n), x, y1 + 90, 104, { f: J, w: 700, col, al }); tulis(t, x, y1 + 124, 30, { w: 700, col, al, maks: 370 });
    });

    // gol | skor
    const yb = y1 + 142, y2 = yb + 104, tgh = 590;
    // kotak sorotan: warna dibalik, kalimat paling banyak dua baris
    g.fillStyle = W.tinta; g.fillRect(T, yb, R - T, 104); tulis("What", T + 24, yb + 45, 28, { w: 700, col: W.muda }); tulis("stands out", T + 24, yb + 77, 28, { w: 700, col: W.muda });
    const pecah = (px, lebar = R - T - 240) => { g.font = `700 ${px}px ${J}`; const o = [""]; for (const k of d.sorot.split(" ")) { const c = (o.at(-1) + " " + k).trim(); if (g.measureText(c).width <= lebar) o[o.length - 1] = c; else o.push(k); } return o; };
    let ps = 42, br = pecah(ps); while (br.length > 2) br = pecah(--ps);
    if (br.length === 2) for (let l = R - T - 240, c; (c = pecah(ps, l -= 10)).length === 2; ) br = c;      // dua baris sama panjang, tanpa kata yatim
    br.forEach((t, i) => tulis(t, T + 216, yb + (br.length === 1 ? 67 : 46 + i * 41), ps, { f: J, w: 700, col: W.kertas }));
    tulis("Chance of", T, y2 + 42, 27, { w: 700, col: W.redup }); tulis("Likeliest scores", tgh, y2 + 42, 27, { w: 700, col: W.redup });
    d.gol.forEach(([t, p], i) => { const y = y2 + 86 + i * 45; tulis(t, T, y, 32); tulis(p, tgh - 70, y, 42, { f: J, w: 700, al: "right" }); });
    d.skor.forEach(([t, siapa, p], i) => {
      const y = y2 + 86 + i * 45; titik(tgh + 12, y - 12, 11, siapa); tulis(t, tgh + 40, y, 42, { f: J, w: 700 });
      tulis(siapa === "seri" ? "Draw" : d[siapa], tgh + 116, y, 28, { col: W.redup, maks: 240 }); tulis(p, R, y, 42, { f: J, w: 700, al: "right" });
    });

    // performa
    if (d.form) {
      const y3 = y2 + 197; garis(y3); tulis(d.form.judul, L / 2, y3 + 42, 27, { w: 700, col: W.redup, al: "center" });
      tulis(d.home, T, y3 + 42, 29, { w: 700, maks: 300 }); tulis(d.away, R, y3 + 42, 29, { w: 700, col: W.merah, al: "right", maks: 300 });
      const y4 = y3 + 88; tulis("Last five, newest on the right", L / 2, y4, 27, { al: "center" });
      d.form.lima.forEach((l, k) => l.forEach((h, i) => {
        const x = k ? R - (l.length - i) * 46 + 4 : T + i * 46, menang = h === "W", col = k ? W.merah : W.tinta;
        g.fillStyle = menang ? col : W.muda; g.fillRect(x, y4 - 33, 42, 42); tulis(h, x + 21, y4 - 1, 32, { f: J, w: 700, al: "center", col: menang ? (W.gelap ? W.kertas : "#fff") : W.tinta });
      }));
      d.form.baris.forEach(([t, h, w], i) => { const y = y4 + 49 + i * 43; garis(y - 35, T, R, W.garis, 2); tulis(t, L / 2, y, 29, { al: "center" }); tulis(h, T, y, 40, { f: J, w: 700 }); tulis(w, R, y, 40, { f: J, w: 700, al: "right", col: W.merah }); });
    }
    const yk = c.height - 28; tulis(d.kaki, T, yk, 22, { col: W.redup, maks: 725 }); merek(R, yk, 28);
    return c;
  },

  async simpan(d, logo) {
    const c = await Unduh.kanvas(d, logo), b = await new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(Error("Gambar gagal dibuat")), "image/png"));
    const nama = `${d.home}-vs-${d.away}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".png", berkas = new File([b], nama, { type: "image/png" });
    // HP: menu bagikan, supaya bisa langsung "Simpan gambar" atau kirim ke X
    if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [berkas] })) {
      try { await navigator.share({ files: [berkas] }); return; } catch (x) { if (x.name === "AbortError") return; }
    }
    const l = document.createElement("a"); l.href = URL.createObjectURL(b); l.download = nama; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 60000);
  },
};
if (typeof module !== "undefined") module.exports = Unduh;
