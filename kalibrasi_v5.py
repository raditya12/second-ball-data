"""kalibrasi_v5.py - kalau model bilang 70%, apakah benar 70%? (25/26 + 26/27, semua garis)
Memakai odds pembukaan. Garis selain 2.5 diturunkan dari matriks skor."""
import json, os
import numpy as np, pandas as pd
import engine as e

RHO = -0.05
a = e.load(); a = a[a.season >= "2526"].reset_index(drop=True)
L, _ = e.market_lambdas(a, "o", RHO)
ok = a[["oavg_h", "oavg_d", "oavg_a", "oavg_ov", "oavg_un"]].notna().all(axis=1).to_numpy()
a, L = a[ok], L[ok]
M = e.score_matrix(L[:, 0], L[:, 1], RHO)
mg, tot = (a.FTHG - a.FTAG).to_numpy(), (a.FTHG + a.FTAG).to_numpy()
rows = []
for ln in (1.5, 2.25, 2.5, 2.75, 3.0, 3.25, 3.5, 4.5):
    p = e.fair_p(M, ln, "over"); r = e.settle(tot, -ln)
    rows += [("O/U", ln, p, r), ("O/U", ln, 1 - p, -r)]
for ln in np.arange(-2.5, 2.51, .25):
    p = e.fair_p(M, ln, "home"); r = e.settle(mg, ln)
    rows += [("AH", ln, p, r), ("AH", ln, 1 - p, -r)]
d = pd.concat([pd.DataFrame({"mk": m, "line": l, "p": p, "r": r}) for m, l, p, r in rows])
d["w"], d["l"] = d.r.clip(0, 1), (-d.r).clip(0, 1)
d["bin"] = pd.cut(d.p, [.5, .55, .6, .65, .7, .75, .8, .9, 1])
out = {}
for mk, g in d.groupby("mk"):
    t = g.groupby("bin", observed=True).agg(n=("p", "size"), prediksi=("p", "mean"), w=("w", "sum"), l=("l", "sum"))
    t["nyata"] = t.w / (t.w + t.l)
    print(f"\n{mk}: {len(a)} match, tiap match dipakai di banyak garis (tidak independen)")
    print((t[["n", "prediksi", "nyata"]]).round(3).to_string())
    out[mk] = {str(k): v for k, v in t[["n", "prediksi", "nyata"]].round(4).to_dict("index").items()}
print("\nper garis O/U (over):")
for ln, g in d[(d.mk == "O/U")].groupby("line"):
    g = g.iloc[:len(a)]; print(f"  {ln:4.2f} prediksi {g.p.mean():.3f} nyata {g.w.sum()/(g.w.sum()+g.l.sum()):.3f}")
json.dump(out, open(os.path.join(e.ROOT, "v5_kalibrasi.json"), "w"), indent=1)
