import { DISRUPTION } from '../config/endgame.ts';
import { isGuarded } from '../entities/squadQueries.ts';
import type { MechanicContext } from '../types/mechanic.ts';

/** The Matrix repairs any sector with no rebel or anomaly in it. */
export function registerAutoRecovery(context: MechanicContext): void {
  context.bus.on('tick', ({ dt }) => {
    for (const sector of context.state.sectors) {
      if (!isGuarded(context.state, sector.id)) sector.flux -= DISRUPTION.autoRecovery * dt;
    }
  });
}
