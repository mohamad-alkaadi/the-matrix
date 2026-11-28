import { WORLD_HEIGHT } from '../config/simulation.ts';
import type { MechanicContext } from '../types/mechanic.ts';

/** Starts a payphone ringing in the squad's sector, replacing any earlier one. */
export function ringPayphone(context: MechanicContext, column: number, ticks: number): void {
  const { squad } = context.state;
  squad.payphone = {
    sectorId: squad.sectorId, column, ticks, y: Math.floor(context.rng() * WORLD_HEIGHT),
  };
}
