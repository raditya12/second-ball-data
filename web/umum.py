"""umum.py - isi untuk pengunjung: statistik dan peluang saja. Odds dan sumbernya dibuang di server.

Dipakai app.py. Daftar yang boleh lewat ditulis satu per satu."""
MATCH = ("id", "lg", "start", "home", "away", "waktu", "lh", "la", "p", "over", "btts", "skor")

HALAMAN = {"laga": "matches", "pencari": "finder", "simulasi": "simulator", "tim": "teams", "live": "live", "riwayat": "history", "rapor": "accuracy"}      # alamat Indonesia (/id/...) : Inggris; sama dengan bahasa.js
PER_LAGA = ("laga", "simulasi")                                  # halaman yang punya alamat per laga: /matches/<nama laga>


def pilihan(m):
    """Kejadian yang bisa dibandingkan dengan riwayat tim. garis mengikuti aturan alat.js (home/away: garis tim tuan rumah)."""
    p, o = m["p"], m["over"]
    L = [("1", 0, f"{m['home']} menang", p[0]), ("X", 0, "Berakhir seri", p[1]), ("2", 0, f"{m['away']} menang", p[2]),
         ("home", .5, f"{m['home']} menang/seri", p[0] + p[1]), ("away", -.5, f"{m['away']} menang/seri", p[1] + p[2]),
         ("over", 1.5, "2 gol atau lebih", o["1.5"]), ("over", 2.5, "3 gol atau lebih", o["2.5"]), ("over", 3.5, "4 gol atau lebih", o["3.5"]),
         ("under", 2.5, "2 gol atau kurang", 1 - o["2.5"]), ("under", 3.5, "3 gol atau kurang", 1 - o["3.5"]), ("btts", 0, "Kedua tim cetak gol", m["btts"])]
    return [dict(mk=k, garis=g, pick=t, p=round(x, 4)) for k, g, t, x in L]


def data(d):
    liga = {lg: dict(fetched=x.get("fetched"), matches=[{k: m[k] for k in MATCH} | dict(sumber=m["bandar"], garis=pilihan(m)) for m in x["matches"]]) for lg, x in d["liga"].items()}
    return {k: d[k] for k in ("dibuat", "nama", "tim", "gerak", "logo", "h2h", "rata") if k in d} | dict(liga=liga)


def riwayat(d):
    out = {}
    for i, x in d.get("laga", {}).items():
        w, o = x["pick"].get("menang"), x.get("o25"); pick = {}
        if w: pick["menang"] = {k: w[k] for k in ("mk", "garis", "pick", "p")}
        if o is not None: pick["gol"] = dict(mk="over", garis=2.5, pick="3 gol atau lebih", p=o) if o >= .5 else dict(mk="under", garis=2.5, pick="2 gol atau kurang", p=round(1 - o, 4))
        out[i] = {k: x[k] for k in ("id", "lg", "start", "home", "away", "waktu", "p", "stat", "skor", "batal") if k in x} | dict(pick=pick)
    return dict(laga=out)


def rapor(d): return dict(dibuat=d.get("dibuat"), kalibrasi=d.get("kalibrasi", {}))
