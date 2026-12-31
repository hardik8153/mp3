const RESERVED_WINDOWS_NAMES = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i;

/** Turns a video title into a filename that is safe on Windows, macOS and Linux. */
export function safeFilename(title, fallback = 'audio') {
  const cleaned = String(title ?? '')
    .normalize('NFC')
    .toWellFormed()
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Slice by code point so an emoji is never cut in half.
  const shortened = [...cleaned].slice(0, 120).join('').replace(/^[. ]+|[. ]+$/g, '');
  if (!shortened) return fallback;
  return RESERVED_WINDOWS_NAMES.test(shortened) ? `_${shortened}` : shortened;
}
