export const RADAR = {
  /** Column distance at which the radar starts warming up. */
  range: 12,
  /** Columns on each side of the leader whose rain accelerates. */
  spread: 5,
  maxBoost: 2.5,
  scanRange: 2,
  revealSeconds: 10,
  missSeconds: 0.8,
  missTrace: 4,
} as const;

export const RECRUITMENT = {
  /** Candidates below this intelligence are unstable. */
  unstableIntelligence: 5,
  agentSnapChance: 0.92,
  joinChance: 0.7,
  agentSnapTrace: 20,
} as const;
