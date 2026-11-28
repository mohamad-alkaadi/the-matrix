import { SCRAMBLE } from '../config/operator.ts';
import { seconds } from '../config/simulation.ts';
import { swapColumns } from '../entities/sectorOps.ts';
import { isCivilian } from '../entities/sectorQueries.ts';
import { addLog, findSector } from '../entities/stateOps.ts';
import type { Entity } from '../types/entity.ts';
import type { SimulationEventMap } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';

/** A blinded Agent drops its attack and lurches at random. */
export function scrambleAgent(context: MechanicContext, sector: Sector, agent: Entity): void {
  agent.burstTicks = 0;
  if (agent.stepTicks > 0) {
    agent.stepTicks--;
    return;
  }
  agent.stepTicks = seconds(SCRAMBLE.stepSeconds);
  const next = sector.entities[agent.column + (context.rng() < 0.5 ? -1 : 1)];
  if (next && isCivilian(next)) swapColumns(context, sector, agent, next.column);
}

function activate(context: MechanicContext, request: SimulationEventMap['abilityTargeted']): void {
  if (request.ability !== 'scramble') return;
  const sector = findSector(context.state, request.sectorId);
  if (!sector) return;
  if (sector.scrambleTicks > 0) {
    addLog(context.state, `Sector ${sector.id} is already scrambled.`);
    return;
  }
  sector.scrambleTicks = seconds(SCRAMBLE.seconds);
  request.accepted = true;
  addLog(context.state, `Signal Scramble: Agents in sector ${sector.id} are blind.`);
}

/** Signal Scramble: blinds and randomizes one sector's Agents for a while. */
export function registerSignalScramble(context: MechanicContext): void {
  context.bus.on('abilityTargeted', (request) => activate(context, request));
  context.bus.on('tick', () => {
    for (const sector of context.state.sectors) {
      if (sector.scrambleTicks > 0) sector.scrambleTicks--;
    }
  });
}
