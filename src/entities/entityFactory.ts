import { RAIN, WORLD_HEIGHT } from '../config/simulation.ts';
import { STATUS } from '../config/status.ts';
import type { Entity } from '../types/entity.ts';
import type { Rng } from '../types/mechanic.ts';
import type { SimulationState } from '../types/state.ts';
import { randomInt } from './random.ts';

export function createHuman(state: SimulationState, column: number, rng: Rng): Entity {
  return {
    id: state.nextEntityId++,
    column,
    y: rng() * WORLD_HEIGHT,
    speed: randomInt(rng, RAIN.minSpeed, RAIN.maxSpeed),
    status: STATUS.human,
    glyph: randomInt(rng, 0, 255),
    intelligence: 0,
    capability: 0,
    hiddenCandidate: false,
    memberId: 0,
    isSmith: false,
    alert: false,
    speedScale: 1,
    held: false,
    stepTicks: 0,
    burstTicks: 0,
    cooldownTicks: 0,
  };
}

/** The old identity vanishes and a fresh human takes over the same column. */
export function resetToCivilian(state: SimulationState, entity: Entity, rng: Rng): void {
  const y = entity.y;
  Object.assign(entity, createHuman(state, entity.column, rng));
  entity.y = y;
}

export function turnIntoAgent(entity: Entity, smith: boolean): void {
  entity.status = STATUS.agent;
  entity.isSmith = smith;
  entity.alert = false;
  entity.hiddenCandidate = false;
  entity.memberId = 0;
  entity.stepTicks = 0;
  entity.burstTicks = 0;
  entity.cooldownTicks = 0;
}
