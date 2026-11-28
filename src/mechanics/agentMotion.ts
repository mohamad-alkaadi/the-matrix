import { AGENTS } from '../config/agents.ts';
import { seconds } from '../config/simulation.ts';
import { swapColumns } from '../entities/sectorOps.ts';
import { isCivilian } from '../entities/sectorQueries.ts';
import type { Entity } from '../types/entity.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';
import { pickTarget } from './agentTargeting.ts';
import { scrambleAgent } from './signalScramble.ts';

function isAdjacent(a: Entity, b: Entity): boolean {
  return Math.abs(a.column - b.column) <= 1;
}

function strike(context: MechanicContext, sector: Sector, agent: Entity): void {
  agent.cooldownTicks = seconds(AGENTS.cooldownSeconds);
  const target = pickTarget(context.state, sector.entities, agent);
  if (!target || !isAdjacent(agent, target)) return;
  context.bus.emit('agentCollision', { sectorId: sector.id, agent, target });
}

function step(context: MechanicContext, sector: Sector, agent: Entity, target?: Entity): void {
  agent.stepTicks = seconds(agent.isSmith ? AGENTS.smithStepSeconds : AGENTS.stepSeconds);
  let direction = target ? Math.sign(target.column - agent.column) : 0;
  if (!target && context.rng() < AGENTS.wanderChance) direction = context.rng() < 0.5 ? -1 : 1;
  const next = sector.entities[agent.column + direction];
  if (direction !== 0 && next && isCivilian(next)) {
    swapColumns(context, sector, agent, next.column);
  }
}

/** Advances one agent: finish a burst, start one when in reach, or close in. */
export function driveAgent(context: MechanicContext, sector: Sector, agent: Entity): void {
  if (agent.cooldownTicks > 0) agent.cooldownTicks--;
  if (agent.alert) return;
  if (sector.shockTicks > 0) {
    agent.burstTicks = 0;
    return;
  }
  if (sector.scrambleTicks > 0) {
    scrambleAgent(context, sector, agent);
    return;
  }
  if (agent.burstTicks > 0) {
    agent.speedScale *= AGENTS.burstScale;
    agent.burstTicks--;
    if (agent.burstTicks === 0) strike(context, sector, agent);
    return;
  }
  const target = pickTarget(context.state, sector.entities, agent);
  if (target && isAdjacent(agent, target)) {
    if (agent.cooldownTicks === 0) agent.burstTicks = seconds(AGENTS.burstSeconds);
    return;
  }
  if (agent.stepTicks > 0) agent.stepTicks--;
  else step(context, sector, agent, target);
}
