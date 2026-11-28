import { DISRUPTION } from '../config/endgame.ts';
import { STATUS } from '../config/status.ts';
import { randomInt } from '../entities/random.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';

/** De-syncs (or restores) one random human per successful roll. */
function drift(context: MechanicContext, sector: Sector, dt: number): void {
  if (context.rng() >= DISRUPTION.limboConvertPerSecond * dt) return;
  const column = randomInt(context.rng, 0, sector.entities.length - 1);
  const entity = sector.entities[column];
  if (!entity) return;
  const from = sector.limbo ? STATUS.human : STATUS.limbo;
  if (entity.status !== from) return;
  entity.status = sector.limbo ? STATUS.limbo : STATUS.human;
}

function threshold(context: MechanicContext, sector: Sector): void {
  if (sector.disruption < DISRUPTION.limboExit) sector.limbo = false;
  if (sector.limbo || sector.disruption < DISRUPTION.limboEnter) return;
  sector.limbo = true;
  context.bus.emit('sectorLimbo', { sectorId: sector.id });
}

function update(context: MechanicContext, sector: Sector, dt: number): void {
  threshold(context, sector);
  drift(context, sector, dt);
  for (const entity of sector.entities) {
    if (entity.status === STATUS.limbo) entity.speedScale *= DISRUPTION.limboSpeedScale;
  }
}

/** Disrupted sectors lose their population to Limbo. */
export function registerLimbo(context: MechanicContext): void {
  context.bus.on('tick', ({ dt }) => {
    for (const sector of context.state.sectors) update(context, sector, dt);
  });
}
