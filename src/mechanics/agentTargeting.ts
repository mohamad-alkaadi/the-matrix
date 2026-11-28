import { AGENTS } from '../config/agents.ts';
import { STATUS } from '../config/status.ts';
import { findMember } from '../entities/squadQueries.ts';
import type { Entity } from '../types/entity.ts';
import type { SimulationState, Squad } from '../types/state.ts';

/** Garrisons are only noticed once their own noise reaches this level. */
const GARRISON_NOISE = 18;

/** How attractive an entity is to this agent; 0 means invisible. */
function priority(state: SimulationState, agent: Entity, target: Entity): number {
  if (target.status === STATUS.neo) return agent.isSmith ? 1000 : 0;
  const squad: Squad = state.squad;
  const member = target.memberId > 0 ? findMember(squad, target.memberId) : undefined;
  if (!member) return 0;
  if (agent.isSmith) return member.noise + 1;
  if (member.garrisoned) return member.noise >= GARRISON_NOISE ? member.noise : 0;
  const alerted = squad.trace >= AGENTS.huntTrace || squad.lockdownTicks > 0;
  return alerted && !squad.holding ? member.noise + 1 : 0;
}

/** Loudest visible rebel; Smiths go for the anomaly first. */
export function pickTarget(state: SimulationState, entities: Entity[], agent: Entity): Entity | undefined {
  let best: Entity | undefined;
  let bestPriority = 0;
  for (const candidate of entities) {
    const score = priority(state, agent, candidate);
    if (score <= bestPriority) continue;
    best = candidate;
    bestPriority = score;
  }
  return best;
}
