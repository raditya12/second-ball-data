"""riwayat.py - arsip prediksi per laga + skor ESPN (gratis, tanpa key). Tanpa numpy supaya server tetap ringan.

Isi arsip = {"laga": {id: entri}}. Prediksi hanya boleh diganti odds yang lebih baru DAN dicatat sebelum kickoff,
jadi begitu laga mulai isinya tidak berubah lagi. Skor akhir ditambahkan lewat selesaikan()."""
import json, os, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

ESPN = os.environ.get("ESPN_BASE", "https://site.api.espn.com/apis/site/v2/sports/soccer")
MIN_ODDS, MIN_P = 1.7, .5                                        # batas pilihan utama
iso = lambda s: datetime.fromisoformat(s.replace("Z", "+00:00"))


def ringkas(m):
    """Kartu lengkap -> entri arsip."""
    q = lambda x: x and {k: x[k] for k in ("mk", "garis", "pick", "p", "rata")}
    L = [x for x in m["garis"] if x["mk"] in ("home", "away", "over", "under") and x["n"] >= 2 and x["rata"] >= MIN_ODDS and x["hasil"][0] >= MIN_P]
    top = max(L, key=lambda x: x["hasil"][0], default=None)
    return {k: m[k] for k in ("id", "lg", "start", "home", "away", "waktu", "p")} | dict(
        skor1=m["skor"][0][:2], o25=m["over"]["2.5"], pick=dict(menang=q(m["menang"]), hdp=q(m["hdp"]), ou=q(m["ou"]), kuat=top and q(top) | dict(p=top["hasil"][0])))


def perbarui(arsip, kartu):
    """Masukkan kartu terbaru. Mengembalikan jumlah entri yang berubah."""
    L, n, now = arsip.setdefault("laga", {}), 0, datetime.now(timezone.utc)
    for m in kartu:
        x = L.get(m["id"])
        if iso(m["waktu"]) >= iso(m["start"]) or x and (x.get("skor") or iso(x["waktu"]) > iso(m["waktu"])): continue
        if x and iso(x["start"]) <= now and iso(x["waktu"]) == iso(m["waktu"]): continue       # sudah mulai: aturan baru tidak menulis ulang catatan
        b = ringkas(m) | {k: x[k] for k in ("espn", "stat") if x and k in x}
        if b != x: L[m["id"]] = b; n += 1
    return n


def gabung(a, b):
    """Satukan dua arsip (laptop & situs): prediksi pra-laga terbaru, ditambah id ESPN / skor dari yang punya."""
    out = dict(a.get("laga", {}))
    for i, y in b.get("laga", {}).items():
        x = out.get(i)
        if x is None: out[i] = y; continue
        baru, lain = (y, x) if iso(y["waktu"]) > iso(x["waktu"]) else (x, y)
        out[i] = {k: lain[k] for k in ("espn", "stat", "skor", "batal") if k in lain} | baru
    return dict(laga=out)


def isi_statistik(arsip, P, now=None):
    """Simpan peluang model tanpa odds {id: [p1, pX, p2]}. Terkunci begitu laga mulai."""
    now = now or datetime.now(timezone.utc)
    for i, p in P.items():
        x = arsip["laga"].get(i)
        if x and iso(x["start"]) > now: x["stat"] = p


# ---------------------------------------------------------------- skor
def hari(start): return (iso(start) - timedelta(hours=5)).strftime("%Y%m%d")         # tanggal ESPN = zona waktu AS


