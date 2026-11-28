import { spawnSync } from 'node:child_process';
import type { TerminalSpawner, WorkerLaunch } from '../types/spawner.ts';
import { spawnDetached, type Report } from './processUtils.ts';
import { powershellQuote } from './quoting.ts';

/** Base64 UTF-16LE sidesteps every layer of Windows quoting, including wt's ";". */
export function encodedWorkerCommand(launch: WorkerLaunch): string {
  const env = Object.entries(launch.env)
    .map(([key, value]) => `$env:${key}=${powershellQuote(value)}`);
  const invoke = `& ${launch.argv.map(powershellQuote).join(' ')}`;
  return Buffer.from([...env, invoke].join('; '), 'utf16le').toString('base64');
}

/** No -NoExit: the window must close when its worker does. */
function powershellArgs(launch: WorkerLaunch): string[] {
  return ['-NoProfile', '-EncodedCommand', encodedWorkerCommand(launch)];
}

function openInWindowsTerminal(launch: WorkerLaunch, report: Report): void {
  const args = ['-w', '-1', 'new-tab', '--title', launch.title, 'powershell.exe'];
  spawnDetached('wt.exe', [...args, ...powershellArgs(launch)], report);
}

function openInPowershell(launch: WorkerLaunch, report: Report): void {
  const list = powershellArgs(launch).map(powershellQuote).join(',');
  const command = `Start-Process powershell.exe -ArgumentList ${list}`;
  spawnDetached('powershell.exe', ['-NoProfile', '-Command', command], report);
}

export function createWindowsSpawner(report: Report): TerminalSpawner {
  const hasWindowsTerminal = spawnSync('where.exe', ['wt.exe']).status === 0;
  const open = hasWindowsTerminal ? openInWindowsTerminal : openInPowershell;
  return {
    name: hasWindowsTerminal ? 'Windows Terminal' : 'PowerShell',
    open: (launch) => open(launch, report),
    // Windows close on worker exit; the IPC server kills stragglers by pid.
    dispose: () => undefined,
  };
}
