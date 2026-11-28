import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SECTOR_WIDTH, WORLD_HEIGHT } from '../src/config/simulation.ts';
import type { Simulation } from '../src/engine/createSimulation.ts';
import { oneLeads, rosterSize } from '../src/entities/squadQueries.ts';
import type { Action } from '../src/types/events.ts';
import { deployed, press, run } from './helpers.ts';

const ACTIONS: Action[] = [
  'LEFT', 'RIGHT', 'SPRINT', 'HOLD', 'SCAN', 'RELEASE', 'EXTRACT', 'SCRAMBLE', 'HARDLINE', 'GARRISON', 'RECALL', 'DIGIT',
  'RESTART',
];

function checkInvariants(sim: Simulation): void {
  const { state } = sim.context;
  const seen: number[] = [];
  for (const sector of state.sectors) {
    assert.equal(sector.entities.length, SECTOR_WIDTH);
    assert.ok(sector.disruption >= 0 && sector.disruption <= 100);
    sector.entities.forEach((e, x) => {
      assert.equal(e.column, x);
      assert.ok(e.y >= 0 && e.y < WORLD_HEIGHT);
      if (e.memberId > 0) seen.push(e.memberId);
    });
  }
  const placed = state.squad.members.filter((m) => m.sectorId > 0).map((m) => m.id);
  assert.deepEqual(seen.sort((a, b) => a - b), placed.sort((a, b) => a - b));
  assert.ok(rosterSize(state) <= 5, `roster ${rosterSize(state)}`);
  assert.ok(!oneLeads(state) || state.anomaly, 'The One leads without an anomaly');
  assert.ok(state.operator.bandwidth >= 0 && state.operator.bandwidth <= 100);
}

test('random play never breaks column, squad or range invariants', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const sim = deployed(1 + (seed % 10), seed);
    for (let i = 0; i < 4000; i++) {
      const rng = sim.context.rng;
      if (rng() < 0.15) {
        const action = ACTIONS[Math.floor(rng() * ACTIONS.length)] ?? 'SCAN';
        press(sim, action, Math.floor(rng() * 10));
      }
      run(sim, 1);
      checkInvariants(sim);
    }
  }
});

test('pause stops the clock', () => {
  const sim = deployed();
  press(sim, 'PAUSE');
  run(sim, 100);
  assert.equal(sim.context.state.tick, 0);
});
