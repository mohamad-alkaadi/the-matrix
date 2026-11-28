import { STATUS } from '../config/status.ts';
import type { Entity } from '../types/entity.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Member, Sector } from '../types/state.ts';
import { resetToCivilian } from './entityFactory.ts';
import { findEntity, findMemberEntity, randomCivilian } from './sectorQueries.ts';
import { isTravelling } from './squadQueries.ts';
import { findSector } from './stateOps.ts';

export function placeMember(context: MechanicContext, member: Member, sector: Sector): void {
  const entity = randomCivilian(sector, context.rng);
  if (!entity) return;
  entity.status = member.isLeader ? STATUS.leader : STATUS.rebel;
  entity.memberId = member.id;
  entity.hiddenCandidate = false;
  member.sectorId = sector.id;
  if (member.isOne) embodyOne(context, entity, sector.id);
}

/** The anomaly follows The One's body from sector to sector. */
function embodyOne(context: MechanicContext, entity: Entity, sectorId: number): void {
  entity.status = STATUS.neo;
  const { anomaly } = context.state;
  if (!anomaly) return;
  anomaly.sectorId = sectorId;
  anomaly.entityId = entity.id;
}

export function withdrawMember(context: MechanicContext, member: Member): void {
  const sector = findSector(context.state, member.sectorId);
  const entity = sector ? findMemberEntity(sector, member.id) : undefined;
  if (entity) resetToCivilian(context.state, entity, context.rng);
  member.sectorId = 0;
  if (member.isOne && context.state.anomaly) context.state.anomaly.sectorId = 0;
}

export function removeMember(context: MechanicContext, member: Member): void {
  withdrawMember(context, member);
  const { members } = context.state.squad;
  const index = members.indexOf(member);
  if (index >= 0) members.splice(index, 1);
}

/** Hides a revealed gold target again and unfreezes its sector. */
export function releasePending(context: MechanicContext): void {
  const { squad } = context.state;
  const sector = findSector(context.state, squad.sectorId);
  if (!sector || squad.pendingTargetId === 0) return;
  const target = findEntity(sector, squad.pendingTargetId);
  if (target?.status === STATUS.candidate) {
    target.status = STATUS.human;
    target.hiddenCandidate = true;
  }
  squad.pendingTargetId = 0;
  sector.scanFreezeTicks = 0;
}

/** Moves the travelling squad; sector 0 takes it off-grid. */
export function relocateSquad(context: MechanicContext, sectorId: number): void {
  releasePending(context);
  const { squad } = context.state;
  const sector = findSector(context.state, sectorId);
  for (const member of squad.members) {
    if (!isTravelling(member)) continue;
    withdrawMember(context, member);
    if (sector) placeMember(context, member, sector);
  }
  squad.sectorId = sector ? sector.id : 0;
  squad.holding = false;
  squad.sprintTicks = 0;
  squad.payphone = null;
}
