async function post(path, body, signal) {
  let response;
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Cannot reach the server. Is it running?');
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const message = data?.error?.message ?? `The server is unavailable (HTTP ${response.status}).`;
    throw new Error(message.replace(/\\+$/, ''));
  }
  return response;
}

export async function getAudioInfo(url, signal) {
  const response = await post('/api/audio-info', { url }, signal);
  return response.json();
}

function filenameFrom(header) {
  const encoded = header?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  return encoded ? decodeURIComponent(encoded) : 'audio.mp3';
}

/**
 * Converts on the server, then receives the file.
 * onProgress is called with a percentage once the transfer starts.
 */
export async function downloadMp3({ url, bitrate, signal, onProgress }) {
  const response = await post('/api/convert-mp3', { url, bitrate }, signal);
  const total = Number(response.headers.get('Content-Length')) || 0;
  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  onProgress(0);

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (total) onProgress(Math.min(100, Math.round((received / total) * 100)));
  }
  if (total && received !== total) throw new Error('The download was interrupted. Please try again.');

  const objectUrl = URL.createObjectURL(new Blob(chunks, { type: 'audio/mpeg' }));
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filenameFrom(response.headers.get('Content-Disposition'));
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  return link.download;
}
