import { PAYPHONE } from '../config/extraction.ts';
import { UI } from '../config/palette.ts';
import { SQUAD } from '../config/rebels.ts';
import { TICK_RATE } from '../config/simulation.ts';
import { signalState } from '../entities/anomalyOps.ts';
import { leaderEntity, oneLeads, rosterSize, squadNoise } from '../entities/squadQueries.ts';
import type { Anomaly, Member, SimulationState, Squad } from '../types/state.ts';
import { bar, paint, percent } from './format.ts';

function secondsLeft(ticks: number): string {
  return `${(ticks / TICK_RATE).toFixed(1)}s`;
}

function alertText(squad: Squad): string {
  if (squad.lockdownTicks > 0) {
    return paint(UI.bad, `AGENT LOCKDOWN ${secondsLeft(squad.lockdownTicks)} - reach a payphone (E)`);
  }
  if (squad.transitTicks > 0) return paint(UI.dim, `in transit ${secondsLeft(squad.transitTicks)}`);
  return squad.holding ? paint(UI.rebel, 'holding position') : '';
}

function memberLine(member: Member): string {
  const role = member.isLeader ? 'leader' : member.garrisoned ? 'garrison' : 'follower';
  const place = member.sectorId > 0 ? `sector ${member.sectorId}` : 'off-grid';
  return `  ${paint(UI.rebel, member.name.padEnd(9))} ${role.padEnd(9)} ${place.padEnd(10)} noise ${String(member.noise).padStart(3)}  capability ${member.capability}`;
}

function payphoneLine(lines: string[], state: SimulationState): void {
  const phone = state.squad.payphone;
  const leader = leaderEntity(state);
  if (!phone || !leader) return;
  const away = phone.column - leader.column;
  const move = `move ${Math.abs(away)} ${away < 0 ? 'left (A)' : 'right (D)'}`;
  lines.push(paint(UI.warn, `  PAYPHONE ${PAYPHONE.glyph} column ${phone.column + 1}, ${secondsLeft(phone.ticks)}: ${move}`));
}

function anomalyMemberLine(anomaly: Anomaly): string {
  const place = `sector ${anomaly.sectorId}`.padEnd(10);
  return `  ${paint(UI.anomaly, 'The One'.padEnd(9))} autonomous ${place} signal ${signalState(anomaly)}`;
}

function candidateLine(lines: string[], state: SimulationState): void {
  const { pendingTargetId, sectorId } = state.squad;
  const target = state.sectors[sectorId - 1]?.entities.find((e) => e.id === pendingTargetId);
  if (!target) return;
  const noise = Math.round(target.capability * SQUAD.noisePerCapability);
  lines.push(paint(UI.warn, `  GOLD TARGET column ${target.column + 1}: capability ${target.capability}, noise +${noise}, INT unknown (read BIO pulse). ENTER recruit / X release`));
}

export function squadLines(lines: string[], state: SimulationState): void {
  const { squad } = state;
  const heat = (state.sectors[squad.sectorId - 1]?.radarHeat ?? 0) * 100;
  const size = `SQUAD ${rosterSize(state)}/${SQUAD.maxMembers} members`;
  lines.push(paint(UI.title, size) + `   noise ${squadNoise(squad)}`);
  for (const member of squad.members) lines.push(memberLine(member));
  if (state.anomaly && !oneLeads(state)) lines.push(anomalyMemberLine(state.anomaly));
  lines.push(`  TRACE ${bar(squad.trace, 20, UI.bad)} ${percent(squad.trace)}  ${alertText(squad)}`);
  lines.push(`  RADAR ${bar(heat, 20, UI.warn)} ${heat >= 99 ? paint(UI.warn, 'ON TARGET') : percent(heat)}`);
  payphoneLine(lines, state);
  candidateLine(lines, state);
}
