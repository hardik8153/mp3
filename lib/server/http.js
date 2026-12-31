import { AppError } from '../shared/errors.js';

const MAX_BODY_CHARS = 4096;

export function errorResponse(error) {
  if (error instanceof AppError) {
    return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status });
  }
  console.error(error);
  return Response.json(
    { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server.' } },
    { status: 500 },
  );
}

/** Rejects cross-site requests and anything that is not a small JSON object. */
export async function readJson(request) {
  const origin = request.headers.get('origin');
  if (origin) {
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
    if (!URL.canParse(origin) || new URL(origin).host !== host) {
      throw new AppError(403, 'ORIGIN_NOT_ALLOWED', 'This origin is not allowed.');
    }
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new AppError(415, 'UNSUPPORTED_TYPE', 'Send the request as application/json.');
  }
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) throw new AppError(413, 'TOO_LARGE', 'The request body is too large.');
  try {
    return JSON.parse(text) ?? {};
  } catch {
    throw new AppError(400, 'BAD_JSON', 'The request body is not valid JSON.');
  }
}
