import { runMaster } from './engine/runMaster.ts';
import { parseCliArgs, USAGE } from './spawner/cliArgs.ts';

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function main(argv: string[]): Promise<void> {
  if (argv.includes('--help') || argv.includes('-h')) {
    process.stdout.write(`${USAGE}\n`);
    return;
  }
  try {
    await runMaster(parseCliArgs(argv));
  } catch (error) {
    process.stderr.write(`${messageOf(error)}\n${USAGE}\n`);
    process.exit(1);
  }
}

await main(process.argv.slice(2));
