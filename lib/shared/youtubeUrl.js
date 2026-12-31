import { AppError } from './errors.js';

const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']);
const SHORT_HOSTS = new Set(['youtu.be', 'www.youtu.be']);
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const MAX_URL_LENGTH = 2048;

function extractVideoId(url) {
  const segments = url.pathname.split('/').filter(Boolean);

  if (SHORT_HOSTS.has(url.hostname)) {
    return segments.length === 1 ? segments[0] : null;
  }
  if (!YOUTUBE_HOSTS.has(url.hostname)) return null;

  if (segments.length === 1 && segments[0] === 'watch') return url.searchParams.get('v');
  if (segments.length === 2 && ['shorts', 'embed', 'live'].includes(segments[0])) return segments[1];
  return null;
}

/**
 * Validates user input and returns a canonical URL rebuilt from the video ID.
 * The raw user string is never passed to any child process.
 */
export function parseYouTubeUrl(input) {
  const invalid = () =>
    new AppError(400, 'INVALID_URL', 'Enter a valid YouTube video link (youtube.com or youtu.be).');

  if (typeof input !== 'string') throw invalid();
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) throw invalid();

  let url;
  try {
    url = new URL(trimmed);
  } catch {
    throw invalid();
  }

  if (!['http:', 'https:'].includes(url.protocol)) throw invalid();
  if (url.username || url.password || url.port) throw invalid();

  const videoId = extractVideoId(url);
  if (!videoId || !VIDEO_ID.test(videoId)) throw invalid();

  return { videoId, url: `https://www.youtube.com/watch?v=${videoId}` };
}
