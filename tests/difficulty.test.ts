import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SMITH, SWARM } from '../src/config/endgame.ts';
import { seconds } from '../src/config/simulation.ts';
import { allowedAgents } from '../src/entities/agentOps.ts';
import { manifestAnomaly } from '../src/entities/anomalyOps.ts';
import { countAgents } from '../src/entities/sectorQueries.ts';
import { protectionLevel } from '../src/entities/swarmQueries.ts';
import type { Simulation } from '../src/engine/createSimulation.ts';
import { addFollower, deployed, run } from './helpers.ts';

test('defeating an Agent raises the alarm and writes in reinforcements', () => {
  const sim = deployed(1);
  const sector = sim.context.state.sectors[0]!;
  const before = { allowed: allowedAgents(sector), count: countAgents(sector, false) };
  sim.context.bus.emit('agentDefeated', { sectorId: 1 });
  assert.equal(allowedAgents(sector), before.allowed + 1);
  assert.equal(countAgents(sector, false), before.count + 1);
});

/** Starts the siege and runs exactly one swarm assault. */
function assaultOnce(sim: Simulation): void {
  const { context } = sim;
  context.bus.emit('stabilityThreshold', { stability: 20, threshold: 20, falling: true });
  context.state.smith.assaultTicks = 1;
  run(sim, 1);
}

test('the siege lasts 45 seconds', () => {
  assert.equal(SMITH.siegeSeconds, 45);
});

test('only Prime Neo or power 85 shields the squad', () => {
  const sim = deployed(2);
  manifestAnomaly(sim.context, 'standard', 2);
  const anomaly = sim.context.state.anomaly!;
  anomaly.power = SWARM.shieldPower - 1;
  assert.equal(protectionLevel(sim.context.state), 'none');
  anomaly.power = SWARM.shieldPower;
  assert.equal(protectionLevel(sim.context.state), 'shield');
  anomaly.tier = 'prime';
  assert.equal(protectionLevel(sim.context.state), 'shield');
});

test('an unguarded solo leader does not survive an assault', () => {
  const sim = deployed(1);
  assaultOnce(sim);
  assert.equal(sim.context.state.phase, 'observer');
});

test('two travelling followers count as protection, guards do not', () => {
  const sim = deployed(1);
  addFollower(sim, true);
  addFollower(sim, true);
  assert.equal(protectionLevel(sim.context.state), 'none');
  addFollower(sim);
  addFollower(sim);
  assert.equal(protectionLevel(sim.context.state), 'escort');
});

test('going off-grid does not hide a leader from the swarm', () => {
  const sim = deployed(1);
  sim.context.state.squad.sectorId = 0;
  assaultOnce(sim);
  assert.equal(sim.context.state.phase, 'observer');
});

test('an undefended squad is wiped out before the siege ends', () => {
  const sim = deployed(1);
  for (let i = 0; i < 4; i++) addFollower(sim, true);
  assaultOnce(sim);
  run(sim, seconds(SMITH.siegeSeconds));
  assert.equal(sim.context.state.phase, 'observer');
});

test('a shielded squad loses nobody to assaults', () => {
  const sim = deployed(2);
  manifestAnomaly(sim.context, 'prime', 2);
  addFollower(sim, true);
  assaultOnce(sim);
  assert.equal(sim.context.state.squad.members.length, 2);
});
