import { ANOMALY, TIERS } from '../config/anomaly.ts';
import { COMMAND_HELP } from '../config/controls.ts';
import { SWARM } from '../config/endgame.ts';
import { UI } from '../config/palette.ts';
import { TICK_RATE } from '../config/simulation.ts';
import { protectionLevel } from '../entities/swarmQueries.ts';
import type { SimulationState } from '../types/state.ts';
import { bar, paint, percent, stabilityColor } from './format.ts';
import { operatorLine } from './operatorSections.ts';
import { sectorLines } from './sectorSections.ts';
import { outcomeLines, setupLines } from './setupSections.ts';
import { squadLines } from './squadSections.ts';

export interface ViewExtras {
  isLinked(sectorId: number): boolean;
  notices: readonly string[];
}

function anomalyText(state: SimulationState): string {
  const { anomaly } = state;
  if (!anomaly) return `DISCOVERY ${bar(state.discovery, 20, UI.anomaly)} ${percent(state.discovery)}`;
  const breaches = anomaly.tier === 'prime'
    || (anomaly.tier === 'standard' && anomaly.power >= ANOMALY.breachPower);
  const wall = breaches ? paint(UI.good, 'can breach the wall') : paint(UI.warn, 'cannot breach the wall');
  return `ANOMALY ${paint(UI.anomaly, TIERS[anomaly.tier].label)} in sector ${anomaly.sectorId}  power ${Math.floor(anomaly.power)}  ${wall}`;
}

function swarmLine(state: SimulationState): string {
  const next = Math.ceil(state.smith.assaultTicks / TICK_RATE);
  const level = protectionLevel(state);
  if (level === 'shield') return paint(UI.good, 'DEFENSE: The One shields the squad');
  const text = level === 'escort'
    ? 'DEFENSE: escort only, assaults may break through'
    : `UNDEFENDED: keep ${SWARM.escortsRequired} followers beside you (R) or lose a rebel`;
  return paint(level === 'escort' ? UI.warn : UI.bad, `${text} - next assault ${next}s`);
}

function headerLines(lines: string[], state: SimulationState): void {
  const color = stabilityColor(state.stability);
  const paused = state.paused ? paint(UI.warn, '  [PAUSED]') : '';
  lines.push(paint(UI.title, 'MATRIX // ANALYTICAL COMMAND VIEW') + paused);
  lines.push(`GLOBAL STABILITY ${bar(state.stability, 40, color)} ${percent(state.stability)}${state.wallPressed ? paint(UI.warn, '  80% WALL') : ''}`);
  lines.push(anomalyText(state));
  if (state.smith.active) {
    const left = Math.ceil(state.smith.siegeTicks / TICK_RATE);
    const goal = left > 0 ? `survive ${left}s` : 'siege survived - drive every sector to 0% stability';
    lines.push(paint(UI.bad, `SMITH PROTOCOL ACTIVE: ${goal}`));
    lines.push(swarmLine(state));
  }
  lines.push('');
}

function footerLines(lines: string[], state: SimulationState, notices: readonly string[]): void {
  lines.push('', paint(UI.title, 'EVENT LOG'));
  for (const entry of state.log) lines.push(paint(UI.text, `  ${entry}`));
  for (const notice of notices) lines.push(paint(UI.warn, notice));
  lines.push('');
  for (const help of COMMAND_HELP) lines.push(paint(UI.dim, help));
}

export function composeCommandView(state: SimulationState, extras: ViewExtras): string[] {
  const lines: string[] = [];
  headerLines(lines, state);
  if (state.phase === 'chooseProfile' || state.phase === 'chooseSector') setupLines(lines, state);
  else if (state.phase !== 'observer') squadLines(lines, state);
  if (state.phase === 'running') operatorLine(lines, state);
  outcomeLines(lines, state);
  lines.push('');
  sectorLines(lines, state, (id) => extras.isLinked(id));
  footerLines(lines, state, extras.notices);
  return lines;
}
