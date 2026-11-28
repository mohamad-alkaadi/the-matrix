import { COMBAT } from '../config/agents.ts';
import { resetToCivilian, turnIntoAgent } from '../entities/entityFactory.ts';
import { removeMember } from '../entities/squadOps.ts';
import { findMember } from '../entities/squadQueries.ts';
import { addLog } from '../entities/stateOps.ts';
import type { Entity } from '../types/entity.ts';
import type { SimulationEventMap } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Member } from '../types/state.ts';

function addTrace(context: MechanicContext, member: Member, amount: number): void {
  if (member.garrisoned) return;
  const { squad } = context.state;
  squad.trace = Math.min(100, squad.trace + amount);
}

/** A leader with no teammates is overwritten by the Agent that beats them. */
function overwrite(context: MechanicContext, member: Member, entity: Entity): void {
  turnIntoAgent(entity, context.state.smith.active);
  member.sectorId = 0;
  context.bus.emit('squadWiped', { reason: `${member.name} was overwritten by an Agent.`, resolved: false });
}

function lose(context: MechanicContext, member: Member, entity: Entity): void {
  if (member.isLeader && context.state.squad.members.length === 1) {
    overwrite(context, member, entity);
    return;
  }
  addTrace(context, member, COMBAT.lossTrace);
  if (member.garrisoned && context.rng() < COMBAT.garrisonLossChance) {
    removeMember(context, member);
    addLog(context.state, `Guard ${member.name} was taken by an Agent.`);
    return;
  }
  addLog(context.state, `${member.name} was overpowered but slipped away.`);
}

function fight(context: MechanicContext, clash: SimulationEventMap['agentCollision']): void {
  const member = findMember(context.state.squad, clash.target.memberId);
  // The One fights by its own rules in the anomaly clash mechanic.
  if (!member || member.isOne) return;
  const odds = COMBAT.baseWin + member.capability * COMBAT.winPerCapability;
  if (context.rng() >= odds) {
    lose(context, member, clash.target);
    return;
  }
  resetToCivilian(context.state, clash.agent, context.rng);
  addTrace(context, member, COMBAT.winTrace);
  addLog(context.state, `${member.name} destroyed an Agent in sector ${clash.sectorId}.`);
  context.bus.emit('agentDefeated', { sectorId: clash.sectorId });
}

/** Resolves Agent attacks on rebels. */
export function registerCombat(context: MechanicContext): void {
  context.bus.on('agentCollision', (clash) => fight(context, clash));
}
