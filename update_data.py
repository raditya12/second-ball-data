"""update_data.py - perbarui CSV musim berjalan (12 liga) dari football-data.co.uk.

File baru diunduh ke folder sementara, divalidasi, baru menggantikan file lama.
File lama disimpan di data/backup/. File yang gagal validasi TIDAK menimpa apa pun.

  py -3 update_data.py            # musim berjalan (2627)
  py -3 update_data.py --season 2526
"""
import argparse, io, os, re, shutil, time, urllib.request
from datetime import date
import pandas as pd

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, "data")
BACKUP = os.path.join(DATA, "backup")
LEAGUES = ["E0", "E1", "SP1", "I1", "D1", "F1", "P1", "N1", "B1", "SC0", "G1", "T1"]
NEED = ["Date", "HomeTeam", "AwayTeam", "FTHG", "FTAG", "AvgC>2.5", "AvgC<2.5", "AHCh"]


def fetch(lg, season):
    url = f"https://r.jina.ai/https://www.football-data.co.uk/mmz4281/{season}/{lg}.csv"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    txt = urllib.request.urlopen(req, timeout=90).read().decode("utf-8-sig", "replace")
    i = txt.find("Div,Date")
    if i < 0:
        raise ValueError("header 'Div,Date' tidak ditemukan")
    # proxy kadang meratakan baris baru menjadi spasi: pisahkan lagi di "E0,dd/mm/yyyy,"
    txt = re.sub(rf"\s+(?={lg},\d\d/\d\d/\d{{4}},)", "\n", txt[i:].strip())
    lines = [x.strip() for x in txt.split("\n") if x.strip()]
    n = lines[0].count(",")
    bad = [x[:60] for x in lines if x.count(",") != n]
    if bad:
        raise ValueError(f"{len(bad)} baris jumlah kolomnya salah: {bad[:2]}")
    return "\n".join(lines) + "\n"


def check(txt, lg, old):
    d = pd.read_csv(io.StringIO(txt), low_memory=False)
    miss = [c for c in NEED if c not in d]
    if miss:
        raise ValueError(f"kolom hilang: {miss}")
    if not (d.Div == lg).all():
        raise ValueError("kode liga tidak cocok")
    if pd.to_datetime(d.Date, dayfirst=True, errors="coerce").isna().any():
        raise ValueError("ada tanggal rusak")
    if d.duplicated(["Date", "HomeTeam", "AwayTeam"]).any():
        raise ValueError("ada match ganda")
    if old is not None and len(d) < len(old):
        raise ValueError(f"baris berkurang {len(old)} -> {len(d)}")
    return d


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--season", default="2627")
    season = ap.parse_args().season
    os.makedirs(BACKUP, exist_ok=True)
    for lg in LEAGUES:
        path = os.path.join(DATA, f"{lg}_{season}.csv")
        old = pd.read_csv(path, low_memory=False) if os.path.exists(path) else None
        for attempt in range(3):
            try:
                txt = fetch(lg, season)
                new = check(txt, lg, old)
                if old is not None:
                    shutil.copy2(path, os.path.join(BACKUP, f"{lg}_{season}_{date.today()}.csv"))
                with open(path + ".tmp", "w", encoding="utf-8", newline="") as f:
                    f.write(txt)
                os.replace(path + ".tmp", path)
                print(f"{lg}: {0 if old is None else len(old)} -> {len(new)} match, terakhir {new.Date.iloc[-1]}")
                break
            except Exception as e:
                print(f"{lg}: percobaan {attempt+1} gagal: {e}")
                time.sleep(8)
        time.sleep(3)
