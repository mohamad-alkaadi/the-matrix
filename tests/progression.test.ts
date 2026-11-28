import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TIERS } from '../src/config/anomaly.ts';
import { SWARM } from '../src/config/endgame.ts';
import { NEO_PROGRESSION, SHOCKWAVE } from '../src/config/progression.ts';
import { seconds } from '../src/config/simulation.ts';
import { STATUS } from '../src/config/status.ts';
import { manifestAnomaly } from '../src/entities/anomalyOps.ts';
import { turnIntoAgent } from '../src/entities/entityFactory.ts';
import { findEntity, isCivilian } from '../src/entities/sectorQueries.ts';
import type { Simulation } from '../src/engine/createSimulation.ts';
import { KEYMAP } from '../src/config/controls.ts';
import { parseCommandToken } from '../src/ipc/commandToken.ts';
import type { AnomalyTier, Sector } from '../src/types/state.ts';
import { deployed, press, run } from './helpers.ts';

function withNeo(tier: AnomalyTier = 'standard'): Simulation {
  const sim = deployed(3);
  manifestAnomaly(sim.context, tier, 2);
  sim.context.state.anomaly!.clashTicks = 10_000;
  return sim;
}

function neoColumn(sim: Simulation): { sector: Sector; column: number } {
  const { anomaly, sectors } = sim.context.state;
  const sector = sectors[anomaly!.sectorId - 1]!;
  return { sector, column: findEntity(sector, anomaly!.entityId)!.column };
}

test('each sector decoded into Limbo grants power exactly once', () => {
  const sim = withNeo();
  const { state } = sim.context;
  const start = state.anomaly!.power;
  state.sectors[2]!.disruption = 65;
  run(sim, 1);
  assert.equal(state.anomaly!.power, start + NEO_PROGRESSION.limboGain);
  state.sectors[2]!.disruption = 10;
  run(sim, 1);
  state.sectors[2]!.disruption = 65;
  run(sim, 1);
  assert.equal(state.anomaly!.power, start + NEO_PROGRESSION.limboGain);
});

test('only Agents falling in the Neo sector grant power', () => {
  const sim = withNeo();
  const { anomaly } = sim.context.state;
  const start = anomaly!.power;
  sim.context.bus.emit('agentDefeated', { sectorId: 1 });
  assert.equal(anomaly!.power, start);
  sim.context.bus.emit('agentDefeated', { sectorId: 2 });
  sim.context.bus.emit('agentAbsorbed', { sectorId: 2 });
  assert.equal(anomaly!.power, start + 2 * NEO_PROGRESSION.agentGain);
});

test('a Standard Neo can climb past the shield power and unlocks the Shockwave', () => {
  const sim = withNeo();
  const { anomaly } = sim.context.state;
  assert.equal(anomaly!.shockwaveUnlocked, false);
  sim.context.bus.emit('sectorLimbo', { sectorId: 3 });
  for (let i = 0; i < 13; i++) sim.context.bus.emit('agentDefeated', { sectorId: 2 });
  assert.equal(anomaly!.power, NEO_PROGRESSION.agentCap + NEO_PROGRESSION.limboGain);
  assert.ok(anomaly!.power >= SWARM.shieldPower);
  assert.equal(anomaly!.shockwaveUnlocked, true);
});

test('a clash win pays a Standard Neo exactly 5 power', () => {
  const sim = withNeo();
  const { state } = sim.context;
  const { sector } = neoColumn(sim);
  const target = findEntity(sector, state.anomaly!.entityId)!;
  const agent = sector.entities.find((e) => isCivilian(e))!;
  turnIntoAgent(agent, false);
  const start = state.anomaly!.power;
  sim.context.rng = () => 0;
  sim.context.bus.emit('agentCollision', { sectorId: 2, agent, target });
  assert.equal(state.anomaly!.power, start + 5);
});

test('a False Prophet at its cap never unlocks the Shockwave', () => {
  const sim = withNeo('falseProphet');
  const { anomaly } = sim.context.state;
  for (let i = 0; i < 5; i++) sim.context.bus.emit('agentAbsorbed', { sectorId: 2 });
  anomaly!.power = TIERS.falseProphet.maxPower;
  run(sim, 1);
  press(sim, 'SHOCKWAVE');
  assert.equal(anomaly!.shockwaveUnlocked, false);
  assert.equal(neoColumn(sim).sector.shockTicks, 0);
});

test('F is refused before awakening and spends no cooldown', () => {
  assert.equal(parseCommandToken(KEYMAP['f']!)?.action, 'SHOCKWAVE');
  const sim = withNeo();
  press(sim, 'SHOCKWAVE');
  assert.equal(neoColumn(sim).sector.shockTicks, 0);
  assert.equal(sim.context.state.anomaly!.shockwaveCooldown, 0);
});

test('Prime Neo freezes its sector Agents for 4s on a 15s cooldown', () => {
  const sim = withNeo('prime');
  const { sector } = neoColumn(sim);
  press(sim, 'SHOCKWAVE');
  assert.equal(sector.shockTicks, seconds(SHOCKWAVE.freezeSeconds));
  const agents = sector.entities.filter((e) => e.status === STATUS.agent);
  const before = agents.map((e) => [e.column, e.y]);
  run(sim, seconds(SHOCKWAVE.freezeSeconds));
  assert.deepEqual(agents.map((e) => [e.column, e.y]), before);
  assert.equal(sector.shockTicks, 0);
  press(sim, 'SHOCKWAVE');
  assert.equal(sector.shockTicks, 0);
  run(sim, seconds(SHOCKWAVE.cooldownSeconds - SHOCKWAVE.freezeSeconds));
  press(sim, 'SHOCKWAVE');
  assert.ok(sector.shockTicks > 0);
});

test('during the siege the Shockwave shatters only nearby Smiths', () => {
  const sim = withNeo('prime');
  sim.context.state.smith.active = true;
  const { sector, column } = neoColumn(sim);
  const reach = SHOCKWAVE.shatterRadius;
  const spots = sector.entities.filter((e) => isCivilian(e));
  const near = spots.find((e) => Math.abs(e.column - column) <= reach)!;
  const far = spots.find((e) => Math.abs(e.column - column) > reach)!;
  turnIntoAgent(near, true);
  turnIntoAgent(far, true);
  press(sim, 'SHOCKWAVE');
  assert.notEqual(near.status, STATUS.agent);
  assert.equal(far.status, STATUS.agent);
  assert.equal(sector.shockTicks, 0);
  assert.ok(sim.context.state.anomaly!.shockwaveCooldown > 0);
});
