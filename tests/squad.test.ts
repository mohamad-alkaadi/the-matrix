import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SECTOR_WIDTH } from '../src/config/simulation.ts';
import { STATUS } from '../src/config/status.ts';
import { destroyAnomaly, manifestAnomaly } from '../src/entities/anomalyOps.ts';
import { rosterSize } from '../src/entities/squadQueries.ts';
import type { Simulation } from '../src/engine/createSimulation.ts';
import { addFollower, defeatLeader, deployed, press, run } from './helpers.ts';

function fill(sim: Simulation, followers: number): void {
  for (let i = 0; i < followers; i++) addFollower(sim);
}

test('a full squad of 5 releases the next target', () => {
  const sim = deployed(1);
  fill(sim, 4);
  const sector = sim.context.state.sectors[0]!;
  const target = sector.entities.find((e) => e.status === STATUS.human)!;
  Object.assign(target, { status: STATUS.candidate, intelligence: 9 });
  sim.context.state.squad.pendingTargetId = target.id;
  press(sim, 'SCAN');
  assert.equal(rosterSize(sim.context.state), 5);
  assert.equal(target.status, STATUS.human);
});

test('The One takes a slot, and the newest recruit makes room', () => {
  const sim = deployed(2);
  fill(sim, 4);
  const newest = sim.context.state.squad.members.at(-1)!;
  manifestAnomaly(sim.context, 'standard', 2);
  assert.equal(rosterSize(sim.context.state), 5);
  assert.ok(!sim.context.state.squad.members.includes(newest));
});

test('The One leaves a smaller squad intact', () => {
  const sim = deployed(2);
  fill(sim, 3);
  manifestAnomaly(sim.context, 'standard', 2);
  assert.equal(sim.context.state.squad.members.length, 4);
});

test('a leader with teammates survives a lost clash', () => {
  const sim = deployed(1);
  addFollower(sim, true);
  defeatLeader(sim);
  assert.equal(sim.context.state.phase, 'running');
});

test('a solo leader is overwritten and play becomes observation', () => {
  const sim = deployed(1);
  defeatLeader(sim);
  const { state } = sim.context;
  assert.equal(state.phase, 'observer');
  assert.equal(state.squad.members.length, 0);
  assert.ok(state.sectors[0]!.entities.every((e) => e.memberId === 0));
  assert.equal(state.sectors[0]!.entities.length, SECTOR_WIDTH);
});

test('observer mode locks input and recovers to 100% stability', () => {
  const sim = deployed(3);
  const { state } = sim.context;
  manifestAnomaly(sim.context, 'prime', 2);
  for (const sector of state.sectors) sector.disruption = 90;
  run(sim, 1);
  defeatLeader(sim);
  destroyAnomaly(sim.context, 'was erased');
  for (const key of ['DIGIT', 'PAUSE', 'SCAN', 'EXTRACT'] as const) press(sim, key, 2);
  assert.equal(state.paused, false);
  assert.equal(state.squad.members.length, 0);
  run(sim, 20 * 75);
  assert.equal(state.stability, 100);
  assert.equal(state.anomaly, null);
  assert.equal(state.smith.active, false);
  assert.ok(state.sectors.every((s) => !s.limbo && s.entities.every((e) => !e.isSmith)));
});

test('N restarts only once the run is over', () => {
  const sim = deployed(2);
  press(sim, 'RESTART');
  assert.equal(sim.context.state.phase, 'running');
  defeatLeader(sim);
  press(sim, 'RESTART');
  assert.equal(sim.context.state.phase, 'chooseProfile');
  assert.equal(sim.context.state.sectors.length, 2);
});

test('guards are captured before a missed extraction can take the leader', () => {
  const sim = deployed(1);
  addFollower(sim, true);
  sim.context.state.squad.trace = 100;
  sim.context.state.squad.lockdownTicks = 1;
  run(sim, 1);
  assert.equal(sim.context.state.squad.members.length, 1);
  assert.equal(sim.context.state.phase, 'running');
});
