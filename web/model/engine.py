"""engine.py - inti bersama model v5 (SATU sumber untuk settlement, devig, matriks skor).

Skrip lain wajib impor dari sini, jangan menyalin rumus sendiri: salinan yang
berbeda-beda adalah asal bug quarter line di ah_analysis.py & predict_10.py.

Konvensi garis: AH selalu dari sudut HOME (-1.25 = home memberi 1.25 gol).
"""
import glob, os
import numpy as np
import pandas as pd
from scipy.special import gammaln

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, "data")
K = 13                                   # skor 0..12 per tim
_H, _A = np.meshgrid(np.arange(K), np.arange(K), indexing="ij")
MARGIN, TOTAL = _H - _A, _H + _A
_LG = gammaln(np.arange(K) + 1)


# ---------------------------------------------------------------- settlement
def _single(x):
    return np.sign(np.where(np.abs(x) < 1e-9, 0.0, x))


def settle(value, line):
    """Hasil per unit stake dalam [-1,1]: 1 menang, .5 setengah menang, 0 push, dst.
    value+line > 0 = menang. Garis .25/.75 dibagi dua ke garis tetangganya."""
    value, line = np.asarray(value, float), np.asarray(line, float)
    quarter = np.abs(line * 2 - np.round(line * 2)) > 1e-6
    full = _single(value + line)
    half = 0.5 * _single(value + line - 0.25) + 0.5 * _single(value + line + 0.25)
    return np.where(quarter, half, full)


def pnl(res, odds):
    return np.where(res > 0, res * (np.asarray(odds) - 1), res)


# ---------------------------------------------------------------- matriks skor
def score_matrix(lh, la, rho=0.0):
    """(n,K,K) Poisson + koreksi skor rendah Dixon-Coles."""
    lh, la = np.atleast_1d(lh).astype(float), np.atleast_1d(la).astype(float)
    k = np.arange(K)
    ph = np.exp(k * np.log(lh)[:, None] - lh[:, None] - _LG)
    pa = np.exp(k * np.log(la)[:, None] - la[:, None] - _LG)
    M = ph[:, :, None] * pa[:, None, :]
    if rho:
        M[:, 0, 0] *= 1 - lh * la * rho
        M[:, 0, 1] *= 1 + lh * rho
        M[:, 1, 0] *= 1 + la * rho
        M[:, 1, 1] *= 1 - rho
    return M / M.sum((1, 2), keepdims=True)


def p1x2(M):
    return np.stack([(M * (MARGIN > 0)).sum((1, 2)), (M * (MARGIN == 0)).sum((1, 2)),
                     (M * (MARGIN < 0)).sum((1, 2))], 1)


def win_loss(M, line, market):
    """(W, L): ekspektasi porsi stake menang & kalah. market: home/away/over/under."""
    line = np.broadcast_to(np.asarray(line, float), (len(M),))[:, None, None]
    res = {"home": lambda: settle(MARGIN[None], line),
           "away": lambda: settle(-MARGIN[None], -line),
           "over": lambda: settle(TOTAL[None], -line),
           "under": lambda: settle(-TOTAL[None], line)}[market]()
    return (M * np.clip(res, 0, 1)).sum((1, 2)), (M * np.clip(-res, 0, 1)).sum((1, 2))


def fair_p(M, line, market):
    """Probabilitas yang sebanding dengan 1/odds: W/(W+L). Fair odds = 1/fair_p."""
    w, l = win_loss(M, line, market)
    return w / (w + l)


def ev(M, line, market, odds):
    w, l = win_loss(M, line, market)
    return w * (np.asarray(odds) - 1) - l


# ---------------------------------------------------------------- devig
def devig(odds, method="power"):
    """odds (n,k) -> probabilitas tanpa margin. power: sum(q**c)=1."""
    q = 1 / np.asarray(odds, float)
    if method == "prop":
        return q / q.sum(1, keepdims=True)
    lo, hi = np.full(len(q), 0.3), np.full(len(q), 5.0)
    for _ in range(50):
        c = (lo + hi) / 2
        big = (q ** c[:, None]).sum(1) > 1
        lo, hi = np.where(big, c, lo), np.where(big, hi, c)
    p = q ** ((lo + hi) / 2)[:, None]
    return p / p.sum(1, keepdims=True)


