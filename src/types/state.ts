import type { Entity } from './entity.ts';
import type { PursuitState } from './pursuit.ts';
import type { RunStats } from './stats.ts';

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
  /** Remaining Signal Scramble time. */
  scrambleTicks: number;
  /** Remaining Code Shockwave freeze on this sector's Agents. */
  shockTicks: number;
  /** Biometric tell frame shown in the sector window; 0 means none. */
  tell: number;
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
  /** Set on the member that represents The One once it leads the squad. */
  isOne?: boolean;
}

/** A ringing exit line in one sector's rain. */
export interface Payphone {
  sectorId: number;
  column: number;
  /** World height of the glyph, in [0, WORLD_HEIGHT). */
  y: number;
  ticks: number;
}

export interface Squad {
  members: Member[];
  /** Sector of the travelling squad (leader and followers); 0 means off-grid. */
  sectorId: number;
  trace: number;
  lockdownTicks: number;
  payphone: Payphone | null;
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
  /** Bit per sector id whose fall into Limbo this anomaly already felt. */
  decodedMask: number;
  /** Highest power that defeated Agents can lift a Standard Neo to. */
  agentCeiling: number;
  /** Growth witnessed so far; drives the live signal state. */
  resonance: number;
  shockwaveUnlocked: boolean;
  shockwaveCooldown: number;
}

export interface SmithState {
  active: boolean;
  siegeTicks: number;
  spawnTicks: number;
  assaultTicks: number;
}

export type Ability = 'scramble' | 'hardline';

export interface Operator {
  /** 0..100. */
  bandwidth: number;
  /** Ability waiting for a sector digit. */
  armed: Ability | null;
  armTicks: number;
}

export interface SimulationState {
  tick: number;
  phase: Phase;
  paused: boolean;
  sectors: Sector[];
  squad: Squad;
  operator: Operator;
  anomaly: Anomaly | null;
  discovery: number;
  /** Global stability, 0..100. */
  stability: number;
  wallPressed: boolean;
  smith: SmithState;
  pursuit: PursuitState;
  stats: RunStats;
  log: string[];
  outcome: string;
  nextEntityId: number;
  nextMemberId: number;
}
