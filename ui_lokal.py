"""ui_lokal.py - jalankan UI di laptop: py -3 ui_lokal.py [--port 8765]. Hanya bisa dibuka dari laptop ini."""
import argparse, os, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser(); ap.add_argument("--port", type=int, default=8765); A = ap.parse_args()

os.environ.setdefault("UI_DATA", os.path.join(ROOT, "ui_lokal"))
sys.path.insert(0, os.path.join(ROOT, "web"))
import uvicorn
print(f"Buka http://localhost:{A.port}", flush=True)
uvicorn.run("app:app", host="127.0.0.1", port=A.port, log_level="warning")
