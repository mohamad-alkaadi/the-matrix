import { AGENTS, ESCALATION } from '../config/agents.ts';
import { STATUS } from '../config/status.ts';
import { spawnAgent } from '../entities/agentOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';
import { driveAgent } from './agentMotion.ts';

function reinforce(context: MechanicContext, sector: Sector, dt: number): void {
  const alarm = 1 + sector.escalation * ESCALATION.spawnBoost;
  if (context.rng() < AGENTS.spawnChancePerSecond * alarm * dt) spawnAgent(context, sector);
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
