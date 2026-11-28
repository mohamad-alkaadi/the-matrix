import { PAYPHONE } from '../config/extraction.ts';
import { SECTOR_WIDTH, seconds } from '../config/simulation.ts';
import { ringPayphone } from '../entities/payphoneOps.ts';
import { randomInt } from '../entities/random.ts';
import { relocateSquad } from '../entities/squadOps.ts';
import { leaderEntity } from '../entities/squadQueries.ts';
import { addLog, isLive } from '../entities/stateOps.ts';
import type { SimulationEventMap } from '../types/events.ts';
import type { MechanicContext, Rng } from '../types/mechanic.ts';

/** A uniformly random column at least `minDistance` away from the leader. */
export function distantColumn(rng: Rng, from: number): number {
  const left = Math.max(0, from - PAYPHONE.minDistance + 1);
  const rightStart = Math.min(SECTOR_WIDTH, from + PAYPHONE.minDistance);
  const pick = randomInt(rng, 0, left + (SECTOR_WIDTH - rightStart) - 1);
  return pick < left ? pick : rightStart + pick - left;
}

function request(context: MechanicContext): void {
  const { squad } = context.state;
  const leader = leaderEntity(context.state);
  if (!isLive(context.state) || !leader || squad.payphone) return;
  const column = distantColumn(context.rng, leader.column);
  ringPayphone(context, column, seconds(PAYPHONE.ringSeconds));
  addLog(context.state, `A payphone is ringing at column ${column + 1}. Get there!`);
}

function jackOut(context: MechanicContext): void {
  const { squad } = context.state;
  relocateSquad(context, 0);
  squad.trace = 0;
  squad.lockdownTicks = 0;
  addLog(context.state, 'Squad jacked out. Route to a sector to redeploy.');
}

function arrive(context: MechanicContext, move: SimulationEventMap['entityMove']): void {
  const phone = context.state.squad.payphone;
  if (!phone || move.sectorId !== phone.sectorId || move.to !== phone.column) return;
  if (leaderEntity(context.state)?.id === move.entityId) jackOut(context);
}

function ring(context: MechanicContext): void {
  const { squad } = context.state;
  const phone = squad.payphone;
  if (!phone) return;
  if (leaderEntity(context.state)?.column === phone.column) {
    jackOut(context);
    return;
  }
  if (--phone.ticks > 0) return;
  squad.payphone = null;
  addLog(context.state, 'The payphone went dead. Press E to request another.');
}

/** Press E to ring a payphone; walk the leader to its column to jack out. */
export function registerExtraction(context: MechanicContext): void {
  context.bus.on('command', ({ action }) => {
    if (action === 'EXTRACT') request(context);
  });
  context.bus.on('entityMove', (move) => arrive(context, move));
  context.bus.on('tick', () => ring(context));
}
