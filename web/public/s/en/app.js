"use strict";
// Tampilan saja. Semua peluang dihitung di Python (kartu.py).
let LIGA = {};
// Bahasa: file ini sumbernya (Indonesia); versi Inggris dibuat oleh bahasa.py. Teks dari server berbahasa Indonesia, terjemahannya di TJ.
const TJ = {
  nama: { G1: "Greek Super League", T1: "Turkish Super Lig" },
  tren: { "menang": "won", "kalah": "lost", "tidak terkalahkan": "unbeaten", "tanpa kemenangan": "without a win", "cetak gol": "scored", "kebobolan": "conceded", "kedua tim cetak gol": "both teams scored", "over 2.5 gol": "3 or more goals", "under 2.5 gol": "2 goals or fewer" },
  pick: (m, q) => ({ 1: `${m.home} win`, X: "Draw", 2: `${m.away} win`, home: `${m.home} avoid defeat`, away: `${m.away} avoid defeat`, over: `${Math.ceil(q.garis)} or more goals`, under: `${Math.floor(q.garis)} goals or fewer`, btts: "Both teams score" })[q.mk],
};
const ALAMAT = { laga: "matches", pencari: "finder", simulasi: "simulator", tim: "teams", riwayat: "history", rapor: "accuracy" };      // alamat versi bahasa lain
const $ = document.getElementById.bind(document), isi = $("isi");
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pc = (x, d = 0) => (x * 100).toFixed(d) + "%", sg = (x, d = 1) => (x > 0 ? "+" : "") + pc(x, d), des = (x, d = 2) => x.toFixed(d);
const fmt = o => new Intl.DateTimeFormat("en-GB", o), fUtc = fmt({ day: "numeric", month: "short", timeZone: "UTC" }), fHr = fmt({ weekday: "short" });      // jam mengikuti zona waktu pengunjung; fUtc untuk tanggal tanpa jam
const jm = (n, x = "match") => `${n} ${x}${n === 1 ? "" : x === "match" ? "es" : "s"}`, HU = { M: "W", S: "D", K: "L" };
const fJam = fmt({ hour: "2-digit", minute: "2-digit" }), fHari = fmt({ weekday: "long", day: "numeric", month: "long" }), fPdk = fmt({ weekday: "short", day: "numeric", month: "short" }), fTgl = fmt({ day: "numeric", month: "short" });
const jam = d => fJam.format(d), waktu = s => { const d = new Date(s); return `${fTgl.format(d)} ${jam(d)}`; };
const umur = s => (Date.now() - new Date(s)) / 36e5;
const MUAT = `<div class="muat" role="status"><i></i><i></i><i></i><i></i><span>Loading…</span></div>`;
let D = null, R = null, saring = { lg: "", hari: "" }, urutan = { k: "jam", naik: true }, iSorot = 0, bentuk = "kartu"; try { bentuk = localStorage.getItem("bentuk") || bentuk; } catch { }
;

async function api(url, body) {
  const r = await fetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Error({ 404: "There is no data yet. Please check back later.", 503: "The data can't be read right now. Please try again shortly." }[r.status] || `The server answered with code ${r.status}.`); return d;
}
const tim = (m, s) => D.tim[`${m.lg}|${m[s]}`];
const warna = n => { let h = 7; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 55% 36%)`; };
const kode = (m, s) => {
  const k = x => tim(m, x)?.kode || m[x].replace(/[^\p{L}]/gu, "").slice(0, 3).toUpperCase();
  if (k("home") !== k("away")) return k(s);
  const w = m[s].split(/\s+/); return (w[0][0] + (w[1] || w[0].slice(1)).slice(0, 2)).toUpperCase();
};
const lencana = (m, s) => D.logo[`${m.lg}|${m[s]}`] ? `<span class="lg logo" data-l="${s}"><img src="/s/logo/${esc(D.logo[`${m.lg}|${m[s]}`])}.png" alt="" loading="lazy"></span>` : `<span class="lg" data-l="${s}" style="background:${warna(m[s])}" aria-hidden="true">${esc(kode(m, s))}</span>`;
const klub = m => ["home", "away"].map((s, i) => `data-${"ha"[i]}="${esc(D.logo[`${m.lg}|${m[s]}`] || "")}"`).join(" ");
const barP = p => `<div class="pb" aria-hidden="true">${p.map(x => `<i style="flex-grow:${x}"></i>`).join("")}</div>`;
// laga ini condong ke banyak atau sedikit gol (batas 2.5)
const golP = m => m.over["2.5"] >= .5 ? ["3 or more goals", m.over["2.5"]] : ["2 goals or fewer", 1 - m.over["2.5"]];
const unggul = m => { const i = m.p.indexOf(Math.max(...m.p)); return { i, p: m.p[i], teks: i === 1 ? "Draw" : `${m[i ? "away" : "home"]} win` }; };
const BINTANG = `<svg class="bintang" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z"/></svg>`;
const infoP = m => { const [t, p] = golP(m); return `<footer><span>Draw <b>${pc(m.p[1])}</b></span><span class="tk">${t} <b>${pc(p)}</b></span></footer>`; };
function panelKuat(m) {
  const u = unggul(m), [t, p] = golP(m), n = Math.round(u.p * 10);
  return `<section class="kuat"><h2>${BINTANG}Most likely result</h2><div class="r"><strong>${esc(u.teks)}</strong><b class="hit">${pc(u.p)}</b></div><div class="yakin"><i><u style="width:${u.p * 100}%"></u></i></div><p>Roughly ${n} in 10 matches like this end that way.${u.p < .45 ? " This one is fairly even." : ""}</p><small>Goals lean towards ${t} (${pc(p)}). The most likely score is ${m.skor[0][0]}-${m.skor[0][1]}.</small></section>`;
}
const semua = () => Object.values(D.liga).flatMap(l => l.matches).filter(m => new Date(m.start) > Date.now()).sort((a, b) => a.start.localeCompare(b.start) || a.lg.localeCompare(b.lg) || a.home.localeCompare(b.home));
const PEKAN = 7 * 864e5, kunciHari = d => { const x = new Date(d); return [x.getFullYear(), x.getMonth() + 1, x.getDate()].map(n => String(n).padStart(2, "0")).join("-"); };
const sepekan = () => semua().filter(m => new Date(m.start) - Date.now() < PEKAN);
const tampil = () => sepekan().filter(m => (!saring.lg || m.lg === saring.lg) && (!saring.hari || kunciHari(m.start) === saring.hari));
const dekat = () => { const L = sepekan(); return L.slice(0, 12); };                          // yang bisa digeser di panggung
// 10 laga terakhir: tinggi batang = jumlah gol, hijau = over 2.5
const batang = t => t?.g10?.length ? `<i class="g10" role="img" aria-label="${t.g10.filter(([a, b]) => a + b > 2.5).length} of the last ${t.g10.length} matches had 3 or more goals">${t.g10.map(([a, b]) => `<u class="${a + b > 2.5 ? "o" : ""}" style="height:${Math.min(a + b, 6) / 6 * 100}%" title="${a}-${b}"></u>`).join("")}</i>` : `<i></i>`;

