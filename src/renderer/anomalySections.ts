import { TIERS } from '../config/anomaly.ts';
import { UI } from '../config/palette.ts';
import { SHOCKWAVE } from '../config/progression.ts';
import { TICK_RATE } from '../config/simulation.ts';
import { canBreach } from '../entities/anomalyOps.ts';
import type { Anomaly, SimulationState } from '../types/state.ts';
import { bar, paint, percent } from './format.ts';

function shockwaveText(anomaly: Anomaly): string {
  if (anomaly.tier === 'falseProphet') return '';
  if (!anomaly.shockwaveUnlocked) return paint(UI.dim, `  [F] at power ${SHOCKWAVE.unlockPower}`);
  const wait = Math.ceil(anomaly.shockwaveCooldown / TICK_RATE);
  return wait > 0 ? paint(UI.dim, `  [F] ${wait}s`) : paint(UI.good, '  [F] SHOCKWAVE READY');
}

export function anomalyText(state: SimulationState): string {
  const { anomaly } = state;
  if (!anomaly) return `DISCOVERY ${bar(state.discovery, 20, UI.anomaly)} ${percent(state.discovery)}`;
  const wall = canBreach(anomaly)
    ? paint(UI.good, 'can breach the wall')
    : paint(UI.warn, 'cannot breach the wall');
  const label = paint(UI.anomaly, TIERS[anomaly.tier].label);
  const power = Math.floor(anomaly.power);
  return `ANOMALY ${label} in sector ${anomaly.sectorId}  power ${power}  ${wall}${shockwaveText(anomaly)}`;
}
