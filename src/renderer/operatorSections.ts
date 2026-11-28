import { BANDWIDTH } from '../config/operator.ts';
import { UI } from '../config/palette.ts';
import type { SimulationState } from '../types/state.ts';
import { bar, paint } from './format.ts';

function abilityHint(state: SimulationState): string {
  const { armed, bandwidth } = state.operator;
  if (armed) return paint(UI.warn, `${armed.toUpperCase()}: press a sector number`);
  const key = (label: string, cost: number): string =>
    paint(bandwidth >= cost ? UI.good : UI.dim, `${label} ${cost}`);
  return `${key('[B] scramble', BANDWIDTH.cost.scramble)}  ${key('[H] hardline', BANDWIDTH.cost.hardline)}`;
}

export function operatorLine(lines: string[], state: SimulationState): void {
  const { bandwidth } = state.operator;
  const value = String(Math.floor(bandwidth)).padStart(4);
  lines.push(`  BANDWIDTH ${bar(bandwidth, 20, UI.rebel)} ${value}  ${abilityHint(state)}`);
}
