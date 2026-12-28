"""bahasa.py - buat versi Inggris situs publik dari sumber berbahasa Indonesia: py -3 bahasa.py

Sumber: web/public/s/app.js, web/public/s/halaman.js, web/hal/index.html. Hasil: web/public/s/en/*.js dan web/hal/en.html (jangan diedit langsung).
Tiap baris kamus = (potongan sumber, gantinya), dijalankan berurutan. Potongan yang tidak ditemukan = galat, jadi mengubah kalimat Indonesia
tanpa memperbarui kamus langsung ketahuan."""
import os
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")
RUTE = [("#/laga", "#/matches"), ("#/pencari", "#/finder"), ("#/simulasi", "#/simulator"), ("#/tim", "#/teams"), ("#/riwayat", "#/history")]
APP = RUTE + [("#/rapor", "#/accuracy"),
('''const ALAMAT = { matches: "laga", finder: "pencari", simulator: "simulasi", teams: "tim", history: "riwayat", accuracy: "rapor" };''', '''const ALAMAT = { laga: "matches", pencari: "finder", simulasi: "simulator", tim: "teams", riwayat: "history", rapor: "accuracy" };'''),
('''const TJ = { nama: {}, tren: {}, pick: null };''', '''const TJ = {
  nama: { G1: "Greek Super League", T1: "Turkish Super Lig" },
  tren: { "menang": "won", "kalah": "lost", "tidak terkalahkan": "unbeaten", "tanpa kemenangan": "without a win", "cetak gol": "scored", "kebobolan": "conceded", "kedua tim cetak gol": "both teams scored", "over 2.5 gol": "3 or more goals", "under 2.5 gol": "2 goals or fewer" },
  pick: (m, q) => ({ 1: `${m.home} win`, X: "Draw", 2: `${m.away} win`, home: `${m.home} avoid defeat`, away: `${m.away} avoid defeat`, over: `${Math.ceil(q.garis)} or more goals`, under: `${Math.floor(q.garis)} goals or fewer`, btts: "Both teams score" })[q.mk],
};'''),
('const TZ = "Asia/Jakarta", fmt = o => new Intl.DateTimeFormat("id-ID", { timeZone: TZ, ...o });','const fmt = o => new Intl.DateTimeFormat("en-GB", o), fUtc = fmt({ day: "numeric", month: "short", timeZone: "UTC" }), fHr = fmt({ weekday: "short" });      // jam mengikuti zona waktu pengunjung; fUtc untuk tanggal tanpa jam\nconst jm = (n, x = "match") => `${n} ${x}${n === 1 ? "" : x === "match" ? "es" : "s"}`, HU = { M: "W", S: "D", K: "L" };'),
('kunciHari = d => new Date(+new Date(d) + 7 * 36e5).toISOString().slice(0, 10)','kunciHari = d => { const x = new Date(d); return [x.getFullYear(), x.getMonth() + 1, x.getDate()].map(n => String(n).padStart(2, "0")).join("-"); }'),
('new Date(k + "T05:00:00Z")','new Date(k + "T12:00:00")'),
('fJam.format(d).replace(".", ":")','fJam.format(d)'),
('fPdk.format(d).split(",")[0]','fHr.format(d)'),
('fTgl.format(new Date(l.tgl))','fUtc.format(new Date(l.tgl))'),('fTgl.format(new Date(t.akhir))','fUtc.format(new Date(t.akhir))'),
('${fTgl.format(new Date(Object.entries(D.tim)','${fUtc.format(new Date(Object.entries(D.tim)'),
(" WIB",""),
('throw Error(d.galat || `Server menjawab ${r.status}`)','throw Error({ 404: "There is no data yet. Please check back later.", 503: "The data can\'t be read right now. Please try again shortly." }[r.status] || `The server answered with code ${r.status}.`)'),
("Memuat…","Loading…"),
('"3 gol atau lebih", m.over','"3 or more goals", m.over'),('"2 gol atau kurang", 1','"2 goals or fewer", 1'),
('"Berakhir seri"','"Draw"'),('} menang` }; };','} win` }; };'),
("<span>Seri <b>","<span>Draw <b>"),
("Hasil paling mungkin","Most likely result"),
('Kira-kira ${n} dari 10 laga seperti ini berakhir begitu.${u.p < .45 ? " Laga ini cukup seimbang." : ""}','Roughly ${n} in 10 matches like this end that way.${u.p < .45 ? " This one is fairly even." : ""}'),
("Jumlah gol condong ke ${t} (${pc(p)}). Skor yang paling mungkin","Goals lean towards ${t} (${pc(p)}). The most likely score is"),
("dari ${t.g10.length} laga terakhir berisi 3 gol atau lebih","of the last ${t.g10.length} matches had 3 or more goals"),
("Belum ada laga sepekan ini","No matches this week yet"),
('aria-label="Laga terdekat"','aria-label="Next matches"'),('`Laga ${iSorot + 1} dari ${L.length}` : "Laga berikutnya"','`Match ${iSorot + 1} of ${L.length}` : "Next match"'),
('aria-label="Laga sebelumnya"','aria-label="Previous match"'),('aria-label="Laga berikutnya"','aria-label="Next match"'),("Masuk ke lapangan","Step onto the pitch"),
("Peluang 3+ gol di laga ini ${","Chance of 3+ goals here: ${"),("`${p} poin`",'jm(p, "point")'),
('"Unggulan terbesar", "peluang menang"','"Biggest favourites", "chance to win"'),('"Banyak gol", "10 laga terakhir, 3+ gol"','"Goals galore", "last 10 matches, 3+ goals"'),('"Sedang bagus", "5 laga terakhir"','"In form", "last 5 matches"'),
('["Jam", m','["Time", m'),('["Laga", m','["Match", m'),('["3+ gol", m','["3+ goals", m'),('["Dua tim gol", m','["Both score", m'),('["Perkiraan gol", m','["Expected goals", m'),('["Skor teratas", m','["Top score", m'),
('aria-label="Pilih hari"','aria-label="Pick a day"'),('"Sepekan", `${jml("")} laga`','"All week", jm(jml(""))'),('"Hari ini"','"Today"'),("`${jml(k)} laga`","jm(jml(k))"),
('aria-label="Liga"','aria-label="League"'),("Semua liga","All leagues"),('aria-label="Bentuk daftar"','aria-label="List style"'),('["kartu", "Kartu"], ["tabel", "Tabel"]','["kartu", "Cards"], ["tabel", "Table"]'),
("${jalan} laga sudah mulai</b><span>Lihat skor dan prediksinya ›","${jm(jalan)} under way</b><span>See scores and forecasts ›"),
("Peluang ${basi} laga dalam 24 jam ke depan dihitung lebih dari sehari lalu. Pembaruannya otomatis tiap hari.","The chances for ${jm(basi)} in the next 24 hours were worked out over a day ago. They update automatically every day."),
("Data performa tim terakhir diperbarui","Team form data was last updated"),("Tidak ada laga di pilihan ini.","No matches for this selection."),
("Semua laga <small>ketuk judul kolom untuk mengurutkan","All matches <small>tap a column title to sort"),
("batang kecil = jumlah gol 10 laga terakhir, hijau = 3 gol atau lebih","small bars = goals in the last 10 matches, green = 3 or more"),
("Peluang diperbarui otomatis. Terakhir","Chances update automatically. Last update"),(", yang paling lama ${",", oldest ${"),("Peluang bukan kepastian.","Times are in your local time. A chance is not a certainty."),
('x.kd ? "kandang" : "tandang"','x.kd ? "home" : "away"'),(')}">${x.h}</span>`',')}">${HU[x.h]}</span>`'),
('"Tembakan"], ["sot", "Tepat sasaran"], ["ck", "Corner"], ["xg", "Peluang gol (xG)"], ["fl", "Pelanggaran"], ["kk", "Kartu kuning"], ["km", "Kartu merah"]','"Shots"], ["sot", "Shots on target"], ["ck", "Corners"], ["xg", "Expected goals (xG)"], ["fl", "Fouls"], ["kk", "Yellow cards"], ["km", "Red cards"]'),
('<span class="f ${l.h}">${l.h}</span>','<span class="f ${l.h}">${HU[l.h]}</span>'),('l.kd ? "kandang" : "tandang"','l.kd ? "home" : "away"'),
("Statistik laga ini belum ada.","No stats for this match yet."),("<span>Lawan</span><span>Tembakan</span><span>Tepat sasaran</span><span>Corner</span>","<span>Opponent</span><span>Shots</span><span>On target</span><span>Corners</span>"),("<span>Rata-rata</span>","<span>Average</span>"),
("`M${r.m} S${r.s} K${r.k}`","`W${r.m} D${r.s} L${r.k}`"),
("Laga ini sudah mulai atau tidak ada lagi.","This match has started or is no longer listed."),("Kembali ke daftar","Back to the list"),
('["Membaca angka pasar", `${m.sumber} sumber`], ["Memperkirakan gol"','["Reading market prices", jm(m.sumber, "source")], ["Estimating goals"'),('"Menghitung peluang"','"Working out the chances"'),('"Mencari skor teratas"','"Finding the top score"'),
("Cara model membaca laga ini","How the model reads this match"),("<span>Paling mungkin<strong>","<span>Most likely<strong>"),("Lewati animasi","Skip animation"),
("‹ Sebelumnya","‹ Previous"),("Daftar laga","All matches"),("Berikutnya ›","Next ›"),
("Laga ini sudah mulai. Prediksi di bawah adalah yang terakhir sebelum laga.","This match has started. The forecast below is the last one before kick-off."),("Lihat skor di Riwayat","See the score in History"),
("Peluang ini dihitung ${waktu(m.waktu)}, sudah lebih dari 24 jam.","These chances were worked out on ${waktu(m.waktu)}, more than 24 hours ago."),
("Peluang gol / laga*","xG per match*"),("Kandang / tandang","Home / away"),("<span>5 terakhir</span>","<span>Last 5</span>"),
("M menang, S seri, K kalah. *Rata-rata gol yang seharusnya tercipta dari tembakan mereka (xG).","W win, D draw, L loss. *Expected goals (xG): the goals their shots would normally produce."),
("5 laga terakhir <small>liga saja, ketuk laga untuk lengkapnya","Last 5 matches <small>league only, tap a match for full stats"),('aria-label="Pilih tim"','aria-label="Pick a team"'),
("Angka besar milik tim itu, angka kecil milik lawannya. Laga piala tidak termasuk. Data liga ini sampai ${","Large numbers belong to the team, small ones to the opponent. Cup matches are not included. Data for this league runs to ${"),(", jadi laga yang lebih baru belum masuk.",", so newer matches are not in yet."),
("Siapa yang menang? <small>dihitung ${","Who wins? <small>worked out ${"),('[`${hn} menang`, "Seri", `${an} menang`]','[`${hn} win`, "Draw", `${an} win`]'),
("Skor paling mungkin</h2>","Most likely scores</h2>"),("Peluang tiap skor <small","Chance of each score <small"),(">rata-rata gol ${",">average goals ${"),
("Peluang disarikan dari angka pasar (odds) ${m.sumber} sumber. Statistik tim di halaman ini hanya pembanding, tidak ikut dihitung.",'Chances are distilled from market prices (odds) across ${jm(m.sumber, "source")}. The team stats on this page are for comparison only and are not part of the calculation.'),
("Perubahan peluang</h2>","How the chances moved</h2>"),("<th>Peluang</th><th>${","<th>Chance</th><th>${"),("Naik / turun","Change"),('br("Seri", 2)','br("Draw", 2)'),("<td>Perkiraan gol</td>","<td>Expected goals</td>"),
("Tren teratas <small>10 laga liga terakhir","Top trends <small>last 10 league matches"),("${t.teks} di ${t.n} dari ${t.dari} laga terakhir.","${t.teks} in ${t.n} of the last ${t.dari} matches."),
("<h2>Hasil <small>10 laga liga terakhir","<h2>Results <small>last 10 league matches"),("<small>${hn} menang</small>","<small>${hn} wins</small>"),("<small>${an} menang</small>","<small>${an} wins</small>"),("<b>SERI</b>","<b>DRAWS</b>"),
("Gol dan kedua tim cetak gol","Goals and both teams to score"),('"2 gol atau lebih"','"2 or more goals"'),('baris("3 gol atau lebih"','baris("3 or more goals"'),('"4 gol atau lebih"','"4 or more goals"'),('"Kedua tim cetak gol"','"Both teams score"'),
("${kh} dan ${ka}: 10 laga liga terakhir. Model: peluang untuk laga ini. ","${kh} and ${ka}: last 10 league matches. Model: the chance for this match. "),('Garis tegak = 50%. Untuk "kedua tim cetak gol", angka model biasanya sekitar 2% terlalu rendah.','Vertical line = 50%. For "both teams score", the model usually runs about 2% too low.'),
("Tembakan <small>10 laga liga terakhir","Shooting <small>last 10 league matches"),('ktk("Peluang gol / laga"','ktk("xG per match"'),('ktk("Tembakan"','ktk("Shots"'),('ktk("Tepat sasaran"','ktk("On target"'),("<h2>Performa</h2>","<h2>Form</h2>"),
('H.kandang, "Kandang"]','H.kandang, "Home"]'),('A.tandang, "Tandang"]','A.tandang, "Away"]'),("${pt} POIN",'${jm(pt, "point").toUpperCase()}'),
("${n}, ${v.n} terakhir: <b>${v.m}M ${v.s}S ${v.k}K</b>, mencetak ${z(v.gf)}, kebobolan ${z(v.ga)} per laga.<br>Laga terakhir di data:","${n}, last ${v.n}: <b>${v.m}W ${v.s}D ${v.k}L</b>, scoring ${z(v.gf)} and conceding ${z(v.ga)} per match.<br>Latest match in the data:"),
("Hanya laga liga (termasuk musim lalu bila perlu), piala tidak dihitung. Tren dan performa hanya untuk bahan pertimbangan, tidak ikut dihitung di peluang.","League matches only (including last season where needed), no cups. Trends and form are background, not part of the chances."),
("Data performa salah satu tim belum ada, jadi performanya tidak ditampilkan.","Form data is missing for one of the teams, so it is not shown."),
("Unduh kartu untuk X (bahasa Inggris)","Download image"),("Membuat gambar…","Creating image…"),("Kartu gagal dibuat. Periksa internet, lalu coba lagi.","The image could not be created. Check your connection and try again."),
('["M", "Benar"] : ["K", "Meleset"]','["M", "Correct"] : ["K", "Missed"]'),
("Kata model (%)","Model says (%)"),("Kenyataannya (%)","What happened (%)"),('"Selisih gol" : "Jumlah gol"}: model ${pc(x.p, 1)}, nyata ${','"Goal difference" : "Total goals"}: model ${pc(x.p, 1)}, actual ${'),("Grafik kalibrasi: titik dekat garis putus-putus berarti peluang model akurat","Calibration chart: dots near the dashed line mean the model's chances are accurate"),("</i>Selisih gol<","</i>Goal difference<"),("</i>Jumlah gol<","</i>Total goals<"),


('["riwayat", "Per laga"], ["rapor", "Akurasi"]','["history", "By match"], ["accuracy", "Accuracy"]'),
('["menang", "Hasil laga"], ["gol", "Jumlah gol"]','["menang", "Match result"], ["gol", "Total goals"]'),('[["", "Semua"], ["+", "Benar"], ["-", "Meleset"]]','[["", "All"], ["+", "Correct"], ["-", "Missed"]]'),

('placeholder="Cari tim"', 'placeholder="Search a team"'),('aria-label="Cari tim"','aria-label="Search a team"'),
('aria-label="Status laga"','aria-label="Match status"'),('"Semua status"','"Any status"'),('["main", "Sedang main"]','["main", "In play"]'),('["selesai", "Selesai"]','["selesai", "Finished"]'),('["tunggu", "Menunggu skor"]','["tunggu", "Awaiting score"]'),('["batal", "Ditunda / batal"]','["batal", "Postponed / cancelled"]'),('aria-label="Benar atau meleset dilihat dari"','aria-label="Judge correct or missed by"'),('aria-label="Hasil prediksi"','aria-label="Forecast outcome"'),

("Hapus filter","Clear filters"),("Sebagian skor belum bisa diambil. Prediksinya tetap tersimpan.","Some scores could not be fetched. The forecasts are still saved."),

("${des(r.p, 1)} benar","${des(r.p, 1)} correct"),



("Tidak ada laga yang cocok.","No matching matches."),("Belum ada laga yang sudah mulai di pilihan ini.","No match in this selection has started yet."),("Lihat ${lain} laga di waktu lain","See ${jm(lain)} from other dates"),
('? "Sedang main" : fHari','? "In play" : fHari'),('m.menit || "Main"','{ "Turun minum": "Half-time" }[m.menit] || m.menit || "Live"'),
("Sementara ${x[1].toLowerCase()}","${x[1]} so far"),("Statistik tim saja: ${","Team stats only: ${"),(", seri ${pc(",", draw ${pc("),

("Coba lagi</button>","Try again</button>"),
('h === "#/accuracy" || h === "#/history" ? "riwayat"','h === "#/accuracy" || h === "#/history" ? "history"'),
("/^#\\/(pencari|simulasi|tim)/","/^#\\/(finder|simulator|teams)/"),("/^#\\/(laga|m\\/)/","/^#\\/(matches|m\\/)/"),("!/^#\\/laga/","!/^#\\/matches/"),("/^#\\/(rapor|riwayat|pencari|tim|simulasi)$/","/^#\\/(accuracy|history|finder|teams|simulator)$/"),("/^#\\/(laga|pencari)$/","/^#\\/(matches|finder)$/"),
("decodeURIComponent(h.slice(11))","decodeURIComponent(h.slice(12))"),
('kepalaW("rapor", "Seberapa akurat?", "Peluang model dibandingkan dengan yang benar-benar terjadi di laga yang sudah lewat."', 'kepalaW("accuracy", "How accurate is it?", "The model\'s chances compared with what actually happened in past matches."'),
('Kata model dan kenyataannya<small>makin dekat garis, makin akurat', 'Forecast against reality<small>closer to the line is better'),
('Hasil yang paling diunggulkan', 'The most likely result'),
('benar di uji 13.891 laga lama', 'correct across 13,891 past matches'),
('Sepak bola memang sering mengejutkan, jadi peluang tinggi pun bisa meleset.', 'Football is full of surprises, so even a high chance can miss.'),
('<h2>Jumlah gol<small>garis putih = kata model', '<h2>Total goals<small>white line = model'),
('Contohnya, dari 100 perkiraan dengan peluang 70%, sekitar 70 benar.', 'For example, out of 100 forecasts with a 70% chance, about 70 come true.'),
('Belum ada laga selesai di pilihan ini.', 'No finished matches in this selection yet.'),
('${r.n} laga selesai</small>', '${jm(r.n)} finished</small>'),
('<span>benar, ${r.kalah} meleset</span>', '<span>correct, ${r.kalah} missed</span>'),
('Garis putih = yang diharapkan model, ', 'White line = what the model expected, '),
(' Laganya masih sedikit, belum bisa disimpulkan.', ' Too few matches so far to draw conclusions.'),
('Laga demi laga<small>terbaru di akhir', 'Match by match<small>latest last'),
('${r.menang} benar, ${r.kalah} meleset', '${r.menang} correct, ${r.kalah} missed'),
('</i>Benar<', '</i>Correct<'),
('</i>Meleset<', '</i>Missed<'),
('Pasar atau statistik?<small>siapa lebih sering benar', 'Market or stats?<small>which is right more often'),
('bar("Angka pasar"', 'bar("Market prices"'),
('bar("Statistik tim"', 'bar("Team stats"'),
('Belum ada laga yang punya kedua perkiraan.', 'No match has both forecasts yet.'),
('Situs ini memakai angka pasar. Di uji 13.891 laga lama, benarnya 53,4% lawan 52,2%.', 'This site uses market prices. Across 13,891 past matches they were right 53.4% of the time, against 52.2%.'),
('selesai: "Selesai", batal: "Ditunda / batal"', 'selesai: "Finished", batal: "Postponed / cancelled"'),
('|| "Menunggu skor"', '|| "Awaiting score"'),
('Peluang model: ${', 'Model chances: ${'),
('<p>Dihitung ${', '<p>Worked out ${'),
('Lihat analisa laga', 'See match analysis'),
('kepalaW("riwayat", "Riwayat prediksi", "Prediksi dikunci sebelum laga mulai dan tidak diubah lagi. Yang meleset tetap ditampilkan."', 'kepalaW("history", "Forecast history", "Forecasts are locked before kick-off and never changed. The misses stay visible."'),
('<span role="status">${L.length} laga</span>', '<span role="status">${jm(L.length)}</span>'),
('${B} dari ${N.length} benar', '${B} of ${N.length} correct'),
('Ketuk satu laga untuk rinciannya. Perkiraan jumlah gol dicatat mulai 27 Desember 2026.', 'Tap a match for details. Total goals forecasts have been tracked since 27 December 2026. Times are in your local time.'),
('"Belum ada hasil"', '"No results yet"'),
('<h3>Waktu laga</h3><div role="group" aria-label="Waktu laga">${[["1", "24 jam"], ["7", "7 hari"], ["30", "30 hari"], ["0", "Semua"]]', '<h3>Period</h3><div role="group" aria-label="Period">${[["1", "24 hours"], ["7", "7 days"], ["30", "30 days"], ["0", "All"]]'),
('<h3>Hasil prediksi</h3>', '<h3>Forecast outcome</h3>'),
('textContent = `${n} laga`', 'textContent = jm(n)'),
('${r.menang} benar</span> <span class="K">${r.kalah} meleset</span>', '${r.menang} correct</span> <span class="K">${r.kalah} missed</span>'),
('`${pc(r.menang / r.n)} benar`', '`${pc(r.menang / r.n)} correct`'),
('<h3>Hari laga</h3>', '<h3>Match day</h3>'), ('<h3>Tampilan</h3>', '<h3>View</h3>'),
('Laga sepekan ini</h1><div', 'Matches this week</h1><div'),
]
HALAMAN = RUTE + [





('new Date(k + "T05:00:00Z")','new Date(k + "T12:00:00")'),(" WIB",""),
("${r.x} dari ${r.n}</small>","${r.x} of ${r.n}</small>"),("belum ada</small>","none yet</small>"),
('["10 laga terakhir", x','["Last 10", x'),('["Peluang", x','["Chance", x'),('["Musim ini", x','["This season", x'),('["Pertemuan", x','["Head to head", x'),('["Jam main", x','["Kick-off", x'),
('"Kuat" : f <= 2 / 3 ? "Sedang" : "Lemah", `peringkat ${P[0]} dari ${P[1]}`','"Strong" : f <= 2 / 3 ? "Average" : "Weak", `ranked ${P[0]} of ${P[1]}`'),
('"Banyak gol" : d < -.2 ? "Sedikit gol" : "Rata-rata", `${des(r, 1)} gol, liga ${','"High" : d < -.2 ? "Low" : "Average", `${des(r, 1)} goals, league ${'),
('aria-label="Simpan ${','aria-label="Save ${'),("<i>Peluang</i>","<i>Chance</i>"),("<i>Pertemuan</i>","<i>Head to head</i>"),("<i>Musim ini</i>","<i>This season</i>"),('t ? "Lawan" : "Kebiasaan"','t ? "Opponent" : "Usual goals"'),('t ? "10 laga terakhir" : "10 laga tiap tim"','t ? "Last 10 matches" : "Last 10 of each team"'),("${r.l10.x} dari ${r.l10.n} kena","hit in ${r.l10.x} of ${r.l10.n}"),
("· peluang ${pc(q.p)}","· ${pc(q.p)} chance"),("`biasanya ${des(r, 1)} gol per laga`, `${des(k, 1)} gol`","`usually ${des(r, 1)} goals per match`, `${des(k, 1)} goals`"),("`peluang menang ${pc(a)} jadi ${pc(b)}`","`chance to win ${pc(a)} to ${pc(b)}`"),
('"Riwayat terbaik", "10 laga terakhir"','"Best records", "last 10 matches"'),('"Lagi tajam", "5 laga terakhir"','"Scoring freely", "last 5 matches"'),('"Peluang naik", "sejak pertama dihitung"','"Chances rising", "since first worked out"'),
("${X.length} statistik</span>",'${jm(X.length, "stat")}</span>'),("Salin daftar","Copy list"),("Belum ada yang kamu simpan. Ketuk bintang di sebelah kiri.","Nothing saved yet. Tap the star next to a stat."),("Tidak ada yang cocok. Coba longgarkan saringannya.","Nothing matches. Try loosening the filters."),("Tampilkan ${Math.min(25, X.length - cr.n)} lagi","Show ${Math.min(25, X.length - cr.n)} more"),
("Peluang adalah perkiraan untuk laga ini. Pertemuan, musim ini, dan 10 laga terakhir hanya hitungan masa lalu, tidak mengubah peluang. Untuk jumlah gol, laga kedua tim digabung.","Chance is the forecast for this match. Head to head, this season and last 10 only count past matches and do not change the chance. For goals, both teams' matches are combined."),
("<h1>Pencari statistik</h1>","<h1>Stat finder</h1>"),("Cari kejadian di laga sepekan ini, lengkap dengan seberapa sering terjadi di laga sebelumnya.","Search this week's matches and see how often each outcome happened before."),
('aria-label="Jenis statistik"','aria-label="Type of stat"'),
('placeholder="Cari tim"','placeholder="Search a team"'),('aria-label="Cari tim"','aria-label="Search a team"'),('aria-label="Liga"','aria-label="League"'),("Semua liga","All leagues"),('["", "Sepekan"]','["", "All week"]'),('aria-label="Urutkan"','aria-label="Sort by"'),
("| peluang ${pc(q.p)} | 10 laga ${","| ${pc(q.p)} chance | last 10: ${"),('"Tersalin"','"Copied"'),('"Gagal menyalin"','"Copy failed"'),
("<h1>Simulasi laga</h1>","<h1>Match simulator</h1>"),('[["gol", S.reduce', '[["goals", S.reduce'),('["menang kandang", n(','["home wins", n('),('["seri", n(','["draws", n('),('["menang tandang", n(','["away wins", n('),('"Gol terbanyak di undian ini" : "Laga berikutnya"','"Most goals in this run" : "Next match"'),('Mainkan laga ini','Play this match'),('`Mengundi ${i + 1} dari ${U.length}`','`Drawing ${i + 1} of ${U.length}`'),
("Skor diundi dari peluang model, jadi tiap putaran bisa beda. Ini permainan peluang, bukan ramalan skor.","Scores are drawn from the model's chances, so every run can differ. It shows what could happen, not what will."),("Simulasikan semua (${L.length} laga)","Simulate all (${jm(L.length)})"),("Belum ada laga sepekan ini.","No matches this week yet."),("<span>Seri <b>","<span>Draw <b>"),("Mainkan ›","Play ›"),("Undi ulang semua","Simulate all again"),
("Laga ini sudah tidak ada di daftar.","This match is no longer listed."),("Kembali ke simulasi","Back to the simulator"),('id="smMenit">Siap<','id="smMenit">Ready<'),("Mulai simulasi","Start simulation"),("Cepat 4×","4× speed"),("Langsung ke akhir","Skip to full time"),(">Kamera: samping<",">Camera: sideline<"),("`Kamera: ${[\"samping\", \"belakang bola\", \"udara\"][kam]}`","`Camera: ${[\"sideline\", \"behind the ball\", \"aerial\"][kam]}`"),("Tarik bola ke arah gawang untuk menendang. Geser lapangan untuk memutar kamera.","Drag the ball towards a goal to shoot. Drag the pitch to turn the camera."),(">GOL!<",">GOAL!<"),("Bola. Panah kiri atau kanan untuk menendang ke gawang","Ball. Left or right arrow to shoot at a goal"),("`Golmu: ${mu[0]} dari ${mu[1]} tendangan`","`Your goals: ${mu[0]} from ${jm(mu[1], \"shot\")}`"),("Gol dari tendanganmu dihitung terpisah dan tidak mengubah skor simulasi.","Goals from your own shots are counted separately and do not change the simulated score."),("‹ Semua laga","‹ All matches"),("Analisa laga ini ›","Match analysis ›"),
("Kalau laga ini dimainkan 10.000 kali <small>diundi barusan dari peluang model","If this match were played 10,000 times <small>just drawn from the model's chances"),("<h3>Siapa menang</h3>","<h3>Who wins</h3>"),('[m.home, "Seri", m.away]','[m.home, "Draw", m.away]'),("<h3>Skor paling sering</h3>","<h3>Most common scores</h3>"),("<h3>Jumlah gol</h3>","<h3>Total goals</h3>"),('i === 6 ? "6+ gol" : `${i} gol`','i === 6 ? "6+ goals" : jm(i, "goal")'),
("Rata-rata gol menurut model: ${","Average goals according to the model: ${"),("Menit gol diacak rata, hanya untuk tontonan.","Goal minutes are random and just for show."),('"Main lagi"','"Play again"'),('textContent = "Selesai"','textContent = "Full time"'),("</b> Gol ${esc(","</b> Goal: ${esc("),('"Sedang main"','"Playing"'),
('["Poin/laga"','["Points/match"'),('gf: ["Gol"','gf: ["Goals"'),('["Kebobolan", 2','["Conceded", 2'),('["xG lawan"','["xG against"'),('["Tembakan", 1','["Shots", 1'),('["Tepat sasaran", 1','["On target", 1'),('["Corner", 1','["Corners", 1'),('["Kartu kuning", 1','["Yellow cards", 1'),('["3+ gol"','["3+ goals"'),('["Dua tim gol", "%"','["Both score", "%"'),
("<h1>Data tim</h1>","<h1>Team stats</h1>"),('Pilih liga, lalu ketuk tim untuk melihat kekuatan dan kelemahannya. Ketuk huruf hasil laga untuk melihat lawan dan skornya.','Pick a league, then tap a team to see its strengths and weaknesses. Tap a W, D or L to see the opponent and the score.'),
('aria-haspopup="dialog" aria-label="${esc(`${n} ${l.skor} ${klubCsv(dt.lg, l.lawan)[1]}`)}">${l.h}</button>','aria-haspopup="dialog" aria-label="${esc(`${n} ${l.skor} ${klubCsv(dt.lg, l.lawan)[1]}`)}">${HU[l.h]}</button>'),('<span class="f ${x.h}">${x.h}</span><small>${fTgl.format(new Date(x.tgl))}','<span class="f ${x.h}">${HU[x.h]}</span><small>${fUtc.format(new Date(x.tgl))}'),('${LIGA[dt.lg]} · ${fTgl.format(new Date(l.tgl))}','${LIGA[dt.lg]} · ${fUtc.format(new Date(l.tgl))}'),
('{ M: `${n} menang`, S: "Seri", K: `${w[1]} menang` }','{ M: `${n} won`, S: "Draw", K: `${w[1]} won` }'),('<small>${fTgl.format(new Date(l.tgl))}</small>${[H, A]','<small>${fUtc.format(new Date(l.tgl))}</small>${[H, A]'),('id="lmJ">5 laga terakhir <span>','id="lmJ">Last 5 matches <span>'),('data-tutup aria-label="Tutup">','data-tutup aria-label="Close">'),('Statistik laga ini belum ada.','No stats for this match yet.'),('Hanya laga liga, piala tidak termasuk.','League matches only, cups not included.'),('aria-label="Rentang laga"','aria-label="Match range"'),('<h3>Rentang laga</h3>','<h3>Match range</h3>'),('<h3>Cari tim</h3>','<h3>Find a team</h3>'),('y.n)} poin/laga`','y.n)} points/match`'),('musim: "Musim ini", l10: "10 terakhir", kandang: "Kandang", tandang: "Tandang"','musim: "This season", l10: "Last 10", kandang: "Home", tandang: "Away"'),('th("nama", "Tim")','th("nama", "Team")'),('<th>5 terakhir</th><th>M-S-K</th>','<th>Last 5</th><th>W-D-L</th>'),('"3 gol atau lebih", "under 2.5 gol": "2 gol atau kurang"','"3 or more goals", "under 2.5 gol": "2 goals or fewer"'),('aria-label="Profil tim"','aria-label="Team profile"'),('`Peringkat ${t.pos[0]} · `','`Ranked ${t.pos[0]} · `'),('${x.msk[0]} menang, ${x.msk[1]} seri, ${x.msk[2]} kalah','${x.msk[0]} won, ${x.msk[1]} drawn, ${x.msk[2]} lost'),('<small>poin/laga</small>','<small>points/match</small>'),('`ke-${u[0]}`','`#${u[0]}`'),('Gol, 10 laga terakhir','Goals, last 10 matches'),('Atas mencetak, bawah kebobolan','Top scored, bottom conceded'),('<h3>5 laga terakhir</h3>','<h3>Last 5 matches</h3>'),('${t.tren[0].n} dari ${t.tren[0].dari} laga','${t.tren[0].n} of ${t.tren[0].dari} matches'),('<span>Laga berikutnya</span>','<span>Next match</span>'),('Peta kekuatan <small>ketuk logo untuk membuka tim</small>','Strength map <small>tap a logo to open the team</small>'),('Rapat, kurang tajam','Solid, lacks goals'),('Tajam dan rapat','Sharp and solid'),('Masih kesulitan','Struggling'),('Tajam, tapi terbuka','Sharp but open'),(', xG lawan ${',', xG against ${'),('Makin ke kanan, makin banyak peluang dibuat','Further right: creates more chances'),('Makin ke atas, makin sedikit peluang diberikan','Further up: allows fewer chances'),('<dt>Gol per laga</dt>','<dt>Goals per match</dt>'),('<dt>Laga 3+ gol</dt>','<dt>3+ goal matches</dt>'),('<dt>Dua tim gol</dt>','<dt>Both teams score</dt>'),('Tidak ada tim dengan nama itu di liga ini.','No team with that name in this league.'),('Angka rata-rata per laga liga. Hijau = seperempat terbaik di liga, merah = seperempat terbawah. Kandang dan tandang memakai 10 laga terakhir di sana, bisa termasuk musim lalu. Data diperbarui ${waktu(D.dibuat)} dan bisa tertinggal beberapa hari dari laga terbaru.','Figures are averages per league match. Green = best quarter of the league, red = bottom quarter. Home and away use the last 10 matches there, which may include last season. Data updated ${waktu(D.dibuat)} and can lag a few days behind the latest matches.'),
("Kenali laganya lewat data","Know the match through data"),("Statistik tim, peluang hasil, dan simulasi untuk ${liga.length} liga Eropa.","Team stats, match chances and simulations for ${liga.length} European leagues."),("Lihat laga pekan ini","See this week's matches"),("Coba simulasi","Try the simulator"),
("laga dalam sepekan","matches this week"),("Tiap laga punya peluang menang, seri, dan perkiraan skornya sendiri.","Each one has its own win and draw chances, plus the most likely scores."),("tim dibedah datanya","teams under the microscope"),("Gol, xG, tembakan, corner, sampai kartu, dari laga yang sudah selesai.","Goals, xG, shots, corners and cards, all from finished matches."),("10.000 kali</b><strong>satu laga kami mainkan ulang","10,000 times</b><strong>we replay a single match"),("Untuk melihat hasil mana yang paling sering muncul.","To see which results come up most often."),(">Mainkan ${",">Play ${"),('aria-label="Ganti warna stadion"','aria-label="Change stadium colours"'),
("Cari statistik, lihat riwayatnya","Find a stat, see its record"),("Seberapa sering tim ini menang? Apakah laganya biasa banyak gol? Lihat hitungannya di 10 laga terakhir, musim ini, dan saat kedua tim bertemu.","How often does this team win? Do its matches usually have goals? See the count over the last 10 matches, this season and past meetings."),("Buka Pencari ›","Open the finder ›"),
("Mainkan laganya 10.000 kali","Play the match 10,000 times"),(", skor yang paling sering keluar:",", most common scores:"),("Buka Simulasi ›","Open the simulator ›"),("Bandingkan data tim","Compare team stats"),("Gol, xG, tembakan, corner, dan kartu untuk ${Object.keys(D.tim).length} tim.","Goals, xG, shots, corners and cards for ${Object.keys(D.tim).length} teams."),('["Gol", "gf"], ["Kebobolan", "ga"], ["xG", "xg"], ["Corner", "ck"], ["Kartu kuning", "kk"]','["Goals", "gf"], ["Conceded", "ga"], ["xG", "xg"], ["Corners", "ck"], ["Yellow cards", "kk"]'),("Buka Data tim ›","Open team stats ›"),
("Dari mana angkanya","Where the numbers come from"),("<b>Statistik tim</b><span>Gol, xG, tembakan, corner, dan kartu dihitung dari laga liga yang sudah selesai.","<b>Team stats</b><span>Goals, xG, shots, corners and cards are counted from finished league matches."),("<b>Peluang laga</b><span>Disarikan dari angka pasar (odds) banyak sumber, karena terbukti lebih tepat daripada statistik tim saja.","<b>Match chances</b><span>Distilled from market prices (odds) across many sources, because in our tests they beat team stats alone."),("<b>Dicek lagi</b><span>Perkiraan dikunci sebelum laga mulai, lalu dicocokkan dengan skor akhirnya.","<b>Checked afterwards</b><span>Forecasts are locked before kick-off, then compared with the final score."),
("Hasilnya tidak disembunyikan","We don't hide the misses"),("Perkiraan yang meleset tetap tercatat. Di uji laga lama, hasil yang paling diunggulkan benar 53%. Sepak bola sering mengejutkan, jadi baca peluang sebagai peluang.","Wrong forecasts stay on record. In tests on past matches, the most likely result was correct 53% of the time. Football is full of surprises, so read a chance as a chance."),("Lihat riwayat","See the history"),("Data dan statistik sepak bola untuk informasi, bukan ajakan bertaruh.","Football data and stats for information only, not betting advice."),
('aria-label="Pilih liga"','aria-label="Choose a league"'),('`${n} laga` : "Data tim"','jm(n) : "Team stats"'),('Bongkar satu laga','Take a match apart'),('aria-label="Pilih laga"','aria-label="Choose a match"'),('Dari 100 laga: ','Out of 100 matches: '),('53 benar','53 correct'),('47 meleset','47 missed'),('<small>Seri</small>','<small>Draw</small>'),('>Mainkan 10.000 kali<','>Play 10,000 times<'),('Peluang tiap skor menurut model',"The model's chance for each score"),('${n.toLocaleString(document.documentElement.lang)} laga dimainkan','${n.toLocaleString(document.documentElement.lang)} matches played'),('10.000 laga selesai dimainkan','All 10,000 matches played'),('"Mainkan lagi"','"Play again"'),('Rata-rata per laga musim ini. Angka hijau lebih baik.','Averages per match this season. Green is better.'),('Data musim ini belum cukup untuk kedua tim.','Not enough data this season for both teams.'),
('aria-label="Halaman sebelumnya"','aria-label="Previous page"'),('aria-label="Halaman berikutnya"','aria-label="Next page"'),('aria-label="Halaman ${n}"','aria-label="Page ${n}"'),('<p>Laga ${mulai + 1}–${mulai + Y.length} dari ${L.length}</p>','<p>Matches ${mulai + 1}–${mulai + Y.length} of ${L.length}</p>'),('aria-label="Halaman laga"','aria-label="Match pages"'),
('<h3>Hari laga</h3><div role="group" aria-label="Hari laga"', '<h3>Match day</h3><div role="group" aria-label="Match day"'),('<small>Urutkan</small>', '<small>Sort by</small>'),('<small>Disimpan</small>', '<small>Saved</small>'),('`${new Set(saringQ(Q, { hari: k }).map(x => x.m.id)).size} laga`', 'jm(new Set(saringQ(Q, { hari: k }).map(x => x.m.id)).size)'),('["semua", "Semua", "Semua jenis statistik"], ["hasil", "Hasil laga", "Menang, seri, atau tidak kalah"], ["gol", "Jumlah gol", "Banyak sedikitnya gol"], ["btts", "Dua tim gol", "Kedua tim mencetak gol"]','["semua", "All", "Every type of stat"], ["hasil", "Result", "Win, draw or avoid defeat"], ["gol", "Goals", "How many goals there are"], ["btts", "Both score", "Both teams find the net"]'),(">Peluang minimal</label>",">Minimum chance</label>"),('aria-label="Geser peluang minimal"','aria-label="Slide to set minimum chance"'),('`${saringQ(Q, { mk: k }).length} statistik`','jm(saringQ(Q, { mk: k }).length, "stat")'),
]
HAL = RUTE + [('lang="id"','lang="en"'),("</svg>Laga<","</svg>Matches<"),("</svg>Pencari<","</svg>Finder<"),("</svg>Simulasi<","</svg>Simulator<"),("</svg>Data tim<","</svg>Teams<"),("</svg>Riwayat<","</svg>History<"),("Memuat…","Loading…"),('data-nav="pencari"','data-nav="finder"'),('data-nav="simulasi"','data-nav="simulator"'),('data-nav="tim"','data-nav="teams"'),('data-nav="riwayat"','data-nav="history"'),
("Statistik sepak bola, peluang laga, dan simulasi untuk 12 liga Eropa.", "Football stats, match chances and simulations for 12 European leagues."), ("/s/app.js", "/s/en/app.js"), ("/s/halaman.js", "/s/en/halaman.js"),
('aria-label="Bahasa"><span>ID</span><a href="/" hreflang="en" lang="en" title="English">EN</a>', 'aria-label="Language"><a href="/id" hreflang="id" lang="id" title="Bahasa Indonesia">ID</a><span>EN</span>')]
BERKAS = [("public/s/app.js", "public/s/en/app.js", APP), ("public/s/halaman.js", "public/s/en/halaman.js", HALAMAN), ("hal/index.html", "hal/en.html", HAL)]


def susun():
    """{jalur hasil: isi}"""
    out = {}
    for asal, ke, kamus, *umum in BERKAS:
        s = open(os.path.join(WEB, asal), encoding="utf-8").read()
        for a, b in (umum[0] if umum else ()): s = s.replace(a, b)
        hilang = [a for a, b in kamus if a not in s or (s := s.replace(a, b)) is None]
        if hilang: raise SystemExit(f"[!] {asal}: potongan kamus tidak ditemukan:\n  " + "\n  ".join(hilang))
        out[os.path.join(WEB, ke)] = s
    return out


if __name__ == "__main__":
    for f, s in susun().items():
        os.makedirs(os.path.dirname(f), exist_ok=True); open(f, "w", encoding="utf-8", newline="\n").write(s); print("dibuat", os.path.relpath(f, WEB))
