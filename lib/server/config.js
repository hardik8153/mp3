import os from 'node:os';
import path from 'node:path';

const env = process.env;

function positiveInt(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const config = Object.freeze({
  appPassword: env.APP_PASSWORD || '',
  trustProxyHops: positiveInt(env.TRUST_PROXY_HOPS, 0),
  ytdlpPath: env.YTDLP_PATH || 'yt-dlp',
  ffmpegPath: env.FFMPEG_PATH || 'ffmpeg',
  ffprobePath: env.FFPROBE_PATH || 'ffprobe',
  jsRuntime: env.YTDLP_JS_RUNTIME || '',
  maxDurationSeconds: positiveInt(env.MAX_DURATION_SECONDS, 3600),
  maxFilesize: env.MAX_FILESIZE || '500M',
  maxConcurrentJobs: positiveInt(env.MAX_CONCURRENT_JOBS, 2),
  infoTimeoutMs: positiveInt(env.INFO_TIMEOUT_MS, 45_000),
  convertTimeoutMs: positiveInt(env.CONVERT_TIMEOUT_MS, 900_000),
  rateLimitInfo: positiveInt(env.RATE_LIMIT_INFO, 60),
  rateLimitConvert: positiveInt(env.RATE_LIMIT_CONVERT, 15),
  tempRoot: path.resolve(/*turbopackIgnore: true*/ env.TEMP_ROOT || path.join(os.tmpdir(), 'yt-mp3-app')),
});

export const BITRATES = Object.freeze(['128k', '192k', '320k']);
