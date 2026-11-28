/** Disruption rates are in sector disruption points per second. */
export const DISRUPTION = {
  leader: 0.5,
  perCapability: 0.008,
  anomalyLocal: 1.5,
  anomalyGlobal: 1.2,
  autoRecovery: 0.35,
  /** Faster repair once no rebel remains, so it can be watched. */
  observerRecovery: 1.5,
  limboEnter: 60,
  limboExit: 50,
  limboConvertPerSecond: 4,
  limboSpeedScale: 0.35,
  collapseAt: 100,
  collapseClear: 95,
} as const;

export const WALL = {
  /** Global disruption held here unless a qualified anomaly breaches it. */
  ceiling: 79,
  /** The wall re-arms once disruption falls below this. */
  rearm: 75,
  stabilityThreshold: 20,
} as const;

export const SMITH = {
  siegeSeconds: 45,
  initialPerSector: 3,
  maxPerSector: 8,
  spawnSeconds: 2,
  recoveryPerSmith: 0.06,
  /** Sector disruption at or above this counts as 0% stability. */
  victoryDisruption: 99.5,
} as const;

/**
 * Until victory the swarm assaults the squad. A shielding anomaly stops every
 * assault, escorts stop most of them, and otherwise each one claims a rebel.
 */
export const SWARM = {
  assaultSeconds: 5,
  /** A Standard Neo needs this much power to shield the squad. */
  shieldPower: 85,
  /** Followers travelling with an on-grid leader needed to count as protection. */
  escortsRequired: 2,
  escortBreachChance: 0.35,
  /** The siege weakens The One's odds and sharpens its losses. */
  anomalyOddsPenalty: 0.2,
  anomalyLossMultiplier: 3,
} as const;
