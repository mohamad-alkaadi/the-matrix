import { socketPath } from '../ipc/socketPath.ts';
import { selectSpawner } from '../spawner/selectSpawner.ts';
import { sweepStaleWorkerDirs } from '../spawner/staleWorkerDirs.ts';
import { buildWorkerLaunch } from '../spawner/workerCommand.ts';
import { prepareWorkerScript, type WorkerScript } from '../spawner/workerScript.ts';
import type { CliOptions } from '../types/spawner.ts';
import { listenForKeys } from './keyboard.ts';
import { trapLifecycle } from './lifecycle.ts';
import { MasterSession } from './masterSession.ts';

function openWindows(
  session: MasterSession,
  sectors: number,
  path: string,
  script: WorkerScript,
): void {
  const { spawner } = session;
  if (!spawner) return;
  if (spawner.hint) session.notify(spawner.hint);
  for (let id = 1; id <= sectors; id++) spawner.open(buildWorkerLaunch(id, path, script));
}

function superviseSession(session: MasterSession, script: WorkerScript): void {
  let restoreKeys = (): void => undefined;
  const quit = trapLifecycle({
    shutdown: () => session.shutdown(),
    dispose: () => {
      restoreKeys();
      session.dispose();
      script.dispose();
    },
  });
  session.onQuit = () => quit();
  restoreKeys = listenForKeys((token) => session.press(token));
  process.stdout.on('resize', () => session.screen.invalidate());
}

/** Starts the IPC server, the command view and one window per sector. */
export async function runMaster(options: CliOptions): Promise<void> {
  const session = new MasterSession(options.sectors, Date.now());
  // Fail on a missing terminal before anything has to be cleaned up.
  session.spawner = selectSpawner(options, (message) => session.notify(message));
  const path = socketPath();
  await session.server.listen(path);
  // Owning the socket proves any leftover worker folder belongs to a dead run.
  sweepStaleWorkerDirs();
  const script = prepareWorkerScript();
  superviseSession(session, script);
  session.start();
  openWindows(session, options.sectors, path, script);
}
