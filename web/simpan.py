"""simpan.py - penyimpanan. Lokal: folder (Berkas). Vercel: Blob privat (Awan). Isi selalu JSON ter-gzip.

Jatah gratis Blob: 10.000 baca & 2.000 tulis per bulan, lewat = terkunci 30 hari. Karena itu data tampilan
dikemas jadi SATU file (ui) dan dibaca lewat Memori, bukan langsung."""
import gzip, hashlib, json, os, threading, time

UI, RAPOR, RIWAYAT, KUNCI = "ui.json.gz", "rapor.json.gz", "riwayat.json.gz", "kunci/tarik.json.gz"
odds = lambda lg: f"odds/{lg}.json.gz"


class Dasar:
    def baca(self, k, segar=False):
        b = self.ambil(k, segar); return None if b is None else json.loads(gzip.decompress(b))
    def tulis(self, k, v): self.taruh(k, kemas(v))


def kemas(v): return gzip.compress(json.dumps(v, ensure_ascii=False, separators=(",", ":")).encode(), 9, mtime=0)


class Berkas(Dasar):
    def __init__(self, dir): self.dir = dir
    def _p(self, k):
        p = os.path.join(self.dir, *k.split("/")); os.makedirs(os.path.dirname(p), exist_ok=True); return p
    def ambil(self, k, segar=False):
        try:
            with open(self._p(k), "rb") as f: return f.read()
        except FileNotFoundError: return None
    def taruh(self, k, b):
        p = self._p(k); t = f"{p}.{os.getpid()}.{time.time_ns()}.tmp"
        with open(t, "wb") as f: f.write(b)
        os.replace(t, p)
    def buat(self, k, v):
        """Tulis hanya bila belum ada (atomik). False bila sudah ada."""
        try:
            with open(self._p(k), "xb") as f: f.write(kemas(v))
            return True
        except FileExistsError: return False
    def hapus(self, k):
        try: os.remove(self._p(k))
        except FileNotFoundError: pass


class Memori:
    """Salinan di memori server: sekali baca dipakai semua pengunjung selama `ttl` detik.
    Penyimpanan gagal -> data terakhir tetap disajikan."""
    def __init__(self, simpan, ttl=300): self.s, self.ttl, self.d, self.g = simpan, ttl, {}, threading.Lock()
    def ambil(self, k):
        x = self.d.get(k)
        if x and time.monotonic() - x[0] < self.ttl: return x[1:]
        with self.g:                                         # banyak permintaan serentak = satu kali baca
            x = self.d.get(k)
            if x and time.monotonic() - x[0] < self.ttl: return x[1:]
            try: b = self.s.ambil(k)
            except Exception as z:
                print("simpan gagal dibaca:", k, type(z).__name__, flush=True)
                if not x: raise
                self.d[k] = (time.monotonic() - self.ttl + 30, *x[1:]); return x[1:]      # coba lagi 30 detik lagi
            if b is None: return None, None
            return self.isi(k, b)
    def isi(self, k, b):
        self.d[k] = (time.monotonic(), b, '"' + hashlib.sha256(b).hexdigest()[:20] + '"'); return self.d[k][1:]


def kunci(simpan, umur=300):
    """Satu penulis pada satu waktu (tombol online & laptop). Kunci lama dari proses yang mati dibuang."""
    if simpan.buat(KUNCI, {"t": time.time()}): return True
    g = simpan.baca(KUNCI, segar=True)
    if g and time.time() - g["t"] < umur: return False
    simpan.hapus(KUNCI); return simpan.buat(KUNCI, {"t": time.time()})
