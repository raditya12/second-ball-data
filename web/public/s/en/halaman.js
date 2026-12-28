"use strict";
// Halaman depan, Pencari, Simulasi, dan Data tim. Memakai pembantu dari app.js.
const persen = r => r.n ? `<b class="${r.r >= .6 ? "naik" : r.r < .4 ? "turun" : ""}">${pc(r.r)}</b><small>${r.x} of ${r.n}</small>` : `<b>–</b><small>none yet</small>`;
const idPilihan = (m, q) => `${m.id}|${kunciQ(q)}`;
let bintang; try { bintang = new Set(JSON.parse(localStorage.getItem("bintang")) || []); } catch { bintang = new Set(); }
const cari0 = { mk: "semua", teks: "", lg: "", hari: "", jam: "", min: .5, fav: false, urut: "l10", n: 25 }; let cr = { ...cari0 };
const JENISQ = { semua: () => true, hasil: q => ["1", "X", "2", "home", "away"].includes(q.mk), gol: q => ["over", "under"].includes(q.mk), btts: q => q.mk === "btts" };
const URUTQ = { l10: ["Last 10", x => x.r.l10.r ?? -1], p: ["Chance", x => x.q.p], mus: ["This season", x => x.r.mus.r ?? -1], h2h: ["Head to head", x => x.r.h2h.n >= 3 ? x.r.h2h.r : -1], jam: ["Kick-off", x => -new Date(x.m.start)] };

