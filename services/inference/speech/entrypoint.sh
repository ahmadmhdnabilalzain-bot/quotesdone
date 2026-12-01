#!/bin/sh
set -eu
: "${STT_TOKEN:?set STT_TOKEN (>=24 chars)}"
case "$STT_TOKEN" in *[!A-Za-z0-9._~+=-]*) echo "STT_TOKEN may only contain A-Za-z0-9._~+=-" >&2; exit 1;; esac
[ "${#STT_TOKEN}" -ge 24 ] || { echo "STT_TOKEN too short (min 24)" >&2; exit 1; }
envsubst '${STT_TOKEN}' < /etc/nginx/nginx.conf.template > /tmp/nginx.conf
# whisper-server: loopback only, one inference at a time (internal mutex); -l auto lets clients omit "language";
# --vad + -sns stop silence/noise being "transcribed" into hallucinated text.
whisper-server -m "$STT_MODEL" --host 127.0.0.1 --port 8081 -t "$STT_THREADS" -l auto \
  --convert --tmp-dir /tmp/stt --inference-path /v1/audio/transcriptions \
  --vad -vm /models/ggml-silero-v5.1.2.bin -sns &
WPID=$!
trap 'kill $WPID 2>/dev/null' TERM INT
for i in $(seq 120); do curl -s -o /dev/null http://127.0.0.1:8081/ && break; sleep 1; done
exec nginx -c /tmp/nginx.conf -g 'daemon off;'
