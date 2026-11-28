/** Numeric status codes; values are declared in src/config/status.ts. */
export type EntityStatus = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** One rain column. Entities are mutated in place for the whole session. */
export interface Entity {
  id: number;
  column: number;
  y: number;
  speed: number;
  status: EntityStatus;
  glyph: number;
  intelligence: number;
  capability: number;
  /** Recruitable but not yet revealed by a freeze scan. */
  hiddenCandidate: boolean;
  /** Squad member occupying this column, or 0. */
  memberId: number;
  isSmith: boolean;
  /** A high-alert Agent crossing between sector windows; pursuit drives it. */
  alert: boolean;
  /** Per-tick movement modifiers, reset by the engine before mechanics run. */
  speedScale: number;
  held: boolean;
  /** Agent timers, in ticks. */
  stepTicks: number;
  burstTicks: number;
  cooldownTicks: number;
}
