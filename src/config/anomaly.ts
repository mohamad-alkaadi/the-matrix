import type { AnomalyTier } from '../types/state.ts';

export interface TierRules {
  label: string;
  startPower: number;
  maxPower: number;
  winBase: number;
  winPerPower: number;
  gain: number;
  loss: number;
}

/** The only identity shown for any anomaly until the debrief. */
export const UNVERIFIED_LABEL = 'UNVERIFIED';

export const TIERS: Readonly<Record<AnomalyTier, TierRules>> = {
  falseProphet: { label: 'False Prophet', startPower: 75, maxPower: 79, winBase: 0.9, winPerPower: 0, gain: 2, loss: 8 },
  standard: { label: 'Standard Neo', startPower: 20, maxPower: 100, winBase: 0.5, winPerPower: 0.0045, gain: 0, loss: 2 },
  prime: { label: 'PRIME NEO', startPower: 100, maxPower: 100, winBase: 1, winPerPower: 0, gain: 0, loss: 0 },
};

export type SignalState = 'DORMANT' | 'RISING' | 'SURGING' | 'AWAKENED [F]';

/**
 * Resonance needed for each live signal. Resonance counts what the anomaly has
 * witnessed, never its power, so a starting number cannot give away a tier.
 * Only an unlocked Code Shockwave reads AWAKENED.
 */
export const SIGNAL = { risingAt: 10, surgingAt: 40 } as const;

export const ANOMALY = {
  primeChance: 0.005,
  falseProphetChance: 0.35,
  discoveryBasePerSecond: 0.8,
  discoveryPerTeammatePerSecond: 0.6,
  clashSeconds: 5,
  siegeClashSeconds: 3,
  distortRadius: 3,
  distortPulseSeconds: 0.5,
  /** Standard Neo needs this much power to survive past the wall. */
  breachPower: 80,
} as const;
