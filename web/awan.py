"""awan.py - penyimpanan Blob privat Vercel. Di Vercel kredensial otomatis; di laptop dari .env.awan (lihat ui_sync.py)."""
from vercel.blob import sync as blob
from simpan import Dasar, kemas

AWALAN = "fd/"


class Awan(Dasar):
    def ambil(self, k, segar=False):
        try:
            if segar:                                        # lewati cache CDN (perubahan bisa tertunda sampai 60 detik)
                m = blob.head_blob(AWALAN + k); return blob.get_blob(m.url + "?cache=0", access="private").body
            return blob.get_blob(AWALAN + k, access="private").body
        except blob.BlobNotFoundError: return None
    def taruh(self, k, b): blob.put_blob(AWALAN + k, b, access="private", allow_overwrite=True, content_type="application/gzip", cache_control_max_age=60)
    def buat(self, k, v):
        try: blob.put_blob(AWALAN + k, kemas(v), access="private", content_type="application/gzip", cache_control_max_age=60); return True
        except blob.BlobError:
            if self.ada(k): return False
            raise                                            # galat lain jangan dianggap "sedang dikunci"
    def ada(self, k):
        try: blob.head_blob(AWALAN + k); return True
        except blob.BlobNotFoundError: return False
    def hapus(self, k):
        try: blob.delete_blob(AWALAN + k)
        except blob.BlobNotFoundError: pass
