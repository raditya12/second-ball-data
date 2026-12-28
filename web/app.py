"""app.py - server UI football-docs (FastAPI). Lokal: py -3 ui_lokal.py. Vercel: deploy_web.py.

Situs terbuka untuk umum dan hanya bisa dibaca. Tidak ada jalur umum yang memakai jatah odds:
satu-satunya penarik odds adalah /api/otomatis, dipanggil jadwal Vercel dengan CRON_SECRET.
Env: THE_ODDS_API_KEY, CRON_SECRET (min 16 karakter; kosong = penarikan otomatis di situs mati).
"""
import gzip, hashlib, hmac, json, os, sys, time, urllib.error, urllib.request
from datetime import datetime, timezone
from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, Response

SINI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, SINI)
import simpan as S
import riwayat as H
import otomatis as O
import umum as U

VERCEL = bool(os.environ.get("VERCEL"))
BASE = os.environ.get("ODDS_BASE", "https://api.the-odds-api.com/v4")
with open(os.path.join(SINI, "liga.json"), encoding="utf-8") as _f: LIGA = json.load(_f)
BIAYA, CADANGAN, SEGAR = 3, 60, 15 * 60                          # kredit/liga, sisa minimum, jeda tarik ulang
KUNCI, CRON = (os.environ.get(k, "").strip() for k in ("THE_ODDS_API_KEY", "CRON_SECRET"))
if VERCEL:
    from awan import Awan
    simpan, V = Awan(), os.environ.get("VERCEL_DEPLOYMENT_ID", "0")[-10:]
else:
    simpan = S.Berkas(os.environ.get("UI_DATA", os.path.join(SINI, "..", "ui_lokal")))
    V = hashlib.sha256(b"".join(open(os.path.join(SINI, "public", "s", f), "rb").read() for f in ("app.js", "alat.js", "gambar.js", "halaman.js", "riwayat.js", "live.js", "unduh.js", "gerak.js", "tigad.js", "stadion.js", "bola.js", "bahasa.js", "en/app.js", "en/halaman.js", "gaya.css"))).hexdigest()[:10]
memori, papan = S.Memori(simpan), H.Papan()
def _hal(f): return open(os.path.join(SINI, f), encoding="utf-8").read().replace("__V__", V)
HAL, HAL_ID = (_hal(f"hal/{f}") for f in ("en.html", "index.html"))      # en.html dibuat bahasa.py
HILANG_ID = _hal("hal/hilang.html")
HILANG = HILANG_ID.replace('lang="id"', 'lang="en"').replace("Bola keluar lapangan", "Out of play").replace("Halaman ini tidak ada.", "This page does not exist.").replace("Ke halaman depan", "Back to home").replace('href="/id"', 'href="/"')
AMAN = {"X-Robots-Tag": "noindex, nofollow", "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"}
ALAMAT, CARI = "https://secondballdata.vercel.app", {"/", "/id", "/robots.txt", "/sitemap.xml"}          # hanya ini yang boleh masuk mesin pencari
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
if not VERCEL:
    from fastapi.staticfiles import StaticFiles
    app.mount("/s", StaticFiles(directory=os.path.join(SINI, "public", "s")))


@app.middleware("http")
async def jaga(req: Request, call_next):
    r = await call_next(req); r.headers.update({k: v for k, v in AMAN.items() if k != "X-Robots-Tag" or req.url.path not in CARI}); r.headers.setdefault("Cache-Control", "no-store"); return r


# ---------------------------------------------------------------- halaman & data
@app.get("/")
def beranda(): return HTMLResponse(HAL)


@app.get("/id")
def beranda_id(): return HTMLResponse(HAL_ID)


for _i, _e in U.HALAMAN.items():                                  # isinya sama; halaman yang tampil dipilih browser dari alamatnya
    for _x in ("", "/{laga}") if _i in U.PER_LAGA else ("",): app.get(f"/{_e}{_x}")(beranda); app.get(f"/id/{_i}{_x}")(beranda_id)


@app.get("/robots.txt")
def robots(): return Response(f"User-agent: *\nAllow: /\nSitemap: {ALAMAT}/sitemap.xml\n", media_type="text/plain")


