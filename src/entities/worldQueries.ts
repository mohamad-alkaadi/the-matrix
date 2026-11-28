import type { SimulationState } from '../types/state.ts';

export function meanDisruption(state: SimulationState): number {
  let total = 0;
  for (const sector of state.sectors) total += sector.disruption;
  return total / Math.max(1, state.sectors.length);
}
