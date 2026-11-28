import { SQUAD } from '../config/rebels.ts';
import type { Entity } from '../types/entity.ts';
import type { Member, SimulationState, Squad } from '../types/state.ts';
import { findMemberEntity } from './sectorQueries.ts';
import { findSector } from './stateOps.ts';

/** The leader and every follower: members that move with the player. */
export function isTravelling(member: Member): boolean {
  return !member.garrisoned;
}

export function squadNoise(squad: Squad): number {
  let noise = 0;
  for (const member of squad.members) if (isTravelling(member)) noise += member.noise;
  return noise;
}

export function teammateCount(squad: Squad): number {
  return Math.max(0, squad.members.length - 1);
}

export function oneLeads(state: SimulationState): boolean {
  return state.squad.members[0]?.isOne === true;
}

/** Slots in use: every rebel plus The One while it is alive, counted once. */
export function rosterSize(state: SimulationState): number {
  const separate = state.anomaly && !oneLeads(state) ? 1 : 0;
  return state.squad.members.length + separate;
}

export function hasOpenSlot(state: SimulationState): boolean {
  return rosterSize(state) < SQUAD.maxMembers;
}

export function findMember(squad: Squad, memberId: number): Member | undefined {
  for (const member of squad.members) if (member.id === memberId) return member;
  return undefined;
}

export function leaderEntity(state: SimulationState): Entity | undefined {
  const leader = state.squad.members[0];
  const sector = findSector(state, state.squad.sectorId);
  return leader && sector ? findMemberEntity(sector, leader.id) : undefined;
}

export function isGuarded(state: SimulationState, sectorId: number): boolean {
  if (state.anomaly?.sectorId === sectorId) return true;
  for (const member of state.squad.members) if (member.sectorId === sectorId) return true;
  return false;
}
