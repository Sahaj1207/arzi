"""Arzi local speech-to-text (IndicConformer, sherpa-onnx, CPU).

POST /transcribe?lang=hi   body: any audio (webm/ogg/wav/mp3)  ->  {"text", "ms", "audioSeconds"}
GET  /health               ->  loaded languages, resident memory
POST /load?lang=hi         ->  download (first time) and load a language model

Privacy: audio is decoded with ffmpeg through pipes and kept only in memory. Nothing is
written to disk and no transcript or audio is logged (only language, duration, timing).
"""
import json, os, subprocess, threading, time, urllib.request
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import numpy as np
import sherpa_onnx

REPO = "https://huggingface.co/Docglasses-AI/indic-conformer-600m-sherpa-onnx-int8/resolve/main/"
LANGS = "as bn brx doi gu hi kn kok ks mai ml mni mr ne or pa sa sat sd ta te ur".split()
MODEL_DIR = os.environ.get("MODEL_DIR", "/models")
THREADS = int(os.environ.get("ASR_THREADS", "4"))
MAX_BYTES = 10 * 1024 * 1024
_models, _locks, _guard = {}, {}, threading.Lock()


def _fetch(name):
    path = os.path.join(MODEL_DIR, name)
    if not os.path.exists(path):
        os.makedirs(MODEL_DIR, exist_ok=True)
        tmp = path + ".part"
        print(f"[indic-asr] downloading {name}", flush=True)
        urllib.request.urlretrieve(REPO + name, tmp)
        os.replace(tmp, path)
    return path


def model(lang):
    if lang in _models:
        return _models[lang]
    with _guard:  # one lock per language, so a download never blocks other languages
        lock = _locks.setdefault(lang, threading.Lock())
    with lock:
        if lang not in _models:
            tokens = _fetch("indicconformer-tokens.txt")
            onnx = _fetch(f"indicconformer-{lang}.int8.onnx")
            t = time.time()
            _models[lang] = sherpa_onnx.OfflineRecognizer.from_nemo_ctc(
                model=onnx, tokens=tokens, num_threads=THREADS, sample_rate=16000, feature_dim=80)
            print(f"[indic-asr] loaded {lang} in {time.time() - t:.1f}s", flush=True)
        return _models[lang]


def decode(audio: bytes) -> np.ndarray:
    p = subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-i", "pipe:0",
                        "-f", "f32le", "-ac", "1", "-ar", "16000", "pipe:1"],
                       input=audio, capture_output=True, timeout=60)
    if p.returncode != 0:
        raise ValueError("audio_decode_failed")
    return np.frombuffer(p.stdout, dtype=np.float32)


def rss_mb():
    with open("/proc/self/status") as f:
        for line in f:
            if line.startswith("VmRSS"):
                return int(line.split()[1]) // 1024
    return None


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):  # never log request lines
        pass

    def _send(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if urlparse(self.path).path == "/health":
            return self._send(200, {"ok": True, "loaded": sorted(_models), "languages": LANGS, "rssMb": rss_mb()})
        self._send(404, {"error": "not_found"})

    def do_POST(self):
        u = urlparse(self.path)
        lang = (parse_qs(u.query).get("lang") or [""])[0]
        if lang not in LANGS:
            return self._send(400, {"error": "unsupported_language", "languages": LANGS})
        try:
            if u.path == "/load":
                model(lang)
                return self._send(200, {"ok": True, "rssMb": rss_mb()})
            if u.path != "/transcribe":
                return self._send(404, {"error": "not_found"})
            n = int(self.headers.get("Content-Length") or 0)
            if n <= 0 or n > MAX_BYTES:
                return self._send(413, {"error": "bad_size"})
            samples = decode(self.rfile.read(n))
            rec = model(lang)
            t = time.time()
            s = rec.create_stream()
            s.accept_waveform(16000, samples)
            rec.decode_stream(s)
            ms = round((time.time() - t) * 1000)
            secs = round(len(samples) / 16000, 2)
            print(f"[indic-asr] {lang} {secs}s audio in {ms} ms", flush=True)
            self._send(200, {"text": s.result.text.strip(), "ms": ms, "audioSeconds": secs})
        except ValueError as e:
            self._send(400, {"error": str(e)})
        except Exception as e:  # keep the service alive
            print(f"[indic-asr] error: {type(e).__name__}", flush=True)
            self._send(500, {"error": "asr_failed"})


if __name__ == "__main__":
    for l in [x for x in os.environ.get("PRELOAD", "").split(",") if x]:
        model(l)
    ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORT", "8090"))), H).serve_forever()
