import { RECRUITMENT } from '../config/radar.ts';
import { RECRUIT_NAMES, SQUAD } from '../config/rebels.ts';
import { STATUS } from '../config/status.ts';
import { resetToCivilian } from '../entities/entityFactory.ts';
import { addLog } from '../entities/stateOps.ts';
import type { Entity } from '../types/entity.ts';
import type { SimulationEventMap } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Member } from '../types/state.ts';

function createRecruit(context: MechanicContext, entity: Entity, sectorId: number): Member {
  const id = context.state.nextMemberId++;
  return {
    id,
    name: RECRUIT_NAMES[id % RECRUIT_NAMES.length] ?? 'Recruit',
    stealth: SQUAD.teammateStealth,
    noise: Math.round(entity.capability * SQUAD.noisePerCapability),
    capability: entity.capability,
    sectorId,
    garrisoned: false,
    isLeader: false,
  };
}

function resolve(context: MechanicContext, attempt: SimulationEventMap['recruitAttempt']): void {
  if (attempt.resolved) return;
  attempt.resolved = true;
  const { entity, sectorId } = attempt;
  if (context.rng() >= RECRUITMENT.joinChance) {
    resetToCivilian(context.state, entity, context.rng);
    addLog(context.state, 'The candidate took the blue pill and vanished.');
    return;
  }
  const member = createRecruit(context, entity, sectorId);
  context.state.squad.members.push(member);
  entity.status = STATUS.rebel;
  entity.memberId = member.id;
  addLog(context.state, `${member.name} joined (capability ${member.capability}, noise ${member.noise}).`);
}

/** Stable candidates either join the squad in blue or fade back into the crowd. */
export function registerJoining(context: MechanicContext): void {
  context.bus.on('recruitAttempt', (attempt) => resolve(context, attempt));
}