function panggung(putar) {
  const L = dekat(); if (!L.length) { $("belakang").innerHTML = ""; Stadion.pasang(""); return `<section class="panggung sepi"><h1>No matches this week yet</h1></section>`; }
  iSorot = (iSorot + L.length) % L.length; const m = L[iSorot], d = new Date(m.start), q = golP(m);
  const sisi = (s, i) => `<div class="sisi${m.p[i] === Math.max(...m.p) ? " unggul" : ""}">${lencana(m, s)}<strong>${esc(m[s])}</strong><b class="hit">${pc(m.p[i])}</b></div>`;
  const besar = s => `<span style="--n:${Math.max(6, ...m[s].split(/[\s-]+/).map(x => x.length))}">${esc(m[s])}</span>`;
  $("belakang").innerHTML = `<p class="${putar ? putar > 0 ? "kanan" : "kiri" : ""}">${besar("home")}${besar("away")}</p>`;
  return `<section class="panggung" ${klub(m)} aria-label="Next matches"><p class="kick"><img src="/s/logo/liga_${m.lg}.png" alt="">${LIGA[m.lg]}<span>${iSorot ? `Match ${iSorot + 1} of ${L.length}` : "Next match"}</span></p><div class="slot"></div>
  <button class="panah" data-geser="-1" aria-label="Previous match">‹</button><button class="panah" data-geser="1" aria-label="Next match">›</button>
  <div class="hud"><div class="duel">${sisi("home", 0)}<div class="tengah"><time data-mundur="${esc(m.start)}"></time><small>${fPdk.format(d)}, ${jam(d)}</small></div>${sisi("away", 2)}</div>${barP(m.p)}
  <footer><span>Draw <b>${pc(m.p[1])}</b></span><span class="tk">${q[0]} <b>${pc(q[1])}</b></span><a class="btn" data-m="${esc(m.id)}" data-terbang href="#/m/${esc(m.id)}">Step onto the pitch</a></footer></div></section>`;
}
function geserPanggung(n) {
  iSorot += n; const t = document.createElement("div"); t.innerHTML = panggung(n); const lama = isi.querySelector(".panggung"), baru = t.firstElementChild, fokus = document.activeElement?.dataset?.geser;
  lama.replaceWith(baru); if (fokus) baru.querySelector(`[data-geser="${fokus}"]`).focus(); Stadion.pasang("atas", baru, n);
}
// kotak sorotan: hitungan apa adanya dari laga yang sedang ditampilkan
function sorotan(L) {
  const brs = (m, s, a, b, c) => `<a href="#/m/${esc(m.id)}" data-m="${esc(m.id)}">${s ? lencana(m, s) : `<span class="dua">${lencana(m, "home")}${lencana(m, "away")}</span>`}<span><strong>${a}</strong><small>${b}</small></span><b>${c}</b></a>`;
  const kotak = (j, k, X) => X.length ? `<section class="panel sr"><h2>${j}<small>${k}</small></h2>${X.join("")}</section>` : "", nm = m => `${esc(m.home)} vs ${esc(m.away)}`;
  const A = L.map(m => [m, unggul(m)]).filter(x => x[1].i !== 1).sort((a, b) => b[1].p - a[1].p).slice(0, 4).map(([m, q]) => brs(m, q.i ? "away" : "home", esc(m[q.i ? "away" : "home"]), nm(m), pc(q.p)));
  const B = L.map(m => { const h = tim(m, "home")?.l10, a = tim(m, "away")?.l10; return h && a && h.n + a.n >= 16 ? [m, h.o25 + a.o25, h.n + a.n] : null; }).filter(Boolean).sort((a, b) => b[1] / b[2] - a[1] / a[2] || b[0].over["2.5"] - a[0].over["2.5"]).slice(0, 4).map(([m, x, n]) => brs(m, "", nm(m), `Chance of 3+ goals here: ${pc(m.over["2.5"])}`, `${x}/${n}`));
  const lihat = new Set(), C = L.flatMap(m => ["home", "away"].map(s => [m, s, tim(m, s)])).filter(([m, s, t]) => t && !lihat.has(m.lg + m[s]) && lihat.add(m.lg + m[s])).map(([m, s, t]) => [m, s, t, t.l5.reduce((x, y) => x + { M: 3, S: 1, K: 0 }[y.h], 0)]).sort((a, b) => b[3] - a[3] || (b[2].l10.gf - b[2].l10.ga) - (a[2].l10.gf - a[2].l10.ga)).slice(0, 4).map(([m, s, t, p]) => brs(m, s, esc(m[s]), form(t), jm(p, "point")));
  return `<div class="srt">${kotak("Biggest favourites", "chance to win", A)}${kotak("Goals galore", "last 10 matches, 3+ goals", B)}${kotak("In form", "last 5 matches", C)}</div>`;
}
const KOLOM = { jam: ["Time", m => m.start], laga: ["Match", m => m.home], h: ["1", m => m.p[0]], x: ["X", m => m.p[1]], a: ["2", m => m.p[2]], o: ["3+ goals", m => m.over["2.5"]], b: ["Both score", m => m.btts], g: ["Expected goals", m => m.lh + m.la], s: ["Top score", m => m.skor[0][2]] };
function tabel(L) {
  const f = KOLOM[urutan.k][1], X = [...L].sort((a, b) => { const x = f(a), y = f(b); return (typeof x === "string" ? x.localeCompare(y) : x - y) * (urutan.naik ? 1 : -1) || a.start.localeCompare(b.start); });
  return `<div class="panel gulir tb"><table><thead><tr>${Object.entries(KOLOM).map(([k, [t]]) => `<th aria-sort="${urutan.k === k ? urutan.naik ? "ascending" : "descending" : "none"}"><button data-urut="${k}">${t}</button></th>`).join("")}</tr></thead><tbody>${X.map(m => { const d = new Date(m.start), mx = Math.max(...m.p); return `<tr><td>${fHr.format(d)} ${jam(d)}<small class="arti">${LIGA[m.lg]}</small></td><td><a href="#/m/${esc(m.id)}" data-m="${esc(m.id)}">${esc(m.home)}<br>${esc(m.away)}</a></td>${m.p.map(p => `<td class="${p === mx ? "mx" : ""}">${pc(p)}</td>`).join("")}<td>${pc(m.over["2.5"])}</td><td>${pc(m.btts)}</td><td>${des(m.lh + m.la, 1)}</td><td><b class="emas">${m.skor[0][0]}-${m.skor[0][1]}</b> ${pc(m.skor[0][2])}</td></tr>`; }).join("")}</tbody></table></div>`;
}

