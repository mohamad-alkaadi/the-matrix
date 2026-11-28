export const AGENTS = {
  initialPerSector: 1,
  maxPerSector: 3,
  /** One extra agent is allowed per this much sector disruption. */
  disruptionPerExtra: 30,
  spawnChancePerSecond: 0.08,
  stepSeconds: 0.9,
  smithStepSeconds: 0.55,
  burstSeconds: 0.7,
  burstScale: 4,
  cooldownSeconds: 6,
  /** Squad trace at which agents start hunting the travelling squad. */
  huntTrace: 25,
  wanderChance: 0.35,
} as const;

export const COMBAT = {
  baseWin: 0.2,
  winPerCapability: 0.007,
  winTrace: 8,
  lossTrace: 30,
  garrisonLossChance: 0.5,
} as const;

export const DETECTION = {
  tracePerNoise: 0.05,
  stealthDamping: 0.5,
  holdDecayPerSecond: 1.5,
  sprintPerSecond: 4,
  offGridDecayPerSecond: 10,
  siegeMultiplier: 1.6,
  lockdownBaseSeconds: 25,
  lockdownPerNoiseSeconds: 0.15,
  lockdownMinSeconds: 6,
  extractSeconds: 4,
  traceAfterCapture: 50,
} as const;
