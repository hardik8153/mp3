import { createReadStream } from 'node:fs';

/**
 * Streams a file as a web ReadableStream. onClose runs once the file handle is closed,
 * whether the transfer finished, failed or was cancelled by the client.
 */
export function fileToWebStream(filePath, { signal, onClose }) {
  const file = createReadStream(filePath, { signal });
  file.on('error', (error) => {
    if (error.name !== 'AbortError') console.error(`Could not send the file: ${error.message}`);
  });
  file.on('close', onClose);
  const chunks = file[Symbol.asyncIterator]();
  let cancelled = false;

  return new ReadableStream({
    async pull(controller) {
      try {
        const { value, done } = await chunks.next();
        if (cancelled) return;
        if (done) controller.close();
        else controller.enqueue(value);
      } catch (error) {
        if (!cancelled) controller.error(error);
      }
    },
    cancel() {
      cancelled = true;
      file.destroy();
    },
  });
}
