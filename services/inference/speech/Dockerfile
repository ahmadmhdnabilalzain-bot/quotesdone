# syntax=docker/dockerfile:1
# OpenAI-compatible STT: whisper.cpp whisper-server + multilingual large-v3-turbo (q5_0) + Silero VAD,
# behind nginx that enforces "Authorization: Bearer $STT_TOKEN".  CPU only.
#   docker build -t quotesdone-stt .
#   docker run -d --restart=always -p 8080:8080 -e STT_TOKEN="$(openssl rand -hex 24)" quotesdone-stt
# Pins: whisper.cpp commit and model/VAD sha1 are verified at build time (build fails on mismatch).

FROM debian:bookworm-slim AS build
ARG WHISPER_CPP_REF=b028db2ee0a4cba654c1699b0f5400d515227365
RUN apt-get update && apt-get install -y --no-install-recommends build-essential cmake git ca-certificates \
 && rm -rf /var/lib/apt/lists/*
RUN git init /src && cd /src \
 && git fetch --depth 1 https://github.com/ggml-org/whisper.cpp.git "$WHISPER_CPP_REF" \
 && git checkout FETCH_HEAD
# Portable x86-64 build (AVX2/FMA/F16C, no -march=native) so the image runs on any modern cloud CPU.
RUN cd /src && cmake -B build -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF \
      -DGGML_NATIVE=OFF -DGGML_AVX2=ON -DGGML_FMA=ON -DGGML_F16C=ON -DGGML_AVX512=OFF \
      -DWHISPER_BUILD_SERVER=ON -DWHISPER_BUILD_TESTS=OFF \
 && cmake --build build -j"$(nproc)" --target whisper-server

FROM debian:bookworm-slim AS models
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /models
RUN curl -fsSL -o ggml-large-v3-turbo-q5_0.bin https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin \
 && echo "e050f7970618a659205450ad97eb95a18d69c9ee  ggml-large-v3-turbo-q5_0.bin" | sha1sum -c - \
 && curl -fsSL -o ggml-silero-v5.1.2.bin https://huggingface.co/ggml-org/whisper-vad/resolve/main/ggml-silero-v5.1.2.bin \
 && echo "a372f48dcf0bd9e4330eef2802bc46e061c19634  ggml-silero-v5.1.2.bin" | sha1sum -c -

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg libgomp1 nginx-light gettext-base curl ca-certificates \
 && rm -rf /var/lib/apt/lists/* && mkdir -p /tmp/stt
COPY --from=build  /src/build/bin/whisper-server /usr/local/bin/whisper-server
COPY --from=models /models /models
COPY nginx.conf.template /etc/nginx/nginx.conf.template
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
ENV STT_THREADS=4 STT_MODEL=/models/ggml-large-v3-turbo-q5_0.bin
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s CMD curl -fsS http://127.0.0.1:8080/health || exit 1
ENTRYPOINT ["/entrypoint.sh"]
