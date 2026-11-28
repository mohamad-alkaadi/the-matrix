import { PAYPHONE } from '../config/extraction.ts';
import { HARDLINE } from '../config/operator.ts';
import { SECTOR_WIDTH, seconds } from '../config/simulation.ts';
import { ringPayphone } from '../entities/payphoneOps.ts';
import { randomInt } from '../entities/random.ts';
import { leaderEntity } from '../entities/squadQueries.ts';
import { addLog } from '../entities/stateOps.ts';
import type { SimulationEventMap } from '../types/events.ts';
import type { MechanicContext, Rng } from '../types/mechanic.ts';

/** A column a few steps from the leader, mirrored if it would leave the sector. */
function nearbyColumn(rng: Rng, from: number): number {
  const distance = randomInt(rng, HARDLINE.minDistance, HARDLINE.maxDistance);
  const step = rng() < 0.5 ? -distance : distance;
  const column = from + step;
  return column >= 0 && column < SECTOR_WIDTH ? column : from - step;
}

/** The bonus extends both the ring timer and any running lockdown. */
function open(context: MechanicContext, leaderColumn: number): void {
  const { squad } = context.state;
  const bonus = seconds(HARDLINE.bonusSeconds);
  const ticks = (squad.payphone?.ticks ?? seconds(PAYPHONE.ringSeconds)) + bonus;
  const column = nearbyColumn(context.rng, leaderColumn);
  ringPayphone(context, column, ticks);
  if (squad.lockdownTicks > 0) squad.lockdownTicks += bonus;
  addLog(context.state, `Emergency Hardline at column ${column + 1}: +${HARDLINE.bonusSeconds}s.`);
}

function activate(context: MechanicContext, request: SimulationEventMap['abilityTargeted']): void {
  if (request.ability !== 'hardline') return;
  const leader = leaderEntity(context.state);
  if (!leader || request.sectorId !== context.state.squad.sectorId) {
    addLog(context.state, 'Emergency Hardline needs your squad in that sector.');
    return;
  }
  open(context, leader.column);
  request.accepted = true;
}

/** Emergency Hardline: an immediate payphone close to the squad. */
export function registerEmergencyHardline(context: MechanicContext): void {
  context.bus.on('abilityTargeted', (request) => activate(context, request));
}
