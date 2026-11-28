import type { ChildProcess } from 'node:child_process';
import { WORKER } from '../config/ipc.ts';
import type { TerminalSpawner, WorkerLaunch } from '../types/spawner.ts';
import { onPath, spawnDetached, type Report } from './processUtils.ts';
import { envArgv } from './quoting.ts';

export interface LinuxTerminal {
  command: string;
  args(title: string, argv: string[]): string[];
}

const SIZE = `${WORKER.windowColumns}x${WORKER.windowRows}`;

/** Probed in this order. */
export const LINUX_TERMINALS: readonly LinuxTerminal[] = [
  { command: 'gnome-terminal', args: (t, a) => ['--window', `--title=${t}`, `--geometry=${SIZE}`, '--', ...a] },
  { command: 'kitty', args: (t, a) => ['--title', t, ...a] },
  { command: 'alacritty', args: (t, a) => ['--title', t, '-e', ...a] },
  { command: 'xterm', args: (t, a) => ['-T', t, '-geometry', SIZE, '-e', ...a] },
  { command: 'konsole', args: (t, a) => ['-p', `tabtitle=${t}`, '-e', ...a] },
  { command: 'ptyxis', args: (t, a) => ['--new-window', '-T', t, '--', ...a] },
  { command: 'x-terminal-emulator', args: (_t, a) => ['-e', ...a] },
];

function findTerminal(): LinuxTerminal {
  if (!process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) {
    throw new Error('No graphical session found. Re-run with --tmux.');
  }
  const terminal = LINUX_TERMINALS.find((t) => onPath(t.command));
  if (!terminal) throw new Error('No supported terminal emulator found. Re-run with --tmux.');
  return terminal;
}

export function createLinuxSpawner(report: Report): TerminalSpawner {
  const terminal = findTerminal();
  const children: ChildProcess[] = [];
  return {
    name: terminal.command,
    open(launch: WorkerLaunch): void {
      const args = terminal.args(launch.title, envArgv(launch));
      children.push(spawnDetached(terminal.command, args, report));
    },
    // Single-process terminals are our children; client/server ones already exited.
    dispose(): void {
      for (const child of children) if (child.exitCode === null) child.kill('SIGTERM');
    },
  };
}
