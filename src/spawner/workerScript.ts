import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import * as nodeModule from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORKER_DIR_PREFIX, WORKER_FILE } from './staleWorkerDirs.ts';

export interface WorkerScript {
  path: string;
  /** Extra node flags needed to run the script. */
  loaderArgs: string[];
  dispose(): void;
}

const SOURCE = fileURLToPath(new URL('../renderer/sectorRainWorker.ts', import.meta.url));

/** Older Node cannot pre-strip types, so it runs the source directly. */
function sourceScript(): WorkerScript {
  const loaderArgs = process.features.typescript
    ? ['--disable-warning=ExperimentalWarning']
    : ['--import', import.meta.resolve('tsx')];
  return { path: SOURCE, loaderArgs, dispose: () => undefined };
}

/** The strip API is flagged experimental; its warning would scar the command view. */
function stripQuietly(strip: (code: string) => string, code: string): string {
  const original = process.emitWarning;
  process.emitWarning = () => undefined;
  try {
    return strip(code);
  } finally {
    process.emitWarning = original;
  }
}

/**
 * Workers run pre-stripped JavaScript: loading a TypeScript stripper inside
 * each of them costs about 18 MB per window.
 */
export function prepareWorkerScript(): WorkerScript {
  const strip = nodeModule.stripTypeScriptTypes;
  if (typeof strip !== 'function') return sourceScript();
  const folder = mkdtempSync(join(tmpdir(), WORKER_DIR_PREFIX));
  const path = join(folder, WORKER_FILE);
  writeFileSync(path, stripQuietly(strip, readFileSync(SOURCE, 'utf8')));
  return { path, loaderArgs: [], dispose: () => rmSync(folder, { recursive: true, force: true }) };
}