function daftar() {
  const P = sepekan(), ada = [...new Set(P.map(m => m.lg))].sort((a, b) => Object.keys(LIGA).indexOf(a) - Object.keys(LIGA).indexOf(b));
  const H = [...new Set(P.filter(m => !saring.lg || m.lg === saring.lg).map(m => kunciHari(m.start)))]; if (saring.hari && !H.includes(saring.hari)) saring.hari = ""; if (saring.lg && !ada.includes(saring.lg)) saring.lg = "";
  const L = tampil(), jml = h => P.filter(m => (!saring.lg || m.lg === saring.lg) && (!h || kunciHari(m.start) === h)).length, hariIni = kunciHari(Date.now());
  const chip = (h, a, b) => `<button data-hari="${h}" aria-pressed="${saring.hari === h}"><b>${a}</b><small>${b}</small></button>`;
  let h = `<h1 class="tsb">Matches this week</h1><div class="rlT" role="group" aria-label="League">${[["", "All leagues"], ...ada.map(l => [l, LIGA[l]])].map(([l, t]) => `<button data-lgl="${l}" aria-pressed="${l === saring.lg}"><span class="${l ? "" : "smL"}"><img src="${l ? `/s/logo/liga_${l}.png` : "/s/ikon.svg"}" alt=""></span>${t}</button>`).join("")}</div>
  <div class="atP atL"><div class="wkP hrQ"><h3>Match day</h3><div role="group" aria-label="Pick a day" style="--n:${H.length + 1}">${chip("", "All week", jm(jml("")))}${H.map(k => { const d = new Date(k + "T12:00:00"); return chip(k, k === hariIni ? "Today" : fPdk.format(d), jm(jml(k))); }).join("")}</div></div>
  <div class="hsW rgT"><h3>View</h3><div role="group" aria-label="List style">${[["kartu", "Cards"], ["tabel", "Table"]].map(([k, t]) => `<button data-bentuk="${k}" aria-pressed="${bentuk === k}"><b>${t}</b></button>`).join("")}</div></div></div>`;
  const jalan = Object.values(D.liga).flatMap(l => l.matches).filter(m => { const u = umur(m.start); return u >= 0 && u < 2.2; }).length, W_ = L.map(m => m.waktu).sort(), basi = L.filter(m => new Date(m.start) - Date.now() < 864e5 && umur(m.waktu) > 24).length;
  if (jalan) h += `<a class="panel jalan" href="#/history"><b><i class="denyut"></i>${jm(jalan)} under way</b><span>See scores and forecasts ›</span></a>`;
  if (basi) h += `<p class="awas">The chances for ${jm(basi)} in the next 24 hours were worked out over a day ago. They update automatically every day.</p>`;
  if (umur(D.dibuat) > 48) h += `<p class="awas">Team form data was last updated ${waktu(D.dibuat)}.</p>`;
  if (!L.length) h += `<p class="kosong">No matches for this selection.</p>`; else h += sorotan(L);
  if (L.length && bentuk === "tabel") h += `<h2>All matches <small>tap a column title to sort</small></h2>${tabel(L)}`;
  let hari = "";
  if (bentuk !== "tabel") for (const m of L) {
    const d = new Date(m.start), k = fHari.format(d);
    if (k !== hari) { h += (hari ? "</div>" : "") + `<h2>${k}${hari ? "" : `<small>small bars = goals in the last 10 matches, green = 3 or more</small>`}</h2><div class="daftar">`; hari = k; }
    h += `<a class="panel m" ${klub(m)} data-m="${esc(m.id)}" href="#/m/${esc(m.id)}"><header><span>${jam(d)}</span><span class="nl">${LIGA[m.lg]}<img src="/s/logo/liga_${m.lg}.png" alt="" loading="lazy"></span></header>
    <div class="tim">${lencana(m, "home")}<span>${esc(m.home)}</span>${batang(tim(m, "home"))}<b>${pc(m.p[0])}</b></div><div class="tim">${lencana(m, "away")}<span>${esc(m.away)}</span>${batang(tim(m, "away"))}<b>${pc(m.p[2])}</b></div>
    ${barP(m.p)}${infoP(m)}</a>`;
  }
  h += (hari ? "</div>" : "") + (W_.length ? `<p class="catat kakiO">Chances update automatically. Last update ${waktu(W_.at(-1))}${W_[0] !== W_.at(-1) ? `, oldest ${waktu(W_[0])}` : ""}. Times are in your local time. A chance is not a certainty.</p>` : "");
  const ada_ = isi.querySelector(".panggung ~ .bawah");
  if (ada_) ada_.innerHTML = h; else { isi.innerHTML = panggung(0) + `<div class="bawah">${h}</div>`; Stadion.pasang("atas", isi.querySelector(".panggung[data-h]")); }
}
isi.addEventListener("click", e => {
  const b = e.target.closest("[data-geser],[data-lgl],[data-hari],[data-bentuk],[data-urut]"); if (!b) return; const d = b.dataset;
  if (d.geser) return geserPanggung(+d.geser);
  if (d.lgl != null) saring.lg = d.lgl; else if (d.hari != null) saring.hari = d.hari; else if (d.bentuk) { bentuk = d.bentuk; try { localStorage.setItem("bentuk", bentuk); } catch { } } else urutan = { k: d.urut, naik: urutan.k === d.urut ? !urutan.naik : d.urut === "jam" || d.urut === "laga" };
  const pilih = Object.entries(d)[0], GS = [".bawah .rlT", ".hrQ>div", ".tb"], x = GS.map(k => isi.querySelector(k)?.scrollLeft); daftar(); GS.forEach((k, i) => { const e = isi.querySelector(k); if (e && x[i]) e.scrollLeft = x[i]; });
  isi.querySelector(`[data-${pilih[0]}="${pilih[1]}"]`)?.focus({ preventScroll: true });
});
addEventListener("keydown", e => { const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (n && scrollY < 200 && isi.querySelector(".panggung .panah") && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) && !e.altKey && !e.ctrlKey && !e.metaKey) geserPanggung(n); });