@app.get("/sitemap.xml")
def peta():
    l = "".join(f'<xhtml:link rel="alternate" hreflang="{b}" href="{ALAMAT}{p}"/>' for b, p in (("en", "/"), ("id", "/id")))
    return Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' + "".join(f"<url><loc>{ALAMAT}{p}</loc>{l}</url>" for p in ("/", "/id")) + "</urlset>", media_type="application/xml")


@app.exception_handler(404)
async def hilang(req: Request, x):
    """Halaman rapi untuk alamat yang salah; permintaan data tetap dijawab JSON."""
    if req.method != "GET" or req.url.path.startswith(("/api/", "/s/", "/pro/")) or "text/html" not in req.headers.get("accept", ""): return JSONResponse({"detail": "Not Found"}, 404)
    ind = req.url.path.startswith("/id/") or req.headers.get("accept-language", "").lower().startswith("id")
    return HTMLResponse(HILANG_ID if ind else HILANG, 404)


bersih = {}                                                      # {kunci: (tag asli, isi untuk umum)}


def untuk_umum(k, b, tag):
    """Buang odds dkk. sekali per versi data."""
    if bersih.get(k, ("",))[0] != tag:
        f = {S.UI: U.data, S.RIWAYAT: U.riwayat, S.RAPOR: U.rapor}[k]
        bersih[k] = (tag, gzip.compress(json.dumps(f(json.loads(gzip.decompress(b))), ensure_ascii=False, separators=(",", ":")).encode(), 6))
    return bersih[k][1], tag.rstrip('"') + '-u"'


def kirim(req, k):
    """Kirim isi penyimpanan (gzip); 304 bila browser sudah punya versi yang sama."""
    try:
        b, tag = memori.ambil(k)
        if b is not None: b, tag = untuk_umum(k, b, tag)
    except Exception: return JSONResponse({"galat": "Data sedang tidak bisa dibaca, coba lagi sebentar"}, 503)
    if b is None: return JSONResponse({"galat": "Datanya belum ada. Nyalakan laptop dulu supaya data terkirim"}, 404)
    h = {"ETag": tag, "Cache-Control": "private, no-cache", "Vary": "Accept-Encoding"}
    if tag in req.headers.get("if-none-match", ""): return Response(status_code=304, headers=h)
    if "gzip" in req.headers.get("accept-encoding", ""): h["Content-Encoding"] = "gzip"
    else: b = gzip.decompress(b)
    return Response(b, media_type="application/json", headers=h)


@app.get("/api/data")
def data(req: Request): return kirim(req, S.UI)


@app.get("/api/rapor")
def rapor(req: Request): return kirim(req, S.RAPOR)


@app.get("/api/riwayat")
def riwayat(req: Request): return kirim(req, S.RIWAYAT)


@app.get("/api/skor")
def skor():
    """Skor sementara/akhir untuk laga di riwayat yang belum punya skor tersimpan."""
    try: b, _ = memori.ambil(S.RIWAYAT)
    except Exception: return JSONResponse({"galat": "Data sedang tidak bisa dibaca, coba lagi sebentar"}, 503)
    d, lengkap = H.skor(json.loads(gzip.decompress(b)) if b else {}, {k: v["espn"] for k, v in LIGA.items()}, papan)
    return dict(skor=d, lengkap=lengkap)


# ---------------------------------------------------------------- odds
def odds_api(path):
    """(data, sisa kuota). Pesan galat tidak pernah memuat URL karena URL berisi API key."""
    try:
        with urllib.request.urlopen(f"{BASE}{path}{'&' if '?' in path else '?'}apiKey={KUNCI}", timeout=30) as r:
            s = r.headers.get("x-requests-remaining"); return json.load(r), int(float(s)) if s else None
    except urllib.error.HTTPError as x: raise RuntimeError({401: "Jatah odds bulan ini sudah habis", 429: "Sumber odds sedang sibuk, coba lagi sebentar"}.get(x.code, f"Sumber odds sedang bermasalah (kode {x.code})")) from None
    except Exception as x: raise RuntimeError("Sumber odds tidak bisa dihubungi") from None


