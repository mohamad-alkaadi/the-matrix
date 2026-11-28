import { AGENTS } from '../config/agents.ts';
import { seconds } from '../config/simulation.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';
import { turnIntoAgent } from './entityFactory.ts';
import { countAgents, randomCivilian } from './sectorQueries.ts';

export function allowedAgents(sector: Sector): number {
  const extra = Math.floor(sector.disruption / AGENTS.disruptionPerExtra);
  const base = Math.min(AGENTS.maxPerSector, AGENTS.initialPerSector + extra);
  return base + sector.escalation;
}

/** Writes in one ordinary Agent if the sector is below its limit. */
export function spawnAgent(context: MechanicContext, sector: Sector): void {
  if (countAgents(sector, false) >= allowedAgents(sector)) return;
  const entity = randomCivilian(sector, context.rng);
  if (!entity) return;
  turnIntoAgent(entity, false);
  // A fresh arrival cannot strike on the tick it appears.
  entity.cooldownTicks = seconds(AGENTS.arrivalSeconds);
}
