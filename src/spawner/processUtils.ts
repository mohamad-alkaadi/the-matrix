import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { accessSync, constants } from 'node:fs';
import { delimiter, join } from 'node:path';

export type Report = (message: string) => void;

function isExecutable(path: string): boolean {
  try {
    accessSync(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export function onPath(name: string): boolean {
  const folders = (process.env.PATH ?? '').split(delimiter);
  return folders.some((folder) => folder !== '' && isExecutable(join(folder, name)));
}

/** Starts a terminal without tying its lifetime to our stdio. */
export function spawnDetached(command: string, args: string[], report: Report): ChildProcess {
  const child = spawn(command, args, { detached: true, stdio: 'ignore' });
  child.on('error', (error) => report(`${command} failed: ${error.message}`));
  child.on('exit', (code) => {
    if (code) report(`${command} exited with code ${code}`);
  });
  child.unref();
  return child;
}

/** Runs a short command and returns trimmed stdout, or throws with its stderr. */
export function runSync(command: string, args: string[]): string {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 10_000 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed: ${result.stderr.trim()}`);
  return result.stdout.trim();
}
