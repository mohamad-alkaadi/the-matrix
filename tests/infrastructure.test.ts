import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { encodeFrame, parseWorkerMessage } from '../src/ipc/frameCodec.ts';
import { createLineSplitter } from '../src/ipc/lineSplitter.ts';
import { parseCliArgs } from '../src/spawner/cliArgs.ts';
import { shellCommand } from '../src/spawner/quoting.ts';
import { sweepStaleWorkerDirs } from '../src/spawner/staleWorkerDirs.ts';
import { encodedWorkerCommand } from '../src/spawner/windows.ts';
import { buildWorkerLaunch } from '../src/spawner/workerCommand.ts';
import { prepareWorkerScript } from '../src/spawner/workerScript.ts';
import { SECTOR_WIDTH } from '../src/config/simulation.ts';
import { deployed } from './helpers.ts';

test('CLI accepts 1 to 10 sectors and --tmux', () => {
  assert.deepEqual(parseCliArgs(['--sectors', '1']), { sectors: 1, tmux: false });
  assert.deepEqual(parseCliArgs(['--sectors=10', '--tmux']), { sectors: 10, tmux: true });
});

test('CLI rejects bad input', () => {
  const bad = [[], ['--sectors'], ['--sectors', '0'], ['--sectors', '11'],
    ['--sectors', '2.5'], ['--sectors', '1e1'], ['--sectors', '2', '--nope']];
  for (const argv of bad) assert.throws(() => parseCliArgs(argv), `${argv.join(' ')}`);
});

test('frames carry a 5 value header and 6 values per entity', () => {
  const { context } = deployed(1);
  const line = encodeFrame(context.state, context.state.sectors[0]!);
  assert.match(line, /^F\d+(,\d+)+\n$/);
  assert.equal(line.slice(1).split(',').length, 5 + SECTOR_WIDTH * 6);
});

test('malformed worker messages are ignored', () => {
  for (const line of ['', 'H 1', 'H x 5', 'H 1 1', 'Z']) assert.equal(parseWorkerMessage(line), null);
});

test('line splitter reassembles chunks and drops oversize lines', () => {
  const lines: string[] = [];
  const feed = createLineSplitter((line) => lines.push(line), 5);
  for (const chunk of ['ab', 'c\nd\n', 'toolongline\n', 'ok\n']) feed(chunk);
  assert.deepEqual(lines, ['abc', 'd', 'ok']);
});

test('every launcher caps the worker heap', () => {
  const script = prepareWorkerScript();
  const launch = buildWorkerLaunch(3, '/tmp/x.sock', script);
  script.dispose();
  assert.equal(launch.env.NODE_OPTIONS, '--max-old-space-size=48');
  assert.match(shellCommand(launch), /'NODE_OPTIONS=--max-old-space-size=48'/);
  const command = Buffer.from(encodedWorkerCommand(launch), 'base64').toString('utf16le');
  assert.match(command, /^\$env:NODE_OPTIONS='--max-old-space-size=48'; & /);
});

test('startup sweep removes only stale worker folders', () => {
  const root = mkdtempSync(join(tmpdir(), 'sweep-test-'));
  const make = (name: string, file?: string): string => {
    mkdirSync(join(root, name));
    if (file) writeFileSync(join(root, name, file), '');
    return name;
  };
  make('matrix-sim-Ab12Cd', 'sectorRainWorker.mjs');
  make('matrix-sim-Zz99zz');
  const kept = [make('matrix-sim-Keep01', 'notes.txt'), make('matrix-sim-notes'), make('other-Ab12Cd')];
  writeFileSync(join(root, 'matrix-sim-File01'), '');
  symlinkSync(join(root, kept[0]!), join(root, 'matrix-sim-Link01'));
  assert.equal(sweepStaleWorkerDirs(root), 2);
  assert.deepEqual(readdirSync(root).sort(), [...kept, 'matrix-sim-File01', 'matrix-sim-Link01'].sort());
  rmSync(root, { recursive: true, force: true });
});
