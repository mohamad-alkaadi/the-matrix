import { BANDWIDTH } from '../config/operator.ts';
import { seconds } from '../config/simulation.ts';
import { addLog, findSector, isLive } from '../entities/stateOps.ts';
import type { PlayerCommand } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Ability } from '../types/state.ts';

const ABILITY_KEYS: Partial<Record<PlayerCommand['action'], Ability>> = {
  SCRAMBLE: 'scramble', HARDLINE: 'hardline',
};

function arm(context: MechanicContext, ability: Ability): void {
  const { operator } = context.state;
  if (operator.bandwidth < BANDWIDTH.cost[ability]) {
    operator.armed = null;
    addLog(context.state, `Not enough bandwidth for ${ability} (${BANDWIDTH.cost[ability]} needed).`);
    return;
  }
  operator.armed = ability;
  operator.armTicks = seconds(BANDWIDTH.armSeconds);
}

function fire(context: MechanicContext, ability: Ability, digit: number): void {
  const sectorId = digit === 0 ? 10 : digit;
  if (!findSector(context.state, sectorId)) {
    addLog(context.state, `There is no sector ${sectorId}.`);
    return;
  }
  const request = { ability, sectorId, accepted: false };
  context.bus.emit('abilityTargeted', request);
  if (request.accepted) context.state.operator.bandwidth -= BANDWIDTH.cost[ability];
}

function handle(context: MechanicContext, command: PlayerCommand): void {
  if (!isLive(context.state)) return;
  const { operator } = context.state;
  const ability = ABILITY_KEYS[command.action];
  if (ability) {
    arm(context, ability);
    return;
  }
  const { armed } = operator;
  operator.armed = null;
  if (armed && command.action === 'DIGIT') fire(context, armed, command.value);
}

function regenerate(context: MechanicContext, dt: number): void {
  const { operator, phase } = context.state;
  if (phase !== 'running') return;
  operator.bandwidth = Math.min(BANDWIDTH.max, operator.bandwidth + BANDWIDTH.regenPerSecond * dt);
  if (operator.armed && --operator.armTicks <= 0) operator.armed = null;
}

/** The regenerating Bandwidth meter and the "ability, then sector" key chord. */
export function registerBandwidth(context: MechanicContext): void {
  context.bus.on('command', (command) => handle(context, command));
  context.bus.on('tick', ({ dt }) => regenerate(context, dt));
}
