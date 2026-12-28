"use strict";
// Tampilan saja. Semua peluang dihitung di Python (kartu.py).
let LIGA = {};
// Bahasa: file ini sumbernya (Indonesia); versi Inggris dibuat oleh bahasa.py. Teks dari server berbahasa Indonesia, terjemahannya di TJ.
const TJ = { nama: {}, tren: {}, pick: null };
const $ = document.getElementById.bind(document), isi = $("isi");
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pc = (x, d = 0) => (x * 100).toFixed(d) + "%", sg = (x, d = 1) => (x > 0 ? "+" : "") + pc(x, d), des = (x, d = 2) => x.toFixed(d);
const TZ = "Asia/Jakarta", fmt = o => new Intl.DateTimeFormat("id-ID", { timeZone: TZ, ...o });
const fJam = fmt({ hour: "2-digit", minute: "2-digit" }), fHari = fmt({ weekday: "long", day: "numeric", month: "long" }), fPdk = fmt({ weekday: "short", day: "numeric", month: "short" }), fTgl = fmt({ day: "numeric", month: "short" });
const jam = d => fJam.format(d).replace(".", ":"), waktu = s => { const d = new Date(s); return `${fTgl.format(d)} ${jam(d)}`; };
const umur = s => (Date.now() - new Date(s)) / 36e5;
const MUAT = `<div class="muat" role="status"><i></i><i></i><i></i><i></i><span>Memuat…</span></div>`;
let D = null, R = null, saring = { lg: "", hari: "" }, urutan = { k: "jam", naik: true }, iSorot = 0, bentuk = "kartu"; try { bentuk = localStorage.getItem("bentuk") || bentuk; } catch { }
;

async function api(url, body) {
  const r = await fetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d.galat || `Server menjawab ${r.status}`); return d;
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
const golP = m => m.over["2.5"] >= .5 ? ["3 gol atau lebih", m.over["2.5"]] : ["2 gol atau kurang", 1 - m.over["2.5"]];
const unggul = m => { const i = m.p.indexOf(Math.max(...m.p)); return { i, p: m.p[i], teks: i === 1 ? "Berakhir seri" : `${m[i ? "away" : "home"]} menang` }; };
const BINTANG = `<svg class="bintang" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z"/></svg>`;
const infoP = m => { const [t, p] = golP(m); return `<footer><span>Seri <b>${pc(m.p[1])}</b></span><span class="tk">${t} <b>${pc(p)}</b></span></footer>`; };
function panelKuat(m) {
  const u = unggul(m), [t, p] = golP(m);
  return `<section class="kuat"><h2>${BINTANG}Hasil paling mungkin</h2><div class="r"><strong>${esc(u.teks)}</strong><b class="hit">${pc(u.p)}</b></div>${Gambar.sepuluh(u.p)}<small>Jumlah gol condong ke ${t} (${pc(p)}). Skor yang paling mungkin ${m.skor[0][0]}-${m.skor[0][1]}.</small></section>`;
}
const semua = () => Object.values(D.liga).flatMap(l => l.matches).filter(m => new Date(m.start) > Date.now()).sort((a, b) => a.start.localeCompare(b.start) || a.lg.localeCompare(b.lg) || a.home.localeCompare(b.home));
const PEKAN = 7 * 864e5, kunciHari = d => new Date(+new Date(d) + 7 * 36e5).toISOString().slice(0, 10);
const sepekan = () => semua().filter(m => new Date(m.start) - Date.now() < PEKAN);
const diLiga = m => !saring.lg || (saring.lg === "*" ? Favorit.laga(m) : m.lg === saring.lg);          // "*" = tim favorit
const tampil = () => sepekan().filter(m => diLiga(m) && (!saring.hari || kunciHari(m.start) === saring.hari));
const dekat = () => { const L = sepekan(); return L.slice(0, 12); };                          // yang bisa digeser di panggung
// 10 laga terakhir: tinggi batang = jumlah gol, hijau = over 2.5
const batang = t => t?.g10?.length ? `<i class="g10" role="img" aria-label="${t.g10.filter(([a, b]) => a + b > 2.5).length} dari ${t.g10.length} laga terakhir berisi 3 gol atau lebih">${t.g10.map(([a, b]) => `<u class="${a + b > 2.5 ? "o" : ""}" style="height:${Math.min(a + b, 6) / 6 * 100}%" title="${a}-${b}"></u>`).join("")}</i>` : `<i></i>`;