const form = (t, n = 5) => t.l5.slice(-n).map(x => `<span class="f ${x.h}" title="${esc(`${x.skor} vs ${x.lawan} (${x.kd ? "home" : "away"})`)}">${HU[x.h]}</span>`).join("");
// 5 laga terakhir: angka besar = tim ini, angka kecil = lawannya. Ketuk satu laga untuk statistik lengkap.
const ST5 = [["sh", "Shots"], ["sot", "Shots on target"], ["ck", "Corners"], ["xg", "Expected goals (xG)"], ["fl", "Fouls"], ["kk", "Yellow cards"], ["km", "Red cards"]];
// nama di data hasil laga -> logo. E0/E1 digabung karena ada promosi/degradasi; tanpa logo = inisial
let petaCsv = null;
function klubCsv(lg, csv) {
  petaCsv ??= new Map(Object.entries(D.tim).map(([k, t]) => { const [l, n] = k.split("|"); return [`${l}|${t.csv}`, [l, n]]; }));
  return (lg === "E1" ? ["E1", "E0"] : lg === "E0" ? ["E0", "E1"] : [lg]).map(x => petaCsv.get(`${x}|${csv}`)).find(Boolean) || [lg, csv];
}
function logoCsv(lg, csv) { const [l, n] = klubCsv(lg, csv); return lencana({ lg: l, home: n, away: n }, "home"); }
function lima(t, nama, sisi, aktif, lg) {
  const L = t.l5.slice(-5).reverse(), dua = v => v ? `<b>${v[0]}</b><i>${v[1]}</i>` : "<b>–</b>";
  const rata = k => { const x = L.map(l => l.st?.[k]).filter(Boolean); return x.length ? [0, 1].map(i => des(x.reduce((s, v) => s + v[i], 0) / x.length, 1)) : null; };
  const baris = l => {
    const S = ST5.filter(([k]) => l.st?.[k]), f = (k, x) => k === "xg" ? des(x) : x;
    return `<details><summary><span class="f ${l.h}">${HU[l.h]}</span>${logoCsv(lg, l.lawan)}<span class="lw"><strong>${esc(l.lawan)}</strong><small><b>${l.skor}</b> <span>${l.kd ? "home" : "away"}</span>${l.tgl ? ` <span>· ${fUtc.format(new Date(l.tgl))}</span>` : ""}</small></span>${["sh", "sot", "ck"].map(k => `<span class="n">${dua(l.st?.[k])}</span>`).join("")}</summary>
    ${S.length ? `<div class="st5"><p><b>${esc(nama)}</b><b>${esc(l.lawan)}</b></p>${S.map(([k, j]) => { const [a, b] = l.st[k], w = a + b ? a / (a + b) * 100 : 50; return `<div><b>${f(k, a)}</b><span>${j}</span><b>${f(k, b)}</b><i class="${a + b ? "" : "nol"}"><u style="width:${w}%"></u></i></div>`; }).join("")}</div>` : `<p class="catat">No stats for this match yet.</p>`}</details>`;
  };
  return `<div class="l5" data-l5="${sisi}" ${aktif ? "" : "hidden"}><div class="kpl"><span>Opponent</span><span>Shots</span><span>On target</span><span>Corners</span></div>${L.map(baris).join("")}<div class="rt"><span>Average</span>${["sh", "sot", "ck"].map(k => `<span class="n">${dua(rata(k))}</span>`).join("")}</div></div>`;
}
const rek = r => `W${r.m} D${r.s} L${r.k}`;

