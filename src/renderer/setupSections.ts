import { UI } from '../config/palette.ts';
import { STARTING_PROFILES } from '../config/rebels.ts';
import type { SimulationState } from '../types/state.ts';
import { debriefLines } from './debriefSections.ts';
import { paint } from './format.ts';

function profileLines(lines: string[]): void {
  lines.push(paint(UI.text, 'Choose your operator (press 1-5):'));
  STARTING_PROFILES.forEach((p, index) => {
    const stats = `stealth ${Math.round(p.stealth * 100)}  noise ${p.noise}  capability ${p.capability}`;
    lines.push(`  ${paint(UI.rebel, `${index + 1}. ${p.name.padEnd(9)}`)} ${p.title.padEnd(36)} ${paint(UI.dim, stats)}`);
  });
}

export function setupLines(lines: string[], state: SimulationState): void {
  if (state.phase === 'chooseProfile') {
    profileLines(lines);
    return;
  }
  const leader = state.squad.members[0]?.name ?? '';
  const last = state.sectors.length === 10 ? '1-9, 0 for sector 10' : `1-${state.sectors.length}`;
  lines.push(paint(UI.text, `${leader} is ready. Deploy into a sector (press ${last}).`));
}

function outcomeTitle(state: SimulationState): string {
  if (state.phase === 'won') return 'THE MATRIX HAS FALLEN';
  return state.stats.smithReached ? 'SMITH OVERWRITE - OBSERVER MODE' : 'OBSERVER MODE';
}

export function outcomeLines(lines: string[], state: SimulationState): void {
  if (state.phase !== 'won' && state.phase !== 'observer') return;
  const color = state.phase === 'won' ? UI.good : UI.bad;
  const title = outcomeTitle(state);
  lines.push('', paint(color, `*** ${title} ***`), paint(UI.text, state.outcome));
  if (state.phase === 'observer') lines.push(paint(UI.dim, 'Input locked. The Matrix is repairing itself.'));
  debriefLines(lines, state);
  lines.push(paint(UI.text, 'Press N to restart or Q to quit.'));
}
