import assert from 'node:assert/strict';
import { test } from 'node:test';
import { safeFilename } from '../lib/shared/filename.js';
import { parseYouTubeUrl } from '../lib/shared/youtubeUrl.js';

test('accepts supported YouTube link formats', () => {
  const links = [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtube.com/watch?v=dQw4w9WgXcQ&list=abc&t=10',
    'https://m.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://music.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?si=xyz',
    'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    'https://www.youtube.com/live/dQw4w9WgXcQ',
  ];
  for (const link of links) {
    assert.equal(parseYouTubeUrl(link).url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', link);
  }
});

test('rejects look-alike, malformed and hostile input', () => {
  const inputs = [
    undefined,
    42,
    '',
    'dQw4w9WgXcQ',
    'https://evil.com/watch?v=dQw4w9WgXcQ',
    'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ',
    'https://youtube.com@evil.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com:8080/watch?v=dQw4w9WgXcQ',
    'file:///etc/passwd',
    'https://www.youtube.com/playlist?list=PL123',
    'https://www.youtube.com/watch?v=short',
    'https://youtu.be/dQw4w9WgXcQ;rm%20-rf',
    '--exec=calc.exe',
  ];
  for (const input of inputs) {
    assert.throws(() => parseYouTubeUrl(input), { code: 'INVALID_URL' }, String(input));
  }
});

test('produces safe filenames', () => {
  assert.equal(safeFilename('AC/DC: "Live"?'), 'AC DC Live');
  assert.equal(safeFilename('..\\..\\secret'), 'secret');
  assert.equal(safeFilename('CON'), '_CON');
  assert.equal(safeFilename('...', 'fallback'), 'fallback');
  assert.ok(safeFilename('😀'.repeat(300)).isWellFormed());
});
