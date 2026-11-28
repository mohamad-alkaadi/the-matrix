import { SQUAD } from '../config/rebels.ts';
import { removeMember } from '../entities/squadOps.ts';
import { rosterSize } from '../entities/squadQueries.ts';
import { addLog } from '../entities/stateOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';

/** The newest recruit gives up their slot; the leader never does. */
function makeRoom(context: MechanicContext): void {
  const { members } = context.state.squad;
  while (rosterSize(context.state) > SQUAD.maxMembers) {
    const newest = members.at(-1);
    if (!newest || newest.isLeader) return;
    removeMember(context, newest);
    addLog(context.state, `${newest.name} stepped down: The One takes a squad slot.`);
  }
}

/** The One counts toward the squad cap, even when it appears to a full squad. */
export function registerRosterLimit(context: MechanicContext): void {
  context.bus.on('anomalyManifest', () => makeRoom(context));
}