function kartu(id) {
  let L = tampil(), i = L.findIndex(m => m.id === id);
  if (i < 0) { L = semua(); i = L.findIndex(m => m.id === id); }
  if (i < 0) { const m = semuaPeta(id); if (m) { L = [m]; i = 0; } }                        // sudah mulai: prediksi terakhir sebelum kickoff
  if (i < 0) { isi.innerHTML = `<p class="kosong">This match has started or is no longer listed.<br><br><a class="btn" href="#/matches">Back to the list</a></p>`; $("belakang").innerHTML = ""; Stadion.pasang(""); return; }
  const m = L[i], d = new Date(m.start), mulai = d <= Date.now(), H = tim(m, "home"), A = tim(m, "away"), kh = esc(kode(m, "home")), ka = esc(kode(m, "away")), hn = esc(m.home), an = esc(m.away), pasang = !!(H && A);
  const dua = (x, y) => `<p><span class="kd">${kh}</span> <b>${x}</b> · <span class="kd">${ka}</span> <b>${y}</b></p>`, z = x => x == null ? "–" : des(x);
  const q0 = unggul(m), LK = [["Reading market prices", jm(m.sumber, "source")], ["Estimating goals", `${des(m.lh)} – ${des(m.la)}`], ["Working out the chances", `${pc(m.p[0])} / ${pc(m.p[1])} / ${pc(m.p[2])}`], ["Finding the top score", `${m.skor[0][0]}-${m.skor[0][1]}`]];
  $("belakang").innerHTML = "";
  let h = `<article class="detail laga" ${klub(m)}><section class="hero"><i class="pindai" aria-hidden="true"></i><div class="judul"><p class="kick"><img src="/s/logo/liga_${m.lg}.png" alt="">${LIGA[m.lg]}<span>${fHari.format(d)}, ${jam(d)}</span></p><h1>${lencana(m, "home")}<span>${hn}</span><em>vs</em>${lencana(m, "away")}<span>${an}</span></h1></div><div class="slot"></div>
  <div class="langkah"><h2>How the model reads this match</h2><ol>${LK.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join("")}</ol><p class="akhir">${BINTANG}<span>Most likely<strong>${esc(q0.teks)}</strong></span><b>${pc(q0.p)}</b></p><button class="tautan" id="lewati">Skip animation</button></div></section>
  <div class="geser"><a class="${i ? "" : "mati"}" href="#/m/${esc(L[i - 1]?.id || id)}">‹ Previous</a><a href="#/matches">All matches</a><a class="${i < L.length - 1 ? "" : "mati"}" href="#/m/${esc(L[i + 1]?.id || id)}">Next ›</a></div>${mulai ? `<p class="awas">This match has started. The forecast below is the last one before kick-off. <a href="#/history">See the score in History</a></p>` : ""}`;
  if (!mulai && umur(m.waktu) > 24) h += `<p class="awas">These chances were worked out on ${waktu(m.waktu)}, more than 24 hours ago.</p>`;
  h += `<div class="kolom"><div>${panelKuat(m)}`; let k2 = "";
  if (pasang) k2 += `<div class="fakta panel"><div><span>xG per match*</span>${dua(z(H.l10.xg), z(A.l10.xg))}</div><div><span>Home / away</span>${dua(rek(H.kandang), rek(A.tandang))}</div>
  <div><span>Last 5</span><p class="lima"><span><i class="kd">${kh}</i>${form(H)}</span><span><i class="kd">${ka}</i>${form(A)}</span></p></div></div><p class="catat">W win, D draw, L loss. *Expected goals (xG): the goals their shots would normally produce.</p>`;
  if (pasang) k2 += `<h2>Last 5 matches <small>league only, tap a match for full stats</small></h2><div class="panel pl5"><div class="tab dua5" role="group" aria-label="Pick a team">${[["home", hn], ["away", an]].map(([s, n], k) => `<button data-tim5="${s}" aria-pressed="${!k}">${lencana(m, s)}<span>${n}</span></button>`).join("")}</div>${lima(H, m.home, "home", true, m.lg)}${lima(A, m.away, "away", false, m.lg)}</div><p class="catat">Large numbers belong to the team, small ones to the opponent. Cup matches are not included. Data for this league runs to ${fUtc.format(new Date(Object.entries(D.tim).filter(([k]) => k.startsWith(m.lg + "|")).map(([, t]) => t.akhir).sort().at(-1)))}, so newer matches are not in yet.</p>`;
  h += `<h2>Who wins? <small>worked out ${waktu(m.waktu)}</small></h2><div class="tiga peluang">${[`${hn} win`, "Draw", `${an} win`].map((t, k) => `<div class="panel${m.p[k] === Math.max(...m.p) ? " unggul" : ""}"><b class="hit">${pc(m.p[k])}</b><small>${t}</small></div>`).join("")}</div>
  <h2>Most likely scores</h2><div><div class="panel"><div class="bdr" style="margin-bottom:9px">Chance of each score <small class="kd" style="margin-left:auto">average goals ${des(m.lh)} – ${des(m.la)}</small></div><div class="skor">${m.skor.map(s => `<div><small>${pc(s[2])}</small><i class="balok" style="height:${(s[2] / Math.max(...m.skor.map(x => x[2])) * 96).toFixed(1)}px"></i><b>${s[0]}-${s[1]}</b></div>`).join("")}</div></div></div>
  <p class="catat">Chances are distilled from market prices (odds) across ${jm(m.sumber, "source")}. The team stats on this page are for comparison only and are not part of the calculation.</p>`;
  const g = [...(D.gerak[m.id] || [])]; if (!g.length || new Date(m.waktu) - new Date(g.at(-1)[0]) > 6e4) g.push([m.waktu, ...m.p, m.lh + m.la]);
  if (g.length > 1) {
    const [a, b] = [g[0], g.at(-1)], br = (n, k) => { const s = Math.round((b[k] - a[k]) * 1000) / 10; return `<tr><td>${n}</td><td>${pc(a[k], 1)}</td><td><b>${pc(b[k], 1)}</b></td><td>${s > 0 ? "▲ +" : s < 0 ? "▼ " : ""}${des(s, 1)}</td></tr>`; };
    h += `<h2>How the chances moved</h2><div class="panel"><table class="grk"><tr><th>Chance</th><th>${waktu(a[0])}</th><th>${waktu(b[0])}</th><th>Change</th></tr>${br(hn, 1)}${br("Draw", 2)}${br(an, 3)}<tr><td>Expected goals</td><td>${des(a[4])}</td><td><b>${des(b[4])}</b></td><td>${b[4] > a[4] ? "▲ +" : b[4] < a[4] ? "▼ " : ""}${des(b[4] - a[4])}</td></tr></table></div>`;
  }
  const baris = (j, k, p, t = true) => {
    const x = (n, r, c) => `<div class="jl ${c}">${n}<i><u style="width:${r * 100}%"></u></i></div>`;
    return `<div class="bar"><p>${j}<small>${t ? `${kh} ${H.l10[k]}/${H.l10.n} · ${ka} ${A.l10[k]}/${A.l10.n}` : `Model ${pc(p)}`}</small></p>${t ? x(kh, H.l10[k] / H.l10.n, "") + x(ka, A.l10[k] / A.l10.n, "a") : ""}${x("Model", p, "mo")}</div>`;
  };
  if (pasang) {
    const T = [["home", H], ["away", A]].flatMap(([s, t]) => t.tren.slice(0, 1).map(x => ({ ...x, s }))).sort((a, b) => b.n - a.n), t0 = T[0], t1 = T[1];
    if (t0) k2 += `<h2>Top trends <small>last 10 league matches</small></h2><div class="panel biru"><div class="tren"><span>${esc(m[t0.s])} ${t0.teks}</span><b>${t0.n}/${t0.dari}</b></div><p>${T.map(t => `<b>${esc(m[t.s])}</b>: ${t.teks} in ${t.n} of the last ${t.dari} matches.`).join("<br>")}</p></div>`;
    k2 += `<h2>Results <small>last 10 league matches</small></h2><div class="tiga"><div class="panel"><b>${H.l10.m}/${H.l10.n}</b><small>${hn} wins</small></div><div class="panel"><b>DRAWS</b><small>${kh} ${H.l10.s}/${H.l10.n}<br>${ka} ${A.l10.s}/${A.l10.n}</small></div><div class="panel"><b>${A.l10.m}/${A.l10.n}</b><small>${an} wins</small></div></div>`;
  }
  h += `<h2>Goals and both teams to score</h2>${baris("2 or more goals", "o15", m.over["1.5"], pasang)}${baris("3 or more goals", "o25", m.over["2.5"], pasang)}${baris("4 or more goals", "o35", m.over["3.5"], pasang)}${baris("Both teams score", "btts", m.btts, pasang)}<p class="catat">${pasang ? `${kh} and ${ka}: last 10 league matches. Model: the chance for this match. ` : ""}Vertical line = 50%. For "both teams score", the model usually runs about 2% too low.</p>`;
  if (pasang) {
    const ktk = (j, k, f) => `<div class="panel kiri"><small>${j}</small><p><span class="kd">${kh}</span><b>${H.l10[k] == null ? "–" : f(H.l10[k])}</b></p><p><span class="kd">${ka}</span><b>${A.l10[k] == null ? "–" : f(A.l10[k])}</b></p></div>`;
    k2 += `<h2>Shooting <small>last 10 league matches</small></h2><div class="tiga">${ktk("xG per match", "xg", des)}${ktk("Shots", "sh", String)}${ktk("On target", "sot", String)}</div><h2>Form</h2>`;
    for (const [s, t, v, n] of [["home", H, H.kandang, "Home"], ["away", A, A.tandang, "Away"]]) {
      const pt = t.l5.reduce((x, y) => x + { M: 3, S: 1, K: 0 }[y.h], 0);
      k2 += `<div class="panel"><div class="bdr">${lencana(m, s)}${esc(m[s])}<span>${form(t)}</span><span class="pt">${jm(pt, "point").toUpperCase()}</span></div><p class="catat">${n}, last ${v.n}: <b>${v.m}W ${v.s}D ${v.k}L</b>, scoring ${z(v.gf)} and conceding ${z(v.ga)} per match.<br>Latest match in the data: ${fUtc.format(new Date(t.akhir))}.</p></div>`;
    }
    k2 += `<p class="catat">League matches only (including last season where needed), no cups. Trends and form are background, not part of the chances.</p>`;
  } else k2 += `<p class="catat">Form data is missing for one of the teams, so it is not shown.</p>`;
  h += `<button class="btn polos unduh" id="unduh">Download image</button><p class="catat" id="unduhGagal" role="status"></p>`;
  isi.innerHTML = h + `</div><div>${k2}</div></div></article>`; Stadion.pasang("lapangan", isi.querySelector(".laga")); Gerak.langkah(isi.querySelector(".hero"), $("lewati"));
  isi.querySelectorAll("[data-tim5]").forEach(b => b.onclick = () => {
    isi.querySelectorAll("[data-tim5]").forEach(x => x.setAttribute("aria-pressed", x === b));
    isi.querySelectorAll("[data-l5]").forEach(x => x.hidden = x.dataset.l5 !== b.dataset.tim5); Gerak.tab(document);
  });
  const tb = $("unduh"), ket = $("unduhGagal"), teks = tb.textContent, logo = s => { const l = D.logo[`${m.lg}|${m[s]}`]; return l ? `/s/logo/${l}.png` : null; };
  tb.onclick = async () => {
    tb.disabled = true; tb.textContent = "Creating image…"; ket.textContent = "";
    try { await Unduh.simpan(Unduh.data(m, H, A, LIGA[m.lg]), [logo("home"), logo("away")]); } catch { ket.textContent = "The image could not be created. Check your connection and try again."; }
    tb.disabled = false; tb.textContent = teks;
  };
}

