import { chmodSync, unlinkSync } from 'node:fs';
import { createConnection, type Server } from 'node:net';

function tryListen(server: Server, path: string): Promise<void> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(path, () => {
      server.off('error', reject);
      resolve();
    });
  });
}

function isInUse(path: string): Promise<boolean> {
  return new Promise((resolve) => {
    const probe = createConnection(path);
    probe.once('connect', () => {
      probe.destroy();
      resolve(true);
    });
    probe.once('error', () => resolve(false));
  });
}

function isAddressInUse(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'EADDRINUSE';
}

/** Listens on the path, reclaiming a stale socket file but never a live one. */
export async function listenExclusive(server: Server, path: string): Promise<void> {
  try {
    await tryListen(server, path);
  } catch (error) {
    if (!isAddressInUse(error)) throw error;
    if (await isInUse(path)) throw new Error(`Another simulation is already running on ${path}`);
    unlinkSync(path);
    await tryListen(server, path);
  }
  if (process.platform !== 'win32') chmodSync(path, 0o600);
}
