import { config } from './config.js';
import { run } from './process.js';

async function isAvailable(command, flag) {
  try {
    const { code } = await run(command, [flag], { timeoutMs: 15_000 });
    return code === 0;
  } catch {
    return false;
  }
}

export async function checkTools() {
  const [ytdlp, ffmpeg, ffprobe] = await Promise.all([
    isAvailable(config.ytdlpPath, '--version'),
    isAvailable(config.ffmpegPath, '-version'),
    isAvailable(config.ffprobePath, '-version'),
  ]);
  return { ytdlp, ffmpeg, ffprobe };
}
