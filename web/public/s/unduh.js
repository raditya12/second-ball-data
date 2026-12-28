"use strict";
// Kartu PNG berbahasa Inggris untuk X. Situs tetap berbahasa Indonesia.
// Sengaja tanpa odds, bandar, handicap, dan pick: hanya peluang dan statistik.
const Unduh = {
  L: 1080, TEPI: 60,
  // warna sama dengan gaya.css situs; warna tim dibaca dari logo klub (gerak.js), seperti di halaman laga
  W: { malam: "#070b1c", kartu: "#111832", tinta: "#eef2ff", redup: "#9aa6c9", garis: "#253054", seri: "#8b98c4", hijau: "#4fdc9f", form: { W: ["#2b5de0", "#ffffff"], D: ["#1d2747", "#8fb2ff"], L: ["#54202f", "#ffc2c8"] } },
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

  // [r, g, b] warna klub, dicampur putih sampai terbaca di atas kotak gelap
  terang(css) {
    const g = document.createElement("canvas").getContext("2d"); g.fillStyle = css; g.fillRect(0, 0, 1, 1); let c = [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v * .74 + 255 * .26);
    const L = x => { const [r, h, b] = x.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * h + .0722 * b; }, dasar = L([17, 24, 50]) + .05;
    while ((L(c) + .05) / dasar < 4.6) c = c.map(v => v + (255 - v) * .06);
    return c.map(Math.round);
  },

  // warna tuan rumah & tamu; terlalu mirip (mis. dua klub biru) = tamu jadi putih
  warna(h, a) { const [x, y] = Gerak.pasangan(h, a).map(Unduh.terang); return [x, Math.hypot(...x.map((v, i) => v - y[i])) < 80 ? [238, 242, 255] : y]; },

  // alat gambar bersama: tulisan yang mengecil sendiri, kotak membulat, dan nama situs
  kuas(g, ikon) {
    const { W } = Unduh;
    const J = "KartuJ", B = "KartuT", tulis = (t, x, y, px, { f = B, w = 500, col = W.tinta, al = "left", maks } = {}) => {
      g.font = `${w} ${px}px ${f}`; if (maks) while (g.measureText(t).width > maks && px > 18) g.font = `${w} ${--px}px ${f}`;
      g.fillStyle = col; g.textAlign = al; g.fillText(t, x, y); return g.measureText(t).width;
    };
    const kotak = (x, y, w, h, col = W.kartu, r = 22) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    // logo dan nama situs; x = tepi kanan, y = garis dasar tulisan
    const merek = (x, y) => {
      const wD = tulis("Data", x, y, 40, { f: J, w: 700, col: W.hijau, al: "right" }), wS = tulis("Second Ball", x - wD - 9, y, 40, { f: J, w: 700, al: "right" }), k = x - wD - wS - 65;
      if (ikon) { g.save(); g.beginPath(); g.roundRect(k, y - 37, 46, 46, 11); g.clip(); g.drawImage(ikon, k, y - 37, 46, 46); g.restore(); }
    };
    return { tulis, kotak, merek };
  },

  async kanvas(d, logo) {
    const id = l => /logo\/(.+)\.png$/.exec(l || "")?.[1], [, ikon, wH, wA, ...lg] = await Promise.all([Unduh.font(), Unduh.gambar("/s/ikon-180.png"), ...logo.map(l => Gerak.baca(id(l))), ...logo.map(Unduh.gambar)]);
    const { L, TEPI: T, W } = Unduh, R = L - T, TG = L / 2, c = document.createElement("canvas"), g = c.getContext("2d"), [H, A] = Unduh.warna(wH, wA), rgb = (x, a = 1) => `rgba(${x.join(",")},${a})`, wr = { home: rgb(H), away: rgb(A) };
    c.width = L; c.height = d.form ? 1350 : 1120;
    const J = "KartuJ", { tulis, kotak, merek } = Unduh.kuas(g, ikon);
    const titik = (x, y, r, siapa) => { g.beginPath(); g.arc(x, y, siapa === "seri" ? r - 1.5 : r, 0, 7); if (siapa === "seri") { g.strokeStyle = W.seri; g.lineWidth = 3; g.stroke(); } else { g.fillStyle = wr[siapa]; g.fill(); } };
    // latar: malam, dengan cahaya warna kedua tim dari kiri dan kanan atas
    g.fillStyle = W.malam; g.fillRect(0, 0, L, c.height);
    [[0, H], [L, A]].forEach(([x, k]) => { const r = g.createRadialGradient(x, 0, 0, x, 0, 760); r.addColorStop(0, rgb(k, .42)); r.addColorStop(1, rgb(k, 0)); g.fillStyle = r; g.fillRect(0, 0, L, 760); });

    // kepala
    tulis(d.kapan, T, 62, 27, { w: 700 }); tulis(d.liga, R, 62, 27, { w: 700, al: "right" }); if (d.nomor) tulis(d.nomor, TG, 62, 27, { w: 700, col: "#c9d3f0", al: "center" });
    [[d.home, lg[0], "home", 134], [d.away, lg[1], "away", 238]].forEach(([n, im, s, y]) => {
      g.beginPath(); g.arc(T + 44, y, 44, 0, 7); g.fillStyle = im ? "#fff" : wr[s]; g.fill(); if (im) g.drawImage(im, T + 15, y - 29, 58, 58);
      tulis(n, T + 108, y + 32, 92, { f: J, w: 700, maks: R - T - 108 });
    });

    // lapangan: 100 titik = 100 kali laga ini dimainkan
    tulis("If this match were played 100 times", T, 328, 31, { w: 700 });
    const y0 = 346, sel = 44, px = T + (R - T - 20 * sel) / 2, tinggi = 5 * sel + 28, py = y0 + 14;
    kotak(T, y0, R - T, tinggi); g.save(); g.beginPath(); g.roundRect(T, y0, R - T, tinggi, 22); g.clip(); g.strokeStyle = "#2c3966"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(TG, y0); g.lineTo(TG, y0 + tinggi); g.stroke(); g.beginPath(); g.arc(TG, y0 + tinggi / 2, 84, 0, 7); g.stroke(); g.strokeRect(T - 3, y0 + 44, 122, tinggi - 88); g.strokeRect(R - 119, y0 + 44, 122, tinggi - 88); g.restore();
    const [a, s, b] = d.seratus;
    for (let i = 0; i < 100; i++) titik(px + (Math.floor(i / 5) + .5) * sel, py + (i % 5 + .5) * sel, 17, i < a ? "home" : i < a + s ? "seri" : "away");
    const y1 = y0 + tinggi;
    [[a, `${d.home} win`, T, "left", wr.home], [s, s === 1 ? "draw" : "draws", TG, "center", "#c9d3f0"], [b, `${d.away} win`, R, "right", wr.away]].forEach(([n, t, x, al, col]) => {
      tulis(String(n), x, y1 + 86, 98, { f: J, w: 700, col, al }); tulis(t, x, y1 + 120, 28, { w: 700, al, maks: 370 });
    });

    // kotak sorotan kuning seperti "Hasil paling mungkin" di situs; kalimat paling banyak dua baris
    const yb = y1 + 138, em = g.createLinearGradient(T, yb, R, yb + 104); em.addColorStop(0, "#ffe08f"); em.addColorStop(1, "#ffc53d"); kotak(T, yb, R - T, 104, em);
    const gelap = "#2b1c00"; tulis("What", T + 26, yb + 46, 27, { w: 700, col: gelap }); tulis("stands out", T + 26, yb + 77, 27, { w: 700, col: gelap });
    const pecah = (px, lebar = R - T - 244) => { g.font = `700 ${px}px ${J}`; const o = [""]; for (const k of d.sorot.split(" ")) { const c = (o.at(-1) + " " + k).trim(); if (g.measureText(c).width <= lebar) o[o.length - 1] = c; else o.push(k); } return o; };
    let ps = 41, br = pecah(ps); while (br.length > 2) br = pecah(--ps);
    if (br.length === 2) for (let l = R - T - 244, c; (c = pecah(ps, l -= 10)).length === 2; ) br = c;      // dua baris sama panjang, tanpa kata yatim
    br.forEach((t, i) => tulis(t, T + 216, yb + (br.length === 1 ? 67 : 46 + i * 41), ps, { f: J, w: 700, col: gelap }));

    // gol | skor
    const y2 = yb + 118, lb = (R - T - 14) / 2, x2 = T + lb + 14; kotak(T, y2, lb, 186); kotak(x2, y2, lb, 186);
    tulis("Chance of", T + 24, y2 + 38, 24, { w: 700, col: W.redup }); tulis("Likeliest scores", x2 + 24, y2 + 38, 24, { w: 700, col: W.redup });
    d.gol.forEach(([t, p], i) => { const y = y2 + 81 + i * 43; tulis(t, T + 24, y, 29); tulis(p, T + lb - 24, y, 39, { f: J, w: 700, al: "right" }); });
    d.skor.forEach(([t, siapa, p], i) => {
      const y = y2 + 81 + i * 43; titik(x2 + 34, y - 12, 10, siapa); tulis(t, x2 + 58, y, 39, { f: J, w: 700 });
      tulis(siapa === "seri" ? "Draw" : d[siapa], x2 + 128, y, 26, { col: "#c9d3f0", maks: 236 }); tulis(p, R - 24, y, 39, { f: J, w: 700, al: "right" });
    });

    // performa
    if (d.form) {
      const y3 = y2 + 200, KI = T + 24, KA = R - 24; kotak(T, y3, R - T, 228); tulis(d.form.judul, TG, y3 + 36, 24, { w: 700, col: W.redup, al: "center" });
      tulis(d.home, KI, y3 + 38, 28, { w: 700, col: wr.home, maks: 300 }); tulis(d.away, KA, y3 + 38, 28, { w: 700, col: wr.away, al: "right", maks: 300 });
      const y4 = y3 + 86; tulis("Last five, newest on the right", TG, y4 - 2, 25, { al: "center" });
      d.form.lima.forEach((l, k) => l.forEach((h, i) => { const x = k ? KA - (l.length - i) * 45 + 5 : KI + i * 45, [bg, col] = W.form[h]; kotak(x, y4 - 31, 40, 40, bg, 10); tulis(h, x + 20, y4 - 1, 29, { f: J, w: 700, al: "center", col }); }));
      d.form.baris.forEach(([t, h, w], i) => { const y = y4 + 46 + i * 41; g.fillStyle = W.garis; g.fillRect(KI, y - 33, KA - KI, 2); tulis(t, TG, y, 27, { al: "center" }); tulis(h, KI, y, 37, { f: J, w: 700 }); tulis(w, KA, y, 37, { f: J, w: 700, al: "right" }); });
    }
    const yk = c.height - 26; d.kaki.split(/(?<=UK\.) /).forEach((t, i) => tulis(t, T, yk - 22 + i * 27, 21, { col: W.redup, maks: 610 })); merek(R, yk);
    return c;
  },

  async simpan(d, logo) {
    const nama = `${d.home}-vs-${d.away}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".png";
    return Unduh.kirim(await Unduh.kanvas(d, logo), nama);
  },

  async kirim(c, nama) {
    const b = await new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(Error("Gambar gagal dibuat")), "image/png"));
    const berkas = new File([b], nama, { type: "image/png" });
    // HP: menu bagikan, supaya bisa langsung "Simpan gambar" atau kirim ke X
    if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [berkas] })) {
      try { await navigator.share({ files: [berkas] }); return; } catch (x) { if (x.name === "AbortError") return; }
    }
    const l = document.createElement("a"); l.href = URL.createObjectURL(b); l.download = nama; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 60000);
  },
};
if (typeof module !== "undefined") module.exports = Unduh;
