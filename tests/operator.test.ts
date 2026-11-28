import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PAYPHONE } from '../src/config/extraction.ts';
import { BANDWIDTH, HARDLINE, SCRAMBLE } from '../src/config/operator.ts';
import { TICK_RATE, seconds } from '../src/config/simulation.ts';
import { STATUS } from '../src/config/status.ts';
import { swapColumns } from '../src/entities/sectorOps.ts';
import { leaderEntity } from '../src/entities/squadQueries.ts';
import type { Simulation } from '../src/engine/createSimulation.ts';
import { parseCommandToken } from '../src/ipc/commandToken.ts';
import { KEYMAP } from '../src/config/controls.ts';
import { deployed, press, run } from './helpers.ts';

function cast(sim: Simulation, action: 'SCRAMBLE' | 'HARDLINE', sector: number): void {
  press(sim, action);
  press(sim, 'DIGIT', sector);
}

test('B and H are bound to the abilities', () => {
  assert.equal(parseCommandToken(KEYMAP['b']!)?.action, 'SCRAMBLE');
  assert.equal(parseCommandToken(KEYMAP['H']!)?.action, 'HARDLINE');
});

test('bandwidth regenerates up to its maximum', () => {
  const sim = deployed(1);
  const { operator } = sim.context.state;
  operator.bandwidth = 0;
  run(sim, TICK_RATE * 5);
  assert.ok(Math.abs(operator.bandwidth - BANDWIDTH.regenPerSecond * 5) < 1e-6);
  run(sim, TICK_RATE * 100);
  assert.equal(operator.bandwidth, BANDWIDTH.max);
});

test('scramble charges 40 and targets a sector without routing the squad', () => {
  const sim = deployed(3);
  const { state } = sim.context;
  cast(sim, 'SCRAMBLE', 3);
  assert.equal(state.operator.bandwidth, BANDWIDTH.max - 40);
  assert.equal(state.sectors[2]!.scrambleTicks, seconds(SCRAMBLE.seconds));
  assert.equal(state.squad.sectorId, 1);
  run(sim, seconds(SCRAMBLE.seconds));
  assert.equal(state.sectors[2]!.scrambleTicks, 0);
});

test('scrambled Agents never attack an adjacent leader', () => {
  const sim = deployed(1);
  const { state, bus } = sim.context;
  const sector = state.sectors[0]!;
  const leader = leaderEntity(state)!;
  const agent = sector.entities.find((e) => e.status === STATUS.agent)!;
  swapColumns(sim.context, sector, agent, leader.column > 0 ? leader.column - 1 : 1);
  state.squad.trace = 90;
  let attacks = 0;
  bus.on('agentCollision', () => attacks++);
  cast(sim, 'SCRAMBLE', 1);
  run(sim, seconds(SCRAMBLE.seconds) - 1);
  assert.equal(attacks, 0);
});

test('hardline rings nearby, adds 5s to both timers and charges 60', () => {
  const sim = deployed(1);
  const { state } = sim.context;
  state.squad.lockdownTicks = 100;
  cast(sim, 'HARDLINE', 1);
  const phone = state.squad.payphone!;
  const away = Math.abs(phone.column - leaderEntity(state)!.column);
  assert.ok(away >= HARDLINE.minDistance && away <= HARDLINE.maxDistance);
  assert.equal(phone.ticks, seconds(PAYPHONE.ringSeconds + HARDLINE.bonusSeconds));
  assert.equal(state.squad.lockdownTicks, 100 + seconds(HARDLINE.bonusSeconds));
  assert.equal(state.operator.bandwidth, BANDWIDTH.max - 60);
});

test('a refused ability costs nothing', () => {
  const sim = deployed(2);
  const { state } = sim.context;
  cast(sim, 'HARDLINE', 2);
  cast(sim, 'SCRAMBLE', 9);
  assert.equal(state.operator.bandwidth, BANDWIDTH.max);
  state.operator.bandwidth = 39;
  press(sim, 'SCRAMBLE');
  assert.equal(state.operator.armed, null);
});

test('an armed ability expires or cancels, then digits route again', () => {
  const sim = deployed(3);
  const { state } = sim.context;
  press(sim, 'SCRAMBLE');
  run(sim, seconds(BANDWIDTH.armSeconds));
  assert.equal(state.operator.armed, null);
  press(sim, 'HARDLINE');
  press(sim, 'RELEASE');
  press(sim, 'DIGIT', 2);
  assert.equal(state.squad.sectorId, 2);
  assert.equal(state.operator.bandwidth, BANDWIDTH.max);
});
