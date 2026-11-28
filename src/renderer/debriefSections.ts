import { TIERS } from '../config/anomaly.ts';
import { DEBRIEF } from '../config/debrief.ts';
import { RECRUITMENT } from '../config/radar.ts';
import { UI } from '../config/palette.ts';
import { TICK_RATE } from '../config/simulation.ts';
import type { SimulationState } from '../types/state.ts';
import type { CandidateRecord, RunStats } from '../types/stats.ts';
import { paint, percent } from './format.ts';

export function formatDuration(ticks: number): string {
  const total = Math.floor(ticks / TICK_RATE);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Joins entries into indented rows of `perLine` columns. */
function grid(lines: string[], entries: string[], perLine: number, width: number): void {
  for (let i = 0; i < entries.length; i += perLine) {
    const row = entries.slice(i, i + perLine).map((entry) => entry.padEnd(width)).join('');
    lines.push(paint(UI.text, `  ${row.trimEnd()}`));
  }
}

function anomalyLines(lines: string[], stats: RunStats): void {
  lines.push(paint(UI.anomaly, 'ANOMALIES (true identity)'));
  if (stats.anomalies.length === 0) lines.push(paint(UI.dim, '  none manifested'));
  const entries = stats.anomalies.map((a) => `S${a.sectorId} ${TIERS[a.tier].label}`);
  grid(lines, entries, DEBRIEF.anomaliesPerLine, 25);
}

/** A gold candidate is The One only if that same mind later manifested. */
function identity(stats: RunStats, candidate: CandidateRecord): string {
  const match = stats.anomalies.find((a) => a.entityId === candidate.entityId);
  if (match) return TIERS[match.tier].label;
  return candidate.intelligence < RECRUITMENT.unstableIntelligence ? 'unstable mind' : 'stable mind';
}

function candidateLines(lines: string[], stats: RunStats): void {
  lines.push(paint(UI.warn, 'GOLD CANDIDATES'));
  if (stats.candidates.length === 0) lines.push(paint(UI.dim, '  none revealed'));
  const entries = stats.candidates.map((c) =>
    `S${c.sectorId} INT ${c.intelligence} cap ${c.capability}: ${identity(stats, c)}`);
  grid(lines, entries, DEBRIEF.candidatesPerLine, 39);
}

export function debriefLines(lines: string[], state: SimulationState): void {
  const { stats } = state;
  lines.push('', paint(UI.title, 'RUN DEBRIEF'));
  lines.push(paint(UI.text, `  Time survived ${formatDuration(stats.survivedTicks)}`
    + `   Peak disruption ${percent(stats.peakDisruption).trim()}`
    + `   Agents defeated ${stats.agentsDefeated}`));
  anomalyLines(lines, stats);
  candidateLines(lines, state.stats);
}
