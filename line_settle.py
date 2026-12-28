"""line_settle.py — settlement EKSAK untuk semua tipe garis (termasuk quarter).

Garis .25/.75 dibagi dua: setengah pada garis bawah, setengah pada garis atas.
Contoh Over 3.25 = 50% stake di Over 3.0 + 50% di Over 3.5.
Fungsi di sini mengembalikan fraksi payout (-1 .. odds-1) per skor.
"""

def _over_frac(total, line):
    """Fraksi menang untuk OVER pada garis tunggal (bukan quarter).
    Return: 1 = menang penuh, 0 = push, -1 = kalah penuh."""
    if abs(line - round(line)) < 1e-9:      # garis bulat
        if total > line: return 1.0
        if total == line: return 0.0
        return -1.0
    else:                                    # garis .5
        return 1.0 if total > line else -1.0

def over_payout(total, line, odds):
    """Payout bersih per 1 unit stake untuk pilihan OVER."""
    if abs((line * 4) % 2 - 0) < 1e-9:      # .0 atau .5 -> garis tunggal
        f = _over_frac(total, line)
    else:                                    # .25 atau .75 -> dua garis
        lo, hi = line - 0.25, line + 0.25
        f = 0.5 * _over_frac(total, lo) + 0.5 * _over_frac(total, hi)
    if f == 1.0: return odds - 1
    if f == 0.0: return 0.0
    if f == -1.0: return -1.0
    # kombinasi setengah
    if f > 0:      # setengah menang
        return 0.5 * (odds - 1)
    if f < 0:      # setengah kalah
        return -0.5
    return 0.0

def under_payout(total, line, odds):
    """Payout bersih per 1 unit stake untuk pilihan UNDER."""
    if abs((line * 4) % 2 - 0) < 1e-9:
        if abs(line - round(line)) < 1e-9:
            if total < line: return odds - 1
            if total == line: return 0.0
            return -1.0
        return odds - 1 if total < line else -1.0
    lo, hi = line - 0.25, line + 0.25
    # UNDER pada garis lebih rendah lebih mudah menang
    def _u(t, L):
        if abs(L - round(L)) < 1e-9:
            if t < L: return 1.0
            if t == L: return 0.0
            return -1.0
        return 1.0 if t < L else -1.0
    f = 0.5 * _u(total, lo) + 0.5 * _u(total, hi)
    if f == 1.0: return odds - 1
    if f == 0.0: return 0.0
    if f == -1.0: return -1.0
    if f > 0: return 0.5 * (odds - 1)
    if f < 0: return -0.5
    return 0.0

def ah_payout(margin, line, odds):
    """Payout bersih untuk pilihan HOME pada garis AH.
    margin = gol_home - gol_away. Garis dari sudut home (mis. -1.5, +0.25)."""
    adj = margin + line
    if abs((line * 4) % 2 - 0) < 1e-9:
        if abs(line - round(line)) < 1e-9:
            if adj > 0: return odds - 1
            if adj == 0: return 0.0
            return -1.0
        return odds - 1 if adj > 0 else -1.0
    # quarter line: split
    def _f(a):
        if a > 0: return 1.0
        if a == 0: return 0.0
        return -1.0
    lo, hi = line - 0.25, line + 0.25
    f = 0.5 * _f(margin + lo) + 0.5 * _f(margin + hi)
    if f == 1.0: return odds - 1
    if f == 0.0: return 0.0
    if f == -1.0: return -1.0
    if f > 0: return 0.5 * (odds - 1)
    if f < 0: return -0.5
    return 0.0
