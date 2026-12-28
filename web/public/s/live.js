"use strict";
// Halaman Live: hanya laga yang sedang jalan dan yang main berikutnya. Begitu selesai, laganya pindah ke Riwayat.
const Live = (() => {
  const EN = Gambar.EN, T = EN ? {
    sub: "Scores refresh every minute.", main: "In play", lanjut: "Up next", sepi: "No match in play right now", tunggu: "Awaiting score", ht: "Half-time", kini: "Live", seri: "Draw", smt: ["Correct so far", "Missing so far"], gagal: "Some scores could not be fetched. Trying again in a minute.", n: n => `${n} ${n === 1 ? "match" : "matches"}`, zona: "", stat: "Live stats", usai: "Full-time", tutup: "Close", nihil: "No live stats for this match yet", analisa: "Match analysis", gol: "Goal", bd: "own goal", p: "pen.", st: { pos: "Possession", sh: "Shots", sot: "On target", ck: "Corners", fl: "Fouls", kk: "Yellow cards", km: "Red cards" }, tetap: "Same position on the current score", pindah: n => `${n > 0 ? "Up" : "Down"} ${Math.abs(n)} on current scores`
  } : {
    sub: "Skor diperbarui tiap menit.", main: "Sedang main", lanjut: "Main berikutnya", sepi: "Belum ada laga yang main", tunggu: "Menunggu skor", ht: "Turun minum", kini: "Main", seri: "Seri", smt: ["Sementara benar", "Sementara meleset"], gagal: "Sebagian skor belum bisa diambil. Dicoba lagi semenit lagi.", n: n => `${n} laga`, zona: " WIB", stat: "Statistik live", usai: "Selesai", tutup: "Tutup", nihil: "Statistik laga ini belum tersedia", analisa: "Lihat analisa laga", gol: "Gol", bd: "bunuh diri", p: "penalti", st: { pos: "Penguasaan bola", sh: "Tembakan", sot: "Tepat sasaran", ck: "Corner", fl: "Pelanggaran", kk: "Kartu kuning", km: "Kartu merah" }, tetap: "Posisi tetap menurut skor sementara", pindah: n => `${n > 0 ? "Naik" : "Turun"} ${Math.abs(n)} menurut skor sementara`
  };
  let lama = {}, gol = {}, tuju = null;      // tuju = laga yang diklik di Data tim
  document.addEventListener("click", e => { const a = e.target.closest("[data-lvk]"); tuju = a ? a.dataset.lvk : null; }, true);
  // laga yang skornya belum datang tetap dianggap jalan sampai 4 jam setelah jadwal mulai
  const hidup = m => m.st === "main" || (m.st !== "selesai" && m.st !== "batal" && umur(m.start) < 4);
  const menit = m => m.menit === "Turun minum" ? T.ht : m.menit || T.kini;
  const maju = m => m.menit === "Turun minum" ? 50 : Math.min(100, (parseInt(m.menit) || 0) / 90 * 100);
  const sisi = (m, s, i) => `<div class="lvT">${lencana(m, s)}<strong>${esc(m[s])}</strong><small>${pc(m.p[i])}</small></div>`;
  const papan = m => { const main = m.st === "main", baru = Date.now() - (gol[m.id] || 0) < 55000; return `<div class="lvS">${sisi(m, "home", 0)}<div class="lvP"><b class="${baru ? "gol" : ""}">${m.skor ? `${m.skor[0]}<i>-</i>${m.skor[1]}` : "–"}</b><span class="${main ? "on" : ""}">${main ? `<i class="denyut"></i>${esc(menit(m))}` : m.st === "selesai" ? T.usai : T.tunggu}</span></div>${sisi(m, "away", 2)}</div>
    <div class="lvM" aria-hidden="true"><u style="width:${m.st === "selesai" ? 100 : main ? maju(m) : 0}%"></u></div>`; };
  const pilih = m => `<div class="lvQ">${JENIS_W.map(([j, t]) => { const q = m.pick[j]; if (!q) return ""; const x = m.skor ? Riwayat.nilai(q, ...m.skor) : 0; return `<div><small>${t}</small><b>${esc(q.pick)}</b><i class="${x > 0 ? "M" : x < 0 ? "K" : ""}">${m.st === "main" && x > 0 ? T.smt[0] : m.st === "main" && x < 0 ? T.smt[1] : pc(q.p)}</i></div>`; }).join("")}</div>`;
  const kepala = m => `<header><img src="/s/logo/liga_${m.lg}.png" alt=""><span>${LIGA[m.lg]}</span><time>${jam(new Date(m.start))}${T.zona}</time></header>`;
  const kartu = m => `<article class="panel lvK${m.st === "main" ? " main" : ""}" ${klub(m)}>${kepala(m)}${papan(m)}${pilih(m)}<button class="lvX" data-buka="${esc(m.id)}" aria-haspopup="dialog" aria-label="${esc(`${T.stat}: ${m.home} vs ${m.away}`)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>${T.stat}</button></article>`;
  // pencetak gol dan statistik langsung; sumbernya kadang belum mengisi, jadi hanya digambar bila ada
  const golL = m => m.live?.gol?.length ? `<div class="lvE">${[0, 1].map(i => `<p>${m.live.gol.filter(g => g[1] === i).map(g => `<span>${esc(g[2] || T.gol)} <b>${esc(g[0])}</b>${g[3] ? ` (${T[g[3]]})` : ""}</span>`).join("")}</p>`).join("")}</div>` : "";
  const statL = m => { const S = m.live?.stat || {}, K = ["pos", "sh", "sot", "ck", "fl", "kk", "km"].filter(k => S[k]); return K.length ? `<div class="lvD">${K.map(k => { const [x, y] = S[k], u = k === "pos" ? "%" : ""; return `<div><b>${x}${u}</b><span>${T.st[k]}</span><b>${y}${u}</b><i class="${x + y ? "" : "nol"}"><u style="width:${x + y ? x / (x + y) * 100 : 50}%"></u></i></div>`; }).join("")}</div>` : ""; };
  // popup statistik satu laga; ikut diperbarui tiap menit selama terbuka
  let dibuka = "";
  function popup(id) {
    const m = mulaiW().find(m => m.id === id); if (!m) return; let d = $("dlL");
    if (!d) {
      d = document.createElement("dialog"); d.id = "dlL"; d.setAttribute("aria-labelledby", "lvJ"); document.body.append(d);
      d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-tutup]")) d.close(); }); addEventListener("pindah", () => { if (d.open) d.close(); });
      d.addEventListener("close", () => { const x = dibuka; dibuka = ""; isi.querySelector(`[data-buka="${CSS.escape(x)}"]`)?.focus({ preventScroll: true }); });
    }
    dibuka = id; const ada = semuaPeta(id), st = statL(m), fokus = d.contains(document.activeElement), gulir = d.scrollTop;
    d.innerHTML = `<div class="lvI" ${klub(m)}><h2 id="lvJ" class="sr0">${esc(m.home)} vs ${esc(m.away)}</h2>${kepala(m)}<button class="lvC" data-tutup aria-label="${T.tutup}">✕</button>${papan(m)}${golL(m)}${st || `<p class="kosong">${T.nihil}</p>`}${pilih(m)}${ada ? `<a class="btn polos" href="${Alamat.laga(ada)}">${T.analisa}</a>` : ""}</div>`;
    Gerak.warnai(d); if (!d.open) d.showModal(); else if (fokus) d.querySelector("[data-tutup]").focus({ preventScroll: true }); d.scrollTop = gulir;
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-buka]"); if (b) popup(b.dataset.buka); });
  const lanjut = m => `<a class="panel lvN" href="${Alamat.laga(m)}" data-m="${esc(m.id)}"><time><b>${jam(new Date(m.start))}</b><small>${fPdk.format(new Date(m.start))}</small></time><span>${lencana(m, "home")}<strong>${esc(m.home)}</strong></span><span>${lencana(m, "away")}<strong>${esc(m.away)}</strong></span></a>`;
  return {
    hidup,
    // klasemen = poin, lalu selisih gol. Laga yang selesai setelah data terakhir ikut dihitung; yang sedang main dihitung menurut skor sementara
    klasemen(L, lg, musim) {
      const P = new Map(L.map(x => [x.nama, x])), M = W ? mulaiW().filter(m => m.lg === lg && m.skor) : [], tuang = x => { x.pts = 3 * x.msk[0] + x.msk[1]; x.sg = Math.round(x.gf * x.n) - Math.round(x.ga * x.n); x.ppg = x.pts / x.n; };
      const tambah = (x, a, b) => { const g = Math.round(x.gf * x.n) + a, k = Math.round(x.ga * x.n) + b; x.n++; x.gf = g / x.n; x.ga = k / x.n; x.msk[a > b ? 0 : a === b ? 1 : 2]++; tuang(x); };
      const urut = () => [...L].sort((a, b) => b.pts - a.pts || b.sg - a.sg || b.gf * b.n - a.gf * a.n || a.nama.localeCompare(b.nama)).forEach((x, i) => { x.pk = i + 1; }), tiap = (m, f) => [["home", 0], ["away", 1]].forEach(([s, i]) => { const x = P.get(m[s]); if (x) f(x, m.skor[i], m.skor[1 - i]); });
      L.forEach(tuang); if (musim) for (const m of M) if (m.st === "selesai") tiap(m, (x, a, b) => { if (m.start.slice(0, 10) > x.t.akhir) tambah(x, a, b); });
      urut(); for (const x of L) x.awal = x.pk;
      for (const m of M) if (m.st === "main") tiap(m, (x, a, b) => { x.live = { a, b, menit: menit(m), id: m.id }; if (musim) tambah(x, a, b); });
      urut(); for (const x of L) x.geser = x.awal - x.pk; return L;
    },
    panah: x => x.geser ? `<span class="lvU ${x.geser > 0 ? "naik" : "turun"}" role="img" aria-label="${T.pindah(x.geser)}" title="${T.pindah(x.geser)}">${x.geser > 0 ? "▲" : "▼"}${Math.abs(x.geser)}</span>` : x.live ? `<span class="lvU" role="img" aria-label="${T.tetap}" title="${T.tetap}">=</span>` : "",
    lencanaT: x => x.live ? `<a href="${Alamat.ke("live")}" data-lvk="${esc(x.live.id)}" aria-label="${esc(`Live: ${x.nama} ${x.live.a}-${x.live.b}`)}" class="lvB ${x.live.a > x.live.b ? "M" : x.live.a < x.live.b ? "K" : ""}"><i class="denyut"></i>${x.live.a}-${x.live.b}<small>${/^\d/.test(x.live.menit) ? esc(x.live.menit) : "HT"}</small></a>` : "",
    diLiga: l => W && mulaiW().some(m => m.lg === l && m.st === "main") ? `<i class="denyut lvO" role="img" aria-label="Live"></i>` : "",
    // titik merah dan jumlah laga di menu, terlihat dari semua halaman
    tanda(L) { const n = L.filter(m => m.st === "main").length; document.querySelectorAll('[data-nav="live"]').forEach(a => { a.dataset.n = n || ""; a.setAttribute("aria-label", n ? `Live, ${T.n(n)}` : "Live"); }); },
    // catat skor yang berubah supaya angkanya berkedip
    catat(L) { for (const m of L) if (m.st === "main" && m.skor) { const s = m.skor.join("-"); if (lama[m.id] && lama[m.id] !== s) gol[m.id] = Date.now(); lama[m.id] = s; } },
    gambar(L, lengkap) {
      const H = L.filter(hidup).sort((a, b) => (b.st === "main") - (a.st === "main") || a.start.localeCompare(b.start) || a.home.localeCompare(b.home)), N = semua().slice(0, 8), n = H.filter(m => m.st === "main").length;
      const h = `<div class="alat rwy lvA"><header class="kpW"><div><h1>Live</h1><p class="sub">${T.sub}</p></div></header>${lengkap === false ? `<p class="awas">${T.gagal}</p>` : ""}${H.length ? `<h2>${T.main}<small role="status">${T.n(n)}</small></h2><div class="lvG">${H.map(kartu).join("")}</div>` : `<p class="kosong">${T.sepi}</p>`}${N.length ? `<h2>${T.lanjut}</h2><div class="lvL">${N.map(lanjut).join("")}</div>` : ""}</div>`;
      if (dibuka) popup(dibuka); if (isi.gambarLive === h && isi.querySelector(".lvA")) return;
      const e = isi.contains(document.activeElement) ? document.activeElement.dataset : {}, f = e.buka ? ["buka", e.buka] : e.m ? ["m", e.m] : null; isi.innerHTML = h; isi.gambarLive = h; if (f) isi.querySelector(`[data-${f[0]}="${CSS.escape(f[1])}"]`)?.focus({ preventScroll: true });
if (tuju && !dibuka) { const x = tuju; tuju = null; popup(x); }
    }
  };
})();