@app.get("/api/otomatis")
def otomatis(req: Request):
    """Dipanggil jadwal harian Vercel. Tanpa CRON_SECRET yang cocok selalu ditolak, jadi pengunjung tidak bisa menghabiskan jatah."""
    if len(CRON) < 16 or not hmac.compare_digest(req.headers.get("authorization", "").encode(), f"Bearer {CRON}".encode()): return JSONResponse({"galat": "Tidak diizinkan"}, 401)
    ui, now, iso = simpan.baca(S.UI, segar=True) or {}, datetime.now(timezone.utc), lambda t: datetime.fromisoformat(t.replace("Z", "+00:00")); jadwal, D = {}, ui.get("liga", {})
    for lg, v in LIGA.items():
        try: jadwal[lg] = [iso(x["commence_time"]) for x in odds_api(f"/sports/{v['odds_api']}/events")[0]]                       # gratis, 0 kredit
        except (RuntimeError, KeyError, TypeError): jadwal[lg] = [iso(m["start"]) for m in D.get(lg, {}).get("matches", [])]
    perlu = O.pekanan(jadwal, {lg: iso(x["fetched"]) for lg, x in D.items() if x.get("fetched")}, now)
    perlu += [lg for lg in O.harian({lg: [(iso(m["start"]), iso(m["waktu"])) for m in x["matches"]] for lg, x in D.items()}, now) if lg not in perlu]
    if not perlu: return dict(hasil={}, ditarik=0)
    r = _tarik(perlu); return r if isinstance(r, Response) else {k: v for k, v in r.items() if k != "ui"}


def _tarik(minta):
    now = time.time()
    if not S.kunci(simpan): return JSONResponse({"galat": "Odds sedang diperbarui, tunggu sebentar ya"}, 409)
    try:
        ui = simpan.baca(S.UI, segar=True)
        if not ui: return JSONResponse({"galat": "Datanya belum ada. Nyalakan laptop dulu supaya data terkirim"}, 409)
        hasil, perlu = {}, []
        for lg in minta:
            f = ui["liga"].get(lg, {}).get("fetched")
            if f and now - datetime.fromisoformat(f).timestamp() < SEGAR: hasil[lg] = "masih baru, tidak perlu"
            else: perlu.append(lg)
        try: _, sisa = odds_api("/sports")
        except RuntimeError as x: return JSONResponse({"galat": str(x)}, 502)
        if sisa is None: return JSONResponse({"galat": "Sisa jatah tidak terbaca, jadi odds tidak diperbarui"}, 502)
        n = 0
        if perlu: import kartu as K                              # pandas/scipy hanya dimuat saat dibutuhkan
        for lg in perlu:
            if sisa - BIAYA < CADANGAN: hasil[lg] = f"dilewati, jatah tinggal {sisa}"; continue
            try: ev, s = odds_api(f"/sports/{LIGA[lg]['odds_api']}/odds/?regions=eu&markets=h2h,totals,spreads&oddsFormat=decimal")
            except RuntimeError as x: hasil[lg] = f"gagal: {x}"; continue
            sisa = s if s is not None else sisa - BIAYA; n += 1
            t = datetime.now(timezone.utc).isoformat(timespec="seconds")
            simpan.tulis(S.odds(lg), dict(fetched=t, events=ev)); ui["liga"][lg] = K.liga(ev, lg, t)     # mentah dulu: diambil laptop nanti
            hasil[lg] = f"{len(ui['liga'][lg]['matches'])} laga"
        if n:
            b = S.kemas(ui); simpan.taruh(S.UI, b); memori.isi(S.UI, b)
            try:                                                 # riwayat gagal tidak boleh membatalkan odds yang sudah dibayar
                R = simpan.baca(S.RIWAYAT, segar=True) or {}
                if H.perbarui(R, [m for lg in perlu for m in ui["liga"].get(lg, {}).get("matches", [])]): b = S.kemas(R); simpan.taruh(S.RIWAYAT, b); memori.isi(S.RIWAYAT, b)
            except Exception as x: print("riwayat gagal disimpan:", type(x).__name__, flush=True)
        print(json.dumps(dict(acara="tarik", hasil=hasil, sisa=sisa, detik=round(time.time() - now, 1))), flush=True)
        return dict(hasil=hasil, ditarik=n, sisa=sisa, ui=ui)
    finally: simpan.hapus(S.KUNCI)
