"""train_v5.py - model v5: lambda pasar (1X2+O/U+AH) + koreksi statistik tim.

  log(lambda_v5) = log(lambda_pasar) + b . x      (regresi Poisson, ridge)
x = rating tim kronologis (gol, shots on target, shots) relatif terhadap pasar,
    istirahat, tren gol liga. Koreksi b menyusut ke 0 bila tidak berguna.

Protokol (semua keputusan dikunci sebelum melihat data uji):
  pilih ridge : latih <=23/24, validasi 24/25
  uji A       : latih <=24/25, uji 25/26
  uji B       : latih <=25/26, uji 26/27 ; bagian > 4 Nov 2026 belum pernah dilihat
Model memakai odds PEMBUKAAN; odds penutupan hanya pembanding.
Statistik match hari yang sama tidak bocor: rating diperbarui setelah semua match hari itu.
"""
import json, os, pickle
import numpy as np, pandas as pd
from sklearn.linear_model import PoissonRegressor
import engine as e

RHO, SEEN = -0.05, pd.Timestamp("2026-11-04")
STATS = {"gol": ("FTHG", "FTAG"), "sot": ("HST", "AST"), "shot": ("HS", "AS")}
LR, CARRY = 0.05, 0.75                     # langkah rating, sisa rating antar musim
FEATS = [f"{s}_{k}" for s in STATS for k in ("atk", "tot")] + ["istirahat", "tren_liga", "home"]
RIDGES = [1e-3, 1e-2, .1, 1.0, 10.0, 100.0]


class Ratings:
    """Rating serang/bertahan multiplikatif per (liga, tim), diperbarui online."""
    def __init__(self):
        self.r, self.mu, self.last, self.season = {}, {}, {}, {}
        self.trend = {}

    def _get(self, lg, t, season):
        k = (lg, t)
        if k not in self.r:
            self.r[k] = {s: [0.0, 0.0] for s in STATS}
        elif self.season[k] != season:
            for v in self.r[k].values():
                v[0] *= CARRY; v[1] *= CARRY
        self.season[k] = season
        return self.r[k]

    def predict(self, lg, season, h, a, date):
        rh, ra = self._get(lg, h, season), self._get(lg, a, season)
        mu = self.mu.setdefault(lg, {"gol": [1.5, 1.2], "sot": [4.8, 4.0], "shot": [13.5, 11.0]})
        out = {}
        for s in STATS:
            out[s] = (rh[s][0] - ra[s][1], ra[s][0] - rh[s][1], mu[s][0], mu[s][1])
        rest = [min((date - self.last.get((lg, t), date - pd.Timedelta(days=7))).days, 10) for t in (h, a)]
        return out, rest, self.trend.get(lg, 0.0)

    def update(self, lg, h, a, date, pred, obs, mkt_total):
        rh, ra = self.r[(lg, h)], self.r[(lg, a)]
        for s in STATS:
            oh, oa = obs[s]
            if not (np.isfinite(oh) and np.isfinite(oa)) or (s != "gol" and oh + oa == 0):
                continue
            lh, la, mh, ma = pred[s]
            eh, ea = np.clip(oh / mh - np.exp(lh), -2, 2), np.clip(oa / ma - np.exp(la), -2, 2)
            rh[s][0] += LR * eh; ra[s][1] -= LR * eh
            ra[s][0] += LR * ea; rh[s][1] -= LR * ea
            self.mu[lg][s][0] += .005 * (oh - mh * np.exp(lh))
            self.mu[lg][s][1] += .005 * (oa - ma * np.exp(la))
        if np.isfinite(mkt_total):
            self.trend[lg] = .99 * self.trend.get(lg, 0.0) + .01 * (sum(obs["gol"]) - mkt_total)
        self.last[(lg, h)] = self.last[(lg, a)] = date


def features(pred, rest, trend, lam):
    """2 baris (home, away) x FEATS, relatif terhadap lambda pasar."""
    rows, mu = [], pred["gol"][2:]
    lm = np.log(lam)
    for i in (0, 1):
        x = []
        for s in STATS:
            est = [np.log(mu[j]) + pred[s][j] for j in (0, 1)]
            gap = [est[j] - lm[j] for j in (0, 1)]
            x += [gap[i], gap[1 - i]]
        rows.append(x + [(rest[i] - rest[1 - i]) / 10, trend, 1.0 - i])
    return rows


