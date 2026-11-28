import { createState, emptySquad } from '../engine/createState.ts';
import { destroyAnomaly } from '../entities/anomalyOps.ts';
import { resetToCivilian } from '../entities/entityFactory.ts';
import { releasePending, withdrawMember } from '../entities/squadOps.ts';
import { endSimulation } from '../entities/stateOps.ts';
import type { PlayerCommand } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';

function calmSector(context: MechanicContext, sector: Sector): void {
  sector.scanFreezeTicks = 0;
  sector.escalation = 0;
  sector.scrambleTicks = 0;
  sector.shockTicks = 0;
  sector.tell = 0;
  for (const entity of sector.entities) {
    if (entity.isSmith) resetToCivilian(context.state, entity, context.rng);
  }
}

/** Removes every disruption source so Auto-Recovery can repair the Matrix. */
function enter(context: MechanicContext, reason: string): void {
  const { state } = context;
  if (state.phase !== 'running') return;
  releasePending(context);
  for (const member of state.squad.members) withdrawMember(context, member);
  state.squad = emptySquad();
  destroyAnomaly(context, 'faded as the resistance ended');
  state.smith.active = false;
  for (const sector of state.sectors) calmSector(context, sector);
  endSimulation(state, 'observer', reason);
}

function restart(context: MechanicContext, command: PlayerCommand): void {
  const { state, rng } = context;
  const over = state.phase === 'observer' || state.phase === 'won';
  if (command.action !== 'RESTART' || !over) return;
  Object.assign(state, createState(state.sectors.length, rng));
}

/** Once the squad is wiped out, input is locked to restarting or quitting. */
export function registerObserver(context: MechanicContext): void {
  context.bus.on('squadWiped', ({ reason, resolved }) => {
    if (!resolved) enter(context, reason);
  });
  context.bus.on('command', (command) => restart(context, command));
}
