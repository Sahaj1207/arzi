# SraVaani-1.0 fit check for Arzi — NOT MEASURED

**Status: not measured.** Nothing in this file came from running SraVaani. The test was stopped
on 2026-12-08: Hugging Face, the CPU PyTorch index and Sarvam were blocked from the test
environment, and the Gate 1 clips could not be found on disk. Everything below is from the
model card (huggingface.co/ARTPARK-IISc/SraVaani-1.0, read 2026-12-08) plus Arzi's own code
and Gate 1 numbers. Numbers marked *estimate* are reasoned guesses, not measurements.

## What the model card says

| Item | SraVaani-1.0 (model card) |
|---|---|
| Architecture | FastConformer, ~430M params, hybrid TDT-CTC decoder |
| Weights | FP16, about 900 MB |
| Languages | 65 Indian languages and dialects (no Urdu or Kashmiri in this release); also reports English |
| Loading | `transformers.AutoModel` with `trust_remote_code=True` and an HF token, then `model.transcribe()`; no pinned versions given |
| ONNX | An ONNX version and inference script are linked on Google Drive; quantisation and decoder (TDT or CTC) not stated |
| CTC-only mode | Not mentioned |
| Speed / RTF | Not given |
| Licence | MIT |
| Access | Gated: users must log in and accept the conditions (share HF info) to download files |

## Accuracy: card numbers vs Arzi Gate 1 (not comparable)

The two columns are measured on different data. The card reports average WER over public
benchmarks (CommonVoice, Fleurs, Vaani and others). Gate 1 used 5 short Sarvam-TTS sentences
per language (clean, and with 10 dB white noise). Do not read this as a head-to-head.

| Lang | SraVaani card avg WER | IndicConformer Gate 1 WER clean / noisy | Gate 1 CER clean / noisy | Gate 1 decode per 5 s audio |
|---|---|---|---|---|
| Hindi (hi) | 12.4% | 3.3% / 1.7% | 0.9% / 0.4% | ~1.0 s / 0.85 s |
| Kannada (kn) | 27.4% | 0% / 0% | 0% / 0% | ~0.96 s / 0.86 s |
| Tamil (ta) | 26.2% | 10.0% / 0% | 1.9% / 0% | ~1.05 s / 0.90 s |
| English (en) | 14.8% | not tested (IndicConformer has no English) | — | — |

Gate 1 service RSS with hi, kn, ta loaded: 2517 MB.

What is genuinely unknown until measured: SraVaani WER on Arzi's own sentences and real
recordings, Hinglish behaviour, CPU latency, and peak RAM.

## Fit with the indic-asr service

Arzi's `services/indic-asr` runs sherpa-onnx (`OfflineRecognizer.from_nemo_ctc`) on int8
per-language IndicConformer ONNX files from Hugging Face, CPU only, no PyTorch.

- **ONNX export:** exists (Google Drive link on the card) but is not on Hugging Face, so it
  cannot be fetched by the service's existing download code without re-hosting it. MIT allows
  re-hosting; confirm the ONNX file is covered by the same licence before doing so.
- **sherpa-onnx decoder support:** sherpa-onnx loads NeMo CTC models (what Arzi uses now) and
  NeMo transducer models, including TDT. Whether the Drive ONNX is laid out the way
  sherpa-onnx expects (encoder/decoder/joiner split, tokens file, metadata) is unknown. The
  simplest path is the CTC head only: export it as a NeMo-style CTC ONNX and reuse
  `from_nemo_ctc` unchanged. This needs the original weights in a form NeMo's exporter
  accepts; the HF repo is in `transformers` remote-code format, so this step is uncertain.
- **Running the card's code path instead** (PyTorch + transformers inside the container)
  would add roughly 1–2 GB to the image (CPU torch) and break the "no PyTorch" design. Not
  recommended.
- **Disk added (estimate):** ~900 MB FP16, ~450 MB if quantised to int8. It is one multilingual
  model, so it would replace several per-language files rather than add one per language.
- **RAM added (estimate):** ~0.6–1.2 GB resident for an int8 ONNX build loaded alongside
  IndicConformer; less if it replaces IndicConformer languages. Must be measured.
- **Integration time (estimate):** 6–10 hours if the Drive ONNX loads in sherpa-onnx as-is
  (re-host, add a `sravaani` model option, gate, bench). 15–25 hours if the CTC head has to
  be exported and quantised ourselves. Plus ~2 hours to re-run Gate 1 against it.

## Gated access and judges

Judges run `docker compose` with no Hugging Face token, so SraVaani files cannot be downloaded
from the gated repo at build or run time. Required behaviour if it is ever added:

- SraVaani is optional and **off by default**. IndicConformer stays the default for every
  language and needs no token.
- The service only tries SraVaani if `HF_TOKEN` is set **and** the files are already present
  (or download succeeds). Any 401/403, missing file, or load error → log one line
  (`sravaani unavailable, using indicconformer`) and fall back silently. Never fail startup.
- `/health` reports which engine is active per language so results are traceable.
- Never bake a token into the image, compose file or repo.

## Verdict

**Roadmap only.** SraVaani is MIT-licensed and covers far more languages and English, but its
card WERs for hi/kn/ta are on different data and Arzi has no measured evidence it beats
IndicConformer, which already scores 0–10% WER on Gate 1. The gated download and the off-HF
ONNX file add work and a judge-time failure mode, so it should only be added after a proper
measured run on Arzi's own clips.
