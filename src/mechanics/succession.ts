import { UNVERIFIED_LABEL } from '../config/anomaly.ts';
import { LEADERSHIP } from '../config/leadership.ts';
import { destroyAnomaly } from '../entities/anomalyOps.ts';
import { findEntity } from '../entities/sectorQueries.ts';
import { placeMember, releasePending, removeMember, withdrawMember } from '../entities/squadOps.ts';
import { isTravelling, oneLeads } from '../entities/squadQueries.ts';
import { addLog, findSector } from '../entities/stateOps.ts';
import type { SimulationEventMap } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Anomaly, Member, Sector } from '../types/state.ts';

function createOne(context: MechanicContext, sectorId: number): Member {
  const { name, stealth, noise, capability } = LEADERSHIP;
  return {
    id: context.state.nextMemberId++, name, stealth, noise, capability,
    sectorId, garrisoned: false, isLeader: true, isOne: true,
  };
}

function regroup(context: MechanicContext, sector: Sector): void {
  for (const member of context.state.squad.members) {
    if (member.isOne || !isTravelling(member) || member.sectorId === sector.id) continue;
    withdrawMember(context, member);
    placeMember(context, member, sector);
  }
}

function resetAlert(context: MechanicContext, sectorId: number): void {
  const { squad } = context.state;
  squad.sectorId = sectorId;
  squad.trace = Math.min(squad.trace, LEADERSHIP.transferTrace);
  squad.lockdownTicks = 0;
  squad.transitTicks = 0;
  squad.sprintTicks = 0;
  squad.holding = false;
  squad.payphone = null;
}

/** The fallen leader leaves the roster and The One takes the first slot. */
function promote(context: MechanicContext, anomaly: Anomaly): boolean {
  const sector = findSector(context.state, anomaly.sectorId);
  const body = sector ? findEntity(sector, anomaly.entityId) : undefined;
  if (!sector || !body) return false;
  releasePending(context);
  const { members } = context.state.squad;
  const fallen = members[0];
  if (fallen) removeMember(context, fallen);
  const one = createOne(context, sector.id);
  members.unshift(one);
  body.memberId = one.id;
  resetAlert(context, sector.id);
  regroup(context, sector);
  addLog(context.state, `${fallen?.name ?? 'Your leader'} fell. The One now leads from sector ${sector.id}.`);
  return true;
}

/** A leading One has no one to fall in its place, so it pays in power. */
function weaken(context: MechanicContext, anomaly: Anomaly): void {
  if (anomaly.tier === 'prime') {
    addLog(context.state, `${UNVERIFIED_LABEL} anomaly shrugs off the attack.`);
    return;
  }
  anomaly.power -= LEADERSHIP.casualtyPowerLoss;
  addLog(context.state, 'The One was wounded defending the squad.');
  if (anomaly.power <= 0) destroyAnomaly(context, 'fell defending the squad');
}

function succeed(context: MechanicContext, event: SimulationEventMap['squadWiped']): void {
  const { anomaly, phase } = context.state;
  if (phase !== 'running' || !anomaly || anomaly.tier === 'falseProphet') return;
  if (!oneLeads(context.state)) {
    event.resolved = promote(context, anomaly);
    return;
  }
  event.resolved = true;
  weaken(context, anomaly);
}

/** The One counts as a squad member: it inherits leadership when the leader falls. */
export function registerSuccession(context: MechanicContext): void {
  context.bus.on('squadWiped', (event) => succeed(context, event));
  context.bus.on('anomalyDestroyed', () => {
    if (!oneLeads(context.state)) return;
    context.bus.emit('squadWiped', { reason: 'The One is gone and no leader remains.', resolved: false });
  });
}
