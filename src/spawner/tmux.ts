import type { TerminalSpawner, WorkerLaunch } from '../types/spawner.ts';
import { onPath, runSync, type Report } from './processUtils.ts';
import { shellCommand } from './quoting.ts';

interface TmuxTarget {
  session: string;
  /** True when the master already runs inside tmux. */
  nested: boolean;
  windowId: string;
}

function createWindow(target: TmuxTarget, command: string): string {
  const base = target.nested
    ? ['new-window', '-d', '-n', 'matrix-sectors']
    : ['new-session', '-d', '-s', target.session, '-x', '240', '-y', '70'];
  return runSync('tmux', [...base, '-P', '-F', '#{window_id}', command]);
}

function openPane(target: TmuxTarget, launch: WorkerLaunch): void {
  const command = shellCommand(launch);
  if (target.windowId === '') {
    target.windowId = createWindow(target, command);
    return;
  }
  runSync('tmux', ['split-window', '-d', '-t', target.windowId, command]);
  // Re-tiling after every split keeps room for the next one.
  runSync('tmux', ['select-layout', '-t', target.windowId, 'tiled']);
}

function closeAll(target: TmuxTarget): void {
  if (target.windowId === '') return;
  const args = target.nested
    ? ['kill-window', '-t', target.windowId]
    : ['kill-session', '-t', target.session];
  try {
    runSync('tmux', args);
  } catch {
    // Every pane already exited, taking the window with it.
  }
  target.windowId = '';
}

export function createTmuxSpawner(report: Report): TerminalSpawner {
  if (!onPath('tmux')) throw new Error('--tmux was requested but tmux is not installed.');
  const session = `matrix-sim-${process.pid}`;
  const target: TmuxTarget = { session, nested: Boolean(process.env.TMUX), windowId: '' };
  return {
    name: 'tmux',
    hint: target.nested
      ? 'Sectors are in the tmux window "matrix-sectors".'
      : `View sectors from another terminal: tmux attach -t ${session}`,
    open(launch: WorkerLaunch): void {
      try {
        openPane(target, launch);
      } catch (error) {
        report(`Sector ${launch.sectorId}: ${String(error)}`);
      }
    },
    dispose: () => closeAll(target),
  };
}
