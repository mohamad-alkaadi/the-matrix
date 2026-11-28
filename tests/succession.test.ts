import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEADERSHIP } from '../src/config/leadership.ts';
import { STATUS } from '../src/config/status.ts';
import type { Simulation } from '../src/engine/createSimulation.ts';
import { destroyAnomaly, manifestAnomaly } from '../src/entities/anomalyOps.ts';
import { takeCasualty } from '../src/entities/casualties.ts';
import { leaderEntity, oneLeads, rosterSize } from '../src/entities/squadQueries.ts';
import type { AnomalyTier } from '../src/types/state.ts';
import { addFollower, defeatLeader, deployed, press, run, walkToPayphone } from './helpers.ts';

function succeeded(tier: AnomalyTier = 'standard'): Simulation {
  const sim = deployed(2);
  manifestAnomaly(sim.context, tier, 2);
  defeatLeader(sim);
  return sim;
}

for (const tier of ['standard', 'prime'] as const) {
  test(`${tier} Neo inherits leadership when the leader falls`, () => {
    const sim = succeeded(tier);
    const { state } = sim.context;
    assert.equal(state.phase, 'running');
    assert.ok(oneLeads(state));
    assert.equal(state.squad.sectorId, 2);
    assert.equal(leaderEntity(state)?.status, STATUS.neo);
    assert.equal(leaderEntity(state)?.id, state.anomaly?.entityId);
    assert.equal(rosterSize(state), 1);
  });
}

test('a False Prophet cannot inherit the squad', () => {
  assert.equal(succeeded('falseProphet').context.state.phase, 'observer');
});

test('a missed extraction hands the squad to The One', () => {
  const sim = deployed(2);
  manifestAnomaly(sim.context, 'prime', 2);
  Object.assign(sim.context.state.squad, { trace: 100, lockdownTicks: 1 });
  run(sim, 1);
  assert.ok(oneLeads(sim.context.state));
  assert.equal(sim.context.state.squad.lockdownTicks, 0);
});

test('travelling followers regroup on The One, guards stay put', () => {
  const sim = deployed(2);
  const guard = addFollower(sim, true);
  const follower = addFollower(sim);
  manifestAnomaly(sim.context, 'prime', 2);
  sim.context.bus.emit('squadWiped', { reason: 'test', resolved: false });
  assert.equal(follower.sectorId, 2);
  assert.equal(guard.sectorId, 1);
});

test('The One moves, routes and jacks out as leader', () => {
  const sim = succeeded('prime');
  const { state } = sim.context;
  press(sim, 'DIGIT', 1);
  assert.equal(state.anomaly?.sectorId, 1);
  assert.equal(leaderEntity(state)?.id, state.anomaly?.entityId);
  press(sim, 'EXTRACT');
  walkToPayphone(sim);
  assert.equal(state.anomaly?.sectorId, 0);
  run(sim, 100);
  press(sim, 'DIGIT', 2);
  assert.equal(leaderEntity(state)?.status, STATUS.neo);
  assert.equal(state.anomaly?.sectorId, 2);
});

test('a leading Standard Neo pays for casualties with power until it falls', () => {
  const sim = succeeded('standard');
  const { state } = sim.context;
  state.anomaly!.power = LEADERSHIP.casualtyPowerLoss + 1;
  takeCasualty(sim.context, false, 'Test');
  assert.equal(state.anomaly?.power, 1);
  takeCasualty(sim.context, false, 'Test');
  assert.equal(state.phase, 'observer');
});

test('the run ends when a leading One is destroyed', () => {
  const sim = succeeded('standard');
  addFollower(sim);
  destroyAnomaly(sim.context, 'was erased');
  assert.equal(sim.context.state.phase, 'observer');
  assert.equal(sim.context.state.squad.members.length, 0);
});
