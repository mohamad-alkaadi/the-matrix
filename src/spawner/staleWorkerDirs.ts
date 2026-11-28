import { lstatSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { join } from 'node:path';

export const WORKER_DIR_PREFIX = 'matrix-sim-';
export const WORKER_FILE = 'sectorRainWorker.mjs';
/** The prefix plus the six characters mkdtemp appends. */
const DIR_NAME = new RegExp(`^${WORKER_DIR_PREFIX}[A-Za-z0-9]{6}$`);

/** A real directory of ours holding nothing but the worker script. */
function isStale(path: string): boolean {
  const info = lstatSync(path);
  const { uid } = userInfo();
  if (!info.isDirectory() || (uid >= 0 && info.uid !== uid)) return false;
  return readdirSync(path).every((name) => name === WORKER_FILE);
}

function removeIfStale(path: string): boolean {
  try {
    if (!isStale(path)) return false;
    rmSync(path, { recursive: true, force: true });
    return true;
  } catch {
    // Vanished or unreadable: not worth blocking startup.
    return false;
  }
}

/**
 * Deletes worker folders a killed master left behind. Call only after the IPC
 * socket is ours, which proves no other simulation is using one.
 */
export function sweepStaleWorkerDirs(root: string = tmpdir()): number {
  let removed = 0;
  for (const name of readdirSync(root)) {
    if (DIR_NAME.test(name) && removeIfStale(join(root, name))) removed++;
  }
  return removed;
}
