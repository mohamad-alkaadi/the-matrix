import { ANOMALY, SIGNAL, TIERS, UNVERIFIED_LABEL, type SignalState } from '../config/anomaly.ts';
import { NEO_PROGRESSION } from '../config/progression.ts';
import { STATUS } from '../config/status.ts';
import type { MechanicContext } from '../types/mechanic.ts';
import type { Anomaly, AnomalyTier } from '../types/state.ts';
import { resetToCivilian } from './entityFactory.ts';
import { findEntity, randomCivilian } from './sectorQueries.ts';
import { addLog, findSector } from './stateOps.ts';

/** Whether the anomaly survives past the 80% disruption wall. */
export function canBreach(anomaly: Anomaly | null): boolean {
  if (!anomaly) return false;
  if (anomaly.tier === 'prime') return true;
  return anomaly.tier === 'standard' && anomaly.power >= ANOMALY.breachPower;
}

/** The only reading of an anomaly's strength shown during active play. */
export function signalState(anomaly: Anomaly): SignalState {
  if (anomaly.shockwaveUnlocked) return 'AWAKENED [F]';
  if (anomaly.resonance >= SIGNAL.surgingAt) return 'SURGING';
  return anomaly.resonance >= SIGNAL.risingAt ? 'RISING' : 'DORMANT';
}

export function manifestAnomaly(context: MechanicContext, tier: AnomalyTier, sectorId: number): boolean {
  const sector = findSector(context.state, sectorId);
  const entity = sector ? randomCivilian(sector, context.rng) : undefined;
  if (!entity) return false;
  entity.status = STATUS.neo;
  entity.hiddenCandidate = false;
  context.state.anomaly = {
    tier, sectorId, entityId: entity.id, power: TIERS[tier].startPower, clashTicks: 0,
    decodedMask: 0, agentCeiling: NEO_PROGRESSION.agentCap, resonance: 0,
    shockwaveUnlocked: tier === 'prime', shockwaveCooldown: 0,
  };
  addLog(context.state, `Anomaly detected in sector ${sectorId}: ${UNVERIFIED_LABEL}.`);
  context.bus.emit('anomalyManifest', { sectorId, tier });
  return true;
}

export function destroyAnomaly(context: MechanicContext, reason: string): void {
  const { anomaly } = context.state;
  if (!anomaly) return;
  const sector = findSector(context.state, anomaly.sectorId);
  const entity = sector ? findEntity(sector, anomaly.entityId) : undefined;
  if (entity) resetToCivilian(context.state, entity, context.rng);
  context.state.anomaly = null;
  context.state.discovery = 0;
  addLog(context.state, `${UNVERIFIED_LABEL} anomaly ${reason}.`);
  const power = Math.max(0, anomaly.power);
  context.bus.emit('anomalyDestroyed', { sectorId: anomaly.sectorId, reason, power });
}
