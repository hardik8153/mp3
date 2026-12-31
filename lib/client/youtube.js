import { parseYouTubeUrl } from '../shared/youtubeUrl.js';

/** Quick browser-side check. The server validates again with the same function. */
export function isYouTubeUrl(value) {
  try {
    parseYouTubeUrl(value);
    return true;
  } catch {
    return false;
  }
}

export function formatDuration(totalSeconds) {
  if (totalSeconds === null || totalSeconds === undefined) return 'Unknown length';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
}
