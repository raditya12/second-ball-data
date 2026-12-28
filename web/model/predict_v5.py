"""predict_v5.py - peluang & fair odds semua garis (1X2, AH, O/U) dari konsensus pasar.

  py -3 odds_fetch.py                 # tarik odds dulu (~36 kredit)
  py -3 predict_v5.py --hours 72      # prediksi, dicatat ke v5_log.csv
  py -3 predict_v5.py --next 10       # N match terdekat: 1X2 + garis utama AH & O/U
  py -3 predict_v5.py --match villa   # semua garis satu match
  py -3 update_data.py ; py -3 predict_v5.py --nilai   # nilai pick yang selesai

Peluang = konsensus bandar (terkalibrasi, lihat kalibrasi_v5.py), BUKAN klaim edge.
Koreksi statistik tim (train_v5.py) sengaja tidak dipakai: tidak terbukti membantu.
"""
import argparse, json, os
from datetime import datetime, timedelta, timezone
import numpy as np, pandas as pd
import engine as e

RHO, WIB = -0.05, timezone(timedelta(hours=7))
KOMISI = {"betfair_ex_eu": .05, "betfair_ex_uk": .05, "matchbook": .02, "smarkets": .02}   # asumsi
LOG = os.path.join(e.ROOT, "v5_log.csv")
OLD_H = 24                     # odds lebih tua dari ini ditandai basi


def waktu_odds(ev, bawaan):
    """Waktu odds match ini (datetime UTC). `waktu_odds` diisi bila sumbernya bukan tarikan satu liga penuh."""
    return datetime.fromisoformat(ev["waktu_odds"]) if ev.get("waktu_odds") else bawaan


def quotes(ev):
    """[(bandar, market, garis_home/total, odds)] dari cache mentah The Odds API."""
    out = []
    for b in ev.get("bookmakers", []):
        for m in b["markets"]:
            for o in m["outcomes"]:
                if m["key"] == "h2h":
                    s = {ev["home_team"]: "1", ev["away_team"]: "2"}.get(o["name"], "X")
                    out.append((b["key"], s, 0.0, o["price"]))
                elif m["key"] == "totals":
                    out.append((b["key"], o["name"].lower(), float(o["point"]), o["price"]))
                elif m["key"] == "spreads":
                    h = o["name"] == ev["home_team"]
                    out.append((b["key"], "home" if h else "away", float(o["point"]) * (1 if h else -1), o["price"]))
    return pd.DataFrame(out, columns=["book", "mk", "line", "odds"]).query("odds > 1.01")


def consensus(q):
    """Devig per bandar, lalu median antar bandar."""
    def dev(sides, method):
        t = q[q.mk.isin(sides)].pivot_table(index=["book", "line"], columns="mk", values="odds")
        t = t.reindex(columns=sides).dropna()
        over = (1 / t).sum(axis=1)
        t = t[over.between(.98, 1.2)]
        return t.assign(**dict(zip(sides, e.devig(t.to_numpy(), method).T))) if len(t) else t
    h = dev(["1", "X", "2"], "power")
    if len(h) < 3:
        return None
    p3 = h.median().to_numpy()[None]
    ou = dev(["over", "under"], "prop").groupby("line").over.median()
    ah = dev(["home", "away"], "prop").groupby("line").home.median()
    if not len(ou):
        return None
    f = lambda s: [(np.array([l]), np.array([p])) for l, p in s.items()]
    lam, res = e.fit_lambdas(p3 / p3.sum(), f(ou), f(ah), RHO, iters=10)
    return lam[0], float(res[0]), len(h)


def table(ev):
    q = quotes(ev)
    c = consensus(q) if len(q) else None
    if c is None:
        return None
    lam, res, nb = c
    M = e.score_matrix(lam[0], lam[1], RHO)
    # harga terbaik dibandingkan setelah komisi bursa
    q = q.assign(odds=1 + (q.odds - 1) * (1 - q.book.map(KOMISI).fillna(0)))
    p3 = dict(zip("1X2", e.p1x2(M)[0]))
    rows = []
    for (mk, ln), g in q.groupby(["mk", "line"]):
        b = g.loc[g.odds.idxmax()]
        if mk in p3:
            p, x = p3[mk], p3[mk] * b.odds - 1
        else:
            p, x = float(e.fair_p(M, ln, mk)[0]), float(e.ev(M, ln, mk, b.odds)[0])
        rows.append((mk, ln, p, 1 / p, b.odds, b.book, x, len(g)))
    t = pd.DataFrame(rows, columns=["mk", "garis", "p", "fair", "odds", "bandar", "ev", "n"])
    return t, lam, res, nb


def label(mk, ln, h, a):
    if mk in ("home", "away"):
        x = ln if mk == "home" else -ln
        return f"{h if mk == 'home' else a} " + (f"{x:+g}" if x else "0 (DNB)")
    return {"1": f"{h} menang", "X": "Seri", "2": f"{a} menang", "over": f"Over {ln:g}", "under": f"Under {ln:g}"}[mk]


