import { CANDIDATES } from '../config/rebels.ts';
import { STATUS } from '../config/status.ts';
import type { Rng } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';
import { randomInt } from './random.ts';
import { randomCivilian } from './sectorQueries.ts';

function countHidden(sector: Sector): number {
  let count = 0;
  for (const e of sector.entities) if (e.hiddenCandidate || e.status === STATUS.candidate) count++;
  return count;
}

/** Hides one new candidate in the sector if it is below its quota. */
export function seedCandidate(sector: Sector, rng: Rng): void {
  if (countHidden(sector) >= CANDIDATES.perSector) return;
  const entity = randomCivilian(sector, rng);
  if (!entity || entity.hiddenCandidate) return;
  entity.hiddenCandidate = true;
  entity.intelligence = randomInt(rng, 1, CANDIDATES.maxIntelligence);
  entity.capability = randomInt(rng, CANDIDATES.minCapability, CANDIDATES.maxCapability);
}