const HASIL = r => r > 0 ? ["M", "Correct"] : ["K", "Missed"];
function gbrKalibrasi(k) {
  const X = v => 45 + (v - .5) * 620, Y = v => 325 - (v - .5) * 600, w = { AH: "var(--biru)", "O/U": "var(--merah)" }; let s = "";
  for (const v of [.5, .6, .7, .8, .9, 1]) s += `<path d="M45 ${Y(v)}H355M${X(v)} 25V325" stroke="var(--garis)"/><text x="38" y="${Y(v) + 4}" text-anchor="end">${v * 100}</text><text x="${X(v)}" y="342" text-anchor="middle">${v * 100}</text>`;
  s += `<path d="M${X(.5)} ${Y(.5)}L${X(1)} ${Y(1)}" stroke="var(--redup)" stroke-dasharray="4 4"/><text x="200" y="360" text-anchor="middle">Model says (%)</text><text x="45" y="14">What happened (%)</text>`;
  for (const [n, b] of Object.entries(k)) for (const x of b) s += `<circle cx="${X(x.p)}" cy="${Y(x.nyata)}" r="5" fill="${w[n]}" fill-opacity=".85"><title>${n === "AH" ? "Goal difference" : "Total goals"}: model ${pc(x.p, 1)}, actual ${pc(x.nyata, 1)}</title></circle>`;
  return `<svg class="kal" viewBox="0 0 370 366" role="img" aria-label="Calibration chart: dots near the dashed line mean the model's chances are accurate">${s}</svg><p class="leg"><span><i style="background:var(--biru)"></i>Goal difference</span><span><i style="background:var(--merah)"></i>Total goals</span></p>`;
}
async function rapor() {
  if (!R) { isi.innerHTML = MUAT; R = await api("/api/rapor"); if (location.hash !== "#/accuracy") return; }
  const T = Object.entries(R.kalibrasi).find(([n]) => n === "O/U")?.[1] || [];
  isi.innerHTML = `<div class="alat rwy">${kepalaW("accuracy", "How accurate is it?", "The model's chances compared with what actually happened in past matches.")}<div class="akr"><section class="panel sr"><h2>Forecast against reality<small>closer to the line is better</small></h2>${gbrKalibrasi(R.kalibrasi)}</section>
  <div><section class="panel sr fk"><h2>The most likely result</h2><p class="rkA"><b class="hit">53%</b><span>correct across 13,891 past matches</span></p><p class="catat">Football is full of surprises, so even a high chance can miss.</p></section>
  <section class="panel sr"><h2>Total goals<small>white line = model</small></h2>${T.map(x => `<div class="bs"><span>Model ${pc(x.p)}</span><i class="tk2"><u style="width:${x.nyata * 100}%"></u><em style="left:${x.p * 100}%"></em></i><b>${pc(x.nyata)}</b></div>`).join("")}<p class="catat">For example, out of 100 forecasts with a 70% chance, about 70 come true.</p></section></div></div></div>`;
}

