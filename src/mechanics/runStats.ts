import { DEBRIEF } from '../config/debrief.ts';
import type { SimulationEventMap } from '../types/events.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { SimulationState } from '../types/state.ts';

function keep<T>(list: T[], record: T): void {
  list.push(record);
  if (list.length > DEBRIEF.maxRecords) list.shift();
}

function recordCandidate(state: SimulationState, event: SimulationEventMap['candidateRevealed']): void {
  const { candidates } = state.stats;
  const { id, intelligence, capability } = event.entity;
  if (candidates.some((c) => c.entityId === id)) return;
  keep(candidates, { entityId: id, sectorId: event.sectorId, intelligence, capability });
}

function recordAnomaly(state: SimulationState, event: SimulationEventMap['anomalyManifest']): void {
  const entityId = state.anomaly?.entityId ?? 0;
  const power = state.anomaly?.power ?? 0;
  keep(state.stats.anomalies, { entityId, sectorId: event.sectorId, tier: event.tier, power, fate: '' });
}

/** Only one anomaly exists at a time, so the newest record is the one lost. */
function recordFate(state: SimulationState, event: SimulationEventMap['anomalyDestroyed']): void {
  const latest = state.stats.anomalies.at(-1);
  if (!latest) return;
  latest.fate = event.reason;
  latest.power = event.power;
}

function sample(state: SimulationState): void {
  const { stats } = state;
  stats.peakDisruption = Math.max(stats.peakDisruption, 100 - state.stability);
  if (state.phase === 'running') stats.survivedTicks++;
}

function countDefeat(state: SimulationState): void {
  state.stats.agentsDefeated++;
}

/** Collects the facts shown in the end-of-run debrief. */
export function registerRunStats(context: MechanicContext): void {
  const { bus, state } = context;
  // The context's state object survives restarts, so it is safe to capture.
  bus.on('tick', () => sample(state));
  bus.on('agentDefeated', () => countDefeat(state));
  bus.on('agentAbsorbed', () => countDefeat(state));
  bus.on('smithProtocolStart', () => {
    state.stats.smithReached = true;
  });
  bus.on('candidateRevealed', (event) => recordCandidate(state, event));
  bus.on('anomalyManifest', (event) => recordAnomaly(state, event));
  bus.on('anomalyDestroyed', (event) => recordFate(state, event));
}
