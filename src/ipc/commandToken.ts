import type { Action, PlayerCommand } from '../types/events.ts';

const PLAIN_ACTIONS: ReadonlySet<string> = new Set<Action>([
  'LEFT', 'RIGHT', 'SPRINT', 'HOLD', 'SCAN', 'RELEASE',
  'EXTRACT', 'SCRAMBLE', 'HARDLINE', 'SHOCKWAVE', 'GARRISON', 'RECALL', 'PAUSE', 'RESTART', 'QUIT',
]);

function isPlainAction(token: string): token is Action {
  return PLAIN_ACTIONS.has(token);
}

/** Parses a keymap token such as "LEFT" or "DIGIT3"; null when unknown. */
export function parseCommandToken(token: string): PlayerCommand | null {
  if (isPlainAction(token)) return { action: token, value: 0 };
  const digit = /^DIGIT([0-9])$/.exec(token);
  return digit ? { action: 'DIGIT', value: Number(digit[1]) } : null;
}
