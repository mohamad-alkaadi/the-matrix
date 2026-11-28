import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AGENTS } from '../src/config/agents.ts';
import { PURSUIT } from '../src/config/pursuit.ts';
import { SECTOR_WIDTH, seconds } from '../src/config/simulation.ts';
import { STATUS } from '../src/config/status.ts';
import type { Simulation } from '../src/engine/createSimulation.ts';
import { countAgents } from '../src/entities/sectorQueries.ts';
import { encodeFrame } from '../src/ipc/frameCodec.ts';
import { deployed, press, run } from './helpers.ts';

/** Columns where a sector window currently shows a high-alert runner. */
function runnerColumns(sim: Simulation, sectorId: number): number[] {
  const { state } = sim.context;
  const values = encodeFrame(state, state.sectors[sectorId - 1]!).slice(1).split(',').map(Number);
  const columns: number[] = [];
  for (let x = 0; x < SECTOR_WIDTH; x++) {
    if (values[5 + x * 6 + 4] === PURSUIT.renderCode) columns.push(values[5 + x * 6 + 1]!);
  }
  return columns;
}

/** Every column a runner is seen on in each window over the next few seconds. */
function watch(sim: Simulation, from: number, to: number): [number[], number[]] {
  const seen: [number[], number[]] = [[], []];
  for (let tick = 0; tick < seconds(5); tick++) {
    sim.context.state.squad.trace = 0;
    run(sim, 1);
    seen[0].push(...runnerColumns(sim, from));
    seen[1].push(...runnerColumns(sim, to));
  }
  return seen;
}

function jump(from: number, to: number, trace: number): Simulation {
  const sim = deployed(3);
  const { state } = sim.context;
  if (from !== 1) press(sim, 'DIGIT', from);
  state.squad.transitTicks = 0;
  state.squad.trace = trace;
  press(sim, 'DIGIT', to);
  return sim;
}

for (const [from, to] of [[1, 2], [3, 2]] as const) {
  test(`pursuers cross from sector ${from} to ${to} over the shared edge`, () => {
    const sim = jump(from, to, AGENTS.huntTrace);
    const [left, arrived] = watch(sim, from, to);
    const exit = to > from ? SECTOR_WIDTH - 1 : 0;
    const entry = SECTOR_WIDTH - 1 - exit;
    const near = (columns: number[], edge: number): boolean =>
      columns.some((c) => Math.abs(c - edge) <= 2);
    assert.ok(near(left, exit), `exit ${left}`);
    assert.ok(near(arrived, entry), `entry ${arrived}`);
    assert.ok(sim.context.state.pursuit.runners.every((r) => r.stage === 'idle'));
    assert.ok(sim.context.state.sectors.every((s) => s.entities.every((e) => !e.alert)));
  });
}

test('an unnoticed squad is not chased', () => {
  const sim = jump(1, 2, 0);
  assert.ok(sim.context.state.pursuit.runners.every((r) => r.stage === 'idle'));
});

test('the Smith cascade moves clones between windows', () => {
  const sim = deployed(2);
  const { context } = sim;
  context.bus.emit('stabilityThreshold', { stability: 20, threshold: 20, falling: true });
  let crossed = false;
  for (let tick = 0; tick < seconds(4); tick++) {
    run(sim, 1);
    crossed ||= context.state.pursuit.runners.some((r) => r.stage === 'enter' && r.smith);
  }
  assert.ok(crossed);
});

test('a runner destroyed on the way frees its slot', () => {
  const sim = jump(1, 2, AGENTS.huntTrace);
  const sector = sim.context.state.sectors[0]!;
  assert.ok(countAgents(sector, false) > 0);
  for (const e of sector.entities) if (e.alert) Object.assign(e, { alert: false, status: STATUS.human });
  run(sim, 1);
  assert.ok(sim.context.state.pursuit.runners.every((r) => r.stage === 'idle'));
});
