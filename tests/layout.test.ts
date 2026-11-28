/** Runs the real sector worker against a fake master and reads back its screen. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { PAYPHONE } from '../src/config/extraction.ts';
import { TELL_FRAMES } from '../src/config/tells.ts';
import { encodeFrame, encodeInit } from '../src/ipc/frameCodec.ts';
import { buildRenderConfig } from '../src/renderer/renderConfig.ts';
import { prepareWorkerScript } from '../src/spawner/workerScript.ts';
import { deployed, press } from './helpers.ts';

const ROWS = 24;

/** Replays cursor jumps and printable cells onto a blank grid. */
function replay(output: string, cols: number): string[] {
  const cells = Array.from({ length: ROWS * cols }, () => ' ');
  let at = 0;
  for (const [token, row, col] of output.matchAll(/\x1b\[(\d+);(\d+)H|\x1b\[[?0-9;]*[a-zA-Z]|[^\x1b]/g)) {
    if (row) at = (Number(row) - 1) * cols + Number(col) - 1;
    else if (token.length === 1) cells[at++] = token;
  }
  return Array.from({ length: ROWS }, (_, r) => cells.slice(r * cols, (r + 1) * cols).join(''));
}

async function screen(frame: string, cols: number): Promise<string[]> {
  const folder = mkdtempSync(join(tmpdir(), 'layout-test-'));
  const path = process.platform === 'win32' ? `\\\\.\\pipe\\layout-${process.pid}` : join(folder, 's');
  const server = createServer((socket) => socket.write(encodeInit(buildRenderConfig()) + frame));
  await new Promise<void>((resolve) => server.listen(path, resolve));
  const script = prepareWorkerScript();
  const size = `data:text/javascript,process.stdout.columns=${cols};process.stdout.rows=${ROWS}`;
  const child = spawn(process.execPath,
    ['--import', size, ...script.loaderArgs, script.path, '--socket', path, '--sector', '1']);
  let output = '';
  child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
    output += chunk;
    if (output.includes('BIO')) child.kill();
  });
  await new Promise((resolve) => child.on('close', resolve));
  server.close();
  script.dispose();
  rmSync(folder, { recursive: true, force: true });
  return replay(output, cols);
}

/** A frozen, ringing, busy sector: the longest status bar the game produces. */
function busyFrame(): { frame: string; column: number; row: number } {
  const sim = deployed(1);
  const { state } = sim.context;
  press(sim, 'EXTRACT');
  const sector = state.sectors[0]!;
  Object.assign(sector, { scanFreezeTicks: 9, limbo: true, shockTicks: 9, scrambleTicks: 9, tell: 1 });
  state.smith.active = true;
  state.squad.lockdownTicks = 9;
  const phone = state.squad.payphone!;
  phone.column = 0;
  return { frame: encodeFrame(state, sector), column: 0, row: Math.floor((phone.y * (ROWS - 1)) / 100) };
}

for (const cols of [80, 60, 120]) {
  test(`${cols} columns: the BIO pulse never overlaps the status text`, { timeout: 20_000 }, async () => {
    const { frame, column, row } = busyFrame();
    const lines = await screen(frame, cols);
    const status = lines[ROWS - 1]!;
    const tell = TELL_FRAMES[0]!.text;
    assert.ok(status.endsWith(tell), status);
    assert.equal(status.indexOf('BIO'), cols - tell.length + 1);
    assert.equal(status[cols - tell.length - 1], ' ');
    assert.match(status, /^ S(ECTOR )?1 /);
    const stride = Math.floor(cols / 40);
    const x = Math.floor((cols - stride * 40) / 2) + column * stride;
    assert.equal(lines[row]![x], PAYPHONE.glyph);
  });
}

test('the payphone marker is a single ASCII cell', () => {
  assert.match(PAYPHONE.glyph, /^[\x21-\x7e]$/);
});
