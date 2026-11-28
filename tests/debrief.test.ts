import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STATUS } from '../src/config/status.ts';
import { destroyAnomaly, manifestAnomaly } from '../src/entities/anomalyOps.ts';
import { leaderEntity } from '../src/entities/squadQueries.ts';
import type { Simulation } from '../src/engine/createSimulation.ts';
import { composeCommandView } from '../src/renderer/commandView.ts';
import { formatDuration } from '../src/renderer/debriefSections.ts';
import { defeatLeader, deployed, press, run } from './helpers.ts';

function view(sim: Simulation, rows = 40): string {
  const extras = { isLinked: () => true, notices: [], rows };
  // eslint-disable-next-line no-control-regex
  return composeCommandView(sim.context.state, extras).join('\n').replace(/\x1b\[[0-9;]*m/g, '');
}

function reveal(sim: Simulation): number {
  const sector = sim.context.state.sectors[0]!;
  const leader = leaderEntity(sim.context.state)!;
  for (const e of sector.entities) e.hiddenCandidate = false;
  const target = sector.entities[leader.column > 0 ? leader.column - 1 : 1]!;
  Object.assign(target, { status: STATUS.human, hiddenCandidate: true, intelligence: 3, capability: 44 });
  press(sim, 'SCAN');
  press(sim, 'RELEASE');
  press(sim, 'SCAN');
  press(sim, 'RELEASE');
  return target.id;
}

test('durations read as minutes and seconds', () => {
  assert.equal(formatDuration(20 * 125), '2:05');
});

test('the debrief appears only once the run is over', () => {
  const sim = deployed(2);
  run(sim, 5);
  assert.doesNotMatch(view(sim), /RUN DEBRIEF/);
});

test('a wipe reports time, peak, kills, anomalies and gold candidates', () => {
  const sim = deployed(2);
  const { state } = sim.context;
  reveal(sim);
  run(sim, 40);
  state.sectors[0]!.disruption = 60;
  state.sectors[1]!.disruption = 60;
  run(sim, 1);
  sim.context.bus.emit('agentDefeated', { sectorId: 1 });
  manifestAnomaly(sim.context, 'falseProphet', 2);
  defeatLeader(sim);
  assert.equal(state.phase, 'observer');
  run(sim, 100);
  assert.equal(state.stats.candidates.length, 1);
  const text = view(sim);
  assert.match(text, /Time survived 0:02 +Peak disruption (59|60)% +Agents defeated 1/);
  assert.match(text, /S2 +False Prophet/);
  assert.match(text, /S1 INT 3 cap 44: unstable mind/);
  assert.match(text, /\[N\] Restart  \[Q\] Quit/);
});

test('a gold candidate who later manifests is revealed by tier', () => {
  const sim = deployed(1);
  const { state } = sim.context;
  const id = reveal(sim);
  state.stats.anomalies.push({ entityId: id, sectorId: 1, tier: 'prime', power: 100, fate: '' });
  state.phase = 'won';
  assert.match(view(sim), /S1 INT 3 cap 44: PRIME NEO/);
});

test('restarting clears the statistics', () => {
  const sim = deployed(1);
  reveal(sim);
  defeatLeader(sim);
  press(sim, 'RESTART');
  assert.equal(sim.context.state.stats.candidates.length, 0);
  assert.equal(sim.context.state.stats.survivedTicks, 0);
});

test('debrief rows fit an 80 column terminal', () => {
  const sim = deployed(1);
  const { stats } = sim.context.state;
  for (let i = 0; i < 6; i++) {
    stats.anomalies.push({ entityId: i, sectorId: 10, tier: 'falseProphet', power: 79, fate: 'faded as the resistance ended' });
    stats.candidates.push({ entityId: i, sectorId: 10, intelligence: 10, capability: 95 });
  }
  sim.context.state.phase = 'won';
  const lines = view(sim).split('\n');
  const from = lines.findIndex((l) => l.includes('RUN DEBRIEF'));
  const to = lines.findIndex((l) => l.includes('[N] Restart'));
  for (const line of lines.slice(from, to)) assert.ok(line.length <= 80, line);
});

test('no tier name reaches the command view during play', () => {
  for (const tier of ['falseProphet', 'standard', 'prime'] as const) {
    const sim = deployed(2);
    manifestAnomaly(sim.context, tier, 2);
    assert.match(view(sim), /ANOMALY UNVERIFIED in sector 2 +signal/);
    destroyAnomaly(sim.context, 'fell in a system clash');
    assert.match(view(sim), /UNVERIFIED anomaly fell in a system clash/);
    assert.doesNotMatch(view(sim), /False Prophet|Standard Neo|Prime Neo/i);
  }
});

test('the debrief reveals each tier, power cap and fate', () => {
  const sim = deployed(2);
  manifestAnomaly(sim.context, 'falseProphet', 2);
  destroyAnomaly(sim.context, 'fell in a system clash');
  manifestAnomaly(sim.context, 'standard', 1);
  sim.context.state.phase = 'won';
  assert.match(view(sim), /S2 +False Prophet +power 75 +cap 79 +fell in a system clash/);
  assert.match(view(sim), /S1 +Standard Neo +power 20 +cap 100 +survived the run/);
});

test('an anomaly lost with the resistance records that fate', () => {
  const sim = deployed(2);
  manifestAnomaly(sim.context, 'falseProphet', 2);
  defeatLeader(sim);
  assert.equal(sim.context.state.stats.anomalies[0]!.fate, 'faded as the resistance ended');
});

function crowd(sim: Simulation, count: number): void {
  const { stats } = sim.context.state;
  for (let i = 0; i < count; i++) {
    stats.anomalies.push({ entityId: i, sectorId: 10, tier: 'standard', power: 20, fate: 'fell in a system clash' });
    stats.candidates.push({ entityId: 100 + i, sectorId: 10, intelligence: 10, capability: 95 });
  }
}

test('a crowded debrief keeps its controls on the bottom row', () => {
  for (const phase of ['won', 'observer'] as const) {
    for (const rows of [24, 30, 60]) {
      const sim = deployed(10);
      crowd(sim, 24);
      sim.context.state.phase = phase;
      const lines = view(sim, rows).split('\n');
      assert.equal(lines.length, rows);
      assert.equal(lines.at(-1), '[N] Restart  [Q] Quit');
      assert.ok(lines.some((l) => l.includes('GOLD CANDIDATES')));
    }
  }
});

test('hidden debrief records are counted, not silently dropped', () => {
  const sim = deployed(10);
  crowd(sim, 24);
  sim.context.state.phase = 'won';
  const text = view(sim, 24);
  const anomalies = text.match(/Standard Neo +power 20 +cap/g)!.length;
  const candidates = text.match(/INT 10 cap 95/g)!.length;
  assert.match(text, new RegExp(`\\.\\.\\. ${24 - anomalies} earlier anomalies`));
  assert.match(text, new RegExp(`\\.\\.\\. ${24 - candidates} more candidates`));
});
