import { AppError } from '../shared/errors.js';
import { config } from './config.js';

const WINDOW_MS = 15 * 60 * 1000;
const state = (globalThis.ytMp3Limits ??= { hits: new Map(), activeJobs: 0 });

/** Without a trusted proxy, forwarded headers can be faked, so everyone shares one bucket. */
function clientKey(request) {
  if (!config.trustProxyHops) return 'local';
  const chain = (request.headers.get('x-forwarded-for') ?? '').split(',').map((ip) => ip.trim()).filter(Boolean);
  return chain.at(-config.trustProxyHops) ?? 'unknown';
}

export function enforceRateLimit(request, name, limit) {
  const now = Date.now();
  if (state.hits.size > 5000) {
    for (const [key, entry] of state.hits) if (entry.resetAt <= now) state.hits.delete(key);
  }

  const key = `${name}:${clientKey(request)}`;
  let entry = state.hits.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + WINDOW_MS };
    state.hits.set(key, entry);
  }
  entry.count += 1;
  if (entry.count > limit) {
    throw new AppError(429, 'RATE_LIMITED', 'Too many requests. Wait a few minutes and try again.');
  }
}

/** Reserves one of the limited process slots. Returns a release function. */
export function acquireSlot() {
  if (state.activeJobs >= config.maxConcurrentJobs) {
    throw new AppError(503, 'BUSY', 'The server is busy with other downloads. Try again shortly.');
  }
  state.activeJobs += 1;
  let released = false;
  return () => {
    if (!released) {
      released = true;
      state.activeJobs -= 1;
    }
  };
}
