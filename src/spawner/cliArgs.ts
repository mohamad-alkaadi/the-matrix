import { MAX_SECTORS, MIN_SECTORS } from '../config/simulation.ts';
import type { CliOptions } from '../types/spawner.ts';

export const USAGE = `Usage: npx tsx src/index.ts --sectors <${MIN_SECTORS}-${MAX_SECTORS}> [--tmux]`;

function parseSectors(raw: string | undefined): number {
  const value = raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : Number.NaN;
  if (value >= MIN_SECTORS && value <= MAX_SECTORS) return value;
  throw new Error(`--sectors must be a whole number from ${MIN_SECTORS} to ${MAX_SECTORS}.`);
}

/** Throws with a user facing message on any invalid argument. */
export function parseCliArgs(argv: readonly string[]): CliOptions {
  let sectors: number | undefined;
  let tmux = false;
  for (let i = 0; i < argv.length; i++) {
    const [flag, inline] = (argv[i] ?? '').split(/=(.*)/s);
    if (flag === '--tmux' && inline === undefined) tmux = true;
    else if (flag === '--sectors') sectors = parseSectors(inline ?? argv[++i]);
    else throw new Error(`Unknown argument: ${argv[i]}`);
  }
  if (sectors === undefined) throw new Error('Missing required --sectors.');
  return { sectors, tmux };
}
