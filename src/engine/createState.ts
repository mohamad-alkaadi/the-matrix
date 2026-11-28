import { CANDIDATES } from '../config/rebels.ts';
import { AGENTS } from '../config/agents.ts';
import { BANDWIDTH } from '../config/operator.ts';
import { PURSUIT } from '../config/pursuit.ts';
import { SECTOR_WIDTH } from '../config/simulation.ts';
import { seedCandidate } from '../entities/candidateOps.ts';
import { createHuman, turnIntoAgent } from '../entities/entityFactory.ts';
import { randomCivilian } from '../entities/sectorQueries.ts';
import type { Rng } from '../types/mechanic.ts';
import type { Pursuer, PursuitState } from '../types/pursuit.ts';
import type { RunStats } from '../types/stats.ts';
import type { Sector, SimulationState, Squad } from '../types/state.ts';

export function emptySquad(): Squad {
  return {
    members: [], sectorId: 0, trace: 0, lockdownTicks: 0, payphone: null,
    transitTicks: 0, sprintTicks: 0, holding: false, pendingTargetId: 0,
  };
}

function createPursuit(): PursuitState {
  const runners = Array.from({ length: PURSUIT.maxRunners }, (): Pursuer => ({
    stage: 'idle', fromId: 0, toId: 0, entityId: 0, smith: false, direction: 1, ticks: 0, steps: 0,
  }));
  return { runners, cascadeTicks: 0 };
}

function createStats(): RunStats {
  return {
    survivedTicks: 0, peakDisruption: 0, agentsDefeated: 0, smithReached: false,
    anomalies: [], candidates: [],
  };
}

function emptyState(): SimulationState {
  return {
    tick: 0, phase: 'chooseProfile', paused: false, sectors: [], squad: emptySquad(),
    operator: { bandwidth: BANDWIDTH.start, armed: null, armTicks: 0 },
    anomaly: null, discovery: 0, stability: 100, wallPressed: false,
    smith: { active: false, siegeTicks: 0, spawnTicks: 0, assaultTicks: 0 },
    pursuit: createPursuit(), stats: createStats(),
    log: [], outcome: '', nextEntityId: 1, nextMemberId: 1,
  };
}

function createSector(state: SimulationState, id: number, rng: Rng): Sector {
  const entities = Array.from({ length: SECTOR_WIDTH }, (_, x) => createHuman(state, x, rng));
  const sector: Sector = {
    id, entities, disruption: 0, flux: 0, limbo: false,
    collapsed: false, scanFreezeTicks: 0, radarHeat: 0, escalation: 0,
    scrambleTicks: 0, shockTicks: 0, tell: 0,
  };
  for (let i = 0; i < AGENTS.initialPerSector; i++) {
    const agent = randomCivilian(sector, rng);
    if (agent) turnIntoAgent(agent, false);
  }
  for (let i = 0; i < CANDIDATES.perSector; i++) seedCandidate(sector, rng);
  return sector;
}

export function createState(sectorCount: number, rng: Rng): SimulationState {
  const state = emptyState();
  for (let id = 1; id <= sectorCount; id++) state.sectors.push(createSector(state, id, rng));
  return state;
}