function panggung(putar) {
  const L = dekat(); if (!L.length) { $("belakang").innerHTML = ""; Stadion.pasang(""); return `<section class="panggung sepi"><h1>Belum ada laga sepekan ini</h1></section>`; }
  iSorot = (iSorot + L.length) % L.length; const m = L[iSorot], d = new Date(m.start), q = golP(m);
  const sisi = (s, i) => `<div class="sisi${m.p[i] === Math.max(...m.p) ? " unggul" : ""}">${lencana(m, s)}<strong>${esc(m[s])}</strong><b class="hit">${pc(m.p[i])}</b></div>`;
  const besar = s => `<span style="--n:${Math.max(6, ...m[s].split(/[\s-]+/).map(x => x.length))}">${esc(m[s])}</span>`;
  $("belakang").innerHTML = `<p class="${putar ? putar > 0 ? "kanan" : "kiri" : ""}">${besar("home")}${besar("away")}</p>`;
  return `<section class="panggung" ${klub(m)} aria-label="Laga terdekat"><p class="kick"><img src="/s/logo/liga_${m.lg}.png" alt="">${LIGA[m.lg]}<span>${iSorot ? `Laga ${iSorot + 1} dari ${L.length}` : "Laga berikutnya"}</span></p><div class="slot"></div>
  <button class="panah" data-geser="-1" aria-label="Laga sebelumnya">‹</button><button class="panah" data-geser="1" aria-label="Laga berikutnya">›</button>
  <div class="hud"><div class="duel">${sisi("home", 0)}<div class="tengah"><time data-mundur="${esc(m.start)}"></time><small>${fPdk.format(d)}, ${jam(d)} WIB</small></div>${sisi("away", 2)}</div>${barP(m.p)}
  <footer><span>Seri <b>${pc(m.p[1])}</b></span><span class="tk">${q[0]} <b>${pc(q[1])}</b></span><a class="btn" data-m="${esc(m.id)}" data-terbang href="${Alamat.laga(m)}">Masuk ke lapangan</a></footer></div></section>`;
}
function geserPanggung(n) {
  iSorot += n; const t = document.createElement("div"); t.innerHTML = panggung(n); const lama = isi.querySelector(".panggung"), baru = t.firstElementChild, fokus = document.activeElement?.dataset?.geser;
  lama.replaceWith(baru); if (fokus) baru.querySelector(`[data-geser="${fokus}"]`).focus(); Stadion.pasang("atas", baru, n);
}
// kotak sorotan: hitungan apa adanya dari laga yang sedang ditampilkan
function sorotan(L) {
  const brs = (m, s, a, b, c) => `<a href="${Alamat.laga(m)}" data-m="${esc(m.id)}">${s ? lencana(m, s) : `<span class="dua">${lencana(m, "home")}${lencana(m, "away")}</span>`}<span><strong>${a}</strong><small>${b}</small></span><b>${c}</b></a>`;
  const kotak = (j, k, X) => X.length ? `<section class="panel sr"><h2>${j}<small>${k}</small></h2>${X.join("")}</section>` : "", nm = m => `${esc(m.home)} vs ${esc(m.away)}`;
  const A = L.map(m => [m, unggul(m)]).filter(x => x[1].i !== 1).sort((a, b) => b[1].p - a[1].p).slice(0, 4).map(([m, q]) => brs(m, q.i ? "away" : "home", esc(m[q.i ? "away" : "home"]), nm(m), pc(q.p)));
  const B = L.map(m => { const h = tim(m, "home")?.l10, a = tim(m, "away")?.l10; return h && a && h.n + a.n >= 16 ? [m, h.o25 + a.o25, h.n + a.n] : null; }).filter(Boolean).sort((a, b) => b[1] / b[2] - a[1] / a[2] || b[0].over["2.5"] - a[0].over["2.5"]).slice(0, 4).map(([m, x, n]) => brs(m, "", nm(m), `Peluang 3+ gol di laga ini ${pc(m.over["2.5"])}`, `${x}/${n}`));
  const lihat = new Set(), C = L.flatMap(m => ["home", "away"].map(s => [m, s, tim(m, s)])).filter(([m, s, t]) => t && !lihat.has(m.lg + m[s]) && lihat.add(m.lg + m[s])).map(([m, s, t]) => [m, s, t, t.l5.reduce((x, y) => x + { M: 3, S: 1, K: 0 }[y.h], 0)]).sort((a, b) => b[3] - a[3] || (b[2].l10.gf - b[2].l10.ga) - (a[2].l10.gf - a[2].l10.ga)).slice(0, 4).map(([m, s, t, p]) => brs(m, s, esc(m[s]), form(t), `${p} poin`));
  return `<div class="srt">${kotak("Unggulan terbesar", "peluang menang", A)}${kotak("Banyak gol", "10 laga terakhir, 3+ gol", B)}${kotak("Sedang bagus", "5 laga terakhir", C)}</div>`;
}
const KOLOM = { jam: ["Jam", m => m.start], laga: ["Laga", m => m.home], h: ["1", m => m.p[0]], x: ["X", m => m.p[1]], a: ["2", m => m.p[2]], o: ["3+ gol", m => m.over["2.5"]], b: ["Dua tim gol", m => m.btts], g: ["Perkiraan gol", m => m.lh + m.la], s: ["Skor teratas", m => m.skor[0][2]] };
function tabel(L) {
  const f = KOLOM[urutan.k][1], X = [...L].sort((a, b) => { const x = f(a), y = f(b); return (typeof x === "string" ? x.localeCompare(y) : x - y) * (urutan.naik ? 1 : -1) || a.start.localeCompare(b.start); });
  return `<div class="panel gulir tb"><table><thead><tr>${Object.entries(KOLOM).map(([k, [t]]) => `<th aria-sort="${urutan.k === k ? urutan.naik ? "ascending" : "descending" : "none"}"><button data-urut="${k}">${t}</button></th>`).join("")}</tr></thead><tbody>${X.map(m => { const d = new Date(m.start), mx = Math.max(...m.p); return `<tr><td>${fPdk.format(d).split(",")[0]} ${jam(d)}<small class="arti">${LIGA[m.lg]}</small></td><td><a href="${Alamat.laga(m)}" data-m="${esc(m.id)}">${esc(m.home)}<br>${esc(m.away)}</a></td>${m.p.map(p => `<td class="${p === mx ? "mx" : ""}">${pc(p)}</td>`).join("")}<td>${pc(m.over["2.5"])}</td><td>${pc(m.btts)}</td><td>${des(m.lh + m.la, 1)}</td><td><b class="emas">${m.skor[0][0]}-${m.skor[0][1]}</b> ${pc(m.skor[0][2])}</td></tr>`; }).join("")}</tbody></table></div>`;
}

