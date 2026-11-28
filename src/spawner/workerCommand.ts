import { WORKER } from '../config/ipc.ts';
import type { WorkerLaunch } from '../types/spawner.ts';
import type { WorkerScript } from './workerScript.ts';

export function buildWorkerLaunch(sectorId: number, socket: string, script: WorkerScript): WorkerLaunch {
  return {
    sectorId,
    title: `Matrix Sector ${sectorId}`,
    argv: [
      process.execPath,
      // Repeated on the command line for terminals that drop the environment.
      WORKER.heapOption,
      ...WORKER.leanOptions,
      ...script.loaderArgs,
      script.path,
      '--socket', socket,
      '--sector', String(sectorId),
    ],
    env: { NODE_OPTIONS: WORKER.heapOption },
  };
}
