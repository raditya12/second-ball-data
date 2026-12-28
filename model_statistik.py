"""model_statistik.py - peluang 1X2 dari statistik saja, TANPA odds. Hanya pembanding di halaman Riwayat.

  py -3 model_statistik.py     # bandingkan dengan model odds, tiap musim dilatih dari musim sebelumnya
Masukan: rating serang/bertahan dari gol, tembakan tepat sasaran, dan tembakan (train_v5.Ratings), Elo, istirahat."""
import numpy as np, pandas as pd
from sklearn.linear_model import PoissonRegressor
import engine as e
from train_v5 import RHO, STATS, Ratings, boot

KOLOM = ["lg", "season", "Date", "HomeTeam", "AwayTeam", "FTHG", "FTAG", "HS", "AS", "HST", "AST"]      # tidak ada kolom odds


class Keadaan:
    """Rating yang berjalan maju per tanggal. Laga di hari yang sama tidak saling melihat hasil."""
    def __init__(self): self.R, self.elo = Ratings(), {}
    def fitur(self, m):
        p, ist, _ = self.R.predict(m["lg"], m["season"], m["HomeTeam"], m["AwayTeam"], m["Date"])
        b = lambda s, j: np.log(p[s][2 + j]) + p[s][j]; E = [self.elo.get((m["lg"], m[k]), 1500) for k in ("HomeTeam", "AwayTeam")]
        r, d = ist[0] - ist[1], (E[0] - E[1]) / 100
        return p, [[b(s, i) for s in STATS] + [b(s, 1 - i) for s in STATS] + [1. - i, r * (1 - 2 * i), d * (1 - 2 * i)] for i in (0, 1)]
    def catat(self, m, p):
        self.R.update(m["lg"], m["HomeTeam"], m["AwayTeam"], m["Date"], p, {s: (m[c[0]], m[c[1]]) for s, c in STATS.items()}, np.nan)
        kh, ka = (m["lg"], m["HomeTeam"]), (m["lg"], m["AwayTeam"]); h, g = m["FTHG"], m["FTAG"]
        d = 20 * max(abs(h - g), 1) ** .5 * ((h > g) + .5 * (h == g) - 1 / (1 + 10 ** ((self.elo.get(ka, 1500) - self.elo.get(kh, 1500) - 60) / 400)))
        self.elo[kh] = self.elo.get(kh, 1500) + d; self.elo[ka] = self.elo.get(ka, 1500) - d


def susun(a):
    """(fitur (n,2,k), keadaan setelah laga terakhir)."""
    K, X = Keadaan(), []
    for _, g in a[KOLOM].groupby("Date", sort=True):
        hari = [(m, *K.fitur(m)) for m in g.to_dict("records")]
        X += [x for _, _, x in hari]
        for m, p, _ in hari: K.catat(m, p)
    return np.array(X), K


def latih(X, a):
    Z = X.reshape(-1, X.shape[2]); mu, sd = Z.mean(0), Z.std(0)
    return PoissonRegressor(alpha=.01, max_iter=500).fit((Z - mu) / sd, a[["FTHG", "FTAG"]].to_numpy().ravel()), mu, sd


def peluang(model, X):
    m, mu, sd = model; L = m.predict((X.reshape(-1, X.shape[2]) - mu) / sd).reshape(-1, 2)
    return e.p1x2(e.score_matrix(L[:, 0], L[:, 1], RHO))


def prediksi(a, laga):
    """laga = [(id, lg, tanggal, nama CSV home, nama CSV away)] -> {id: [p1, pX, p2]}. Hanya untuk laga yang belum mulai."""
    if not laga: return {}
    X, K = susun(a); s = a.season.max()
    F = np.array([K.fitur(dict(lg=lg, season=s, Date=pd.Timestamp(t), HomeTeam=h, AwayTeam=w))[1] for _, lg, t, h, w in laga])
    return {x[0]: [round(float(v), 4) for v in p] for x, p in zip(laga, peluang(latih(X, a), F))}


if __name__ == "__main__":
    a = e.load(); X, _ = susun(a); L, _ = e.market_lambdas(a, "o", RHO); y = np.where(a.FTHG > a.FTAG, 0, np.where(a.FTHG == a.FTAG, 1, 2))
    ok = np.isfinite(a[[f"oavg_{x}" for x in ("h", "d", "a", "ov", "un")]]).all(axis=1).to_numpy(); O = e.p1x2(e.score_matrix(np.where(ok, L[:, 0], 1), np.where(ok, L[:, 1], 1), RHO)); S = np.full_like(O, np.nan)
    for s in sorted(a.season.unique())[2:]:
        tr, te = (a.season < s).to_numpy(), (a.season == s).to_numpy(); S[te] = peluang(latih(X[tr], a[tr]), X[te])
    k = ok & np.isfinite(S).all(1); n = np.arange(k.sum()); O, S, y = O[k], S[k], y[k]; d = np.log(O[n, y]) - np.log(S[n, y]); b = O.argmax(1) != S.argmax(1)
    print(f"{k.sum()} laga | benar: dari odds {(O.argmax(1) == y).mean():.1%}, tanpa odds {(S.argmax(1) == y).mean():.1%}")
    print(f"logloss: {-np.log(O[n, y]).mean():.4f} vs {-np.log(S[n, y]).mean():.4f}, selisih {d.mean():+.4f} CI95 {boot(d, a.Date[k]).round(4)}")
    print(f"beda pilihan {b.sum()} laga | odds benar {(O.argmax(1) == y)[b].mean():.1%}, tanpa odds {(S.argmax(1) == y)[b].mean():.1%}")
