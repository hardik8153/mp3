FROM node:24-bookworm-slim
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg python3 python3-venv ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && python3 -m venv /opt/ytdlp \
  && /opt/ytdlp/bin/pip install --no-cache-dir -U "yt-dlp[default]"
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && chown -R node:node .next
ENV NODE_ENV=production PORT=10000 REQUIRE_PASSWORD=1 TRUST_PROXY_HOPS=1 \
    YTDLP_PATH=/opt/ytdlp/bin/yt-dlp YTDLP_JS_RUNTIME=node MAX_CONCURRENT_JOBS=1
USER node
EXPOSE 10000
CMD ["npx", "next", "start", "-H", "0.0.0.0"]
