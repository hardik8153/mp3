import { mkdir, mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';

const JOB_PREFIX = 'job-';

export async function createJobDir() {
  await mkdir(config.tempRoot, { recursive: true });
  return mkdtemp(path.join(config.tempRoot, JOB_PREFIX));
}

/** Retries because Windows can hold file locks briefly after a process exits. */
export async function removeJobDir(dir) {
  try {
    await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch (error) {
    console.error(`Could not remove temporary folder ${dir}: ${error.message}`);
  }
}

/** Deletes job folders left behind by a crash or a forced shutdown. */
export async function sweepStaleJobDirs(maxAgeMs) {
  let entries;
  try {
    entries = await readdir(config.tempRoot, { withFileTypes: true });
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(`Temp sweep failed: ${error.message}`);
    return;
  }

  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith(JOB_PREFIX)) continue;
    const dir = path.join(config.tempRoot, entry.name);
    try {
      const { mtimeMs } = await stat(dir);
      if (Date.now() - mtimeMs >= maxAgeMs) await removeJobDir(dir);
    } catch (error) {
      if (error.code !== 'ENOENT') console.error(`Temp sweep failed for ${dir}: ${error.message}`);
    }
  }
}