# ---------------------------------------------------------------- pasar -> lambda
def fit_lambdas(p3, ou, ah, rho=0.0, iters=7):
    """Cari (lh,la) yang paling cocok dengan 1X2 + O/U + AH pasar sekaligus.
    p3 (n,3) ; ou, ah = daftar (line (n,), p_fair (n,)). NaN = diabaikan."""
    n = len(p3)

    masks = []                            # settlement dihitung sekali saja (cepat)
    for lines, val, sg in ((ou, TOTAL, -1), (ah, MARGIN, 1)):
        for line, p in lines:
            res = settle(val[None], sg * np.nan_to_num(line, nan=0.5)[:, None, None])
            masks.append((np.clip(res, 0, 1), np.clip(-res, 0, 1), p))

    def resid(x):
        M = score_matrix(np.exp(x[:, 0]), np.exp(x[:, 1]), rho)
        r = [p1x2(M) - p3]
        for wm, lm, p in masks:
            w, l = np.einsum("nij,nij->n", M, wm), np.einsum("nij,nij->n", M, lm)
            r.append((w / (w + l) - p)[:, None])
        return np.nan_to_num(np.concatenate(r, 1), nan=0.0)

    x = np.log(np.stack([1.45 + 1.3 * (np.nan_to_num(p3[:, 0], nan=.4) - .4),
                         1.20 + 1.3 * (np.nan_to_num(p3[:, 2], nan=.3) - .3)], 1).clip(.2))
    for _ in range(iters):
        r = resid(x)
        J = np.stack([(resid(x + np.eye(2)[j] * 1e-4) - r) / 1e-4 for j in range(2)], 2)
        g = np.einsum("nij,ni->nj", J, r)
        H = np.einsum("nij,nik->njk", J, J) + np.eye(2) * 1e-5
        x = np.clip(x - np.clip(np.linalg.solve(H, g[..., None])[..., 0], -.5, .5), -3, 2)
    return np.exp(x), np.sqrt((resid(x) ** 2).mean(1))


# ---------------------------------------------------------------- data
def load():
    fr = []
    for f in sorted(glob.glob(os.path.join(DATA, "*_*.csv"))):
        lg, s = os.path.basename(f)[:-4].split("_")
        d = pd.read_csv(f, low_memory=False).assign(lg=lg, season=s)
        fr.append(d)
    a = pd.concat(fr, ignore_index=True)
    a["Date"] = pd.to_datetime(a.Date, dayfirst=True, errors="coerce")
    a = a.dropna(subset=["Date", "FTHG", "FTAG", "HomeTeam", "AwayTeam"])
    ren = {}
    for pre, suf in (("o", ""), ("c", "C")):       # o = pembukaan, c = penutupan
        for src in ("Avg", "Max"):
            t = pre + src.lower()
            ren |= {f"{src}{suf}H": t + "_h", f"{src}{suf}D": t + "_d", f"{src}{suf}A": t + "_a",
                    f"{src}{suf}>2.5": t + "_ov", f"{src}{suf}<2.5": t + "_un",
                    f"{src}{suf}AHH": t + "_ahh", f"{src}{suf}AHA": t + "_aha"}
    ren |= {"AHh": "o_line", "AHCh": "c_line"}
    keep = ["lg", "season", "Date", "HomeTeam", "AwayTeam", "FTHG", "FTAG",
            "HS", "AS", "HST", "AST", "HxG", "AxG"]
    a = a[keep + list(ren)].rename(columns=ren)
    num = a.columns[5:]
    a[num] = a[num].apply(pd.to_numeric, errors="coerce")
    odds = [c for c in a if c.startswith(("oavg", "omax", "cavg", "cmax"))]
    a[odds] = a[odds].where(a[odds] > 1.0)
    # Harga rusak di sumber (mis. AH 22.00 pada 28-30 Nov 2025, 199.00 pada 30 Des 2025).
    # Saringan hanya memakai harga, tidak pernah hasil match.
    for p, lo in (("oavg", 1.0), ("cavg", 1.0), ("omax", .97), ("cmax", .97)):
        for x, y in (("ahh", "aha"), ("ov", "un")):
            c = [f"{p}_{x}", f"{p}_{y}"]
            a.loc[~(1 / a[c]).sum(axis=1, skipna=False).between(lo, 1.15), c] = np.nan
    for p in "oc":                                 # avg rusak -> max juga tidak dipercaya
        a.loc[a[f"{p}avg_ahh"].isna(), [f"{p}max_ahh", f"{p}max_aha"]] = np.nan
    flip = (a.o_line - a.c_line).abs() > 1.25      # tanda garis terbalik
    a.loc[flip, [c for c in odds if c.endswith(("ahh", "aha"))]] = np.nan
    return a.sort_values(["Date", "lg", "HomeTeam"]).reset_index(drop=True)


def market_lambdas(a, pre, rho=0.0, method="power"):
    """Lambda implisit pasar dari odds rata-rata bandar. pre='o' atau 'c'."""
    c = f"{pre}avg_"
    p3 = devig(a[[c + "h", c + "d", c + "a"]].to_numpy(), method)
    ou = devig(a[[c + "ov", c + "un"]].to_numpy(), "prop")[:, 0]
    ah = devig(a[[c + "ahh", c + "aha"]].to_numpy(), "prop")[:, 0]
    line = a[f"{pre}_line"].to_numpy()
    ah = np.where(np.isfinite(line), ah, np.nan)
    p3 = np.where(np.isfinite(p3).all(1)[:, None], p3, np.nan)
    return fit_lambdas(p3, [(np.full(len(a), 2.5), ou)], [(line, ah)], rho)
