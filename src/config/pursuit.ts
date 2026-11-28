/** Agents crossing between sector windows. */
export const PURSUIT = {
  /** Size of the reused crossing pool. */
  maxRunners: 6,
  /** Agents that chase one squad jump. */
  perJump: 2,
  /** How long a runner stays visible on a boundary column. */
  edgeSeconds: 0.3,
  /** Time spent between the two windows. */
  gapSeconds: 0.4,
  /** Columns a runner dashes inward before hunting normally. */
  entryColumns: 8,
  cascadeSeconds: 4,
  speedScale: 3,
  /** Frame status code for a runner; follows the entity status codes. */
  renderCode: 7,
} as const;
