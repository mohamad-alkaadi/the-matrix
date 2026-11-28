import type { Entity } from '../types/entity.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';

const movePayload = { sectorId: 0, entityId: 0, from: 0, to: 0 };

/** Exchanges two columns so that array index and entity column stay identical. */
export function swapColumns(context: MechanicContext, sector: Sector, entity: Entity, to: number): boolean {
  const other = sector.entities[to];
  if (!other || other === entity) return false;
  const from = entity.column;
  sector.entities[to] = entity;
  sector.entities[from] = other;
  entity.column = to;
  other.column = from;
  Object.assign(movePayload, { sectorId: sector.id, entityId: entity.id, from, to });
  context.bus.emit('entityMove', movePayload);
  return true;
}
