# Optional local speech-to-text for Arzi (docker compose --profile local up).
# AI4Bharat IndicConformer 600M (MIT), int8 per-language sherpa-onnx builds.
FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir sherpa-onnx==1.12.* numpy
WORKDIR /app
COPY server.py .
ENV MODEL_DIR=/models PORT=8090 PYTHONUNBUFFERED=1
EXPOSE 8090
CMD ["python", "server.py"]
