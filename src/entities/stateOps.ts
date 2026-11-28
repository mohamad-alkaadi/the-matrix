import { LOG_LIMIT } from '../config/simulation.ts';
import type { Sector, SimulationState } from '../types/state.ts';

export function addLog(state: SimulationState, message: string): void {
  state.log.push(message);
  if (state.log.length > LOG_LIMIT) state.log.shift();
}

export function endSimulation(state: SimulationState, phase: 'won' | 'observer', reason: string): void {
  state.phase = phase;
  state.paused = false;
  state.outcome = reason;
  addLog(state, reason);
}

export function findSector(state: SimulationState, sectorId: number): Sector | undefined {
  return state.sectors[sectorId - 1];
}

/** Whether the world still evolves: play, or watching it repair itself. */
export function isUnfolding(state: SimulationState): boolean {
  return state.phase === 'running' || state.phase === 'observer';
}

export function isLive(state: SimulationState): boolean {
  return state.phase === 'running' && !state.paused;
}
