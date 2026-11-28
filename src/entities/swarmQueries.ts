import { SWARM } from '../config/endgame.ts';
import type { Anomaly, SimulationState } from '../types/state.ts';

export type Protection = 'shield' | 'escort' | 'none';

export function isShield(anomaly: Anomaly | null): boolean {
  if (!anomaly) return false;
  if (anomaly.tier === 'prime') return true;
  return anomaly.tier === 'standard' && anomaly.power >= SWARM.shieldPower;
}

/** Followers beside an on-grid, settled leader. */
export function escortCount(state: SimulationState): number {
  const { squad } = state;
  if (squad.sectorId === 0 || squad.transitTicks > 0) return 0;
  let count = 0;
  for (const m of squad.members) {
    if (!m.isLeader && !m.garrisoned && m.sectorId === squad.sectorId) count++;
  }
  return count;
}

export function protectionLevel(state: SimulationState): Protection {
  if (isShield(state.anomaly)) return 'shield';
  return escortCount(state) >= SWARM.escortsRequired ? 'escort' : 'none';
}
