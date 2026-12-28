"use strict";
// Gambar di halaman laga. Semua angka datang dari model atau statistik tim; di sini hanya digambar.
const Gambar = (() => {
  const EN = document.documentElement.lang === "en", T = EN ? {
    dari10: n => `Happens in about ${n} of 10 matches like this`, seri: "Draw", menang: "win", gol: "goals", total: "Total goals", lebih: "3 or more", kurang: "2 or fewer", perkiraan: "Expected goals", awal: "Start", kini: "Now",
    adu: ["xG", "Goals scored", "Goals conceded", "Shots", "On target", "Corners"], aduJ: "Team stats", per: "per match, last 10 league matches", rekJ: "Results", rek: ["Last 10", "Home", "Away"], m: "Won", s: "Drawn", k: "Lost", poin: n => `${n} ${n === 1 ? "point" : "points"} from the last 5`,
    golJ: "Goals in this match", golK: "ring = the model's chance, balls = how often in each team's last 10. The model's figure for both teams scoring usually runs about 2% too low", ke: ["2+ goals", "3+ goals", "4+ goals", "Both teams score"], x10: (n, d) => `${n} of ${d}`, trenJ: "Top trends", tren: "last 10 league matches", hanya: "Stats are for comparison only and are not part of the chances. League matches only, no cups."
  } : {
    dari10: n => `Terjadi di sekitar ${n} dari 10 laga seperti ini`, seri: "Seri", menang: "menang", gol: "gol", total: "Total gol", lebih: "3 atau lebih", kurang: "2 atau kurang", perkiraan: "Perkiraan gol", awal: "Awal", kini: "Sekarang",
    adu: ["Peluang gol (xG)", "Mencetak gol", "Kebobolan", "Tembakan", "Tepat sasaran", "Corner"], aduJ: "Adu statistik", per: "per laga, 10 laga liga terakhir", rekJ: "Hasil", rek: ["10 terakhir", "Kandang", "Tandang"], m: "Menang", s: "Seri", k: "Kalah", poin: n => `${n} poin dari 5 laga terakhir`,
    golJ: "Gol di laga ini", golK: "lingkaran = peluang model, bola = seberapa sering di 10 laga terakhir. Angka model untuk kedua tim cetak gol biasanya sekitar 2% terlalu rendah", ke: ["2+ gol", "3+ gol", "4+ gol", "Kedua tim cetak gol"], x10: (n, d) => `${n} dari ${d}`, trenJ: "Tren teratas", tren: "10 laga liga terakhir", hanya: "Statistik hanya pembanding, tidak ikut dihitung di peluang. Hanya laga liga, piala tidak termasuk."
  };
  const titik = (n, d, k = "") => `<span class="gbT ${k}" role="img" aria-label="${T.x10(n, d)}">${Array.from({ length: d }, (_, i) => `<i${i < n ? ' class="on"' : ""}></i>`).join("")}</span>`;
  // geser label yang bertumpuk; Y dalam persen tinggi, jarak minimal j
  const renggang = (Y, j) => { const U = Y.map((y, i) => [y, i]).sort((a, b) => a[0] - b[0]); for (let n = 0; n < 40; n++) for (let i = 1; i < U.length; i++) { const d = j - (U[i][0] - U[i - 1][0]); if (d > .01) { U[i][0] += d / 2; U[i - 1][0] -= d / 2; } } const turun = Math.max(0, 6 - U[0][0]) - Math.max(0, U.at(-1)[0] - 94), R = []; for (const [y, i] of U) R[i] = y + turun; return R; };
  return {
    EN, titik,
    sepuluh: p => { const n = Math.round(p * 10); return `<div class="gbS">${titik(n, 10)}<p>${T.dari10(n)}</p></div>`; },
    menang: m => { const nama = [m.home, T.seri, m.away], mx = Math.max(...m.p); return `<div class="panel gbM"><div class="gbN">${["home", "", "away"].map((s, i) => `<span class="${m.p[i] === mx ? "mx" : ""}">${s ? lencana(m, s) : ""}<b>${esc(nama[i])}</b></span>`).join("")}</div><div class="gbL">${m.p.map((p, i) => `<div class="${"hsa"[i]}${p === mx ? " mx" : ""}" style="flex-grow:${p}"><b class="${p < .1 ? "kc" : ""}">${pc(p)}</b></div>`).join("")}<svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path d="M150 0V100M0 22H42V78H0M300 22H258V78H300M0 38H16V62H0M300 38H284V62H300" vector-effect="non-scaling-stroke"/></svg><i aria-hidden="true"></i></div></div>`; },
    // X = [{ l: label, p: peluang, k: kelas }]
    sebar: (X, bawah = "") => { const mx = Math.max(...X.map(x => x.p)); return `<div class="gbB">${X.map(x => `<div class="${x.k}"><small>${pc(x.p)}</small><i style="height:${Math.max(3, x.p / mx * 100).toFixed(1)}px"></i><b>${x.l}</b></div>`).join("")}</div>${bawah}`; },
    totalGol: m => { const B = Array(7).fill(0); for (const [x, y, p] of Alat.tabel(m.lh, m.la)) B[Math.min(x + y, 6)] += p; const o = m.over["2.5"], atas = o >= .5; return `<div class="panel"><div class="gbK"><span class="${atas ? "" : "w"}">${T.kurang}<b>${pc(1 - o)}</b></span><span class="${atas ? "w" : ""}">${T.lebih}<b>${pc(o)}</b></span></div>${Gambar.sebar(B.map((p, i) => ({ l: i === 6 ? "6+" : i, p, k: (i > 2) === atas ? "w" : "l" })))}<p class="gbC">${T.total}</p></div>`; },
    gerak(g, m) {
      const t0 = +new Date(g[0][0]), t1 = +new Date(g.at(-1)[0]), V = g.flatMap(r => r.slice(1, 4)), a = Math.max(0, Math.min(...V) - .05), b = Math.min(1, Math.max(...V) + .05), y = v => (b - v) / (b - a) * 100, x = t => (new Date(t) - t0) / (t1 - t0) * 300;
      const nama = [kode(m, "home"), T.seri, kode(m, "away")], Y0 = renggang([1, 2, 3].map(k => y(g[0][k])), 15), Y1 = renggang([1, 2, 3].map(k => y(g.at(-1)[k])), 15), beda = k => Math.round((g.at(-1)[k] - g[0][k]) * 1000) / 10;
      return `<div class="panel gbG"><div class="gbA"><div>${[1, 2, 3].map(k => `<span style="top:${Y0[k - 1]}%">${pc(g[0][k])}</span>`).join("")}</div><svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">${[1, 2, 3].map(k => `<polyline class="${"hsa"[k - 1]}" points="${g.map(r => `${x(r[0]).toFixed(1)},${y(r[k]).toFixed(1)}`).join(" ")}" vector-effect="non-scaling-stroke"/>`).join("")}</svg><div>${[1, 2, 3].map(k => { const s = beda(k); return `<span class="${"hsa"[k - 1]}" style="top:${Y1[k - 1]}%"><i></i>${esc(nama[k - 1])} <b>${pc(g.at(-1)[k])}</b><small>${s > 0 ? `▲${des(s, 1)}` : s < 0 ? `▼${des(-s, 1)}` : "="}</small></span>`; }).join("")}</div></div><footer><span>${waktu(g[0][0])}</span><span>${waktu(g.at(-1)[0])}</span></footer><p class="gbC">${T.perkiraan}: ${des(g[0][4])} → <b>${des(g.at(-1)[4])}</b></p></div>`;
    },
    adu(m, H, A) {
      const h = H.l10, a = A.l10, r = (t, k) => t[k] == null ? null : t[k] / t.n, N = [[h.xg, a.xg, 2], [h.gf, a.gf, 2], [h.ga, a.ga, 2, 1], [r(h, "sh"), r(a, "sh"), 1], [r(h, "sot"), r(a, "sot"), 1], [h.ck, a.ck, 1]];
      return `<h2>${T.aduJ} <small>${T.per}</small></h2><div class="panel gbD"><header>${lencana(m, "home")}<b>${esc(m.home)}</b><b>${esc(m.away)}</b>${lencana(m, "away")}</header>${N.map(([x, y, d, kecil], i) => { if (x == null || y == null) return ""; const mx = Math.max(x, y) || 1, u = x === y ? 0 : (x > y) !== !!kecil ? 1 : 2; return `<div><b class="${u === 1 ? "mx" : ""}">${des(x, d)}</b><span>${T.adu[i]}</span><b class="${u === 2 ? "mx" : ""}">${des(y, d)}</b><i class="h"><u style="width:${x / mx * 100}%"></u></i><i class="a"><u style="width:${y / mx * 100}%"></u></i></div>`; }).join("")}</div>`;
    },
    rekor(m, H, A) {
      const brs = (j, r) => r?.n ? `<div class="gbR"><span>${j}</span><p role="img" aria-label="${T.m} ${r.m}, ${T.s} ${r.s}, ${T.k} ${r.k}">${[["M", r.m], ["S", r.s], ["K", r.k]].map(([k, n]) => n ? `<i class="${k}" style="flex-grow:${n}">${n}</i>` : "").join("")}</p></div>` : "";
      const satu = (s, t, v, j) => `<div class="gbO"><header>${lencana(m, s)}<b>${esc(m[s])}</b><span>${form(t)}</span></header>${brs(T.rek[0], t.l10)}${brs(j, v)}<small>${T.poin(t.l5.reduce((x, y) => x + { M: 3, S: 1, K: 0 }[y.h], 0))}</small></div>`;
      return `<h2>${T.rekJ} <small class="gbY"><i class="M"></i>${T.m}<i class="S"></i>${T.s}<i class="K"></i>${T.k}</small></h2><div class="panel">${satu("home", H, H.kandang, T.rek[1])}${satu("away", A, A.tandang, T.rek[2])}</div>`;
    },
    tren: (m, X) => X.length ? `<h2>${T.trenJ} <small>${T.tren}</small></h2><div class="panel gbE">${X.map(t => `<div>${lencana(m, t.s)}<p><b>${esc(m[t.s])}</b> ${t.teks}</p><strong>${t.n}/${t.dari}</strong>${titik(t.n, t.dari, t.s === "home" ? "h" : "a")}</div>`).join("")}</div>` : "",
    gol: (m, H, A) => `<h2>${T.golJ}</h2><div class="gbF">${[["o15", m.over["1.5"]], ["o25", m.over["2.5"]], ["o35", m.over["3.5"]], ["btts", m.btts]].map(([k, p], i) => `<div class="panel"><div class="gbQ" style="--p:${p * 100}"><b>${pc(p)}</b></div><strong>${T.ke[i]}</strong>${H && A ? [["home", H, "h"], ["away", A, "a"]].map(([s, t, c]) => `<p><span>${esc(kode(m, s))}</span>${titik(t.l10[k], t.l10.n, c)}</p>`).join("") : ""}</div>`).join("")}</div><p class="catat">${H && A ? `${T.golK[0].toUpperCase()}${T.golK.slice(1)}.` : ""}</p>`,
    catatan: () => `<p class="catat">${T.hanya}</p>`
  };
})();
// tim favorit: disimpan di browser pengunjung saja
const Favorit = (() => {
  let F; try { F = new Set(JSON.parse(localStorage.getItem("timfav")) || []); } catch { F = new Set(); }
  const EN = Gambar.EN, T = EN ? ["Favourites", "Follow", "Following", "No favourite teams yet", "Choose teams", "No matches for your favourite teams this week"] : ["Tim favorit", "Jadikan favorit", "Favorit", "Belum ada tim favorit", "Pilih tim", "Tim favoritmu tidak main sepekan ini"];
  return {
    ada: k => F.has(k), jumlah: () => F.size, nama: T[0],
    laga: m => F.has(`${m.lg}|${m.home}`) || F.has(`${m.lg}|${m.away}`),
    ganti(k) { F.has(k) ? F.delete(k) : F.add(k); try { localStorage.setItem("timfav", JSON.stringify([...F])); } catch { } },
    tombol: k => `<button class="fvT" data-fv="${esc(k)}" aria-pressed="${F.has(k)}">${BINTANG}${F.has(k) ? T[2] : T[1]}</button>`,
    kosong: () => `<div class="kosong">${F.size ? T[5] : T[3]}<br><br><a class="btn" href="#/tim">${T[4]}</a></div>`
  };
})();
// ganti <select> bawaan browser dengan menu sendiri. Nilainya tetap di <select>, jadi pemakainya tidak berubah
Gambar.pilihan = akar => akar.querySelectorAll(".ph select").forEach(s => {
  if (s.selaras) return s.selaras();
  const w = document.createElement("div"), b = document.createElement("button"), M = document.createElement("div"), O = [...s.options], nama = s.getAttribute("aria-label") || "", lama = s.parentElement;
  w.className = "ph phX"; w.append(...lama.childNodes); lama.replaceWith(w); s.hidden = true; b.type = "button"; M.className = "phM"; M.hidden = true; M.setAttribute("role", "listbox"); M.setAttribute("aria-label", nama); b.setAttribute("aria-haspopup", "listbox");
  M.innerHTML = O.map((o, i) => `<button type="button" role="option" tabindex="-1" data-i="${i}">${esc(o.textContent)}</button>`).join(""); w.append(b, M);
  const buka = x => { M.hidden = !x; b.setAttribute("aria-expanded", x); if (x) M.children[Math.max(0, s.selectedIndex)].focus({ preventScroll: true }); };
  s.selaras = () => { const t = O[s.selectedIndex]?.textContent || ""; if (b.textContent !== t) b.textContent = t; b.setAttribute("aria-label", `${nama}: ${t}`); [...M.children].forEach((e, i) => e.setAttribute("aria-selected", i === s.selectedIndex)); };
  b.onclick = () => buka(M.hidden); b.onkeydown = e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); buka(true); } };
  M.onclick = e => { const o = e.target.closest("[data-i]"); if (!o) return; buka(false); b.focus({ preventScroll: true }); if (+o.dataset.i !== s.selectedIndex) { s.selectedIndex = +o.dataset.i; s.dispatchEvent(new Event("input")); s.dispatchEvent(new Event("change")); } s.selaras(); };
  M.onkeydown = e => { const X = [...M.children], i = X.indexOf(document.activeElement), j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: X.length - 1 }[e.key]; if (e.key === "Escape") { buka(false); b.focus({ preventScroll: true }); } else if (j != null) { e.preventDefault(); X[(j + X.length) % X.length].focus(); } };
  w.addEventListener("focusout", e => { if (!w.contains(e.relatedTarget)) buka(false); }); buka(false); s.selaras();
});
