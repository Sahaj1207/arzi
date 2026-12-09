---
title: Arzi indic-asr
emoji: 🎙️
colorFrom: purple
colorTo: yellow
sdk: docker
app_port: 8090
pinned: false
---

Arzi's own speech-to-text (AI4Bharat IndicConformer + Moonshine, MIT). Private Space.
Every request must carry the shared secret in `X-Arzi-Key` (Space secret `INDIC_ASR_KEY`).
Audio is kept in memory only and never logged.
