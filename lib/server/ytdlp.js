import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
import { AppError } from '../shared/errors.js';
import { run } from './process.js';

const ERROR_PATTERNS = [
  [/private video/i, 403, 'PRIVATE_VIDEO', 'This video is private.'],
  [/confirm your age|age[- ]restricted/i, 403, 'AGE_RESTRICTED', 'This video is age-restricted and cannot be downloaded.'],
  [/members[- ]only|join this channel/i, 403, 'MEMBERS_ONLY', 'This video is for channel members only.'],
  [/not a bot|HTTP Error 429/i, 503, 'BLOCKED', 'YouTube is temporarily blocking requests from this network. Try again later.'],
  [/video unavailable|has been removed|not available/i, 404, 'UNAVAILABLE', 'This video is unavailable or blocked in your region.'],
  [/ffmpeg.*not found|ffprobe.*not found/i, 500, 'FFMPEG_MISSING', 'ffmpeg is not installed or not on PATH. See the README.'],
  [/javascript runtime|challenge solving failed|HTTP Error 403/i, 502, 'YTDLP_OUTDATED', 'YouTube refused the download. Update yt-dlp and make sure Deno is installed.'],
  [/unable to download|getaddrinfo|timed out|connection/i, 502, 'NETWORK', 'Could not reach YouTube. Check your internet connection.'],
];

function toAppError(stderr) {
  // Prefer the ERROR lines: warnings often mention unrelated problems.
  const errorLines = stderr.split(/\r?\n/).filter((line) => line.startsWith('ERROR')).join('\n');
  const match = ERROR_PATTERNS.find(([pattern]) => pattern.test(errorLines || stderr));
  if (match) {
    const [, status, code, message] = match;
    return new AppError(status, code, message);
  }
  return new AppError(502, 'YTDLP_FAILED', 'yt-dlp could not process this video. Check the server log.');
}

function baseArgs() {
  const args = [
    '--ignore-config',
    '--no-playlist',
    '--use-extractors', 'youtube',
    '--socket-timeout', '20',
    '--encoding', 'utf-8',
  ];
  if (config.jsRuntime) args.push('--js-runtimes', config.jsRuntime);
  return args;
}

async function runYtdlp(args, options) {
  let result;
  try {
    result = await run(config.ytdlpPath, args, options);
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new AppError(500, 'YTDLP_MISSING', 'yt-dlp is not installed or not on PATH. See the README.');
    }
    if (error.reason === 'timeout') {
      throw new AppError(504, 'TIMEOUT', 'The request took too long and was stopped.');
    }
    throw error;
  }

  if (result.code !== 0) {
    console.error(`yt-dlp exited with code ${result.code}:\n${result.stderr}`);
    throw toAppError(result.stderr);
  }
  return result;
}

export async function fetchVideoInfo(url, { signal } = {}) {
  const { stdout } = await runYtdlp([...baseArgs(), '--dump-json', '--', url], {
    signal,
    timeoutMs: config.infoTimeoutMs,
  });

  let data;
  try {
    data = JSON.parse(stdout);
  } catch {
    throw new AppError(502, 'BAD_METADATA', 'Could not read the video details.');
  }

  const isLive = Boolean(data.is_live) || data.live_status === 'is_upcoming';
  const duration = Number.isFinite(data.duration) ? Math.round(data.duration) : null;

  return {
    id: data.id,
    title: data.title || 'Untitled video',
    uploader: data.uploader || data.channel || null,
    thumbnail: typeof data.thumbnail === 'string' && data.thumbnail.startsWith('https://') ? data.thumbnail : null,
    duration,
    isLive,
    tooLong: duration !== null && duration > config.maxDurationSeconds,
    maxDuration: config.maxDurationSeconds,
  };
}

/** Downloads the best audio stream and converts it to a constant-bitrate MP3 inside jobDir. */
export async function downloadMp3(url, { bitrate, jobDir, signal }) {
  const args = [
    ...baseArgs(),
    '--format', 'bestaudio/best',
    '--extract-audio',
    '--audio-format', 'mp3',
    '--audio-quality', bitrate.toUpperCase(),
    '--embed-metadata',
    '--no-embed-chapters',
    '--no-embed-info-json',
    '--max-filesize', config.maxFilesize,
    '--match-filters', `!is_live & duration <= ${config.maxDurationSeconds}`,
    '--paths', jobDir,
    '--output', 'audio.%(ext)s',
    '--print', 'after_move:%(title)j',
  ];
  if (config.ffmpegPath !== 'ffmpeg') args.push('--ffmpeg-location', config.ffmpegPath);
  args.push('--', url);

  const { stdout } = await runYtdlp(args, { signal, timeoutMs: config.convertTimeoutMs });

  const files = await readdir(jobDir);
  if (!files.includes('audio.mp3')) {
    throw new AppError(422, 'REJECTED', 'No MP3 was produced. The video may be live, too long, or too large.');
  }

  let title = null;
  try {
    title = JSON.parse(stdout.trim().split(/\r?\n/).pop());
  } catch {
    console.warn('Could not read the video title; using the video ID as the filename.');
  }

  return { filePath: path.join(jobDir, 'audio.mp3'), title };
}
