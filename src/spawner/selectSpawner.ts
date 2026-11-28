import type { CliOptions, TerminalSpawner } from '../types/spawner.ts';
import { createLinuxSpawner } from './linux.ts';
import { createMacSpawner } from './macos.ts';
import type { Report } from './processUtils.ts';
import { createTmuxSpawner } from './tmux.ts';
import { createWindowsSpawner } from './windows.ts';

export function selectSpawner(
  options: CliOptions,
  report: Report,
  platform: NodeJS.Platform = process.platform,
): TerminalSpawner {
  if (options.tmux) {
    if (platform === 'win32') throw new Error('--tmux is only available on Linux and macOS.');
    return createTmuxSpawner(report);
  }
  if (platform === 'win32') return createWindowsSpawner(report);
  if (platform === 'darwin') return createMacSpawner(report);
  return createLinuxSpawner(report);
}