// lawan (hasil laga) atau kebiasaan jumlah gol
function lawan(m, q) {
  const t = Alat.tim(q);
  if (t) { const s = t === "home" ? "away" : "home", P = tim(m, s)?.pos; if (!P) return ["–", "", ""]; const f = P[0] / P[1]; return [f <= 1 / 3 ? "Strong" : f <= 2 / 3 ? "Average" : "Weak", `ranked ${P[0]} of ${P[1]}`, f <= 1 / 3 ? "turun" : f <= 2 / 3 ? "" : "naik"]; }
  const G = ["home", "away"].flatMap(s => tim(m, s)?.gm || []), liga = D.rata?.[m.lg]; if (G.length < 10 || !liga) return ["–", "", ""];
  const r = G.reduce((a, [x, y]) => a + x + y, 0) / G.length, d = r - liga; return [d > .2 ? "High" : d < -.2 ? "Low" : "Average", `${des(r, 1)} goals, league ${des(liga, 1)}`, ""];
}
function barisQ({ m, q, r }, contoh) {
  const [lw, lk, lc] = lawan(m, q), id = idPilihan(m, q), t = Alat.tim(q), maks = Math.max(1, ...r.batang.map(x => Math.abs(x[0])));
  const bts = r.batang.map(([v, d]) => `<u class="${d > 0 ? "o" : d < 0 ? "x" : ""}" style="height:${12 + Math.abs(v) / maks * 88}%"></u>`).join("");
  return `<article class="panel cq" ${klub(m)}>${contoh ? "" : `<button class="bt" data-bt="${esc(id)}" aria-pressed="${bintang.has(id)}" aria-label="Save ${esc(q.pick)}, ${esc(m.home)} vs ${esc(m.away)}">${BINTANG}</button>`}
  <a class="nm" href="${Alamat.laga(m)}" data-m="${esc(m.id)}">${Gambar.jamQ(m)}${t ? lencana(m, t) : `<span class="dua">${lencana(m, "home")}${lencana(m, "away")}</span>`}<span><strong>${esc(q.pick)}</strong><small>${esc(m.home)} vs ${esc(m.away)}</small><small>${LIGA[m.lg]}</small></span></a>
  <div class="k md"><i>Chance</i><b>${pc(q.p)}</b></div>
  <div class="k"><i>Head to head</i>${persen(r.h2h)}</div><div class="k"><i>This season</i>${persen(r.mus)}</div><div class="k"><i>${t ? "Opponent" : "Usual goals"}</i><b class="${lc}">${lw}</b><small>${lk}</small></div>
  <div class="k l10"><i>${t ? "Last 10 matches" : "Last 10 of each team"}${r.l10.n ? ` · <span class="${r.l10.r >= .6 ? "naik" : ""}">${pc(r.l10.r)}</span>` : ""}</i><span class="g10 lb" role="img" aria-label="hit in ${r.l10.x} of ${r.l10.n}">${bts}</span></div>
  </article>`;
}
const semuaQ = () => sepekan().flatMap(m => m.garis.map(q => ({ m, q, r: Alat.riwayat(q, tim(m, "home"), tim(m, "away"), D.h2h?.[m.id]) })));
const saringQ = (Q, x) => {
  const c = { ...cr, ...x }, t = c.teks.trim().toLowerCase();
  return Q.filter(({ m, q }) => JENISQ[c.mk](q) && q.p >= c.min && (!c.lg || m.lg === c.lg) && (!c.hari || kunciHari(m.start) === c.hari) && (!c.jam || jam(new Date(m.start)) === c.jam) && (!c.fav || bintang.has(idPilihan(m, q))) && (!t || `${m.home} ${m.away}`.toLowerCase().includes(t)));
};
function kotakQ() {
  const brs = (m, s, a, b, c) => `<a href="${Alamat.laga(m)}" data-m="${esc(m.id)}">${s ? lencana(m, s) : `<span class="dua">${lencana(m, "home")}${lencana(m, "away")}</span>`}<span><strong>${a}</strong><small>${b}</small></span><b>${c}</b></a>`;
  const kotak = (j, k, X) => X.length ? `<section class="panel sr"><h2>${j}<small>${k}</small></h2>${X.join("")}</section>` : "", P = sepekan(), satu = (X, k) => { const s = new Set(); return X.filter(x => !s.has(k(x)) && s.add(k(x))).slice(0, 4); };
  const A = satu(semuaQ().filter(x => x.q.p >= .5 && x.r.l10.n >= 8 && !(x.q.mk === "over" && x.q.garis < 2) && !(x.q.mk === "under" && x.q.garis > 3)).sort((a, b) => b.r.l10.r - a.r.l10.r || b.q.p - a.q.p), x => x.m.id).map(({ m, q, r }) => brs(m, Alat.tim(q), esc(q.pick), `${esc(m.home)} vs ${esc(m.away)} · ${pc(q.p)} chance`, `${r.l10.x}/${r.l10.n}`));
  const rt = G => G.reduce((a, x) => a + x[0], 0) / G.length, B = satu(P.flatMap(m => ["home", "away"].map(s => [m, s, tim(m, s)])).filter(x => x[2]?.gm?.length >= 10).map(([m, s, t]) => [m, s, rt(t.gm.slice(-5)), rt(t.gm)]).filter(x => x[2] > x[3]).sort((a, b) => b[2] - b[3] - a[2] + a[3]), x => x[0].lg + x[0][x[1]]).map(([m, s, k, r]) => brs(m, s, esc(m[s]), `usually ${des(r, 1)} goals per match`, `${des(k, 1)} goals`));
  const C = P.map(m => { const g = D.gerak[m.id]; if (!g || g.length < 2) return null; const d = [1, 2, 3].map(i => g.at(-1)[i] - g[0][i]), i = d[0] >= d[2] ? 0 : 2; return [m, i, d[i], g[0][i + 1], g.at(-1)[i + 1]]; }).filter(x => x && x[2] >= .01).sort((a, b) => b[2] - a[2]).slice(0, 4).map(([m, i, d, a, b]) => brs(m, i ? "away" : "home", esc(m[i ? "away" : "home"]), `chance to win ${pc(a)} to ${pc(b)}`, `+${pc(d, 1)}`));
  return `<div class="srt">${kotak("Best records", "last 10 matches", A)}${kotak("Scoring freely", "last 5 matches", B)}${kotak("Chances rising", "since first worked out", C)}</div>`;
}
// gambar kecil di kartu jenis statistik
const bolaJ = (x, y, r) => `<g class="bl"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><path d="M${x} ${y - r * .46}l${r * .44} ${r * .32}-${r * .17} ${r * .52}h-${r * .54}l-${r * .17}-${r * .52}z" fill="#0b1129"/></g>`;
const GBR_Q = {
  semua: `<path d="M8 58V40M26 58V24M44 58V33" class="ti"/><path d="M60 58V14" class="pn"/>${bolaJ(80, 24, 11)}`,
  hasil: `<path d="M34 16h28v14a14 14 0 0 1-28 0zM34 20H22c0 10 5 15 13 16M62 20h12c0 10-5 15-13 16M48 44v12M36 60h24" class="tk"/>`,
  gol: `<path d="M4 36H92" class="gr"/><path d="M80 25V10m-6 6l6-6 6 6M80 47v15m-6-6l6 6 6-6" class="pn"/>${bolaJ(38, 20, 14)}`,
  btts: `<path d="M4 50H92" class="gr"/>${bolaJ(30, 32, 14)}${bolaJ(66, 32, 14)}`,
};
const JENIS_Q = [["semua", "All", "Every type of stat"], ["hasil", "Result", "Win or draw"], ["gol", "Goals", "How many goals there are"], ["btts", "Both score", "Both teams find the net"]];
function pencari(ulang) {
  const Q = semuaQ(), P = sepekan(), ada = [...new Set(P.map(m => m.lg))].sort((a, b) => Object.keys(LIGA).indexOf(a) - Object.keys(LIGA).indexOf(b)), H = [...new Set(P.map(m => kunciHari(m.start)))], f = URUTQ[cr.urut][1];
  if (cr.lg && !ada.includes(cr.lg)) cr.lg = ""; if (cr.hari && !H.includes(cr.hari)) cr.hari = "";
  const jamP = Gambar.jamAda(P.filter(m => (!cr.lg || m.lg === cr.lg) && (!cr.hari || kunciHari(m.start) === cr.hari))); if (!jamP.includes(cr.jam)) cr.jam = "";
  const X = saringQ(Q).sort((a, b) => f(b) - f(a) || b.q.p - a.q.p || a.m.start.localeCompare(b.m.start)), G = Gambar.perLaga(X), daftarQ = `<div class="jdl"><span role="status">${G.length ? `${Gambar.nLaga(G.length)}, ` : ""}${jm(X.length, "stat")}</span>${X.length ? `<button class="tautan" id="salinQ">Copy list</button>` : ""}</div>${G.slice(0, cr.n).map(([x, ...L]) => Gambar.grupQ(x.m, barisQ(x), L, x => Gambar.ubinQ(x, x.q.p, "", idPilihan(x.m, x.q), bintang.has(idPilihan(x.m, x.q)), ""), false)).join("") || `<p class="kosong">${cr.fav ? "Nothing saved yet. Tap the star next to a stat." : "Nothing matches. Try loosening the filters."}</p>`}${G.length > cr.n ? `<button class="btn polos" id="lagiQ">Show ${Math.min(25, G.length - cr.n)} more</button>` : ""}
  <p class="catat">Chance is the forecast for this match. Head to head, this season and last 10 only count past matches and do not change the chance. For goals, both teams' matches are combined.</p>`;
  if (!ulang) isi.innerHTML = `<div class="alat pcQ"><h1>Stat finder</h1><p class="sub">Search this week's matches and see how often each outcome happened before.</p>${kotakQ()}
  <div class="rlT" role="group" aria-label="League">${[["", "All leagues"], ...ada.map(l => [l, LIGA[l]])].map(([l, t]) => `<button data-lq="${l}"><span class="${l ? "" : "smL"}"><img src="${l ? `/s/logo/liga_${l}.png` : "/s/ikon.svg"}" alt=""></span>${t}</button>`).join("")}</div>
  <div class="jnP j4 jQ" role="group" aria-label="Type of stat">${JENIS_Q.map(([k, t, x]) => `<button data-mk="${k}"><svg viewBox="0 0 96 72" aria-hidden="true">${GBR_Q[k]}</svg><b>${t}</b><small>${x}</small><em></em></button>`).join("")}</div>
  <div class="atP"><div class="wkP hrQ"><h3>Match day</h3><div role="group" aria-label="Match day" style="--n:${H.length + 1}">${[["", "All week"], ...H.map(k => [k, fPdk.format(new Date(k + "T12:00:00"))])].map(([k, t]) => `<button data-hq="${k}">${Gambar.kal(k, t)}<small></small></button>`).join("")}</div><div id="jamQ"></div></div>
  <div class="gsP"><h3><label for="nQ">Minimum chance</label></h3><input id="nQ" type="text" inputmode="numeric"><input id="gQ" type="range" min="0" max="0.95" step="0.05" aria-label="Slide to set minimum chance"><p><span>0%</span><span>95%</span></p></div>
  <div class="crW"><label class="cr"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16 16l5 5"/></svg><input id="cQ" type="search" placeholder="Search a team" value="${esc(cr.teks)}" aria-label="Search a team" autocomplete="off" enterkeyhint="search"></label><label class="ph"><small>Sort by</small><select id="urQ" aria-label="Sort by">${Object.entries(URUTQ).map(([k, v]) => `<option value="${k}" ${k === cr.urut ? "selected" : ""}>${v[0]}</option>`).join("")}</select></label></div>
  <button id="favQ" class="fvQ">${BINTANG}<b></b><small>Saved</small></button></div><div id="hasilQ"></div></div>`;
  // tombolnya tetap, hanya angka dan tandanya yang berganti: ketikan dan geseran tidak terputus
  $("hasilQ").innerHTML = daftarQ; $("favQ").setAttribute("aria-pressed", cr.fav); $("favQ").querySelector("b").textContent = Q.filter(({ m, q }) => bintang.has(idPilihan(m, q))).length;
  const tanda = (a, v, g) => isi.querySelectorAll(`[data-${a}]`).forEach(b => { b.setAttribute("aria-pressed", b.dataset[a] === v); g?.(b, b.dataset[a]); });
  tanda("lq", cr.lg); tanda("mk", cr.mk, (b, k) => { b.lastElementChild.textContent = jm(saringQ(Q, { mk: k }).length, "stat"); });
  tanda("hq", cr.hari, (b, k) => { b.lastElementChild.textContent = jm(new Set(saringQ(Q, { hari: k, jam: "" }).map(x => x.m.id)).size); });
  Gambar.saringJam($("jamQ"), jamP, cr.jam, k => new Set(saringQ(Q, { jam: k }).map(x => x.m.id)).size);
  if (document.activeElement !== $("nQ")) $("nQ").value = pc(cr.min); $("gQ").value = cr.min; $("gQ").style.setProperty("--v", `${Math.min(1, cr.min / .95) * 100}%`);
  const ubah = x => { cr = { ...cr, n: 25, ...x }; pencari(true); };
  if (!ulang) {
    $("cQ").oninput = e => ubah({ teks: e.target.value }); $("urQ").onchange = e => ubah({ urut: e.target.value }); Gambar.pilihan(isi); $("jamQ").onclick = e => { const b = e.target.closest("[data-jq]"); if (b) ubah({ jam: b.dataset.jq }); }; $("favQ").onclick = () => ubah({ fav: !cr.fav });
    for (const [a, k] of [["mk", "mk"], ["lq", "lg"], ["hq", "hari"]]) isi.querySelectorAll(`[data-${a}]`).forEach(b => b.onclick = () => ubah({ [k]: b.dataset[a] }));
    $("gQ").oninput = e => { $("nQ").value = pc(+e.target.value); e.target.style.setProperty("--v", `${e.target.value / .95 * 100}%`); }; $("gQ").onchange = e => ubah({ min: +e.target.value });
    $("nQ").onchange = e => { const v = parseInt(e.target.value, 10); ubah({ min: v >= 0 && v <= 99 ? v / 100 : cr.min }); e.target.value = pc(cr.min); };
  }
  isi.querySelectorAll("[data-grup]").forEach(b => b.onclick = () => { const id = b.dataset.grup, T = Gambar.terbuka; T.has(id) ? T.delete(id) : T.add(id); pencari(true); isi.querySelector(`[data-grup="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); });
  if ($("lagiQ")) $("lagiQ").onclick = () => ubah({ n: cr.n + 25 });
  if ($("salinQ")) $("salinQ").onclick = async e => { const b = e.target; try { await navigator.clipboard.writeText(G.slice(0, cr.n).flatMap(g => Gambar.terbuka.has(g[0].m.id) ? g : [g[0]]).map(({ m, q, r }) => `${m.home} vs ${m.away}: ${q.pick} | ${pc(q.p)} chance | last 10: ${r.l10.x}/${r.l10.n}`).join("\n")); b.textContent = "Copied"; } catch { b.textContent = "Copy failed"; } };
}
isi.addEventListener("click", e => {
  const b = e.target.closest("[data-bt]"); if (!b) return; const id = b.dataset.bt;
  bintang.has(id) ? bintang.delete(id) : bintang.add(id); try { localStorage.setItem("bintang", JSON.stringify([...bintang])); } catch { }
  pencari(true); [...isi.querySelectorAll("[data-bt]")].find(x => x.dataset.bt === id)?.focus({ preventScroll: true });
});
// ---- simulasi
let hasilSim = {}, putarSim = 0, smS = { lg: null, hal: 1 }, undiKe = 0;
function papanSim() {
  const PER = 12, S = sepekan(), ada = Object.keys(LIGA).filter(l => S.some(m => m.lg === l)); if (smS.lg == null || smS.lg && !ada.includes(smS.lg)) smS = { lg: S[0]?.lg || "", hal: 1 };
  // satu liga dulu; "All leagues" diurutkan per liga supaya tidak tercampur
  let L = []; const ambil = () => { L = ada.filter(l => !smS.lg || l === smS.lg).flatMap(l => S.filter(m => m.lg === l)); }; ambil(); undiKe++;
  const kartuS = m => { const s = hasilSim[m.id]; return `<a class="panel m sm" ${klub(m)} href="${Alamat.ke(`simulasi/${m.slug}`)}"><header><span>${fPdk.format(new Date(m.start))} ${jam(new Date(m.start))}</span><span class="nl">${LIGA[m.lg]}</span></header>${["home", "away"].map((x, i) => `<div class="tim">${lencana(m, x)}<span>${esc(m[x])}</span><small>${pc(m.p[i * 2])}</small><b data-sk="${esc(m.id)}-${i}">${s ? s[i] : "–"}</b></div>`).join("")}${barP(m.p)}<footer><span>Draw <b>${pc(m.p[1])}</b></span><span class="tautan">Play ›</span></footer></a>`; };
  const skorS = (m, ket) => { const s = hasilSim[m.id]; return `<small>${ket}</small><span>${lencana(m, "home")}<strong>${esc(m.home)}</strong></span><b>${s ? `${s[0]} – ${s[1]}` : "vs"}</b><span>${lencana(m, "away")}<strong>${esc(m.away)}</strong></span>`; };
  const X = () => L.filter(m => hasilSim[m.id]).map(m => [m, hasilSim[m.id]]), ramai = () => X().sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1])[0]?.[0], dulu = () => L.reduce((a, m) => !a || m.start < a.start ? m : a, null);
  // hitungan dari skor yang sudah diundi
  const rekapS = () => { const S = X().map(x => x[1]), n = f => S.filter(f).length; return [["goals", S.reduce((a, [x, y]) => a + x + y, 0)], ["home wins", n(([x, y]) => x > y)], ["draws", n(([x, y]) => x === y)], ["away wins", n(([x, y]) => x < y)]].map(([t, v]) => `<div><dt>${t}</dt><dd>${S.length ? v : "–"}</dd></div>`).join(""); };
  const awal = ramai() || dulu(), ketS = () => ramai() ? "Most goals in this run" : "Next match", tulisan = () => ramai() ? "Simulate all again" : `Simulate all (${jm(L.length)})`;
  isi.innerHTML = `<div class="alat"><section class="kpS" ${awal ? klub(awal) : ""}><div class="tkS"><h1>Match simulator</h1><p class="sub">Scores are drawn from the model's chances, so every run can differ. It shows what could happen, not what will.</p>${L.length ? `<div class="aksi"><button class="btn" id="smSemua">${tulisan()}</button><a class="btn polos" id="smSatu" href="${Alamat.ke(`simulasi/${awal.slug}`)}">Play this match</a></div><dl id="smRekap">${rekapS()}</dl>` : `<p class="kosong">No matches this week yet.</p>`}</div>${awal ? `<div class="pgS"><div class="slot"></div><div class="skS" id="smPapan">${skorS(awal, ketS())}</div></div>` : ""}</section><div id="smD"></div></div>`;
  const kp = isi.querySelector(".kpS"), tampilS = (m, ket, warnai) => { $("smPapan").innerHTML = skorS(m, ket); $("smSatu").href = Alamat.ke(`simulasi/${m.slug}`); if (warnai) { [kp.dataset.h, kp.dataset.a] = ["home", "away"].map(s => D.logo[`${m.lg}|${m[s]}`] || ""); delete kp.dataset.jadi; Gerak.warnai(isi); Stadion.pasang("atas", kp, 1); } };
  Stadion.pasang(awal ? "atas" : "", kp); if (!L.length) return;
  const daftarS = fokus => {
    const H = Math.ceil(L.length / PER); smS.hal = Math.max(1, Math.min(H, smS.hal)); const mulai = (smS.hal - 1) * PER, Y = L.slice(mulai, mulai + PER), no = [...new Set([1, smS.hal - 1, smS.hal, smS.hal + 1, H])].filter(n => n >= 1 && n <= H).sort((a, b) => a - b), geser = $("smD").querySelector(".rlT")?.scrollLeft || 0;
    $("smD").innerHTML = `<div class="rlT" role="group" aria-label="League">${[["", "All leagues"], ...ada.map(l => [l, LIGA[l]])].map(([l, t]) => `<button data-sl="${l}" aria-pressed="${l === smS.lg}"><span class="${l ? "" : "smL"}"><img src="${l ? `/s/logo/liga_${l}.png` : "/s/ikon.svg"}" alt=""></span>${t}<small>${S.filter(m => !l || m.lg === l).length}</small></button>`).join("")}</div>
    ${ada.filter(l => Y.some(m => m.lg === l)).map(l => `${smS.lg ? "" : `<h2 class="jlR"><img src="/s/logo/liga_${l}.png" alt="">${LIGA[l]}</h2>`}<div class="daftar">${Y.filter(m => m.lg === l).map(kartuS).join("")}</div>`).join("")}
    <div class="hlR"><p>Matches ${mulai + 1}–${mulai + Y.length} of ${L.length}</p>${H > 1 ? `<nav aria-label="Match pages"><button data-hs="${smS.hal - 1}" aria-label="Previous page" ${smS.hal === 1 ? "disabled" : ""}>‹</button>${no.map((n, i) => `${i && n - no[i - 1] > 1 ? "<span>…</span>" : ""}<button data-hs="${n}" ${n === smS.hal ? 'aria-current="page"' : ""} aria-label="Page ${n}">${n}</button>`).join("")}<button data-hs="${smS.hal + 1}" aria-label="Next page" ${smS.hal === H ? "disabled" : ""}>›</button></nav>` : ""}</div>`;
    const rl = $("smD").querySelector(".rlT"), pl = rl.querySelector("[aria-pressed=true]"); rl.scrollLeft = geser; if (pl && (pl.offsetLeft < rl.scrollLeft || pl.offsetLeft + pl.offsetWidth > rl.scrollLeft + rl.clientWidth)) rl.scrollLeft = pl.offsetLeft - 16;
    if (fokus) $("smD").querySelector(fokus)?.focus({ preventScroll: true });
  };
  daftarS();
  $("smD").onclick = e => {
    const b = e.target.closest("[data-sl],[data-hs]"); if (!b) return;
    if (b.dataset.hs) { smS.hal = +b.dataset.hs; daftarS("[aria-current=page]"); $("smD").scrollIntoView({ block: "start" }); return; }
    if (b.dataset.sl === smS.lg) return; undiKe++; smS = { lg: b.dataset.sl, hal: 1 }; ambil(); daftarS(`[data-sl="${smS.lg}"]`); $("smSemua").disabled = false; $("smSemua").textContent = tulisan(); $("smRekap").innerHTML = rekapS(); tampilS(ramai() || dulu(), ketS(), true);
  };
  $("smSemua").onclick = async () => {
    const tb = $("smSemua"), diam = Gerak.diam.matches, ke = ++undiKe, U = L, jeda = Math.min(55, 2600 / U.length), aktif = () => ke === undiKe && kp.isConnected; tb.disabled = true; for (const m of U) delete hasilSim[m.id]; if (!diam) isi.querySelectorAll("[data-sk]").forEach(e => { e.textContent = "–"; });
    for (const [i, m] of U.entries()) {
      const s = Alat.undi(Alat.tabel(m.lh, m.la)); hasilSim[m.id] = s; if (!aktif()) return;                          // pindah liga atau halaman: undian berhenti
      isi.querySelectorAll(`[data-sk^="${m.id}-"]`).forEach((e, k) => { e.textContent = s[k]; if (!diam) e.animate([{ transform: "translateY(-10px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 350, easing: "ease-out" }); });
      if (diam) continue; tb.textContent = `Drawing ${i + 1} of ${U.length}`; $("smPapan").innerHTML = skorS(m, LIGA[m.lg]); $("smRekap").innerHTML = rekapS(); await new Promise(r => setTimeout(r, jeda)); if (!aktif()) return;
    }
    tb.disabled = false; tb.textContent = tulisan(); $("smRekap").innerHTML = rekapS(); tampilS(ramai(), ketS(), true); if (document.activeElement === document.body) tb.focus({ preventScroll: true });
  };
}
function simulasi(id) {
  const m = semuaPeta(id); if (!m) { Stadion.pasang(""); isi.innerHTML = `<p class="kosong">This match is no longer listed.<br><br><a class="btn" href="${Alamat.ke("simulasi")}">Back to the simulator</a></p>`; return; }
  const T = Alat.tabel(m.lh, m.la), B = Alat.banyak(T, 10000), mx = B.skor[0][1], mt = Math.max(...B.total), brs = (t, p, x) => `<div class="bs"><span>${t}</span><i><u style="width:${p / x * 100}%"></u></i><b>${pc(p, 1)}</b></div>`;
  isi.innerHTML = `<article class="laga sim" ${klub(m)}><section class="hero simh"><p class="kick"><img src="/s/logo/liga_${m.lg}.png" alt="">${LIGA[m.lg]}<span>${fHari.format(new Date(m.start))}, ${jam(new Date(m.start))}</span></p>
  <div class="papan" aria-live="polite"><div>${lencana(m, "home")}<strong>${esc(m.home)}</strong></div><b id="smSkor">0 – 0</b><div>${lencana(m, "away")}<strong>${esc(m.away)}</strong></div><span id="smMenit">Ready</span><div class="wkt"><i id="smBar"></i></div><ol id="smGol"></ol></div>
  <div class="ktl"><button class="btn" id="smMain">Start simulation</button><button class="btn polos" id="smCepat" aria-pressed="false">4× speed</button><button class="btn polos" id="smAkhir" disabled>Skip to full time</button><button class="btn polos" id="smKam">Camera: sideline</button></div>
  <p class="ptj"><span>Drag the ball towards a goal to shoot. Drag the pitch to turn the camera.</span><b id="smMu" role="status"></b></p><div class="slot"></div><strong id="smSorak" aria-hidden="true">GOAL!</strong><i id="smArah" hidden></i><button id="smBola" aria-label="Ball. Left or right arrow to shoot at a goal"></button></section>
  <div class="geser"><a href="${Alamat.ke("simulasi")}">‹ All matches</a><a href="${Alamat.laga(m)}">Match analysis ›</a></div>
  <h2>If this match were played 10,000 times <small>just drawn from the model's chances</small></h2><div class="srt"><section class="panel"><h3>Who wins</h3>${[m.home, "Draw", m.away].map((t, i) => brs(esc(t), B.p[i], Math.max(...B.p))).join("")}</section><section class="panel"><h3>Most common scores</h3>${B.skor.slice(0, 6).map(([k, p]) => brs(k, p, mx)).join("")}</section><section class="panel"><h3>Total goals</h3>${B.total.map((p, i) => brs(i === 6 ? "6+ goals" : jm(i, "goal"), p, mt)).join("")}</section></div>
  <p class="catat">Average goals according to the model: ${esc(m.home)} ${des(m.lh)}, ${esc(m.away)} ${des(m.la)}. Goal minutes are random and just for show. Goals from your own shots are counted separately and do not change the simulated score.</p></article>`;
  Stadion.pasang("lapangan", isi.querySelector(".laga")); const ini = ++putarSim; let cepat = false, jln = null, mu = [0, 0], kam = 0;
  const catatMu = () => { $("smMu").textContent = `Your goals: ${mu[0]} from ${jm(mu[1], "shot")}`; };
  const J = Bola.pasang(isi.querySelector(".simh"), { bola: $("smBola"), arah: $("smArah") }, { tendang() { mu[1]++; catatMu(); }, gol(s, oleh) { if (oleh === "kamu") { mu[0]++; catatMu(); } const e = $("smSorak"); if (e && oleh !== "oper") e.animate([{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "none", offset: .25 }, { opacity: 1, offset: .75 }, { opacity: 0, transform: "scale(1.1)" }], { duration: 1500, easing: "cubic-bezier(.16,1,.3,1)" }); } });
  $("smKam").onclick = () => { kam = (kam + 1) % 3; J.kamera(kam); $("smKam").textContent = `Camera: ${["sideline", "behind the ball", "aerial"][kam]}`; };
  const akhiri = () => { jln = null; J.jalan = false; $("smMain").textContent = "Play again"; $("smMain").disabled = false; $("smAkhir").disabled = true; $("smMenit").textContent = "Full time"; };
  const gambar = (S, mnt) => { const L = S.gol.filter(g => g.menit <= mnt); $("smSkor").textContent = `${L.filter(g => g.s === "home").length} – ${L.filter(g => g.s === "away").length}`; $("smMenit").textContent = `${Math.min(90, Math.floor(mnt))}'`; $("smBar").style.width = `${Math.min(100, mnt / .9)}%`; if (L.length !== S.tampil) { const naik = L.length > S.tampil; S.tampil = L.length; $("smGol").innerHTML = L.map(g => `<li class="${g.s}"><b>${g.menit}'</b> Goal: ${esc(m[g.s])}</li>`).join(""); if (naik && !Gerak.diam.matches) $("smSkor").animate([{ transform: "scale(1.5)", color: "#ffd36a" }, { transform: "none" }], { duration: 600, easing: "cubic-bezier(.16,1,.3,1)" }); } };
  $("smMain").onclick = () => { const skor = Alat.undi(T), S = { gol: Alat.gol(skor), tampil: -1, mnt: 0 }; hasilSim[id] = skor; jln = S; J.ulang(); J.jalan = true; $("smMain").disabled = true; $("smMain").textContent = "Playing"; $("smAkhir").disabled = false; let lama = performance.now(); if (Gerak.diam.matches) S.mnt = 90;
    const f = t => { if (jln !== S || ini !== putarSim || !$("smSkor")) return; S.mnt += Math.min(200, Math.max(0, t - lama)) / 1000 * (cepat ? 36 : 9); lama = t; const g = S.gol.find(g => !g.tembak && g.menit > S.mnt && g.menit <= S.mnt + .7 * (cepat ? 36 : 9)); if (g) { g.tembak = true; J.tembak(g.s, Math.max(.3, (g.menit - S.mnt) / (cepat ? 36 : 9))); } gambar(S, S.mnt); if (S.mnt >= 90) return akhiri(); requestAnimationFrame(f); }; requestAnimationFrame(f); };
  $("smCepat").onclick = e => { cepat = !cepat; e.currentTarget.setAttribute("aria-pressed", cepat); }; $("smAkhir").onclick = () => { if (jln) jln.mnt = 90; };
}

// ---- data tim
let dt = { lg: "", bagian: "musim", k: "pts", naik: false, tim: "", teks: "" };
const KOLT = { pts: [Gambar.EN ? "Points" : "Poin", 0, 1], ppg: ["Points/match", 2, 1], gf: ["Goals", 2, 1], ga: ["Conceded", 2, -1], xg: ["xG", 2, 1], xga: ["xG against", 2, -1], sh: ["Shots", 1, 1], sot: ["On target", 1, 1], ck: ["Corners", 1, 1], kk: ["Yellow cards", 1, -1], o25: ["3+ goals", "%", 0], btts: ["Both score", "%", 0] };
const RENTANG = { musim: "This season", l10: "Last 10", kandang: "Home", tandang: "Away" };
const TRENT = { "over 2.5 gol": "3 or more goals", "under 2.5 gol": "2 goals or fewer" };
const barisT = () => Object.entries(D.tim).filter(([k]) => k.startsWith(dt.lg + "|")).map(([k, t]) => { const s = t[dt.bagian] || {}, n = s.n || 0, r = x => x == null || !n ? null : x / n; return { t, nama: k.slice(dt.lg.length + 1), n, msk: [s.m, s.s, s.k], ppg: n ? (3 * s.m + s.s) / n : null, gf: s.gf, ga: s.ga, xg: s.xg, xga: s.xga, sh: r(s.sh), sot: r(s.sot), ck: s.ck, kk: s.kk, o25: r(s.o25), btts: r(s.btts) }; }).filter(x => x.n);
const nilaiT = (v, k) => v == null ? "–" : KOLT[k][1] === "%" ? pc(v) : des(v, KOLT[k][1]);
// peringkat di liga (1 = terbaik) dan panjang bar (terbaik = penuh)
const urutT = (L, x, k) => { const a = KOLT[k][2], V = L.map(y => y[k]).filter(v => v != null); if (x[k] == null) return null; const lo = Math.min(...V), hi = Math.max(...V), p = hi > lo ? (x[k] - lo) / (hi - lo) : 1; return [V.filter(v => (v - x[k]) * a > 1e-9).length + 1, a < 0 ? 1 - p : p]; };
const duoT = n => ({ lg: dt.lg, home: n, away: n });
// popup satu laga dari 5 laga terakhir (dibuka dari huruf M/S/K di tabel dan profil)
const formT = (t, n) => { const L = t.l5.slice(-5); return L.map((l, i) => `<button class="f ${l.h}" data-lm="${i}" data-nm="${esc(n)}" aria-haspopup="dialog" aria-label="${esc(`${n} ${l.skor} ${klubCsv(dt.lg, l.lawan)[1]}`)}">${HU[l.h]}</button>`).join(""); };
// satu laga dilihat dari tuan rumah: H dan A = [nama, logo, gol]
function laga5(n, i) {
  const L = D.tim[`${dt.lg}|${n}`].l5.slice(-5), l = L[i], w = klubCsv(dt.lg, l.lawan), [a, b] = l.skor.split("-"), kiri = [n, lencana(duoT(n), "home"), a], kanan = [w[1], logoCsv(dt.lg, l.lawan), b];
  return { L, l, w, H: l.kd ? kiri : kanan, A: l.kd ? kanan : kiri };
}
// ringkasan kecil saat kursor (atau tombol Tab) ada di huruf; di layar sentuh langsung popup lengkap
const tutupTip = () => { if ($("tipM")) $("tipM").hidden = true; };
function tipLaga(b) {
  let e = $("tipM"); const { l, H, A } = laga5(b.dataset.nm, +b.dataset.lm);
  if (!e) { e = document.createElement("div"); e.id = "tipM"; e.setAttribute("aria-hidden", "true"); document.body.append(e); addEventListener("scroll", tutupTip, { passive: true, capture: true }); addEventListener("pindah", tutupTip); addEventListener("keydown", x => { if (x.key === "Escape") tutupTip(); }); }
  e.innerHTML = `<small>${fUtc.format(new Date(l.tgl))}</small>${[H, A].map(([n, g, s], k) => `<p class="${+s > +[A, H][k][2] ? "unggul" : ""}">${g}<span>${esc(n)}</span><b>${s}</b></p>`).join("")}`;
  e.hidden = false; const r = b.getBoundingClientRect(), w = e.offsetWidth, h = e.offsetHeight, atas = r.top - h - 10 > 70, x = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, r.left + r.width / 2 - w / 2));
  e.style.left = `${x}px`; e.style.top = `${atas ? r.top - h - 10 : r.bottom + 10}px`; e.classList.toggle("bwh", !atas); e.style.setProperty("--x", `${r.left + r.width / 2 - x}px`);
}
function bukaLaga(n, i) {
  tutupTip(); let d = $("dlM"); const { L, l, w, H, A } = laga5(n, i);
  if (!d) {
    d = document.createElement("dialog"); d.id = "dlM"; d.setAttribute("aria-labelledby", "lmJ"); document.body.append(d);
    d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-tutup]")) d.close(); }); addEventListener("pindah", () => { if (d.open) d.close(); });
  }
  const S = ST5.filter(([k]) => l.st?.[k]), f = (k, x) => k === "xg" ? des(x) : x, hasil = { M: `${n} won`, S: "Draw", K: `${w[1]} won` }[l.h];
  d.innerHTML = `<div class="lmI"><header><h2 id="lmJ">Last 5 matches <span>${esc(n)}</span></h2><button data-tutup aria-label="Close">✕</button></header>
  <div class="lmP" role="group" aria-label="Choose a match">${L.map((x, k) => `<button data-lp="${k}" aria-pressed="${k === i}"><span class="f ${x.h}">${HU[x.h]}</span><small>${fUtc.format(new Date(x.tgl))}</small></button>`).join("")}</div>
  <div class="skS" ${klub({ lg: dt.lg, home: H[0], away: A[0] })}><small>${LIGA[dt.lg]} · ${fUtc.format(new Date(l.tgl))}</small><span>${H[1]}<strong>${esc(H[0])}</strong></span><b>${H[2]}-${A[2]}</b><span>${A[1]}<strong>${esc(A[0])}</strong></span></div>
  <p class="lmH ${l.h}">${esc(hasil)}</p>
  ${S.length ? `<div class="st5">${S.map(([k, j]) => { const [x, y] = l.kd ? l.st[k] : [l.st[k][1], l.st[k][0]]; return `<div><b>${f(k, x)}</b><span>${j}</span><b>${f(k, y)}</b><i class="${x + y ? "" : "nol"}"><u style="width:${x + y ? x / (x + y) * 100 : 50}%"></u></i></div>`; }).join("")}</div>` : `<p class="catat">No stats for this match yet.</p>`}<p class="catat">League matches only, cups not included.</p></div>`;
  Gerak.warnai(d); if (!d.open) d.showModal();
  d.querySelectorAll("[data-lp]").forEach(x => x.onclick = () => { bukaLaga(n, +x.dataset.lp); d.querySelector(`[data-lp="${x.dataset.lp}"]`).focus({ preventScroll: true }); });
}
function profilT(L, x) {
  const t = x.t, m = (D.liga[dt.lg]?.matches || []).filter(m => (m.home === x.nama || m.away === x.nama) && new Date(m.start) > new Date()).sort((a, b) => a.start.localeCompare(b.start))[0], G = t.gm.slice(-10), tg = i => Math.max(1, ...G.map(g => Math.min(g[i], 5))) * 9 + 2;
  return `<section class="pft" aria-label="Team profile"><div class="kpT">${lencana(duoT(x.nama), "home")}<div><h2>${esc(x.nama)}</h2><p>${dt.bagian === "musim" ? `Ranked ${x.pk} · ` : ""}${x.msk[0]} won, ${x.msk[1]} drawn, ${x.msk[2]} lost</p></div><b class="ppT">${des(x.ppg)}<small>points/match</small></b>${Favorit.tombol(`${dt.lg}|${x.nama}`)}</div>
  <div class="btT">${["gf", "ga", "xg", "xga", "sot", "ck"].map(k => { const u = urutT(L, x, k); return `<div><span>${KOLT[k][0]}</span><i><u data-g="b${k}" style="width:${u ? Math.max(4, u[1] * 100) : 0}%"></u></i><b>${nilaiT(x[k], k)}</b><small>${u ? `#${u[0]}` : ""}</small></div>`; }).join("")}</div>
  <div class="glT"><div><h3>Goals, last 10 matches</h3><span class="gT" role="img" aria-label="${G.map(g => `${g[0]}-${g[1]}`).join(", ")}">${G.map(([a, b]) => `<span style="grid-template-rows:${tg(0)}px ${tg(1)}px"><u style="height:${Math.min(a, 5) * 9 + 2}px"></u><s style="height:${Math.min(b, 5) * 9 + 2}px"></s></span>`).join("")}</span><small>Top scored, bottom conceded</small></div><div><h3>Last 5 matches</h3><p class="fmT">${formT(t, x.nama)}</p>${t.tren?.[0] ? `<small>${esc(TRENT[t.tren[0].teks] || t.tren[0].teks)}: ${t.tren[0].n} of ${t.tren[0].dari} matches</small>` : ""}</div></div>
  ${m ? `<a class="brT" href="${Alamat.laga(m)}" data-m="${esc(m.id)}"><span>Next match</span><strong>${lencana(m, "home")}${esc(m.home)} vs ${lencana(m, "away")}${esc(m.away)}</strong><span aria-hidden="true">›</span></a>` : ""}</section>`;
}
// peta: kanan = lebih banyak mencipta peluang, atas = lebih sedikit memberi peluang
function petaT(L) {
  const X = L.filter(x => x.xg != null && x.xga != null); if (X.length < 4) return "";
  const rg = k => { const v = X.map(x => x[k]), a = Math.min(...v), b = Math.max(...v), s = (b - a) * .09 || .1; return [a - s, b + s]; }, [a, b] = rg("xg"), [c, d] = rg("xga"), rt = k => X.reduce((s, x) => s + x[k], 0) / X.length, px = v => (v - a) / (b - a) * 100, py = v => (v - c) / (d - c) * 100;
  return `<section class="ptT"><h2>Strength map <small>tap a logo to open the team</small></h2><div class="bdT"><div class="isT"><i class="gx" style="left:${px(rt("xg"))}%"></i><i class="gy" style="top:${py(rt("xga"))}%"></i>${X.map(x => `<button data-tm="${esc(x.nama)}" data-g="p${esc(x.nama)}" aria-pressed="${x.nama === dt.tim}" aria-label="${esc(x.nama)}, xG ${des(x.xg)}, xG against ${des(x.xga)}" title="${esc(x.nama)}" style="left:${px(x.xg)}%;top:${py(x.xga)}%">${lencana(duoT(x.nama), "home")}</button>`).join("")}</div><span class="s1">Solid, lacks goals</span><span class="s2">Sharp and solid</span><span class="s3">Struggling</span><span class="s4">Sharp but open</span></div><p class="smT"><span>Further right: creates more chances</span><span>Further up: allows fewer chances</span></p></section>`;
}
function dataTim() {
  const ada = Object.keys(LIGA).filter(l => Object.keys(D.tim).some(k => k.startsWith(l + "|"))); if (!ada.includes(dt.lg)) dt.lg = ada[0];
  const L = Live.klasemen(barisT(), dt.lg, dt.bagian === "musim"), panah = dt.bagian === "musim" && dt.k === "pts" && !dt.naik, batas = Object.fromEntries(Object.keys(KOLT).map(k => { const v = L.map(x => x[k]).filter(x => x != null).sort((a, b) => a - b); return [k, [v[Math.floor(v.length / 4)], v[Math.ceil(v.length * 3 / 4) - 1], v[0], v.at(-1)]]; }));
  if (!L.some(x => x.nama === dt.tim)) dt.tim = L.find(x => x.pk === 1).nama;
  L.sort((a, b) => (dt.k === "nama" ? a.nama.localeCompare(b.nama) : (a[dt.k] ?? -1) - (b[dt.k] ?? -1)) * (dt.naik ? 1 : -1) || a.pk - b.pk);
  const th = (k, t) => `<th aria-sort="${dt.k === k ? dt.naik ? "ascending" : "descending" : "none"}"><button data-kt="${k}">${t}</button></th>`, sel = (x, k) => { const v = x[k], arah = KOLT[k][2], [lo, hi, mn, mx] = batas[k]; if (v == null) return "<td>–</td>"; const b = arah && lo < hi ? (v >= hi ? arah : v <= lo ? -arah : 0) : 0; return `<td class="${b > 0 ? "bagus" : b < 0 ? "jelek" : ""}${dt.k === k ? " pil" : ""}">${nilaiT(v, k)}${dt.k === k ? `<i style="width:${mx > mn ? 12 + (v - mn) / (mx - mn) * 88 : 100}%"></i>` : ""}</td>`; };
  const rata = k => { const v = L.map(x => x[k]).filter(x => x != null); return v.reduce((a, b) => a + b, 0) / v.length; }, x = L.find(x => x.nama === dt.tim), f = document.activeElement?.dataset || {}, geser = isi.querySelector(".tb")?.scrollLeft || 0, geserL = isi.querySelector(".rlT")?.scrollLeft || 0, dulu = new Map([...isi.querySelectorAll("[data-g]")].map(e => [e.dataset.g, e.style.cssText]));
  isi.innerHTML = `<div class="alat dtm"><h1>Team stats</h1><p class="sub">Pick a league, then tap a team to see its strengths and weaknesses. Tap a W, D or L to see the opponent and the score.</p>
  <div class="rlT" role="group" aria-label="League">${ada.map(l => `<button data-lgt="${l}" aria-pressed="${l === dt.lg}"><span><img src="/s/logo/liga_${l}.png" alt=""></span>${LIGA[l]}${Live.diLiga(l)}</button>`).join("")}</div>
  <div class="pgT" ${klub(duoT(dt.tim))}><header><img src="/s/logo/liga_${dt.lg}.png" alt=""><strong>${LIGA[dt.lg]}</strong><dl><div><dt>Goals per match</dt><dd>${des(rata("gf") + rata("ga"))}</dd></div><div><dt>3+ goal matches</dt><dd>${pc(rata("o25"))}</dd></div><div><dt>Both teams score</dt><dd>${pc(rata("btts"))}</dd></div></dl></header>${profilT(L, x)}${petaT(L)}</div>
  <div class="atP atT"><div class="hsW rgT"><h3>Match range</h3><div role="group" aria-label="Match range">${Object.entries(RENTANG).map(([k, t]) => { const y = x.t[k]; return `<button data-bg="${k}" aria-pressed="${dt.bagian === k}"><b>${t}</b><small>${y?.n ? `${des((3 * y.m + y.s) / y.n)} points/match` : "–"}</small></button>`; }).join("")}</div></div>
  <div class="crW"><h3>Find a team</h3><label class="cr"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16 16l5 5"/></svg><input id="cT" type="search" placeholder="Search a team" value="${esc(dt.teks)}" aria-label="Search a team"></label></div></div>
  <div class="panel gulir tb tt"><table><thead><tr><th>#</th>${th("nama", "Team")}<th>Last 5</th><th>W-D-L</th>${Object.entries(KOLT).map(([k, [t]]) => th(k, t)).join("")}</tr></thead><tbody>${L.map((x, i) => `<tr ${klub(duoT(x.nama))} data-br="${esc(x.nama.toLowerCase())}" class="${x.nama === dt.tim ? "dipilih" : ""}"><td>${i + 1}${panah ? Live.panah(x) : ""}</td><td><button class="nt" data-tm="${esc(x.nama)}" data-gulir>${lencana(duoT(x.nama), "home")}${esc(x.nama)}</button>${Live.lencanaT(x)}</td><td class="fmT">${formT(x.t, x.nama)}</td><td>${x.msk.join("-")}</td>${Object.keys(KOLT).map(k => sel(x, k)).join("")}</tr>`).join("")}</tbody></table><p class="kosong" id="ksT" hidden>No team with that name in this league.</p></div>
  <p class="catat">Figures are averages per league match. Green = best quarter of the league, red = bottom quarter. Home and away use the last 10 matches there, which may include last season. Data updated ${waktu(D.dibuat)} and can lag a few days behind the latest matches.</p></div>`;
  isi.querySelector(".tb").scrollLeft = geser; const rl = isi.querySelector(".rlT"), pl = rl.querySelector("[aria-pressed=true]"); rl.scrollLeft = geserL; if (pl.offsetLeft < rl.scrollLeft || pl.offsetLeft + pl.offsetWidth > rl.scrollLeft + rl.clientWidth) rl.scrollLeft = pl.offsetLeft - 16;
  // logo di peta dan bar bergeser dari posisi lamanya
  const gr = [...isi.querySelectorAll("[data-g]")].filter(e => dulu.has(e.dataset.g)).map(e => [e, e.style.cssText]); for (const [e] of gr) e.style.cssText = dulu.get(e.dataset.g); if (gr.length) { void isi.offsetWidth; for (const [e, s] of gr) { e.classList.add("jln"); e.style.cssText = s; } }
  const cariT = () => { const t = dt.teks.trim().toLowerCase(); let n = 0; isi.querySelectorAll("[data-br]").forEach(r => { r.hidden = !r.dataset.br.includes(t); n += !r.hidden; }); $("ksT").hidden = n > 0; }; cariT(); $("cT").oninput = e => { dt.teks = e.target.value; cariT(); };
  const ulang = (x, q) => { Object.assign(dt, x); dataTim(); if (q) isi.querySelector(q)?.focus({ preventScroll: true }); };
  isi.querySelectorAll("[data-lgt]").forEach(b => b.onclick = () => ulang({ lg: b.dataset.lgt, tim: "", teks: "" }, `[data-lgt="${b.dataset.lgt}"]`));
  isi.querySelector("[data-fv]").onclick = e => { Favorit.ganti(e.currentTarget.dataset.fv); ulang({}, "[data-fv]"); };
  isi.querySelectorAll("[data-bg]").forEach(b => b.onclick = () => ulang({ bagian: b.dataset.bg }, `[data-bg="${b.dataset.bg}"]`));
  isi.querySelectorAll("[data-kt]").forEach(b => b.onclick = () => { const k = b.dataset.kt; ulang({ naik: dt.k === k ? !dt.naik : k === "nama" || KOLT[k][2] < 0, k }, `[data-kt="${k}"]`); });
  isi.querySelectorAll("[data-lm]").forEach(b => {
    b.onclick = () => bukaLaga(b.dataset.nm, +b.dataset.lm); b.onpointerenter = e => { if (e.pointerType === "mouse") tipLaga(b); }; b.onpointerleave = tutupTip;
    b.onfocus = () => { if (b.matches(":focus-visible")) tipLaga(b); }; b.onblur = tutupTip;
  });
  isi.querySelectorAll("[data-tm]").forEach(b => b.onclick = () => { const g = "gulir" in b.dataset; ulang({ tim: b.dataset.tm }, `${g ? ".tt" : ".ptT"} [data-tm="${CSS.escape(b.dataset.tm)}"]`); if (g) isi.querySelector(".pgT").scrollIntoView({ block: "start", behavior: Gerak.diam.matches ? "auto" : "smooth" }); });
}

// gambar ulang karena skor berubah: ketikan dan tombol yang sedang dipilih tidak terputus
function segarT() {
  const e = document.activeElement, d = isi.contains(e) ? Object.entries(e.dataset).find(([k]) => k !== "gulir") : null, ketik = e?.id === "cT" ? [e.selectionStart, e.selectionEnd] : null; dataTim();
  if (ketik) { $("cT").focus({ preventScroll: true }); $("cT").setSelectionRange(...ketik); } else if (d) isi.querySelector(`${"gulir" in e.dataset ? ".tt " : ""}[data-${d[0]}="${CSS.escape(d[1])}"]`)?.focus({ preventScroll: true });
}

// ---- halaman depan: gambar, kartu contoh, dan laga yang dibongkar
const GBR_CARA = [
  `<svg viewBox="0 0 200 110" aria-hidden="true"><path d="M22 92V62M46 92V40M70 92V52M94 92V24" class="ti"/><path d="M118 92V12" class="pn"/><path d="M142 92V46M166 92V34" class="ti"/></svg>`,
  `<svg viewBox="0 0 200 110" aria-hidden="true"><path d="M20 14C80 14 90 55 132 55M20 41C70 41 90 55 132 55M20 69C70 69 90 55 132 55M20 96C80 96 90 55 132 55" class="gr"/><circle cx="20" cy="14" r="6"/><circle cx="20" cy="41" r="6"/><circle cx="20" cy="69" r="6"/><circle cx="20" cy="96" r="6"/><circle cx="154" cy="55" r="22" class="pt"/><path d="M154 41a14 14 0 1 1-13 9" class="pn"/></svg>`,
  `<svg viewBox="0 0 200 110" aria-hidden="true"><rect x="46" y="46" width="66" height="50" rx="10" class="tk"/><path d="M60 46V34a19 19 0 0 1 38 0v12" class="gr"/><circle cx="136" cy="44" r="24" class="hj"/><path d="M125 44l8 8 14-16" class="ck"/></svg>`,
];
function kartuC({ m, q, r }) {
  const t = Alat.tim(q), maks = Math.max(1, ...r.batang.map(x => Math.abs(x[0])));
  return `<a class="panel kkD" ${klub(m)} href="${Alamat.laga(m)}" data-m="${esc(m.id)}"><span class="lgK">${t ? lencana(m, t) : lencana(m, "home") + lencana(m, "away")}</span><b class="psK">${pc(q.p)}</b><strong>${esc(q.pick)}</strong><small>${esc(m.home)} vs ${esc(m.away)}<br>${fPdk.format(new Date(m.start))} ${jam(new Date(m.start))} · ${LIGA[m.lg]}</small>
  <span class="g10" aria-hidden="true">${r.batang.map(([v, d]) => `<u class="${d > 0 ? "o" : d < 0 ? "x" : ""}" style="height:${12 + Math.abs(v) / maks * 88}%"></u>`).join("")}</span><span class="rkK"><span><i>${t ? "Last 10 matches" : "Last 10 of each team"}</i><b>${r.l10.x}/${r.l10.n}</b></span><span><i>This season</i><b>${r.mus.x}/${r.mus.n}</b></span><span><i>Head to head</i><b>${r.h2h.x}/${r.h2h.n}</b></span></span></a>`;
}
// peta peluang skor dan perbandingan dua tim. Tombolnya benar-benar mengundi 10.000 laga dari tabel yang sama
let putarLab = 0;
function bongkar(m) {
  const T = Alat.tabel(m.lh, m.la), N = 6, G = T.filter(([x, y]) => x < N && y < N), maks = Math.max(...G.map(x => x[2])), S = ["home", "away"].map(s => tim(m, s)?.musim), jumlah = f => T.reduce((j, x) => j + (f(x) ? x[2] : 0), 0), P = [jumlah(([x, y]) => x > y), jumlah(([x, y]) => x === y), jumlah(([x, y]) => x < y)], terus = ++putarLab;
  const baris = [["Goals", "gf"], ["Conceded", "ga"], ["xG", "xg"], ["Corners", "ck"], ["Yellow cards", "kk"]].filter(([, k]) => S.every(x => x?.n && x[k] != null)).map(([t, k]) => { const v = S.map(x => x[k]), b = Math.max(...v, .01), u = +v[0].toFixed(1) === +v[1].toFixed(1) ? -1 : (v[0] > v[1]) === !["ga", "kk"].includes(k) ? 0 : 1;
    return `<li><b class="${u === 0 ? "u" : ""}">${des(v[0], 1)}</b><i><u style="width:${v[0] / b * 100}%"></u></i><span>${t}</span><i><u style="width:${v[1] / b * 100}%"></u></i><b class="${u === 1 ? "u" : ""}">${des(v[1], 1)}</b></li>`; }).join("");
  $("lbI").innerHTML = `<div class="lbG" ${klub(m)}><div class="panel ptD"><h3>Play the match 10,000 times</h3><p>${esc(m.home)} vs ${esc(m.away)}, most common scores: <b id="lbT"></b></p>
  <div class="ptG"><span class="sbA">${lencana(m, "away")}${esc(m.away)}</span><span class="sbH">${lencana(m, "home")}<em>${esc(m.home)}</em></span><div class="ktD" aria-hidden="true"><i></i>${[0, 1, 2, 3, 4, 5].map(y => `<i>${y}</i>`).join("")}${[0, 1, 2, 3, 4, 5].map(x => `<i>${x}</i>${G.filter(g => g[0] === x).map(([, y]) => `<span class="${x > y ? "h" : x < y ? "a" : "s"}" data-s="${x}-${y}"></span>`).join("")}`).join("")}</div></div>
  <div class="hsD"><span class="h"><b></b><small>${esc(m.home)}</small></span><span class="s"><b></b><small>Draw</small></span><span class="a"><b></b><small>${esc(m.away)}</small></span></div>
  <div class="akD"><button class="btn" id="lbM">Play 10,000 times</button><p role="status" id="lbS">The model's chance for each score</p><a class="tautan" href="${Alamat.ke("simulasi")}">Open the simulator ›</a></div></div>
  <div class="panel bdD"><h3>Compare team stats</h3><p>Goals, xG, shots, corners and cards for ${Object.keys(D.tim).length} teams.</p><header><span>${lencana(m, "home")}<b>${esc(m.home)}</b></span><span>${lencana(m, "away")}<b>${esc(m.away)}</b></span></header>${baris ? `<ul>${baris}</ul><small>Averages per match this season. Green is better.</small>` : `<p class="kosong">Not enough data this season for both teams.</p>`}<a class="tautan" href="${Alamat.ke("tim")}">Open team stats ›</a></div></div>`;
  const sel = Object.fromEntries([...$("lbI").querySelectorAll("[data-s]")].map(e => [e.dataset.s, e])), hs = [...$("lbI").querySelectorAll(".hsD>span")];
  const isiP = (f, p, puncak) => { for (const [k, e] of Object.entries(sel)) { const v = f(k); e.textContent = v >= .0005 ? pc(v, 1) : ""; e.style.setProperty("--p", Math.min(1, v / maks).toFixed(3)); } hs.forEach((e, i) => { e.style.flexGrow = Math.max(.12, p[i]); e.firstChild.textContent = pc(p[i]); }); const t = Object.keys(sel).sort((a, b) => f(b) - f(a)); t.forEach((k, i) => sel[k].classList.toggle("pc", puncak && !i)); $("lbT").textContent = t.slice(0, 3).join(", "); };
  const awal = Object.fromEntries(G.map(([x, y, p]) => [`${x}-${y}`, p])); isiP(k => awal[k], P, true);
  $("lbM").onclick = () => {
    const tombol = $("lbM"), H = {}, p = [0, 0, 0], total = 10000; let n = 0; tombol.disabled = true;
    const maju = () => {
      if (terus !== putarLab || !tombol.isConnected) return; const ke = Gerak.diam.matches ? total : Math.min(total, n + Math.max(4, Math.round(n * .055)));
      for (; n < ke; n++) { const [x, y] = Alat.undi(T); H[`${x}-${y}`] = (H[`${x}-${y}`] || 0) + 1; p[x > y ? 0 : x === y ? 1 : 2]++; }
      isiP(k => (H[k] || 0) / n, p.map(x => x / n), n === total); if (n < total) { $("lbS").setAttribute("aria-live", "off"); $("lbS").textContent = `${n.toLocaleString(document.documentElement.lang)} matches played`; requestAnimationFrame(maju); } else { $("lbS").removeAttribute("aria-live"); $("lbS").textContent = "All 10,000 matches played"; tombol.disabled = false; tombol.textContent = "Play again"; }
    }; maju();
  };
}
// ---- halaman depan
function depan() {
  const L = sepekan(), m = L[0], merek = document.querySelector(".merek").textContent.trim(), liga = [...new Set(Object.keys(D.liga))].sort((a, b) => Object.keys(LIGA).indexOf(a) - Object.keys(LIGA).indexOf(b));
  const Q = semuaQ().filter(x => x.r.h2h.n >= 3 && x.r.l10.n >= 10 && ["1", "2", "btts"].includes(x.q.mk) || x.q.garis === 2.5 && x.r.h2h.n >= 3).sort((a, b) => b.q.p - a.q.p), jns = new Set(), satu = new Set(), top = Q.filter(x => { const j = JENISQ.hasil(x.q) ? "h" : x.q.mk; return !jns.has(j) && !satu.has(x.m.id) && jns.add(j) && satu.add(x.m.id); }).slice(0, 3);
  isi.innerHTML = `<div class="lp"><section class="film" ${m ? klub(m) : ""}><div class="lengket"><div class="slot"></div>
  <div class="cap c0" data-a="-1" data-b=".12"><h1>Know the match through data</h1><p>Team stats, match chances and simulations for ${liga.length} European leagues.</p><div class="aksi"><a class="btn" href="${Alamat.ke("laga")}">See this week's matches</a><a class="btn polos" href="${Alamat.ke(m ? `simulasi/${m.slug}` : "simulasi")}">Try the simulator</a></div></div>
  <div class="cap kiri" data-a=".2" data-b=".42"><b class="besar">${L.length}</b><strong>matches this week</strong><p>Each one has its own win and draw chances, plus the most likely scores.</p></div>
  <div class="cap kanan" data-a=".48" data-b=".7"><b class="besar">${Object.keys(D.tim).length}</b><strong>teams under the microscope</strong><p>Goals, xG, shots, corners and cards, all from finished matches.</p></div>
  <div class="cap c3" data-a=".84" data-b="2"><b class="besar">10,000 times</b><strong>we replay a single match</strong><p>To see which results come up most often.</p>${m ? `<a class="btn" href="${Alamat.ke(`simulasi/${m.slug}`)}">Play ${esc(m.home)} vs ${esc(m.away)}</a>` : ""}</div>
  ${m ? `<div class="wrn" role="group" aria-label="Change stadium colours">${L.slice(0, 5).map((x, i) => `<button data-wrn="${i}" ${klub(x)} aria-pressed="${!i}" aria-label="${esc(x.home)} vs ${esc(x.away)}">${lencana(x, "home")}${lencana(x, "away")}</button>`).join("")}</div>` : ""}</div></section>
  <div class="bawah lpb"><nav class="lgD" aria-label="Choose a league">${liga.map(l => { const n = L.filter(x => x.lg === l).length; return `<a href="${Alamat.ke(n ? "laga" : "tim")}" data-lgd="${l}"><span><img src="/s/logo/liga_${l}.png" alt="" loading="lazy"></span><b>${LIGA[l]}</b><small>${n ? jm(n) : "Team stats"}</small></a>`; }).join("")}</nav>
  ${top.length ? `<section class="ft"><h2>Find a stat, see its record</h2><p>How often does this team win? Do its matches usually have goals? See the count over the last 10 matches, this season and past meetings.</p><div class="ctD">${top.map(kartuC).join("")}</div><a class="tautan" href="${Alamat.ke("pencari")}">Open the finder ›</a></section>` : ""}
  ${m ? `<section class="ft lbD"><div class="lbK"><h2>Take a match apart</h2><div class="lbP" role="group" aria-label="Choose a match">${L.slice(0, 5).map((x, i) => `<button data-lab="${i}" ${klub(x)} aria-pressed="${!i}" aria-label="${esc(x.home)} vs ${esc(x.away)}">${lencana(x, "home")}${lencana(x, "away")}</button>`).join("")}</div></div><div id="lbI"></div></section>` : ""}
  <section class="ft crD"><h2>Where the numbers come from</h2><ol><li>${GBR_CARA[0]}<b>Team stats</b><span>Goals, xG, shots, corners and cards are counted from finished league matches.</span></li><li>${GBR_CARA[1]}<b>Match chances</b><span>Distilled from market prices (odds) across many sources, because in our tests they beat team stats alone.</span></li><li>${GBR_CARA[2]}<b>Checked afterwards</b><span>Forecasts are locked before kick-off, then compared with the final score.</span></li></ol></section>
  <section class="ft jjD"><div><h2>We don't hide the misses</h2><p>Wrong forecasts stay on record. In tests on past matches, the most likely result was correct 53% of the time. Football is full of surprises, so read a chance as a chance.</p><div class="aksi"><a class="btn" href="${Alamat.ke("riwayat")}">See the history</a><a class="btn polos" href="${Alamat.ke("laga")}">See this week's matches</a></div></div><figure><div class="ttD" aria-hidden="true">${Array.from({ length: 100 }, (_, i) => `<i style="--i:${i}"${i < 53 ? ' class="o"' : ""}></i>`).join("")}</div><figcaption>Out of 100 matches: <b class="naik">53 correct</b>, <b class="turun">47 missed</b></figcaption></figure></section>
  <footer class="kakiL">${merek}. Football data and stats for information only, not betting advice.</footer></div></div>`;
  $("belakang").innerHTML = `<p class="mrk">${merek.split(" ").slice(0, 2).map(x => `<span>${esc(x)}</span>`).join(" ")}</p>`;
  if (m) Stadion.pasang("film", isi.querySelector(".film")); else Stadion.pasang(""); film();
  isi.querySelectorAll("[data-lgd]").forEach(b => b.onclick = () => { saring = { lg: b.dataset.lgd, hari: "" }; dt.lg = b.dataset.lgd; dt.tim = ""; });
  if (m) { bongkar(m); isi.querySelectorAll("[data-lab]").forEach(b => b.onclick = () => { isi.querySelectorAll("[data-lab]").forEach(x => x.setAttribute("aria-pressed", x === b)); bongkar(L[+b.dataset.lab]); }); }
  // warna stadion berganti mengikuti laga-laga terdekat, berhenti begitu dipilih sendiri
  const W_ = [...isi.querySelectorAll("[data-wrn]")], pilih = i => { W_.forEach((b, k) => b.setAttribute("aria-pressed", k === i)); Stadion.cat = W_[i]; Stadion.baruW = 0; if (!Stadion.raf && Stadion.gl) { Stadion.warna = null; Stadion.gambar(0); } }; let k = 0; clearInterval(jamWarna);
  W_.forEach((b, i) => b.onclick = () => { clearInterval(jamWarna); pilih(i); });
  if (W_.length > 1 && !Gerak.diam.matches) jamWarna = setInterval(() => { if (!W_[0].isConnected) return clearInterval(jamWarna); if (!document.hidden && Stadion.kemajuan < .1 && Stadion.lihat) pilih(k = (k + 1) % W_.length); }, 5000);
}
let jamWarna = 0;
// tulisan di atas stadion muncul bergantian mengikuti gulir
function film() {
  const F = isi.querySelector(".film"); if (!F) return; const r = F.getBoundingClientRect(), diam = r.height <= innerHeight + 9, p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight)));
  F.querySelectorAll(".cap").forEach(c => { const a = +c.dataset.a, b = +c.dataset.b, o = diam ? 1 : Math.max(0, Math.min(1, (p - a) / .06, (b - p) / .06)); c.style.opacity = o; c.style.visibility = o ? "" : "hidden"; c.style.translate = diam ? "" : `0 ${((p < (a + b) / 2 ? 1 : -1) * (1 - o) * 34).toFixed(1)}px`; });
  const n = Math.max(0, 1 - p / .2); document.documentElement.style.setProperty("--mrk", diam ? 1 : n.toFixed(3)); const w = F.querySelector(".wrn"); if (w) { w.style.opacity = diam ? 1 : Math.max(0, 1 - p / .1); w.style.visibility = diam || p < .1 ? "" : "hidden"; }
}
addEventListener("scroll", film, { passive: true }); addEventListener("resize", film);
