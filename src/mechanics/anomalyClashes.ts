import { ANOMALY, TIERS } from '../config/anomaly.ts';
import { SWARM } from '../config/endgame.ts';
import { seconds } from '../config/simulation.ts';
import { STATUS } from '../config/status.ts';
import { destroyAnomaly } from '../entities/anomalyOps.ts';
import { resetToCivilian, turnIntoAgent } from '../entities/entityFactory.ts';
import { findEntity, isCivilian } from '../entities/sectorQueries.ts';
import { findSector } from '../entities/stateOps.ts';
import type { Entity } from '../types/entity.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Anomaly, Sector } from '../types/state.ts';

/** The nearest Agent or civilian, so rebels crowding the anomaly cannot stall its growth. */
function nearestHost(sector: Sector, column: number): Entity | undefined {
  for (let d = 1; d < sector.entities.length; d++) {
    for (const e of [sector.entities[column - d], sector.entities[column + d]]) {
      if (e && (e.status === STATUS.agent || isCivilian(e))) return e;
    }
  }
  return undefined;
}

/** A nearby Agent, or one the system writes into a nearby column. */
function summonOpponent(context: MechanicContext, sector: Sector, column: number): Entity | undefined {
  const host = nearestHost(sector, column);
  if (host && isCivilian(host)) turnIntoAgent(host, context.state.smith.active);
  return host;
}

function provoke(context: MechanicContext): void {
  const { anomaly, smith } = context.state;
  if (!anomaly) return;
  if (anomaly.clashTicks > 0) {
    anomaly.clashTicks--;
    return;
  }
  anomaly.clashTicks = seconds(smith.active ? ANOMALY.siegeClashSeconds : ANOMALY.clashSeconds);
  const sector = findSector(context.state, anomaly.sectorId);
  const target = sector ? findEntity(sector, anomaly.entityId) : undefined;
  // Agents stunned by a Code Shockwave cannot be provoked into fighting back.
  if (!sector || !target || sector.shockTicks > 0) return;
  const agent = summonOpponent(context, sector, target.column);
  if (agent) context.bus.emit('agentCollision', { sectorId: sector.id, agent, target });
}

/** Prime Neo wins every encounter, siege or not. */
function clashOdds(anomaly: Anomaly, siege: boolean): number {
  const rules = TIERS[anomaly.tier];
  const odds = rules.winBase + anomaly.power * rules.winPerPower;
  if (anomaly.tier === 'prime' || !siege) return odds;
  return Math.min(1, odds) - SWARM.anomalyOddsPenalty;
}

function resolve(context: MechanicContext, agent: Entity, target: Entity): void {
  const { anomaly } = context.state;
  if (!anomaly || target.id !== anomaly.entityId) return;
  const rules = TIERS[anomaly.tier];
  const siege = context.state.smith.active;
  if (context.rng() < clashOdds(anomaly, siege)) {
    anomaly.power = Math.min(rules.maxPower, anomaly.power + rules.gain);
    resetToCivilian(context.state, agent, context.rng);
    context.bus.emit('agentAbsorbed', { sectorId: anomaly.sectorId });
    return;
  }
  anomaly.power -= rules.loss * (siege ? SWARM.anomalyLossMultiplier : 1);
  if (anomaly.power <= 0) destroyAnomaly(context, 'fell in a system clash');
}

/** System clashes: the anomaly grows by winning and weakens by losing. */
export function registerAnomalyClashes(context: MechanicContext): void {
  context.bus.on('tick', () => provoke(context));
  context.bus.on('agentCollision', ({ agent, target }) => resolve(context, agent, target));
}
