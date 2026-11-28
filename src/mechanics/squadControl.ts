import { SQUAD } from '../config/rebels.ts';
import { seconds } from '../config/simulation.ts';
import { swapColumns } from '../entities/sectorOps.ts';
import { findMember, isTravelling, leaderEntity } from '../entities/squadQueries.ts';
import { findSector, isLive } from '../entities/stateOps.ts';
import type { PlayerCommand } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';

function moveLeader(context: MechanicContext, direction: number): void {
  const entity = leaderEntity(context.state);
  const sector = findSector(context.state, context.state.squad.sectorId);
  if (!entity || !sector) return;
  context.state.squad.holding = false;
  swapColumns(context, sector, entity, entity.column + direction);
}

function handle(context: MechanicContext, command: PlayerCommand): void {
  if (!isLive(context.state)) return;
  const { squad } = context.state;
  if (command.action === 'LEFT') moveLeader(context, -1);
  if (command.action === 'RIGHT') moveLeader(context, 1);
  if (command.action === 'HOLD') squad.holding = !squad.holding;
  if (command.action === 'SPRINT') {
    squad.holding = false;
    squad.sprintTicks = seconds(SQUAD.sprintSeconds);
  }
}

/** Applies hold-in-place and sprint to the travelling rebels' rain columns. */
function applyPosture(context: MechanicContext): void {
  const { squad } = context.state;
  const sector = findSector(context.state, squad.sectorId);
  if (!sector) return;
  for (const entity of sector.entities) {
    const member = entity.memberId > 0 ? findMember(squad, entity.memberId) : undefined;
    if (!member || !isTravelling(member)) continue;
    if (squad.holding) entity.held = true;
    else if (squad.sprintTicks > 0) entity.speedScale *= SQUAD.sprintScale;
  }
  if (squad.sprintTicks > 0) squad.sprintTicks--;
}

export function registerSquadControl(context: MechanicContext): void {
  context.bus.on('command', (command) => handle(context, command));
  context.bus.on('tick', () => applyPosture(context));
}
