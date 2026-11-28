import type { Entity } from './entity.ts';

export type Phase = 'chooseProfile' | 'chooseSector' | 'running' | 'won' | 'observer';

export type AnomalyTier = 'falseProphet' | 'standard' | 'prime';

export interface Sector {
  id: number;
  /** Index in this array always equals the entity's column. */
  entities: Entity[];
  /** 0..100. Local stability is 100 - disruption. */
  disruption: number;
  /** Net disruption change accumulated by mechanics during the current tick. */
  flux: number;
  limbo: boolean;
  collapsed: boolean;
  scanFreezeTicks: number;
  radarHeat: number;
  /** Agent alarm level raised by rebel victories. */
  escalation: number;
}

export interface RebelProfile {
  name: string;
  title: string;
  /** 0..1, dampens detection. */
  stealth: number;
  noise: number;
  capability: number;
}

export interface Member {
  id: number;
  name: string;
  stealth: number;
  noise: number;
  capability: number;
  /** 0 means off-grid. */
  sectorId: number;
  garrisoned: boolean;
  isLeader: boolean;
}

export interface Squad {
  members: Member[];
  /** Sector of the travelling squad (leader and followers); 0 means off-grid. */
  sectorId: number;
  trace: number;
  lockdownTicks: number;
  extractTicks: number;
  transitTicks: number;
  sprintTicks: number;
  holding: boolean;
  /** Entity id of the revealed gold candidate, or 0. */
  pendingTargetId: number;
}

export interface Anomaly {
  tier: AnomalyTier;
  power: number;
  sectorId: number;
  entityId: number;
  clashTicks: number;
}

export interface SmithState {
  active: boolean;
  siegeTicks: number;
  spawnTicks: number;
  assaultTicks: number;
}

export interface SimulationState {
  tick: number;
  phase: Phase;
  paused: boolean;
  sectors: Sector[];
  squad: Squad;
  anomaly: Anomaly | null;
  discovery: number;
  /** Global stability, 0..100. */
  stability: number;
  wallPressed: boolean;
  smith: SmithState;
  log: string[];
  outcome: string;
  nextEntityId: number;
  nextMemberId: number;
}