function daftar() {
  const P = sepekan(), ada = [...new Set(P.map(m => m.lg))].sort((a, b) => Object.keys(LIGA).indexOf(a) - Object.keys(LIGA).indexOf(b));
  const H = [...new Set(P.filter(diLiga).map(m => kunciHari(m.start)))]; if (saring.hari && !H.includes(saring.hari)) saring.hari = ""; if (saring.lg && saring.lg !== "*" && !ada.includes(saring.lg)) saring.lg = "";
  const L = tampil(), jml = h => P.filter(m => diLiga(m) && (!h || kunciHari(m.start) === h)).length, hariIni = kunciHari(Date.now());
  const chip = (h, a, b) => `<button data-hari="${h}" aria-pressed="${saring.hari === h}">${Gambar.kal(h, a)}<small>${b}</small></button>`;
  let h = `<h1 class="tsb">Laga sepekan ini</h1><div class="rlT" role="group" aria-label="Liga">${[["", "Semua liga"], ["*", Favorit.nama], ...ada.map(l => [l, LIGA[l]])].map(([l, t]) => `<button data-lgl="${l}" aria-pressed="${l === saring.lg}"><span class="${l === "*" ? "fvL" : l ? "" : "smL"}">${l === "*" ? BINTANG : `<img src="${l ? `/s/logo/liga_${l}.png` : "/s/ikon.svg"}" alt="">`}</span>${t}</button>`).join("")}</div>
  <div class="atP atL"><div class="wkP hrQ"><h3>Hari laga</h3><div role="group" aria-label="Pilih hari" style="--n:${H.length + 1}">${chip("", "Sepekan", `${jml("")} laga`)}${H.map(k => { const d = new Date(k + "T05:00:00Z"); return chip(k, k === hariIni ? "Hari ini" : fPdk.format(d), `${jml(k)} laga`); }).join("")}</div></div>
  <div class="hsW rgT"><h3>Tampilan</h3><div role="group" aria-label="Bentuk daftar">${[["kartu", "Kartu"], ["tabel", "Tabel"]].map(([k, t]) => `<button data-bentuk="${k}" aria-pressed="${bentuk === k}"><b>${t}</b></button>`).join("")}</div></div></div>`;
  const jalan = Object.values(D.liga).flatMap(l => l.matches).filter(m => { const u = umur(m.start); return u >= 0 && u < 2.2; }).length, W_ = L.map(m => m.waktu).sort(), basi = L.filter(m => new Date(m.start) - Date.now() < 864e5 && umur(m.waktu) > 24).length;
  if (jalan) h += `<a class="panel jalan" href="${Alamat.ke("riwayat")}"><b><i class="denyut"></i>${jalan} laga sudah mulai</b><span>Lihat skor dan prediksinya ›</span></a>`;
  if (basi) h += `<p class="awas">Peluang ${basi} laga dalam 24 jam ke depan dihitung lebih dari sehari lalu. Pembaruannya otomatis tiap hari.</p>`;
  if (umur(D.dibuat) > 48) h += `<p class="awas">Data performa tim terakhir diperbarui ${waktu(D.dibuat)} WIB.</p>`;
  if (!L.length) h += saring.lg === "*" ? Favorit.kosong() : `<p class="kosong">Tidak ada laga di pilihan ini.</p>`; else h += sorotan(L);
  if (L.length && bentuk === "tabel") h += `<h2>Semua laga <small>ketuk judul kolom untuk mengurutkan</small></h2>${tabel(L)}`;
  let hari = "";
  if (bentuk !== "tabel") for (const m of L) {
    const d = new Date(m.start), k = fHari.format(d);
    if (k !== hari) { h += (hari ? "</div>" : "") + `<h2>${k}${hari ? "" : `<small>batang kecil = jumlah gol 10 laga terakhir, hijau = 3 gol atau lebih</small>`}</h2><div class="daftar">`; hari = k; }
    h += `<a class="panel m" ${klub(m)} data-m="${esc(m.id)}" href="${Alamat.laga(m)}"><header><span>${jam(d)} WIB</span><span class="nl">${LIGA[m.lg]}<img src="/s/logo/liga_${m.lg}.png" alt="" loading="lazy"></span></header>
    <div class="tim">${lencana(m, "home")}<span>${esc(m.home)}</span>${batang(tim(m, "home"))}<b>${pc(m.p[0])}</b></div><div class="tim">${lencana(m, "away")}<span>${esc(m.away)}</span>${batang(tim(m, "away"))}<b>${pc(m.p[2])}</b></div>
    ${barP(m.p)}${infoP(m)}</a>`;
  }
  h += (hari ? "</div>" : "") + (W_.length ? `<p class="catat kakiO">Peluang diperbarui otomatis. Terakhir ${waktu(W_.at(-1))} WIB${W_[0] !== W_.at(-1) ? `, yang paling lama ${waktu(W_[0])} WIB` : ""}. Peluang bukan kepastian.</p>` : "");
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

const form = (t, n = 5) => t.l5.slice(-n).map(x => `<span class="f ${x.h}" title="${esc(`${x.skor} vs ${x.lawan} (${x.kd ? "kandang" : "tandang"})`)}">${x.h}</span>`).join("");
// 5 laga terakhir: angka besar = tim ini, angka kecil = lawannya. Ketuk satu laga untuk statistik lengkap.
const ST5 = [["sh", "Tembakan"], ["sot", "Tepat sasaran"], ["ck", "Corner"], ["xg", "Peluang gol (xG)"], ["fl", "Pelanggaran"], ["kk", "Kartu kuning"], ["km", "Kartu merah"]];
// nama di data hasil laga -> logo. E0/E1 digabung karena ada promosi/degradasi; tanpa logo = inisial
let petaCsv = null;
function klubCsv(lg, csv) {
  petaCsv ??= new Map(Object.entries(D.tim).map(([k, t]) => { const [l, n] = k.split("|"); return [`${l}|${t.csv}`, [l, n]]; }));
  return (lg === "E1" ? ["E1", "E0"] : lg === "E0" ? ["E0", "E1"] : [lg]).map(x => petaCsv.get(`${x}|${csv}`)).find(Boolean) || [lg, csv];
}
function logoCsv(lg, csv) { const [l, n] = klubCsv(lg, csv); return lencana({ lg: l, home: n, away: n }, "home"); }
function lima(t, nama, sisi, aktif, lg) {
  const L = t.l5.slice(-5).reverse(), dua = v => v ? `<b>${v[0]}</b><i>${v[1]}</i><s style="--r:${+v[0] + +v[1] ? +v[0] / (+v[0] + +v[1]) * 100 : 0}%"></s>` : "<b>–</b>";
  const rata = k => { const x = L.map(l => l.st?.[k]).filter(Boolean); return x.length ? [0, 1].map(i => des(x.reduce((s, v) => s + v[i], 0) / x.length, 1)) : null; };
  const baris = l => {
    const S = ST5.filter(([k]) => l.st?.[k]), f = (k, x) => k === "xg" ? des(x) : x;
    return `<details><summary><span class="f ${l.h}">${l.h}</span>${logoCsv(lg, l.lawan)}<span class="lw"><strong>${esc(l.lawan)}</strong><small><b>${l.skor}</b> <span>${l.kd ? "kandang" : "tandang"}</span>${l.tgl ? ` <span>· ${fTgl.format(new Date(l.tgl))}</span>` : ""}</small></span>${["sh", "sot", "ck"].map(k => `<span class="n">${dua(l.st?.[k])}</span>`).join("")}</summary>
    ${S.length ? `<div class="st5"><p><b>${esc(nama)}</b><b>${esc(l.lawan)}</b></p>${S.map(([k, j]) => { const [a, b] = l.st[k], w = a + b ? a / (a + b) * 100 : 50; return `<div><b>${f(k, a)}</b><span>${j}</span><b>${f(k, b)}</b><i class="${a + b ? "" : "nol"}"><u style="width:${w}%"></u></i></div>`; }).join("")}</div>` : `<p class="catat">Statistik laga ini belum ada.</p>`}</details>`;
  };
  return `<div class="l5" data-l5="${sisi}" ${aktif ? "" : "hidden"}><div class="kpl"><span>Lawan</span><span>Tembakan</span><span>Tepat sasaran</span><span>Corner</span></div>${L.map(baris).join("")}<div class="rt"><span>Rata-rata</span>${["sh", "sot", "ck"].map(k => `<span class="n">${dua(rata(k))}</span>`).join("")}</div></div>`;
}

function kartu(id) {
  let L = tampil(), i = L.findIndex(m => m.id === id);
  if (i < 0) { L = semua(); i = L.findIndex(m => m.id === id); }
  if (i < 0) { const m = semuaPeta(id); if (m) { L = [m]; i = 0; } }                        // sudah mulai: prediksi terakhir sebelum kickoff
  if (i < 0) { isi.innerHTML = `<p class="kosong">Laga ini sudah mulai atau tidak ada lagi.<br><br><a class="btn" href="${Alamat.ke("laga")}">Kembali ke daftar</a></p>`; $("belakang").innerHTML = ""; Stadion.pasang(""); return; }
  const m = L[i], d = new Date(m.start), mulai = d <= Date.now(), H = tim(m, "home"), A = tim(m, "away"), kh = esc(kode(m, "home")), ka = esc(kode(m, "away")), hn = esc(m.home), an = esc(m.away), pasang = !!(H && A);
  
  const q0 = unggul(m), LK = [["Membaca angka pasar", `${m.sumber} sumber`], ["Memperkirakan gol", `${des(m.lh)} – ${des(m.la)}`], ["Menghitung peluang", `${pc(m.p[0])} / ${pc(m.p[1])} / ${pc(m.p[2])}`], ["Mencari skor teratas", `${m.skor[0][0]}-${m.skor[0][1]}`]];
  $("belakang").innerHTML = "";
  let h = `<article class="detail laga" ${klub(m)}><section class="hero"><i class="pindai" aria-hidden="true"></i><div class="judul"><p class="kick"><img src="/s/logo/liga_${m.lg}.png" alt="">${LIGA[m.lg]}<span>${fHari.format(d)}, ${jam(d)} WIB</span></p><h1>${lencana(m, "home")}<span>${hn}</span><em>vs</em>${lencana(m, "away")}<span>${an}</span></h1></div><div class="slot"></div>
  <div class="langkah"><h2>Cara model membaca laga ini</h2><ol>${LK.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join("")}</ol><p class="akhir">${BINTANG}<span>Paling mungkin<strong>${esc(q0.teks)}</strong></span><b>${pc(q0.p)}</b></p><button class="tautan" id="lewati">Lewati animasi</button></div></section>
  <div class="geser"><a class="${i ? "" : "mati"}" href="${Alamat.laga(L[i - 1] || m)}">‹ Sebelumnya</a><a href="${Alamat.ke("laga")}">Daftar laga</a><a class="${i < L.length - 1 ? "" : "mati"}" href="${Alamat.laga(L[i + 1] || m)}">Berikutnya ›</a></div>${mulai ? `<p class="awas">Laga ini sudah mulai. Prediksi di bawah adalah yang terakhir sebelum laga. <a href="${Alamat.ke("riwayat")}">Lihat skor di Riwayat</a></p>` : ""}`;
  if (!mulai && umur(m.waktu) > 24) h += `<p class="awas">Peluang ini dihitung ${waktu(m.waktu)} WIB, sudah lebih dari 24 jam.</p>`;
  h += `<div class="kolom"><div>${panelKuat(m)}`; let k2 = "";
  if (pasang) k2 += Gambar.adu(m, H, A) + Gambar.rekor(m, H, A);
  if (pasang) k2 += `<h2>5 laga terakhir <small>liga saja, ketuk laga untuk lengkapnya</small></h2><div class="panel pl5"><div class="tab dua5" role="group" aria-label="Pilih tim">${[["home", hn], ["away", an]].map(([s, n], k) => `<button data-tim5="${s}" aria-pressed="${!k}">${lencana(m, s)}<span>${n}</span></button>`).join("")}</div>${lima(H, m.home, "home", true, m.lg)}${lima(A, m.away, "away", false, m.lg)}</div><p class="catat">Angka besar milik tim itu, angka kecil milik lawannya. Laga piala tidak termasuk. Data liga ini sampai ${fTgl.format(new Date(Object.entries(D.tim).filter(([k]) => k.startsWith(m.lg + "|")).map(([, t]) => t.akhir).sort().at(-1)))}, jadi laga yang lebih baru belum masuk.</p>`;
  h += `<h2>Siapa yang menang? <small>dihitung ${waktu(m.waktu)} WIB</small></h2>${Gambar.menang(m)}
  <h2>${Gambar.EN ? "How many goals?" : "Berapa gol?"}</h2>${Gambar.totalGol(m)}
  <h2>Skor paling mungkin</h2><div><div class="panel"><div class="bdr" style="margin-bottom:9px">Peluang tiap skor <small class="kd" style="margin-left:auto">rata-rata gol ${des(m.lh)} – ${des(m.la)}</small></div><div class="skor">${m.skor.map(s => `<div><small>${pc(s[2])}</small><i class="balok" style="height:${(s[2] / Math.max(...m.skor.map(x => x[2])) * 96).toFixed(1)}px"></i><b>${s[0]}-${s[1]}</b></div>`).join("")}</div></div></div>
  <p class="catat">Peluang disarikan dari angka pasar (odds) ${m.sumber} sumber. Statistik tim di halaman ini hanya pembanding, tidak ikut dihitung.</p>`;
  const g = [...(D.gerak[m.id] || [])]; if (!g.length || new Date(m.waktu) - new Date(g.at(-1)[0]) > 6e4) g.push([m.waktu, ...m.p, m.lh + m.la]);
  if (g.length > 1) {
    h += `<h2>Perubahan peluang</h2>${Gambar.gerak(g, m)}`;
  }
  if (pasang) {
    k2 += Gambar.tren(m, [["home", H], ["away", A]].flatMap(([s, t]) => t.tren.slice(0, 1).map(x => ({ ...x, s }))).sort((a, b) => b.n - a.n));
  }
  h += Gambar.gol(m, H, A);
  if (pasang) k2 += Gambar.catatan();
  else k2 += `<p class="catat">Data performa salah satu tim belum ada, jadi performanya tidak ditampilkan.</p>`;
  h += `<button class="btn polos unduh" id="unduh">Unduh kartu untuk X (bahasa Inggris)</button><p class="catat" id="unduhGagal" role="status"></p>`;
  isi.innerHTML = h + `</div><div>${k2}</div></div></article>`; Stadion.pasang("lapangan", isi.querySelector(".laga")); Gerak.langkah(isi.querySelector(".hero"), $("lewati"));
  isi.querySelectorAll("[data-tim5]").forEach(b => b.onclick = () => {
    isi.querySelectorAll("[data-tim5]").forEach(x => x.setAttribute("aria-pressed", x === b));
    isi.querySelectorAll("[data-l5]").forEach(x => x.hidden = x.dataset.l5 !== b.dataset.tim5); Gerak.tab(document);
  });
  const tb = $("unduh"), ket = $("unduhGagal"), teks = tb.textContent, logo = s => { const l = D.logo[`${m.lg}|${m[s]}`]; return l ? `/s/logo/${l}.png` : null; };
  tb.onclick = async () => {
    tb.disabled = true; tb.textContent = "Membuat gambar…"; ket.textContent = "";
    try { await Unduh.simpan(Unduh.data(m, H, A, LIGA[m.lg]), [logo("home"), logo("away")]); } catch { ket.textContent = "Kartu gagal dibuat. Periksa internet, lalu coba lagi."; }
    tb.disabled = false; tb.textContent = teks;
  };
}

const HASIL = r => r > 0 ? ["M", "Benar"] : ["K", "Meleset"];
function gbrKalibrasi(k) {
  const X = v => 45 + (v - .5) * 620, Y = v => 325 - (v - .5) * 600, w = { AH: "var(--biru)", "O/U": "var(--merah)" }; let s = "";
  for (const v of [.5, .6, .7, .8, .9, 1]) s += `<path d="M45 ${Y(v)}H355M${X(v)} 25V325" stroke="var(--garis)"/><text x="38" y="${Y(v) + 4}" text-anchor="end">${v * 100}</text><text x="${X(v)}" y="342" text-anchor="middle">${v * 100}</text>`;
  s += `<path d="M${X(.5)} ${Y(.5)}L${X(1)} ${Y(1)}" stroke="var(--redup)" stroke-dasharray="4 4"/><text x="200" y="360" text-anchor="middle">Kata model (%)</text><text x="45" y="14">Kenyataannya (%)</text>`;
  for (const [n, b] of Object.entries(k)) for (const x of b) s += `<circle cx="${X(x.p)}" cy="${Y(x.nyata)}" r="5" fill="${w[n]}" fill-opacity=".85"><title>${n === "AH" ? "Selisih gol" : "Jumlah gol"}: model ${pc(x.p, 1)}, nyata ${pc(x.nyata, 1)}</title></circle>`;
  return `<svg class="kal" viewBox="0 0 370 366" role="img" aria-label="Grafik kalibrasi: titik dekat garis putus-putus berarti peluang model akurat">${s}</svg><p class="leg"><span><i style="background:var(--biru)"></i>Selisih gol</span><span><i style="background:var(--merah)"></i>Jumlah gol</span></p>`;
}
async function rapor() {
  if (!R) { isi.innerHTML = MUAT; R = await api("/api/rapor"); if (Alamat.kini() !== "rapor") return; }
  const T = Object.entries(R.kalibrasi).find(([n]) => n === "O/U")?.[1] || [];
  isi.innerHTML = `<div class="alat rwy">${kepalaW("rapor", "Seberapa akurat?", "Peluang model dibandingkan dengan yang benar-benar terjadi di laga yang sudah lewat.")}<div class="akr"><section class="panel sr"><h2>Kata model dan kenyataannya<small>makin dekat garis, makin akurat</small></h2>${gbrKalibrasi(R.kalibrasi)}</section>
  <div><section class="panel sr fk"><h2>Hasil yang paling diunggulkan</h2><p class="rkA"><b class="hit">53%</b><span>benar di uji 13.891 laga lama</span></p><p class="catat">Sepak bola memang sering mengejutkan, jadi peluang tinggi pun bisa meleset.</p></section>
  <section class="panel sr"><h2>Jumlah gol<small>garis putih = kata model</small></h2>${T.map(x => `<div class="bs"><span>Model ${pc(x.p)}</span><i class="tk2"><u style="width:${x.nyata * 100}%"></u><em style="left:${x.p * 100}%"></em></i><b>${pc(x.nyata)}</b></div>`).join("")}<p class="catat">Contohnya, dari 100 perkiraan dengan peluang 70%, sekitar 70 benar.</p></section></div></div></div>`;
}

// ---------------------------------------------------------------- riwayat
let W = null, SK = { skor: {} }, jadwalSkor = 0, SARW0 = { cari: "", lg: "", hari: "7", status: "", hasil: "", jenis: "menang" };
let sarW = { ...SARW0 };
const tabRiwayat = k => `<div class="tab dua">${[["riwayat", "Per laga"], ["rapor", "Akurasi"]].map(([x, t]) => `<a href="${Alamat.ke(x)}" ${x === k ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</div>`;
const kepalaW = (k, j, t) => `<header class="kpW"><div><h1>${j}</h1><p class="sub">${t}</p></div>${tabRiwayat(k)}</header>`;
const JENIS_W = [["menang", "Hasil laga"], ["gol", "Jumlah gol"]];
const FILTER_W = [["wCari", "cari"], ["wStatus", "status"]];
const HASIL_W = [["", "Semua"], ["+", "Benar"], ["-", "Meleset"]];
const nilaiW = (L, j) => [...L].sort((a, b) => a.start.localeCompare(b.start)).filter(m => m.pick[j]).map(m => [m, Riwayat.nilai(m.pick[j], ...m.skor)]);      // dari yang paling lama
const pitaW = X => X.map(([m, x]) => `<i class="${HASIL(x)[0]}" title="${esc(`${m.home} ${m.skor[0]}-${m.skor[1]} ${m.away}: ${HASIL(x)[1]}`)}"></i>`).join("");
// kartu jenis prediksi: sekaligus pilihan dan ringkasan rekornya
const kartuJ = L => JENIS_W.map(([k, t]) => { const r = Riwayat.rekap(L, k); return `<button data-jw="${k}" aria-pressed="${k === sarW.jenis}"><em>${r.n ? `<span class="M">${r.menang} benar</span> <span class="K">${r.kalah} meleset</span>` : "Belum ada hasil"}</em><span class="dtW" aria-hidden="true">${pitaW(nilaiW(L, k).slice(-14))}</span><b>${t}</b><small>${r.n ? `${pc(r.menang / r.n)} benar` : "–"}</small></button>`; }).join("");
// tiga kotak ringkasan; mengikuti liga, waktu, dan jenis perkiraan yang dipilih
function kotakW(L) {
  const r = Riwayat.rekap(L, sarW.jenis), nama = JENIS_W.find(([k]) => k === sarW.jenis)[1], bd = Riwayat.banding(L), kosong = "<p class=\"catat\">Belum ada laga selesai di pilihan ini.</p>";
  const X = nilaiW(L, sarW.jenis).slice(-72), bar = (t, x) => `<div class="bs"><span>${t}</span><i><u style="width:${x / bd.n * 100}%"></u></i><b>${x}/${bd.n}</b></div>`;
  return `<div class="srt"><section class="panel sr"><h2>${nama}<small>${r.n} laga selesai</small></h2>${r.n ? `<p class="rkA"><b class="hit">${r.menang}</b><span>benar, ${r.kalah} meleset</span></p><div class="bs satu"><i class="tk2"><u style="width:${r.menang / r.n * 100}%"></u><em style="left:${r.p / r.n * 100}%"></em></i></div><p class="catat">Garis putih = yang diharapkan model, ${des(r.p, 1)} benar.${r.n < 100 ? " Laganya masih sedikit, belum bisa disimpulkan." : ""}</p>` : kosong}</section>
  <section class="panel sr"><h2>Laga demi laga<small>terbaru di akhir</small></h2>${X.length ? `<div class="pita" role="img" aria-label="${r.menang} benar, ${r.kalah} meleset">${pitaW(X)}</div><p class="leg"><span><i class="M"></i>Benar</span><span><i class="K"></i>Meleset</span></p>` : kosong}</section>
  <section class="panel sr"><h2>Pasar atau statistik?<small>siapa lebih sering benar</small></h2>${bd.n ? bar("Angka pasar", bd.odds) + bar("Statistik tim", bd.stat) : "<p class=\"catat\">Belum ada laga yang punya kedua perkiraan.</p>"}<p class="catat">Situs ini memakai angka pasar. Di uji 13.891 laga lama, benarnya 53,4% lawan 52,2%.</p></section></div>`;
}
const barisW = m => {
  const d = new Date(m.start), st = { selesai: "Selesai", batal: "Ditunda / batal" }[m.st] || "Menunggu skor";
  const sel = JENIS_W.map(([j, t]) => { const q = m.pick[j]; if (!q) return `<span class="k"></span>`; const x = m.skor ? HASIL(Riwayat.nilai(q, ...m.skor)) : null; return `<span class="k"><i>${t}</i><b>${esc(q.pick)}</b><small>${pc(q.p)}${x ? ` <span class="hasil ${x[0]}">${x[1]}</span>` : ""}</small></span>`; }).join("");
  const sisi = (s, i) => `<span class="tm${m.skor && m.st === "selesai" && m.skor[i] < m.skor[1 - i] ? " takluk" : ""}">${lencana(m, s)}<strong>${esc(m[s])}</strong><small>${pc(m.p[i * 2])}</small><b>${m.skor ? m.skor[i] : "–"}</b></span>`;
  return `<details class="panel rwb" data-id="${esc(m.id)}" ${klub(m)}><summary><span class="wk"><b>${jam(d)}</b><small>${LIGA[m.lg]}</small><span class="hasil">${st}</span></span><span class="dl">${sisi("home", 0)}${sisi("away", 1)}</span>${sel}</summary>
  <div class="lj">${barP(m.p)}<p>Peluang model: ${esc(m.home)} ${pc(m.p[0])}, seri ${pc(m.p[1])}, ${esc(m.away)} ${pc(m.p[2])}.${m.stat ? ` Statistik tim saja: ${esc(m.home)} ${pc(m.stat[0])}, seri ${pc(m.stat[1])}, ${esc(m.away)} ${pc(m.stat[2])}.` : ""}</p><p>Dihitung ${waktu(m.waktu)} WIB${semuaPeta(m.id) ? ` · <a href="${Alamat.laga(semuaPeta(m.id))}">Lihat analisa laga</a>` : ""}</p></div></details>`;
};
// arsip prediksi dan skor terbaru; dipakai halaman Riwayat dan Live
async function ambilW(k, diam) {
  if (!W && !diam) isi.innerHTML = MUAT;
  const [a, b] = await Promise.all([api("/api/riwayat"), api("/api/skor").catch(() => null)]);
  if (TJ.pick) for (const m of Object.values(a.laga || {})) for (const q of Object.values(m.pick)) q.pick = TJ.pick(m, q);
  W = a; SK = b || { skor: SK.skor, lengkap: false }; Live.tanda(mulaiW()); return Alamat.kini() === k;
}
const mulaiW = () => Object.values(W.laga || {}).filter(m => new Date(m.start) <= Date.now()).map(m => {
  const s = SK.skor[m.id]; if (m.skor) return { ...m, st: "selesai" }; if (m.batal) return { ...m, st: "batal" };
  return s ? { ...m, st: s.st, menit: s.menit, live: s.live, skor: s.h == null ? null : [s.h, s.a] } : { ...m, st: "tunggu" };
});
// skor diperbarui tiap menit selama ada laga yang mungkin masih jalan dan halaman sedang dilihat
function ulangW(k, gambar) {
  clearTimeout(jadwalSkor); jadwalSkor = setTimeout(async function ulang() {
    if (document.hidden) { jadwalSkor = setTimeout(ulang, 15000); return; }
    if (mulaiW().some(Live.hidup)) { const b = await api("/api/skor").catch(() => null); if (Alamat.kini() !== k) return; SK = b || { skor: SK.skor, lengkap: false }; Live.tanda(mulaiW()); }
    gambar();
  }, 60000);
}
async function live(ambil) {
  if (ambil && !await ambilW("live")) return;
  const L = mulaiW(); Live.catat(L); Live.gambar(L, SK.lengkap); ulangW("live", live);
}
async function riwayat(ambil) {
  if (ambil && !await ambilW("riwayat")) return;
  const semuaW = mulaiW().filter(m => !Live.hidup(m));      // yang masih jalan ada di halaman Live
  const pilihW = (hasil, x) => Riwayat.saring(semuaW, { ...sarW, hasil: hasil && sarW.jenis + hasil, ...x }, LIGA);
  const L = pilihW(sarW.hasil).sort((a, b) => b.start.localeCompare(a.start) || a.home.localeCompare(b.home));
  const selesai = Riwayat.saring(semuaW, { ...sarW, cari: "", status: "", hasil: "" }, LIGA).filter(m => m.st === "selesai" && m.skor), ada = Object.keys(LIGA).filter(l => semuaW.some(m => m.lg === l) || l === sarW.lg);
  // kotak filter dibuat sekali dan tidak ikut digambar ulang, supaya ketikan & papan ketik HP tidak terputus
  const opsi = o => o.map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
  if (!$("wHasil")) {
    isi.innerHTML = `<div class="alat rwy rwP">${kepalaW("riwayat", "Riwayat prediksi", "Prediksi dikunci sebelum laga mulai dan tidak diubah lagi. Yang meleset tetap ditampilkan.")}<div class="rlT" id="wRel" role="group" aria-label="Liga"></div><div class="jnP j4 j2" id="wJenis" role="group" aria-label="Benar atau meleset dilihat dari"></div>
    <div class="atP"><div class="wkP"><h3>Waktu laga</h3><div role="group" aria-label="Waktu laga">${[["1", "24 jam"], ["7", "7 hari"], ["30", "30 hari"], ["0", "Semua"]].map(([k, t]) => `<button data-hw="${k}"><b>${t}</b><small></small></button>`).join("")}</div></div>
    <div class="hsW"><h3>Hasil prediksi</h3><div role="group" aria-label="Hasil prediksi">${HASIL_W.map(([v, t]) => `<button data-hasil="${v}"><b></b><small>${t}</small></button>`).join("")}</div></div>
    <div class="crW"><label class="cr"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16 16l5 5"/></svg><input id="wCari" type="search" placeholder="Cari tim" aria-label="Cari tim" autocomplete="off" enterkeyhint="search"></label><label class="ph"><small>Status</small><select id="wStatus" aria-label="Status laga">${opsi([["", "Semua status"], ["selesai", "Selesai"], ["tunggu", "Menunggu skor"], ["batal", "Ditunda / batal"]])}</select></label></div></div><div id="wRingkas"></div><div id="wHasil"></div></div>`;
    for (const [i, k] of FILTER_W) $(i).oninput = e => { sarW[k] = e.target.value; riwayat(); };
    isi.querySelector(".rwP").onclick = e => { const b = e.target.closest("[data-filter],[data-hasil],[data-jw],[data-lgw],[data-hw]"); if (!b) return; const d = b.dataset;
      if (d.filter) sarW = d.filter === "waktu" ? { ...sarW, hari: "0" } : { ...SARW0 }; else for (const [k, v] of [["hasil", d.hasil], ["jenis", d.jw], ["lg", d.lgw], ["hari", d.hw]]) if (v != null) sarW[k] = v;
      riwayat(); };
  }
  for (const [i, k] of FILTER_W) { if ($(i).value !== sarW[k]) $(i).value = sarW[k]; $(i).classList.toggle("pakai", sarW[k] !== SARW0[k]); } Gambar.pilihan(isi);
  const ganti = (id, x, k) => { const e = $(id); if (e.isiLama === x) return; const f = k && e.contains(document.activeElement) ? document.activeElement.dataset[k] : null, g = e.scrollLeft; e.innerHTML = x; e.isiLama = x; e.scrollLeft = g; if (f != null) e.querySelector(`[data-${k}="${f}"]`)?.focus({ preventScroll: true }); };
  ganti("wRel", [["", "Semua liga"], ...ada.map(l => [l, LIGA[l]])].map(([l, t]) => `<button data-lgw="${l}" aria-pressed="${l === sarW.lg}"><span class="${l ? "" : "smL"}"><img src="${l ? `/s/logo/liga_${l}.png` : "/s/ikon.svg"}" alt=""></span>${t}</button>`).join(""), "lgw");
  ganti("wJenis", kartuJ(selesai), "jw"); ganti("wRingkas", kotakW(selesai));
  const jml = HASIL_W.map(([v]) => pilihW(v).length);
  isi.querySelectorAll("[data-hasil]").forEach((b, i) => { b.setAttribute("aria-pressed", b.dataset.hasil === sarW.hasil); b.firstElementChild.textContent = jml[i]; });
  isi.querySelectorAll("[data-hw]").forEach(b => { b.setAttribute("aria-pressed", b.dataset.hw === sarW.hari); const n = pilihW("", { hari: b.dataset.hw }).length; b.lastElementChild.textContent = `${n} laga`; });
  const aktif = Object.keys(SARW0).some(k => sarW[k] !== SARW0[k]), lain = L.length || sarW.hari === "0" ? 0 : pilihW(sarW.hasil, { hari: "0" }).length;
  let h = `<div class="jdl"><span role="status">${L.length} laga</span>${aktif ? `<button class="tautan" data-filter="hapus">Hapus filter</button>` : ""}</div>`;
  if (SK.lengkap === false) h += `<p class="awas">Sebagian skor belum bisa diambil. Prediksinya tetap tersimpan.</p>`;
  if (!L.length) h += `<p class="kosong">${aktif ? "Tidak ada laga yang cocok." : "Belum ada laga yang sudah mulai di pilihan ini."}${lain ? `<br><br><button class="btn" data-filter="waktu">Lihat ${lain} laga di waktu lain</button>` : ""}</p>`;
  const G = new Map(); for (const m of L) { const k = fHari.format(new Date(m.start)); G.has(k) ? G.get(k).push(m) : G.set(k, [m]); }
  for (const [k, M] of G) { const N = M.filter(m => m.st === "selesai" && m.skor && m.pick[sarW.jenis]), B = N.filter(m => Riwayat.nilai(m.pick[sarW.jenis], ...m.skor) > 0).length; h += `<h2>${k}${N.length && !sarW.hasil ? `<small>${B} dari ${N.length} benar</small>` : ""}</h2>${M.map(barisW).join("")}`; }
  const buka = new Set([...isi.querySelectorAll(".rwb[open]")].map(e => e.dataset.id)), fokus = document.activeElement?.closest?.(".rwb")?.dataset.id;
  $("wHasil").innerHTML = h + (L.length ? `<p class="catat">Ketuk satu laga untuk rinciannya. Perkiraan jumlah gol dicatat mulai 27 Desember 2026.</p>` : "");
  isi.querySelectorAll(".rwb").forEach(e => { if (buka.has(e.dataset.id)) e.open = true; if (fokus === e.dataset.id) e.firstElementChild.focus({ preventScroll: true }); });
  ulangW("riwayat", riwayat);
}