// ---------------------------------------------------------------- riwayat
let W = null, SK = { skor: {} }, jadwalSkor = 0, SARW0 = { cari: "", lg: "", hari: "7", status: "", hasil: "", jenis: "menang" };
let sarW = { ...SARW0 };
const tabRiwayat = k => `<div class="tab dua">${[["history", "By match"], ["accuracy", "Accuracy"]].map(([x, t]) => `<a href="#/${x}" ${x === k ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</div>`;
const kepalaW = (k, j, t) => `<header class="kpW"><div><h1>${j}</h1><p class="sub">${t}</p></div>${tabRiwayat(k)}</header>`;
const JENIS_W = [["menang", "Match result"], ["gol", "Total goals"]];
const FILTER_W = [["wCari", "cari"], ["wStatus", "status"]];
const HASIL_W = [["", "All"], ["+", "Correct"], ["-", "Missed"]];
const nilaiW = (L, j) => [...L].sort((a, b) => a.start.localeCompare(b.start)).filter(m => m.pick[j]).map(m => [m, Riwayat.nilai(m.pick[j], ...m.skor)]);      // dari yang paling lama
const pitaW = X => X.map(([m, x]) => `<i class="${HASIL(x)[0]}" title="${esc(`${m.home} ${m.skor[0]}-${m.skor[1]} ${m.away}: ${HASIL(x)[1]}`)}"></i>`).join("");
// kartu jenis prediksi: sekaligus pilihan dan ringkasan rekornya
const kartuJ = L => JENIS_W.map(([k, t]) => { const r = Riwayat.rekap(L, k); return `<button data-jw="${k}" aria-pressed="${k === sarW.jenis}"><em>${r.n ? `<span class="M">${r.menang} correct</span> <span class="K">${r.kalah} missed</span>` : "No results yet"}</em><span class="dtW" aria-hidden="true">${pitaW(nilaiW(L, k).slice(-14))}</span><b>${t}</b><small>${r.n ? `${pc(r.menang / r.n)} correct` : "–"}</small></button>`; }).join("");
// tiga kotak ringkasan; mengikuti liga, waktu, dan jenis perkiraan yang dipilih
function kotakW(L) {
  const r = Riwayat.rekap(L, sarW.jenis), nama = JENIS_W.find(([k]) => k === sarW.jenis)[1], bd = Riwayat.banding(L), kosong = "<p class=\"catat\">No finished matches in this selection yet.</p>";
  const X = nilaiW(L, sarW.jenis).slice(-72), bar = (t, x) => `<div class="bs"><span>${t}</span><i><u style="width:${x / bd.n * 100}%"></u></i><b>${x}/${bd.n}</b></div>`;
  return `<div class="srt"><section class="panel sr"><h2>${nama}<small>${jm(r.n)} finished</small></h2>${r.n ? `<p class="rkA"><b class="hit">${r.menang}</b><span>correct, ${r.kalah} missed</span></p><div class="bs satu"><i class="tk2"><u style="width:${r.menang / r.n * 100}%"></u><em style="left:${r.p / r.n * 100}%"></em></i></div><p class="catat">White line = what the model expected, ${des(r.p, 1)} correct.${r.n < 100 ? " Too few matches so far to draw conclusions." : ""}</p>` : kosong}</section>
  <section class="panel sr"><h2>Match by match<small>latest last</small></h2>${X.length ? `<div class="pita" role="img" aria-label="${r.menang} correct, ${r.kalah} missed">${pitaW(X)}</div><p class="leg"><span><i class="M"></i>Correct</span><span><i class="K"></i>Missed</span></p>` : kosong}</section>
  <section class="panel sr"><h2>Market or stats?<small>which is right more often</small></h2>${bd.n ? bar("Market prices", bd.odds) + bar("Team stats", bd.stat) : "<p class=\"catat\">No match has both forecasts yet.</p>"}<p class="catat">This site uses market prices. Across 13,891 past matches they were right 53.4% of the time, against 52.2%.</p></section></div>`;
}
const barisW = m => {
  const d = new Date(m.start), hidup = m.st === "main", st = { main: `<i class="denyut"></i>${esc({ "Turun minum": "Half-time" }[m.menit] || m.menit || "Live")}`, selesai: "Finished", batal: "Postponed / cancelled" }[m.st] || "Awaiting score";
  const sel = JENIS_W.map(([j, t]) => { const q = m.pick[j]; if (!q) return `<span class="k"></span>`; const x = m.skor ? HASIL(Riwayat.nilai(q, ...m.skor)) : null; return `<span class="k"><i>${t}</i><b>${esc(q.pick)}</b><small>${pc(q.p)}${x ? ` <span class="hasil ${m.st === "selesai" ? "" : "smt "}${x[0]}">${m.st === "selesai" ? x[1] : `${x[1]} so far`}</span>` : ""}</small></span>`; }).join("");
  const sisi = (s, i) => `<span class="tm${m.skor && m.st === "selesai" && m.skor[i] < m.skor[1 - i] ? " takluk" : ""}">${lencana(m, s)}<strong>${esc(m[s])}</strong><small>${pc(m.p[i * 2])}</small><b>${m.skor ? m.skor[i] : "–"}</b></span>`;
  return `<details class="panel rwb${hidup ? " hidup" : ""}" data-id="${esc(m.id)}" ${klub(m)}><summary><span class="wk"><b>${jam(d)}</b><small>${LIGA[m.lg]}</small><span class="hasil${hidup ? " main" : ""}">${st}</span></span><span class="dl">${sisi("home", 0)}${sisi("away", 1)}</span>${sel}</summary>
  <div class="lj">${barP(m.p)}<p>Model chances: ${esc(m.home)} ${pc(m.p[0])}, draw ${pc(m.p[1])}, ${esc(m.away)} ${pc(m.p[2])}.${m.stat ? ` Team stats only: ${esc(m.home)} ${pc(m.stat[0])}, draw ${pc(m.stat[1])}, ${esc(m.away)} ${pc(m.stat[2])}.` : ""}</p><p>Worked out ${waktu(m.waktu)}${semuaPeta(m.id) ? ` · <a href="#/m/${esc(m.id)}">See match analysis</a>` : ""}</p></div></details>`;
};
async function riwayat(ambil) {
  if (ambil) {
    if (!W) isi.innerHTML = MUAT;
    const [a, b] = await Promise.all([api("/api/riwayat"), api("/api/skor").catch(() => null)]);
    if (TJ.pick) for (const m of Object.values(a.laga || {})) for (const q of Object.values(m.pick)) q.pick = TJ.pick(m, q);
    W = a; SK = b || { skor: SK.skor, lengkap: false }; if (location.hash !== "#/history") return;
  }
  const semuaW = Object.values(W.laga || {}).filter(m => new Date(m.start) <= Date.now()).map(m => {
    const s = SK.skor[m.id]; if (m.skor) return { ...m, st: "selesai" }; if (m.batal) return { ...m, st: "batal" };
    return s ? { ...m, st: s.st, menit: s.menit, skor: s.h == null ? null : [s.h, s.a] } : { ...m, st: "tunggu" };
  });
  const pilihW = (hasil, x) => Riwayat.saring(semuaW, { ...sarW, hasil: hasil && sarW.jenis + hasil, ...x }, LIGA);
  const L = pilihW(sarW.hasil).sort((a, b) => (b.st === "main") - (a.st === "main") || b.start.localeCompare(a.start) || a.home.localeCompare(b.home));
  const selesai = Riwayat.saring(semuaW, { ...sarW, cari: "", status: "", hasil: "" }, LIGA).filter(m => m.st === "selesai" && m.skor), ada = Object.keys(LIGA).filter(l => semuaW.some(m => m.lg === l) || l === sarW.lg);
  // kotak filter dibuat sekali dan tidak ikut digambar ulang, supaya ketikan & papan ketik HP tidak terputus
  const opsi = o => o.map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
  if (!$("wHasil")) {
    isi.innerHTML = `<div class="alat rwy rwP">${kepalaW("history", "Forecast history", "Forecasts are locked before kick-off and never changed. The misses stay visible.")}<div class="rlT" id="wRel" role="group" aria-label="League"></div><div class="jnP j4 j2" id="wJenis" role="group" aria-label="Judge correct or missed by"></div>
    <div class="atP"><div class="wkP"><h3>Period</h3><div role="group" aria-label="Period">${[["1", "24 hours"], ["7", "7 days"], ["30", "30 days"], ["0", "All"]].map(([k, t]) => `<button data-hw="${k}"><b>${t}</b><small></small></button>`).join("")}</div></div>
    <div class="hsW"><h3>Forecast outcome</h3><div role="group" aria-label="Forecast outcome">${HASIL_W.map(([v, t]) => `<button data-hasil="${v}"><b></b><small>${t}</small></button>`).join("")}</div></div>
    <div class="crW"><label class="cr"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16 16l5 5"/></svg><input id="wCari" type="search" placeholder="Search a team" aria-label="Search a team" autocomplete="off" enterkeyhint="search"></label><label class="ph"><small>Status</small><select id="wStatus" aria-label="Match status">${opsi([["", "Any status"], ["main", "In play"], ["selesai", "Finished"], ["tunggu", "Awaiting score"], ["batal", "Postponed / cancelled"]])}</select></label></div></div><div id="wRingkas"></div><div id="wHasil"></div></div>`;
    for (const [i, k] of FILTER_W) $(i).oninput = e => { sarW[k] = e.target.value; riwayat(); };
    isi.querySelector(".rwP").onclick = e => { const b = e.target.closest("[data-filter],[data-hasil],[data-jw],[data-lgw],[data-hw]"); if (!b) return; const d = b.dataset;
      if (d.filter) sarW = d.filter === "waktu" ? { ...sarW, hari: "0" } : { ...SARW0 }; else for (const [k, v] of [["hasil", d.hasil], ["jenis", d.jw], ["lg", d.lgw], ["hari", d.hw]]) if (v != null) sarW[k] = v;
      riwayat(); };
  }
  for (const [i, k] of FILTER_W) { if ($(i).value !== sarW[k]) $(i).value = sarW[k]; $(i).classList.toggle("pakai", sarW[k] !== SARW0[k]); }
  const ganti = (id, x, k) => { const e = $(id); if (e.isiLama === x) return; const f = k && e.contains(document.activeElement) ? document.activeElement.dataset[k] : null, g = e.scrollLeft; e.innerHTML = x; e.isiLama = x; e.scrollLeft = g; if (f != null) e.querySelector(`[data-${k}="${f}"]`)?.focus({ preventScroll: true }); };
  ganti("wRel", [["", "All leagues"], ...ada.map(l => [l, LIGA[l]])].map(([l, t]) => `<button data-lgw="${l}" aria-pressed="${l === sarW.lg}"><span class="${l ? "" : "smL"}"><img src="${l ? `/s/logo/liga_${l}.png` : "/s/ikon.svg"}" alt=""></span>${t}</button>`).join(""), "lgw");
  ganti("wJenis", kartuJ(selesai), "jw"); ganti("wRingkas", kotakW(selesai));
  const jml = HASIL_W.map(([v]) => pilihW(v).length);
  isi.querySelectorAll("[data-hasil]").forEach((b, i) => { b.setAttribute("aria-pressed", b.dataset.hasil === sarW.hasil); b.firstElementChild.textContent = jml[i]; });
  isi.querySelectorAll("[data-hw]").forEach(b => { b.setAttribute("aria-pressed", b.dataset.hw === sarW.hari); const n = pilihW("", { hari: b.dataset.hw }).length; b.lastElementChild.textContent = jm(n); });
  const aktif = Object.keys(SARW0).some(k => sarW[k] !== SARW0[k]), lain = L.length || sarW.hari === "0" ? 0 : pilihW(sarW.hasil, { hari: "0" }).length;
  let h = `<div class="jdl"><span role="status">${jm(L.length)}</span>${aktif ? `<button class="tautan" data-filter="hapus">Clear filters</button>` : ""}</div>`;
  if (SK.lengkap === false) h += `<p class="awas">Some scores could not be fetched. The forecasts are still saved.</p>`;
  if (!L.length) h += `<p class="kosong">${aktif ? "No matching matches." : "No match in this selection has started yet."}${lain ? `<br><br><button class="btn" data-filter="waktu">See ${jm(lain)} from other dates</button>` : ""}</p>`;
  const G = new Map(); for (const m of L) { const k = m.st === "main" ? "In play" : fHari.format(new Date(m.start)); G.has(k) ? G.get(k).push(m) : G.set(k, [m]); }
  for (const [k, M] of G) { const N = M.filter(m => m.st === "selesai" && m.skor && m.pick[sarW.jenis]), B = N.filter(m => Riwayat.nilai(m.pick[sarW.jenis], ...m.skor) > 0).length; h += `<h2>${k}${N.length && !sarW.hasil ? `<small>${B} of ${N.length} correct</small>` : ""}</h2>${M.map(barisW).join("")}`; }
  const buka = new Set([...isi.querySelectorAll(".rwb[open]")].map(e => e.dataset.id)), fokus = document.activeElement?.closest?.(".rwb")?.dataset.id;
  $("wHasil").innerHTML = h + (L.length ? `<p class="catat">Tap a match for details. Total goals forecasts have been tracked since 27 December 2026. Times are in your local time.</p>` : "");
  isi.querySelectorAll(".rwb").forEach(e => { if (buka.has(e.dataset.id)) e.open = true; if (fokus === e.dataset.id) e.firstElementChild.focus({ preventScroll: true }); });
  // skor diperbarui tiap menit selama ada laga yang mungkin masih jalan dan halaman sedang dilihat
  clearTimeout(jadwalSkor);
  if (semuaW.some(m => m.st === "main" || (m.st !== "selesai" && m.st !== "batal" && umur(m.start) < 4))) jadwalSkor = setTimeout(async function ulang() {
    if (document.hidden) { jadwalSkor = setTimeout(ulang, 15000); return; }
    const b = await api("/api/skor").catch(() => null); if (location.hash !== "#/history") return;
    SK = b || { skor: SK.skor, lengkap: false }; riwayat();
  }, 60000);
}

