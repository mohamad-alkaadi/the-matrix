import { ANOMALY } from '../config/anomaly.ts';
import { seconds } from '../config/simulation.ts';
import { findEntity } from '../entities/sectorQueries.ts';
import { findSector } from '../entities/stateOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';

function distort(context: MechanicContext, tick: number): void {
  const { anomaly } = context.state;
  const sector = anomaly ? findSector(context.state, anomaly.sectorId) : undefined;
  const center = sector && anomaly ? findEntity(sector, anomaly.entityId) : undefined;
  if (!sector || !center) return;
  const phase = Math.floor(tick / seconds(ANOMALY.distortPulseSeconds));
  for (let d = -ANOMALY.distortRadius; d <= ANOMALY.distortRadius; d++) {
    const entity = sector.entities[center.column + d];
    if (!entity || d === 0 || entity.memberId > 0) continue;
    if ((Math.abs(d) + phase) % 2 === 0) entity.held = true;
    else entity.speedScale *= 0.4;
  }
}

/** The One freezes and warps the surrounding rain columns. */
export function registerAnomalyDistortion(context: MechanicContext): void {
  context.bus.on('tick', ({ tick }) => distort(context, tick));
}
