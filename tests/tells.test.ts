import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SECTOR_WIDTH } from '../src/config/simulation.ts';
import { STABLE_TELL, TELL_FRAMES, TELL_STEP_TICKS } from '../src/config/tells.ts';
import { UI } from '../src/config/palette.ts';
import { STATUS } from '../src/config/status.ts';
import { leaderEntity } from '../src/entities/squadQueries.ts';
import type { Simulation } from '../src/engine/createSimulation.ts';
import { encodeFrame } from '../src/ipc/frameCodec.ts';
import { tellCode } from '../src/mechanics/biometricTell.ts';
import { deployed, press, run } from './helpers.ts';

function freeze(sim: Simulation, intelligence: number): void {
  const sector = sim.context.state.sectors[0]!;
  const leader = leaderEntity(sim.context.state)!;
  for (const e of sector.entities) e.hiddenCandidate = false;
  const target = sector.entities[leader.column > 0 ? leader.column - 1 : 1]!;
  Object.assign(target, { status: STATUS.human, hiddenCandidate: true, intelligence });
  press(sim, 'SCAN');
  run(sim, 1);
}

test('INT 5 pulses steadily and never shows red', () => {
  for (let tick = 0; tick < 200; tick++) {
    const frame = TELL_FRAMES[tellCode(5, tick) - 1]!;
    assert.ok(STABLE_TELL.includes(frame));
    assert.notEqual(frame.color, UI.statusLineAlarm);
  }
});

test('INT below 5 stutters with red-tinted frames', () => {
  const colors = new Set<string>();
  for (let tick = 0; tick < 200; tick += TELL_STEP_TICKS) {
    const frame = TELL_FRAMES[tellCode(4, tick) - 1]!;
    assert.ok(!STABLE_TELL.includes(frame));
    colors.add(frame.color);
  }
  assert.ok(colors.has(UI.statusLineAlarm));
});

test('the tell reaches the frozen sector window and clears on release', () => {
  const sim = deployed(1);
  const { state } = sim.context;
  const sector = state.sectors[0]!;
  freeze(sim, 2);
  assert.ok(sector.tell > STABLE_TELL.length);
  const values = encodeFrame(state, sector).trim().slice(1).split(',');
  assert.equal(Number(values[5 + SECTOR_WIDTH * 6 + 2]), sector.tell);
  press(sim, 'RELEASE');
  run(sim, 1);
  assert.equal(sector.tell, 0);
});
