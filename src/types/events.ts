import type { Entity } from './entity.ts';
import type { AnomalyTier } from './state.ts';

export type Action =
  | 'LEFT' | 'RIGHT' | 'SPRINT' | 'HOLD' | 'SCAN' | 'RELEASE'
  | 'EXTRACT' | 'GARRISON' | 'RECALL' | 'PAUSE' | 'RESTART' | 'QUIT' | 'DIGIT';

export interface PlayerCommand {
  action: Action;
  /** Digit value for DIGIT (0 means ten), otherwise 0. */
  value: number;
}

/** Payload objects may be reused between emits: never retain a reference. */
export interface SimulationEventMap {
  tick: { tick: number; dt: number };
  command: PlayerCommand;
  entityMove: { sectorId: number; entityId: number; from: number; to: number };
  freezeScan: { sectorId: number; column: number };
  recruitAttempt: { sectorId: number; entity: Entity; resolved: boolean };
  agentCollision: { sectorId: number; agent: Entity; target: Entity };
  anomalyManifest: { sectorId: number; tier: AnomalyTier };
  stabilityThreshold: { stability: number; threshold: number; falling: boolean };
  sectorCollapsed: { sectorId: number };
  smithProtocolStart: { stability: number };
  agentDefeated: { sectorId: number };
  /** The last rebel is gone. */
  squadWiped: { reason: string };
}
