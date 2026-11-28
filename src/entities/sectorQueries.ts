import { STATUS } from '../config/status.ts';
import type { Entity } from '../types/entity.ts';
import type { Rng } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';
import { randomInt } from './random.ts';

/** An ordinary population column that mechanics may repurpose. */
export function isCivilian(entity: Entity): boolean {
  return entity.status === STATUS.human || entity.status === STATUS.limbo;
}

export function findEntity(sector: Sector, entityId: number): Entity | undefined {
  for (const entity of sector.entities) if (entity.id === entityId) return entity;
  return undefined;
}

export function findMemberEntity(sector: Sector, memberId: number): Entity | undefined {
  for (const entity of sector.entities) if (entity.memberId === memberId) return entity;
  return undefined;
}

/** First civilian at or after a random column, wrapping around. */
export function randomCivilian(sector: Sector, rng: Rng): Entity | undefined {
  const width = sector.entities.length;
  const start = randomInt(rng, 0, width - 1);
  for (let i = 0; i < width; i++) {
    const entity = sector.entities[(start + i) % width];
    if (entity && isCivilian(entity)) return entity;
  }
  return undefined;
}

export function countAgents(sector: Sector, smith: boolean): number {
  let count = 0;
  for (const e of sector.entities) if (e.status === STATUS.agent && e.isSmith === smith) count++;
  return count;
}