def upcoming(d, n):
    """N match terdekat; garis utama = garis (>=2 bandar bila ada) yang paling dekat 50:50."""
    keys = d.sort_values(["start", "lg", "home"]).drop_duplicates(["start", "home"]).head(n)
    for i, k in enumerate(keys.itertuples(), 1):
        g = d[(d.start == k.start) & (d.home == k.home)]
        p = g.set_index("mk").p
        print(f"\n{i}. {k.home} vs {k.away} [{k.lg}] {k.wib} WIB | gol {k.lh:.2f}-{k.la:.2f} | {k.books} bandar | fit {k.resid:.3f}")
        print(f"   1X2: {p['1']:.0%} / {p['X']:.0%} / {p['2']:.0%}")
        for sides in (("1", "2"), ("home", "away"), ("over", "under")):
            x = g[g.mk.isin(sides)]
            if sides[0] != "1" and len(x):
                x = x[x.n >= 2] if (x.n >= 2).any() else x
                x = x[x.garis == x.garis.iloc[(x.p - .5).abs().argmin()]]
            for q in x.sort_values("p", ascending=False).head(1).itertuples():
                print(f"   {q.pick:36s} {q.p:4.0%}  wajar {q.fair:.2f}  terbaik {q.odds:.2f} ({q.bandar}, {q.n} bandar)  EV {q.ev:+.1%}")


def main(A):
    now, picks = datetime.now(timezone.utc), []
    cdir = os.path.join(e.ROOT, "api_cache", "oddsapi")
    for fn in sorted(os.listdir(cdir)):
        if not fn.endswith("_latest.json"): continue
        lg, path = fn.split("_")[0], os.path.join(cdir, fn)
        ditarik, basi = datetime.fromtimestamp(os.path.getmtime(path), timezone.utc), []
        for ev in json.load(open(path, encoding="utf-8")):
            t0 = datetime.fromisoformat(ev["commence_time"].replace("Z", "+00:00"))
            h, a = ev["home_team"], ev["away_team"]
            if t0 <= now or (A.match and A.match.lower() not in f"{h} {a}".lower()): continue
            if not A.match and t0 > now + timedelta(hours=A.hours): continue
            age = (now - waktu_odds(ev, ditarik)).total_seconds() / 3600
            if age > OLD_H: basi.append(age); continue
            r = table(ev)
            if r is None: continue
            t, lam, res, nb = r
            wib = t0.astimezone(WIB).strftime("%d/%m %H:%M")
            t = t.assign(lg=lg, home=h, away=a, wib=wib, start=ev["commence_time"], lh=lam[0], la=lam[1], resid=res, books=nb,
                         pick=[label(m, l, h, a) for m, l in zip(t.mk, t.garis)])
            if A.match:
                print(f"\n{h} vs {a} [{lg}] {wib} WIB | gol {lam[0]:.2f}-{lam[1]:.2f} | {nb} bandar | selisih fit {res:.3f}")
                print(t[["pick", "p", "fair", "odds", "bandar", "ev", "n"]].round(3).to_string(index=False))
            picks.append(t)
        if basi: print(f"[!] {lg}: {len(basi)} match dilewati, odds sudah {min(basi):.0f}-{max(basi):.0f} jam. Jalankan odds_af.py atau odds_fetch.py --lg {lg}")
    if A.match: return
    if not picks: return print("tidak ada match dalam jendela waktu")
    d = pd.concat(picks)
    if A.next: return upcoming(d, A.next)
    # satu pick paling mungkin per match, odds minimal agar tidak trivial, garis dikutip >=2 bandar
    c = d[(d.odds >= A.min_odds) & (d.n >= 2) & (d.mk != "X") & (d.resid < .03)]
    top = c.sort_values("p", ascending=False).drop_duplicates(["home", "away"]).head(A.top)
    print(f"{d.groupby(['home','away']).ngroups} match dalam {A.hours:g} jam. Pick paling mungkin per match (odds >= {A.min_odds}):\n")
    show = top[["wib", "lg", "home", "away", "pick", "p", "fair", "odds", "bandar", "ev"]].copy()
    show["p"], show["ev"] = show.p.map("{:.0%}".format), show.ev.map("{:+.1%}".format)
    print(show.round(2).to_string(index=False))
    print("\np = peluang di luar push. EV negatif = margin bandar. EV positif kecil BUKAN edge terbukti (lihat LAPORAN_V5.md).")
    new = top.assign(dibuat=now.isoformat(timespec="seconds"))[["dibuat", "start", "lg", "home", "away", "mk", "garis", "pick", "p", "fair", "odds", "bandar", "ev"]]
    if os.path.exists(LOG):
        new = pd.concat([pd.read_csv(LOG, dtype={"mk": str}), new]).drop_duplicates(["start", "home", "away"], keep="first")
    new.to_csv(LOG, index=False)


def nilai():
    import subprocess, sys
    subprocess.run([sys.executable, "-W", "ignore", os.path.join(e.ROOT, "clv.py")], check=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--hours", type=float, default=72); ap.add_argument("--top", type=int, default=10)
    ap.add_argument("--min-odds", type=float, default=1.5); ap.add_argument("--match"); ap.add_argument("--next", type=int); ap.add_argument("--nilai", action="store_true")
    A = ap.parse_args()
    nilai() if A.nilai else main(A)
