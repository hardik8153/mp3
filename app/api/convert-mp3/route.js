import { stat } from 'node:fs/promises';
import { BITRATES, config } from '@/lib/server/config.js';
import { fileToWebStream } from '@/lib/server/fileStream.js';
import { errorResponse, readJson } from '@/lib/server/http.js';
import { acquireSlot, enforceRateLimit } from '@/lib/server/limits.js';
import { createJobDir, removeJobDir, sweepStaleJobDirs } from '@/lib/server/tempDir.js';
import { downloadMp3 } from '@/lib/server/ytdlp.js';
import { AppError } from '@/lib/shared/errors.js';
import { safeFilename } from '@/lib/shared/filename.js';
import { parseYouTubeUrl } from '@/lib/shared/youtubeUrl.js';

function contentDisposition(name) {
  const ascii = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

export async function POST(request) {
  let jobDir;
  let release;
  try {
    enforceRateLimit(request, 'convert', config.rateLimitConvert);
    const body = await readJson(request);
    const { url, videoId } = parseYouTubeUrl(body.url);
    const bitrate = body.bitrate ?? '192k';
    if (!BITRATES.includes(bitrate)) {
      throw new AppError(400, 'INVALID_BITRATE', `Bitrate must be one of: ${BITRATES.join(', ')}.`);
    }

    release = acquireSlot();
    await sweepStaleJobDirs(config.convertTimeoutMs + 60 * 60 * 1000);
    jobDir = await createJobDir();

    const { filePath, title } = await downloadMp3(url, { bitrate, jobDir, signal: request.signal });
    const { size } = await stat(filePath);

    // The temporary folder is removed once the file is sent or the client leaves.
    const dir = jobDir;
    const stream = fileToWebStream(filePath, { signal: request.signal, onClose: () => removeJobDir(dir) });
    jobDir = undefined;

    return new Response(stream, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(size),
        'Content-Disposition': contentDisposition(`${safeFilename(title, videoId)} (${bitrate}).mp3`),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    return errorResponse(error);
  } finally {
    release?.();
    if (jobDir) await removeJobDir(jobDir);
  }
}
