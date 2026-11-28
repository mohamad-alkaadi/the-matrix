import { STARTING_PROFILES } from '../config/rebels.ts';
import { relocateSquad } from '../entities/squadOps.ts';
import { addLog, findSector } from '../entities/stateOps.ts';
import type { PlayerCommand } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';

function chooseProfile(context: MechanicContext, digit: number): void {
  const profile = STARTING_PROFILES[digit - 1];
  if (!profile) return;
  const { state } = context;
  const { name, stealth, noise, capability } = profile;
  state.squad.members.push({
    id: state.nextMemberId++, name, stealth, noise, capability,
    sectorId: 0, garrisoned: false, isLeader: true,
  });
  state.phase = 'chooseSector';
}

function deploy(context: MechanicContext, digit: number): void {
  const sectorId = digit === 0 ? 10 : digit;
  if (!findSector(context.state, sectorId)) return;
  relocateSquad(context, sectorId);
  context.state.phase = 'running';
  addLog(context.state, `${context.state.squad.members[0]?.name} deployed into sector ${sectorId}.`);
}

function handle(context: MechanicContext, command: PlayerCommand): void {
  const { state } = context;
  if (command.action === 'PAUSE' && state.phase === 'running') state.paused = !state.paused;
  if (command.action !== 'DIGIT') return;
  if (state.phase === 'chooseProfile') chooseProfile(context, command.value);
  else if (state.phase === 'chooseSector') deploy(context, command.value);
}

/** Starting roster: pick one of five operators, then a sector. Also owns pause. */
export function registerSetup(context: MechanicContext): void {
  context.bus.on('command', (command) => handle(context, command));
}
