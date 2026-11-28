import type { TerminalSpawner, WorkerLaunch } from '../types/spawner.ts';
import { runSync, type Report } from './processUtils.ts';
import { appleScriptString, shellCommand } from './quoting.ts';

type MacApp = 'Terminal' | 'iTerm';

/** Both scripts print the new window's id so it can be closed later. */
export function openScript(app: MacApp, launch: WorkerLaunch): string {
  if (app === 'iTerm') {
    const command = appleScriptString(shellCommand(launch));
    return `tell application "iTerm"
  set w to (create window with default profile command ${command})
  return id of w
end tell`;
  }
  const command = appleScriptString(`exec ${shellCommand(launch)}`);
  return `tell application "Terminal"
  set t to do script ${command}
  set custom title of t to ${appleScriptString(launch.title)}
  return id of (first window whose tabs contains t)
end tell`;
}

export function closeScript(app: MacApp, windowId: number): string {
  const saving = app === 'Terminal' ? ' saving no' : '';
  return `tell application "${app}" to close (every window whose id is ${windowId})${saving}`;
}

export function createMacSpawner(report: Report): TerminalSpawner {
  const app: MacApp = process.env.TERM_PROGRAM === 'iTerm.app' ? 'iTerm' : 'Terminal';
  const windows: number[] = [];
  return {
    name: app,
    open(launch: WorkerLaunch): void {
      try {
        const id = Number(runSync('osascript', ['-e', openScript(app, launch)]));
        if (Number.isInteger(id)) windows.push(id);
      } catch (error) {
        report(`Sector ${launch.sectorId}: ${String(error)}`);
      }
    },
    dispose(): void {
      for (const id of windows.splice(0)) {
        try {
          runSync('osascript', ['-e', closeScript(app, id)]);
        } catch {
          // The window closed itself when its worker exited.
        }
      }
    },
  };
}
