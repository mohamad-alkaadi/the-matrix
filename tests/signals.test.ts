import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANOMALY, TIERS } from '../src/config/anomaly.ts';
import { NEO_PROGRESSION, SHOCKWAVE } from '../src/config/progression.ts';
import type { Simulation } from '../src/engine/createSimulation.ts';
import { canBreach, manifestAnomaly, signalState } from '../src/entities/anomalyOps.ts';
import { findEntity, isCivilian } from '../src/entities/sectorQueries.ts';
import { turnIntoAgent } from '../src/entities/entityFactory.ts';
import { composeCommandView } from '../src/renderer/commandView.ts';
import type { Anomaly, AnomalyTier } from '../src/types/state.ts';
import { deployed, run } from './helpers.ts';

function withAnomaly(tier: AnomalyTier, sectors = 3): Simulation {
  const sim = deployed(sectors);
  manifestAnomaly(sim.context, tier, Math.min(2, sectors));
  sim.context.state.anomaly!.clashTicks = 10_000;
  return sim;
}

function anomalyOf(sim: Simulation): Anomaly {
  return sim.context.state.anomaly!;
}

function view(sim: Simulation): string {
  const lines = composeCommandView(sim.context.state, { isLinked: () => true, notices: [] });
  return lines.join('\n').replace(/\x1b\[[0-9;]*m/g, '');
}

function defeatAgents(sim: Simulation, count: number): void {
  const { sectorId } = anomalyOf(sim);
  for (let i = 0; i < count; i++) sim.context.bus.emit('agentDefeated', { sectorId });
}

function collapse(sim: Simulation, sectorId: number): void {
  sim.context.bus.emit('sectorLimbo', { sectorId });
}

function spikes(sim: Simulation): string[] {
  return sim.context.state.log.filter((entry) => entry.includes('resonance spikes'));
}

test('a False Prophet and a Standard Neo read the same, with no numeric power', () => {
  for (const tier of ['falseProphet', 'standard'] as const) {
    const sim = withAnomaly(tier);
    assert.match(view(sim), /signal DORMANT/);
    assert.match(view(sim), /The One +autonomous sector 2 +signal DORMANT/);
    assert.doesNotMatch(view(sim), /power \d|SHOCKWAVE|AWAKENED \[F\] +recharging/);
    defeatAgents(sim, 2);
    assert.equal(signalState(anomalyOf(sim)), 'RISING');
    defeatAgents(sim, 6);
    assert.equal(signalState(anomalyOf(sim)), 'SURGING');
    assert.doesNotMatch(view(sim), /power \d/);
  }
});

test('a Prime Neo is AWAKENED from the start', () => {
  const sim = withAnomaly('prime');
  assert.match(view(sim), /signal AWAKENED \[F\]/);
  assert.match(view(sim), /SHOCKWAVE READY/);
});

test('a False Prophet stalls at SURGING however much it witnesses', () => {
  const sim = withAnomaly('falseProphet');
  anomalyOf(sim).power = TIERS.falseProphet.maxPower;
  defeatAgents(sim, 40);
  for (const id of [1, 2, 3]) collapse(sim, id);
  run(sim, 1);
  assert.equal(signalState(anomalyOf(sim)), 'SURGING');
  assert.equal(anomalyOf(sim).power, TIERS.falseProphet.maxPower);
});

test('Agents alone cannot lift a Standard Neo past the cap; one Limbo awakens it', () => {
  const sim = withAnomaly('standard');
  defeatAgents(sim, 40);
  assert.equal(anomalyOf(sim).power, NEO_PROGRESSION.agentCap);
  assert.ok(NEO_PROGRESSION.agentCap < SHOCKWAVE.unlockPower);
  assert.equal(canBreach(anomalyOf(sim)), false);
  collapse(sim, 1);
  assert.equal(anomalyOf(sim).power, NEO_PROGRESSION.agentCap + NEO_PROGRESSION.limboGain);
  assert.ok(anomalyOf(sim).power >= ANOMALY.breachPower);
  assert.equal(signalState(anomalyOf(sim)), 'AWAKENED [F]');
});

test('a Limbo collapse before the Agent climb still counts toward breaching', () => {
  const sim = withAnomaly('standard');
  collapse(sim, 1);
  defeatAgents(sim, 40);
  assert.equal(anomalyOf(sim).power, NEO_PROGRESSION.agentCap + NEO_PROGRESSION.limboGain);
});

test('Agent defeats never lower power already above the cap', () => {
  const sim = withAnomaly('standard');
  anomalyOf(sim).power = 90;
  defeatAgents(sim, 1);
  assert.equal(anomalyOf(sim).power, 90);
});

test('a newcomer to an all-Limbo grid decodes its own sector once', () => {
  const sim = deployed(1);
  sim.context.state.sectors[0]!.limbo = true;
  manifestAnomaly(sim.context, 'standard', 1);
  defeatAgents(sim, 40);
  assert.equal(anomalyOf(sim).power, NEO_PROGRESSION.agentCap + NEO_PROGRESSION.limboGain);
});

test('the Limbo log reads the same for both lesser tiers and names no tier', () => {
  for (const tier of ['falseProphet', 'standard'] as const) {
    const sim = withAnomaly(tier);
    collapse(sim, 3);
    assert.deepEqual(spikes(sim), ['Anomaly resonance spikes as Sector 3 enters Limbo']);
  }
});

test('a False Prophet at its cap logs no further spike', () => {
  const sim = withAnomaly('falseProphet');
  collapse(sim, 1);
  collapse(sim, 3);
  assert.equal(spikes(sim).length, 1);
});

test('a lost clash costs a Standard Neo 2 power', () => {
  const sim = withAnomaly('standard');
  const sector = sim.context.state.sectors[1]!;
  const target = findEntity(sector, anomalyOf(sim).entityId)!;
  const agent = sector.entities.find((e) => isCivilian(e))!;
  turnIntoAgent(agent, false);
  const start = anomalyOf(sim).power;
  sim.context.rng = () => 0.999;
  sim.context.bus.emit('agentCollision', { sectorId: 2, agent, target });
  assert.equal(anomalyOf(sim).power, start - 2);
});
