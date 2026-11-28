/** Operator abilities driven from the command view. */
export const BANDWIDTH = {
  max: 100,
  start: 100,
  regenPerSecond: 2,
  /** How long an ability key waits for its sector digit. */
  armSeconds: 3,
  cost: { scramble: 40, hardline: 60 },
} as const;

export const SCRAMBLE = {
  seconds: 5,
  /** Blinded Agents lurch in a random direction this often. */
  stepSeconds: 0.25,
} as const;

export const HARDLINE = {
  /** Columns between the leader and an emergency payphone. */
  minDistance: 3,
  maxDistance: 6,
  bonusSeconds: 5,
} as const;
