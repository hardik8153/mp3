import { spawn, spawnSync } from 'node:child_process';

const MAX_STDOUT_BYTES = 20 * 1024 * 1024;
const MAX_STDERR_CHARS = 16 * 1024;
// Next.js can load this module once per route, so shared state lives on globalThis.
const activeChildren = (globalThis.ytMp3Children ??= new Set());

/** Kills a process together with its children (yt-dlp starts ffmpeg and a JS runtime). */
function killTree(child) {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return;
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    } else {
      process.kill(-child.pid, 'SIGKILL');
    }
  } catch {
    child.kill('SIGKILL');
  }
}

if (!globalThis.ytMp3ExitHook) {
  globalThis.ytMp3ExitHook = true;
  process.on('exit', () => activeChildren.forEach(killTree));
}

/**
 * Runs a program with an argument array and no shell.
 * Resolves with { code, stdout, stderr }; rejects on spawn failure, timeout or abort.
 */
export function run(command, args, { timeoutMs, signal } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(Object.assign(new Error('Aborted'), { reason: 'abort' }));
      return;
    }

    const child = spawn(command, args, {
      shell: false,
      windowsHide: true,
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' },
    });
    activeChildren.add(child);

    const stdout = [];
    let stdoutBytes = 0;
    let stderr = '';
    let stopReason = null;
    let spawnError = null;

    const stop = (reason) => {
      stopReason ??= reason;
      killTree(child);
    };
    const onAbort = () => stop('abort');
    const timer = timeoutMs ? setTimeout(() => stop('timeout'), timeoutMs) : null;
    signal?.addEventListener('abort', onAbort, { once: true });

    child.stdout.on('data', (chunk) => {
      stdoutBytes += chunk.length;
      if (stdoutBytes > MAX_STDOUT_BYTES) stop('output-limit');
      else stdout.push(chunk);
    });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk) => {
      stderr = (stderr + chunk).slice(-MAX_STDERR_CHARS);
    });
    child.on('error', (error) => {
      spawnError = error;
    });

    // "close" fires after the process has ended and its pipes are drained.
    child.on('close', (code) => {
      activeChildren.delete(child);
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);

      if (spawnError) reject(spawnError);
      else if (stopReason) reject(Object.assign(new Error(`Process stopped: ${stopReason}`), { reason: stopReason }));
      else resolve({ code, stdout: Buffer.concat(stdout).toString('utf8'), stderr });
    });
  });
}
