import type { MechanicContext } from '../types/mechanic.ts';
import type { Member, Squad } from '../types/state.ts';
import { removeMember } from './squadOps.ts';
import { addLog } from './stateOps.ts';

/** The loudest teammate of the preferred kind, else the loudest of the other. */
export function pickCasualty(squad: Squad, preferGuards: boolean): Member | undefined {
  let pick: Member | undefined;
  let best = -1;
  for (const m of squad.members) {
    if (m.isLeader) continue;
    const score = m.noise + (m.garrisoned === preferGuards ? 1000 : 0);
    if (score > best) [pick, best] = [m, score];
  }
  return pick;
}

/** Teammates always fall before the leader; a leader with none left ends the run. */
export function takeCasualty(
  context: MechanicContext,
  preferGuards: boolean,
  cause: string,
): void {
  const member = pickCasualty(context.state.squad, preferGuards);
  if (!member) {
    context.bus.emit('squadWiped', { reason: `${cause}: your leader is gone.`, resolved: false });
    return;
  }
  removeMember(context, member);
  addLog(context.state, `${cause}: ${member.name} was lost.`);
}
