import { STATUS } from '../config/status.ts';
import { UI } from '../config/palette.ts';
import type { Sector, SimulationState } from '../types/state.ts';
import { bar, paint, percent, stabilityColor } from './format.ts';

function countAgents(sector: Sector): number {
  let count = 0;
  for (const e of sector.entities) if (e.status === STATUS.agent) count++;
  return count;
}

function sectorTags(state: SimulationState, sector: Sector): string {
  const tags: string[] = [];
  if (state.squad.sectorId === sector.id) tags.push(paint(UI.rebel, 'SQUAD'));
  const guards = state.squad.members.filter((m) => m.garrisoned && m.sectorId === sector.id).length;
  if (guards > 0) tags.push(paint(UI.rebel, `GUARD x${guards}`));
  if (state.anomaly?.sectorId === sector.id) tags.push(paint(UI.anomaly, 'ANOMALY'));
  if (state.squad.payphone?.sectorId === sector.id) tags.push(paint(UI.warn, 'PAYPHONE'));
  if (sector.scrambleTicks > 0) tags.push(paint(UI.good, 'SCRAMBLED'));
  if (sector.shockTicks > 0) tags.push(paint(UI.good, 'SHOCKED'));
  if (sector.limbo) tags.push(paint(UI.dim, 'LIMBO'));
  if (sector.collapsed) tags.push(paint(UI.bad, 'COLLAPSED'));
  return tags.join(' ');
}

function sectorLine(state: SimulationState, sector: Sector, linked: boolean): string {
  const stability = 100 - sector.disruption;
  const window = linked ? paint(UI.good, '●') : paint(UI.bad, '○');
  return `  ${window} S${String(sector.id).padEnd(3)}${bar(stability, 20, stabilityColor(stability))} ${percent(stability)}  agents ${countAgents(sector)}  ${sectorTags(state, sector)}`;
}

export function sectorLines(
  lines: string[],
  state: SimulationState,
  isLinked: (sectorId: number) => boolean,
): void {
  lines.push(paint(UI.title, 'SECTORS') + paint(UI.dim, '  (stability; ● window linked)'));
  for (const sector of state.sectors) lines.push(sectorLine(state, sector, isLinked(sector.id)));
}