const kunciQ = q => `${q.mk}|${q.garis}`;
const semuaPeta = id => { for (const l of Object.values(D.liga)) { const m = l.matches.find(x => x.id === id); if (m) return m; } };

function rute(tetap) {
  const al = /^#\/([a-z]+)(.*)$/.exec(location.hash); if (al && Object.hasOwn(ALAMAT, al[1])) return location.replace(`#/${ALAMAT[al[1]]}${al[2]}`);
  const h = location.hash; document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("aktif", a.dataset.nav === (h === "#/accuracy" || h === "#/history" ? "history" : /^#\/(finder|simulator|teams)/.exec(h)?.[1] || (/^#\/(matches|m\/)/.test(h) ? "match" : ""))));
  clearTimeout(jadwalSkor); if (!/^#\/matches/.test(h)) $("belakang").innerHTML = ""; if (/^#\/(accuracy|history|finder|teams|simulator)$/.test(h)) { $("belakang").innerHTML = ""; Stadion.pasang(""); } const lama = hLama; hLama = h; const kini = () => location.hash === h, tampilkan = () => { if (kini() && tetap !== true) Gerak.masuk(isi); };
  if (h === "#/accuracy" || h === "#/history") { (h === "#/accuracy" ? rapor() : riwayat(true)).then(tampilkan).catch(gagal); if (tetap !== true) scrollTo(0, 0); return; }
  const idM = x => x?.startsWith("#/m/") ? decodeURIComponent(x.slice(4)) : "", kembali = !!idM(lama) && /^#\/(matches|finder)$/.test(h) && h === asalDaftar;
  const gambar = () => {
    if (!kini()) return;                         // sudah pindah lagi sebelum sempat digambar
    if (idM(h)) kartu(idM(h)); else if (h === "#/matches") daftar(); else if (h === "#/finder") pencari(); else if (h === "#/teams") dataTim(); else if (h === "#/simulator") papanSim(); else if (h.startsWith("#/simulator/")) simulasi(decodeURIComponent(h.slice(12))); else depan();
    if (tetap !== true) { scrollTo(0, kembali ? posDaftar : 0); if (!kembali) Gerak.masuk(isi); }
  };
  if (tetap === true || lama == null || dariPanggung) gambar(); else Gerak.pindah(gambar, idM(h) || idM(lama)); dariPanggung = false;
}
let hLama = null, posDaftar = 0, dariPanggung = false, asalDaftar = "";
isi.addEventListener("click", e => { const a = e.target.closest("a[data-m]"); if (a) { posDaftar = scrollY; asalDaftar = location.hash; dariPanggung = "terbang" in a.dataset; } });
const gagal = x => { isi.innerHTML = `<p class="kosong">${esc(x.message)}<br><br><button class="btn" id="ulang">Try again</button></p>`; $("ulang").onclick = mulai; };
addEventListener("hashchange", () => { if (D) rute(); });      // sebelum data siap, mulai() yang menggambar alamat terakhir
const pasang = () => {
  LIGA = { ...D.nama, ...TJ.nama }; for (const t of Object.values(D.tim)) for (const x of t.tren || []) x.teks = TJ.tren[x.teks] || x.teks;
  if (TJ.pick) for (const l of Object.values(D.liga)) for (const m of l.matches) for (const q of m.garis) q.pick = TJ.pick(m, q);
};
Gerak.pasang(isi);
async function mulai() { try { D = await api("/api/data"); pasang(); rute(); } catch (x) { gagal(x); } }
addEventListener("DOMContentLoaded", mulai);
