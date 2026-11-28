import type { Entity } from './entity.ts';
import type { Ability, AnomalyTier } from './state.ts';

export type Action =
  | 'LEFT' | 'RIGHT' | 'SPRINT' | 'HOLD' | 'SCAN' | 'RELEASE'
  | 'EXTRACT' | 'SCRAMBLE' | 'HARDLINE' | 'SHOCKWAVE' | 'GARRISON' | 'RECALL' | 'PAUSE' | 'RESTART' | 'QUIT' | 'DIGIT';

export interface PlayerCommand {
  action: Action;
  /** Digit value for DIGIT (0 means ten), otherwise 0. */
  value: number;
}

/** Payload objects may be reused between emits: never retain a reference. */
export interface SimulationEventMap {
  tick: { tick: number; dt: number };
  command: PlayerCommand;
  /** An ability mechanic sets `accepted` once it takes effect and may be charged. */
  abilityTargeted: { ability: Ability; sectorId: number; accepted: boolean };
  entityMove: { sectorId: number; entityId: number; from: number; to: number };
  freezeScan: { sectorId: number; column: number };
  recruitAttempt: { sectorId: number; entity: Entity; resolved: boolean };
  agentCollision: { sectorId: number; agent: Entity; target: Entity };
  anomalyManifest: { sectorId: number; tier: AnomalyTier };
  anomalyDestroyed: { sectorId: number; reason: string; power: number };
  stabilityThreshold: { stability: number; threshold: number; falling: boolean };
  sectorCollapsed: { sectorId: number };
  smithProtocolStart: { stability: number };
  agentDefeated: { sectorId: number };
  /** The anomaly itself destroyed an Agent, by clash or shockwave. */
  agentAbsorbed: { sectorId: number };
  sectorLimbo: { sectorId: number };
  squadRouted: { from: number; to: number };
  candidateRevealed: { sectorId: number; entity: Entity };
  /** The leader has fallen with no teammate left; ends the run unless resolved. */
  squadWiped: { reason: string; resolved: boolean };
}
