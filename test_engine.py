"""Uji settlement & fair odds. Jalankan: py -3 test_engine.py"""
import numpy as np
import engine as e

CASES = [  # market, margin/total, garis, hasil
    ("home", 1, -1.25, -.5), ("home", 2, -1.25, 1), ("home", 1, -1.0, 0), ("home", 1, -.75, .5),
    ("home", 0, .25, .5), ("home", 0, -.25, -.5), ("home", 2, -1.75, .5), ("home", 2, -2.25, -.5),
    ("home", 1, -1.5, -1), ("over", 3, 3.0, 0), ("over", 3, 3.25, -.5), ("over", 3, 2.75, .5),
    ("under", 3, 3.25, .5), ("under", 3, 2.75, -.5), ("under", 2, 2.5, 1), ("away", 1, -1.25, .5),
    ("away", -1, .25, 1), ("away", 0, .25, -.5)]
for mk, v, line, want in CASES:
    val, ln = {"home": (v, line), "away": (-v, -line), "over": (v, -line), "under": (-v, line)}[mk]
    got = float(e.settle(val, ln))
    assert got == want, (mk, v, line, got, want)

M = e.score_matrix([1.9], [1.0], -.05)
fp = [float(e.fair_p(M, l, "home")[0]) for l in np.arange(-3, 3.01, .25)]
assert all(b > a for a, b in zip(fp, fp[1:])), "fair_p harus naik ketat antar garis"
for l in np.arange(-2, 2.01, .25):          # dua sisi saling melengkapi
    assert abs(e.fair_p(M, l, "home") + e.fair_p(M, l, "away") - 1)[0] < 1e-12
    assert abs(e.ev(M, l, "home", 1 / e.fair_p(M, l, "home")))[0] < 1e-12
# settlement lama (line_settle.py) harus sepakat
import line_settle as ls
for m in range(-5, 6):
    for l in np.arange(-3, 3.01, .25):
        assert abs(float(e.pnl(e.settle(m, l), 1.9)) - ls.ah_payout(m, float(l), 1.9)) < 1e-9, (m, l)
# fit lambda memulihkan lambda asal
lh, la = np.array([1.9, .8, 2.9]), np.array([1.0, 1.7, .6])
M = e.score_matrix(lh, la, -.05)
L, r = e.fit_lambdas(e.p1x2(M), [(np.full(3, 2.5), e.fair_p(M, 2.5, "over"))],
                     [(np.array([-1.25, .75, -2.25]), e.fair_p(M, np.array([-1.25, .75, -2.25]), "home"))], -.05)
assert np.allclose(L, np.stack([lh, la], 1), atol=1e-3), L
print("semua uji lulus")
