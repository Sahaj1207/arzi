"""Arzi local speech-to-text (sherpa-onnx, CPU).

Indian languages: AI4Bharat IndicConformer 600M (MIT), int8, one file per language.
English: Moonshine base (MIT) by default; EN_MODEL=moonshine-tiny or parakeet (NVIDIA
Parakeet TDT 0.6B v2, CC-BY-4.0) are the alternatives.

Models are downloaded on first use (PREDOWNLOAD languages at start, in the background) and
at most MAX_LOADED (default 2) are kept in memory; the least recently used is unloaded.

POST /transcribe?lang=hi   body: any audio (webm/ogg/wav/mp3)  ->  {"text", "ms", "audioSeconds"}
GET  /health               ->  loaded languages, resident memory
POST /load?lang=hi         ->  download (first time) and load a language model

Privacy: audio is decoded with ffmpeg through pipes and kept only in memory. Nothing is
written to disk and no transcript or audio is logged (only language, duration, timing).
"""
import ctypes, gc, hmac, json, os, subprocess, tarfile, threading, time, urllib.request
from collections import OrderedDict
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import numpy as np
import sherpa_onnx

REPO = "https://huggingface.co/Docglasses-AI/indic-conformer-600m-sherpa-onnx-int8/resolve/main/"
INDIC = "as bn brx doi gu hi kn kok ks mai ml mni mr ne or pa sa sat sd ta te ur".split()
LANGS = ["en"] + INDIC
SHERPA = "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/"
EN_MODELS = {
    "moonshine-base": "sherpa-onnx-moonshine-base-en-int8",
    "moonshine-tiny": "sherpa-onnx-moonshine-tiny-en-int8",
    "parakeet": "sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8",
}
EN_MODEL = os.environ.get("EN_MODEL", "moonshine-base")
MAX_LOADED = int(os.environ.get("MAX_LOADED", "2"))
# Shared secret: when set, every request (health too) must send it in X-Arzi-Key.
API_KEY = os.environ.get("INDIC_ASR_KEY", "")
MODEL_DIR = os.environ.get("MODEL_DIR", "/models")
THREADS = int(os.environ.get("ASR_THREADS", "4"))
MAX_BYTES = 10 * 1024 * 1024
_models, _locks, _guard = OrderedDict(), {}, threading.Lock()


def _download(url, path):
    if os.path.exists(path):
        return path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".part"
    print(f"[indic-asr] downloading {os.path.basename(path)}", flush=True)
    urllib.request.urlretrieve(url, tmp)
    os.replace(tmp, path)
    return path


def files(lang):
    """Downloads (if needed) and returns the model files for a language."""
    if lang == "en":
        name = EN_MODELS[EN_MODEL]
        d = os.path.join(MODEL_DIR, name)
        if not os.path.isdir(d):
            arc = _download(SHERPA + name + ".tar.bz2", os.path.join(MODEL_DIR, name + ".tar.bz2"))
            with tarfile.open(arc) as t:
                t.extractall(MODEL_DIR, filter="data")
            os.remove(arc)
        return d
    tokens = _download(REPO + "indicconformer-tokens.txt", os.path.join(MODEL_DIR, "indicconformer-tokens.txt"))
    onnx = _download(REPO + f"indicconformer-{lang}.int8.onnx", os.path.join(MODEL_DIR, f"indicconformer-{lang}.int8.onnx"))
    return onnx, tokens


def _build(lang):
    f = files(lang)
    if lang != "en":
        return sherpa_onnx.OfflineRecognizer.from_nemo_ctc(
            model=f[0], tokens=f[1], num_threads=THREADS, sample_rate=16000, feature_dim=80)
    p = lambda n: os.path.join(f, n)
    if EN_MODEL == "parakeet":
        return sherpa_onnx.OfflineRecognizer.from_transducer(
            encoder=p("encoder.int8.onnx"), decoder=p("decoder.int8.onnx"), joiner=p("joiner.int8.onnx"),
            tokens=p("tokens.txt"), num_threads=THREADS, model_type="nemo_transducer")
    return sherpa_onnx.OfflineRecognizer.from_moonshine(
        preprocessor=p("preprocess.onnx"), encoder=p("encode.int8.onnx"),
        uncached_decoder=p("uncached_decode.int8.onnx"), cached_decoder=p("cached_decode.int8.onnx"),
        tokens=p("tokens.txt"), num_threads=THREADS)


def model(lang):
    with _guard:
        if lang in _models:
            _models.move_to_end(lang)
            return _models[lang]
        lock = _locks.setdefault(lang, threading.Lock())
    with lock:  # one lock per language, so a download never blocks other languages
        with _guard:
            if lang in _models:
                return _models[lang]
        files(lang)  # download first, while the other models keep working
        with _guard:  # unload before loading, so memory never holds MAX_LOADED + 1 models
            while len(_models) >= MAX_LOADED:
                old, _ = _models.popitem(last=False)
                print(f"[indic-asr] unloaded {old}", flush=True)
            gc.collect()
            _trim()
        t = time.time()
        rec = _build(lang)
        with _guard:
            _models[lang] = rec
        print(f"[indic-asr] loaded {lang} in {time.time() - t:.1f}s", flush=True)
        return rec


def _trim():
    """Give memory of unloaded models back to the system (glibc keeps it otherwise)."""
    try:
        ctypes.CDLL("libc.so.6").malloc_trim(0)
    except Exception:
        pass


def predownload(langs):
    for l in langs:
        try:
            files(l)
        except Exception as e:
            print(f"[indic-asr] predownload {l} failed: {type(e).__name__}", flush=True)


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

    def _authorised(self):
        if not API_KEY:
            return True
        if hmac.compare_digest(self.headers.get("X-Arzi-Key", "").encode(), API_KEY.encode()):
            return True
        self._send(401, {"error": "unauthorised"})
        return False

    def do_GET(self):
        if not self._authorised():
            return
        if urlparse(self.path).path == "/health":
            return self._send(200, {"ok": True, "loaded": list(_models), "maxLoaded": MAX_LOADED, "englishModel": EN_MODEL,
                                    "languages": LANGS, "rssMb": rss_mb()})
        self._send(404, {"error": "not_found"})

    def do_POST(self):
        if not self._authorised():
            return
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
    pre = [x for x in os.environ.get("PREDOWNLOAD", "en,hi,kn,mr,te").split(",") if x in LANGS]
    # PRELOAD: also load these into memory at start (e.g. en,hi on the live site).
    warm = [x for x in os.environ.get("PRELOAD", "").split(",") if x in LANGS]

    def start():
        predownload(pre)
        for x in warm:
            model(x)
        print(f"[indic-asr] ready, loaded: {list(_models)}", flush=True)

    threading.Thread(target=start, daemon=True).start()
    ThreadingHTTPServer(("0.0.0.0", int(os.environ.get("PORT", "8090"))), H).serve_forever()