def build(a):
    a = a.copy()
    for pre in "oc":
        L, r = e.market_lambdas(a, pre, RHO)
        ok = np.isfinite(a[[f"{pre}avg_h", f"{pre}avg_d", f"{pre}avg_a", f"{pre}avg_ov", f"{pre}avg_un"]]).all(axis=1)
        a[pre + "lh"], a[pre + "la"] = np.where(ok, L[:, 0], np.nan), np.where(ok, L[:, 1], np.nan)
    R, X = Ratings(), np.full((len(a), 2, len(FEATS)), np.nan)
    recs = a.to_dict("records")
    i = 0
    while i < len(recs):
        j, day = i, []
        while j < len(recs) and recs[j]["Date"] == recs[i]["Date"]:
            m = recs[j]
            p, rest, tr = R.predict(m["lg"], m["season"], m["HomeTeam"], m["AwayTeam"], m["Date"])
            if np.isfinite(m["olh"]):
                X[j] = features(p, rest, tr, (m["olh"], m["ola"]))
            day.append((m, p)); j += 1
        for m, p in day:
            R.update(m["lg"], m["HomeTeam"], m["AwayTeam"], m["Date"], p,
                     {s: (m[c[0]], m[c[1]]) for s, c in STATS.items()}, m["clh"] + m["cla"])
        i = j
    return a, X, R


def fit(X, a, idx, ridge):
    lam = a[["olh", "ola"]].to_numpy()[idx].ravel()
    y = a[["FTHG", "FTAG"]].to_numpy()[idx].ravel()
    x = X[idx].reshape(-1, X.shape[2])
    sd = x.std(0)
    m = PoissonRegressor(alpha=ridge, max_iter=500).fit(x / sd, y / lam, sample_weight=lam)
    return m.coef_ / sd, float(m.intercept_)


def apply(X, lam, model):
    return lam * np.exp(np.clip(X @ model[0] + model[1], -.4, .4))


def logloss(M, a):
    h, g = (a[c].astype(int).clip(0, e.K - 1).to_numpy() for c in ("FTHG", "FTAG"))
    return -np.log(M[np.arange(len(a)), h, g])


def boot(d, dates, n=2000, seed=0):
    """CI 95% rata-rata, bootstrap per tanggal (match sehari saling berkorelasi)."""
    g = pd.DataFrame({"d": d, "t": np.asarray(dates)}).groupby("t").d.agg(["sum", "count"]).to_numpy()
    w = np.random.default_rng(seed).multinomial(len(g), np.ones(len(g)) / len(g), n)
    return np.percentile(w @ g[:, 0] / (w @ g[:, 1]), [2.5, 97.5])


def bets(M, a, thr, price):
    """Pilihan odds pembukaan bila EV>=thr. clv = EV harga itu menurut pasar penutupan."""
    C, out = a.attrs["C"], []
    mg, tot = (a.FTHG - a.FTAG).to_numpy(), (a.FTHG + a.FTAG).to_numpy()
    for mk, col, line, val in (("home", "ahh", a.o_line, mg), ("away", "aha", a.o_line, -mg),
                               ("over", "ov", 2.5, tot), ("under", "un", 2.5, -tot)):
        ln = np.broadcast_to(np.asarray(line, float), (len(a),))
        od = a[f"o{price}_{col}"].to_numpy()
        E = e.ev(M, np.nan_to_num(ln), mk, od)
        k = np.isfinite(od) & np.isfinite(ln) & (E >= thr)
        sg = ln if mk in ("home", "under") else -ln
        out.append(pd.DataFrame({"mk": "AH" if mk in ("home", "away") else "OU", "ev": E[k],
                                 "pl": e.pnl(e.settle(val, sg), od)[k],
                                 "clv": e.ev(C, np.nan_to_num(ln), mk, od)[k], "Date": a.Date.to_numpy()[k]}))
    return pd.concat(out)


