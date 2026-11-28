import { RADAR } from '../config/radar.ts';
import { leaderEntity } from '../entities/squadQueries.ts';
import { findSector } from '../entities/stateOps.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Sector } from '../types/state.ts';

function heatAt(sector: Sector, column: number): number {
  let nearest: number = RADAR.range;
  for (const e of sector.entities) {
    if (e.hiddenCandidate) nearest = Math.min(nearest, Math.abs(e.column - column));
  }
  return 1 - nearest / RADAR.range;
}

function accelerate(sector: Sector, column: number, heat: number): void {
  const from = Math.max(0, column - RADAR.spread);
  const to = Math.min(sector.entities.length - 1, column + RADAR.spread);
  for (let x = from; x <= to; x++) {
    const entity = sector.entities[x];
    if (entity && x !== column) entity.speedScale *= 1 + heat * RADAR.maxBoost;
  }
}

function sweep(context: MechanicContext): void {
  for (const sector of context.state.sectors) sector.radarHeat = 0;
  const leader = leaderEntity(context.state);
  const sector = findSector(context.state, context.state.squad.sectorId);
  if (!leader || !sector) return;
  sector.radarHeat = heatAt(sector, leader.column);
  accelerate(sector, leader.column, sector.radarHeat);
}

/** Hot/Cold radar: rain around the leader speeds up near a hidden candidate. */
export function registerRadar(context: MechanicContext): void {
  context.bus.on('tick', () => sweep(context));
}
