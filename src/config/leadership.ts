/** The One as squad leader, after the starting leader falls. */
export const LEADERSHIP = {
  name: 'The One',
  stealth: 0.5,
  noise: 20,
  capability: 100,
  /** Trace is capped here at the handover so a lockdown cannot restart at once. */
  transferTrace: 50,
  /** Power lost when a casualty falls on The One with no teammate to take it. */
  casualtyPowerLoss: 25,
} as const;
