import { RECRUITMENT } from '../config/radar.ts';
import { STABLE_TELL, TELL_STEP_TICKS, UNSTABLE_TELL } from '../config/tells.ts';
import { findEntity } from '../entities/sectorQueries.ts';
import { findSector } from '../entities/stateOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';

/** The 1-based wire code of the pulse frame for this mind at this tick. */
export function tellCode(intelligence: number, tick: number): number {
  const stable = intelligence >= RECRUITMENT.unstableIntelligence;
  const frames = stable ? STABLE_TELL : UNSTABLE_TELL;
  const offset = stable ? 0 : STABLE_TELL.length;
  return offset + (Math.floor(tick / TELL_STEP_TICKS) % frames.length) + 1;
}

function pulse(context: MechanicContext, tick: number): void {
  const { squad, sectors } = context.state;
  for (const sector of sectors) sector.tell = 0;
  const sector = findSector(context.state, squad.sectorId);
  if (!sector || squad.pendingTargetId === 0) return;
  const target = findEntity(sector, squad.pendingTargetId);
  if (target) sector.tell = tellCode(target.intelligence, tick);
}

/** While a gold candidate is frozen, its sector window shows a biometric pulse. */
export function registerBiometricTell(context: MechanicContext): void {
  context.bus.on('tick', ({ tick }) => pulse(context, tick));
}
