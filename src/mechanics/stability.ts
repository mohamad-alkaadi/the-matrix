import { DISRUPTION, WALL } from '../config/endgame.ts';
import { addLog } from '../entities/stateOps.ts';
import { meanDisruption } from '../entities/worldQueries.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';

function checkCollapse(context: MechanicContext, sector: Sector): void {
  if (sector.collapsed) {
    sector.collapsed = sector.disruption >= DISRUPTION.collapseClear;
    return;
  }
  if (sector.disruption < DISRUPTION.collapseAt) return;
  sector.collapsed = true;
  addLog(context.state, `Sector ${sector.id} has collapsed.`);
  context.bus.emit('sectorCollapsed', { sectorId: sector.id });
}

function measure(context: MechanicContext): void {
  const { state, bus } = context;
  const previous = state.stability;
  state.stability = 100 - meanDisruption(state);
  const threshold = WALL.stabilityThreshold;
  const falling = previous > threshold && state.stability <= threshold;
  const rising = previous <= threshold && state.stability > threshold;
  if (falling || rising) {
    bus.emit('stabilityThreshold', { stability: state.stability, threshold, falling });
  }
  for (const sector of state.sectors) checkCollapse(context, sector);
}

/** Tracks Global Stability and announces threshold crossings. */
export function registerStability(context: MechanicContext): void {
  context.bus.on('tick', () => measure(context));
}
