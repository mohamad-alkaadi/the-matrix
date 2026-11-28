import { DISRUPTION } from '../config/endgame.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { SimulationState } from '../types/state.ts';

function squadPressure(state: SimulationState, dt: number): void {
  for (const member of state.squad.members) {
    const sector = state.sectors[member.sectorId - 1];
    // The One already disrupts through anomaly pressure.
    if (!sector || member.isOne || (!member.garrisoned && state.squad.transitTicks > 0)) continue;
    const base = member.isLeader ? DISRUPTION.leader : 0;
    sector.flux += (base + member.capability * DISRUPTION.perCapability) * dt;
  }
}

function anomalyPressure(state: SimulationState, dt: number): void {
  const { anomaly } = state;
  if (!anomaly) return;
  const strength = (anomaly.power / 100) * dt;
  for (const sector of state.sectors) {
    sector.flux += strength * DISRUPTION.anomalyGlobal;
    if (sector.id === anomaly.sectorId) sector.flux += strength * DISRUPTION.anomalyLocal;
  }
}

/** Rebels disrupt their own sector; the anomaly destabilises every sector. */
export function registerDisruption(context: MechanicContext): void {
  context.bus.on('tick', ({ dt }) => {
    squadPressure(context.state, dt);
    anomalyPressure(context.state, dt);
  });
}
