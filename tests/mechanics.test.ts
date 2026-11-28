import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STATUS } from '../src/config/status.ts';
import { manifestAnomaly } from '../src/entities/anomalyOps.ts';
import { leaderEntity, teammateCount } from '../src/entities/squadQueries.ts';
import type { Simulation } from '../src/engine/createSimulation.ts';
import { rollTier } from '../src/mechanics/anomalyDiscovery.ts';
import type { Entity } from '../src/types/entity.ts';
import { deployed, press, run, walkToPayphone } from './helpers.ts';

/** Puts a candidate with the given INT beside the leader and recruits it. */
function recruit(sim: Simulation, intelligence: number): Entity {
  const sector = sim.context.state.sectors[0]!;
  const leader = leaderEntity(sim.context.state)!;
  for (const e of sector.entities) e.hiddenCandidate = false;
  const target = sector.entities[leader.column > 0 ? leader.column - 1 : 1]!;
  Object.assign(target, { status: STATUS.human, hiddenCandidate: true, intelligence, capability: 50 });
  press(sim, 'SCAN');
  assert.equal(target.status, STATUS.candidate);
  assert.ok(sector.scanFreezeTicks > 0);
  press(sim, 'SCAN');
  return target;
}

function outcomes(intelligence: number): { agents: number; joins: number } {
  let agents = 0;
  let joins = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const sim = deployed(1, seed);
    if (recruit(sim, intelligence).status === STATUS.agent) agents++;
    joins += teammateCount(sim.context.state.squad);
  }
  return { agents, joins };
}

test('INT below 5 usually snaps into an Agent and never joins', () => {
  const { agents, joins } = outcomes(4);
  assert.ok(agents > 170 && agents < 198, `agents ${agents}`);
  assert.equal(joins, 0);
});

test('INT 5 or more joins or vanishes, never converts', () => {
  const { agents, joins } = outcomes(5);
  assert.equal(agents, 0);
  assert.ok(joins > 110 && joins < 170, `joins ${joins}`);
});

test('radar heat rises beside a hidden candidate', () => {
  const sim = deployed(1);
  const sector = sim.context.state.sectors[0]!;
  const leader = leaderEntity(sim.context.state)!;
  for (const e of sector.entities) e.hiddenCandidate = false;
  sector.entities[leader.column > 0 ? leader.column - 1 : 1]!.hiddenCandidate = true;
  run(sim, 1);
  assert.ok(sector.radarHeat > 0.9);
});

test('prime anomaly is ultra rare', () => {
  const sim = deployed(1);
  let prime = 0;
  for (let i = 0; i < 200_000; i++) if (rollTier(sim.context.rng) === 'prime') prime++;
  assert.ok(prime > 700 && prime < 1300, `prime ${prime}`);
});

function pushToWall(sim: Simulation): void {
  for (const sector of sim.context.state.sectors) sector.disruption = 90;
  run(sim, 1);
}

for (const tier of ['falseProphet', 'standard'] as const) {
  test(`unqualified ${tier} is destroyed at the wall`, () => {
    const sim = deployed();
    manifestAnomaly(sim.context, tier, 2);
    pushToWall(sim);
    assert.equal(sim.context.state.anomaly, null);
    assert.ok(sim.context.state.stability > 20);
    assert.equal(sim.context.state.smith.active, false);
  });
}

test('a False Prophet found while the wall is pressed cannot stall the game', () => {
  const sim = deployed();
  pushToWall(sim);
  manifestAnomaly(sim.context, 'falseProphet', 2);
  pushToWall(sim);
  assert.equal(sim.context.state.anomaly, null);
});

test('a weak Standard Neo found while the wall is pressed may keep growing', () => {
  const sim = deployed();
  pushToWall(sim);
  manifestAnomaly(sim.context, 'standard', 2);
  pushToWall(sim);
  assert.equal(sim.context.state.anomaly?.tier, 'standard');
});

test('standard Neo at power 80 breaches and starts the Smith Protocol', () => {
  const sim = deployed();
  manifestAnomaly(sim.context, 'standard', 2);
  sim.context.state.anomaly!.power = 80;
  sim.context.state.anomaly!.clashTicks = 100;
  pushToWall(sim);
  assert.ok(sim.context.state.anomaly);
  assert.equal(sim.context.state.smith.active, true);
});

test('prime Neo never loses a clash', () => {
  const sim = deployed();
  press(sim, 'EXTRACT');
  run(sim, 90);
  manifestAnomaly(sim.context, 'prime', 2);
  run(sim, 2000);
  assert.equal(sim.context.state.anomaly?.power, 100);
});

test('victory needs the siege survived and every sector at 0% stability', () => {
  const sim = deployed(2);
  manifestAnomaly(sim.context, 'prime', 2);
  pushToWall(sim);
  const { state } = sim.context;
  for (const sector of state.sectors) sector.disruption = 100;
  run(sim, 1);
  assert.equal(state.phase, 'running');
  state.smith.siegeTicks = 1;
  for (const sector of state.sectors) sector.disruption = 100;
  run(sim, 1);
  assert.equal(state.phase, 'won');
});

test('sectors without a rebel or anomaly recover', () => {
  const sim = deployed(2);
  sim.context.state.sectors[1]!.disruption = 40;
  run(sim, 40);
  assert.ok(sim.context.state.sectors[1]!.disruption < 40);
});

test('disrupted sectors fall into Limbo', () => {
  const sim = deployed(1);
  sim.context.state.sectors[0]!.disruption = 70;
  run(sim, 200);
  assert.ok(sim.context.state.sectors[0]!.entities.some((e) => e.status === STATUS.limbo));
});

test('a missed extraction window captures a lone leader', () => {
  const sim = deployed(1);
  sim.context.state.squad.trace = 100;
  for (let i = 0; i < 600; i++) run(sim, 1);
  assert.equal(sim.context.state.phase, 'observer');
});

test('extraction takes the squad off-grid', () => {
  const sim = deployed(1);
  press(sim, 'EXTRACT');
  walkToPayphone(sim);
  assert.equal(sim.context.state.squad.sectorId, 0);
  assert.equal(sim.context.state.squad.trace, 0);
});
