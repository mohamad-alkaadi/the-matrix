import { PURSUIT } from '../config/pursuit.ts';
import { seconds } from '../config/simulation.ts';
import { STATUS } from '../config/status.ts';
import type { Entity } from '../types/entity.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Pursuer } from '../types/pursuit.ts';
import type { Sector } from '../types/state.ts';
import { swapColumns } from './sectorOps.ts';
import { isCivilian } from './sectorQueries.ts';

/** The first civilian column at or beyond `from`, walking in `direction`. */
export function civilianToward(sector: Sector, from: number, direction: number): Entity | undefined {
  for (let x = from; x >= 0 && x < sector.entities.length; x += direction) {
    const entity = sector.entities[x];
    if (entity && isCivilian(entity)) return entity;
  }
  return undefined;
}

/** Hops over anything that is not a civilian; false once no column is left. */
export function dash(context: MechanicContext, sector: Sector, agent: Entity, direction: number): boolean {
  const next = civilianToward(sector, agent.column + direction, direction);
  return next ? swapColumns(context, sector, agent, next.column) : false;
}

function freeRunner(runners: Pursuer[]): Pursuer | undefined {
  for (const runner of runners) if (runner.stage === 'idle') return runner;
  return undefined;
}

function claim(runner: Pursuer, agent: Entity, from: number, to: number): void {
  agent.alert = true;
  agent.burstTicks = 0;
  Object.assign(runner, {
    stage: 'exit', fromId: from, toId: to, entityId: agent.id, smith: agent.isSmith,
    direction: to > from ? 1 : -1, ticks: seconds(PURSUIT.edgeSeconds), steps: 0,
  });
}

function isEligible(agent: Entity, smithOnly: boolean): boolean {
  return agent.status === STATUS.agent && !agent.alert && (agent.isSmith || !smithOnly);
}

/** Sends up to `limit` Agents, nearest the shared edge first, from one sector to another. */
export function launchPursuit(
  context: MechanicContext, from: Sector, to: Sector, limit: number, smithOnly = false,
): number {
  const direction = to.id > from.id ? 1 : -1;
  const width = from.entities.length;
  let sent = 0;
  for (let i = 0; i < width && sent < limit; i++) {
    const agent = from.entities[direction > 0 ? width - 1 - i : i];
    if (!agent || !isEligible(agent, smithOnly)) continue;
    const runner = freeRunner(context.state.pursuit.runners);
    if (!runner) break;
    claim(runner, agent, from.id, to.id);
    sent++;
  }
  return sent;
}
