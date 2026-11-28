import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PAYPHONE } from '../src/config/extraction.ts';
import { SECTOR_WIDTH, seconds } from '../src/config/simulation.ts';
import { leaderEntity } from '../src/entities/squadQueries.ts';
import { createRng } from '../src/engine/rng.ts';
import { encodeFrame } from '../src/ipc/frameCodec.ts';
import { distantColumn } from '../src/mechanics/extraction.ts';
import { deployed, press, run, walkToPayphone } from './helpers.ts';

test('E rings a distant payphone instead of extracting', () => {
  const sim = deployed(1);
  const { state } = sim.context;
  press(sim, 'EXTRACT');
  const phone = state.squad.payphone!;
  assert.equal(state.squad.sectorId, 1);
  assert.ok(Math.abs(phone.column - leaderEntity(state)!.column) >= PAYPHONE.minDistance);
  press(sim, 'EXTRACT');
  assert.equal(state.squad.payphone, phone);
});

test('payphone columns stay in range and away from the leader', () => {
  const rng = createRng(3);
  for (let i = 0; i < 4000; i++) {
    const from = i % SECTOR_WIDTH;
    const column = distantColumn(rng, from);
    assert.ok(column >= 0 && column < SECTOR_WIDTH);
    assert.ok(Math.abs(column - from) >= PAYPHONE.minDistance);
  }
});

test('reaching the payphone column jacks the squad out at once', () => {
  const sim = deployed(1);
  const { squad } = sim.context.state;
  Object.assign(squad, { trace: 100, lockdownTicks: 200 });
  press(sim, 'EXTRACT');
  walkToPayphone(sim);
  assert.deepEqual([squad.sectorId, squad.trace, squad.lockdownTicks, squad.payphone], [0, 0, 0, null]);
});

test('an unanswered payphone goes dead and can be requested again', () => {
  const sim = deployed(1);
  const { squad } = sim.context.state;
  press(sim, 'EXTRACT');
  run(sim, seconds(PAYPHONE.ringSeconds));
  assert.equal(squad.payphone, null);
  assert.equal(squad.sectorId, 1);
  press(sim, 'EXTRACT');
  assert.ok(squad.payphone);
});

test('only the payphone sector carries the frame trailer', () => {
  const sim = deployed(2);
  const { state } = sim.context;
  press(sim, 'EXTRACT');
  const count = (id: number): number => encodeFrame(state, state.sectors[id]!).split(',').length;
  assert.equal(count(0), 5 + SECTOR_WIDTH * 6 + 3);
  assert.equal(count(1), 5 + SECTOR_WIDTH * 6);
});