const kunciQ = q => `${q.mk}|${q.garis}`;
const semuaPeta = id => { for (const l of Object.values(D.liga)) { const m = l.matches.find(x => x.id === id); if (m) return m; } };

function rute(tetap) {
  // tautan yang masih memakai kode laga diganti dengan nama timnya
  const kode = /^(laga|simulasi)\/(.+)$/.exec(Alamat.kini()), mk = kode && semuaPeta(kode[2]); if (mk) return Alamat.buka(Alamat.ke(`${kode[1]}/${mk.slug}`), true);
  const h = Alamat.kini(); document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("aktif", a.dataset.nav === (h === "rapor" || h === "riwayat" ? "riwayat" : /^(live|pencari|simulasi|tim)/.exec(h)?.[1] || (/^laga/.test(h) ? "match" : ""))));
  clearTimeout(jadwalSkor); if (h !== "laga") $("belakang").innerHTML = ""; if (/^(rapor|riwayat|live|pencari|tim|simulasi)$/.test(h)) { $("belakang").innerHTML = ""; Stadion.pasang(""); } const lama = hLama; hLama = h; const kini = () => Alamat.kini() === h, tampilkan = () => { if (kini() && tetap !== true) Gerak.masuk(isi); };
  if (h === "rapor" || h === "riwayat" || h === "live") { (h === "rapor" ? rapor() : h === "live" ? live(true) : riwayat(true)).then(tampilkan).catch(gagal); if (tetap !== true) scrollTo(0, 0); return; }
  const idM = x => x?.startsWith("laga/") ? Alamat.id(x.slice(5)) : "", kembali = !!idM(lama) && /^(laga|pencari)$/.test(h) && h === asalDaftar;
  const gambar = () => {
    if (!kini()) return;                         // sudah pindah lagi sebelum sempat digambar
    if (idM(h)) kartu(idM(h)); else if (h === "laga") daftar(); else if (h === "pencari") pencari(); else if (h === "tim") { dataTim(); ambilW("tim", true).then(ya => { if (ya) { segarT(); ulangW("tim", segarT); } }).catch(() => { }); } else if (h === "simulasi") papanSim(); else if (h.startsWith("simulasi/")) simulasi(Alamat.id(h.slice(9))); else depan();
    if (tetap !== true) { scrollTo(0, kembali ? posDaftar : 0); if (!kembali) Gerak.masuk(isi); }
  };
  if (tetap === true || lama == null || dariPanggung) gambar(); else Gerak.pindah(gambar, idM(h) || idM(lama)); dariPanggung = false;
}
let hLama = null, posDaftar = 0, dariPanggung = false, asalDaftar = "";
isi.addEventListener("click", e => { const a = e.target.closest("a[data-m]"); if (a) { posDaftar = scrollY; asalDaftar = Alamat.kini(); dariPanggung = "terbang" in a.dataset; } });
const gagal = x => { isi.innerHTML = `<p class="kosong">${esc(x.message)}<br><br><button class="btn" id="ulang">Coba lagi</button></p>`; $("ulang").onclick = mulai; };
addEventListener("pindah", () => { if (D) rute(); });      // sebelum data siap, mulai() yang menggambar alamat terakhir
const pasang = () => {
  Alamat.namai(Object.values(D.liga).flatMap(l => l.matches));
  LIGA = { ...D.nama, ...TJ.nama }; for (const t of Object.values(D.tim)) for (const x of t.tren || []) x.teks = TJ.tren[x.teks] || x.teks;
  if (TJ.pick) for (const l of Object.values(D.liga)) for (const m of l.matches) for (const q of m.garis) q.pick = TJ.pick(m, q);
};
Gerak.pasang(isi);
async function mulai() { try { D = await api("/api/data"); pasang(); rute(); if (!/^(live|riwayat)$/.test(Alamat.kini())) api("/api/skor").then(b => Live.tanda(Object.values(b.skor))).catch(() => { }); } catch (x) { gagal(x); } }
addEventListener("DOMContentLoaded", mulai);