STAT = {"pos": "possessionPct", "sh": "totalShots", "sot": "shotsOnTarget", "ck": "wonCorners", "fl": "foulsCommitted"}
def langsung(c, T):
    """Statistik dan pencetak gol laga yang sedang main: {stat: {sh: [kandang, tandang]}, gol: [[menit, 0/1, nama, tanda]]}. Yang tidak lengkap dilewati."""
    try:
        P = [T["home"], T["away"]]; n = [{s["name"]: s.get("displayValue") for s in p.get("statistics", [])} for p in P]; D = c.get("details") or []; sisi = lambda d: [p["team"].get("id") for p in P].index(d["team"]["id"])
        st = {k: [round(float(q[v])) for q in n] for k, v in STAT.items() if all(q.get(v) not in (None, "") for q in n)}
        if not sum(st.get("pos", [0])): st = {}                  # belum ada data
        if st:
            for k, f in (("kk", "yellowCard"), ("km", "redCard")): X = [sisi(d) for d in D if d.get(f)]; st[k] = [X.count(0), X.count(1)]
        gol = [[d["clock"]["displayValue"], sisi(d), next((a.get("shortName") or a["displayName"] for a in d.get("athletesInvolved", [])), ""), "bd" if d.get("ownGoal") else "p" if d.get("penaltyKick") else ""] for d in D if d.get("scoringPlay") and not d.get("shootout")]
        if [sum(g[1] == i for g in gol) for i in (0, 1)] != [int(p["score"]) for p in P]: gol = []      # tidak cocok dengan skor: jangan ditampilkan
        return dict(stat=st, gol=gol)
    except (KeyError, TypeError, ValueError, IndexError): return {}


def papan(slug, tgl):
    """Semua laga satu liga satu tanggal: [{espn, start, home, away, h, a, st, menit}]"""
    with urllib.request.urlopen(urllib.request.Request(f"{ESPN}/{slug}/scoreboard?dates={tgl}", headers={"User-Agent": "Mozilla/5.0"}), timeout=10) as r: d = json.load(r)
    out = []
    for e in d.get("events", []):
        s = e["status"]; t = s["type"]; T = {c["homeAway"]: c for c in e["competitions"][0]["competitors"]}
        st = "belum" if t["state"] == "pre" else "main" if t["state"] == "in" else "selesai" if t.get("completed") else "batal"
        if t["name"] in ("STATUS_POSTPONED", "STATUS_CANCELED", "STATUS_ABANDONED", "STATUS_SUSPENDED"): st = "batal"
        ada = st in ("main", "selesai")
        out.append(dict(espn=e["id"], start=e["date"], home=T["home"]["team"]["displayName"], away=T["away"]["team"]["displayName"], st=st,
                        h=int(T["home"]["score"]) if ada else None, a=int(T["away"]["score"]) if ada else None,
                        menit="Turun minum" if t["name"] == "STATUS_HALFTIME" else s.get("displayClock", "") if st == "main" else "") | (dict(live=langsung(e["competitions"][0], T)) if st == "main" else {}))
    return out


class Papan:
    """papan() dengan salinan di memori selama `ttl` detik, supaya banyak pengunjung = satu permintaan ke ESPN."""
    def __init__(self, ttl=45): self.ttl, self.d, self.g = ttl, {}, threading.Lock()
    def ambil(self, kunci):
        with self.g:
            now = time.monotonic(); perlu = [k for k in kunci if k not in self.d or now - self.d[k][0] > self.ttl]
            def satu(k):
                try: return k, papan(*k)
                except Exception as x: print("skor gagal:", *k, type(x).__name__, flush=True); return k, None
            with ThreadPoolExecutor(6) as ex:
                for k, v in ex.map(satu, perlu): self.d[k] = (now, v if v is not None else self.d.get(k, (0, None))[1])
            for k in [k for k, v in self.d.items() if now - v[0] > 3600]: del self.d[k]
            return {k: self.d[k][1] for k in kunci if k in self.d and self.d[k][1] is not None}


def skor(arsip, slug, papan_):
    """Skor laga yang sudah mulai dan belum punya skor akhir: ({id: {h, a, st, menit}}, lengkap?)."""
    now = datetime.now(timezone.utc)
    L = [x for x in arsip.get("laga", {}).values() if x.get("espn") and not x.get("skor") and not x.get("batal") and now - timedelta(days=7) < iso(x["start"]) <= now]
    perlu = sorted({(slug[x["lg"]], hari(x["start"])) for x in L}); P = papan_.ambil(perlu)
    E = {e["espn"]: e for v in P.values() for e in v}
    return {x["id"]: {k: E[x["espn"]][k] for k in ("h", "a", "st", "menit", "live") if k in E[x["espn"]]} for x in L if x["espn"] in E}, len(P) == len(perlu)


def selesaikan(arsip, S):
    """Simpan skor akhir (dan laga batal) secara permanen."""
    for i, s in S.items():
        if s["st"] == "selesai": arsip["laga"][i]["skor"] = [s["h"], s["a"]]
        elif s["st"] == "batal": arsip["laga"][i]["batal"] = True
