import { AGENTS } from '../config/agents.ts';
import { STATUS } from '../config/status.ts';
import { turnIntoAgent } from '../entities/entityFactory.ts';
import { countAgents, randomCivilian } from '../entities/sectorQueries.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';
import { driveAgent } from './agentMotion.ts';

function reinforce(context: MechanicContext, sector: Sector, dt: number): void {
  const extra = Math.floor(sector.disruption / AGENTS.disruptionPerExtra);
  const allowed = Math.min(AGENTS.maxPerSector, AGENTS.initialPerSector + extra);
  if (countAgents(sector, false) >= allowed) return;
  if (context.rng() >= AGENTS.spawnChancePerSecond * dt) return;
  const entity = randomCivilian(sector, context.rng);
  if (entity) turnIntoAgent(entity, false);
}

function patrol(context: MechanicContext, sector: Sector): void {
  for (let x = 0; x < sector.entities.length; x++) {
    const agent = sector.entities[x];
    if (agent?.status !== STATUS.agent) continue;
    driveAgent(context, sector, agent);
    // An agent that stepped right must not act twice in one tick.
    if (agent.column > x) x = agent.column;
  }
}

/** Agent population, bursts and hunting. A freeze scan pauses them. */
export function registerAgents(context: MechanicContext): void {
  context.bus.on('tick', ({ dt }) => {
    for (const sector of context.state.sectors) {
      if (sector.scanFreezeTicks > 0) continue;
      reinforce(context, sector, dt);
      patrol(context, sector);
    }
  });
}
