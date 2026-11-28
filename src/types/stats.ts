import type { AnomalyTier } from './state.ts';

export interface AnomalyRecord {
  entityId: number;
  sectorId: number;
  tier: AnomalyTier;
  /** How it left the grid; empty while it is still there. */
  fate: string;
}

/** A mind the player's scan once revealed in gold. */
export interface CandidateRecord {
  entityId: number;
  sectorId: number;
  intelligence: number;
  capability: number;
}

export interface RunStats {
  survivedTicks: number;
  /** Highest global disruption reached, 0..100. */
  peakDisruption: number;
  agentsDefeated: number;
  smithReached: boolean;
  anomalies: AnomalyRecord[];
  candidates: CandidateRecord[];
}
