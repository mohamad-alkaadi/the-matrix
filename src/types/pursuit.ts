export type PursuitStage = 'idle' | 'exit' | 'transit' | 'enter';

/** One pooled boundary crossing; slots are reused, never reallocated. */
export interface Pursuer {
  stage: PursuitStage;
  fromId: number;
  toId: number;
  entityId: number;
  smith: boolean;
  /** +1 leaves by the right edge and enters by the left; -1 is the mirror. */
  direction: 1 | -1;
  /** Linger or transit countdown. */
  ticks: number;
  /** Columns still to run inward after arriving. */
  steps: number;
}

export interface PursuitState {
  runners: Pursuer[];
  /** Ticks until the next Smith cascade crossing. */
  cascadeTicks: number;
}
