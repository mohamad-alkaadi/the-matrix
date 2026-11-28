import { TIERS } from '../config/anomaly.ts';
import { DEBRIEF } from '../config/debrief.ts';
import { RECRUITMENT } from '../config/radar.ts';
import { UI } from '../config/palette.ts';
import { TICK_RATE } from '../config/simulation.ts';
import type { SimulationState } from '../types/state.ts';
import type { AnomalyRecord, CandidateRecord, RunStats } from '../types/stats.ts';
import { paint, percent } from './format.ts';

export function formatDuration(ticks: number): string {
  const total = Math.floor(ticks / TICK_RATE);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Joins entries into indented rows of `perLine` columns. */
function grid(entries: string[], perLine: number, width: number): string[] {
  const rows: string[] = [];
  for (let i = 0; i < entries.length; i += perLine) {
    const row = entries.slice(i, i + perLine).map((entry) => entry.padEnd(width)).join('');
    rows.push(paint(UI.text, `  ${row.trimEnd()}`));
  }
  return rows;
}

/** An anomaly still on the grid is always the newest record: show it live. */
function finalPower(state: SimulationState, record: AnomalyRecord): number {
  const live = record === state.stats.anomalies.at(-1) ? state.anomaly : null;
  return Math.floor(live ? live.power : record.power);
}

function anomalyRow(state: SimulationState, record: AnomalyRecord): string {
  const rules = TIERS[record.tier];
  const fate = record.fate || 'survived the run';
  return paint(UI.text, `  S${String(record.sectorId).padEnd(3)}${rules.label.padEnd(14)}`
    + `power ${String(finalPower(state, record)).padEnd(4)}cap ${String(rules.maxPower).padEnd(4)} ${fate}`);
}

/** A gold candidate is The One only if that same mind later manifested. */
function identity(stats: RunStats, candidate: CandidateRecord): string {
  const match = stats.anomalies.find((a) => a.entityId === candidate.entityId);
  if (match) return TIERS[match.tier].label;
  return candidate.intelligence < RECRUITMENT.unstableIntelligence ? 'unstable mind' : 'stable mind';
}

function candidateRows(stats: RunStats): string[] {
  const entries = stats.candidates.map((c) =>
    `S${c.sectorId} INT ${c.intelligence} cap ${c.capability}: ${identity(stats, c)}`);
  return grid(entries, DEBRIEF.candidatesPerLine, 39);
}

/** Splits the available rows, handing whatever one list leaves unused to the other. */
function shareRows(room: number, anomalies: number, candidates: number): [number, number] {
  const reserved = Math.min(candidates, Math.max(1, Math.floor(room * DEBRIEF.candidateShare)));
  const first = Math.max(1, Math.min(anomalies, room - reserved));
  return [first, Math.max(1, Math.min(candidates, room - first))];
}

/** The newest anomalies, led by a count of the ones that did not fit. */
function recentAnomalies(state: SimulationState, limit: number): string[] {
  const records = state.stats.anomalies;
  const row = (record: AnomalyRecord): string => anomalyRow(state, record);
  if (records.length === 0) return [paint(UI.dim, '  none manifested')];
  if (records.length <= limit) return records.map(row);
  const shown = records.slice(records.length - limit + 1);
  const hidden = records.length - shown.length;
  return [paint(UI.dim, `  ... ${hidden} earlier anomalies`), ...shown.map(row)];
}

function fittedCandidates(stats: RunStats, limit: number): string[] {
  const rows = candidateRows(stats);
  if (rows.length === 0) return [paint(UI.dim, '  none revealed')];
  if (rows.length <= limit) return rows;
  const shown = (limit - 1) * DEBRIEF.candidatesPerLine;
  const hidden = stats.candidates.length - shown;
  return [...rows.slice(0, limit - 1), paint(UI.dim, `  ... ${hidden} more candidates`)];
}

function summaryLine(stats: RunStats): string {
  return paint(UI.text, `  Time survived ${formatDuration(stats.survivedTicks)}`
    + `   Peak disruption ${percent(stats.peakDisruption).trim()}`
    + `   Agents defeated ${stats.agentsDefeated}`);
}

/** Appends the debrief, summarizing its lists so it takes at most `room` lines. */
export function debriefLines(lines: string[], state: SimulationState, room: number): void {
  const { stats } = state;
  const wanted = Math.ceil(stats.candidates.length / DEBRIEF.candidatesPerLine);
  // Four lines are headings and the summary.
  const [first, second] = shareRows(room - 4, stats.anomalies.length || 1, wanted || 1);
  lines.push(paint(UI.title, 'RUN DEBRIEF'), summaryLine(stats));
  lines.push(paint(UI.anomaly, 'ANOMALIES (true identity, power, cap, fate)'));
  lines.push(...recentAnomalies(state, first));
  lines.push(paint(UI.warn, 'GOLD CANDIDATES'), ...fittedCandidates(stats, second));
}
