import { SMITH } from '../config/endgame.ts';
import { endSimulation } from '../entities/stateOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { SimulationState } from '../types/state.ts';

function isVictory(state: SimulationState): boolean {
  if (!state.smith.active || state.smith.siegeTicks > 0) return false;
  return state.sectors.every((s) => s.disruption >= SMITH.victoryDisruption);
}

/** Victory: outlast the siege with every sector at 0% stability at once. */
export function registerOutcome(context: MechanicContext): void {
  context.bus.on('tick', () => {
    if (context.state.phase !== 'running' || !isVictory(context.state)) return;
    endSimulation(context.state, 'won', 'You survived the siege and every sector went dark.');
  });
}
