import { UNVERIFIED_LABEL } from '../config/anomaly.ts';
import { UI } from '../config/palette.ts';
import { TICK_RATE } from '../config/simulation.ts';
import { canBreach, signalState } from '../entities/anomalyOps.ts';
import type { Anomaly, SimulationState } from '../types/state.ts';
import { bar, paint, percent } from './format.ts';

function shockwaveText(anomaly: Anomaly): string {
  if (!anomaly.shockwaveUnlocked) return '';
  const wait = Math.ceil(anomaly.shockwaveCooldown / TICK_RATE);
  return wait > 0 ? paint(UI.dim, `  recharging ${wait}s`) : paint(UI.good, '  SHOCKWAVE READY');
}

export function anomalyText(state: SimulationState): string {
  const { anomaly } = state;
  if (!anomaly) return `DISCOVERY ${bar(state.discovery, 20, UI.anomaly)} ${percent(state.discovery)}`;
  const wall = canBreach(anomaly)
    ? paint(UI.good, 'can breach the wall')
    : paint(UI.warn, 'cannot breach the wall');
  const label = paint(UI.anomaly, UNVERIFIED_LABEL);
  const signal = paint(UI.anomaly, signalState(anomaly));
  return `ANOMALY ${label} in sector ${anomaly.sectorId}  signal ${signal}  ${wall}${shockwaveText(anomaly)}`;
}
