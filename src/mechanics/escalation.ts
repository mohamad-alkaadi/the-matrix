import { ESCALATION } from '../config/agents.ts';
import { seconds } from '../config/simulation.ts';
import { spawnAgent } from '../entities/agentOps.ts';
import { findSector } from '../entities/stateOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';

function escalate(context: MechanicContext, sectorId: number): void {
  const sector = findSector(context.state, sectorId);
  if (!sector) return;
  sector.escalation = Math.min(ESCALATION.max, sector.escalation + ESCALATION.perKill);
  for (let i = 0; i < ESCALATION.instantAgents; i++) spawnAgent(context, sector);
}

/** Winning fights draws more Agents until the alarm cools down. */
export function registerEscalation(context: MechanicContext): void {
  const decay = seconds(ESCALATION.decaySeconds);
  context.bus.on('agentDefeated', ({ sectorId }) => escalate(context, sectorId));
  context.bus.on('tick', ({ tick }) => {
    if (tick % decay !== 0) return;
    for (const sector of context.state.sectors) {
      if (sector.escalation > 0) sector.escalation--;
    }
  });
}
