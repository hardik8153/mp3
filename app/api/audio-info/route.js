import { config } from '@/lib/server/config.js';
import { errorResponse, readJson } from '@/lib/server/http.js';
import { acquireSlot, enforceRateLimit } from '@/lib/server/limits.js';
import { fetchVideoInfo } from '@/lib/server/ytdlp.js';
import { parseYouTubeUrl } from '@/lib/shared/youtubeUrl.js';

export async function POST(request) {
  try {
    enforceRateLimit(request, 'info', config.rateLimitInfo);
    const body = await readJson(request);
    const { url } = parseYouTubeUrl(body.url);
    const release = acquireSlot();
    try {
      return Response.json(await fetchVideoInfo(url, { signal: request.signal }));
    } finally {
      release();
    }
  } catch (error) {
    return errorResponse(error);
  }
}
