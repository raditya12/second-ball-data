"""kartu.py - ubah event mentah The Odds API jadi kartu match untuk UI.
Semua angka berasal dari model/predict_v5.py dan model/engine.py (salinan otomatis, jangan diedit di sini)."""
import hashlib, json, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "model"))
import engine as e
import predict_v5 as P

# berubah bila rumus berubah, supaya kartu lama dihitung ulang
VERSI = hashlib.sha256(b"".join(open(f, "rb").read().replace(b"\r", b"") for f in (os.path.abspath(__file__), e.__file__, P.__file__))).hexdigest()[:12]

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "liga.json"), encoding="utf-8") as _f: LIGA = {k: v["nama"] for k, v in json.load(_f).items()}


def nama_pick(mk, garis, h, a):
    if mk in ("over", "under"): return f"{'Over' if mk == 'over' else 'Under'} {garis:g} gol"
    return P.label(mk, garis, h, a).replace(" 0 (DNB)", " (seri uang kembali)")


def arti(mk, garis, h, a):
    """Penjelasan pilihan dalam bahasa sehari-hari."""
    if mk in ("1", "2"): return f"Menang kalau {h if mk == '1' else a} menang."
    if mk == "X": return "Menang kalau hasilnya seri."
    if abs(garis * 2 - round(garis * 2)) > 1e-6:
        return f"Dibagi dua: setengah di {nama_pick(mk, garis - .25, h, a)}, setengah di {nama_pick(mk, garis + .25, h, a)}."
    bulat = garis == int(garis)
    if mk in ("over", "under"):
        n = int(garis) + 1 if mk == "over" else (int(garis) - 1 if bulat else int(garis))
        return f"Menang kalau total gol {n} atau {'lebih' if mk == 'over' else 'kurang'}." + (f" Pas {garis:g} gol, uang kembali." if bulat else "")
    t, L = (h, garis) if mk == "home" else (a, -garis)
    if L == 0: return f"Menang kalau {t} menang. Kalau seri, uang kembali."
    n = int(abs(L))
    if L < 0: s = f"Menang kalau {t} menang" + (f" dengan selisih {n + 1} gol atau lebih." if n else ".")
    elif bulat: s = f"Menang kalau {t} tidak kalah" + (f", atau kalah dengan selisih kurang dari {n} gol." if n > 1 else ".")
    else: s = f"Menang kalau {t} tidak kalah" + (f", atau kalah dengan selisih maksimal {n} gol." if n else ".")
    return s + (f" {'Menang' if L < 0 else 'Kalah'} pas {n} gol, uang kembali." if bulat else "")


def peluang_hasil(M, mk, garis):
    """[menang, menang setengah, uang kembali, kalah setengah, kalah] untuk satu garis."""
    if mk in "1X2": w = float(e.p1x2(M)[0]["1X2".index(mk)]); return [round(w, 4), 0, 0, 0, round(1 - w, 4)]
    v, s = {"home": (e.MARGIN, garis), "away": (-e.MARGIN, -garis), "over": (e.TOTAL, -garis), "under": (-e.TOTAL, garis)}[mk]
    r = e.settle(v, s); return [round(float(M[0][np.abs(r - x) < 1e-9].sum()), 4) for x in (1, .5, 0, -.5, -1)]


def _baris(q, h, a, M, rata):
    return dict(hasil=peluang_hasil(M, q.mk, float(q.garis)), rata=round(float(rata[(q.mk, q.garis)]), 2), mk=q.mk, garis=float(q.garis), pick=nama_pick(q.mk, q.garis, h, a), arti=arti(q.mk, q.garis, h, a), p=round(float(q.p), 4), wajar=round(float(q.fair), 3),
                odds=round(float(q.odds), 3), bandar=q.bandar, ev=round(float(q.ev), 4), n=int(q.n))


def _utama(t, sisi):
    """Garis utama, aturan sama dengan predict_v5.upcoming(): >=2 bandar bila ada, paling dekat 50:50."""
    x = t[t.mk.isin(sisi)]
    if not len(x): return None
    if sisi[0] != "1":
        x = x[x.n >= 2] if (x.n >= 2).any() else x
        x = x[x.garis == x.garis.iloc[int((x.p - .5).abs().to_numpy().argmin())]]
    return next(x.sort_values("p", ascending=False).head(1).itertuples())


def kartu(ev, lg, waktu):
    r = P.table(ev)
    if r is None: return None
    t, lam, res, nb = r
    h, a = ev["home_team"], ev["away_team"]
    M = e.score_matrix(lam[0], lam[1], P.RHO)
    rata = P.quotes(ev).groupby(["mk", "line"]).odds.median()      # nilai tengah, bukan odds terbaik
    top = np.argsort(M[0].ravel())[::-1][:5]
    b = lambda s: (lambda q: _baris(q, h, a, M, rata) if q is not None else None)(_utama(t, s))
    return dict(id=ev["id"], lg=lg, waktu=waktu, sumber=ev.get("sumber", "The Odds API"), start=ev["commence_time"], home=h, away=a, bandar=int(nb), selisih=round(float(res), 4),
                lh=round(float(lam[0]), 3), la=round(float(lam[1]), 3), p=[round(float(x), 4) for x in e.p1x2(M)[0]],
                menang=b(("1", "2")), hdp=b(("home", "away")), ou=b(("over", "under")),
                over={str(l): round(float(e.fair_p(M, l, "over")[0]), 4) for l in (1.5, 2.5, 3.5)},
                btts=round(float(M[0][1:, 1:].sum()), 4),
                skor=[[int(i // e.K), int(i % e.K), round(float(M[0].ravel()[i]), 4)] for i in top],
                garis=[_baris(q, h, a, M, rata) for q in t.itertuples()])


def liga(events, lg, fetched):
    """{'fetched':.., 'matches':[..]}. Tiap match punya waktu odds sendiri (sumber bisa beda); odds in-play dibuang."""
    m = []
    for x in events:
        w = x.get("waktu_odds", fetched)
        if x["commence_time"].replace("Z", "+00:00") > w: m.append(kartu(x, lg, w))
    return dict(fetched=fetched, versi=VERSI, matches=sorted([x for x in m if x], key=lambda x: (x["start"], x["home"])))
