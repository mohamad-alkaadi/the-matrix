import { CANDIDATES } from '../config/rebels.ts';
import { seconds } from '../config/simulation.ts';
import { seedCandidate } from '../entities/candidateOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';

/** Slowly replaces recruited or vanished candidates. */
export function registerCandidates(context: MechanicContext): void {
  const interval = seconds(CANDIDATES.replenishSeconds);
  context.bus.on('tick', ({ tick }) => {
    if (tick % interval !== 0) return;
    for (const sector of context.state.sectors) seedCandidate(sector, context.rng);
  });
}
