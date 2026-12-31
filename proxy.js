import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';

const MAX_FAILURES = 20;
const WINDOW_MS = 15 * 60 * 1000;
let failures = { count: 0, resetAt: 0 };

const digest = (value) => createHash('sha256').update(value).digest();

/** Hosts accepted without a password. Blocks DNS rebinding against a local server. */
function isPrivateHost(host) {
  const name = host.replace(/:\d+$/, '').toLowerCase();
  const extra = (process.env.ALLOWED_HOSTS ?? '').split(',').map((h) => h.trim().toLowerCase());
  return ['localhost', '127.0.0.1', '[::1]'].includes(name) || name.endsWith('.ts.net') || extra.includes(name);
}

export function proxy(request) {
  const password = process.env.APP_PASSWORD;

  if (!password) {
    if (process.env.REQUIRE_PASSWORD === '1') {
      return new NextResponse('Set the APP_PASSWORD environment variable.', { status: 503 });
    }
    if (!isPrivateHost(request.headers.get('host') ?? '')) {
      return new NextResponse('Host not allowed. Set APP_PASSWORD or ALLOWED_HOSTS.', { status: 403 });
    }
    return NextResponse.next();
  }

  const [scheme, encoded = ''] = (request.headers.get('authorization') ?? '').split(' ');
  const decoded = Buffer.from(encoded, 'base64').toString('utf8');
  const supplied = decoded.slice(decoded.indexOf(':') + 1);

  if (failures.resetAt <= Date.now()) failures = { count: 0, resetAt: Date.now() + WINDOW_MS };
  if (scheme === 'Basic' && timingSafeEqual(digest(supplied), digest(password))) return NextResponse.next();

  // Only wrong passwords count; a correct one always works.
  if (scheme === 'Basic') failures.count += 1;
  if (failures.count > MAX_FAILURES) return new NextResponse('Too many failed attempts.', { status: 429 });
  return new NextResponse('Password required.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="yt-mp3", charset="UTF-8"' },
  });
}
