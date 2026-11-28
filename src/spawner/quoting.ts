import type { WorkerLaunch } from '../types/spawner.ts';

export function posixQuote(value: string): string {
  return `'${value.replaceAll("'", `'\\''`)}'`;
}

export function powershellQuote(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

export function appleScriptString(value: string): string {
  return `"${value.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;
}

/** argv prefixed by `env`, since terminal servers do not inherit our environment. */
export function envArgv(launch: WorkerLaunch): string[] {
  const assignments = Object.entries(launch.env).map(([key, value]) => `${key}=${value}`);
  return ['env', ...assignments, ...launch.argv];
}

export function shellCommand(launch: WorkerLaunch): string {
  return envArgv(launch).map(posixQuote).join(' ');
}
