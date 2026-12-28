"""otomatis.py - kapan odds ditarik sendiri. Dipakai laptop (jadwal.py) dan situs (/api/otomatis), tanpa I/O supaya mudah diuji.

Sepekan = Senin 12:00 WIB s/d Senin berikutnya (laga Minggu malam Eropa masuk pekan yang sama).
Pekanan: pada pengecekan harian terakhir sebelum laga PERTAMA pekan itu (dari semua liga), semua liga yang main pekan itu ditarik sekaligus, sekali.
Harian : liga yang main <= 24 jam lagi tapi odds-nya lebih tua dari 20 jam."""
from datetime import datetime, timedelta, timezone

WIB, HARI = timezone(timedelta(hours=7)), timedelta(days=1)


def awal_pekan(t):
    t = t.astimezone(WIB) - timedelta(hours=12)
    return (t - timedelta(days=t.weekday())).replace(hour=12, minute=0, second=0, microsecond=0)


def pekanan(jadwal, ditarik, now):
    """jadwal {liga: [kickoff yang belum mulai]}, ditarik {liga: waktu tarikan satu liga penuh} -> liga yang perlu ditarik."""
    out = []
    for w in (awal_pekan(now), awal_pekan(now) + 7 * HARI):
        L = {lg: [t for t in T if max(w, now) <= t < w + 7 * HARI] for lg, T in jadwal.items()}; semua = [t for T in L.values() for t in T]
        if semua and min(semua) - HARI <= now: out += [lg for lg, T in L.items() if T and lg not in out and (ditarik.get(lg) is None or ditarik[lg] < w - HARI)]
    return out


def harian(odds, now, jam=24, basi=20):
    """odds {liga: [(kickoff, waktu odds)]} -> liga yang mainnya dekat tapi odds-nya sudah lama."""
    return [lg for lg, T in odds.items() if any(now < t <= now + timedelta(hours=jam) and (o is None or now - o > timedelta(hours=basi)) for t, o in T)]
