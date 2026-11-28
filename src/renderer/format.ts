import { UI } from '../config/palette.ts';

export function paint(color: string, text: string): string {
  return `${color}${text}${UI.reset}`;
}

/** A fixed width meter for a 0..100 value. */
export function bar(value: number, width: number, color: string): string {
  const filled = Math.max(0, Math.min(width, Math.round((value / 100) * width)));
  return `${paint(color, '█'.repeat(filled))}${paint(UI.dim, '░'.repeat(width - filled))}`;
}

export function percent(value: number): string {
  return `${Math.floor(value)}%`.padStart(4);
}

export function stabilityColor(stability: number): string {
  if (stability <= 20) return UI.bad;
  return stability <= 50 ? UI.warn : UI.good;
}
