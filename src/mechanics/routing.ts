import { SQUAD } from '../config/rebels.ts';
import { seconds } from '../config/simulation.ts';
import { relocateSquad } from '../entities/squadOps.ts';
import { addLog, findSector, isLive } from '../entities/stateOps.ts';
import type { PlayerCommand } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Member } from '../types/state.ts';

function route(context: MechanicContext, digit: number): void {
  const { squad } = context.state;
  const sectorId = digit === 0 ? 10 : digit;
  if (!findSector(context.state, sectorId) || sectorId === squad.sectorId) return;
  if (squad.lockdownTicks > 0) {
    addLog(context.state, 'Routing blocked by Agent lockdown. Extract first (E).');
    return;
  }
  if (squad.transitTicks > 0) return;
  const from = squad.sectorId;
  relocateSquad(context, sectorId);
  squad.transitTicks = seconds(SQUAD.transitSeconds);
  addLog(context.state, `Squad routed to sector ${sectorId}.`);
  context.bus.emit('squadRouted', { from, to: sectorId });
}

function noisiestFollower(context: MechanicContext): Member | undefined {
  const { squad } = context.state;
  let pick: Member | undefined;
  for (const m of squad.members) {
    if (m.isLeader || m.garrisoned || m.sectorId !== squad.sectorId) continue;
    if (!pick || m.noise > pick.noise) pick = m;
  }
  return pick;
}

/** Leaves the noisiest follower behind to hold the current sector. */
function garrison(context: MechanicContext): void {
  if (context.state.squad.sectorId === 0) return;
  const member = noisiestFollower(context);
  if (!member) return;
  member.garrisoned = true;
  addLog(context.state, `${member.name} is now guarding sector ${member.sectorId}.`);
}

function recall(context: MechanicContext): void {
  const { squad } = context.state;
  if (squad.sectorId === 0) return;
  for (const member of squad.members) {
    if (!member.garrisoned || member.sectorId !== squad.sectorId) continue;
    member.garrisoned = false;
    addLog(context.state, `${member.name} rejoined the squad.`);
  }
}

function handle(context: MechanicContext, command: PlayerCommand): void {
  if (!isLive(context.state)) return;
  // An armed operator ability consumes the next digit as its target.
  if (command.action === 'DIGIT' && !context.state.operator.armed) route(context, command.value);
  if (command.action === 'GARRISON') garrison(context);
  if (command.action === 'RECALL') recall(context);
}

/** Squad routing between sectors and garrison management. */
export function registerRouting(context: MechanicContext): void {
  context.bus.on('command', (command) => handle(context, command));
  context.bus.on('tick', () => {
    if (context.state.squad.transitTicks > 0) context.state.squad.transitTicks--;
  });
}