def report(name, a, X, model, tr):
    lam = {"pasar buka": a[["olh", "ola"]].to_numpy(), "pasar tutup": a[["clh", "cla"]].to_numpy(),
           "v5": apply(X, a[["olh", "ola"]].to_numpy()[:, :], model)}
    Ms = {k: e.score_matrix(v[:, 0], v[:, 1], RHO) for k, v in lam.items()}
    a = a.copy(); a.attrs["C"] = Ms["pasar tutup"]
    tot = (a.FTHG + a.FTAG).to_numpy()
    res = {"n": len(a), "logloss": {k: float(logloss(M, a).mean()) for k, M in Ms.items()}, "brier": {}, "bets": {}}
    for L in (1.5, 2.5, 3.5, 4.5):
        y = tot > L
        base = a.lg.map(tr.assign(y=tr.FTHG + tr.FTAG > L).groupby("lg").y.mean()).to_numpy()
        res["brier"][L] = {"base rate": float(((base - y) ** 2).mean()),
                           **{k: float(((e.fair_p(M, L, "over") - y) ** 2).mean()) for k, M in Ms.items()}}
    d = logloss(Ms["v5"], a) - logloss(Ms["pasar buka"], a)
    res["v5_minus_buka"] = [float(d.mean()), *map(float, boot(d, a.Date))]
    print(f"\n=== {name}  (n={len(a)}) ===")
    print("logloss skor :", {k: round(v, 4) for k, v in res["logloss"].items()})
    print("v5 - buka    : %+.5f  CI95 [%+.5f, %+.5f]  (negatif = v5 lebih baik)" % tuple(res["v5_minus_buka"]))
    print(pd.DataFrame(res["brier"]).T.round(4).to_string())
    for price in ("avg", "max"):
        for thr in (0.0, 0.02, 0.04):
            b = bets(Ms["v5"], a, thr, price)
            for mk, g in b.groupby("mk"):
                if len(g) < 30: continue
                lo, hi = boot(g.pl.to_numpy(), g.Date)
                res["bets"][f"{price}|{mk}|{thr}"] = dict(n=len(g), roi=g.pl.mean(), lo=lo, hi=hi, clv=g.clv.mean())
                print(f"  odds {price} {mk} EV>={thr:.0%}: n={len(g):5d} ROI {g.pl.mean():+6.1%} [{lo:+.1%},{hi:+.1%}]  CLV {g.clv.mean():+.1%}")
    return res


if __name__ == "__main__":
    a, X, R = build(e.load())
    ok = np.isfinite(X).all((1, 2)) & np.isfinite(a[["clh", "cla"]]).all(axis=1).to_numpy()
    s = a.season.to_numpy()
    print(f"{len(a)} match, {ok.sum()} lengkap, terakhir {a.Date.max():%d-%m-%Y}")
    burn = ok & (s >= "2223")                       # musim pertama = pemanasan rating
    val = ok & (s == "2425")
    sc = {}
    for rg in RIDGES:
        m = fit(X, a, burn & (s <= "2324"), rg)
        L = apply(X[val], a.loc[val, ["olh", "ola"]].to_numpy(), m)
        sc[rg] = logloss(e.score_matrix(L[:, 0], L[:, 1], RHO), a[val]).mean()
    ridge = min(sc, key=sc.get)
    print("validasi 24/25:", {k: round(float(v), 5) for k, v in sc.items()}, "-> ridge", ridge)

    out = {}
    for name, trn, tst in (("UJI A 25/26", s <= "2425", s == "2526"),
                           ("UJI B 26/27 s/d 4 Nov", s <= "2526", (s == "2627") & (a.Date <= SEEN)),
                           ("UJI B 26/27 BARU (> 4 Nov)", s <= "2526", (s == "2627") & (a.Date > SEEN))):
        t = ok & tst
        out[name] = report(name, a[t], X[t], fit(X, a, burn & trn, ridge), a[trn])
    final = fit(X, a, burn, ridge)
    print("\nkoefisien final:", {f: round(float(c), 3) for f, c in zip(FEATS, final[0])}, round(final[1], 4))
    pickle.dump({"coef": final[0], "intercept": final[1], "feats": FEATS, "rho": RHO, "ratings": R.__dict__,
                 "season": s.max(), "data_until": str(a.Date.max().date())},
                open(os.path.join(e.ROOT, "model_v5.pkl"), "wb"))
    json.dump(out, open(os.path.join(e.ROOT, "v5_eval.json"), "w"), indent=1, default=float)
