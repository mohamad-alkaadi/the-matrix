import { WALL } from '../config/endgame.ts';
import { canBreach, destroyAnomaly } from '../entities/anomalyOps.ts';
import { meanDisruption } from '../entities/worldQueries.ts';
import type { MechanicContext } from '../types/mechanic.ts';

function holdBack(context: MechanicContext, mean: number): void {
  const { state } = context;
  const ratio = WALL.ceiling / mean;
  for (const sector of state.sectors) sector.disruption *= ratio;
  const arriving = !state.wallPressed;
  state.wallPressed = true;
  if (arriving || state.anomaly?.tier === 'falseProphet') {
    destroyAnomaly(context, 'shattered against the 80% wall');
  }
}

function enforce(context: MechanicContext): void {
  const { state } = context;
  // An abandoned Matrix repairs itself smoothly, with nothing left to hold back.
  if (state.phase !== 'running') return;
  const mean = meanDisruption(state);
  if (mean < WALL.rearm || canBreach(state.anomaly)) state.wallPressed = false;
  if (mean > WALL.ceiling && !canBreach(state.anomaly)) holdBack(context, mean);
}

/**
 * Global disruption cannot pass the wall without a qualified anomaly. Whatever
 * unqualified anomaly first pushes into it is destroyed, and a False Prophet
 * always is. A Standard Neo found while the wall is already under pressure may
 * still grow strong enough to breach it.
 */
export function registerWall(context: MechanicContext): void {
  context.bus.on('tick', () => enforce(context));
}
