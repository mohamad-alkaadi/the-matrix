/** Disruption rates are in sector disruption points per second. */
export const DISRUPTION = {
  leader: 0.5,
  perCapability: 0.008,
  anomalyLocal: 1.5,
  anomalyGlobal: 1.2,
  autoRecovery: 0.35,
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
  siegeSeconds: 60,
  initialPerSector: 2,
  maxPerSector: 6,
  spawnSeconds: 3,
  recoveryPerSmith: 0.04,
  /** Sector disruption at or above this counts as 0% stability. */
  victoryDisruption: 99.5,
} as const;
