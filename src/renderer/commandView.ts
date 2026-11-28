import { COMMAND_HELP } from '../config/controls.ts';
import { DEBRIEF } from '../config/debrief.ts';
import { SWARM } from '../config/endgame.ts';
import { UI } from '../config/palette.ts';
import { TICK_RATE } from '../config/simulation.ts';
import { protectionLevel } from '../entities/swarmQueries.ts';
import type { SimulationState } from '../types/state.ts';
import { anomalyText } from './anomalySections.ts';
import { debriefLines } from './debriefSections.ts';
import { bar, paint, percent, stabilityColor } from './format.ts';
import { operatorLine } from './operatorSections.ts';
import { sectorLines } from './sectorSections.ts';
import { outcomeLines, setupLines } from './setupSections.ts';
import { squadLines } from './squadSections.ts';

export interface ViewExtras {
  isLinked(sectorId: number): boolean;
  notices: readonly string[];
  /** Terminal height; the debrief is fitted to it. */
  rows?: number;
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

function titleLines(lines: string[], state: SimulationState): void {
  const color = stabilityColor(state.stability);
  const paused = state.paused ? paint(UI.warn, '  [PAUSED]') : '';
  lines.push(paint(UI.title, 'MATRIX // ANALYTICAL COMMAND VIEW') + paused);
  lines.push(`GLOBAL STABILITY ${bar(state.stability, 40, color)} ${percent(state.stability)}${state.wallPressed ? paint(UI.warn, '  80% WALL') : ''}`);
}

function headerLines(lines: string[], state: SimulationState): void {
  titleLines(lines, state);
  lines.push(anomalyText(state));
  if (state.smith.active) {
    const left = Math.ceil(state.smith.siegeTicks / TICK_RATE);
    const goal = left > 0 ? `survive ${left}s` : 'siege survived - drive every sector to 0% stability';
    lines.push(paint(UI.bad, `SMITH PROTOCOL ACTIVE: ${goal}`));
    lines.push(swarmLine(state));
  }
  lines.push('');
}

function logLines(lines: string[], state: SimulationState, notices: readonly string[]): void {
  lines.push('', paint(UI.title, 'EVENT LOG'));
  for (const entry of state.log) lines.push(paint(UI.text, `  ${entry}`));
  for (const notice of notices) lines.push(paint(UI.warn, notice));
}

function footerLines(lines: string[], state: SimulationState, notices: readonly string[]): void {
  logLines(lines, state, notices);
  lines.push('');
  for (const help of COMMAND_HELP) lines.push(paint(UI.dim, help));
}

/** Adds a whole section, or nothing when it would not fit. */
function appendIfFits(lines: string[], section: string[], limit: number): void {
  if (lines.length + section.length <= limit) lines.push(...section);
}

/** End of run: the debrief first, extras if tall enough, controls on the last row. */
function composeDebriefView(state: SimulationState, extras: ViewExtras): string[] {
  const body = (extras.rows ?? DEBRIEF.defaultRows) - 1;
  const lines: string[] = [];
  titleLines(lines, state);
  lines.push('');
  outcomeLines(lines, state);
  debriefLines(lines, state, body - lines.length);
  const sectors = [''];
  sectorLines(sectors, state, (id) => extras.isLinked(id));
  appendIfFits(lines, sectors, body);
  const log: string[] = [];
  logLines(log, state, extras.notices);
  appendIfFits(lines, log, body);
  while (lines.length < body) lines.push('');
  return [...lines.slice(0, body), paint(UI.title, DEBRIEF.footer)];
}

export function composeCommandView(state: SimulationState, extras: ViewExtras): string[] {
  if (state.phase === 'won' || state.phase === 'observer') return composeDebriefView(state, extras);
  const lines: string[] = [];
  headerLines(lines, state);
  if (state.phase === 'running') {
    squadLines(lines, state);
    operatorLine(lines, state);
  } else setupLines(lines, state);
  lines.push('');
  sectorLines(lines, state, (id) => extras.isLinked(id));
  footerLines(lines, state, extras.notices);
  return lines;
}
