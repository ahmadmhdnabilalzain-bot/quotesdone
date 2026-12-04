# Dockerfile — the inference host's embedding server (services/inference/embed_server.mjs). 1 Dec 2026, founder ledger 1756.
# Models are baked into the image at build time so a restart never waits on, or depends on, a download.
#   docker build -t qd-embed services/inference
#   docker run -p 8080:8080 -e INFERENCE_TOKEN=<24+ chars> qd-embed
FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY embed_server.mjs ./
# bake both models into the transformers.js cache (same ids, dtypes and pinned revision the server loads)
ENV MODEL_CACHE_DIR=/models
RUN mkdir /models && chown node:node /models
USER node
RUN node -e "import('./embed_server.mjs').then(async m=>{const e=m.transformersEmbedder();await e.preload(['gte','ml']);console.log('baked',e.loaded());})"
ENV PORT=8080 NODE_ENV=production
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "embed_server.mjs"]
