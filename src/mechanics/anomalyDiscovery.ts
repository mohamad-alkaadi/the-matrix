import { ANOMALY } from '../config/anomaly.ts';
import { manifestAnomaly } from '../entities/anomalyOps.ts';
import { randomInt } from '../entities/random.ts';
import { teammateCount } from '../entities/squadQueries.ts';
import type { Rng } from '../types/mechanic.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { AnomalyTier } from '../types/state.ts';

export function rollTier(rng: Rng): AnomalyTier {
  const roll = rng();
  if (roll < ANOMALY.primeChance) return 'prime';
  return roll < ANOMALY.primeChance + ANOMALY.falseProphetChance ? 'falseProphet' : 'standard';
}

function search(context: MechanicContext, dt: number): void {
  const { state, rng } = context;
  if (state.anomaly || state.phase !== 'running') return;
  const team = teammateCount(state.squad);
  const rate = ANOMALY.discoveryBasePerSecond + team * ANOMALY.discoveryPerTeammatePerSecond;
  state.discovery = Math.min(100, state.discovery + rate * dt);
  if (state.discovery < 100) return;
  const sectorId = randomInt(rng, 1, state.sectors.length);
  if (manifestAnomaly(context, rollTier(rng), sectorId)) state.discovery = 0;
}

/** Larger squads find an anomaly sooner. */
export function registerAnomalyDiscovery(context: MechanicContext): void {
  context.bus.on('tick', ({ dt }) => search(context, dt));
}
